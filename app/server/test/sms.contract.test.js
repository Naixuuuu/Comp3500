/**
 * SMS transport contract test.
 *
 * This asserts our request against the provider's published documentation, not against our own
 * assumptions. Textbelt (https://textbelt.com/) documents:
 *
 *   POST https://textbelt.com/text, form fields phone / message / key
 *   success      {"success":true,  "quotaRemaining":40,"textId":12345}
 *   out of quota {"success":false, "quotaRemaining":0, "error":"Out of quota"}
 *   incomplete   {"success":false, "error":"Incomplete request"}
 *   test mode    append `_test` to the key to validate without spending quota
 *
 * The test is offline: it builds the request instead of sending it, and drives `send` with a fake
 * fetch. `scripts/sms-live-check.js` does the same against the real endpoint when a key exists.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  buildRequest, parseResponse, effectiveKey, send, DEFAULT_ENDPOINT,
} from '../src/sms/textbelt.js';
import { otpMessage } from '../src/sms/index.js';

// ------------------------------------------------------------------ request shape
test('C1  the request is a POST to the documented endpoint', () => {
  const req = buildRequest({ phone: '+85291230001', message: 'hi', key: 'abc', mode: 'textbelt' });
  assert.equal(req.method, 'POST');
  assert.equal(req.url, DEFAULT_ENDPOINT);
  assert.equal(req.headers['content-type'], 'application/x-www-form-urlencoded');
});

test('C2  the body carries exactly the documented parameters', () => {
  const req = buildRequest({ phone: '+85291230001', message: 'hello', key: 'abc', mode: 'textbelt' });
  const p = new URLSearchParams(req.body);
  assert.deepEqual([...p.keys()].sort(), ['key', 'message', 'phone']);
  assert.equal(p.get('phone'), '+85291230001');
  assert.equal(p.get('message'), 'hello');
  assert.equal(p.get('key'), 'abc');
});

test('C3  test mode suffixes the key with _test, as documented', () => {
  assert.equal(effectiveKey('abc123', 'textbelt_test'), 'abc123_test');
  assert.equal(effectiveKey('abc123', 'textbelt'), 'abc123');
});

test('C4  the _test suffix is never applied twice', () => {
  assert.equal(effectiveKey('abc123_test', 'textbelt_test'), 'abc123_test');
});

test('C5  a missing phone or message is refused before any network call', () => {
  assert.throws(() => buildRequest({ message: 'hi', key: 'k' }), /phone is required/);
  assert.throws(() => buildRequest({ phone: '+852', key: 'k' }), /message is required/);
});

// ------------------------------------------------------------------ response handling
test('C6  the documented success shape is understood', () => {
  const r = parseResponse({ success: true, quotaRemaining: 40, textId: 12345 });
  assert.equal(r.ok, true);
  assert.equal(r.id, 12345);
  assert.equal(r.quotaRemaining, 40);
  assert.equal(r.error, null);
});

test('C7  the documented out-of-quota shape is understood', () => {
  const r = parseResponse({ success: false, quotaRemaining: 0, error: 'Out of quota' });
  assert.equal(r.ok, false);
  assert.equal(r.error, 'Out of quota');
  assert.equal(r.quotaRemaining, 0);
});

test('C8  the documented incomplete-request shape is understood', () => {
  const r = parseResponse({ success: false, error: 'Incomplete request' });
  assert.equal(r.ok, false);
  assert.equal(r.error, 'Incomplete request');
});

test('C9  a malformed body is not mistaken for success', () => {
  assert.equal(parseResponse(null).ok, false);
  assert.equal(parseResponse('nope').ok, false);
  assert.equal(parseResponse({ success: 'yes' }).ok, false);
});

// ------------------------------------------------------------------ send wiring
test('C10  send() puts the documented body on the wire and maps the reply', async () => {
  let seen = null;
  const fakeFetch = async (url, init) => {
    seen = { url, init };
    return { json: async () => ({ success: true, quotaRemaining: 39, textId: 777 }) };
  };
  const r = await send({
    phone: '+85291230001', message: 'code 123456', key: 'abc', mode: 'textbelt_test',
    fetchImpl: fakeFetch,
  });
  assert.equal(r.ok, true);
  assert.equal(r.id, 777);
  assert.equal(seen.url, DEFAULT_ENDPOINT);
  const p = new URLSearchParams(seen.init.body);
  assert.equal(p.get('key'), 'abc_test', 'test mode must reach the wire with the _test suffix');
  assert.equal(p.get('phone'), '+85291230001');
});

test('C11  the OTP message names the code and the lifetime', () => {
  const msg = otpMessage('123456', 5);
  assert.match(msg, /123456/);
  assert.match(msg, /5 minutes/);
});
