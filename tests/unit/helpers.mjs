/**
 * Helpers for the implementer's own unit tests (`tests/unit/`).
 *
 * Not a test file: importing it runs nothing. Each helper opens a real SQLite file in the operating
 * system's temporary directory, because the delivered store is a file (a memory database is private to
 * one connection and would stop the tests from inspecting the records the assertions are about), and
 * removes it afterwards.
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createStore } from '../../src/server/src/model/persistence/database.js';
import { createRefusalCapability } from '../../src/server/src/model/domain/refusals.js';
import { createSimulatedDelivery } from '../../src/server/src/adapters/delivery.js';
import { createRandomSource } from '../../src/server/src/adapters/random.js';
import { createIdentityService } from '../../src/server/src/identity/identity.js';

/** Create a temporary directory; call the callback, then remove the directory. */
export function withTemporaryDirectory(callback) {
  const directory = mkdtempSync(join(tmpdir(), 'election-unit-'));
  try {
    return callback(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/**
 * Open a file-backed store under a fresh temporary directory (and clean up afterwards).
 *
 * Supports both a synchronous callback and an async one: the store and the directory are removed only
 * after the returned promise settles, never before.
 */
export function withStore(callback) {
  const directory = mkdtempSync(join(tmpdir(), 'election-unit-'));
  const store = createStore({ path: join(directory, 'election.sqlite') });
  const cleanUp = () => {
    try {
      store.close();
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  };
  let result;
  try {
    result = callback(store);
  } catch (error) {
    cleanUp();
    throw error;
  }
  if (result !== null && typeof result === 'object' && typeof result.then === 'function') {
    return result.finally(cleanUp);
  }
  cleanUp();
  return result;
}

/** Open a store at an explicit path; the caller owns closing it. */
export function withOpenStore(path, callback) {
  const store = createStore({ path });
  try {
    return callback(store);
  } finally {
    store.close();
  }
}

/** The fixed administrator key value provisioning writes (data model S-6). */
export const ADMINISTRATOR_KEY = 'administrator';

/** Seed one account through the repository; the phone number is exact text. */
export function seedAccount(store, { accountRef = 'a1', name = 'Ada', phoneNumber = '+852 1234 5678' } = {}) {
  const outcome = store.repositories.account.insert({ accountRef, name, phoneNumber });
  if (outcome.outcome !== 'inserted') throw new Error(`could not seed the account: ${outcome.outcome}`);
  return { accountRef, name, phoneNumber };
}

/** Seed a voting form with its options, in one transaction (as the create operation will). */
export function seedForm(
  store,
  {
    formRef = 'f1',
    name = 'Best option',
    opensAt = 1_000,
    closesAt = 2_000,
    options = [
      { optionRef: 'o1', label: 'One', position: 0 },
      { optionRef: 'o2', label: 'Two', position: 1 },
    ],
  } = {},
) {
  store.runTransaction((transaction) => {
    transaction.form.insert({ formRef, name, opensAt, closesAt });
    transaction.form.replaceOptions(formRef, options);
  });
  return { formRef, options };
}

/** Seed one started voter sign-in, as the start operation would (digest is opaque to the caller). */
export function seedStartedSignIn(
  store,
  {
    signInRef = 's1',
    accountRef = 'a1',
    codeDigest = 'a'.repeat(64),
    deliveryState = 'delivered',
  } = {},
) {
  store.runTransaction((transaction) => {
    transaction.signIn.insert({
      signInRef,
      subjectKind: 'account',
      subjectRef: accountRef,
      state: 'started',
      codeDigest,
      deliveryState,
    });
  });
  return signInRef;
}

/** Build an identity service bound to the store with real adapters unless a binding overrides one. */
export function createIdentityForTest(store, overrides = {}) {
  const capability = createRefusalCapability();
  const identity = createIdentityService({
    store,
    random: overrides.random ?? createRandomSource(),
    delivery: overrides.delivery ?? createSimulatedDelivery(),
    mint: capability.mint,
    verifyCredential: overrides.verifyCredential ?? (() => false),
  });
  return { identity, capability };
}

/**
 * Read records through a second read-only connection — the inspection the tests do, never a delivered
 * path. `sql` is the test's own query over the declared columns.
 */
export function inspect(store, sql, ...parameters) {
  const reader = new DatabaseSync(store.path, { readOnly: true });
  try {
    return reader.prepare(sql).all(...parameters);
  } finally {
    reader.close();
  }
}

/**
 * Attempt one write through a separate connection to the store file. Only the schema may stop it;
 * used to prove the append-only triggers and the CHECK constraints without adding a statement runner
 * to the delivered store.
 */
export function attemptWrite(store, sql, ...parameters) {
  const writer = new DatabaseSync(store.path);
  try {
    writer.exec('PRAGMA foreign_keys = ON');
    writer.prepare(sql).run(...parameters);
  } finally {
    writer.close();
  }
}
