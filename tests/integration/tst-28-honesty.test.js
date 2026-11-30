/**
 * TST-28 — no message claims the phone is verified (FR-28; AC-28.1; NFR-5; NE-5).
 *
 * The criterion quantifies over "every message the interface shows and every response of the voter
 * sign-in". The finite object is the message register of `docs/06-ux-design.md` §4.2 plus the
 * sign-in copy in §5.2/§5.3 (C-14, A-11), and the server responses are the other half of the
 * interface's text surface.
 *
 * The falsifier: a positive claim that the phone number is verified/owned/confirmed/proven, in the
 * register or in a response. The honesty section legitimately *negates* those claims ("it does not
 * verify …"), so the assertions match positive phrasing only. This audit covers the messages the
 * system defines; content the system does not generate is outside its reach (NE-5), and the rendered
 * client half is deferred because the client does not exist in this round.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { readDoc, uxRefusalMessages } from '../helpers/register.js';
import { REFUSAL_CODES } from '../helpers/register.js';
import { Client, expectRefusal, expectSuccess } from '../helpers/http.js';
import { createAccount } from '../helpers/seed.js';
import { withSystem } from '../helpers/system.js';

/** Positive phrasings that would claim the phone is verified. Negations do not match. */
const VERIFIED_CLAIMS = [
  /(?:phone|phone number|number)[^.\n]{0,60}\b(?:is|are|has been|was)\s+(?:verified|confirmed|owned|proven)\b/i,
  /\bverified\s+(?:phone|phone number|number)\b/i,
  /\b(?:phone|number)\s+(?:ownership|verification)\s+(?:is\s+)?(?:confirmed|proven)\b/i,
  /\b(?:we|the system)\s+(?:have|has)\s+(?:verified|confirmed)\s+(?:your|the)\s+(?:phone|number)\b/i,
];

function firstMatch(text) {
  for (const pattern of VERIFIED_CLAIMS) {
    const match = pattern.exec(text);
    if (match !== null) return match[0];
  }
  return null;
}

test('TST-28/AC-28.1: the message register covers every refusal code and contains no phone-verified claim', async () => {
  const messages = uxRefusalMessages();
  for (const code of REFUSAL_CODES) {
    const entries = messages.get(code) ?? [];
    assert.ok(entries.length >= 1, `the register must contain at least one message for the delivered code ${code}`);
    for (const message of entries) {
      assert.equal(firstMatch(message), null, `the ${code} message claims the phone is verified: ${message}`);
    }
  }

  // The sign-in copy (the honesty sections) must state the limitation, not make the claim.
  const document = readDoc('docs/06-ux-design.md');
  const signInCopy = document.slice(document.indexOf('### 5.2'), document.indexOf('### 5.4'));
  const accountCopy = document.slice(document.indexOf('### 5.3'), document.indexOf('### 5.4'));
  assert.equal(firstMatch(signInCopy), null, 'the voter sign-in copy must not claim the phone is verified');
  assert.equal(firstMatch(accountCopy), null, 'the account-creation copy must not claim the phone is verified');
  assert.match(signInCopy, /does not prove that the phone number belongs/i, 'the limitation must be stated');
  assert.match(accountCopy, /does not verify that the number belongs/i, 'the limitation must be stated');
  // The step is described as a sign-in code check, not as phone verification.
  assert.match(signInCopy, /sign-in code/i);
});

test('TST-28/AC-28.1: every voter sign-in response is free of a phone-verified claim', async () => {
  await withSystem({}, async (context) => {
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.adminSecret }), 200);
    await createAccount(admin, 'Voter', '+852 9000 2801');

    const voter = new Client(context.baseUrl);
    const started = await voter.post('/api/voter/sign-in/start', { phone_number: '+852 9000 2801' });
    expectSuccess(started, 200);
    const complete = await voter.post('/api/voter/sign-in/complete', { code: started.body.sign_in_code });
    expectSuccess(complete, 200);
    expectRefusal(
      await new Client(context.baseUrl).post('/api/voter/sign-in/start', { phone_number: '+852 0000 0000' }),
      'account_not_found',
    );
    expectRefusal(
      await new Client(context.baseUrl).post('/api/voter/sign-in/complete', { code: '000000' }),
      'wrong_sign_in_code',
    );

    // Scan every response body this test's clients received. A server response that started telling
    // the voter the phone was verified would fail here.
    for (const client of [admin, voter]) {
      for (const response of client.history) {
        assert.equal(firstMatch(response.text), null, `a response claims the phone is verified: ${response.text}`);
      }
    }
  });
});
