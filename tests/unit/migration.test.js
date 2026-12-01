/**
 * Unit tests for the phone canonicalisation migration (`docs/05-data-model.md` §5.4; `ADR-011`
 * Amendment 2). The decisive property: a store that cannot be migrated refuses to start and is left
 * exactly as it was — no partial change.
 */

import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { test } from 'node:test';

import { createStore } from '../../src/server/src/model/persistence/database.js';
import { withTemporaryDirectory } from './helpers.mjs';

function seedLegacyStore(path, accounts) {
  const store = createStore({ path });
  store.runTransaction((transaction) => {
    for (const [accountRef, phoneNumber] of accounts) {
      transaction.account.insert({ accountRef, name: `Name ${accountRef}`, phoneNumber });
    }
  });
  store.close();
}

function storedPhones(path) {
  const reader = new DatabaseSync(path, { readOnly: true });
  try {
    return reader.prepare('SELECT account_ref, phone_number FROM account ORDER BY account_ref').all();
  } finally {
    reader.close();
  }
}

test('migration: a fresh canonical store is a no-op and needs no legacy calling code', () => {
  withTemporaryDirectory((directory) => {
    const path = join(directory, 'store.sqlite');
    const store = createStore({ path });
    store.runTransaction((transaction) => {
      transaction.account.insert({ accountRef: 'a1', name: 'Ada', phoneNumber: '+85291234567' });
    });
    store.close();

    const reopened = createStore({ path });
    assert.equal(reopened.repositories.account.findByPhone('+85291234567').name, 'Ada');
    reopened.close();
    assert.deepEqual(
      storedPhones(path).map((row) => ({ account_ref: row.account_ref, phone_number: row.phone_number })),
      [{ account_ref: 'a1', phone_number: '+85291234567' }],
    );
  });
});

test('migration: legacy national numbers are converted once, in the open transaction', () => {
  withTemporaryDirectory((directory) => {
    const path = join(directory, 'store.sqlite');
    seedLegacyStore(path, [
      ['a1', '9123 4567'],
      ['a2', '020 7946 0958'],
      ['a3', '+44 20 7946 0000'],
    ]);
    const migrated = createStore({ path, legacyCallingCode: '852' });
    try {
      assert.equal(migrated.repositories.account.findByPhone('+85291234567').name, 'Name a1');
      assert.equal(migrated.repositories.account.findByPhone('+85202079460958').name, 'Name a2');
      assert.equal(migrated.repositories.account.findByPhone('+442079460000').name, 'Name a3');
    } finally {
      migrated.close();
    }
    // A second open is a no-op: the values are already canonical.
    const again = createStore({ path });
    again.close();
    assert.deepEqual(
      storedPhones(path).map((row) => row.phone_number),
      ['+85291234567', '+85202079460958', '+442079460000'],
    );
  });
});

test('migration abort: two values collapsing to one canonical value refuses to start and changes nothing', () => {
  withTemporaryDirectory((directory) => {
    const path = join(directory, 'store.sqlite');
    seedLegacyStore(path, [
      ['a1', '9123 4567'],
      ['a2', '+85291234567'],
    ]);
    const before = storedPhones(path);
    assert.throws(
      () => createStore({ path, legacyCallingCode: '852' }),
      /both canonicalise to the same phone number/,
    );
    assert.deepEqual(storedPhones(path), before, 'the rollback leaves every record as it was');
  });
});

test('migration abort: an unconvertible value refuses to start and changes nothing', () => {
  withTemporaryDirectory((directory) => {
    const path = join(directory, 'store.sqlite');
    seedLegacyStore(path, [
      ['a1', '9123 4567'],
      ['a2', 'no digits at all'],
      ['a3', '020 7946 0958'],
    ]);
    const before = storedPhones(path);
    assert.throws(() => createStore({ path, legacyCallingCode: '852' }), /cannot convert/);
    assert.deepEqual(storedPhones(path), before);
  });
});

test('migration abort: a legacy national number without a configured calling code refuses to start', () => {
  withTemporaryDirectory((directory) => {
    const path = join(directory, 'store.sqlite');
    seedLegacyStore(path, [['a1', '9123 4567']]);
    const before = storedPhones(path);
    assert.throws(
      () => createStore({ path }),
      /ELECTION_LEGACY_CALLING_CODE is not set/,
    );
    assert.deepEqual(storedPhones(path), before);
  });
});

test('migration abort message: the operator can see which stored value failed', () => {
  withTemporaryDirectory((directory) => {
    const path = join(directory, 'store.sqlite');
    seedLegacyStore(path, [['a7', 'letters']]);
    assert.throws(
      () => createStore({ path, legacyCallingCode: '852' }),
      (error) => error.message.includes('account a7') && error.message.includes('no usable digits'),
    );
  });
});
