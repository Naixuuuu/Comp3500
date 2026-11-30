/**
 * TST-31, TST-32, TST-33 — one phone number per account and no other personal data, accounts created
 * by an administrator, and every phone display masked (CR-12; AC-31.1 … AC-33.1).
 *
 * AC-31.1's "the account exists with that name and that one phone number" has no view-account
 * operation to observe it through, so the assertion reads the stored account row directly (C-8); the
 * phone's belongingness is also observable through the sign-in lookup. The wider claim of AC-32.1
 * (no other stored record holds personal data) is the inspection INS-2, not this test.
 *
 * The client-rendering half of AC-33.1 is deferred: the client does not exist in this round, so the
 * assertion covers every server response and registered interface value, and the round log records
 * the deferred rendered half.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createFailingDelivery } from '../../src/server/src/infrastructure/delivery-failing.js';
import { createSimulatedDelivery } from '../../src/server/src/infrastructure/delivery-simulated.js';
import { expectRefusal, expectSuccess } from '../helpers/http.js';
import {
  administrator,
  completeVoterSignIn,
  createAccount,
  createVotingForm,
  setOptions,
  signedInVoter,
  startVoterSignIn,
} from '../helpers/seed.js';
import { columnsOf, rowCount, rowsOf, schemaObjects, tableNames, withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

function accountRows(storePath) {
  return withStore(storePath, (database) =>
    rowsOf(database, 'account')
      .map((row) => ({ ...row }))
      .sort((left, right) => left.phone_number.localeCompare(right.phone_number)),
  );
}

test('TST-31/AC-31.1: an administrator creates an account with a name and one phone number', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    const phoneNumber = '+852 9000 3101';
    const created = await createAccount(admin, 'Voter One', phoneNumber);
    assert.equal(created.masked_phone, '************01');

    const stored = accountRows(context.storePath);
    assert.equal(stored.length, 1);
    assert.equal(stored[0].name, 'Voter One');
    assert.equal(stored[0].phone_number, phoneNumber);
    assert.equal(typeof stored[0].account_ref, 'string');

    // The number belongs to the account: starting sign-in with it resolves to that account's number.
    const started = await startVoterSignIn(context.client(), phoneNumber);
    assert.equal(started.masked_phone, '************01');
  });
});

test('TST-31/AC-31.2: a duplicate phone number is refused phone_taken and the existing account is unchanged', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    await createAccount(admin, 'Voter One', '+852 9000 3102');
    const before = accountRows(context.storePath);
    expectRefusal(await admin.post('/api/accounts', { name: 'Voter Two', phone_number: '+852 9000 3102' }), 'phone_taken');
    const after = accountRows(context.storePath);
    assert.deepEqual(after, before, 'no account may be created and the existing account must be unchanged');
  });
});

test('TST-31/AC-31.3: every account record holds exactly one phone number and never more', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    await createAccount(admin, 'Voter One', '+852 9000 3103');
    await createAccount(admin, 'Voter Two', '+852 9000 3104');

    const inspected = withStore(context.storePath, (database) => {
      const accountColumns = columnsOf(database, 'account').map((column) => column.name);
      const phoneBearingColumns = [];
      for (const table of tableNames(database)) {
        for (const column of columnsOf(database, table)) {
          if (column.name.includes('phone')) phoneBearingColumns.push(`${table}.${column.name}`);
        }
      }
      const accounts = rowsOf(database, 'account').map((row) => ({ ...row }));
      return { accountColumns, phoneBearingColumns, accounts };
    });

    assert.deepEqual(inspected.accountColumns, ['account_ref', 'name', 'phone_number'], 'the account record has exactly one phone field');
    assert.deepEqual(inspected.phoneBearingColumns, ['account.phone_number'], 'the phone number has exactly one stored home');
    assert.equal(inspected.accounts.length, 2);
    for (const account of inspected.accounts) {
      assert.equal(typeof account.phone_number, 'string');
      assert.notEqual(account.phone_number.length, 0);
    }
  });
});

test('TST-31/AC-31.4: account creation without administrator entitlement is refused', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    await setOptions(admin, form.form_ref, ['One', 'Two']);
    await createAccount(admin, 'Voter', '+852 9000 3105');
    context.clock.set(now + 70_000);
    const voter = await signedInVoter(context, '+852 9000 3105');
    const before = accountRows(context.storePath);

    for (const requester of [context.client(), voter]) {
      expectRefusal(await requester.post('/api/accounts', { name: 'Refused', phone_number: '+852 9000 3106' }), 'not_administrator');
    }
    assert.deepEqual(accountRows(context.storePath), before, 'no account may be created without entitlement');
  });
});

test('TST-32/AC-32.1: the account record holds only a name and one phone number as personal data', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    await createAccount(admin, 'Voter One', '+852 9000 3107');
    await startVoterSignIn(context.client(), '+852 9000 3107');

    const inspected = withStore(context.storePath, (database) => ({
      columns: columnsOf(database, 'account').map((column) => column.name),
      rows: rowsOf(database, 'account').map((row) => ({ ...row })),
    }));
    // The account record's non-key columns are exactly the two personal values CR-12 allows.
    assert.deepEqual(inspected.columns, ['account_ref', 'name', 'phone_number']);
    for (const row of inspected.rows) {
      assert.equal(row.name, 'Voter One');
      assert.equal(row.phone_number, '+852 9000 3107');
      assert.deepEqual(Object.keys(row).sort(), ['account_ref', 'name', 'phone_number']);
    }
    // The wider negative — that no other stored record type holds personal data — is INS-2
    // (tests/inspection/ins-2-record-types.test.js), not this test (NE-3).
  });
});

test('TST-33/AC-33.1: every server interface that shows a phone number shows it masked', async () => {
  await withSystem({}, async (context) => {
    const fullNumber = '+852 9000 3108';
    const expectedMasked = '************08';
    const admin = await administrator(context);
    const created = await createAccount(admin, 'Voter', fullNumber);
    assert.equal(created.masked_phone, expectedMasked);

    const voter = context.client();
    const started = await startVoterSignIn(voter, fullNumber);
    assert.equal(started.masked_phone, expectedMasked);

    // Every response either client received must be free of the full number, and every phone value
    // that appears must be the documented mask.
    const responses = [...admin.history, ...voter.history];
    for (const response of responses) {
      assert.ok(!response.text.includes(fullNumber), `a response contains the full phone number: ${response.text}`);
    }
    const phoneValues = responses
      .flatMap((response) => [
        response.body?.masked_phone,
        response.body?.account?.masked_phone,
        ...(Array.isArray(response.body?.failed_sign_ins)
          ? response.body.failed_sign_ins.map((failure) => failure.masked_phone)
          : []),
      ])
      .filter((value) => typeof value === 'string');
    assert.ok(phoneValues.length >= 2, 'the interfaces that show the number must be exercised');
    for (const value of phoneValues) {
      assert.equal(value, expectedMasked);
      assert.notEqual(value, fullNumber);
    }
    assert.equal(created.name, 'Voter');
    // The rendered-client half is deferred (no client exists this round); the round log records it.
  });
});

test('TST-33/AC-33.1: the recorded-failure list shows the phone number masked', async () => {
  const failingDelivery = createFailingDelivery({ failAttempts: [1], delegate: createSimulatedDelivery() });
  await withSystem({ delivery: failingDelivery }, async (context) => {
    const fullNumber = '+852 9000 3109';
    const expectedMasked = '************09';
    const admin = await administrator(context);
    await createAccount(admin, 'Voter', fullNumber);
    const voter = context.client();
    expectRefusal(await voter.post('/api/voter/sign-in/start', { phone_number: fullNumber }), 'code_delivery_failed');

    const response = expectSuccess(await admin.get('/api/failed-sign-ins'), 200);
    assert.equal(response.body.failed_sign_ins.length, 1);
    assert.equal(response.body.failed_sign_ins[0].masked_phone, expectedMasked);
    assert.ok(!response.text.includes(fullNumber));
  });
});
