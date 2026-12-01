/**
 * Shared harness for the acceptance suite and the behavioural boundary check.
 *
 * It builds the delivered system through its documented composition root (`createSystem`) with the
 * test bindings ADR-009 requires: a controllable clock and, where a criterion needs it, the
 * deterministic failing delivery adapter. The administrator identity is provisioned through the
 * delivered provisioning step, never by writing the store.
 *
 * The harness speaks HTTP only — it never calls an application operation directly — and reads the
 * stored records directly with `node:sqlite` in read-only mode for the criteria whose evidence is the
 * stored record (the counts are computed by the test from the rows, not from the count operations).
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { createControllableClock } from '../../../src/server/src/adapters/clock.js';
import {
  createFailingDelivery,
  createRecordingTransport,
  createReleaseDelivery,
  createSimulatedDelivery,
} from '../../../src/server/src/adapters/delivery.js';
import { createSystem } from '../../../src/server/src/composition/create-system.js';
import { loadConfig } from '../../../src/server/src/composition/config.js';
import { provisionAdministrator } from '../../../src/server/src/composition/provision.js';

export const BASE_INSTANT = Date.UTC(2026, 11, 1, 12, 0, 0);
export const ADMIN_SECRET = 'acceptance-administrator-secret';

/** `docs/08-api.md` §2.3 — the documented status of each stable refusal code. */
export const REFUSAL_STATUS = Object.freeze({
  not_administrator: 403,
  wrong_credentials: 401,
  not_signed_in: 401,
  wrong_sign_in_code: 401,
  code_delivery_failed: 502,
  account_not_found: 404,
  form_not_found: 404,
  form_not_open: 409,
  form_closed: 409,
  invalid_option: 422,
  multiple_options: 422,
  already_voted: 409,
  form_has_ballots: 409,
  options_frozen: 409,
  phone_taken: 409,
  final_count_not_available: 409,
});

export const REFUSAL_CODES = Object.freeze(Object.keys(REFUSAL_STATUS));

/**
 * Fixture phones are written in the documentation's display form (+852 9000 1001). The API takes a
 * calling code and a national number and stores the canonical form +<calling-code><national-number>
 * (ADR-011 Amendment 2), so every fixture goes through this helper: the checks and the acceptance
 * tests send the documented request shape, not a legacy phone string.
 */
export function phoneParts(phoneText) {
  const digits = String(phoneText).replace(/[^0-9]/g, '');
  if (!digits.startsWith('852')) {
    throw new Error(`the fixture phone ${String(phoneText)} is not in the +852 test range`);
  }
  return { calling_code: '852', national_number: digits.slice(3) };
}

/** The canonical stored form of a fixture phone: what uniqueness and lookup use. */
export function canonicalPhone(phoneText) {
  const parts = phoneParts(phoneText);
  return `+${parts.calling_code}${parts.national_number}`;
}

export function iso(epochMilliseconds) {
  return new Date(epochMilliseconds).toISOString();
}

export class HttpClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.cookie = undefined;
    /** Every response this client received, for assertions that scan the wire surface. */
    this.history = [];
  }

  async call(method, path, body) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (this.cookie !== undefined) headers.Cookie = this.cookie;
    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookies = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
    for (const setCookie of setCookies) {
      const pair = setCookie.split(';', 1)[0];
      if (pair.length > 0) this.cookie = pair;
    }
    const text = await response.text();
    let parsed;
    try {
      parsed = text.length === 0 ? undefined : JSON.parse(text);
    } catch {
      parsed = undefined;
    }
    const record = { method, path, status: response.status, body: parsed, text };
    this.history.push(record);
    return record;
  }

  get(path) {
    return this.call('GET', path);
  }

  post(path, body = {}) {
    return this.call('POST', path, body);
  }

  put(path, body = {}) {
    return this.call('PUT', path, body);
  }

  delete(path) {
    return this.call('DELETE', path);
  }
}

export function expectRefusal(response, code) {
  const assert = requireAssert();
  assert.equal(response.body?.refusal, code, `expected refusal ${code}, got ${response.status}: ${response.text}`);
  assert.equal(response.status, REFUSAL_STATUS[code], `the documented status of ${code} is ${REFUSAL_STATUS[code]}`);
  assert.deepEqual(Object.keys(response.body), ['refusal'], 'a refusal body carries the code and nothing else');
  return response;
}

export function expectSuccess(response, status) {
  const assert = requireAssert();
  assert.equal(response.status, status, `expected status ${status}, got ${response.status}: ${response.text}`);
  assert.equal(response.body?.refusal, undefined, `unexpected refusal: ${response.text}`);
  assert.equal(response.body?.error, undefined, `unexpected transport error: ${response.text}`);
  return response;
}

// `assert` is imported lazily so this module can be imported by plain scripts that only use types.
import assertDefault from 'node:assert/strict';
function requireAssert() {
  return assertDefault;
}

/**
 * Create the delivered system with test bindings and start it on an ephemeral port.
 *
 * @param {{clockStart?: number, delivery?: object, provision?: boolean, secret?: string}} [options]
 */
/**
 * Remove the first-start demo content (CR-D33) from a freshly provisioned store.
 *
 * The seed marker is deliberately left in place: it is what keeps the seed idempotent, and keeping it
 * means the demo cannot reappear later in the same test store.
 */
function removeSeededDemoForm(storePath) {
  const database = new DatabaseSync(storePath);
  try {
    database.exec('PRAGMA foreign_keys = ON');
    // The seeded demo carries sample ballots, and `recorded_ballot` is append-only by trigger. This is
    // a throwaway fixture store, so the two refusal triggers are dropped for the deletion and the store
    // is never used again. The delivered store keeps them: dropping them here says nothing about the
    // system, and the production schema is what the tests read, not what they write.
    database.exec('DROP TRIGGER IF EXISTS recorded_ballot_refuses_delete');
    for (const ref of ['demo-form-v1', 'demo-form-results-v1']) {
      database.prepare('DELETE FROM recorded_ballot WHERE form_ref = ?').run(ref);
    }
    database.exec('DROP TRIGGER IF EXISTS option_refuses_delete');
    for (const ref of ['demo-form-v1', 'demo-form-results-v1']) {
      database.prepare('DELETE FROM option WHERE form_ref = ?').run(ref);
      database.prepare('DELETE FROM voting_form WHERE form_ref = ?').run(ref);
    }
  } finally {
    database.close();
  }
}

export async function createAcceptanceContext({
  clockStart = BASE_INSTANT,
  delivery,
  provision = true,
  secret = ADMIN_SECRET,
  deliveryMode = 'simulated',
  releaseTransport,
  useSettingsDelivery = false,
  deliveryTransport = undefined,
  directory = undefined,
  // CR-D33 seeds one demo form the first time an empty store is opened. Acceptance contexts start
  // from a store whose demo has been removed, so a test that counts forms counts only its own. The
  // first-start behaviour has its own test; the contexts here describe the system afterwards.
  seedDemoForm = false,
} = {}) {
  const workDirectory = directory ?? mkdtempSync(join(tmpdir(), 'acceptance-'));
  const storePath = join(workDirectory, 'store.sqlite');
  if (provision) provisionAdministrator({ storePath, secret });
  if (seedDemoForm === false) removeSeededDemoForm(storePath);

  const environment = {
    ELECTION_STORE_PATH: storePath,
    ELECTION_PORT: '0',
    ELECTION_HOST: '127.0.0.1',
    ELECTION_DELIVERY_MODE: deliveryMode,
  };
  if (deliveryMode === 'release') {
    environment.ELECTION_SMS_ACCOUNT_SID = 'ACcontracttest';
    environment.ELECTION_SMS_AUTH_TOKEN = 'contract-test-token';
    environment.ELECTION_SMS_FROM = '+852 1111 2222';
    environment.ELECTION_SMS_MESSAGE_TEMPLATE = 'Your COMP3500SEF sign-in code is {code}.';
  }
  const config = loadConfig(environment);
  const transport = deliveryMode === 'release' ? (releaseTransport ?? createRecordingTransport()) : undefined;
  // `useSettingsDelivery` builds the delivered CR-D15 composition: no delivery binding is injected,
  // so createSystem builds the stored-settings delivery and the 000000/random code policy. The
  // transport is injected so a release-mode probe never sends a real message.
  const settingsTransport = deliveryTransport ?? (useSettingsDelivery ? createRecordingTransport() : undefined);
  const boundDelivery =
    delivery ??
    (useSettingsDelivery
      ? undefined
      : deliveryMode === 'release'
        ? createReleaseDelivery({ transport, ...config.release })
        : createSimulatedDelivery());
  const clock = createControllableClock(clockStart);
  const system = createSystem({
    config,
    clock,
    delivery: boundDelivery,
    deliveryTransport: settingsTransport,
  });
  const { port } = await system.start({ host: '127.0.0.1', port: 0 });
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    directory: workDirectory,
    storePath,
    system,
    clock,
    baseUrl,
    secret,
    deliveryMode,
    useSettingsDelivery,
    transport: useSettingsDelivery ? settingsTransport : transport,
    client() {
      return new HttpClient(baseUrl);
    },
    async stop({ preserve = false } = {}) {
      await system.stop();
      if (!preserve) rmSync(workDirectory, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
    },
  };
}

/** Run `fn` with a fresh system and always stop it. */
export async function withAcceptanceContext(options, fn) {
  const context = await createAcceptanceContext(options);
  try {
    return await fn(context);
  } finally {
    await context.stop();
  }
}

/**
 * Forget the delivery requests recorded so far.
 *
 * Registration issues a code (`CR-D30`), so a fixture that creates an account leaves one delivery in
 * the recording transport. A test that counts deliveries must count its own, so it calls this once at
 * the start of its body. It is a helper rather than something the harness does automatically because
 * clearing at the wrong moment would erase the very record a test is about.
 */
export function forgetDeliveryRecord(context) {
  if (context.transport?.requests !== undefined) context.transport.requests.length = 0;
}

// ---------------------------------------------------------------------------------------------
// Fixtures — every one drives the delivered HTTP operations, never a store write.
// ---------------------------------------------------------------------------------------------

export async function signInAdministrator(client, secret = ADMIN_SECRET) {
  const response = await client.post('/api/administrator/sign-in', { secret });
  expectSuccess(response, 200);
  return response.body;
}

export async function administrator(context, secret = context.secret) {
  const client = context.client();
  await signInAdministrator(client, secret);
  return client;
}

/** Create a form through operation 9; the options are part of its documented request. */
export async function createForm(client, { name = 'Voting form', opensAt, closesAt, optionLabels = [] }) {
  const response = await client.post('/api/voting-forms', {
    name,
    opens_at: iso(opensAt),
    closes_at: iso(closesAt),
    options: optionLabels,
  });
  expectSuccess(response, 201);
  return response.body.form;
}

export async function changeOptions(client, formRef, optionLabels) {
  const response = await client.put(`/api/voting-forms/${formRef}/options`, { options: optionLabels });
  expectSuccess(response, 200);
  return response.body.form;
}

export async function changeClosingTime(client, formRef, closesAt) {
  const response = await client.put(`/api/voting-forms/${formRef}/closing-time`, { closes_at: iso(closesAt) });
  expectSuccess(response, 200);
  return response.body.form;
}

/**
 * Create an account the way the delivered system now requires: two steps.
 *
 * `CR-D30` put the code step into registration, so operation 14 no longer takes a name and a phone
 * number. Every test that used to create an account in one call goes through here, which is the point
 * of a shared helper: the fixture changed in one place instead of in sixty.
 */
export async function createAccount(client, name, phoneText) {
  const started = await startRegistration(client, name, phoneText);
  const response = await client.post('/api/accounts', {
    registration_ref: started.registration_ref,
    code: started.sign_in_code,
  });
  expectSuccess(response, 201);
  return response.body.account;
}

/**
 * Create an account and then forget the delivery it caused.
 *
 * Registration issues a code (`CR-D30`), so a fixture that creates an account now leaves one delivery
 * request in the recording transport. A test that counts deliveries is counting the one it causes, not
 * the fixture's, so the fixture clears the record.
 */
export async function createAccountClearingDelivery(context, name, phoneText) {
  const account = await createAccount(context.client(), name, phoneText);
  context.transport.requests.length = 0;
  return account;
}

/** Step one of registration: the server answers with a reference and, on the simulated route, the code. */
export async function startRegistration(client, name, phoneText) {
  const response = await client.post('/api/registration/start', { name, ...phoneParts(phoneText) });
  expectSuccess(response, 200);
  return response.body;
}

/** The raw account-creation request, for the tests that assert its actual outcome. */
export async function requestCreateAccount(client, name, phoneText) {
  const started = await startRegistration(client, name, phoneText);
  return client.post('/api/accounts', { registration_ref: started.registration_ref, code: started.sign_in_code });
}

export async function startVoterSignIn(client, phoneText) {
  const response = await client.post('/api/voter/sign-in/start', phoneParts(phoneText));
  expectSuccess(response, 200);
  return response.body;
}

export async function completeVoterSignIn(client, code) {
  const response = await client.post('/api/voter/sign-in/complete', { code });
  expectSuccess(response, 200);
  return response.body;
}

/** A voter client signed in to the account holding `phoneNumber`, using the simulated code. */
export async function signedInVoter(context, phoneNumber, existingClient) {
  const client = existingClient ?? context.client();
  const started = await startVoterSignIn(client, phoneNumber);
  await completeVoterSignIn(client, started.sign_in_code);
  return client;
}

/** A form created before its opening instant, with options, and the clock left where it was. */
export async function seedForm(context, {
  admin,
  name = 'Voting form',
  labels = ['One', 'Two'],
  opensIn = 60_000,
  duration = 3_600_000,
  now = context.clock.read(),
} = {}) {
  const administratorClient = admin ?? (await administrator(context));
  const opensAt = now + opensIn;
  const closesAt = opensAt + duration;
  const form = await createForm(administratorClient, { name, opensAt, closesAt, optionLabels: labels });
  return { admin: administratorClient, form, opensAt, closesAt };
}

export async function castBallot(client, formRef, optionRefs) {
  return client.post(`/api/voting-forms/${formRef}/ballots`, { option_refs: optionRefs });
}

export async function viewForm(client, formRef) {
  return client.get(`/api/voting-forms/${formRef}`);
}

export async function listForms(client) {
  return client.get('/api/voting-forms');
}

export async function liveCount(client, formRef) {
  return client.get(`/api/voting-forms/${formRef}/live-count`);
}

export async function finalCount(client, formRef) {
  return client.get(`/api/voting-forms/${formRef}/final-count`);
}

export async function deleteForm(client, formRef) {
  return client.delete(`/api/voting-forms/${formRef}`);
}

export async function reissueSignInCode(client, phoneText) {
  return client.post('/api/administrator/sign-in-codes/reissue', phoneParts(phoneText));
}

// ---------------------------------------------------------------------------------------------
// Stored-record inspection (read-only; the counts are computed here from the rows)
// ---------------------------------------------------------------------------------------------

export function readStore(storePath, fn) {
  const database = new DatabaseSync(storePath, { readOnly: true });
  try {
    return fn(database);
  } finally {
    database.close();
  }
}

export function storeRows(storePath, table) {
  return readStore(storePath, (database) => database.prepare(`SELECT * FROM "${table}"`).all().map((row) => ({ ...row })));
}

export function storeColumns(storePath, table) {
  return readStore(storePath, (database) => database.prepare(`PRAGMA table_info("${table}")`).all().map((column) => column.name));
}

export function storeTables(storePath) {
  return readStore(storePath, (database) =>
    database
      .prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all()
      .map((row) => ({ ...row })),
  );
}

/** The recorded-ballot count of a form, computed from the rows. */
export function ballotCount(storePath, formRef) {
  return readStore(storePath, (database) =>
    database.prepare('SELECT COUNT(*) AS count FROM recorded_ballot WHERE form_ref = ?').get(formRef).count,
  );
}

/** The per-option recorded-ballot aggregate of a form, computed from the rows. */
export function ballotAggregate(storePath, formRef) {
  return readStore(storePath, (database) => {
    const rows = database
      .prepare('SELECT option_ref, COUNT(*) AS count FROM recorded_ballot WHERE form_ref = ? GROUP BY option_ref')
      .all(formRef);
    return new Map(rows.map((row) => [row.option_ref, row.count]));
  });
}

/** A deep snapshot of every record type (used by the "nothing else changed" criteria). */
export function storeSnapshot(storePath) {
  return readStore(storePath, (database) => {
    const snapshot = {};
    for (const table of database
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all()) {
      snapshot[table.name] = database
        .prepare(`SELECT * FROM "${table.name}"`)
        .all()
        .map((row) => JSON.stringify(row))
        .sort();
    }
    return snapshot;
  });
}

export function auditEvents(storePath) {
  return readStore(storePath, (database) =>
    database.prepare('SELECT rowid AS sequence, * FROM audit_event ORDER BY rowid').all().map((row) => ({ ...row })),
  );
}

export function signInRows(storePath) {
  return storeRows(storePath, 'sign_in');
}

export function accountRows(storePath) {
  return storeRows(storePath, 'account');
}

export function failingDelivery({ failAttempts = [1] } = {}) {
  return createFailingDelivery({ failAttempts, delegate: createSimulatedDelivery() });
}
