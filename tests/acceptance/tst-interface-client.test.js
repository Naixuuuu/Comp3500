/**
 * Acceptance tests whose evidence is what a person sees in the rebuilt Vue client —
 * the interface-evidenced criteria (FR-15/FR-16 countdown, FR-23/FR-26 sign-in screen, FR-28 wording,
 * FR-31/FR-33 public registration and masked number), plus the honesty statements of design §7.8 at
 * their point of use and the no-receipt confirmation (no acceptance criterion names the latter two, so
 * they are labelled interface evidence rather than given a false TST id).
 *
 * Every test starts the delivered server, runs the delivered Vue client in a real Chromium browser over
 * the DevTools protocol, and asserts on what the rendered page shows.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { openClientSession } from '../browser/client-flow.mjs';
import * as MESSAGES from '../../src/client/src/lib/messages.js';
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

const CANONICAL_MASK = /^\+\*{12}\d{2}$/;

test('TST-15 — AC-15.1 (interface): before opening, the page states the form is not open and shows no countdown', async () => {
  await withClient(
    {},
    async (context) => {
      const admin = await administrator(context);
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
      await session.goto(`#/form/${future.form_ref}`, { text: 'Voting on this form has not opened yet.' });
      const screen = await session.screenText();
      assert.match(screen, /Not yet open/i, 'the phase is stated in words');
      assert.match(screen, /Voting on this form has not opened yet\./i);
      assert.equal(
        await session.page.evaluate(`document.querySelector('.countdown__digits')`),
        null,
        'a not-yet-open form must present no countdown value',
      );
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
      const shown = countdownSeconds(await session.page.evaluate(`(document.querySelector('.countdown__digits') || {}).textContent`));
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
      const first = countdownSeconds(await session.page.evaluate(`document.querySelector('.countdown__digits').textContent`));
      await new Promise((resolveWait) => setTimeout(resolveWait, 2200));
      const second = countdownSeconds(await session.page.evaluate(`document.querySelector('.countdown__digits').textContent`));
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
      await session.page.evaluate(`(() => {
        window.__countdownValues = [];
        const digits = document.querySelector('.countdown__digits');
        if (digits !== null) window.__countdownValues.push((digits.textContent || '').trim());
        const observer = new MutationObserver(() => {
          const value = document.querySelector('.countdown__digits');
          if (value !== null) window.__countdownValues.push((value.textContent || '').trim());
        });
        observer.observe(document.getElementById('main'), { subtree: true, childList: true, characterData: true });
      })()`);
      await new Promise((resolveWait) => setTimeout(resolveWait, 1600));
      context.clock.set(closeAt + 500);
      await session.page.waitFor(`(document.getElementById('main') || {}).innerText.includes('has closed')`, {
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
      await session.goto(`#/form/${form.form_ref}`, { text: 'Voting on this form has closed.' });
      const screen = await session.screenText();
      assert.match(screen, /Closed/i, 'the closed phase is stated in words');
      assert.equal(await session.page.evaluate(`document.querySelector('.countdown__digits')`), null);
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
      assert.match(stepTwo, /shown on the screen because delivery is simulated/, 'the simulated-delivery note is at the same point of use');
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
      await session.fillPhoneGroup('voter-sign-in', phone);
      await session.clickButton('Start sign-in');
      await session.page.waitFor(`document.getElementById('main').innerText.includes('A sign-in code has been sent')`, {
        description: 'release step two',
      });
      const screen = await session.screenText();
      assert.ok(!/Sign-in code:\s*\d/.test(screen), 'the release composition must not show the sign-in code');
      assert.ok(!/shown on the screen/.test(screen), 'the simulated-code note must not appear in the release composition');
      assert.equal(context.transport.requests.length, 1, 'the code was handed to the real delivery service');
      assert.ok(context.transport.requests[0].body.includes('85290007204'), 'the delivery target is the canonical phone number');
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
      await session.fillPhoneGroup('voter-sign-in', '+852 0000 0000');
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
      await session.goto('#/register', { h1: 'Create your account' });
      screens.push(await session.bodyText());

      // CR-D11 replaced the long paragraph with ONE clause. The clause must still say that the
      // phone number is not what is being checked, because silence reads as assurance (FR-28).
      const clause = 'The system checks the code, not who owns the phone.';
      assert.ok(
        screens.some((screen) => screen.includes(clause)),
        'a sign-in screen must say the code is checked, not who owns the phone',
      );
      assert.ok(
        screens.at(-1).includes(clause),
        'the registration screen must say the code is checked, not who owns the phone',
      );
      const forbidden = /(phone (number )?(is |was )?(verified|confirmed|proven|owned)|we (have )?(verified|confirmed) your (phone|number)|ownership (is )?(proven|verified)|2fa|two-factor|second factor)/i;
      for (const screen of screens) {
        assert.ok(!forbidden.test(screen), `an interface screen claims the phone is verified: ${screen.match(forbidden)?.[0]}`);
      }
      assert.ok(!forbidden.test(JSON.stringify(MESSAGES)), 'the interface message table claims the phone is verified');
    },
  );
});

test('TST-31 — AC-31.4 (interface): anyone can create an account from the public screen, with no administrator needed', async () => {
  await withClient(
    {},
    async () => ({ phone: '+852 9000 7210' }),
    async (session, { phone }, context) => {
      // Case 1 and 2: a person who is not signed in creates an account; a second spelling of the same
      // canonical number is refused phone_taken with the sign-in route offered.
      await session.register(phone, 'Public Registration');
      const success = await session.screenText();
      assert.match(success, /Your account was created/i);
      const masked = (/\+\*{12}\d{2}/.exec(success) ?? [])[0];
      assert.ok(CANONICAL_MASK.test(masked ?? ''), `the success screen shows the canonical mask: ${success}`);
      assert.ok(!success.includes('not_administrator'), 'no administrator entitlement language appears');
      assert.ok(
        !success.includes('This action needs an administrator'),
        'the public registration screen needs no administrator',
      );

      await session.goto('#/', { h1: 'Voting forms' });
      await session.goto('#/register', { h1: 'Create your account' });
      await session.setField('register-name', 'Second Spelling');
      const parts = { callingCode: '852', nationalNumber: '9000 7210' };
      await session.setSelect('register-calling-code', parts.callingCode);
      await session.setField('register-national-number', parts.nationalNumber);
      await session.clickButton('Create my account');
      await session.page.waitFor(`document.querySelector('[role="alert"]') !== null`, { description: 'phone_taken refusal' });
      const refusal = await session.screenText();
      assert.match(refusal, /already belongs to an account/i);
      assert.match(refusal, /Sign in with this number/i, 'the phone_taken dead end offers the sign-in route');

      // Case 3: an administrator gets the same public screen and the same behaviour, not a refusal.
      await session.goto('#/administrator-sign-in', { h1: 'Administrator sign-in' });
      await session.setField('administrator-secret', context.secret);
      await session.clickButton('Sign in as administrator');
      await session.page.waitFor(`document.body.innerText.includes('You are signed in as administrator.')`, { description: 'admin signed in' });
      await session.hash('#/register', { h1: 'Create your account' });
      await session.setField('register-name', 'Administrator Creates');
      await session.setSelect('register-calling-code', '852');
      await session.setField('register-national-number', '90007211');
      await session.clickButton('Create my account');
      await session.page.waitFor(`document.getElementById('main').innerText.includes('Your account was created')`, {
        description: 'administrator creation success',
      });
      assert.ok(!(await session.screenText()).includes('not_administrator'));
    },
  );
});

test('TST-33 — AC-33.1 (interface): the screens show the canonical mask and never the full number', async () => {
  await withClient(
    {},
    async () => ({ phone: '+852 9000 7212' }),
    async (session, { phone }) => {
      // Public registration success shows the mask only.
      await session.register(phone, 'Visible Masked');
      const registration = await session.screenText();
      const masked = (/\+\*{12}\d{2}/.exec(registration) ?? [])[0];
      assert.ok(CANONICAL_MASK.test(masked ?? ''), `the registration success shows the canonical mask: ${registration}`);
      assert.equal(masked.slice(-2), '12');
      assert.ok(!registration.includes('+85290007212'), 'the registration screen does not show the canonical number');

      // The voter sign-in screen shows the account's masked phone.
      const code = await session.startVoterSignIn(phone);
      const stepTwo = await session.bodyText();
      assert.match(stepTwo, /\+\*{12}12/, 'the masked phone is shown on the sign-in screen');
      assert.ok(!stepTwo.includes('+85290007212'), 'the canonical number is not shown');
      await session.completeVoterSignIn(code);
      for (const response of [await session.bodyText()]) {
        assert.ok(!response.includes('+85290007212'), 'the full canonical number never appears');
      }
    },
  );
});

test('Interface honesty — the statements sit at their point of use, not in the footer (docs/10 §7.8)', async () => {
  await withClient(
    {},
    async (context) => {
      const admin = await administrator(context);
      await createAccount(admin, 'Interface Voter Honest', '+852 9000 7213');
      const form = await createForm(admin, {
        name: 'Honesty interface form',
        opensAt: BASE_INSTANT + 60_000,
        closesAt: BASE_INSTANT + 3_600_000,
        optionLabels: ['First', 'Second'],
      });
      context.clock.set(BASE_INSTANT + 130_000);
      return { form, phone: '+852 9000 7213' };
    },
    async (session, { form, phone }) => {
      // S3: the FR-28 clause sits beside the code field, which is step 2 of the sign-in.
      await session.goto('#/voter-sign-in', { h1: 'Voter sign-in' });
      const stepTwoCode = await session.startVoterSignIn(phone);
      const signInNote = await session.page.evaluate(`(() => {
        const note = [...document.querySelectorAll('#main .note')].find((element) => (element.textContent || '').includes('not who owns the phone'));
        return note === undefined
          ? null
          : { inFooter: note.closest('footer') !== null, insideForm: note.closest('form') !== null, fontSize: getComputedStyle(note).fontSize };
      })()`);
      assert.ok(signInNote !== null, 'the FR-28 clause is present on S3');
      assert.equal(signInNote.inFooter, false, 'the FR-28 clause is not footer-only');
      assert.equal(signInNote.insideForm, true, 'the FR-28 clause sits with the sign-in form');
      assert.ok(parseFloat(signInNote.fontSize) >= 16, `the note is body-size text, not small print (${signInNote.fontSize})`);
      // Leave step 2 the way a person does: by completing the sign-in. That also clears the step
      // from the tab's memory, so the later navigation does not reopen on the code step.
      await session.completeVoterSignIn(stepTwoCode);

      // S11: the registration honesty note is inside the registration form.
      await session.goto('#/register', { h1: 'Create your account' });
      const registrationNote = await session.page.evaluate(`(() => {
        const note = [...document.querySelectorAll('#main .note')].find((element) => (element.textContent || '').includes('not who owns the phone'));
        return note === undefined ? null : { inFooter: note.closest('footer') !== null, insideForm: note.closest('form') !== null };
      })()`);
      assert.ok(registrationNote !== null, 'the FR-28 clause is present on S11');
      assert.equal(registrationNote.inFooter, false);
      assert.equal(registrationNote.insideForm, true);

      // S2: the countdown note is next to the countdown, within the phase section.
      // The S3 check above started a sign-in to reach the code step, which leaves the step in the
      // tab's memory; leave it before signing in properly, or the next visit opens on step 2.
      // The voter is already signed in from the step above.
      await session.hash(`#/form/${form.form_ref}`, { countdown: true });
      const countdownNote = await session.page.evaluate(`(() => {
        const digits = document.querySelector('.countdown__digits');
        const section = digits === null ? null : digits.closest('section');
        return section === null ? null : section.innerText.includes('The countdown shows the time remaining');
      })()`);
      assert.equal(countdownNote, true, 'the countdown-is-a-display note is next to the countdown');

      // S2: the no-receipt statement is inside the cast confirmation, not only the footer.
      await session.castFirstOption(form.form_ref);
      const receipt = await session.page.evaluate(`(() => {
        const confirmation = document.querySelector('#main .message--success');
        return confirmation === null
          ? null
          : {
              inFooter: confirmation.closest('footer') !== null,
              text: confirmation.innerText,
              fontSize: getComputedStyle(confirmation).fontSize,
            };
      })()`);
      assert.ok(receipt !== null, 'the cast confirmation exists');
      assert.ok(receipt.text.includes('Your ballot was recorded.'));
      assert.ok(receipt.text.includes('There is no receipt and no confirmation number.'), 'the no-receipt statement is at the confirmation');
      assert.equal(receipt.inFooter, false, 'the no-receipt statement is not footer-only');
      assert.ok(parseFloat(receipt.fontSize) >= 16, `the confirmation is body-size text (${receipt.fontSize})`);
      // And no receipt/reference material is invented anywhere.
      assert.ok(!/receipt number|confirmation number:\s*\w|ballot reference|save (this|your) (receipt|reference)/i.test(await session.bodyText()));
    },
  );
});
