/**
 * Unit tests for the ports/adapters part: the clock, the random source, the delivery adapters
 * (simulated, deterministic-failure, release with a recording transport) and the credential verifier.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createControllableClock, createSystemClock } from '../../src/server/src/adapters/clock.js';
import {
  createCredentialVerifier,
  verifyCredential,
} from '../../src/server/src/adapters/credential-verifier.js';
import {
  createFailingDelivery,
  createHttpTransport,
  createRecordingTransport,
  createReleaseDelivery,
  createSimulatedDelivery,
} from '../../src/server/src/adapters/delivery.js';
import { createRandomSource } from '../../src/server/src/adapters/random.js';

test('clock: the system adapter samples the current instant; the controllable one is set and advanced', () => {
  const system = createSystemClock();
  const before = Date.now();
  const sampled = system.now();
  const after = Date.now();
  assert.ok(Number.isSafeInteger(sampled));
  assert.ok(sampled >= before && sampled <= after);

  const controllable = createControllableClock(1_000);
  assert.equal(controllable.now(), 1_000);
  controllable.set(5_000);
  assert.equal(controllable.now(), 5_000);
  controllable.advance(250);
  assert.equal(controllable.now(), 5_250);
  assert.throws(() => controllable.set(1.5), /integer/);
});

test('random: opaque references and ballot nonces are 32 lower-case hex characters and differ', () => {
  const random = createRandomSource();
  const references = new Set();
  for (let index = 0; index < 20; index += 1) {
    const reference = random.opaqueRef();
    assert.match(reference, /^[0-9a-f]{32}$/);
    assert.equal(references.has(reference), false);
    references.add(reference);
    assert.match(random.ballotNonce(), /^[0-9a-f]{32}$/);
  }
});

test('random: a sign-in code is six decimal digits', () => {
  const random = createRandomSource();
  for (let index = 0; index < 20; index += 1) {
    assert.match(random.signInCode(), /^[0-9]{6}$/);
  }
});

test('delivery simulated: succeeds, names the simulated route and returns the code for the screen', async () => {
  const delivery = createSimulatedDelivery();
  const outcome = await delivery.deliver({ phoneNumber: '555', code: '123456', signInRef: 's1' });
  assert.equal(outcome.outcome, 'delivered');
  assert.equal(outcome.mode, 'simulated');
  assert.equal(outcome.displayCode, '123456');
});

test('delivery failing: deterministic failure, then the delegate after the configured attempts', async () => {
  const delegate = createSimulatedDelivery();
  const delivery = createFailingDelivery({ failAttempts: [1], delegate });
  const first = await delivery.deliver({ phoneNumber: '555', code: '111111', signInRef: 's1' });
  assert.equal(first.outcome, 'failed');
  assert.equal(first.mode, 'simulated');
  const second = await delivery.deliver({ phoneNumber: '555', code: '222222', signInRef: 's1' });
  assert.equal(second.outcome, 'delivered');
  assert.equal(second.displayCode, '222222');
  assert.equal(delivery.attempts.length, 2);
});

test('delivery release: the recorded request is the documented message-creation request, no code returned', async () => {
  const transport = createRecordingTransport();
  const delivery = createReleaseDelivery({
    transport,
    accountSid: 'AC123',
    authToken: 'secret-token',
    fromNumber: '+15550001',
    messageTemplate: 'Your code is {code}.',
  });
  const outcome = await delivery.deliver({ phoneNumber: '+852 1234 5678', code: '654321' });
  assert.equal(outcome.outcome, 'delivered');
  assert.equal(outcome.mode, 'release');
  assert.equal('displayCode' in outcome, false, 'the release adapter must not return the plaintext code');

  assert.equal(transport.requests.length, 1);
  const [request] = transport.requests;
  assert.equal(request.method, 'POST');
  assert.match(request.url, /\/2010-04-01\/Accounts\/AC123\/Messages\.json$/);
  assert.equal(request.headers['Content-Type'], 'application/x-www-form-urlencoded');
  assert.match(request.headers.Authorization, /^Basic /);
  const body = new URLSearchParams(request.body);
  assert.equal(body.get('To'), '+852 1234 5678');
  assert.equal(body.get('From'), '+15550001');
  assert.equal(body.get('Body'), 'Your code is 654321.');
});

test('delivery release: provider rejection and transport error are reported as failed outcomes', async () => {
  const rejecting = createReleaseDelivery({
    transport: createRecordingTransport({ status: 400 }),
    accountSid: 'AC123',
    authToken: 't',
    fromNumber: 'f',
    messageTemplate: '{code}',
  });
  assert.equal(
    (await rejecting.deliver({ phoneNumber: '555', code: '1' })).outcome,
    'failed',
  );

  const throwing = createReleaseDelivery({
    transport: {
      async post() {
        throw new Error('network down');
      },
    },
    accountSid: 'AC123',
    authToken: 't',
    fromNumber: 'f',
    messageTemplate: '{code}',
  });
  const failed = await throwing.deliver({ phoneNumber: '555', code: '1' });
  assert.equal(failed.outcome, 'failed');
  assert.equal('displayCode' in failed, false);
});

test('delivery release: a template without the {code} placeholder is a binding defect, not a silent loss', () => {
  assert.throws(
    () =>
      createReleaseDelivery({
        transport: createRecordingTransport(),
        accountSid: 'AC123',
        authToken: 't',
        fromNumber: 'f',
        messageTemplate: 'no placeholder here',
      }),
    /\{code\}/,
  );
});

test('delivery release: the http transport performs exactly one request and reports its status', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return { status: 202 };
  };
  try {
    const transport = createHttpTransport();
    const response = await transport.post({
      method: 'POST',
      url: 'https://example.invalid/messages',
      headers: { A: 'b' },
      body: 'x=1',
    });
    assert.equal(response.status, 202);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://example.invalid/messages');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('credential verifier: a stored verifier accepts only the secret it was created from', () => {
  const stored = createCredentialVerifier('correct horse battery staple');
  assert.equal(verifyCredential('correct horse battery staple', stored), true);
  assert.equal(verifyCredential('wrong', stored), false);
  assert.equal(verifyCredential('', stored), false);
  assert.equal(verifyCredential('x', undefined), false);
  assert.equal(verifyCredential('x', 'not-a-verifier'), false);
  const second = createCredentialVerifier('correct horse battery staple');
  assert.notEqual(stored, second, 'the salt must make two verifiers of the same secret differ');
});

test('credential verifier: creation rejects an empty secret', () => {
  assert.throws(() => createCredentialVerifier(''), /non-empty/);
});
