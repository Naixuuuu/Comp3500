/**
 * Seed and act helpers.
 *
 * Everything is driven through the delivered operations (`docs/08-api.md`), never by writing the
 * store: ADR-12's L3 alternative ("tests manipulate the stored records directly") was rejected, and
 * C-10 requires seeding through the operations. The only direct store access in the suite is the
 * inspection path C-8 requires, and it happens in the test files that assert on stored records.
 */

import assert from 'node:assert/strict';

import { Client, expectSuccess } from './http.js';
import { ADMIN_SECRET } from './system.js';

export function instantText(epochMilliseconds) {
  return new Date(epochMilliseconds).toISOString();
}

export function isOpaqueReference(value) {
  return typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);
}

export async function signInAdministrator(client, secret = ADMIN_SECRET) {
  const response = await client.post('/api/administrator/sign-in', { secret });
  expectSuccess(response, 200);
  assert.deepEqual(response.body, { signed_in: true, subject: 'administrator' });
  assert.ok(client.cookie?.startsWith('election_session='), 'the sign-in cookie must be set');
  return response.body;
}

/** The standard administrator client with its own cookie jar. */
export async function administrator(context, secret = context.adminSecret) {
  const client = context.client();
  await signInAdministrator(client, secret);
  return client;
}

/**
 * Create a voting form through the delivered operation.
 * @param {Client} adminClient
 * @param {{name?: string, opensAt: number, closesAt: number}} options epoch-millisecond instants
 * @returns {Promise<object>} the created form view
 */
export async function createVotingForm(adminClient, { name = 'Voting form', opensAt, closesAt }) {
  const response = await adminClient.post('/api/forms', {
    name,
    opens_at: instantText(opensAt),
    closes_at: instantText(closesAt),
  });
  expectSuccess(response, 201);
  return response.body.form;
}

/** Replace a form's option set; returns the changed form view with the new option references. */
export async function setOptions(adminClient, formRef, labels) {
  const response = await adminClient.put(`/api/forms/${formRef}/options`, {
    options: labels.map((label) => ({ label })),
  });
  expectSuccess(response, 200);
  return response.body.form;
}

export async function changeClosingTime(adminClient, formRef, closesAt) {
  const response = await adminClient.put(`/api/forms/${formRef}/closing-time`, {
    closes_at: instantText(closesAt),
  });
  expectSuccess(response, 200);
  return response.body.form;
}

export async function createAccount(adminClient, name, phoneNumber) {
  const response = await adminClient.post('/api/accounts', { name, phone_number: phoneNumber });
  expectSuccess(response, 201);
  return response.body.account;
}

export async function startVoterSignIn(client, phoneNumber) {
  const response = await client.post('/api/voter/sign-in/start', { phone_number: phoneNumber });
  expectSuccess(response, 200);
  return response.body;
}

export async function completeVoterSignIn(client, code) {
  const response = await client.post('/api/voter/sign-in/complete', { code });
  expectSuccess(response, 200);
  return response.body;
}

/**
 * A voter client signed in to the account whose stored phone number is `phoneNumber`. In the
 * simulated composition the sign-in code is shown on screen, so the test reads it from the same
 * response a voter's browser would render (FR-23); it never reads a store digest.
 *
 * @param {object} context the system context from `createTestSystem`
 * @param {string} phoneNumber the exact stored phone text
 * @param {Client} [existingClient] reuse a client (its cookie jar is the session)
 */
export async function signedInVoter(context, phoneNumber, existingClient) {
  const client = existingClient ?? new Client(context.baseUrl);
  const started = await startVoterSignIn(client, phoneNumber);
  assert.equal(typeof started.sign_in_code, 'string', 'the simulated composition must show the sign-in code');
  assert.equal(started.sign_in_code.length, 6);
  await completeVoterSignIn(client, started.sign_in_code);
  return client;
}

export async function castBallot(client, formRef, optionRefs) {
  return client.post(`/api/forms/${formRef}/ballots`, { option_refs: optionRefs });
}

export async function viewVotingForm(client, formRef) {
  return client.get(`/api/forms/${formRef}`);
}

export async function liveCount(client, formRef) {
  return client.get(`/api/forms/${formRef}/live-count`);
}

export async function finalCount(client, formRef) {
  return client.get(`/api/forms/${formRef}/final-count`);
}

export async function listVotingForms(client) {
  return client.get('/api/forms');
}

export async function listFailedSignIns(adminClient) {
  const response = await adminClient.get('/api/failed-sign-ins');
  expectSuccess(response, 200);
  return response.body.failed_sign_ins;
}

export async function reissueSignInCode(adminClient, signInRef) {
  return adminClient.post(`/api/failed-sign-ins/${signInRef}/reissue`);
}

/**
 * Create a voting form that is not yet open, and set its options before the opening instant (the
 * options freeze at opening, AC-11.1). The caller advances the controlled clock to open it.
 *
 * @returns {Promise<{admin: Client, form: object, opensAt: number, closesAt: number}>}
 */
export async function prepareForm(
  context,
  labels,
  { name = 'Voting form', now = context.clock.read(), opensIn = 60_000, duration = 3_600_000 } = {},
) {
  const admin = await administrator(context);
  const opensAt = now + opensIn;
  const closesAt = opensAt + duration;
  const form = await createVotingForm(admin, { name, opensAt, closesAt });
  assert.equal(form.phase, 'not_open', 'options can only be set before the opening instant');
  const withOptions = await setOptions(admin, form.form_ref, labels);
  return { admin, form: withOptions, opensAt, closesAt };
}

/**
 * A ready-made arrangement used by several criteria: an administrator, an open voting form with
 * the given option labels, and one voter account (not signed in). It advances the controlled clock
 * to one second after the opening instant; callers that need another instant set the clock again.
 *
 * @returns {Promise<{admin: Client, form: object, account: object, phoneNumber: string, opensAt: number, closesAt: number}>}
 */
export async function openFormArrangement(
  context,
  labels,
  { name = 'Voting form', now = context.clock.read(), opensIn = 60_000, duration = 3_600_000 } = {},
) {
  const prepared = await prepareForm(context, labels, { name, now, opensIn, duration });
  context.clock.set(prepared.opensAt + 1000);
  const phoneNumber = '+852 9000 0001';
  const account = await createAccount(prepared.admin, 'Voter One', phoneNumber);
  return { ...prepared, account, phoneNumber };
}
