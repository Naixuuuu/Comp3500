/**
 * Acceptance tests for CR-11..CR-12 (`docs/02-specification.md` §3.11–§3.12): the live and final
 * counts, the account record's personal data, and the masked phone number. One test per acceptance
 * criterion, named by its test id and criterion.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  BASE_INSTANT,
  administrator,
  ballotAggregate,
  castBallot,
  canonicalPhone,
  createAccount,
  expectRefusal,
  expectSuccess,
  finalCount,
  liveCount,
  phoneParts,
  requestCreateAccount,
  seedForm,
  signedInVoter,
  storeColumns,
  storeRows,
  storeTables,
  viewForm,
  withAcceptanceContext,
  startRegistration,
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

test('TST-30 — AC-30.3: a person not signed in receives the final count once the form has closed', async () => {
  // CR-D36: the customer asked to see the result without signing in. The live count stays
  // administrator-only (CR-11); the RESULT is public once the form has closed.
  await withAcceptanceContext({}, async (context) => {
    const { form, closesAt } = await closedFormWithBallots(context);
    context.clock.set(closesAt + 1000);
    expectSuccess(await finalCount(context.client(), form.form_ref), 200);
  });
});

test('TST-30 — AC-30.4: while a form is open, the final count is refused final_count_not_available', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form, first, opensAt } = await closedFormWithBallots(context);
    context.clock.set(opensAt + 2000);
    expectRefusal(await finalCount(first, form.form_ref), 'final_count_not_available');
  });
});

test('TST-31 — AC-31.1: a person who is not signed in creates an account holding the name and one phone number', async () => {
  await withAcceptanceContext({}, async (context) => {
    const person = context.client();
    const response = await requestCreateAccount(person, 'Account Name', '+852 9000 5003');
    expectSuccess(response, 201);
    const created = response.body.account;
    assert.equal(created.name, 'Account Name');
    assert.match(created.masked_phone, /^\+\*{12}\d{2}$/, 'the mask is the canonical +, twelve stars and the last two national digits');
    assert.equal(created.masked_phone.slice(-2), '03');
    const rows = storeRows(context.storePath, 'account').filter((row) => row.name === 'Account Name');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].phone_number, canonicalPhone('+852 9000 5003'));
  });
});

test('TST-31 — AC-31.2: two spellings of one number collapse to one account and the second is refused phone_taken', async () => {
  await withAcceptanceContext({}, async (context) => {
    const person = context.client();
    const firstStarted = await startRegistration(person, 'Spelling One', '+852 9000 5012');
    const first = await person.post('/api/accounts', {
      registration_ref: firstStarted.registration_ref,
      code: firstStarted.sign_in_code,
    });
    expectSuccess(first, 201);
    const before = storeRows(context.storePath, 'account');
    // CR-D30: a number that already belongs to an account is refused when the registration STARTS,
    // before a code is spent. That is a stronger guarantee than refusing at completion.
    const second = await person.post('/api/registration/start', {
      name: 'Spelling Two',
      calling_code: '852',
      national_number: '90005012',
    });
    expectRefusal(second, 'phone_taken');
    const after = storeRows(context.storePath, 'account');
    assert.deepEqual(after, before, 'the existing account is unchanged and no second account exists');
    assert.equal(after.length, 1);
    assert.equal(after[0].phone_number, '+85290005012', 'the stored value is the canonical form');
  });
});

test('TST-31 — AC-31.3: each account record holds exactly one phone number and no account holds more', async () => {
  await withAcceptanceContext({}, async (context) => {
    const person = context.client();
    await createAccount(person, 'A', '+852 9000 5005');
    await createAccount(person, 'B', '+852 9000 5006');
    const columns = storeColumns(context.storePath, 'account');
    assert.deepEqual(columns, ['account_ref', 'name', 'phone_number']);
    const rows = storeRows(context.storePath, 'account');
    assert.equal(rows.length, 2);
    assert.deepEqual(
      new Set(rows.map((row) => row.phone_number)),
      new Set([canonicalPhone('+852 9000 5005'), canonicalPhone('+852 9000 5006')]),
    );
  });
});

test('TST-31 — AC-31.4: anyone may create an account — signed in or not, administrator included — with no not_administrator', async () => {
  await withAcceptanceContext({}, async (context) => {
    // Case 1: a person who is not signed in.
    expectSuccess(await requestCreateAccount(context.client(), 'Unsigned Person', '+852 9000 5007'), 201);

    // Case 2: a signed-in voter.
    const admin = await administrator(context);
    await createAccount(admin, 'Existing Voter', '+852 9000 5008');
    const voter = await signedInVoter(context, '+852 9000 5008');
    expectSuccess(await requestCreateAccount(voter, 'Voter Creates Another', '+852 9000 5009'), 201);

    // Case 3: a signed-in administrator gets the same behaviour, not not_administrator.
    const administratorResponse = await requestCreateAccount(admin, 'Administrator Creates', '+852 9000 5010');
    expectSuccess(administratorResponse, 201);
    assert.notEqual(administratorResponse.body.refusal, 'not_administrator');

    // Case 4: a duplicate canonical number is phone_taken for an administrator too.
    expectRefusal(
      await admin.post('/api/registration/start', { name: 'Administrator Duplicate', ...phoneParts('+852 9000 5010') }),
      'phone_taken',
    );

    const rows = storeRows(context.storePath, 'account');
    assert.equal(rows.length, 4, 'unsigned, voter-created, administrator-created and the existing voter account');
    const phones = rows.map((row) => row.phone_number);
    assert.equal(new Set(phones).size, phones.length, 'one number per account');
  });
});

test('TST-32 — AC-32.1: after creation and sign-in use the only personal data stored is a name and one phone number', async () => {
  await withAcceptanceContext({}, async (context) => {
    const person = context.client();
    const created = await createAccount(person, 'Personal Name', '+852 9000 5011');
    void created;
    await signedInVoter(context, '+852 9000 5011');
    const phoneColumns = [];
    const nameColumns = [];
    for (const table of storeTables(context.storePath)) {
      for (const column of storeColumns(context.storePath, table.name)) {
        if (/phone/i.test(column)) phoneColumns.push(`${table.name}.${column}`);
        if (/name/i.test(column)) nameColumns.push(`${table.name}.${column}`);
      }
    }
    // CR-D30 added one more place a phone number lives: a PENDING registration, which must hold it so the
  // completion can find it. It is deleted the moment the registration completes or is superseded, so the
  // account table is still the only durable home for it. That is the property this assertion protects.
  assert.deepEqual(
    phoneColumns,
    ['account.phone_number', 'pending_registration.phone_number'],
    'a phone number lives only in the account record and in a pending registration that is deleted on completion',
  );
    assert.ok(nameColumns.includes('account.name'));
    assert.ok(
      nameColumns.every((column) => // CR-D30 added pending_registration.name: the typed name waits there until the code is accepted
      // and the row is deleted. The account and the form stay the only durable homes for a name.
      ['account.name', 'voting_form.name', 'pending_registration.name'].includes(column)),
      `unexpected name column: ${nameColumns}`,
    );
    const serialisedRows = storeTables(context.storePath).flatMap((table) =>
      storeRows(context.storePath, table.name).map((row) => JSON.stringify(row)),
    );
    assert.equal(serialisedRows.filter((row) => row.includes('Personal Name')).length, 1);
    assert.equal(
      serialisedRows.filter((row) => row.includes(canonicalPhone('+852 9000 5011'))).length,
      1,
      'the canonical number appears once, in the account record',
    );
  });
});

test('TST-33 — AC-33.1: every interface that shows a phone number shows it masked and never full', async () => {
  await withAcceptanceContext({}, async (context) => {
    const person = context.client();
    const created = await createAccount(person, 'Mask Test', '+852 9000 5013');
    assert.match(created.masked_phone, /^\+\*{12}\d{2}$/);
    assert.equal(created.masked_phone.slice(-2), '13');
    const start = await person.post('/api/voter/sign-in/start', phoneParts('+852 9000 5013'));
    expectSuccess(start, 200);
    assert.match(start.body.masked_phone, /^\+\*{12}\d{2}$/);
    assert.equal(start.body.masked_phone, created.masked_phone);
    for (const response of person.history) {
      assert.ok(
        !response.text.includes(canonicalPhone('+852 9000 5013')),
        `a response shows the full canonical phone number: ${response.text}`,
      );
      assert.ok(!response.text.includes('+852 9000 5013'), 'a response shows the display phone number');
    }
  });
});
