/**
 * Acceptance tests whose evidence is what a person sees in the delivered browser client —
 * the interface-evidenced criteria: the countdown display (FR-15/FR-16), the simulated and release
 * sign-in screen (FR-23/FR-26), the wording audit (FR-28), and the masked phone (FR-33). Plus the
 * no-receipt confirmation (design §7.4; no acceptance criterion names it, so it is labelled as
 * interface evidence rather than given a TST id).
 *
 * Each test starts the delivered server, runs the delivered client in a real Chromium browser over
 * the DevTools protocol, and asserts on what the rendered page shows. A test that cannot fail is not
 * a test: each assertion is about a rendered state, not about the DOM containing a particular string
 * for its own sake.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { openClientSession } from '../browser/client-flow.mjs';
import * as MESSAGES from '../../src/client/messages.js';
import {
  BASE_INSTANT,
  administrator,
  auditEvents,
  createAcceptanceContext,
  createAccount,
  createForm,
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

function countdownSeconds(text) {
  const match = /(\d{2}):(\d{2}):(\d{2})/.exec(text ?? '');
  assert.ok(match !== null, `the countdown is not in the expected form: ${text}`);
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

test('TST-15 — AC-15.1 (interface): before opening, the page states the form is not open and shows no countdown', async () => {
  await withClient(
    {},
    async (context) => {
      const admin = await administrator(context);
      await createAccount(admin, 'Interface Voter 15', '+852 9000 7201');
      const future = await createForm(admin, {
        name: 'Future interface form',
        opensAt: BASE_INSTANT + 600_000,
        closesAt: BASE_INSTANT + 3_600_000,
        optionLabels: ['Later'],
      });
      context.clock.set(BASE_INSTANT + 1000);
      return { future };
    },
    async (session, { future }) => {
      await session.goto(`#/form/${future.form_ref}`, { text: 'not opened yet' });
      const screen = await session.screenText();
      assert.match(screen, /Voting on this form has not opened yet\./i);
      const countdown = await session.page.evaluate(`document.querySelector('.countdown-value')`);
      assert.equal(countdown, null, 'a not-yet-open form must present no countdown value');
    },
  );
});

test('TST-16 — AC-16.1 (interface): the shown countdown equals closing time minus current time', async () => {
  await withClient(
    {},
    async (context) => {
      const admin = await administrator(context);
      const form = await createForm(admin, {
        name: 'Countdown form',
        opensAt: BASE_INSTANT + 60_000,
        closesAt: BASE_INSTANT + 3_600_000,
        optionLabels: ['One', 'Two'],
      });
      context.clock.set(BASE_INSTANT + 130_000);
      return { form, closesAt: BASE_INSTANT + 3_600_000 };
    },
    async (session, { form, closesAt }, context) => {
      await session.goto(`#/form/${form.form_ref}`, { countdown: true });
      const shown = countdownSeconds(await session.page.evaluate(`(document.querySelector('.countdown-value') || {}).textContent`));
      const expected = Math.max(0, Math.round((closesAt - context.clock.read()) / 1000));
      assert.ok(Math.abs(shown - expected) <= 2, `the countdown shows ${shown}s but closing time minus current time is ${expected}s`);
    },
  );
});

test('TST-16 — AC-16.2 (interface): the countdown decreases by the elapsed interval', async () => {
  await withClient(
    {},
    async (context) => {
      const admin = await administrator(context);
      const form = await createForm(admin, {
        name: 'Tick form',
        opensAt: BASE_INSTANT + 60_000,
        closesAt: BASE_INSTANT + 3_600_000,
        optionLabels: ['One'],
      });
      context.clock.set(BASE_INSTANT + 130_000);
      return { form };
    },
    async (session, { form }) => {
      await session.goto(`#/form/${form.form_ref}`, { countdown: true });
      const first = countdownSeconds(await session.page.evaluate(`document.querySelector('.countdown-value').textContent`));
      await new Promise((resolveWait) => setTimeout(resolveWait, 2200));
      const second = countdownSeconds(await session.page.evaluate(`document.querySelector('.countdown-value').textContent`));
      assert.ok(second < first, `the countdown did not decrease: ${first}s then ${second}s`);
      assert.ok(first - second >= 1 && first - second <= 4, `the decrease was ${first - second}s, outside the two-second observation window`);
    },
  );
});

test('TST-16 — AC-16.3 (interface): at the closing time the countdown reads zero', async () => {
  await withClient(
    {},
    async (context) => {
      const admin = await administrator(context);
      const closeAt = BASE_INSTANT + 120_000;
      const form = await createForm(admin, {
        name: 'Zero form',
        opensAt: BASE_INSTANT + 60_000,
        closesAt: closeAt,
        optionLabels: ['One'],
      });
      context.clock.set(closeAt - 1500);
      return { form, closeAt };
    },
    async (session, { form, closeAt }, context) => {
      await session.goto(`#/form/${form.form_ref}`, { countdown: true });
      // Record every countdown text the page displays from now on.
      await session.page.evaluate(`(() => {
        window.__countdownValues = [];
        const box = document.querySelector('.countdown-value');
        if (box !== null) window.__countdownValues.push((box.textContent || '').trim());
        const observer = new MutationObserver(() => {
          const value = document.querySelector('.countdown-value');
          if (value !== null) window.__countdownValues.push((value.textContent || '').trim());
        });
        observer.observe(document.getElementById('main'), { subtree: true, childList: true, characterData: true });
      })()`);
      await new Promise((resolveWait) => setTimeout(resolveWait, 1600));
      context.clock.set(closeAt + 500);
      await session.page.waitFor(`(document.getElementById('screen') || {}).innerText.includes('has closed')`, {
        description: 'closed state after the countdown reaches zero',
        timeout: 10_000,
      });
      const values = await session.page.evaluate(`window.__countdownValues || []`);
      assert.ok(
        values.some((value) => countdownSeconds(value) === 0),
        `the countdown never read zero at the closing time; values shown: ${JSON.stringify(values)}`,
      );
    },
  );
});

test('TST-16 — AC-16.4 (interface): after the closing time no positive time remaining is shown', async () => {
  await withClient(
    {},
    async (context) => {
      const admin = await administrator(context);
      const closeAt = BASE_INSTANT + 120_000;
      const form = await createForm(admin, {
        name: 'Closed interface form',
        opensAt: BASE_INSTANT + 60_000,
        closesAt: closeAt,
        optionLabels: ['One'],
      });
      context.clock.set(closeAt + 60_000);
      return { form };
    },
    async (session, { form }) => {
      await session.goto(`#/form/${form.form_ref}`, { text: 'has closed' });
      const screen = await session.screenText();
      assert.match(screen, /Voting on this form has closed\./i);
      const countdown = await session.page.evaluate(`document.querySelector('.countdown-value')`);
      assert.equal(countdown, null, 'no countdown value is shown after the closing time');
      assert.ok(!/Time remaining:\s*\d{2}:\d{2}:\d{2}/.test(screen), 'no positive time remaining is shown after closing');
    },
  );
});

test('TST-23 — AC-23.1 (interface): the simulated sign-in code is shown on the screen and recorded', async () => {
  await withClient(
    {},
    async (context) => {
      const admin = await administrator(context);
      await createAccount(admin, 'Interface Voter 23', '+852 9000 7203');
      return { phone: '+852 9000 7203' };
    },
    async (session, { phone }, context) => {
      const code = await session.startVoterSignIn(phone);
      const stepTwo = await session.screenText();
      assert.match(stepTwo, new RegExp(`Sign-in code: ${code}`), 'the sign-in code is shown on the screen');
      assert.match(stepTwo, /shown on the screen because delivery is simulated/, 'the simulated-delivery honesty note is shown with the code');
      const events = auditEvents(context.storePath).filter((event) => event.event_kind === 'sign_in_code_generated');
      assert.ok(events.some((event) => event.code_value === code), 'the shown code is the code recorded in the audit trail');
    },
  );
});

test('TST-26 — AC-26.1 (interface): the release composition sends the code and shows no code on the screen', async () => {
  await withClient(
    { deliveryMode: 'release' },
    async (context) => {
      const admin = await administrator(context);
      await createAccount(admin, 'Interface Voter 26', '+852 9000 7204');
      return { phone: '+852 9000 7204' };
    },
    async (session, { phone }, context) => {
      await session.goto('#/voter-sign-in', { h1: 'Voter sign-in' });
      await session.setField('voter-phone', phone);
      await session.clickButton('Start sign-in');
      await session.page.waitFor(`document.querySelector('#screen').innerText.includes('A sign-in code has been sent')`, {
        description: 'release step two',
      });
      const screen = await session.screenText();
      assert.ok(!/Sign-in code:\s*\d/.test(screen), 'the release composition must not show the sign-in code');
      assert.ok(!/shown on the screen/.test(screen), 'the simulated-code note must not appear in the release composition');
      assert.equal(context.transport.requests.length, 1, 'the code was handed to the real delivery service');
    },
  );
});

test('TST-28 — AC-28.1 (interface): no screen or refusal message claims the phone number is verified', async () => {
  await withClient(
    {},
    async (context) => {
      const admin = await administrator(context);
      await createAccount(admin, 'Interface Voter 28', '+852 9000 7205');
      return { phone: '+852 9000 7205' };
    },
    async (session, { phone }) => {
      const screens = [];
      await session.goto('#/voter-sign-in', { h1: 'Voter sign-in' });
      screens.push(await session.bodyText());
      await session.setField('voter-phone', '+852 0000 0000');
      await session.clickButton('Start sign-in');
      await session.page.waitFor(`document.querySelector('[role="alert"]') !== null`, { description: 'refusal shown' });
      screens.push(await session.bodyText());
      const code = await session.startVoterSignIn(phone);
      screens.push(await session.bodyText());
      await session.setField('sign-in-code', '000000');
      await session.clickButton('Complete sign-in');
      await session.page.waitFor(`document.querySelector('[role="alert"]') !== null`, { description: 'code refusal shown' });
      screens.push(await session.bodyText());
      await session.completeVoterSignIn(code);
      screens.push(await session.bodyText());

      // The required negative is present: the step says it does not verify the phone number.
      assert.ok(
        screens[0].includes('It does not verify that the phone number belongs to you.'),
        'the sign-in step must say it does not verify the phone number',
      );
      // No screen may claim the opposite.
      const forbidden = /(phone (number )?(is |was )?(verified|confirmed|proven|owned)|we (have )?(verified|confirmed) your (phone|number)|ownership (is )?(proven|verified)|2fa|two-factor|second factor)/i;
      for (const screen of screens) {
        assert.ok(!forbidden.test(screen), `an interface screen claims the phone is verified: ${screen.match(forbidden)?.[0]}`);
      }
      // And no message the interface defines may carry such a claim.
      const allStrings = JSON.stringify(MESSAGES);
      assert.ok(!forbidden.test(allStrings), 'the interface message table claims the phone is verified');
    },
  );
});

test('TST-33 — AC-33.1 (interface): the screens show the masked phone and never the full number', async () => {
  await withClient(
    {},
    async (context) => {
      const admin = await administrator(context);
      await createAccount(admin, 'Interface Voter 33', '+852 9000 7206');
      return { phone: '+852 9000 7206' };
    },
    async (session, { phone }) => {
      // The voter sign-in screen shows the account's masked phone.
      const code = await session.startVoterSignIn(phone);
      const stepTwo = await session.bodyText();
      assert.match(stepTwo, /\*+\d{2}/, 'the masked phone is shown on the sign-in screen');
      assert.ok(!stepTwo.includes(phone), 'the full phone number is not shown');
      await session.completeVoterSignIn(code);

      // The account-creation success message shows the masked phone only.
      await session.goto('#/', { h1: 'Voting forms' });
      await session.signInAdministrator();
      await session.hash('#/create-account', { h1: 'Create a voter account' });
      await session.setField('account-name', 'Visible Masked');
      await session.setField('account-phone', '+852 9000 7207');
      await session.clickButton('Create account');
      await session.page.waitFor(`document.querySelector('#screen').innerText.includes('Account created')`, {
        description: 'account creation success',
      });
      const success = await session.screenText();
      assert.match(success, /\*+\d{2}/, 'the account-creation message shows the masked phone');
      assert.ok(!success.includes('+852 9000 7207'), 'the account-creation message does not show the full phone number');
      assert.ok(!(await session.bodyText()).includes('+852 9000 7207'), 'no screen shows the full phone number');
    },
  );
});

test('Interface honesty — the cast confirmation carries the no-receipt acknowledgement (docs/10 §7.4; not an acceptance criterion)', async () => {
  await withClient(
    {},
    async (context) => {
      const admin = await administrator(context);
      await createAccount(admin, 'Interface Voter Receipt', '+852 9000 7208');
      const closeAt = BASE_INSTANT + 3_600_000;
      const form = await createForm(admin, {
        name: 'Receipt interface form',
        opensAt: BASE_INSTANT + 60_000,
        closesAt: closeAt,
        optionLabels: ['First', 'Second'],
      });
      context.clock.set(BASE_INSTANT + 130_000);
      return { form, phone: '+852 9000 7208' };
    },
    async (session, { form, phone }) => {
      await session.signInVoter(phone);
      await session.castFirstOption(form.form_ref);
      const confirmation = await session.screenText();
      assert.ok(confirmation.includes('Your ballot was recorded.'), 'the confirmation states the ballot was recorded');
      assert.ok(
        confirmation.includes('There is no receipt and no confirmation number.'),
        'the confirmation carries the no-receipt acknowledgement',
      );
      assert.ok(
        confirmation.includes('a cast ballot cannot be changed'),
        'the confirmation states the ballot cannot be changed',
      );
      // No receipt material is invented anywhere on the page.
      const page = await session.bodyText();
      assert.ok(!/receipt number|confirmation number:\s*\w|ballot reference|save (this|your) (receipt|reference)/i.test(page), 'the page invents no receipt or reference');
      // Leaving and returning shows no "already voted" state; the server's refusal is the only statement.
      await session.hash('#/', { h1: 'Voting forms' });
      await session.hash(`#/form/${form.form_ref}`, { countdown: true });
      const formAgain = await session.screenText();
      assert.ok(!/you (have )?already voted|voted ✓|you have voted/i.test(formAgain), 'no voted state is remembered after leaving the page');
      await session.page.evaluate(`document.querySelector('input[name="ballot-option"]').click()`);
      await session.clickButton('Cast ballot');
      await session.page.waitFor(`document.querySelector('[role="alert"]') !== null`, { description: 'already_voted refusal' });
      const refusal = await session.screenText();
      assert.match(refusal, /already cast a ballot on this voting form/i, 'the second attempt gets the already_voted refusal message');
      assert.match(refusal, /No second ballot was recorded/i, 'the refusal states no second ballot was recorded');
    },
  );
});
