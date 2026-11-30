/**
 * TST-23, TST-24, TST-25, TST-27 — the phone-number step at sign-in, simulated delivery, and
 * delivery-failure recovery (CR-10; AC-23.1 … AC-25.2, AC-27.1, AC-27.2).
 *
 * Until release the sign-in code is shown on screen and recorded in the audit trail, and no text
 * message is sent (journal entry 005, D-SMS). The tests read the code from the same response a
 * voter's browser would render and inspect the audit trail directly for the recorded events; they
 * never read the store's code digest.
 *
 * The client-rendering halves (the S3 screen showing the code, the failure panel copy) are deferred:
 * the client does not exist in this round.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createFailingDelivery } from '../../src/server/src/infrastructure/delivery-failing.js';
import { createSimulatedDelivery } from '../../src/server/src/infrastructure/delivery-simulated.js';
import { Client, expectRefusal, expectSuccess } from '../helpers/http.js';
import {
  administrator,
  castBallot,
  completeVoterSignIn,
  createAccount,
  createVotingForm,
  listFailedSignIns,
  reissueSignInCode,
  setOptions,
  startVoterSignIn,
} from '../helpers/seed.js';
import { ballotCountFromStore, rowCount, withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

function sessionRefOf(client) {
  assert.ok(client.cookie?.startsWith('election_session='), 'the sign-in must set the session cookie');
  return client.cookie.slice('election_session='.length);
}

function auditRows(storePath) {
  return withStore(storePath, (database) => database.prepare('SELECT * FROM audit_event').all());
}

test('TST-23/AC-23.1 and AC-23.2: simulated sign-in shows and records the code, sends nothing, and targets the account number', async () => {
  await withSystem({}, async (context) => {
    assert.equal(context.system.bindings.delivery, 'simulated', 'the simulated delivery route is bound');
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.adminSecret }), 200);
    const phoneNumber = '+852 9000 1301';
    await createAccount(admin, 'Voter', phoneNumber);
    const auditBefore = auditRows(context.storePath).length;

    const voter = context.client();
    const started = await startVoterSignIn(voter, phoneNumber);

    // AC-23.1: a code is generated, shown on screen (the response a browser renders) and recorded;
    // no text message is sent (the bound adapter has no transport at all).
    assert.equal(started.signed_in, false);
    assert.equal(started.subject, 'account');
    assert.equal(started.masked_phone, '************01', 'the phone must be shown masked');
    assert.equal(typeof started.sign_in_code, 'string');
    assert.match(started.sign_in_code, /^\d{6}$/);
    const signInRef = sessionRefOf(voter);

    const audit = auditRows(context.storePath);
    assert.equal(audit.length, auditBefore + 1, 'exactly one audit event is recorded for the generation');
    const event = audit[audit.length - 1];
    assert.equal(event.event_kind, 'sign_in_code_generated');
    assert.equal(event.sign_in_ref, signInRef);
    assert.equal(event.code_value, started.sign_in_code, 'the simulated route records the code value');
    assert.equal(event.delivery_route, 'simulated');
    assert.ok(
      audit.every((row) => row.delivery_route !== 'release'),
      'no release-route delivery may be recorded in the simulated composition',
    );

    // AC-23.2: the recorded delivery target is the account's stored phone number. The audit record
    // stores the account reference; the inspection resolves it to the account's one stored number.
    const resolved = withStore(context.storePath, (database) => ({
      account: database.prepare('SELECT phone_number FROM account WHERE account_ref = ?').get(event.account_ref),
    }));
    assert.equal(resolved.account.phone_number, phoneNumber, 'the delivery target must be the account phone number');
  });
});

test('TST-23/AC-23.3: an unknown identification is refused and generates no code', async () => {
  await withSystem({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.adminSecret }), 200);
    await createAccount(admin, 'Voter', '+852 9000 1302');
    const before = withStore(context.storePath, (database) => ({
      signIns: rowCount(database, 'sign_in'),
      audit: rowCount(database, 'audit_event'),
    }));

    const response = await context.client().post('/api/voter/sign-in/start', { phone_number: '+852 0000 0000' });
    expectRefusal(response, 'account_not_found');

    const after = withStore(context.storePath, (database) => ({
      signIns: rowCount(database, 'sign_in'),
      audit: rowCount(database, 'audit_event'),
    }));
    assert.deepEqual(after, before, 'no sign-in and no audit event may be generated for an unknown number');
  });
});

test('TST-24/AC-24.1: the correct code completes sign-in and the account counts as signed in', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    const phoneNumber = '+852 9000 1303';
    await createAccount(admin, 'Voter', phoneNumber);
    context.clock.set(now + 70_000);

    const voter = context.client();
    const started = await startVoterSignIn(voter, phoneNumber);
    const completed = await completeVoterSignIn(voter, started.sign_in_code);
    assert.deepEqual(completed, { signed_in: true, subject: 'account' });

    // The consequence is the evidence: an operation that requires the completed sign-in now works.
    expectSuccess(await castBallot(voter, form.form_ref, [withOptions.options[0].option_ref]), 201);
    assert.equal(withStore(context.storePath, (database) => ballotCountFromStore(database, form.form_ref)), 1);
  });
});

test('TST-24/AC-24.2: a wrong code is refused, does not complete the sign-in, and no ballot may follow', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    const phoneNumber = '+852 9000 1304';
    await createAccount(admin, 'Voter', phoneNumber);
    context.clock.set(now + 70_000);

    const voter = context.client();
    const started = await startVoterSignIn(voter, phoneNumber);
    const wrongCode = String((Number(started.sign_in_code) + 1) % 1_000_000).padStart(6, '0');
    assert.notEqual(wrongCode, started.sign_in_code);
    expectRefusal(await voter.post('/api/voter/sign-in/complete', { code: wrongCode }), 'wrong_sign_in_code');

    expectRefusal(await castBallot(voter, form.form_ref, [withOptions.options[0].option_ref]), 'not_signed_in');
    assert.equal(withStore(context.storePath, (database) => ballotCountFromStore(database, form.form_ref)), 0);

    // The wrong presentation did not consume the code: the correct code can still complete (ADR-7).
    await completeVoterSignIn(voter, started.sign_in_code);
    expectSuccess(await castBallot(voter, form.form_ref, [withOptions.options[0].option_ref]), 201);
  });
});

test('TST-25/AC-25.1 and AC-25.2: no ballot without a completed voter sign-in', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    const phoneNumber = '+852 9000 1305';
    await createAccount(admin, 'Voter', phoneNumber);
    context.clock.set(now + 70_000);
    const optionRef = withOptions.options[0].option_ref;

    // AC-25.1: no sign-in at all.
    expectRefusal(await castBallot(context.client(), form.form_ref, [optionRef]), 'not_signed_in');

    // AC-25.2: a sign-in started but not completed does not count as signed in.
    const voter = context.client();
    const started = await startVoterSignIn(voter, phoneNumber);
    assert.equal(typeof started.sign_in_code, 'string');
    expectRefusal(await castBallot(voter, form.form_ref, [optionRef]), 'not_signed_in');

    assert.equal(withStore(context.storePath, (database) => ballotCountFromStore(database, form.form_ref)), 0);
  });
});

test('TST-27/AC-27.1 and AC-27.2: a failure is reported and recorded, and a re-issue lets the voter complete', async () => {
  const failingDelivery = createFailingDelivery({ failAttempts: [1], delegate: createSimulatedDelivery() });
  await withSystem({ delivery: failingDelivery }, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.adminSecret }), 200);
    const phoneNumber = '+852 9000 1306';
    await createAccount(admin, 'Voter', phoneNumber);

    const voter = context.client();
    // AC-27.1: the voter is not left in silence — the start step reports the documented failure code.
    const startResponse = await voter.post('/api/voter/sign-in/start', { phone_number: phoneNumber });
    expectRefusal(startResponse, 'code_delivery_failed');
    assert.ok(voter.cookie, 'the session cookie must still be set so the voter can complete after a re-issue');
    const signInRef = sessionRefOf(voter);

    const auditAfterFailure = auditRows(context.storePath);
    const failureEvent = auditAfterFailure.find(
      (row) => row.event_kind === 'sign_in_code_delivery_failed' && row.sign_in_ref === signInRef,
    );
    assert.ok(failureEvent, 'the delivery failure must be recorded in the audit trail');
    assert.equal(failureEvent.code_value, null, 'a failed attempt records no code value');
    const failedSignIn = withStore(context.storePath, (database) =>
      database.prepare('SELECT delivery_state, state FROM sign_in WHERE sign_in_ref = ?').get(signInRef),
    );
    assert.deepEqual({ ...failedSignIn }, { delivery_state: 'failed', state: 'started' });

    // The administrator identifies the failed sign-in in the recorded-failure list.
    const failures = await listFailedSignIns(admin);
    assert.ok(failures.some((failure) => failure.sign_in_ref === signInRef), 'the failed sign-in must be listed');
    const listed = failures.find((failure) => failure.sign_in_ref === signInRef);
    assert.equal(listed.account_name, 'Voter');
    assert.equal(listed.masked_phone, '************06');

    // AC-27.2: a re-issue delivers a new code, is recorded, and the voter completes with it.
    const reissueResponse = await reissueSignInCode(admin, signInRef);
    expectSuccess(reissueResponse, 200);
    assert.equal(reissueResponse.body.sign_in_ref, signInRef);
    assert.equal(reissueResponse.body.delivery_state, 'delivered');
    assert.equal(reissueResponse.body.sign_in_code, undefined, 'the code is never shown to the administrator');
    assert.equal(failingDelivery.attempts.length, 2, 'the first attempt failed and the second was made');
    assert.deepEqual(
      failingDelivery.attempts.map((attempt) => attempt.outcome),
      ['failed', 'delivered'],
    );

    const auditAfterReissue = auditRows(context.storePath);
    const reissued = auditAfterReissue.find(
      (row) => row.event_kind === 'sign_in_code_reissued' && row.sign_in_ref === signInRef,
    );
    assert.ok(reissued, 'the re-issue must be recorded in the audit trail');
    assert.equal(typeof reissued.code_value, 'string', 'the simulated re-issue records the new code');

    const completed = await completeVoterSignIn(voter, reissued.code_value);
    assert.deepEqual(completed, { signed_in: true, subject: 'account' });
  });
});

test('ADR-7 design conformance (not an acceptance criterion): a replaced code no longer completes sign-in', async () => {
  // B-10 in docs/09-verification.md §4.1. The requirements fix only that a wrong code does not
  // complete; ADR-7 fixes the replaced-code behaviour, and TST-24/TST-27 record it.
  await withSystem({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.adminSecret }), 200);
    const phoneNumber = '+852 9000 1307';
    await createAccount(admin, 'Voter', phoneNumber);

    const voter = context.client();
    const started = await startVoterSignIn(voter, phoneNumber);
    const firstCode = started.sign_in_code;
    const signInRef = sessionRefOf(voter);

    expectSuccess(await reissueSignInCode(admin, signInRef), 200);
    const reissuedEvent = auditRows(context.storePath).find(
      (row) => row.event_kind === 'sign_in_code_reissued' && row.sign_in_ref === signInRef,
    );
    assert.ok(reissuedEvent);
    const secondCode = reissuedEvent.code_value;
    assert.notEqual(firstCode, secondCode);

    expectRefusal(await voter.post('/api/voter/sign-in/complete', { code: firstCode }), 'wrong_sign_in_code');
    await completeVoterSignIn(voter, secondCode);
  });
});
