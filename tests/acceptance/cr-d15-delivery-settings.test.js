/**
 * Evidence for `CR-D15` (the delivery-settings screen) and the security disclosure it introduces.
 *
 * There is no acceptance criterion for `CR-D15` — it is a customer change request that adds two
 * operations and changes the delivered sign-in-code behaviour — so these tests are labelled with the
 * change request, not given an invented TST id. They cover the parts that can only be wrong in the
 * delivered composition: the two operations are administrator-only, the auth token is never returned,
 * the stored-settings code policy produces the fixed `000000` while no provider is active, and the
 * interface carries the disclosure at the code step (not the footer) in both `000000` states and hides
 * both code and disclosure when a provider is active.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { openClientSession } from '../browser/client-flow.mjs';
import * as MESSAGES from '../../src/client/src/lib/messages.js';
import {
  BASE_INSTANT,
  createAcceptanceContext,
  createAccount, createAccountClearingDelivery,
  canonicalPhone,
  expectRefusal,
  expectSuccess,
  forgetDeliveryRecord,
} from './support/harness.mjs';

async function withClient(contextOptions, setup, run) {
  const context = await createAcceptanceContext(contextOptions);
  let session;
  try {
    const fixtures = await setup(context);
    session = await openClientSession(context);
    await run(session, fixtures, context);
  } finally {
    if (session !== undefined) await session.close().catch(() => context.stop());
    else await context.stop().catch(() => {});
  }
}

async function signInAdministratorHttp(context) {
  const admin = context.client();
  expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.secret }), 200);
  return admin;
}

const PROVIDER = {
  mode: 'release',
  provider_account_identifier: 'AC1234567890',
  provider_auth_token: 'SECRET-TOKEN-NEVER-RETURNED',
  sender: '+852 1111 2222',
};

test('CR-D15 — operations 15/16 are administrator-only and the auth token is never returned', async () => {
  await withNoBrowser();
});

async function withNoBrowser() {
  const context = await createAcceptanceContext({ useSettingsDelivery: true });
  try {
    await createAccountClearingDelivery(context, 'Settings Voter', '+852 9000 7301');
    const anonymous = context.client();
    expectRefusal(await anonymous.get('/api/administrator/delivery-settings'), 'not_administrator');
    expectRefusal(await anonymous.put('/api/administrator/delivery-settings', { mode: 'simulated' }), 'not_administrator');

    const admin = await signInAdministratorHttp(context);
    const read = await admin.get('/api/administrator/delivery-settings');
    expectSuccess(read, 200);
    const initial = read.body.settings;
    assert.equal(initial.mode, 'simulated');
    assert.equal(initial.provider_configured, false);
    assert.equal(initial.provider_auth_token_set, false);
    assert.equal(initial.code_behaviour, 'default_code_000000');

    // A release write without a provider is the documented transport input error, not a refusal.
    const incomplete = await admin.put('/api/administrator/delivery-settings', { mode: 'release' });
    assert.equal(incomplete.status, 400);
    assert.equal(incomplete.body.error.kind, 'input_error');
    assert.equal(incomplete.body.error.detail, 'delivery_settings_incomplete_provider');

    const written = await admin.put('/api/administrator/delivery-settings', PROVIDER);
    expectSuccess(written, 200);
    const saved = written.body.settings;
    assert.equal(saved.mode, 'release');
    assert.equal(saved.provider_configured, true);
    assert.equal(saved.provider_auth_token_set, true);
    assert.equal(saved.code_behaviour, 'random_code_texted');
    assert.match(saved.provider_account_identifier_masked, /^AC\*+90$/);
    assert.ok(!JSON.stringify(written.body).includes(PROVIDER.provider_auth_token), 'the auth token is never returned');
    assert.ok(!JSON.stringify((await admin.get('/api/administrator/delivery-settings')).body).includes(PROVIDER.provider_auth_token));

    // The delivered settings-driven code policy: a provider active -> no plaintext code and a texted
    // random code (the recording transport receives it); no provider active -> 000000.
    const voter = context.client();
    const active = await voter.post('/api/voter/sign-in/start', {
      calling_code: '852',
      national_number: '90007301',
    });
    expectSuccess(active, 200);
    assert.equal(active.body.sign_in_code, undefined, 'an active provider must not show a code');
    assert.equal(context.transport.requests.length, 1, 'the random code is handed to the provider transport');

    const simulated = await admin.put('/api/administrator/delivery-settings', { mode: 'simulated' });
    expectSuccess(simulated, 200);
    assert.equal(simulated.body.settings.provider_configured, true, 'the stored provider stays stored');
    const started = await context.client().post('/api/voter/sign-in/start', {
      calling_code: '852',
      national_number: '90007301',
    });
    expectSuccess(started, 200);
    assert.equal(started.body.sign_in_code, '000000');
    assert.equal(started.body.provider_stored, true, 'the response says the provider is stored but inactive');
  } finally {
    await context.stop();
  }
}

test('CR-D15 — the fixed default code is shown, with the administrator reminder and no verification claim', async () => {
  // CR-D22 removed the third-party warning; CR-D31 brought back the FACT that no provider is set, plus a
  // reminder addressed to the administrator. Both are asserted here, and so is the absence of any claim
  // that the phone number is verified (FR-28).
  await withClient(
    { useSettingsDelivery: true },
    async (context) => {
      const admin = await signInAdministratorHttp(context);
      await createAccount(admin, 'Disclosure Voter', '+852 9000 7303');
      return { phone: '+852 9000 7303' };
    },
    async (session, { phone }) => {
      await session.startVoterSignIn(phone);
      const code = await session.page.evaluate(`(document.querySelector('.code-box') || {}).textContent || ''`);
      assert.match(code, /000000/, 'the delivered composition shows the fixed default code');
      const codesStep = await session.screenText();
      assert.match(codesStep, /No text-message provider is (set|active)/, 'the fact is stated (CR-D31)');
      assert.match(
        codesStep,
        /Administrator: set the text-message API in Delivery settings/i,
        'the administrator reminder is present (CR-D31)',
      );
      assert.ok(
        !/anyone who knows a phone number/i.test(codesStep),
        'the third-party warning stays removed (CR-D22 not reversed)',
      );
      assert.ok(
        !/verified|confirmed|proven/.test((await session.screenText()).toLowerCase()),
        'nothing on the screen claims the phone number is verified (FR-28)',
      );
    },
  );
});

test('CR-D15 — a stored-but-inactive provider is not described as absent', async () => {
  // The warning is gone (CR-D22). The falsehood that started this test was the screen claiming no provider
  // was set while provider settings were stored, so what still has to hold is that the screen makes no such
  // claim, and that the settings read model still distinguishes the two states.
  await withClient(
    { useSettingsDelivery: true },
    async (context) => {
      const admin = await signInAdministratorHttp(context);
      await createAccount(admin, 'Stored Provider Voter', '+852 9000 7304');
      const written = await admin.put('/api/administrator/delivery-settings', { ...PROVIDER, mode: 'simulated' });
      expectSuccess(written, 200);
      const saved = written.body.settings;
      assert.equal(saved.mode, 'simulated');
      assert.equal(saved.provider_configured, true, 'a stored provider is reported as configured');
      return { phone: '+852 9000 7304' };
    },
    async (session, { phone }) => {
      await session.startVoterSignIn(phone);
      const stepTwo = await session.screenText();
      assert.match(stepTwo, /000000/, 'the fixed code is still what the person types');
      assert.ok(
        !/No text-message provider is set/.test(stepTwo),
        'the screen no longer claims that no provider is set while provider settings are stored',
      );
    },
  );
});

test('CR-D15 — an active provider hides the code and the disclosure, and sends the code', async () => {
  await withClient(
    { useSettingsDelivery: true },
    async (context) => {
      const admin = await signInAdministratorHttp(context);
      await createAccount(admin, 'Active Provider Voter', '+852 9000 7305');
      expectSuccess(await admin.put('/api/administrator/delivery-settings', PROVIDER), 200);
      return { phone: '+852 9000 7305' };
    },
    async (session, { phone }, context) => {
      forgetDeliveryRecord(context);
      await session.goto('#/voter-sign-in', { h1: 'Voter sign-in' });
      await session.fillPhoneGroup('voter-sign-in', phone);
      await session.clickButton('Start sign-in');
      await session.page.waitFor(`document.getElementById('main').innerText.includes('A sign-in code has been sent')`, {
        description: 'release step two',
      });
      const stepTwo = await session.screenText();
      assert.equal(await session.page.evaluate(`document.querySelector('.code-box')`), null, 'no code is shown when a provider is active');
      assert.ok(!stepTwo.includes('000000'), 'the 000000 disclosure is absent when a provider is active');
      assert.match(stepTwo, /A sign-in code has been sent as a text message/);
      assert.equal(context.transport.requests.length, 1, 'the random code was handed to the provider transport');
    },
  );
});

test('CR-D15 — the S12 screen reads and writes the settings and never reveals the token', async () => {
  await withClient(
    { useSettingsDelivery: true },
    async () => ({}),
    async (session, _fixtures, context) => {
      // Anonymous: the screen offers the administrator sign-in, not the settings.
      await session.goto('#/delivery-settings', { h1: 'Delivery settings' });
      const anonymous = await session.screenText();
      assert.match(anonymous, /needs an administrator sign-in/i);
      assert.ok(!anonymous.includes('Provider account identifier'), 'the unauthenticated screen shows no settings');

      await session.signInAdministrator();
      await session.hash('#/delivery-settings', { h1: 'Delivery settings' });
      await session.page.waitFor(`document.getElementById('main').innerText.includes('Current settings')`, {
        description: 'settings read',
      });
      const initial = await session.screenText();
      assert.match(initial, /Simulated/);
      assert.match(initial, /Provider auth token[\s\S]*Not set/i);
      assert.match(initial, /000000/);

      // Write the provider through the S12 form; the token is entered but never displayed again.
      await session.setSelect('delivery-mode', 'release');
      await session.setField('delivery-provider-account', PROVIDER.provider_account_identifier);
      await session.setField('delivery-provider-token', PROVIDER.provider_auth_token);
      await session.setField('delivery-sender', PROVIDER.sender);
      await session.clickButton('Save delivery settings');
      await session.page.waitFor(`document.getElementById('main').innerText.includes('Delivery settings saved.')`, {
        description: 'settings saved',
      });
      const saved = await session.screenText();
      assert.match(saved, /Text-message provider/);
      assert.match(saved, /Provider auth token[\s\S]*Set/i);
      assert.ok(!(await session.bodyText()).includes(PROVIDER.provider_auth_token), 'the token never comes back to the screen');
      assert.ok(!JSON.stringify(context.transport.requests).includes(PROVIDER.provider_auth_token), 'the token is not handed to the delivery transport');
    },
  );
});
