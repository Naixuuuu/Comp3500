/**
 * Operation 18 (CR-D25): read the session. Anonymous is a successful answer, never a refusal; a
 * signed-in answer carries the subject and at most the masked phone.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { httpCall, sessionReference, signInAsAdministrator, startTestServer } from './http-helpers.mjs';

test('session state: anonymous, administrator and the masked voter answer', async () => {
  const server = await startTestServer();
  try {
    const anonymous = await httpCall(server.base, 'GET', '/api/session');
    assert.equal(anonymous.status, 200);
    assert.deepEqual(anonymous.body, { signed_in: false });

    const admin = await signInAsAdministrator(server.base);
    const adminState = await httpCall(server.base, 'GET', '/api/session', { sessionRef: admin.sessionRef });
    assert.equal(adminState.status, 200);
    assert.deepEqual(adminState.body, { signed_in: true, subject: 'administrator' });
    assert.equal(adminState.text.includes(server.secret), false);

    await httpCall(server.base, 'POST', '/api/accounts', {
      body: { name: 'Session Voter', calling_code: '852', national_number: '9000 9982' },
    });
    const start = await httpCall(server.base, 'POST', '/api/voter/sign-in/start', {
      body: { calling_code: '852', national_number: '9000 9982' },
    });
    const startedRef = sessionReference(start);
    // A started sign-in is not a signed-in session (FR-25).
    const startedState = await httpCall(server.base, 'GET', '/api/session', { sessionRef: startedRef });
    assert.equal(startedState.status, 200);
    assert.deepEqual(startedState.body, { signed_in: false });

    const complete = await httpCall(server.base, 'POST', '/api/voter/sign-in/complete', {
      body: { code: start.body.sign_in_code },
      sessionRef: startedRef,
    });
    assert.equal(complete.status, 200);
    const voter = await httpCall(server.base, 'GET', '/api/session', { sessionRef: startedRef });
    assert.equal(voter.status, 200);
    assert.deepEqual(voter.body, {
      signed_in: true,
      subject: 'account',
      masked_phone: '+************82',
    });
    assert.equal(voter.text.includes('9000 9982'), false, 'the full phone number is never returned');

    // Signing out ends it, and replaying the old reference is anonymous.
    const out = await httpCall(server.base, 'POST', '/api/sign-out', { body: {}, sessionRef: startedRef });
    assert.equal(out.status, 200);
    const after = await httpCall(server.base, 'GET', '/api/session', { sessionRef: startedRef });
    assert.deepEqual(after.body, { signed_in: false });
  } finally {
    await server.stop();
  }
});
