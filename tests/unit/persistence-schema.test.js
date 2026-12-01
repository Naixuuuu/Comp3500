/**
 * Unit tests for the schema itself: the eleven records, the keys and constraints the data model
 * defines, the two `WITHOUT ROWID` tables, and the append-only rules. These are the tests that make
 * the design's "second line" a property of the delivered store rather than a paragraph.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SCHEMA_STATEMENTS } from '../../src/server/src/model/persistence/schema.js';
import { attemptWrite, inspect, seedAccount, seedForm, withStore } from './helpers.mjs';

test('schema: the eleven records exist', () => {
  withStore((store) => {
    const tables = inspect(store, "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .map((row) => row.name)
      .filter((name) => !name.startsWith('sqlite_'));
    assert.deepEqual(tables, [
      'account',
      'account_right',
      'administrator_identity',
      'audit_event',
      'delivery_settings',
      'option',
      'pending_registration',
      'recorded_ballot',
      'seed_marker',
      'sign_in',
      'voting_form',
    ]);
  });
});

test('schema: the first-start demo content is seeded once and never re-created', () => {
  withStore((store) => {
    const forms = inspect(store, 'SELECT form_ref, name FROM voting_form');
    // CR-D33: two demo forms - one open for voting, one closed with sample results.
    assert.equal(forms.length, 2);
    assert.deepEqual(forms.map((form) => form.form_ref).sort(), ['demo-form-results-v1', 'demo-form-v1']);
    for (const form of forms) assert.match(form.name, /^Demo: .*\(sample data/);
    const options = inspect(store, 'SELECT option_ref FROM option ORDER BY position');
    assert.equal(options.length, 6);
    const ballots = inspect(store, 'SELECT form_ref FROM recorded_ballot');
    assert.equal(ballots.length, 6, 'the closed demo carries sample ballots so a result can be seen');
    assert.ok(ballots.every((ballot) => ballot.form_ref === 'demo-form-results-v1'));
    const marker = inspect(store, "SELECT seed_key FROM seed_marker WHERE seed_key = 'demo-form-v1'");
    assert.equal(marker.length, 1);
  });
});

test('schema: recorded_ballot and account_right are WITHOUT ROWID; the other nine are ordinary tables', () => {
  withStore((store) => {
    const definitions = inspect(
      store,
      "SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
    );
    const byName = new Map(definitions.map((row) => [row.name, row.sql]));
    assert.match(byName.get('recorded_ballot'), /WITHOUT ROWID/i);
    assert.match(byName.get('account_right'), /WITHOUT ROWID/i);
    for (const name of [
      'voting_form',
      'option',
      'account',
      'administrator_identity',
      'delivery_settings',
      'sign_in',
      'audit_event',
      'pending_registration',
      'seed_marker',
    ]) {
      assert.doesNotMatch(byName.get(name), /WITHOUT ROWID/i, `${name} should be an ordinary table`);
    }
  });
});

test('schema: the two privacy-critical records have exactly their declared columns and no rowid', () => {
  withStore((store) => {
    const ballotColumns = inspect(store, 'PRAGMA table_info(recorded_ballot)').map((row) => row.name);
    assert.deepEqual(ballotColumns, ['form_ref', 'ballot_nonce', 'option_ref']);
    const rightColumns = inspect(store, 'PRAGMA table_info(account_right)').map((row) => row.name);
    assert.deepEqual(rightColumns, ['form_ref', 'account_ref']);
    // A WITHOUT ROWID table has no selectable rowid; asking for one is an error, not a value.
    assert.throws(() => inspect(store, 'SELECT rowid FROM recorded_ballot'));
    assert.throws(() => inspect(store, 'SELECT rowid FROM account_right'));
  });
});

test('schema: no record carries a time, sequence, stored count or stored phase column', () => {
  const forbidden = /created|updated|timestamp|sequence|ordinal|phase|closed|expiry|expires/i;
  withStore((store) => {
    for (const table of [
      'voting_form',
      'option',
      'recorded_ballot',
      'account_right',
      'account',
      'administrator_identity',
      'sign_in',
      'audit_event',
    ]) {
      const columns = inspect(store, `PRAGMA table_info(${table})`).map((row) => row.name);
      for (const column of columns) {
        assert.equal(
          forbidden.test(column),
          false,
          `${table}.${column} looks like an ordinal, time or stored count the data model forbids`,
        );
      }
    }
  });
});

test('schema: the DDL declares no store clock default and no autoincrement', () => {
  const ddl = SCHEMA_STATEMENTS.join('\n');
  assert.doesNotMatch(ddl, /CURRENT_TIMESTAMP/i);
  assert.doesNotMatch(ddl, /AUTOINCREMENT/i);
  assert.doesNotMatch(ddl, /DEFAULT\s+\(/i);
});

test('schema: the administrator identity is the fixed singleton key (S-6)', () => {
  withStore((store) => {
    store.runTransaction((transaction) => transaction.signIn.provisionAdministrator('scrypt$aa$bb'));
    // Re-provisioning the same fixed key replaces the verifier; it never creates a second identity.
    store.runTransaction((transaction) => transaction.signIn.provisionAdministrator('scrypt$cc$dd'));
    assert.equal(inspect(store, 'SELECT COUNT(*) AS count FROM administrator_identity')[0].count, 1);
    // A second identity with another key is refused by the schema's CHECK.
    assert.throws(
      () =>
        attemptWrite(
          store,
          "INSERT INTO administrator_identity (administrator_key, credential_verifier) VALUES ('second', 'x')",
        ),
      /CHECK constraint/,
    );
  });
});

test('schema: one FR-36 row per (form, account); the second insert is a typed duplicate, not a throw', () => {
  withStore((store) => {
    seedAccount(store);
    seedForm(store);
    const first = store.repositories.accountRight.insert({ formRef: 'f1', accountRef: 'a1' });
    assert.equal(first.outcome, 'inserted');
    const second = store.repositories.accountRight.insert({ formRef: 'f1', accountRef: 'a1' });
    assert.equal(second.outcome, 'duplicate');
    // A second account on the same form is a different pair and is allowed.
    seedAccount(store, { accountRef: 'a2', phoneNumber: '+852 9999 0000' });
    assert.equal(
      store.repositories.accountRight.insert({ formRef: 'f1', accountRef: 'a2' }).outcome,
      'inserted',
    );
  });
});

test('schema: the account phone number is unique, exact text (S-1, ADR-011)', () => {
  withStore((store) => {
    seedAccount(store, { phoneNumber: '555 0100' });
    assert.equal(
      store.repositories.account.insert({ accountRef: 'a2', name: 'Bob', phoneNumber: '555 0100' }).outcome,
      'phone_taken',
    );
    // No trimming is invented: the padded text is a different number.
    assert.equal(
      store.repositories.account.insert({ accountRef: 'a3', name: 'Cy', phoneNumber: ' 555 0100' }).outcome,
      'inserted',
    );
  });
});

test('schema: a ballot naming another form’s option is unrepresentable (S-3)', () => {
  withStore((store) => {
    seedForm(store, { formRef: 'f1' });
    seedForm(store, {
      formRef: 'f2',
      options: [{ optionRef: 'o3', label: 'Other', position: 0 }],
    });
    const outcome = store.repositories.ballot.insert({
      formRef: 'f1',
      ballotNonce: 'n1',
      optionRef: 'o3',
    });
    assert.equal(outcome.outcome, 'reference_missing');
    // The demo seed carries sample ballots on its own form; this test counts only f1's.
    assert.equal(
      inspect(store, "SELECT COUNT(*) AS count FROM recorded_ballot WHERE form_ref = 'f1'")[0].count,
      0,
    );
  });
});

test('schema: a form holding a ballot cannot be deleted (S-4, FR-7/FR-13)', () => {
  withStore((store) => {
    seedAccount(store);
    seedForm(store);
    store.repositories.ballot.insert({ formRef: 'f1', ballotNonce: 'n1', optionRef: 'o1' });
    assert.equal(store.repositories.form.delete('f1').outcome, 'form_has_ballots');
    // An empty form is deletable and its options disappear with it.
    seedForm(store, { formRef: 'f2', options: [{ optionRef: 'other', label: 'Other', position: 0 }] });
    assert.equal(store.repositories.form.delete('f2').outcome, 'deleted');
    assert.equal(inspect(store, "SELECT COUNT(*) AS count FROM option WHERE form_ref = 'f2'")[0].count, 0);
  });
});

test('schema: the ballot, the FR-36 record and the audit event refuse UPDATE and DELETE (S-5)', () => {
  withStore((store) => {
    seedAccount(store);
    seedForm(store);
    store.repositories.ballot.insert({ formRef: 'f1', ballotNonce: 'n1', optionRef: 'o1' });
    store.repositories.accountRight.insert({ formRef: 'f1', accountRef: 'a1' });
    const signInRef = 's1';
    store.runTransaction((transaction) => {
      transaction.signIn.insert({
        signInRef,
        subjectKind: 'account',
        subjectRef: 'a1',
        state: 'started',
        codeDigest: 'a'.repeat(64),
        deliveryState: 'delivered',
      });
      transaction.auditEvent.insert({
        eventRef: 'e1',
        eventKind: 'sign_in_code_generated',
        signInRef,
        accountRef: 'a1',
        deliveryRoute: 'simulated',
        codeValue: '123456',
      });
    });

    const attempts = [
      'UPDATE recorded_ballot SET option_ref = option_ref',
      'DELETE FROM recorded_ballot',
      'UPDATE account_right SET account_ref = account_ref',
      'DELETE FROM account_right',
      'UPDATE audit_event SET code_value = code_value',
      'DELETE FROM audit_event',
    ];
    for (const sql of attempts) {
      assert.throws(() => attemptWrite(store, sql), /append-only/, sql);
    }
  });
});

test('schema: sign_in state and kind combinations are CHECK-constrained (S-14)', () => {
  withStore((store) => {
    seedAccount(store);
    assert.throws(() =>
      store.runTransaction((transaction) =>
        transaction.signIn.insert({
          signInRef: 'bad1',
          subjectKind: 'account',
          subjectRef: 'a1',
          state: 'started',
          codeDigest: null,
          deliveryState: 'delivered',
        }),
      ),
    );
    assert.throws(() =>
      store.runTransaction((transaction) =>
        transaction.signIn.insert({
          signInRef: 'bad2',
          subjectKind: 'administrator',
          subjectRef: 'administrator',
          state: 'started',
          codeDigest: 'a'.repeat(64),
          deliveryState: 'delivered',
        }),
      ),
    );
    assert.throws(() =>
      store.runTransaction((transaction) =>
        transaction.signIn.insert({
          signInRef: 'bad3',
          subjectKind: 'account',
          subjectRef: 'a1',
          state: 'completed',
          codeDigest: 'a'.repeat(64),
          deliveryState: null,
        }),
      ),
    );
  });
});

test('schema: audit events have a closed kind set and code_value only for the two simulated events (S-13)', () => {
  withStore((store) => {
    seedAccount(store);
    store.runTransaction((transaction) => {
      transaction.signIn.insert({
        signInRef: 's1',
        subjectKind: 'account',
        subjectRef: 'a1',
        state: 'started',
        codeDigest: 'a'.repeat(64),
        deliveryState: 'failed',
      });
    });
    // A release event must not carry the plaintext code.
    assert.throws(() =>
      store.runTransaction((transaction) =>
        transaction.auditEvent.insert({
          eventRef: 'e1',
          eventKind: 'sign_in_code_generated',
          signInRef: 's1',
          accountRef: 'a1',
          deliveryRoute: 'release',
          codeValue: '123456',
        }),
      ),
    );
    // A simulated generated event must carry the code the screen showed.
    assert.throws(() =>
      store.runTransaction((transaction) =>
        transaction.auditEvent.insert({
          eventRef: 'e2',
          eventKind: 'sign_in_code_generated',
          signInRef: 's1',
          accountRef: 'a1',
          deliveryRoute: 'simulated',
          codeValue: null,
        }),
      ),
    );
    // A cast event is not in the closed set (no ballot cast is an audit event).
    assert.throws(() =>
      store.runTransaction((transaction) =>
        transaction.auditEvent.insert({
          eventRef: 'e3',
          eventKind: 'ballot_cast',
          signInRef: 's1',
          accountRef: 'a1',
          deliveryRoute: 'simulated',
          codeValue: null,
        }),
      ),
    );
  });
});
