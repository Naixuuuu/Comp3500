/**
 * TST-26 — the release delivery: the request is handed to the release adapter and conforms to the
 * chosen service's documented interface, offline (FR-26; AC-26.1, AC-26.2; constraint C-1).
 *
 * The chosen service is Twilio's Messages API (v2010-04-01); the request shape is documented in
 * `docs/08-api.md` §5. That documented table is the offline fixture this test compares against: the
 * recording transport captures the request the delivered release adapter produces, and every
 * documented part must match. No network connection is opened (the transport is a recorder).
 *
 * The real-handset leg of AC-26.1 is not testable before release: no real message may be sent, and
 * the first real delivery is exercised only at release (NE-2, INS-4 in
 * `tests/inspection/ins-4-release-exercise.md`). The pre-release half asserted here is the release
 * composition binding, the captured request, the absent code on the interface, and the audit record.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  createRecordingTransport,
  createReleaseDelivery,
} from '../../src/server/src/infrastructure/delivery-release.js';
import { expectSuccess } from '../helpers/http.js';
import { createAccount, startVoterSignIn } from '../helpers/seed.js';
import { withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

const ACCOUNT_SID = 'AC_RELEASE_CONTRACT';
const AUTH_TOKEN = 'contract-auth-token';
const FROM_NUMBER = '+10000000001';
const TEMPLATE = 'Your sign-in code is {code}.';
const ENDPOINT = 'https://api.example.test';
const PHONE = '+852 9000 2601';

test('TST-26/AC-26.2: the release request matches the documented interface, offline', async () => {
  const transport = createRecordingTransport({ status: 201 });
  const delivery = createReleaseDelivery({
    transport,
    accountSid: ACCOUNT_SID,
    authToken: AUTH_TOKEN,
    fromNumber: FROM_NUMBER,
    messageTemplate: TEMPLATE,
    endpoint: ENDPOINT,
  });
  const outcome = await delivery.deliver({ phoneNumber: PHONE, code: '123456' });
  assert.deepEqual(outcome, { outcome: 'delivered', route: 'release' });
  assert.equal(transport.requests.length, 1, 'exactly one request must be handed to the transport');

  const request = transport.requests[0];
  // The documented shape (docs/08-api.md §5) — method, address, headers, body fields and encoding.
  assert.equal(request.method, 'POST');
  assert.equal(request.url, `${ENDPOINT}/2010-04-01/Accounts/${encodeURIComponent(ACCOUNT_SID)}/Messages.json`);
  assert.equal(request.headers.Authorization, `Basic ${Buffer.from(`${ACCOUNT_SID}:${AUTH_TOKEN}`, 'utf8').toString('base64')}`);
  assert.equal(request.headers['Content-Type'], 'application/x-www-form-urlencoded');
  assert.equal(request.headers.Accept, 'application/json');

  const body = new URLSearchParams(request.body);
  assert.equal(body.get('To'), PHONE, 'the documented To field is the account phone number');
  assert.equal(body.get('From'), FROM_NUMBER, 'the documented From field is the configured sending number');
  assert.equal(body.get('Body'), 'Your sign-in code is 123456.', 'the code is rendered into the documented Body field');
  assert.deepEqual([...body.keys()].sort(), ['Body', 'From', 'To'], 'no undocumented body fields');

  // The release adapter never returns the code to the caller (FR-26).
  assert.equal(outcome.displayCode, undefined);
});

test('TST-26/AC-26.1: in the release binding the code is delivered to the number and not shown', async () => {
  const transport = createRecordingTransport({ status: 202 });
  const delivery = createReleaseDelivery({
    transport,
    accountSid: ACCOUNT_SID,
    authToken: AUTH_TOKEN,
    fromNumber: FROM_NUMBER,
    messageTemplate: TEMPLATE,
    endpoint: ENDPOINT,
  });
  await withSystem({ delivery }, async (context) => {
    assert.equal(context.system.bindings.delivery, 'release');
    const admin = context.client();
    expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.adminSecret }), 200);
    await createAccount(admin, 'Voter', PHONE);

    const voter = context.client();
    const started = await startVoterSignIn(voter, PHONE);
    // AC-26.1: the code is not shown on the screen — the delivery start response has no code field.
    assert.equal(started.sign_in_code, undefined, 'the release composition must not show the sign-in code');
    assert.equal(started.masked_phone, '************01');

    assert.equal(transport.requests.length, 1, 'the sign-in code was handed to the release service once');
    const body = new URLSearchParams(transport.requests[0].body);
    assert.equal(body.get('To'), PHONE);
    const deliveredCode = /Your sign-in code is (\d{6})\./.exec(body.get('Body'))?.[1];
    assert.equal(typeof deliveredCode, 'string', 'the delivered message must carry the sign-in code');

    // The code is not recorded as a value at release, and it appears in no response body.
    const audit = withStore(context.storePath, (database) => database.prepare('SELECT * FROM audit_event').all());
    assert.equal(audit.length, 1);
    assert.equal(audit[0].event_kind, 'sign_in_code_generated');
    assert.equal(audit[0].delivery_route, 'release');
    assert.equal(audit[0].code_value, null, 'the release route records no code value');
    for (const response of [...admin.history, ...voter.history]) {
      assert.ok(!response.text.includes(deliveredCode), 'the release response surface must not reveal the code');
    }
    // The code is not stored on the sign-in row either: the store keeps only its digest.
    const signInRow = withStore(context.storePath, (database) => database.prepare('SELECT * FROM sign_in').get());
    assert.ok(!JSON.stringify(signInRow).includes(deliveredCode));
  });
});
