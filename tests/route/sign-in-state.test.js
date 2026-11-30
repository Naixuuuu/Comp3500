/**
 * ADR-13/ADR-14 — the sign-in-state read: its scope, its two composition shapes and the pending
 * simulated code.
 *
 * The operation is decided by ADR-13 (own-state read) and ADR-14 (simulated-only pending code). The
 * assertions here are about its contract, not about an acceptance criterion of `docs/02-specification.md`
 * — but the read must not become a CR-13 surface, and its release shape must not contain a code, so
 * these checks are an interface and boundary check, not optional hygiene.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  createRecordingTransport,
  createReleaseDelivery,
} from '../../src/server/src/infrastructure/delivery-release.js';
import { Client, expectSuccess } from '../helpers/http.js';
import { administrator, createAccount, startVoterSignIn } from '../helpers/seed.js';
import { withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

function sessionRefOf(client) {
  return client.cookie.slice('election_session='.length);
}

test('ADR-13: the read is scoped to the caller\'s own cookie; two sessions do not see each other', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    await createAccount(admin, 'Voter One', '+852 9000 8801');
    await createAccount(admin, 'Voter Two', '+852 9000 8802');

    const first = context.client();
    const firstStarted = await startVoterSignIn(first, '+852 9000 8801');
    const second = context.client();
    const secondStarted = await startVoterSignIn(second, '+852 9000 8802');

    const firstState = expectSuccess(await first.get('/api/sign-in-state'), 200).body;
    const secondState = expectSuccess(await second.get('/api/sign-in-state'), 200).body;

    assert.equal(firstState.voter.masked_phone, '************01');
    assert.equal(secondState.voter.masked_phone, '************02');
    assert.equal(firstState.pending_code, firstStarted.sign_in_code);
    assert.equal(secondState.pending_code, secondStarted.sign_in_code);
    assert.notEqual(firstState.pending_code, secondState.pending_code);
    // Neither response mentions the other's masked number or code.
    assert.ok(!JSON.stringify(firstState).includes('8802'));
    assert.ok(!JSON.stringify(firstState).includes(secondStarted.sign_in_code));
    // No forbidden member: no sign-in reference, account reference, ballot value or count.
    for (const state of [firstState, secondState]) {
      const text = JSON.stringify(state);
      assert.ok(!text.includes(sessionRefOf(first)) && !text.includes(sessionRefOf(second)));
      for (const forbidden of ['sign_in_ref', 'account_ref', 'ballot', 'nonce', 'count']) {
        assert.ok(!text.includes(forbidden), `the read contains ${forbidden}`);
      }
    }
  });
});

test('ADR-14: the pending code is cleared when the sign-in completes and replaced by a re-issue', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    await createAccount(admin, 'Voter', '+852 9000 8803');
    const voter = context.client();
    const started = await startVoterSignIn(voter, '+852 9000 8803');
    const signInRef = sessionRefOf(voter);
    assert.equal((await voter.get('/api/sign-in-state')).body.pending_code, started.sign_in_code);

    // A re-issue replaces the pending code: the old code no longer matches and is no longer shown.
    expectSuccess(await admin.post(`/api/failed-sign-ins/${signInRef}/reissue`), 200);
    const reissuedEvent = withStore(context.storePath, (database) =>
      database
        .prepare("SELECT code_value FROM audit_event WHERE event_kind = 'sign_in_code_reissued' AND sign_in_ref = ?")
        .get(signInRef),
    );
    assert.equal(typeof reissuedEvent.code_value, 'string');
    const afterReissue = (await voter.get('/api/sign-in-state')).body;
    assert.equal(afterReissue.pending_code, reissuedEvent.code_value);
    assert.notEqual(afterReissue.pending_code, started.sign_in_code);

    // Completing the sign-in clears the pending code: the read is not a post-completion channel.
    expectSuccess(await voter.post('/api/voter/sign-in/complete', { code: reissuedEvent.code_value }), 200);
    const completedState = (await voter.get('/api/sign-in-state')).body;
    assert.equal(completedState.voter.state, 'completed');
    assert.equal(completedState.pending_code, null);
  });
});

test('ADR-14: the release composition has no pending_code member and no code path that could produce one', async () => {
  const transport = createRecordingTransport({ status: 202 });
  const delivery = createReleaseDelivery({
    transport,
    accountSid: 'AC_STATE_CHECK',
    authToken: 'state-check-token',
    fromNumber: '+10000000002',
    messageTemplate: 'Your sign-in code is {code}.',
    endpoint: 'https://api.example.test',
  });
  await withSystem({ delivery }, async (context) => {
    const anonymous = expectSuccess(await context.client().get('/api/sign-in-state'), 200).body;
    assert.deepEqual(Object.keys(anonymous).sort(), ['administrator', 'delivery_mode', 'voter']);
    assert.equal(anonymous.delivery_mode, 'release');
    assert.equal(Object.hasOwn(anonymous, 'pending_code'), false, 'the release shape has no pending_code member');

    const admin = await administrator(context);
    await createAccount(admin, 'Voter', '+852 9000 8804');
    const voter = context.client();
    const started = await voter.post('/api/voter/sign-in/start', { phone_number: '+852 9000 8804' });
    expectSuccess(started, 200);
    const state = expectSuccess(await voter.get('/api/sign-in-state'), 200).body;
    assert.equal(Object.hasOwn(state, 'pending_code'), false, 'the release walk has no code to add');
    assert.equal(state.voter.state, 'started');
    assert.equal(state.voter.delivery_state, 'delivered');
    assert.equal(transport.requests.length, 1, 'the code was delivered by the release adapter only');
    // The code travels in the delivered message and appears nowhere in the state read.
    const deliveredCode = /Your sign-in code is (\d{6})\./.exec(new URLSearchParams(transport.requests[0].body).get('Body'))[1];
    assert.ok(!JSON.stringify(state).includes(deliveredCode));
  });
});

test('ADR-13: a second cookie cannot read the first session\'s state', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    await createAccount(admin, 'Voter', '+852 9000 8805');
    const voter = context.client();
    await startVoterSignIn(voter, '+852 9000 8805');
    const stranger = context.client();
    const strangerState = expectSuccess(await stranger.get('/api/sign-in-state'), 200).body;
    assert.equal(strangerState.voter.state, 'none');
    assert.equal(strangerState.administrator.signed_in, false);
    assert.equal(strangerState.pending_code, null);
    // A genuinely unknown cookie behaves the same.
    const forged = new Client(context.baseUrl);
    forged.cookie = 'election_session=0123456789abcdef0123456789abcdef';
    const forgedState = expectSuccess(await forged.get('/api/sign-in-state'), 200).body;
    assert.equal(forgedState.voter.state, 'none');
    assert.equal(forgedState.pending_code, null);
  });
});
