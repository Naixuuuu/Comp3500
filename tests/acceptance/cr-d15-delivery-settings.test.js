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
  createAccount,
  canonicalPhone,
  expectRefusal,
  expectSuccess,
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
    await createAccount(context.client(), 'Settings Voter', '+852 9000 7301');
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

test('CR-D15 — the 000000 disclosure is at the code step, in the caution treatment, not in the footer', async () => {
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
      const disclosure = await session.page.evaluate(`(() => {
        const note = [...document.querySelectorAll('.note--caution')].find((element) => (element.textContent || '').includes('000000'));
        return note === undefined
          ? null
          : {
              text: note.textContent.trim(),
              inFooterOnly: note.closest('.site-footer') !== null,
              inMain: note.closest('#main') !== null,
              computed: { color: getComputedStyle(note).color, background: getComputedStyle(note).backgroundColor },
            };
      })()`);
      assert.ok(disclosure !== null, 'the security disclosure is present at the code step');
      assert.equal(disclosure.text, MESSAGES.DEFAULT_CODE_DISCLOSURE);
      assert.equal(disclosure.inFooterOnly, false, 'the disclosure is not footer-only');
      assert.equal(disclosure.inMain, true, 'the disclosure sits with the sign-in step');
      // The caution role is the amber palette, not the informational note surface.
      const body = await session.bodyText();
      assert.ok(!/No text-message provider is set/.test((await session.page.evaluate(`(document.querySelector('.site-footer') || {}).innerText || ''`))), 'the footer does not carry the disclosure as its only home');
      void body;
    },
  );
});

test('CR-D15 — a stored-but-inactive provider is not described as absent', async () => {
  await withClient(
    { useSettingsDelivery: true },
    async (context) => {
      const admin = await signInAdministratorHttp(context);
      await createAccount(admin, 'Stored Provider Voter', '+852 9000 7304');
      expectSuccess(await admin.put('/api/administrator/delivery-settings', { ...PROVIDER, mode: 'simulated' }), 200);
      return { phone: '+852 9000 7304' };
    },
    async (session, { phone }) => {
      await session.startVoterSignIn(phone);
      const stepTwo = await session.screenText();
      assert.match(stepTwo, /000000/);
      assert.ok(
        stepTwo.includes(MESSAGES.STORED_INACTIVE_CODE_DISCLOSURE),
        'the screen gives the stored-provider reason, not the no-provider reason',
      );
      assert.ok(
        !stepTwo.includes(MESSAGES.DEFAULT_CODE_DISCLOSURE),
        'the screen does not claim that no provider is set while provider settings are stored',
      );
      const cautionCount = await session.page.evaluate(`document.querySelectorAll('.note--caution').length`);
      assert.ok(cautionCount >= 1, 'the warning keeps the caution treatment');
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
