/**
 * TST-45 — the release configuration contains no test seam, and no seam is reachable through the
 * delivered interface (ES-6, C-19, C-20).
 *
 * Three checks:
 *   1. the release composition's documented binding report contains only release adapters, and the
 *      release factory cannot accept a test binding;
 *   2. the release factory's source imports no controllable clock, failing delivery adapter,
 *      pausable observer or recording transport — the seams cannot enter the release wiring;
 *   3. the delivered interface offers no control: query parameters and request fields shaped like
 *      clock/delivery/observer controls have no effect on the behaviour the bound adapters decide.
 */

import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { createReleaseSystem, describeReleaseBindings } from '../../src/server/src/composition/release.js';
import { createRoutes } from '../../src/server/src/web/routes.js';
import { expectSuccess } from '../helpers/http.js';
import { PROJECT_ROOT } from '../helpers/register.js';
import {
  administrator,
  createAccount,
  createVotingForm,
  setOptions,
  startVoterSignIn,
  viewVotingForm,
} from '../helpers/seed.js';
import { withSystem } from '../helpers/system.js';

const RELEASE_ENVIRONMENT = {
  ELECTION_STORE_PATH: 'data/release-check.sqlite',
  ELECTION_DELIVERY_ROUTE: 'release',
  ELECTION_SMS_ACCOUNT_SID: 'AC_RELEASE_CHECK',
  ELECTION_SMS_AUTH_TOKEN: 'release-check-token',
  ELECTION_SMS_FROM: '+10000000000',
  ELECTION_SMS_MESSAGE_TEMPLATE: 'Your sign-in code is {code}.',
};

test('TST-45: the release binding report contains only release adapters', () => {
  const simulated = describeReleaseBindings({ ELECTION_STORE_PATH: 'data/check.sqlite' });
  assert.equal(simulated.mode, 'release');
  assert.equal(simulated.clock, 'system');
  assert.equal(simulated.randomSource, 'secure');
  assert.equal(simulated.delivery, 'simulated', 'the development default of the release route is simulated until release');
  assert.equal(simulated.observer, 'noop');
  for (const key of Object.keys(simulated)) {
    assert.ok(!/test|controllable|failing|pausable|recording/i.test(key), `the binding report exposes a test binding: ${key}`);
  }

  const release = describeReleaseBindings(RELEASE_ENVIRONMENT);
  assert.equal(release.delivery, 'release', 'the release route binds the release delivery adapter');
  assert.equal(release.clock, 'system');
  assert.equal(release.observer, 'noop');
});

test('TST-45: the release factory binds the release adapters and no test seam', () => {
  const directory = mkdtempSync(join(tmpdir(), 'election-release-check-'));
  try {
    const environment = {
      ...RELEASE_ENVIRONMENT,
      ELECTION_STORE_PATH: join(directory, 'store.sqlite'),
      ELECTION_DELIVERY_ROUTE: 'simulated',
    };
    const system = createReleaseSystem(environment);
    assert.equal(system.bindings.mode, 'release');
    assert.equal(system.bindings.clock, 'system');
    assert.equal(system.bindings.observer, 'noop');
    assert.equal(system.bindings.delivery, 'simulated');
    assert.equal(system.handles.clock.kind, 'system');
    assert.equal(system.handles.observer.kind, 'noop');
    // A controllable clock has set/advance; the release handle must not.
    assert.equal(typeof system.handles.clock.set, 'undefined', 'the release composition exposes no controllable clock');
    assert.equal(typeof system.handles.clock.advance, 'undefined');
    // A pausable observer exposes holds/waitForHold; the release handle must not.
    assert.equal(typeof system.handles.observer.waitForHold, 'undefined', 'the release composition exposes no pausable observer');
  } finally {
    rmSync(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});

test('TST-45: the release factory source imports no test adapter', () => {
  const source = readFileSync(join(PROJECT_ROOT, 'src', 'server', 'src', 'composition', 'release.js'), 'utf8');
  for (const forbidden of [
    'createControllableClock',
    'createFailingDelivery',
    'createPausableObserver',
    'createRecordingTransport',
    'createTest',
  ]) {
    assert.ok(!source.includes(forbidden), `the release composition source imports a test seam: ${forbidden}`);
  }
  for (const required of ['createSystemClock', 'createNoopObserver', 'createSimulatedDelivery', 'createReleaseDelivery']) {
    assert.ok(source.includes(required), `the release composition must bind ${required}`);
  }
});

test('TST-45: no control-shaped request can change the clock, the delivery outcome or pause a transaction', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, {
      name: 'Seam check form',
      opensAt: now + 60_000,
      closesAt: now + 600_000,
    });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);

    // (1) A query parameter cannot move the clock: the view follows the bound controllable clock.
    const manipulated = `?now=${encodeURIComponent(new Date(now + 999_999).toISOString())}&clock=system&at=${now + 999_999}`;
    const view = expectSuccess(await context.client().get(`/api/forms/${form.form_ref}${manipulated}`), 200).body.form;
    assert.equal(view.phase, 'not_open', 'the bound clock decides the phase, not a request parameter');
    assert.equal(view.remaining_ms, null);

    // (2) Control-shaped creation fields are ignored: the phase still comes from the bound clock.
    const created = await admin.post('/api/forms', {
      name: 'Control fields',
      opens_at: new Date(now + 120_000).toISOString(),
      closes_at: new Date(now + 600_000).toISOString(),
      clock: now + 999_999,
      now: now + 999_999,
      delivery: 'failed',
      observer: 'pausable',
      pause: true,
    });
    expectSuccess(created, 201);
    assert.equal(created.body.form.phase, 'not_open');

    // (3) A request field cannot select the delivery outcome or reveal a seam: the bound simulated
    // adapter delivers and returns the code; a request that could choose "failed" would return
    // code_delivery_failed instead.
    const phoneNumber = '+852 9000 4501';
    await createAccount(admin, 'Voter', phoneNumber);
    const voter = context.client();
    const started = await voter.post('/api/voter/sign-in/start', {
      phone_number: phoneNumber,
      delivery: 'failed',
      outcome: 'failed',
      pause: true,
      observer: 'pausable',
    });
    expectSuccess(started, 200);
    assert.equal(typeof started.body.sign_in_code, 'string', 'the bound adapter decides delivery, not a field');

    // (4) A control-shaped cast completes normally: a reachable pause seam would hang the request.
    expectSuccess(
      await voter.post('/api/voter/sign-in/complete', { code: started.body.sign_in_code }),
      200,
    );
    context.clock.set(now + 70_000);
    const cast = await voter.post(`/api/forms/${form.form_ref}/ballots`, {
      option_refs: [withOptions.options[0].option_ref],
      observer: 'pausable',
      pause: true,
      skip_guard: true,
    });
    expectSuccess(cast, 201);

    // (5) No delivered route is a test control.
    const routeKeys = createRoutes({}).map((route) => `${route.method} ${route.pattern}`);
    for (const key of routeKeys) {
      assert.ok(!/(clock|delivery|observer|pause|test|seam|debug|store)/i.test(key), `a delivered route looks like a test seam: ${key}`);
    }
  });
});
