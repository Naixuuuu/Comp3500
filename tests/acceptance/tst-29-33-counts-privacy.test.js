/**
 * Acceptance tests for CR-11..CR-12 (`docs/02-specification.md` §3.11–§3.12): the live and final
 * counts, the account record's personal data, and the masked phone number. One test per acceptance
 * criterion, named by its test id and criterion.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  BASE_INSTANT,
  ballotAggregate,
  castBallot,
  createAccount,
  expectRefusal,
  expectSuccess,
  finalCount,
  liveCount,
  seedForm,
  signedInVoter,
  storeColumns,
  storeRows,
  storeTables,
  viewForm,
  withAcceptanceContext,
} from './support/harness.mjs';

async function closedFormWithBallots(context, labels = ['One', 'Two']) {
  const { admin, form, opensAt, closesAt } = await seedForm(context, { labels });
  await createAccount(admin, 'Voter Count A', '+852 9000 5001');
  await createAccount(admin, 'Voter Count B', '+852 9000 5002');
  const first = await signedInVoter(context, '+852 9000 5001');
  const second = await signedInVoter(context, '+852 9000 5002');
  context.clock.set(opensAt + 1000);
  const view = (await viewForm(context.client(), form.form_ref)).body.form;
  expectSuccess(await castBallot(first, form.form_ref, [view.options[0].option_ref]), 201);
  expectSuccess(await castBallot(second, form.form_ref, [view.options[0].option_ref]), 201);
  return { admin, form, view, first, second, closesAt, opensAt };
}

test('TST-29 — AC-29.1: the live count equals the recorded ballots per option', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, view, opensAt } = await closedFormWithBallots(context);
    context.clock.set(opensAt + 2000);
    const live = (await liveCount(admin, form.form_ref)).body;
    const aggregate = ballotAggregate(context.storePath, form.form_ref);
    for (const option of live.count.options) {
      assert.equal(option.count, aggregate.get(option.option_ref) ?? 0);
      if (option.label === view.options[0].label) assert.equal(option.count, 2);
      if (option.label === view.options[1].label) assert.equal(option.count, 0);
    }
  });
});

test('TST-29 — AC-29.2: a signed-in voter is refused the live count with not_administrator', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form, first, opensAt } = await closedFormWithBallots(context);
    context.clock.set(opensAt + 2000);
    expectRefusal(await liveCount(first, form.form_ref), 'not_administrator');
  });
});

test('TST-29 — AC-29.3: a person not signed in is refused the live count with not_administrator', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form, opensAt } = await closedFormWithBallots(context);
    context.clock.set(opensAt + 2000);
    expectRefusal(await liveCount(context.client(), form.form_ref), 'not_administrator');
  });
});

test('TST-30 — AC-30.1: a signed-in voter sees the final count equal to the recorded ballots per option', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form, view, first, closesAt } = await closedFormWithBallots(context);
    context.clock.set(closesAt + 1000);
    const final = (await finalCount(first, form.form_ref)).body;
    const aggregate = ballotAggregate(context.storePath, form.form_ref);
    for (const option of final.count.options) assert.equal(option.count, aggregate.get(option.option_ref) ?? 0);
    assert.equal(final.form_ref, form.form_ref);
    void view;
  });
});

test('TST-30 — AC-30.2: the administrator sees the same per-option final count', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, view, first, closesAt } = await closedFormWithBallots(context);
    context.clock.set(closesAt + 1000);
    const voterFinal = (await finalCount(first, form.form_ref)).body.count.options;
    const adminFinal = (await finalCount(admin, form.form_ref)).body.count.options;
    assert.deepEqual(
      adminFinal.map((option) => [option.option_ref, option.count]),
      voterFinal.map((option) => [option.option_ref, option.count]),
    );
    assert.equal(adminFinal.find((option) => option.option_ref === view.options[0].option_ref).count, 2);
  });
});

test('TST-30 — AC-30.3: a person not signed in is refused the final count with not_signed_in', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form, closesAt } = await closedFormWithBallots(context);
    context.clock.set(closesAt + 1000);
    expectRefusal(await finalCount(context.client(), form.form_ref), 'not_signed_in');
  });
});

test('TST-30 — AC-30.4: while a form is open, the final count is refused final_count_not_available', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form, first, opensAt } = await closedFormWithBallots(context);
    context.clock.set(opensAt + 2000);
    expectRefusal(await finalCount(first, form.form_ref), 'final_count_not_available');
  });
});

test('TST-31 — AC-31.1: an account created through the operation holds its name and one phone number', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    const created = await createAccount(admin, 'Account Name', '+852 9000 5003');
    assert.equal(created.name, 'Account Name');
    assert.match(created.masked_phone, /^\*+\d{2}$/);
    const rows = storeRows(context.storePath, 'account').filter((row) => row.name === 'Account Name');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].phone_number, '+852 9000 5003');
  });
});

test('TST-31 — AC-31.2: a duplicate phone number is refused phone_taken and the existing account is unchanged', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    await createAccount(admin, 'Original', '+852 9000 5004');
    const before = storeRows(context.storePath, 'account');
    expectRefusal(await admin.post('/api/accounts', { name: 'Duplicate', phone_number: '+852 9000 5004' }), 'phone_taken');
    assert.deepEqual(storeRows(context.storePath, 'account'), before);
  });
});

test('TST-31 — AC-31.3: each account record holds exactly one phone number and no account holds more', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    await createAccount(admin, 'A', '+852 9000 5005');
    await createAccount(admin, 'B', '+852 9000 5006');
    const columns = storeColumns(context.storePath, 'account');
    assert.deepEqual(columns, ['account_ref', 'name', 'phone_number']);
    const rows = storeRows(context.storePath, 'account');
    assert.equal(rows.length, 2);
    assert.deepEqual(new Set(rows.map((row) => row.phone_number)), new Set(['+852 9000 5005', '+852 9000 5006']));
  });
});

test('TST-31 — AC-31.4: an account creation by someone not administrator — including a signed-in voter — is refused', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    await createAccount(admin, 'Voter Creator', '+852 9000 5007');
    const voter = await signedInVoter(context, '+852 9000 5007');
    const before = storeRows(context.storePath, 'account').length;
    expectRefusal(await voter.post('/api/accounts', { name: 'Sneaky', phone_number: '+852 9000 5008' }), 'not_administrator');
    expectRefusal(await context.client().post('/api/accounts', { name: 'Anon', phone_number: '+852 9000 5009' }), 'not_administrator');
    assert.equal(storeRows(context.storePath, 'account').length, before);
  });
});

test('TST-32 — AC-32.1: after creation and sign-in use the only personal data stored is a name and one phone number', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    await createAccount(admin, 'Personal Name', '+852 9000 5010');
    await signedInVoter(context, '+852 9000 5010');
    const phoneColumns = [];
    const nameColumns = [];
    for (const table of storeTables(context.storePath)) {
      for (const column of storeColumns(context.storePath, table.name)) {
        if (/phone/i.test(column)) phoneColumns.push(`${table.name}.${column}`);
        if (/name/i.test(column)) nameColumns.push(`${table.name}.${column}`);
      }
    }
    assert.deepEqual(phoneColumns, ['account.phone_number'], 'only the account record may hold a phone number');
    assert.ok(nameColumns.includes('account.name'));
    assert.ok(nameColumns.every((column) => ['account.name', 'voting_form.name'].includes(column)), `unexpected name column: ${nameColumns}`);
    const serialisedRows = storeTables(context.storePath).flatMap((table) =>
      storeRows(context.storePath, table.name).map((row) => JSON.stringify(row)),
    );
    assert.equal(serialisedRows.filter((row) => row.includes('Personal Name')).length, 1);
    assert.equal(serialisedRows.filter((row) => row.includes('+852 9000 5010')).length, 1);
  });
});

test('TST-33 — AC-33.1: every interface that shows a phone number shows it masked and never full', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    const created = await createAccount(admin, 'Mask Test', '+852 9000 5011');
    assert.match(created.masked_phone, /^\*+\d{2}$/);
    assert.equal(created.masked_phone.slice(-2), '11');
    const started = await signedInVoter(context, '+852 9000 5011');
    void started;
    const voter = context.client();
    const start = await voter.post('/api/voter/sign-in/start', { phone_number: '+852 9000 5011' });
    expectSuccess(start, 200);
    assert.match(start.body.masked_phone, /^\*+\d{2}$/);
    for (const response of [...admin.history, ...voter.history]) {
      assert.ok(!response.text.includes('+852 9000 5011'), `a response shows the full phone number: ${response.text}`);
    }
  });
});
