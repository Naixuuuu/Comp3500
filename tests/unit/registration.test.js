/**
 * Operations 19 and 14 (CR-D30): registration verifies the phone first; the account exists only after
 * the code; the pending registration is single-use and a newer start supersedes it.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { httpCall, startTestServer } from './http-helpers.mjs';

test('registration: start, wrong code, complete, single use and phone_taken', async () => {
  const server = await startTestServer();
  try {
    const { base } = server;
    const start = await httpCall(base, 'POST', '/api/registration/start', {
      body: { name: 'Alice Example', calling_code: '852', national_number: '9000 9991' },
    });
    assert.equal(start.status, 200);
    assert.equal(start.body.sign_in_code, '000000');
    assert.equal(start.body.provider_stored, false);
    assert.equal(typeof start.body.registration_ref, 'string');

    // The account does not exist yet: sign-in finds no account.
    const before = await httpCall(base, 'POST', '/api/voter/sign-in/start', {
      body: { calling_code: '852', national_number: '9000 9991' },
    });
    assert.deepEqual(before.body, { refusal: 'account_not_found' });

    const wrong = await httpCall(base, 'POST', '/api/accounts', {
      body: { registration_ref: start.body.registration_ref, code: '999999' },
    });
    assert.equal(wrong.status, 401);
    assert.deepEqual(wrong.body, { refusal: 'wrong_sign_in_code' });

    const complete = await httpCall(base, 'POST', '/api/accounts', {
      body: { registration_ref: start.body.registration_ref, code: start.body.sign_in_code },
    });
    assert.equal(complete.status, 201);
    assert.deepEqual(complete.body, {
      account: { name: 'Alice Example', masked_phone: '+************91' },
    });
    assert.equal(complete.setCookie, null, 'creating the account does not sign the person in');

    // The pending registration is consumed exactly once.
    const replay = await httpCall(base, 'POST', '/api/accounts', {
      body: { registration_ref: start.body.registration_ref, code: start.body.sign_in_code },
    });
    assert.equal(replay.status, 401);
    assert.deepEqual(replay.body, { refusal: 'wrong_sign_in_code' });

    const taken = await httpCall(base, 'POST', '/api/registration/start', {
      body: { name: 'Other Name', calling_code: '852', national_number: '9000 9991' },
    });
    assert.equal(taken.status, 409);
    assert.deepEqual(taken.body, { refusal: 'phone_taken' });
  } finally {
    await server.stop();
  }
});

test('registration: a newer start supersedes the older pending row', async () => {
  const server = await startTestServer();
  try {
    const { base } = server;
    const first = await httpCall(base, 'POST', '/api/registration/start', {
      body: { name: 'First Name', calling_code: '852', national_number: '9000 9992' },
    });
    const second = await httpCall(base, 'POST', '/api/registration/start', {
      body: { name: 'Second Name', calling_code: '852', national_number: '9000 9992' },
    });
    assert.equal(second.status, 200);
    const old = await httpCall(base, 'POST', '/api/accounts', {
      body: { registration_ref: first.body.registration_ref, code: first.body.sign_in_code },
    });
    assert.deepEqual(old.body, { refusal: 'wrong_sign_in_code' });
    const current = await httpCall(base, 'POST', '/api/accounts', {
      body: { registration_ref: second.body.registration_ref, code: second.body.sign_in_code },
    });
    assert.equal(current.status, 201);
    assert.equal(current.body.account.name, 'Second Name');
  } finally {
    await server.stop();
  }
});
