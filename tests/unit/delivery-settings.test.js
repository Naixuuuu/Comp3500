/**
 * HTTP-level tests for the delivery settings (operations 15 and 16; CR-D15; docs/10 §15.3).
 *
 * The decisive properties: both operations are administrator-only with `not_administrator` first; the
 * read masks the provider account identifier and returns only whether a token is set; the token is
 * stored (T-19, ADR-013) and never returned; while no provider is configured the sign-in code is the
 * fixed `000000` and is returned for display; an incomplete `release` write is a transport input error
 * that changes nothing.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { httpCall, signInAsAdministrator, startTestServer } from './http-helpers.mjs';

const TOKEN = 'unit-test-provider-token';
const ACCOUNT_IDENTIFIER = 'ACunit1234567890';

test('delivery settings: administrator-only, masked read, token never returned, default code 000000', async () => {
  const server = await startTestServer();
  try {
    const { base } = server;

    const anonymousRead = await httpCall(base, 'GET', '/api/administrator/delivery-settings');
    assert.equal(anonymousRead.status, 403);
    assert.deepEqual(anonymousRead.body, { refusal: 'not_administrator' });
    const anonymousWrite = await httpCall(base, 'PUT', '/api/administrator/delivery-settings', {
      body: { mode: 'simulated' },
    });
    assert.equal(anonymousWrite.status, 403);
    assert.deepEqual(anonymousWrite.body, { refusal: 'not_administrator' });

    const admin = await signInAsAdministrator(base);
    const initial = await httpCall(base, 'GET', '/api/administrator/delivery-settings', {
      sessionRef: admin.sessionRef,
    });
    assert.equal(initial.status, 200);
    assert.deepEqual(initial.body, {
      settings: {
        mode: 'simulated',
        provider_account_identifier_masked: null,
        provider_auth_token_set: false,
        sender: null,
        provider_configured: false,
        code_behaviour: 'default_code_000000',
      },
    });

    // The unconfigured code is the fixed 000000 and is returned for display.
    await httpCall(base, 'POST', '/api/accounts', {
      body: { name: 'Ada', calling_code: '852', national_number: '9000 9901' },
    });
    // A provider is stored all-or-none, in either mode: a partial write is refused and changes nothing.
    const partial = await httpCall(base, 'PUT', '/api/administrator/delivery-settings', {
      sessionRef: admin.sessionRef,
      body: { mode: 'simulated', sender: '+852 3333 4444' },
    });
    assert.equal(partial.status, 400);
    assert.equal(partial.body.error.detail, 'delivery_settings_incomplete_provider');
    const started = await httpCall(base, 'POST', '/api/voter/sign-in/start', {
      body: { calling_code: '852', national_number: '9000 9901' },
    });
    assert.equal(started.status, 200);
    assert.equal(started.body.sign_in_code, '000000');
    assert.equal(started.body.provider_stored, false);

    // Sign in as administrator again (the voter start replaced the cookie).
    const adminAgain = await signInAsAdministrator(base);
    const incomplete = await httpCall(base, 'PUT', '/api/administrator/delivery-settings', {
      sessionRef: adminAgain.sessionRef,
      body: { mode: 'release', sender: '+852 1111 2222' },
    });
    assert.equal(incomplete.status, 400);
    assert.equal(incomplete.body.error.kind, 'input_error');
    assert.equal(incomplete.body.error.detail, 'delivery_settings_incomplete_provider');
    const afterIncomplete = await httpCall(base, 'GET', '/api/administrator/delivery-settings', {
      sessionRef: adminAgain.sessionRef,
    });
    assert.equal(afterIncomplete.body.settings.mode, 'simulated', 'the rejected write changed nothing');

    const configured = await httpCall(base, 'PUT', '/api/administrator/delivery-settings', {
      sessionRef: adminAgain.sessionRef,
      body: {
        mode: 'release',
        provider_account_identifier: ACCOUNT_IDENTIFIER,
        provider_auth_token: TOKEN,
        sender: '+852 1111 2222',
      },
    });
    assert.equal(configured.status, 200);
    assert.equal(configured.body.settings.mode, 'release');
    assert.equal(configured.body.settings.provider_configured, true);
    assert.equal(configured.body.settings.code_behaviour, 'random_code_texted');
    assert.equal(configured.body.settings.provider_auth_token_set, true);
    assert.notEqual(configured.body.settings.provider_account_identifier_masked, ACCOUNT_IDENTIFIER);
    assert.equal(configured.text.includes(TOKEN), false, 'the token must never be returned');
    assert.equal(configured.text.includes(ACCOUNT_IDENTIFIER), false, 'the identifier must not be returned in full');

    const readBack = await httpCall(base, 'GET', '/api/administrator/delivery-settings', {
      sessionRef: adminAgain.sessionRef,
    });
    assert.equal(readBack.text.includes(TOKEN), false);
    assert.equal(readBack.body.settings.provider_auth_token_set, true);
    assert.equal(readBack.body.settings.provider_account_identifier_masked, 'AC************90');

    // The token is data at rest in the store (T-19): the row holds it; the interface never shows it.
    const stored = server.system.store.repositories.deliverySettings.get();
    assert.equal(stored.provider_auth_token, TOKEN);
    assert.equal(stored.provider_account_identifier, ACCOUNT_IDENTIFIER);

    // Switching back to simulated keeps the stored provider values but disables them; the code is
    // 000000 again and the read says why.
    const simulated = await httpCall(base, 'PUT', '/api/administrator/delivery-settings', {
      sessionRef: adminAgain.sessionRef,
      body: { mode: 'simulated' },
    });
    assert.equal(simulated.status, 200);
    assert.equal(simulated.body.settings.provider_configured, true, 'the stored provider stays stored');
    assert.equal(simulated.body.settings.code_behaviour, 'default_code_000000');
    assert.equal(simulated.body.settings.provider_auth_token_set, true, 'the token stays stored');

    // The two simulated states must be distinguishable to the sign-in screen: the provider is
    // stored but inactive, so the response says provider_stored true and the client gives the
    // stored-but-inactive disclosure rather than the no-provider one (docs/10 §15.4.1).
    const startInactive = await httpCall(base, 'POST', '/api/voter/sign-in/start', {
      body: { calling_code: '852', national_number: '9000 9901' },
    });
    assert.equal(startInactive.body.sign_in_code, '000000');
    assert.equal(startInactive.body.provider_stored, true);
  } finally {
    await server.stop();
  }
});

test('delivery settings: a bad mode is a transport input error, not a refusal', async () => {
  const server = await startTestServer();
  try {
    const admin = await signInAsAdministrator(server.base);
    const badMode = await httpCall(server.base, 'PUT', '/api/administrator/delivery-settings', {
      sessionRef: admin.sessionRef,
      body: { mode: 'sometimes' },
    });
    assert.equal(badMode.status, 400);
    assert.equal(badMode.body.error.kind, 'input_error');
    assert.equal(badMode.body.error.detail, 'body.mode');
  } finally {
    await server.stop();
  }
});
