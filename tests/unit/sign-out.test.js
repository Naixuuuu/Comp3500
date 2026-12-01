/**
 * Operation 17 (CR-D24): sign out ends the session on the server and clears the cookie.
 *
 * The delivered boundary is HTTP: the session reference is replayed after the sign-out to prove the
 * server, not only the client, ended it; the Set-Cookie header is the clearing header.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { httpCall, sessionReference, signInAsAdministrator, startTestServer } from './http-helpers.mjs';

test('sign out: ends the administrator session on the server and clears the cookie', async () => {
  const server = await startTestServer();
  try {
    const admin = await signInAsAdministrator(server.base);
    const before = await httpCall(server.base, 'GET', '/api/administrator/delivery-settings', {
      sessionRef: admin.sessionRef,
    });
    assert.equal(before.status, 200);

    const out = await httpCall(server.base, 'POST', '/api/sign-out', { body: {}, sessionRef: admin.sessionRef });
    assert.equal(out.status, 200);
    assert.deepEqual(out.body, { signed_in: false });
    assert.match(out.setCookie ?? '', /election_session=;/);
    assert.match(out.setCookie ?? '', /Max-Age=0/);
    assert.match(out.setCookie ?? '', /HttpOnly/);

    // Replaying the old opaque reference must not authenticate: the session row is ended server-side.
    const replay = await httpCall(server.base, 'GET', '/api/administrator/delivery-settings', {
      sessionRef: admin.sessionRef,
    });
    assert.equal(replay.status, 403);
    assert.deepEqual(replay.body, { refusal: 'not_administrator' });

    // Idempotent: signing out again is a successful no-op, never an error.
    const again = await httpCall(server.base, 'POST', '/api/sign-out', { body: {}, sessionRef: admin.sessionRef });
    assert.equal(again.status, 200);
    assert.deepEqual(again.body, { signed_in: false });

    // With no cookie at all it is still a successful no-op that clears the (absent) cookie.
    const anonymous = await httpCall(server.base, 'POST', '/api/sign-out', { body: {} });
    assert.equal(anonymous.status, 200);
    assert.deepEqual(anonymous.body, { signed_in: false });
    assert.match(anonymous.setCookie ?? '', /Max-Age=0/);
  } finally {
    await server.stop();
  }
});

test('sign out: a voter session that has started a sign-in is ended too', async () => {
  const server = await startTestServer();
  try {
    await httpCall(server.base, 'POST', '/api/accounts', {
      body: { name: 'Sign-out Voter', calling_code: '852', national_number: '9000 9961' },
    });
    const start = await httpCall(server.base, 'POST', '/api/voter/sign-in/start', {
      body: { calling_code: '852', national_number: '9000 9961' },
    });
    assert.equal(start.status, 200);
    const voterRef = sessionReference(start);
    const complete = await httpCall(server.base, 'POST', '/api/voter/sign-in/complete', {
      body: { code: start.body.sign_in_code },
      sessionRef: voterRef,
    });
    assert.equal(complete.status, 200);

    const out = await httpCall(server.base, 'POST', '/api/sign-out', { body: {}, sessionRef: voterRef });
    assert.equal(out.status, 200);
    assert.deepEqual(out.body, { signed_in: false });

    // A cast with the ended reference is refused as not signed in, not accepted as the voter.
    const form = await httpCall(server.base, 'GET', '/api/voting-forms');
    assert.equal(form.status, 200);
    const cast = await httpCall(server.base, 'POST', '/api/voting-forms/does-not-matter/ballots', {
      body: { option_refs: ['also-does-not-matter'] },
      sessionRef: voterRef,
    });
    assert.equal(cast.status, 401);
    assert.deepEqual(cast.body, { refusal: 'not_signed_in' });
  } finally {
    await server.stop();
  }
});
