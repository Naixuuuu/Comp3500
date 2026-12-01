/**
 * HTTP-level tests for the boundaries and the compositions: the delivery-failure recovery path, the
 * release composition's absent sign-in-code field, and the behavioural boundary (TST-38 Check B's
 * substance) — a hand-built refusal is a fault, a minted refusal is verified and reaches the view, the
 * route manifest equals the catalogue, and the Express application carries exactly one route per
 * documented operation. Since `CR-16` the account-creation operation is public; the phone input is the
 * amended calling-code plus national-number pair.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createControllableClock } from '../../src/server/src/adapters/clock.js';
import {
  createFailingDelivery,
  createRecordingTransport,
  createReleaseDelivery,
  createSimulatedDelivery,
} from '../../src/server/src/adapters/delivery.js';
import { createRefusalCapability } from '../../src/server/src/model/domain/refusals.js';
import { createApp } from '../../src/server/src/web/create-app.js';
import { OPERATION_CATALOGUE } from '../../src/server/src/web/catalogue.js';
import { inspect } from './helpers.mjs';
import {
  createVoterAccount,
  httpCall,
  isoInstant,
  sessionReference,
  signInAsAdministrator,
  startTestServer,
} from './http-helpers.mjs';

const NOW = Date.UTC(2026, 11, 1, 9, 0, 0);
const PHONE = { calling_code: '852', national_number: '9123 4567' };

function listen(app) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, '127.0.0.1');
    server.once('listening', () => resolve({ server, port: server.address().port }));
    server.once('error', reject);
  });
}

function close(server) {
  return new Promise((resolve, reject) => server.close((error) => (error === undefined ? resolve() : reject(error))));
}

test('delivery failure is reported and recorded; re-issue recovers it (FR-27, UC-13)', async () => {
  const delivery = createFailingDelivery({ failAttempts: [2, 3], delegate: createSimulatedDelivery() });
  const server = await startTestServer({ delivery });
  try {
    const { base } = server;
    const admin = await signInAsAdministrator(base);
    assert.equal(admin.call.status, 200);

    // The registration's own code delivery is attempt 1 (delegated success); the sign-in start is
    // attempt 2 and fails, and the first re-issue is attempt 3 and fails.
    await createVoterAccount(base, { name: 'Ada', nationalNumber: '9123 4567' });

    const start = await httpCall(base, 'POST', '/api/voter/sign-in/start', { body: PHONE });
    assert.equal(start.status, 502);
    assert.deepEqual(start.body, { refusal: 'code_delivery_failed' });
    const voterRef = sessionReference(start);
    assert.equal(typeof voterRef, 'string');
    const failureEvent = inspect(
      server.system.store,
      "SELECT event_kind, code_value FROM audit_event WHERE event_kind = 'sign_in_code_delivery_failed'",
    );
    assert.equal(failureEvent.length, 1);
    assert.equal(failureEvent[0].code_value, null);

    const completion = await httpCall(base, 'POST', '/api/voter/sign-in/complete', {
      sessionRef: voterRef,
      body: { code: '123456' },
    });
    assert.equal(completion.status, 502);
    assert.deepEqual(completion.body, { refusal: 'code_delivery_failed' });

    const reissuedButFailed = await httpCall(base, 'POST', '/api/administrator/sign-in-codes/reissue', {
      sessionRef: admin.sessionRef,
      body: PHONE,
    });
    assert.equal(reissuedButFailed.status, 200);
    assert.deepEqual(reissuedButFailed.body, { reissued: true, delivery_state: 'failed' });

    const reissued = await httpCall(base, 'POST', '/api/administrator/sign-in-codes/reissue', {
      sessionRef: admin.sessionRef,
      body: { calling_code: '852', national_number: '9123-4567' },
    });
    assert.equal(reissued.status, 200);
    assert.deepEqual(reissued.body, { reissued: true, delivery_state: 'delivered' });
    const recorded = inspect(
      server.system.store,
      "SELECT code_value FROM audit_event WHERE event_kind = 'sign_in_code_reissued'",
    );
    const completed = await httpCall(base, 'POST', '/api/voter/sign-in/complete', {
      sessionRef: voterRef,
      body: { code: recorded[0].code_value },
    });
    assert.equal(completed.status, 200);

    const voterReissue = await httpCall(base, 'POST', '/api/administrator/sign-in-codes/reissue', {
      sessionRef: voterRef,
      body: PHONE,
    });
    assert.deepEqual(voterReissue.body, { refusal: 'not_administrator' });
    const unknownTarget = await httpCall(base, 'POST', '/api/administrator/sign-in-codes/reissue', {
      sessionRef: admin.sessionRef,
      body: { calling_code: '852', national_number: '9999 0000' },
    });
    assert.equal(unknownTarget.status, 400);
    assert.equal(unknownTarget.body.error.kind, 'input_error');
  } finally {
    await server.stop();
  }
});

test('the release composition never has a sign-in-code field and sends the documented request (FR-26)', async () => {
  const transport = createRecordingTransport({ status: 201 });
  const release = createReleaseDelivery({
    transport,
    accountSid: 'ACtest',
    authToken: 'token',
    fromNumber: '+15550001',
    messageTemplate: 'Your sign-in code: {code}',
  });
  const server = await startTestServer({ delivery: release });
  try {
    const { base } = server;
    assert.equal(server.system.bindings.views, 'release');
    await createVoterAccount(base, { name: 'Ada', nationalNumber: '9123 4567' });
    const started = await httpCall(base, 'POST', '/api/voter/sign-in/start', { body: PHONE });
    assert.equal(started.status, 200);
    assert.equal(started.body.masked_phone, '+************67');
    assert.equal(Object.hasOwn(started.body, 'sign_in_code'), false);
    assert.equal(started.text.includes('sign_in_code'), false);

    // Registration sends the first release message; the sign-in start sends the second. Both use the
    // documented release request shape.
    assert.equal(transport.requests.length, 2);
    const [registrationRequest, signInRequest] = transport.requests;
    const encodedRegistration = new URLSearchParams(registrationRequest.body);
    assert.equal(encodedRegistration.get('To'), '+85291234567');
    const [request] = [signInRequest];
    const encoded = new URLSearchParams(request.body);
    assert.equal(encoded.get('To'), '+85291234567', 'the delivery target is the canonical number');
    assert.match(encoded.get('Body'), /^Your sign-in code: [0-9]{6}$/);
  } finally {
    await server.stop();
  }
});

test('the behavioural boundary: a fabricated refusal is a fault, a minted one is verified (Check B substance)', async () => {
  const capability = createRefusalCapability();
  const minted = capability.mint({ code: 'form_not_found', operation: 'view-voting-form' });

  function fakeOperations(produceResult) {
    const operations = {};
    for (const descriptor of OPERATION_CATALOGUE) {
      operations[descriptor.invoke.part] ??= {};
      operations[descriptor.invoke.part][descriptor.invoke.action] = async () => produceResult(descriptor);
    }
    return operations;
  }
  const views = {
    render: (result) => {
      if (result.kind === 'refusal') return { status: 599, body: { kind: 'refusal' } };
      if (result.kind === 'success') return { status: 200, body: { kind: 'success' } };
      return undefined;
    },
  };

  const fabricated = createApp({
    operations: fakeOperations((descriptor) => ({
      kind: 'refusal',
      code: 'form_closed',
      operation: descriptor.operation,
    })),
    views,
    verifyRefusal: capability.verify,
  });
  const fabricatedServer = await listen(fabricated.app);
  try {
    const response = await fetch(`http://127.0.0.1:${fabricatedServer.port}/api/voting-forms`);
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { error: { kind: 'fault' } });
  } finally {
    await close(fabricatedServer.server);
  }

  const mintedApplication = createApp({
    operations: fakeOperations(() => minted),
    views,
    verifyRefusal: capability.verify,
  });
  const mintedServer = await listen(mintedApplication.app);
  try {
    const response = await fetch(`http://127.0.0.1:${mintedServer.port}/api/voting-forms`);
    assert.equal(response.status, 599);
    assert.deepEqual(await response.json(), { kind: 'refusal' });
  } finally {
    await close(mintedServer.server);
  }

  const unknown = createApp({
    operations: fakeOperations(() => ({ kind: 'invented', operation: 'x' })),
    views,
    verifyRefusal: capability.verify,
  });
  const unknownServer = await listen(unknown.app);
  try {
    const response = await fetch(`http://127.0.0.1:${unknownServer.port}/api/voting-forms`);
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { error: { kind: 'fault' } });
  } finally {
    await close(unknownServer.server);
  }
});

test('the route manifest equals the catalogue, and Express carries one route per documented operation', async () => {
  const capability = createRefusalCapability();
  const operations = {};
  for (const descriptor of OPERATION_CATALOGUE) {
    operations[descriptor.invoke.part] ??= {};
    operations[descriptor.invoke.part][descriptor.invoke.action] = async () => ({
      kind: 'success',
      operation: descriptor.operation,
      view: {},
    });
  }
  const views = { render: () => ({ status: 200, body: { ok: true } }) };
  const edge = createApp({ operations, views, verifyRefusal: capability.verify });

  assert.equal(edge.manifest.length, OPERATION_CATALOGUE.length);
  assert.deepEqual(
    edge.manifest.map((entry) => `${entry.method} ${entry.path} ${entry.operation}`).sort(),
    OPERATION_CATALOGUE.map((descriptor) => `${descriptor.method} ${descriptor.path} ${descriptor.operation}`).sort(),
  );

  const routes = edge.app.router.stack.filter((layer) => layer.route !== undefined);
  assert.equal(routes.length, OPERATION_CATALOGUE.length);
  const registered = routes.map((layer) => {
    const methods = Object.keys(layer.route.methods).map((method) => method.toUpperCase());
    return `${methods[0]} ${layer.route.path}`;
  });
  assert.deepEqual(
    registered.sort(),
    OPERATION_CATALOGUE.map((descriptor) => `${descriptor.method} ${descriptor.path}`).sort(),
  );
});

test('the server survives a stop and start against the same store (FR-6/NFR-3)', async () => {
  const clockNow = NOW;
  const first = await startTestServer({ clock: createControllableClock(clockNow) });
  const storePath = first.storePath;
  const admin = await signInAsAdministrator(first.base);
  const created = await httpCall(first.base, 'POST', '/api/voting-forms', {
    sessionRef: admin.sessionRef,
    body: {
      name: 'Survivor',
      opens_at: isoInstant(clockNow - 1_000),
      closes_at: isoInstant(clockNow + 1_000),
      options: ['A'],
    },
  });
  const formRef = created.body.form.form_ref;
  const directory = first.directory;
  await first.system.stop();

  const { createSystem } = await import('../../src/server/src/composition/create-system.js');
  const second = createSystem({
    config: { storePath, httpHost: '127.0.0.1', httpPort: 0, deliveryMode: 'simulated' },
    clock: createControllableClock(clockNow),
  });
  const address = await second.start();
  try {
    const response = await httpCall(`http://${address.host}:${address.port}`, 'GET', `/api/voting-forms/${formRef}`);
    assert.equal(response.status, 200);
    assert.equal(response.body.form.name, 'Survivor');
  } finally {
    await second.stop();
    const { rmSync } = await import('node:fs');
    rmSync(directory, { recursive: true, force: true });
  }
});
