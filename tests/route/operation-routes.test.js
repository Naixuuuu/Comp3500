/**
 * Route-level coverage for every delivered operation.
 *
 * The acceptance tests in `tests/integration/` also drive these routes (through the HTTP client, not
 * the application operations), but this file makes the *wiring* of each operation an explicit
 * assertion: one test per operation, the request constructed the way a browser would (method, path,
 * body, session cookie), asserting the documented success shape and the documented refusal envelope.
 *
 * This is the coverage that fails when a route stops passing part of the request to its operation:
 * every test here that touches that route sees the same 500 the live walkthrough saw.
 *
 * Register: `tests/helpers/register.js` (from `docs/08-api.md`; the sixteenth operation is decided
 * by ADR-13 and is tracked as pending documentation in the same helper).
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { expectRefusal, expectSuccess, expectTransportError } from '../helpers/http.js';
import {
  administrator,
  castBallot,
  changeClosingTime,
  createAccount,
  createVotingForm,
  instantText,
  liveCount,
  reissueSignInCode,
  setOptions,
  signedInVoter,
  startVoterSignIn,
  viewVotingForm,
} from '../helpers/seed.js';
import { ballotCountFromStore, withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

/** An open form with two options and one signed-in voter account. */
async function arrangement(context) {
  const now = context.clock.read();
  const admin = await administrator(context);
  const form = await createVotingForm(admin, { name: 'Route form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
  const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
  const phoneNumber = '+852 9000 7701';
  await createAccount(admin, 'Voter', phoneNumber);
  context.clock.set(now + 70_000);
  const voter = await signedInVoter(context, phoneNumber);
  return { now, admin, form: withOptions, voter, phoneNumber };
}

function sessionRefOf(client) {
  assert.ok(client.cookie?.startsWith('election_session='), 'the session cookie must be set');
  return client.cookie.slice('election_session='.length);
}

// 1 — POST /api/administrator/sign-in
test('route 1 POST /api/administrator/sign-in: success body, wrong_credentials envelope, transport error', async () => {
  await withSystem({}, async (context) => {
    expectRefusal(await context.client().post('/api/administrator/sign-in', { secret: 'wrong' }), 'wrong_credentials');
    const admin = context.client();
    const response = await admin.post('/api/administrator/sign-in', { secret: context.adminSecret });
    expectSuccess(response, 200);
    assert.deepEqual(response.body, { signed_in: true, subject: 'administrator' });
    assert.ok(admin.cookie, 'the sign-in sets the session cookie');
    expectTransportError(await context.client().post('/api/administrator/sign-in', {}), 'malformed_request', 400);
  });
});

// 2 — POST /api/voter/sign-in/start
test('route 2 POST /api/voter/sign-in/start: simulated success body and account_not_found', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    await createAccount(admin, 'Voter', '+852 9000 7702');
    const voter = context.client();
    const response = await voter.post('/api/voter/sign-in/start', { phone_number: '+852 9000 7702' });
    expectSuccess(response, 200);
    assert.deepEqual(Object.keys(response.body).sort(), ['masked_phone', 'sign_in_code', 'signed_in', 'subject']);
    assert.equal(response.body.signed_in, false);
    assert.equal(response.body.subject, 'account');
    assert.equal(response.body.masked_phone, '************02');
    assert.match(response.body.sign_in_code, /^\d{6}$/);
    assert.ok(voter.cookie, 'the started sign-in sets the cookie');
    expectRefusal(
      await context.client().post('/api/voter/sign-in/start', { phone_number: '+852 0000 0000' }),
      'account_not_found',
    );
  });
});

// 3 — POST /api/voter/sign-in/complete
test('route 3 POST /api/voter/sign-in/complete: success body and wrong_sign_in_code envelope', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    await createAccount(admin, 'Voter', '+852 9000 7703');

    // Wrong code on a started sign-in.
    const wrongClient = context.client();
    await startVoterSignIn(wrongClient, '+852 9000 7703');
    expectRefusal(await wrongClient.post('/api/voter/sign-in/complete', { code: '000000' }), 'wrong_sign_in_code');

    // Correct code on its own sign-in.
    const client = context.client();
    const started = await startVoterSignIn(client, '+852 9000 7703');
    const completed = await client.post('/api/voter/sign-in/complete', { code: started.sign_in_code });
    expectSuccess(completed, 200);
    assert.deepEqual(completed.body, { signed_in: true, subject: 'account' });
  });
});

// 4 — GET /api/forms
test('route 4 GET /api/forms: envelope and the documented entry shape', async () => {
  await withSystem({}, async (context) => {
    const empty = expectSuccess(await context.client().get('/api/forms'), 200);
    assert.deepEqual(empty.body, { forms: [] });
    const now = context.clock.read();
    const admin = await administrator(context);
    await createVotingForm(admin, { name: 'Listed', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const listed = expectSuccess(await context.client().get('/api/forms'), 200);
    assert.equal(listed.body.forms.length, 1);
    assert.deepEqual(Object.keys(listed.body.forms[0]).sort(), ['closes_at', 'form_ref', 'name', 'opens_at', 'phase']);
    assert.equal(listed.body.forms[0].remaining_ms, undefined, 'the list carries no countdown value (docs/08 §4.4)');
  });
});

// 5 — POST /api/forms
test('route 5 POST /api/forms: not_administrator and the documented success shape', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const body = { name: 'Created', opens_at: instantText(now + 60_000), closes_at: instantText(now + 3_600_000) };
    expectRefusal(await context.client().post('/api/forms', body), 'not_administrator');
    const admin = await administrator(context);
    const response = await admin.post('/api/forms', body);
    expectSuccess(response, 201);
    assert.deepEqual(Object.keys(response.body.form).sort(), ['closes_at', 'form_ref', 'name', 'opens_at', 'options', 'phase', 'remaining_ms']);
    assert.equal(response.body.form.phase, 'not_open');
    assert.equal(response.body.form.remaining_ms, null);
    assert.deepEqual(response.body.form.options, []);
  });
});

// 6 — GET /api/forms/:form_ref
test('route 6 GET /api/forms/{ref}: form_not_found and the documented view shape', async () => {
  await withSystem({}, async (context) => {
    const { form } = await arrangement(context);
    expectRefusal(await viewVotingForm(context.client(), '0123456789abcdef0123456789abcdef'), 'form_not_found');
    const response = await viewVotingForm(context.client(), form.form_ref);
    expectSuccess(response, 200);
    assert.deepEqual(Object.keys(response.body.form).sort(), ['closes_at', 'form_ref', 'name', 'opens_at', 'options', 'phase', 'remaining_ms']);
    assert.equal(response.body.form.options.length, 2);
    assert.equal(typeof response.body.form.remaining_ms, 'number');
  });
});

// 7 — PUT /api/forms/:form_ref/options
test('route 7 PUT /api/forms/{ref}/options: not_administrator, options_frozen and the success shape', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Options form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const payload = { options: [{ label: 'One' }, { label: 'Two' }] };
    expectRefusal(await context.client().put(`/api/forms/${form.form_ref}/options`, payload), 'not_administrator');
    const changed = await admin.put(`/api/forms/${form.form_ref}/options`, payload);
    expectSuccess(changed, 200);
    assert.deepEqual(changed.body.form.options.map((option) => option.label), ['One', 'Two']);
    context.clock.set(now + 70_000);
    expectRefusal(await admin.put(`/api/forms/${form.form_ref}/options`, payload), 'options_frozen');
  });
});

// 8 — PUT /api/forms/:form_ref/closing-time
test('route 8 PUT /api/forms/{ref}/closing-time: the success shape and form_closed', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Closing form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const changed = await changeClosingTime(admin, form.form_ref, now + 7_200_000);
    assert.equal(changed.closes_at, instantText(now + 7_200_000));
    context.clock.set(now + 7_200_001);
    expectRefusal(
      await admin.put(`/api/forms/${form.form_ref}/closing-time`, { closes_at: instantText(now + 9_000_000) }),
      'form_closed',
    );
  });
});

// 9 — DELETE /api/forms/:form_ref
test('route 9 DELETE /api/forms/{ref}: refusals and the success shape', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const empty = await createVotingForm(admin, { name: 'Empty', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    expectRefusal(await context.client().delete(`/api/forms/${empty.form_ref}`), 'not_administrator');
    expectRefusal(await admin.delete('/api/forms/0123456789abcdef0123456789abcdef'), 'form_not_found');
    const deleted = await admin.delete(`/api/forms/${empty.form_ref}`);
    expectSuccess(deleted, 200);
    assert.deepEqual(deleted.body, { deleted: true });
    expectRefusal(await viewVotingForm(context.client(), empty.form_ref), 'form_not_found');
  });
});

// 10 — POST /api/forms/:form_ref/ballots
test('route 10 POST /api/forms/{ref}/ballots: not_signed_in, invalid_option, success and already_voted', async () => {
  await withSystem({}, async (context) => {
    const { form, voter } = await arrangement(context);
    expectRefusal(await castBallot(context.client(), form.form_ref, [form.options[0].option_ref]), 'not_signed_in');
    expectRefusal(await castBallot(voter, form.form_ref, []), 'invalid_option');
    const cast = await castBallot(voter, form.form_ref, [form.options[0].option_ref]);
    expectSuccess(cast, 201);
    assert.deepEqual(cast.body, { recorded: true });
    expectRefusal(await castBallot(voter, form.form_ref, [form.options[1].option_ref]), 'already_voted');
    assert.equal(withStore(context.storePath, (database) => ballotCountFromStore(database, form.form_ref)), 1);
  });
});

// 11 — GET /api/forms/:form_ref/live-count
test('route 11 GET /api/forms/{ref}/live-count: not_administrator and the count shape', async () => {
  await withSystem({}, async (context) => {
    const { form, admin, voter } = await arrangement(context);
    expectRefusal(await liveCount(context.client(), form.form_ref), 'not_administrator');
    expectRefusal(await liveCount(voter, form.form_ref), 'not_administrator');
    const response = await liveCount(admin, form.form_ref);
    expectSuccess(response, 200);
    assert.deepEqual(Object.keys(response.body).sort(), ['count_available', 'counts', 'form_ref', 'phase']);
    assert.equal(response.body.count_available, true);
    assert.equal(response.body.phase, 'open');
    assert.deepEqual(Object.keys(response.body.counts[0]).sort(), ['count', 'label', 'option_ref']);
    assert.ok(response.body.counts.every((row) => row.count === 0));
  });
});

// 12 — GET /api/forms/:form_ref/final-count
test('route 12 GET /api/forms/{ref}/final-count: refusals and the count shape after closing', async () => {
  await withSystem({}, async (context) => {
    const { form, voter, now } = await arrangement(context);
    expectRefusal(await context.client().get(`/api/forms/${form.form_ref}/final-count`), 'not_signed_in');
    expectRefusal(await voter.get(`/api/forms/${form.form_ref}/final-count`), 'final_count_not_available');
    context.clock.set(now + 3_600_000);
    const response = await voter.get(`/api/forms/${form.form_ref}/final-count`);
    expectSuccess(response, 200);
    assert.deepEqual(Object.keys(response.body).sort(), ['counts', 'form_ref', 'phase']);
    assert.equal(response.body.phase, 'closed');
    assert.equal(response.body.counts.length, 2);
  });
});

// 13 — POST /api/accounts
test('route 13 POST /api/accounts: not_administrator, the success shape and phone_taken', async () => {
  await withSystem({}, async (context) => {
    const body = { name: 'Voter', phone_number: '+852 9000 7713' };
    expectRefusal(await context.client().post('/api/accounts', body), 'not_administrator');
    const admin = await administrator(context);
    const created = await admin.post('/api/accounts', body);
    expectSuccess(created, 201);
    assert.deepEqual(Object.keys(created.body).sort(), ['account']);
    assert.deepEqual(Object.keys(created.body.account).sort(), ['masked_phone', 'name']);
    assert.equal(created.body.account.masked_phone, '************13');
    expectRefusal(await admin.post('/api/accounts', body), 'phone_taken');
  });
});

// 14 — GET /api/failed-sign-ins
test('route 14 GET /api/failed-sign-ins: not_administrator and the list shape', async () => {
  await withSystem({}, async (context) => {
    expectRefusal(await context.client().get('/api/failed-sign-ins'), 'not_administrator');
    const admin = await administrator(context);
    const response = expectSuccess(await admin.get('/api/failed-sign-ins'), 200);
    assert.deepEqual(response.body, { failed_sign_ins: [] });
  });
});

// 15 — POST /api/failed-sign-ins/:sign_in_ref/reissue
test('route 15 POST /api/failed-sign-ins/{ref}/reissue: not_administrator, unknown ref, and success', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    await createAccount(admin, 'Voter', '+852 9000 7715');
    const voter = context.client();
    await startVoterSignIn(voter, '+852 9000 7715');
    const signInRef = sessionRefOf(voter);

    expectRefusal(await context.client().post(`/api/failed-sign-ins/${signInRef}/reissue`), 'not_administrator');
    expectTransportError(
      await admin.post('/api/failed-sign-ins/0123456789abcdef0123456789abcdef/reissue'),
      'unknown_sign_in_ref',
      404,
    );
    const reissued = await reissueSignInCode(admin, signInRef);
    expectSuccess(reissued, 200);
    assert.deepEqual(Object.keys(reissued.body).sort(), ['delivery_state', 'sign_in_ref']);
    assert.equal(reissued.body.sign_in_ref, signInRef);
    assert.equal(reissued.body.delivery_state, 'delivered');
    assert.equal(typeof reissued.body.sign_in_code, 'undefined', 'the code is never shown to the administrator');
  });
});

// 16 — GET /api/sign-in-state (ADR-13; pending documentation in docs/08-api.md)
test('route 16 GET /api/sign-in-state: anonymous shape, own-state scope and no forbidden members', async () => {
  await withSystem({}, async (context) => {
    const anonymous = await context.client().get('/api/sign-in-state');
    expectSuccess(anonymous, 200);
    assert.deepEqual(Object.keys(anonymous.body).sort(), ['administrator', 'delivery_mode', 'pending_code', 'voter']);
    assert.equal(anonymous.body.administrator.signed_in, false);
    assert.equal(anonymous.body.voter.state, 'none');
    assert.equal(anonymous.body.delivery_mode, 'simulated');
    assert.equal(anonymous.body.pending_code, null);

    const admin = await administrator(context);
    await createAccount(admin, 'Voter', '+852 9000 7716');
    const voter = context.client();
    await startVoterSignIn(voter, '+852 9000 7716');
    const voterState = expectSuccess(await voter.get('/api/sign-in-state'), 200).body;
    assert.equal(voterState.voter.state, 'started');
    assert.equal(voterState.voter.masked_phone, '************16');
    assert.equal(voterState.voter.delivery_state, 'delivered');
    assert.equal(typeof voterState.pending_code, 'string', 'the simulated composition shows the pending code');

    // The read is scoped to the caller's cookie: the administrator's cookie sees administrator state
    // and no voter's pending code.
    const adminState = expectSuccess(await admin.get('/api/sign-in-state'), 200).body;
    assert.equal(adminState.administrator.signed_in, true);
    assert.equal(adminState.voter.state, 'none');
    assert.equal(adminState.pending_code, null);

    // No forbidden member crosses: no sign-in reference, account reference, ballot value or count.
    const signInRef = sessionRefOf(voter);
    const text = JSON.stringify(voterState);
    assert.ok(!text.includes(signInRef), 'the sign-in reference must not cross');
    for (const forbidden of ['sign_in_ref', 'account_ref', 'ballot', 'nonce', 'count']) {
      assert.ok(!text.includes(forbidden), `the sign-in-state response contains ${forbidden}`);
    }
  });
});
