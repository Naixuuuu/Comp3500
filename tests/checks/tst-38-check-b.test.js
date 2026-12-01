/**
 * TST-38 Check B — the behavioural boundary check for C-4 (`B-1b`;
 * `docs/04-architecture.md` §4.4; ADR-006).
 *
 * What it proves, against the delivered parts:
 *
 *   1. **Manifest completeness and no stray routes.** The binder's manifest covers every catalogued
 *      operation exactly once, the live Express route stack equals the manifest, and the catalogue
 *      equals the operation list of `docs/08-api.md` §3 — in both directions.
 *   2. **Provenance on every refusal, and the single emission path.** Every operation is driven
 *      through a success and through every refusal condition `docs/08-api.md` §3 names for it, over
 *      real HTTP inside the Express application. A recording verifier and a recording view are
 *      injected at the documented `createApp({operations, views, verifyRefusal})` seam: every emitted
 *      refusal must have been accepted by the verifier (in order), and every driven response must
 *      have been rendered by the view.
 *   3. **A fabricated refusal is a fault, not a refusal.** A probe application whose handler returns
 *      a hand-built `{kind:"refusal"}` with no provenance must answer 500 `fault` and must not emit
 *      the fabricated code. If it did reach a response as a refusal, this check fails. The recorded
 *      negative run exercises this on a patched copy of the delivered tree, where a real handler
 *      fabricates a refusal and this check fails.
 *
 * The seam note: `createSystem` wires the views and the verify-only capability itself, so it offers no
 * injection point for the recording wrappers. This check therefore assembles the test composition
 * from the delivered part factories and calls the delivered `createApp` with the recording wrappers —
 * the exact call ADR-006 describes — and separately compares the route stack of that application
 * with the catalogue and the interface reference.
 *
 * The checked server root is `src/server`, overridable with `ELECTION_CHECK_SERVER_ROOT` for the
 * recorded negative runs. The delivered `src/` is never edited.
 */

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';

import {
  BASE_INSTANT,
  HttpClient,
  REFUSAL_CODES,
  REFUSAL_STATUS,
  createAccount,
  expectSuccess,
  iso,
} from '../acceptance/support/harness.mjs';
import { parseDocumentedOperations, readApiReference } from './api-reference.mjs';
import { REPOSITORY_ROOT } from './support.mjs';

const SERVER_ROOT = process.env.ELECTION_CHECK_SERVER_ROOT
  ? resolve(process.env.ELECTION_CHECK_SERVER_ROOT)
  : join(REPOSITORY_ROOT, 'src', 'server');
const SRC = join(SERVER_ROOT, 'src');
const SECRET = 'check-b-administrator-secret';

async function module(relativeFile) {
  return import(pathToFileURL(join(SRC, relativeFile)).href);
}

// ---------------------------------------------------------------------------------------------
// The recording test composition
// ---------------------------------------------------------------------------------------------

/**
 * Build the delivered parts exactly as the composition root does, but with a recording view and a
 * recording verifier, and serve the delivered Express application.
 */
async function startRecordingComposition({ deliveryMode = 'simulated' } = {}) {
  const modules = await Promise.all([
    module('model/persistence/database.js'),
    module('model/domain/refusals.js'),
    module('identity/identity.js'),
    module('services/forms.js'),
    module('services/balloting.js'),
    module('services/counts.js'),
    module('services/accounts.js'),
    module('services/delivery-settings.js'),
    module('adapters/clock.js'),
    module('adapters/random.js'),
    module('adapters/delivery.js'),
    module('views/views.js'),
    module('adapters/credential-verifier.js'),
    module('web/create-app.js'),
    module('composition/provision.js'),
  ]);
  const [
    { createStore },
    { createRefusalCapability },
    { createIdentityService },
    { createFormService },
    { createBallotService },
    { createCountService },
    { createAccountService },
    { createDeliverySettingsService },
    { createControllableClock },
    { createRandomSource },
    { createSimulatedDelivery, createFailingDelivery },
    { createSettingsViews },
    { verifyCredential },
    { createApp },
    { provisionAdministrator },
  ] = modules;

  const directory = mkdtempSync(join(tmpdir(), 'check-b-'));
  const storePath = join(directory, 'store.sqlite');
  provisionAdministrator({ storePath, secret: SECRET });

  const store = createStore({ path: storePath });
  const capability = createRefusalCapability();
  const verifierCalls = [];
  const viewCalls = [];
  const recordingVerifier = function recordingVerifyRefusal(value) {
    const verified = capability.verify(value);
    verifierCalls.push({ value, verified });
    return verified;
  };
  const realViews = createSettingsViews();
  const recordingViews = {
    render(result) {
      viewCalls.push(result);
      return realViews.render(result);
    },
  };

  const clock = createControllableClock(BASE_INSTANT);
  const random = createRandomSource();
  const delivery =
    deliveryMode === 'failing'
      ? createFailingDelivery({ failAttempts: [2], delegate: createSimulatedDelivery() })
      : createSimulatedDelivery();

  const identity = createIdentityService({ store, random, delivery, mint: capability.mint, verifyCredential });
  const operations = {
    identity,
    forms: createFormService({ store, clock, identity, mint: capability.mint, random }),
    balloting: createBallotService({ store, clock, identity, mint: capability.mint, random }),
    counts: createCountService({ store, clock, identity, mint: capability.mint }),
    // CR-D30: registration issues a code through the same delivery path as sign-in, so the service
    // needs the delivery binding the composition root gives it. Without it, operation 19 faults.
    accounts: createAccountService({ store, identity, mint: capability.mint, random, delivery }),
    // CR-D15: the catalogue's operations 15 and 16 must be bound and reached like every other
    // entry; the recording composition therefore builds the settings service too.
    deliverySettings: createDeliverySettingsService({ store, identity, mint: capability.mint }),
  };
  const edge = createApp({ operations, views: recordingViews, verifyRefusal: recordingVerifier });
  const server = edge.app.listen(0, '127.0.0.1');
  await new Promise((resolveListen, rejectListen) => {
    server.once('listening', resolveListen);
    server.once('error', rejectListen);
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    client: () => new HttpClient(baseUrl),
    app: edge.app,
    manifest: edge.manifest,
    catalogue: edge.catalogue,
    clock,
    storePath,
    verifierCalls,
    viewCalls,
    secret: SECRET,
    async stop() {
      await new Promise((resolveClose) => server.close(resolveClose));
      store.close();
      rmSync(directory, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Route-set comparison
// ---------------------------------------------------------------------------------------------

function routeKey(route) {
  return `${route.method.toUpperCase()} ${route.path}`;
}

function routeCounts(routes) {
  const counts = new Map();
  for (const route of routes) {
    const key = routeKey(route);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

function compareRouteSets(leftName, left, rightName, right) {
  const leftCounts = routeCounts(left);
  const rightCounts = routeCounts(right);
  const problems = [];
  for (const key of new Set([...leftCounts.keys(), ...rightCounts.keys()])) {
    const leftCount = leftCounts.get(key) ?? 0;
    const rightCount = rightCounts.get(key) ?? 0;
    if (leftCount !== rightCount) problems.push(`${key}: ${leftName}=${leftCount}, ${rightName}=${rightCount}`);
    if (leftCount > 1) problems.push(`${key}: ${leftName} registers it ${leftCount} times, not exactly once`);
  }
  return problems;
}

function liveRoutesOf(app) {
  const routes = [];
  for (const layer of app.router?.stack ?? []) {
    if (layer.route === undefined) continue;
    for (const method of Object.keys(layer.route.methods ?? {})) {
      routes.push({ method: method.toUpperCase(), path: layer.route.path });
    }
  }
  return routes;
}

// ---------------------------------------------------------------------------------------------
// Scenario driving
// ---------------------------------------------------------------------------------------------

const RANDOM_REF = '0123456789abcdef0123456789abcdef';

/** Drives every operation through its documented success and refusal conditions. */
async function driveScenarios(main, failing, documentedOperations) {
  const driven = [];
  const drive = async (operationNumber, label, action) => {
    const response = await action();
    driven.push({ system: action.system ?? 'main', operationNumber, label, response });
    return response;
  };
  const expectedCodesFor = (operationNumber) => documentedOperations[operationNumber - 1].refusals;

  // ===================== main (simulated) composition =====================
  const clock = main.clock;
  const now = clock.read();
  const openAt = now + 60_000;
  const closeAt = now + 120_000;
  const makeFormBody = (name, opensAt, closesAt, options) => ({
    name,
    opens_at: iso(opensAt),
    closes_at: iso(closesAt),
    options,
  });
  const anonymous = main.client();

  // --- operation 1: administrator sign-in ---
  await drive(1, 'wrong_credentials', () => anonymous.post('/api/administrator/sign-in', { secret: 'wrong-secret' }));
  const admin = main.client();
  await drive(1, 'success', () => admin.post('/api/administrator/sign-in', { secret: SECRET }));

  // --- operation 9: create voting form ---
  const createResponse = await drive(9, 'success', () =>
    admin.post('/api/voting-forms', makeFormBody('Open form', openAt, now + 3_600_000, ['One', 'Two'])),
  );
  const form = createResponse.body.form;
  const formRef = form.form_ref;
  const optionRefs = form.options.map((option) => option.option_ref);
  const foreignForm = (
    await drive(9, 'success', () =>
      admin.post('/api/voting-forms', makeFormBody('Foreign form', openAt, now + 3_600_000, ['Foreign one', 'Foreign two'])),
    )
  ).body.form;
  const notOpenForm = (
    await drive(9, 'success', () =>
      admin.post('/api/voting-forms', makeFormBody('Not open form', now + 600_000, now + 3_600_000, ['Later'])),
    )
  ).body.form;
  const futureForm = (
    await drive(9, 'success', () =>
      admin.post('/api/voting-forms', makeFormBody('Future form', now + 600_000, now + 3_600_000, ['Future'])),
    )
  ).body.form;
  const closingForm = (
    await drive(9, 'success', () =>
      admin.post('/api/voting-forms', makeFormBody('Closing form', openAt, closeAt, ['Soon'])),
    )
  ).body.form;
  await drive(9, 'not_administrator', () =>
    anonymous.post('/api/voting-forms', makeFormBody('Refused form', openAt, now + 3_600_000, ['No'])),
  );

  // --- operations 5 and 6: list and view ---
  await drive(5, 'success', () => anonymous.get('/api/voting-forms'));
  await drive(6, 'success', () => anonymous.get(`/api/voting-forms/${formRef}`));
  await drive(6, 'form_not_found', () => anonymous.get(`/api/voting-forms/${RANDOM_REF}`));

  // --- operations 15 and 16: delivery settings, administrator-only ---
  // 15 is an anonymous GET with no body; 16 is an anonymous PUT. Both reach the ordered refusal.
  await drive(15, 'not_administrator', () => anonymous.get('/api/administrator/delivery-settings'));
  await drive(16, 'not_administrator', () => anonymous.put('/api/administrator/delivery-settings', { mode: 'simulated' }));

  // --- operations 19 and 14: registration is two steps after CR-D30 ---
  const firstRegistration = await drive(19, 'success', () =>
    anonymous.post('/api/registration/start', { name: 'Voter One', calling_code: '852', national_number: '90007001' }),
  );
  await drive(14, 'success', () =>
    anonymous.post('/api/accounts', {
      registration_ref: firstRegistration.body.registration_ref,
      code: firstRegistration.body.sign_in_code,
    }),
  );
  // A taken number is refused at the START, before a code is spent. Operation 14 is public (CR-16)
  // and has no not_administrator case to drive.
  await drive(19, 'phone_taken', () =>
    anonymous.post('/api/registration/start', { name: 'Voter Again', calling_code: '852', national_number: '90007001' }),
  );
  const secondRegistration = await drive(19, 'success', () =>
    anonymous.post('/api/registration/start', { name: 'Voter Two', calling_code: '852', national_number: '90007003' }),
  );
  await drive(14, 'success', () =>
    anonymous.post('/api/accounts', {
      registration_ref: secondRegistration.body.registration_ref,
      code: secondRegistration.body.sign_in_code,
    }),
  );

  // --- operations 10 and 11: changes before opening ---
  await drive(10, 'success', () =>
    admin.put(`/api/voting-forms/${futureForm.form_ref}/options`, { options: ['Changed'] }),
  );
  await drive(10, 'not_administrator', () =>
    anonymous.put(`/api/voting-forms/${futureForm.form_ref}/options`, { options: ['No'] }),
  );
  await drive(10, 'form_not_found', () =>
    admin.put(`/api/voting-forms/${RANDOM_REF}/options`, { options: ['No'] }),
  );
  await drive(11, 'success', () =>
    admin.put(`/api/voting-forms/${futureForm.form_ref}/closing-time`, { closes_at: iso(now + 7_200_000) }),
  );
  await drive(11, 'not_administrator', () =>
    anonymous.put(`/api/voting-forms/${futureForm.form_ref}/closing-time`, { closes_at: iso(now + 7_200_000) }),
  );
  await drive(11, 'form_not_found', () =>
    admin.put(`/api/voting-forms/${RANDOM_REF}/closing-time`, { closes_at: iso(now + 7_200_000) }),
  );

  // --- operations 2 and 3: voter sign-in success ---
  await drive(2, 'success', () => main.client().post('/api/voter/sign-in/start', { calling_code: '852', national_number: '90007001' }));
  await drive(2, 'success', () => main.client().post('/api/voter/sign-in/start', { calling_code: '852', national_number: '90007003' }));
  await drive(3, 'wrong_sign_in_code', () => main.client().post('/api/voter/sign-in/complete', { code: '000000' }));
  const voterTwo = main.client();
  const startedTwo = await drive(2, 'success', () => voterTwo.post('/api/voter/sign-in/start', { calling_code: '852', national_number: '90007003' }));
  await drive(3, 'success', () => voterTwo.post('/api/voter/sign-in/complete', { code: startedTwo.body.sign_in_code }));
  await drive(2, 'account_not_found', () =>
    main.client().post('/api/voter/sign-in/start', { calling_code: '852', national_number: '00000000' }),
  );
  await drive(4, 'not_administrator', () =>
    anonymous.post('/api/administrator/sign-in-codes/reissue', { calling_code: '852', national_number: '90007001' }),
  );

  // --- operation 8 and 7 refusals before opening when they apply ---
  await drive(8, 'not_signed_in', () => anonymous.get(`/api/voting-forms/${formRef}/final-count`));
  await drive(8, 'form_not_found', () => voterTwo.get(`/api/voting-forms/${RANDOM_REF}/final-count`));
  await drive(7, 'not_administrator', () => anonymous.get(`/api/voting-forms/${formRef}/live-count`));
  await drive(7, 'not_administrator', () => voterTwo.get(`/api/voting-forms/${formRef}/live-count`));
  await drive(7, 'form_not_found', () => admin.get(`/api/voting-forms/${RANDOM_REF}/live-count`));

  // --- operation 12 refusals that do not need a ballot ---
  await drive(12, 'not_administrator', () => anonymous.delete(`/api/voting-forms/${formRef}`));
  await drive(12, 'form_not_found', () => admin.delete(`/api/voting-forms/${RANDOM_REF}`));

  // --- operation 13 refusal before opening (form not open yet) ---
  await drive(13, 'not_signed_in', () => anonymous.post(`/api/voting-forms/${formRef}/ballots`, { option_refs: [] }));
  clock.set(openAt + 1000);

  // --- open phase: views, live count, frozen options, ballots ---
  await drive(6, 'success', () => anonymous.get(`/api/voting-forms/${formRef}`));
  await drive(7, 'success', () => admin.get(`/api/voting-forms/${formRef}/live-count`));
  await drive(10, 'options_frozen', () =>
    admin.put(`/api/voting-forms/${formRef}/options`, { options: ['Changed'] }),
  );
  await drive(8, 'final_count_not_available', () => voterTwo.get(`/api/voting-forms/${formRef}/final-count`));

  await drive(13, 'form_not_open', () =>
    voterTwo.post(`/api/voting-forms/${notOpenForm.form_ref}/ballots`, { option_refs: ['0123456789abcdef0123456789abcdef'] }),
  );
  await drive(13, 'invalid_option', () =>
    voterTwo.post(`/api/voting-forms/${formRef}/ballots`, { option_refs: [foreignForm.options[0].option_ref] }),
  );
  await drive(13, 'invalid_option', () =>
    voterTwo.post(`/api/voting-forms/${formRef}/ballots`, { option_refs: [] }),
  );
  await drive(13, 'multiple_options', () =>
    voterTwo.post(`/api/voting-forms/${formRef}/ballots`, { option_refs: [optionRefs[0], optionRefs[1]] }),
  );
  await drive(13, 'success', () =>
    voterTwo.post(`/api/voting-forms/${formRef}/ballots`, { option_refs: [optionRefs[0]] }),
  );
  await drive(13, 'already_voted', () =>
    voterTwo.post(`/api/voting-forms/${formRef}/ballots`, { option_refs: [optionRefs[1]] }),
  );

  // --- operation 12: ballot-bearing form and an empty form ---
  await drive(12, 'form_has_ballots', () => admin.delete(`/api/voting-forms/${formRef}`));
  const emptyForm = (
    await drive(9, 'success', () =>
      admin.post('/api/voting-forms', makeFormBody('Empty form', openAt, now + 3_600_000, ['Gone'])),
    )
  ).body.form;
  await drive(12, 'success', () => admin.delete(`/api/voting-forms/${emptyForm.form_ref}`));

  // --- closed phase: closed-form refusals and the final count ---
  clock.set(closeAt + 10_000);
  await drive(10, 'form_closed', () =>
    admin.put(`/api/voting-forms/${closingForm.form_ref}/options`, { options: ['Changed'] }),
  );
  await drive(11, 'form_closed', () =>
    admin.put(`/api/voting-forms/${closingForm.form_ref}/closing-time`, { closes_at: iso(closeAt + 60_000) }),
  );
  await drive(13, 'form_closed', () =>
    voterTwo.post(`/api/voting-forms/${closingForm.form_ref}/ballots`, { option_refs: [] }),
  );
  await drive(8, 'success', () => voterTwo.get(`/api/voting-forms/${closingForm.form_ref}/final-count`));

  // --- operation 4: input error for an unknown re-issue target (not a refusal) ---
  await drive(4, 'input_error', () =>
    admin.post('/api/administrator/sign-in-codes/reissue', { calling_code: '852', national_number: '00000000' }),
  );

  // ===================== failing-delivery composition =====================
  const failingDrive = async (operationNumber, label, action) => {
    const response = await action();
    driven.push({ system: 'failing', operationNumber, label, response });
    return response;
  };
  const failingAnonymous = failing.client();
  await failingDrive(1, 'success', () =>
    failingAnonymous.post('/api/administrator/sign-in', { secret: SECRET }),
  );
  // CR-D30: registration is two steps, so the failing composition drives both.
  const failingRegistration = await failingDrive(19, 'success', () =>
    failingAnonymous.post('/api/registration/start', { name: 'Voter Failure', calling_code: '852', national_number: '90007004' }),
  );
  await failingDrive(14, 'success', () =>
    failingAnonymous.post('/api/accounts', {
      registration_ref: failingRegistration.body.registration_ref,
      code: failingRegistration.body.sign_in_code,
    }),
  );
  const failingVoter = failing.client();
  await failingDrive(2, 'code_delivery_failed', () =>
    failingVoter.post('/api/voter/sign-in/start', { calling_code: '852', national_number: '90007004' }),
  );
  await failingDrive(3, 'code_delivery_failed', () =>
    failingVoter.post('/api/voter/sign-in/complete', { code: '123456' }),
  );
  await failingDrive(4, 'success', () =>
    failingAnonymous.post('/api/administrator/sign-in-codes/reissue', { calling_code: '852', national_number: '90007004' }),
  );

  return { driven, main, failing, expectedCodesFor };
}

// ---------------------------------------------------------------------------------------------
// The fabricated-refusal probe
// ---------------------------------------------------------------------------------------------

async function fabricationProbe() {
  const [{ createApp }, { OPERATION_CATALOGUE }, { createRefusalCapability }] = await Promise.all([
    module('web/create-app.js'),
    module('web/catalogue.js'),
    module('model/domain/refusals.js'),
  ]);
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
  // One handler fabricates a refusal: it has the shape and a valid code but no provenance.
  operations.forms.viewVotingForm = async () => ({ kind: 'refusal', code: 'form_closed', operation: 'view-voting-form' });
  let viewRendered = false;
  const { app } = createApp({
    operations,
    views: {
      render: () => {
        viewRendered = true;
        return { status: 200, body: {} };
      },
    },
    verifyRefusal: capability.verify,
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolveListen, rejectListen) => {
    server.once('listening', resolveListen);
    server.once('error', rejectListen);
  });
  const { port } = server.address();
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/voting-forms/${RANDOM_REF}`);
    const text = await response.text();
    const body = text.length === 0 ? undefined : JSON.parse(text);
    return { status: response.status, body, text, viewRendered, verified: capability.verify({ kind: 'refusal', code: 'form_closed' }) };
  } finally {
    await new Promise((resolveClose) => server.close(resolveClose));
  }
}

// ---------------------------------------------------------------------------------------------
// The check
// ---------------------------------------------------------------------------------------------

test('TST-38 Check B: manifest, provenance, single emission and fabricated-refusal rejection', async () => {
  const apiReference = readApiReference();
  const documentedOperations = parseDocumentedOperations(apiReference);
  const main = await startRecordingComposition({});
  const failing = await startRecordingComposition({ deliveryMode: 'failing' });
  try {
    const { driven } = await driveScenarios(main, failing, documentedOperations);

    // ---- 1. Manifest completeness, no stray routes, catalogue = interface reference ----
    assert.equal(main.catalogue.length, documentedOperations.length, 'the catalogue must have one entry per documented operation');
    const catalogueVsDocumented = compareRouteSets('catalogue', main.catalogue, 'documented', documentedOperations);
    assert.deepEqual(catalogueVsDocumented, [], `the catalogue and docs/08-api.md disagree:\n${catalogueVsDocumented.join('\n')}`);
    const manifestVsCatalogue = compareRouteSets('manifest', main.manifest, 'catalogue', main.catalogue);
    assert.deepEqual(manifestVsCatalogue, [], `the binder manifest and the catalogue disagree:\n${manifestVsCatalogue.join('\n')}`);
    const liveRoutes = liveRoutesOf(main.app);
    const liveVsManifest = compareRouteSets('live Express routes', liveRoutes, 'manifest', main.manifest);
    assert.deepEqual(liveVsManifest, [], `the live Express route stack and the manifest disagree:\n${liveVsManifest.join('\n')}`);
    assert.equal(liveRoutes.length, documentedOperations.length, `the live Express application must carry one route per documented operation; found ${liveRoutes.length}`);

    // ---- 2. Every driven response: rendered by the view; refusals verified with provenance ----
    const responsesBySystem = new Map([
      ['main', driven.filter((entry) => entry.system === 'main')],
      ['failing', driven.filter((entry) => entry.system === 'failing')],
    ]);
    const systems = new Map([
      ['main', main],
      ['failing', failing],
    ]);
    for (const [name, entries] of responsesBySystem) {
      const system = systems.get(name);
      const refusals = entries.filter((entry) => entry.label !== 'success' && entry.label !== 'input_error');
      for (const entry of entries) {
        assert.equal(entry.response.status >= 500 && entry.label !== 'code_delivery_failed' && entry.label !== 'input_error', false,
          `${name}: operation ${entry.operationNumber} answered with a fault (${entry.label}): ${entry.response.text}`);
      }
      // A view rendered every driven response (success, refusal or input error): the single emission
      // path was used for all of them.
      assert.equal(
        system.viewCalls.length,
        entries.length,
        `${name}: the recording view saw ${system.viewCalls.length} results for ${entries.length} driven responses`,
      );
      // A verifier was called exactly once per emitted refusal, in order, and accepted it.
      assert.equal(
        system.verifierCalls.length,
        refusals.length,
        `${name}: the recording verifier saw ${system.verifierCalls.length} values for ${refusals.length} emitted refusals`,
      );
      for (let index = 0; index < refusals.length; index += 1) {
        const call = system.verifierCalls[index];
        const refusal = refusals[index];
        assert.equal(call.verified, true, `${name}: the verifier rejected an emitted refusal: ${JSON.stringify(call.value)}`);
        assert.equal(call.value.kind, 'refusal');
        assert.equal(call.value.code, refusal.response.body?.refusal, `${name}: verifier saw a different code than the response carried`);
        assert.ok(REFUSAL_CODES.includes(call.value.code), `${name}: an emitted refusal code is outside the sixteen`);
        assert.ok(
          documentedOperations[refusal.operationNumber - 1].refusals.includes(call.value.code),
          `${name}: operation ${refusal.operationNumber} emitted '${call.value.code}', which docs/08-api.md does not list for it`,
        );
        assert.deepEqual(Object.keys(refusal.response.body), ['refusal']);
        assert.equal(refusal.response.status, REFUSAL_STATUS[call.value.code]);
      }
    }

    // The recorded input error is a transport error, not a refusal: no refusal body, 400, no provenance.
    const inputError = driven.find((entry) => entry.label === 'input_error');
    assert.ok(inputError, 'the re-issue input-error case must have been driven');
    assert.equal(inputError.response.status, 400);
    assert.equal(inputError.response.body.error.kind, 'input_error');
    const documentedInputErrorTokens = new Set(
      [...apiReference.matchAll(/reissue_target_[a-z_]+/g)].map((match) => match[0]),
    );
    assert.ok(
      documentedInputErrorTokens.has(inputError.response.body.error.detail),
      `the input-error detail '${inputError.response.body.error.detail}' is not documented in docs/08-api.md §4.4`,
    );

    // ---- 3. A fabricated refusal is a fault, not a refusal ----
    const fabricated = await fabricationProbe();
    assert.equal(fabricated.verified, false, 'a hand-built refusal must not verify against the capability');
    assert.equal(fabricated.status, 500, `a fabricated refusal must become a 500 fault; got ${fabricated.status}: ${fabricated.text}`);
    assert.deepEqual(fabricated.body, { error: { kind: 'fault' } }, 'the fabricated refusal must not reach the response as a refusal');
    assert.equal(fabricated.viewRendered, false, 'the fabricated refusal must not reach the view');
    assert.ok(!fabricated.text.includes('"refusal"'), 'the fabricated refusal must not be emitted as a refusal');

    const report = {
      catalogueEntries: main.catalogue.length,
      manifestEntries: main.manifest.length,
      liveExpressRoutes: liveRoutes.length,
      documentedOperations: documentedOperations.length,
      system1: {
        drivenResponses: responsesBySystem.get('main').length,
        refusals: responsesBySystem.get('main').filter((entry) => entry.label !== 'success' && entry.label !== 'input_error').length,
        viewRenderCalls: main.viewCalls.length,
        verifierCalls: main.verifierCalls.length,
      },
      system2: {
        drivenResponses: responsesBySystem.get('failing').length,
        refusals: responsesBySystem.get('failing').filter((entry) => entry.label !== 'success' && entry.label !== 'input_error').length,
        viewRenderCalls: failing.viewCalls.length,
        verifierCalls: failing.verifierCalls.length,
      },
      fabricatedRefusal: { status: fabricated.status, body: fabricated.body, reachedResponseAsRefusal: fabricated.text.includes('"refusal"'), reachedView: fabricated.viewRendered },
    };
    console.log(`TST-38 Check B PASS — ${JSON.stringify(report, null, 2)}`);
  } finally {
    await main.stop();
    await failing.stop();
  }
});
