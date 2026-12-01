/**
 * Acceptance tests for CR-10 (`docs/02-specification.md` §3.10): voter sign-in with a code, the
 * simulated and release delivery compositions, failure and re-issue, and the wording audit. One test
 * per acceptance criterion, named by its test id and criterion.
 *
 * FR-26's real-handset leg is not exercised (NE-2, §7.2): the test uses the offline recording
 * transport and checks the request it receives against the provider's documented interface.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  BASE_INSTANT,
  accountRows,
  auditEvents,
  ballotCount,
  castBallot,
  completeVoterSignIn,
  createAccount,
  expectRefusal,
  expectSuccess,
  failingDelivery,
  canonicalPhone,
  phoneParts,
  reissueSignInCode,
  seedForm,
  signInRows,
  startVoterSignIn,
  viewForm,
  withAcceptanceContext,
  forgetDeliveryRecord,
} from './support/harness.mjs';

const PHONE = '+852 9000 4001';

test('TST-23 — AC-23.1: the simulated composition generates, shows and audits a code and sends no message', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    await createAccount(admin, 'Voter Phone', PHONE);
    const eventsBefore = auditEvents(context.storePath).length;
    const started = await startVoterSignIn(context.client(), PHONE);
    assert.match(started.sign_in_code, /^\d{6}$/, 'the simulated composition shows a six-digit code');
    assert.equal(started.subject, 'account');
    const events = auditEvents(context.storePath).slice(eventsBefore);
    assert.equal(events.length, 1);
    assert.equal(events[0].event_kind, 'sign_in_code_generated');
    assert.equal(events[0].code_value, started.sign_in_code);
    assert.equal(events[0].delivery_route, 'simulated');
    assert.equal(context.deliveryMode, 'simulated');
    assert.equal(context.transport, undefined, 'the simulated composition has no text-message transport to send through');
  });
});

test('TST-23 — AC-23.2: the recorded delivery attempt targets the account that holds the phone number', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    const created = await createAccount(admin, 'Voter Target', PHONE);
    await startVoterSignIn(context.client(), PHONE);
    const accounts = accountRows(context.storePath).filter((row) => row.phone_number === canonicalPhone(PHONE));
    assert.equal(accounts.length, 1);
    const events = auditEvents(context.storePath);
    const event = events.find((candidate) => candidate.event_kind === 'sign_in_code_generated');
    assert.ok(event !== undefined);
    assert.equal(event.account_ref, accounts[0].account_ref);
    assert.ok(
      !JSON.stringify(event).includes(canonicalPhone(PHONE)),
      'the audit event must not hold a second copy of the canonical phone number',
    );
    const signIns = signInRows(context.storePath).filter(
      (row) => row.subject_ref === accounts[0].account_ref || row.subject_ref === created.account_ref,
    );
    assert.ok(signIns.some((row) => row.state === 'started' && row.delivery_state === 'delivered'));
  });
});

test('TST-23 — AC-23.3: starting sign-in for a phone no account holds is refused account_not_found and generates nothing', async () => {
  await withAcceptanceContext({}, async (context) => {
    const before = { events: auditEvents(context.storePath).length, signIns: signInRows(context.storePath).length };
    expectRefusal(
      await context.client().post('/api/voter/sign-in/start', phoneParts('+852 0000 0000')),
      'account_not_found',
    );
    assert.equal(auditEvents(context.storePath).length, before.events);
    assert.equal(signInRows(context.storePath).length, before.signIns);
  });
});

test('TST-24 — AC-24.1: the correct code completes sign-in and the account then counts as signed in', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    await createAccount(admin, 'Voter Complete', PHONE);
    const { form, opensAt } = await seedForm(context, { admin, labels: ['One', 'Two'] });
    context.clock.set(opensAt + 1000);
    const voter = context.client();
    const started = await startVoterSignIn(voter, PHONE);
    const completed = await completeVoterSignIn(voter, started.sign_in_code);
    assert.deepEqual(completed, { signed_in: true, subject: 'account' });
    const view = (await viewForm(voter, form.form_ref)).body.form;
    expectSuccess(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 201);
    assert.equal(ballotCount(context.storePath, form.form_ref), 1);
  });
});

test('TST-24 — AC-24.2: a wrong code is refused, does not complete sign-in, and a later ballot is not signed in', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    await createAccount(admin, 'Voter Wrong', PHONE);
    const { form, opensAt } = await seedForm(context, { admin, labels: ['One', 'Two'] });
    context.clock.set(opensAt + 1000);
    const voter = context.client();
    await startVoterSignIn(voter, PHONE);
    expectRefusal(await voter.post('/api/voter/sign-in/complete', { code: '999999' }), 'wrong_sign_in_code');
    const view = (await viewForm(voter, form.form_ref)).body.form;
    expectRefusal(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 'not_signed_in');
    assert.equal(ballotCount(context.storePath, form.form_ref), 0);
  });
});

test('TST-25 — AC-25.1: a ballot with no sign-in is refused not_signed_in and not recorded', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    expectRefusal(await castBallot(context.client(), form.form_ref, [view.options[0].option_ref]), 'not_signed_in');
    assert.equal(ballotCount(context.storePath, form.form_ref), 0);
  });
});

test('TST-25 — AC-25.2: a ballot after starting but before completing sign-in is refused not_signed_in', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    await createAccount(admin, 'Voter Started', PHONE);
    const { form, opensAt } = await seedForm(context, { admin, labels: ['One', 'Two'] });
    context.clock.set(opensAt + 1000);
    const voter = context.client();
    await startVoterSignIn(voter, PHONE);
    const view = (await viewForm(voter, form.form_ref)).body.form;
    expectRefusal(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 'not_signed_in');
    assert.equal(ballotCount(context.storePath, form.form_ref), 0);
  });
});

test('TST-26 — AC-26.1: in the release composition the code goes to the text-message service and is not shown', async () => {
  await withAcceptanceContext({ deliveryMode: 'release' }, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    await createAccount(admin, 'Voter Release', PHONE);
    forgetDeliveryRecord(context);
    const response = await context.client().post('/api/voter/sign-in/start', phoneParts(PHONE));
    expectSuccess(response, 200);
    assert.equal(response.body.signed_in, false);
    assert.equal(response.body.subject, 'account');
    assert.equal(response.body.sign_in_code, undefined, 'the release composition must not show the sign-in code');
    assert.equal(context.transport.requests.length, 1, 'the sign-in code is handed to the real delivery service');
    const events = auditEvents(context.storePath);
    assert.equal(events[0].delivery_route, 'release');
    assert.equal(events[0].code_value, null, 'a release audit event never carries the plaintext code');
  });
});

test('TST-26 — AC-26.2: the delivery request conforms to the provider interface the design cites', async () => {
  await withAcceptanceContext({ deliveryMode: 'release' }, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    await createAccount(admin, 'Voter Provider', PHONE);
    forgetDeliveryRecord(context);
    await context.client().post('/api/voter/sign-in/start', phoneParts(PHONE));
    assert.equal(context.transport.requests.length, 1);
    const request = context.transport.requests[0];
    const messagePath = '/2010-04-01/Accounts/ACcontracttest/Messages.json';
    assert.equal(request.method, 'POST');
    assert.ok(request.url.endsWith(messagePath), `the documented message-creation path is ${messagePath}; got ${request.url}`);
    assert.equal(request.headers['Content-Type'], 'application/x-www-form-urlencoded');
    assert.equal(request.headers.Authorization, `Basic ${Buffer.from('ACcontracttest:contract-test-token').toString('base64')}`);
    const body = new URLSearchParams(request.body);
    assert.equal(body.get('To'), canonicalPhone(PHONE));
    assert.equal(body.get('From'), '+852 1111 2222');
    assert.match(body.get('Body'), /^Your COMP3500SEF sign-in code is \d{6}\.$/, 'the message template carries the six-digit code');
  });
});

test('TST-27 — AC-27.1: a failed delivery is reported to the voter and recorded in the audit trail', async () => {
  await withAcceptanceContext({ delivery: failingDelivery({ failAttempts: [2] }) }, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    await createAccount(admin, 'Voter Failure', PHONE);
    const voter = context.client();
    expectRefusal(await voter.post('/api/voter/sign-in/start', phoneParts(PHONE)), 'code_delivery_failed');
    const events = auditEvents(context.storePath);
    const failure = events.find((event) => event.event_kind === 'sign_in_code_delivery_failed');
    assert.ok(failure !== undefined, 'the delivery failure must be recorded in the audit trail');
    assert.equal(failure.delivery_route, 'simulated');
    assert.equal(failure.code_value, null);
    assert.equal(signInRows(context.storePath).filter((row) => row.delivery_state === 'failed').length, 1);
  });
});

test('TST-27 — AC-27.2: an administrator re-issue delivers a new code, is audited, and completes sign-in', async () => {
  await withAcceptanceContext({ delivery: failingDelivery({ failAttempts: [2] }) }, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    await createAccount(admin, 'Voter Reissue', PHONE);
    const voter = context.client();
    expectRefusal(await voter.post('/api/voter/sign-in/start', phoneParts(PHONE)), 'code_delivery_failed');
    const reissued = await reissueSignInCode(admin, PHONE);
    expectSuccess(reissued, 200);
    assert.deepEqual(reissued.body, { reissued: true, delivery_state: 'delivered' });
    const reissuedEvents = auditEvents(context.storePath).filter((event) => event.event_kind === 'sign_in_code_reissued');
    assert.equal(reissuedEvents.length, 1);
    assert.equal(reissuedEvents[0].delivery_route, 'simulated');
    assert.match(reissuedEvents[0].code_value, /^\d{6}$/);
    const completed = await completeVoterSignIn(voter, reissuedEvents[0].code_value);
    assert.deepEqual(completed, { signed_in: true, subject: 'account' });
  });
});

test('TST-28 — AC-28.1: no message or response the voter sign-in defines claims the phone number is verified', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
    await createAccount(admin, 'Voter Wording', PHONE);
    const voter = context.client();
    await startVoterSignIn(voter, PHONE);
    await voter.post('/api/voter/sign-in/complete', { code: '000000' });
    await voter.post('/api/voter/sign-in/start', phoneParts('+852 0000 0000'));
    const claimWords = /verified|verifies|confirms? (the|that) .*phone|confirmed|proof of|owned|ownership|proven/gi;
    for (const response of voter.history) {
      assert.ok(!claimWords.test(response.text), `a sign-in response claims verification of the phone number: ${response.text}`);
      claimWords.lastIndex = 0;
    }
    // The step is a sign-in-code check: the response names the sign-in code and the masked phone.
    const start = voter.history.find((response) => response.path === '/api/voter/sign-in/start' && response.status === 200);
    assert.ok(start !== undefined);
    assert.equal(typeof start.body.sign_in_code, 'string');
    assert.equal(typeof start.body.masked_phone, 'string');
    assert.equal(start.body.phone_number, undefined);
  });
});
