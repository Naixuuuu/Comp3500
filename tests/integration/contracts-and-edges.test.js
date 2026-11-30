/**
 * Arrangement and contract checks (C-4, C-5, C-17) and design-conformance probes.
 *
 * These are not acceptance criteria: the acceptance criteria are the TST-n tests. They are the
 * checks that make the criteria assertable — the exact-code refusal envelope, the distinguishability
 * of transport errors from all sixteen codes, and the documented handling of the states the
 * specification leaves at the edge (a form with no options; an administrator subject casting; a
 * re-issue addressed to nothing).
 *
 * Each of these can fail: a refusal renamed or enveloped differently, a transport error that
 * collides with a stable code, or a status that differs from the register all fail here.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Client, expectRefusal, expectSuccess, expectTransportError } from '../helpers/http.js';
import { REFUSAL_CODES } from '../helpers/register.js';
import {
  administrator,
  castBallot,
  createAccount,
  createVotingForm,
  setOptions,
  signInAdministrator,
  signedInVoter,
  startVoterSignIn,
  viewVotingForm,
} from '../helpers/seed.js';
import { ballotCountFromStore, withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

test('C-4: a refusal is the code verbatim in the documented envelope and status, never in a success body', async () => {
  await withSystem({}, async (context) => {
    const response = await context.client().get('/api/forms/ffffffffffffffffffffffffffffffff');
    expectRefusal(response, 'form_not_found');
    // Exact body shape: one field, no success fields, no transport-error field.
    assert.deepEqual(response.body, { refusal: 'form_not_found' });
    assert.deepEqual(Object.keys(response.body), ['refusal']);
    // Every code in the observed refusal set is one of the sixteen, and it is never upper-cased or
    // prefixed; the assertion above compares verbatim.
    assert.ok(REFUSAL_CODES.includes(response.body.refusal));
  });
});

test('C-5: transport errors are distinguishable from all sixteen stable codes', async () => {
  await withSystem({}, async (context) => {
    // A malformed body: a required field missing.
    expectTransportError(await context.client().post('/api/voter/sign-in/start', {}), 'malformed_request', 400);
    // A malformed instant.
    expectTransportError(
      await context.client().post('/api/forms', { name: 'X', opens_at: 'not-an-instant', closes_at: 'not-an-instant' }),
      'malformed_request',
      400,
    );
    // An unknown route.
    expectTransportError(await context.client().get('/api/unknown'), 'unknown_route', 404);
    // A wrong method on a known path.
    expectTransportError(await context.client().get('/api/voter/sign-in/start'), 'method_not_allowed', 405);
    // A well-formed but unknown sign-in reference on a re-issue: no stable code is defined for it.
    const admin = await administrator(context);
    const response = await admin.post('/api/failed-sign-ins/0123456789abcdef0123456789abcdef/reissue');
    expectTransportError(response, 'unknown_sign_in_ref', 404);
    assert.equal(response.body.refusal, undefined, 'a transport error must not carry a stable refusal code field');
  });
});

test('design conformance: an administrator subject cannot cast a ballot (FR-25 reading)', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    context.clock.set(now + 70_000);
    expectRefusal(await castBallot(admin, form.form_ref, [withOptions.options[0].option_ref]), 'not_signed_in');
    assert.equal(withStore(context.storePath, (database) => ballotCountFromStore(database, form.form_ref)), 0);
  });
});

test('design conformance (G-7): a form with no options refuses every ballot invalid_option', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'No options', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    await createAccount(admin, 'Voter', '+852 9000 9901');
    context.clock.set(now + 70_000);
    const voter = await signedInVoter(context, '+852 9000 9901');
    expectRefusal(await castBallot(voter, form.form_ref, []), 'invalid_option');
    const view = expectSuccess(await viewVotingForm(context.client(), form.form_ref), 200).body.form;
    assert.deepEqual(view.options, []);
  });
});

test('boundary B-2: options are frozen at the opening instant, not one instant before (integration)', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const opensAt = now + 60_000;
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt, closesAt: now + 600_000 });
    await setOptions(admin, form.form_ref, ['One', 'Two']);
    const rawOptions = { options: [{ label: 'Changed' }] };

    // One millisecond before opening the change is allowed (the form has not opened).
    context.clock.set(opensAt - 1);
    expectSuccess(await admin.put(`/api/forms/${form.form_ref}/options`, rawOptions), 200);
    // At the opening instant the options are frozen.
    context.clock.set(opensAt);
    expectRefusal(await admin.put(`/api/forms/${form.form_ref}/options`, rawOptions), 'options_frozen');
  });
});

test('design conformance: the failure list and re-issue are administrator-only', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    await createAccount(admin, 'Voter', '+852 9000 9902');
    const voter = context.client();
    const started = await startVoterSignIn(voter, '+852 9000 9902');
    const signInRef = voter.cookie.slice('election_session='.length);

    expectRefusal(await voter.get('/api/failed-sign-ins'), 'not_administrator');
    expectRefusal(await voter.post(`/api/failed-sign-ins/${signInRef}/reissue`), 'not_administrator');
    expectRefusal(await context.client().get('/api/failed-sign-ins'), 'not_administrator');
    // The administrator still has the operation.
    expectSuccess(await admin.get('/api/failed-sign-ins'), 200);
    assert.equal(typeof started.sign_in_code, 'string');
  });
});

test('design conformance: an unknown but well-formed form reference reaches the operation and returns form_not_found (C-17)', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    const absent = '0123456789abcdef0123456789abcdef';
    expectRefusal(await viewVotingForm(context.client(), absent), 'form_not_found');
    expectRefusal(await admin.delete(`/api/forms/${absent}`), 'form_not_found');
    expectRefusal(await admin.put(`/api/forms/${absent}/options`, { options: [] }), 'form_not_found');
    // A reference that is not even well formed is not a parse fault at the route: it is simply an
    // unknown form for the operations that take it (no route validates identifier shape), so the
    // operation refuses form_not_found rather than a transport error.
    expectRefusal(await viewVotingForm(new Client(context.baseUrl), 'not-a-reference'), 'form_not_found');
  });
});
