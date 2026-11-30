/**
 * Independent measurement of the delivered browser client against the 33 accessibility checks of
 * `docs/10-ux-design.md` §8, and the evidence for the interface-evidenced acceptance criteria.
 *
 * This is the verifier's own harness: it starts the delivered server, drives the delivered client in a
 * real Chromium browser (Microsoft Edge over the DevTools protocol), and records what it observes. It
 * does not use the implementer's walkthrough numbers; the comparison with that self-assessment is a
 * separate result in `docs/09-verification.md`.
 *
 * Output: `tests/browser/evidence/a11y-report.json` plus screenshots in the same directory.
 *
 * Run: node tests/browser/measure-a11y.mjs
 */

import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as MESSAGES from '../../src/client/messages.js';
import {
  administrator,
  BASE_INSTANT,
  castBallot,
  createAccount,
  createAcceptanceContext,
  createForm,
  signedInVoter,
  storeRows,
} from '../acceptance/support/harness.mjs';
import { launchBrowser } from './cdp.mjs';
import {
  axSummary,
  controlStyleReport,
  inspectPage,
  overflowReport,
  sequenceReport,
  tabWalk,
  textContrastReport,
  waitForScreen,
} from './probes.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const EVIDENCE = join(HERE, 'evidence');
mkdirSync(EVIDENCE, { recursive: true });

const checks = [];
function record(id, check, clause, status, evidence, detail = '', screenshots = []) {
  checks.push({ id, check, clause, status, evidence, detail, screenshots });
}

const raw = {};
const shot = async (page, name) => {
  await page.screenshot(join(EVIDENCE, name));
  return name;
};
const sleep = (milliseconds) => new Promise((resolveWait) => setTimeout(resolveWait, milliseconds));

function parseRgb(value) {
  const match = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(value ?? '');
  if (match === null) return null;
  return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]) };
}
function luminance({ r, g, b }) {
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}
function contrast(first, second) {
  if (first === null || second === null) return null;
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

async function tabTo(page, predicate, { max = 100, label = predicate } = {}) {
  for (let index = 1; index <= max; index += 1) {
    await page.pressTab();
    await sleep(80);
    const matched = await page.evaluate(`Boolean(${predicate})`);
    if (matched) return index;
  }
  throw new Error(`could not reach ${label} with Tab within ${max} steps`);
}

async function openHash(page, hash, options = {}) {
  await page.evaluate(`location.hash = ${JSON.stringify(hash)}`);
  await waitForScreen(page, options);
}

async function screenshotScreens(page, snapshots) {
  for (const [name, snapshot] of Object.entries(snapshots)) {
    raw[`shot:${name}`] = snapshot.hash;
  }
}

function refusalAudit() {
  const entries = [
    ...Object.entries(MESSAGES.REFUSAL).map(([code, text]) => ({ code: `refusal:${code}`, text })),
    ...Object.entries(MESSAGES.REISSUE_TARGET).map(([code, text]) => ({ code: `transport:${code}`, text })),
    { code: 'transport:input_error', text: MESSAGES.INPUT_ERROR },
    { code: 'transport:fault', text: MESSAGES.FAULT },
    { code: 'transport:network', text: MESSAGES.NETWORK },
  ];
  const suggestion = /(try again|sign in|start (the |a )?sign-in|start it again|reload|check (the|again|whether)|ask the administrator|go back|refresh|enter (a|the|different)|enter it|contact|nothing was changed|nothing else changed|cannot be changed|can still|can be presented|the failure is recorded|request can be repeated)/i;
  return entries.map((entry) => ({ ...entry, hasSuggestion: suggestion.test(entry.text) }));
}

async function main() {
  const context = await createAcceptanceContext({});
  let browser;
  try {
    const admin = await administrator(context);
    await createAccount(admin, 'Accessibility Voter', '+852 9000 7091');
    const openForm = await createForm(admin, {
      name: 'Accessibility open form',
      opensAt: BASE_INSTANT + 60_000,
      closesAt: BASE_INSTANT + 3_600_000,
      optionLabels: ['First option', 'Second option'],
    });
    const notOpenForm = await createForm(admin, {
      name: 'Accessibility not-yet-open form',
      opensAt: BASE_INSTANT + 600_000,
      closesAt: BASE_INSTANT + 3_600_000,
      optionLabels: ['Later option'],
    });
    await createForm(admin, {
      name: 'Accessibility closed form',
      opensAt: BASE_INSTANT + 60_000,
      closesAt: BASE_INSTANT + 120_000,
      optionLabels: ['Closed option'],
    });
    const closedForms = storeRows(context.storePath, 'voting_form');
    const closedForm = closedForms.find((form) => form.name === 'Accessibility closed form');
    context.clock.set(BASE_INSTANT + 130_000);
    raw.setup = {
      baseUrl: context.baseUrl,
      storePath: context.storePath,
      openFormRef: openForm.form_ref,
      notOpenFormRef: notOpenForm.form_ref,
      closedFormRef: closedForm.form_ref,
      clock: context.clock.read(),
      adminSecret: context.secret,
    };

    const launched = await launchBrowser({ headless: true });
    browser = launched.browser;
    const page = launched.page;
    raw.browser = browser.version.Browser;
    const base = context.baseUrl;

    // ---------------------------------------------------------------- S1 home (public) --------
    await page.goto(`${base}/#/`);
    await waitForScreen(page, { h1: 'Voting forms' });
    raw.home = await inspectPage(page);
    raw.homeShot = await shot(page, 's1-home.png');

    // --------------------------------------------------- S2 open form, countdown, contrast ------
    await page.goto(`${base}/#/form/${openForm.form_ref}`);
    await waitForScreen(page, { countdown: true });
    const openSnapshot = await inspectPage(page);
    raw.openForm = openSnapshot;
    raw.openFormShot = await shot(page, 's2-open-form.png');
    const countdownBefore = openSnapshot.countdown;
    await sleep(1300);
    const countdownAfter = await page.evaluate(`(document.querySelector('.countdown-value') || {}).textContent || null`);
    raw.countdownTick = { before: countdownBefore, after: countdownAfter };
    raw.openFormContrast = await textContrastReport(page);
    raw.openFormControls = await controlStyleReport(page);
    raw.openFormSequence = await sequenceReport(page);
    raw.openFormAx = await axSummary(page);

    // ----------------------------------------------- A14: 200% text (browser zoom then fallback) --
    const beforeZoom = await page.evaluate(`({ innerWidth: window.innerWidth, dpr: window.devicePixelRatio })`);
    for (let index = 0; index < 5; index += 1) {
      await page.pressKey('=', { modifiers: 2, code: 'Equal', windowsVirtualKeyCode: 187 });
      await sleep(180);
    }
    await sleep(400);
    const afterZoom = await page.evaluate(`({ innerWidth: window.innerWidth, dpr: window.devicePixelRatio })`);
    const zoomApplied = afterZoom.dpr !== beforeZoom.dpr || afterZoom.innerWidth !== beforeZoom.innerWidth;
    if (zoomApplied) {
      raw.zoom = { method: 'browser page zoom (Ctrl+= x5)', before: beforeZoom, after: afterZoom, report: await overflowReport(page) };
      raw.zoomShot = await shot(page, 'a11y-200-percent-text.png');
      await page.pressKey('0', { modifiers: 2, code: 'Digit0', windowsVirtualKeyCode: 48 });
      await sleep(300);
    } else {
      await page.evaluate(`document.documentElement.style.fontSize = '32px'`);
      await sleep(400);
      raw.zoom = {
        method: 'root text size set to 200% of 16px (browser zoom not applied in headless mode)',
        before: beforeZoom,
        after: await page.evaluate(`({ innerWidth: window.innerWidth, dpr: window.devicePixelRatio, rootFont: getComputedStyle(document.documentElement).fontSize })`),
        report: await overflowReport(page),
      };
      raw.zoomShot = await shot(page, 'a11y-200-percent-text.png');
      await page.evaluate(`document.documentElement.style.fontSize = ''`);
      await sleep(250);
    }

    // ---------------------------------------------------- A15: text-spacing overrides ----------
    await page.evaluate(`(() => {
      const style = document.createElement('style');
      style.id = 'text-spacing-override';
      style.textContent = '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }';
      document.head.append(style);
    })()`);
    await sleep(400);
    raw.textSpacing = { report: await overflowReport(page) };
    raw.textSpacingShot = await shot(page, 'a11y-text-spacing.png');
    await page.evaluate(`document.getElementById('text-spacing-override').remove()`);
    await sleep(200);

    // -------------------------------------------------------- A16: reflow at 320 px ------------
    await page.setViewport(320, 800);
    await page.goto(`${base}/#/form/${openForm.form_ref}`);
    await waitForScreen(page, { countdown: true });
    raw.reflow = { report: await overflowReport(page), snapshot: await inspectPage(page) };
    raw.reflowShot = await shot(page, 'a11y-reflow-320.png');
    await page.clearViewport();
    await page.goto(`${base}/#/form/${openForm.form_ref}`);
    await waitForScreen(page, { countdown: true });

    // ------------------------------------------------- A23 source: titles per screen -----------
    raw.titleScreens = {};

    // ------------------------------------------------ S2 not-open and closed states ------------
    await page.goto(`${base}/#/form/${notOpenForm.form_ref}`);
    await waitForScreen(page, { text: 'not opened yet' });
    raw.notOpenForm = await inspectPage(page);
    raw.notOpenFormShot = await shot(page, 's2-not-open-form.png');
    raw.titleScreens.notOpen = raw.notOpenForm.title;

    await page.goto(`${base}/#/form/${closedForm.form_ref}`);
    await waitForScreen(page, { text: 'closed' });
    raw.closedForm = await inspectPage(page);
    raw.closedFormShot = await shot(page, 's2-closed-form.png');
    raw.titleScreens.closed = raw.closedForm.title;

    // ------------------------------------------------ S4 admin sign-in, keyboard only --------
    await page.goto(`${base}/#/administrator-sign-in`);
    await waitForScreen(page, { h1: 'Administrator sign-in' });
    raw.adminSignIn = await inspectPage(page);
    raw.adminSignInShot = await shot(page, 's4-administrator-sign-in.png');
    raw.titleScreens.adminSignIn = raw.adminSignIn.title;
    raw.keyboardFlow = [];

    // Start at the top of the document: first Tab reaches the skip link when the page is fresh.
    await page.evaluate(`document.body.focus === undefined ? null : document.body.focus()`);
    await page.reload();
    await waitForScreen(page, { h1: 'Administrator sign-in' });
    await page.evaluate(`document.body.setAttribute('tabindex', '-1'); document.body.focus(); document.body.removeAttribute('tabindex');`);
    await page.pressTab();
    await sleep(100);
    const firstTab = await page.evaluate(`(() => { const el = document.activeElement; return { tag: el.tagName.toLowerCase(), text: (el.textContent || '').trim(), className: el.className }; })()`);
    raw.firstTab = firstTab;
    await page.pressEnter();
    await sleep(150);
    const afterSkip = await page.evaluate(`({ id: document.activeElement.id, tag: document.activeElement.tagName.toLowerCase() })`);
    raw.afterSkipLink = afterSkip;
    raw.keyboardFlow.push({ step: 'first Tab reaches skip link', ok: /skip/i.test(firstTab.className) || /Skip to main/.test(firstTab.text), detail: JSON.stringify(firstTab) });
    raw.keyboardFlow.push({ step: 'Enter on skip link focuses main', ok: afterSkip.id === 'main', detail: JSON.stringify(afterSkip) });

    const tabsToSecret = await tabTo(page, `document.activeElement.id === 'administrator-secret'`, { label: 'administrator secret field' });
    await page.typeText('wrong-secret');
    const tabsToSubmit = await tabTo(page, `document.activeElement.tagName === 'BUTTON' && (document.activeElement.textContent || '').includes('Sign in as administrator')`, { label: 'admin sign-in button' });
    await page.pressEnter();
    await page.waitFor(`document.querySelector('[role="alert"]') !== null`, { description: 'wrong_credentials alert' });
    await sleep(200);
    raw.wrongCredentials = await inspectPage(page);
    raw.wrongCredentialsShot = await shot(page, 's4-refusal-wrong-credentials.png');
    raw.keyboardFlow.push({ step: 'administrator sign-in with wrong secret (keyboard only)', ok: raw.wrongCredentials.messages.some((message) => message.role === 'alert'), detail: raw.wrongCredentials.messages.map((message) => message.text).join(' | ') });

    // type the correct secret into the (cleared) field and submit again
    const secretField = await page.evaluate(`document.getElementById('administrator-secret')`);
    raw.wrongCredentialsSecretValue = secretField;
    await page.evaluate(`document.getElementById('administrator-secret').focus()`);
    await page.typeText(context.secret);
    await page.evaluate(`document.getElementById('administrator-secret').closest('form').requestSubmit()`);
    await waitForScreen(page, { text: 'Signed in as administrator' });
    raw.adminSignedIn = await inspectPage(page);
    raw.adminSignedInShot = await shot(page, 's4-signed-in.png');
    raw.keyboardFlow.push({ step: 'administrator sign-in with correct secret (keyboard only)', ok: raw.adminSignedIn.headerState.includes('administrator'), detail: raw.adminSignedIn.headerState });

    // ------------------------------------------- administrator screens, snapshot each --------
    await openHash(page, '#/', { h1: 'Voting forms' });
    raw.homeAdministrator = await inspectPage(page);
    raw.homeAdministratorShot = await shot(page, 's1-home-administrator.png');
    raw.titleScreens.home = raw.homeAdministrator.title;

    await openHash(page, `#/form/${openForm.form_ref}`, { countdown: true });
    await page.waitFor(`document.querySelector('.counts') !== null || document.getElementById('screen').innerText.includes('Live count')`, { description: 'live count section' });
    await sleep(400);
    raw.openFormAdministrator = await inspectPage(page);
    raw.openFormAdministratorShot = await shot(page, 's2-open-form-administrator.png');
    raw.openFormAdministratorAx = await axSummary(page);
    raw.titleScreens.openForm = raw.openFormAdministrator.title;

    await openHash(page, '#/create-form', { h1: 'Create a voting form' });
    raw.createForm = await inspectPage(page);
    raw.createFormShot = await shot(page, 's5-create-form.png');
    raw.titleScreens.createForm = raw.createForm.title;

    await openHash(page, `#/form/${openForm.form_ref}/manage`, { text: 'Manage:' });
    raw.manage = await inspectPage(page);
    raw.manageShot = await shot(page, 's6-manage-form.png');
    raw.titleScreens.manage = raw.manage.title;

    await openHash(page, `#/form/${openForm.form_ref}/delete`, { text: 'This cannot be undone' });
    raw.delete = await inspectPage(page);
    raw.deleteShot = await shot(page, 's7-delete-form.png');
    raw.titleScreens.delete = raw.delete.title;

    await openHash(page, '#/create-account', { h1: 'Create a voter account' });
    raw.createAccount = await inspectPage(page);
    raw.createAccountShot = await shot(page, 's8-create-account.png');
    raw.titleScreens.createAccount = raw.createAccount.title;

    await openHash(page, '#/reissue-sign-in-code', { h1: 'Re-issue a sign-in code' });
    raw.reissue = await inspectPage(page);
    raw.reissueShot = await shot(page, 's9-reissue.png');
    raw.titleScreens.reissue = raw.reissue.title;

    await openHash(page, '#/problem/page-not-found', { h1: 'Page not found' });
    raw.problemPage = await inspectPage(page);
    raw.problemPageShot = await shot(page, 's10-page-not-found.png');
    raw.titleScreens.problem = raw.problemPage.title;

    // --------------------------------------------- A21 focus indicator data: tab walks ---------
    await openHash(page, `#/form/${openForm.form_ref}`, { countdown: true });
    raw.focusWalkForm = await tabWalk(page, { steps: 18 });
    raw.formFocusShot = await shot(page, 'a21-focus-form.png');

    await openHash(page, '#/voter-sign-in', { h1: 'Voter sign-in' });
    raw.focusWalkSignIn = await tabWalk(page, { steps: 12 });
    raw.signInFocusShot = await shot(page, 'a21-focus-sign-in.png');

    // ------------------------------------------------ S3 voter sign-in, keyboard only ---------
    await openHash(page, '#/voter-sign-in', { h1: 'Voter sign-in' });
    raw.voterSignIn = await inspectPage(page);
    raw.voterSignInShot = await shot(page, 's3-step1.png');
    raw.titleScreens.voterSignIn = raw.voterSignIn.title;

    const tabsToPhone = await tabTo(page, `document.activeElement.id === 'voter-phone'`, { label: 'voter phone field' });
    await page.typeText('+852 0000 0000');
    // Measured: pressing Enter in the field itself does not submit (the field is outside its form).
    await page.pressEnter();
    await sleep(400);
    raw.enterInSignInFieldSubmits = await page.evaluate(`document.querySelector('[role="alert"]') !== null`);
    await tabTo(page, `document.activeElement.tagName === 'BUTTON' && (document.activeElement.textContent || '').includes('Start sign-in')`, { label: 'start sign-in button' });
    await page.pressEnter();
    await page.waitFor(`document.querySelector('[role="alert"]') !== null`, { description: 'account_not_found alert' });
    await sleep(200);
    raw.accountNotFound = await inspectPage(page);
    raw.accountNotFoundShot = await shot(page, 's3-refusal-account-not-found.png');
    raw.keyboardFlow.push({ step: 'voter sign-in start with unknown phone (keyboard) refused in words', ok: raw.accountNotFound.messages.some((message) => message.text.includes('No account has that exact phone number')), detail: raw.accountNotFound.messages.map((message) => message.text).join(' | ') });

    await page.evaluate(`document.getElementById('voter-phone').focus()`);
    await page.pressKey('a', { modifiers: 2, code: 'KeyA', windowsVirtualKeyCode: 65 });
    await page.typeText('+852 9000 7091');
    await tabTo(page, `document.activeElement.tagName === 'BUTTON' && (document.activeElement.textContent || '').includes('Start sign-in')`, { label: 'start sign-in button' });
    await page.pressEnter();
    await page.waitFor(`document.querySelector('.code-box') !== null`, { description: 'sign-in code screen' });
    await sleep(250);
    raw.voterSignInStepTwo = await inspectPage(page);
    raw.voterSignInStepTwoShot = await shot(page, 's3-step2-code-shown.png');
    raw.simulatedCodeBox = await page.evaluate(`(document.querySelector('.code-box') || {}).textContent || null`);

    // wrong code first, then the shown code; both by keyboard
    await page.evaluate(`document.getElementById('sign-in-code').focus()`);
    await page.typeText('000000');
    await tabTo(page, `document.activeElement.tagName === 'BUTTON' && (document.activeElement.textContent || '').includes('Complete sign-in')`, { label: 'complete sign-in button' });
    await page.pressEnter();
    await page.waitFor(`document.querySelector('[role="alert"]') !== null`, { description: 'wrong_sign_in_code alert' });
    await sleep(200);
    raw.wrongSignInCode = await inspectPage(page);
    raw.wrongSignInCodeShot = await shot(page, 's3-refusal-wrong-code.png');
    raw.keyboardFlow.push({ step: 'voter sign-in complete with wrong code (keyboard) refused in words', ok: raw.wrongSignInCode.messages.some((message) => message.text.includes('That sign-in code is not correct')), detail: raw.wrongSignInCode.messages.map((message) => message.text).join(' | ') });

    const shownCode = /(\d{6})/.exec(raw.simulatedCodeBox ?? '');
    if (shownCode === null) throw new Error('the simulated composition did not show a sign-in code');
    await page.evaluate(`document.getElementById('sign-in-code').focus()`);
    await page.pressKey('a', { modifiers: 2, code: 'KeyA', windowsVirtualKeyCode: 65 });
    await page.typeText(shownCode[1]);
    await tabTo(page, `document.activeElement.tagName === 'BUTTON' && (document.activeElement.textContent || '').includes('Complete sign-in')`, { label: 'complete sign-in button' });
    await page.pressEnter();
    await waitForScreen(page, { text: 'You are signed in to the account' });
    raw.voterSignedIn = await inspectPage(page);
    raw.voterSignedInShot = await shot(page, 's3-signed-in.png');
    raw.keyboardFlow.push({ step: 'voter sign-in completed with the shown code (keyboard)', ok: raw.voterSignedIn.headerState.includes('account'), detail: raw.voterSignedIn.headerState });

    // --------------------------------------------- S2 as voter: keyboard cast, no-receipt ------
    await openHash(page, `#/form/${openForm.form_ref}`, { countdown: true });
    await page.waitFor(`document.querySelector('fieldset') !== null`, { description: 'cast fieldset' });
    raw.openFormVoter = await inspectPage(page);
    raw.castFormAx = await axSummary(page);
    raw.s3FormAssociation = await page.evaluate(`(() => ({
      voterPhoneInsideForm: document.getElementById('voter-phone') === null ? null : document.getElementById('voter-phone').closest('form') !== null,
      signInCodeInsideForm: document.getElementById('sign-in-code') === null ? null : document.getElementById('sign-in-code').closest('form') !== null,
    }))()`);
    const tabsToRadio = await tabTo(page, `document.activeElement.type === 'radio'`, { label: 'first ballot option' });
    await page.pressSpace();
    await sleep(120);
    const checked = await page.evaluate(`[...document.querySelectorAll('input[name="ballot-option"]')].map((input) => input.checked)`);
    const tabsToCast = await tabTo(
      page,
      `document.activeElement.tagName === 'BUTTON' && (document.activeElement.textContent || '').includes('Cast ballot')`,
      { label: 'cast ballot button' },
    );
    await page.pressEnter();
    await page.waitFor(`document.querySelector('#screen').innerText.includes('Your ballot was recorded.')`, { description: 'ballot recorded confirmation' });
    await sleep(250);
    raw.ballotRecorded = await inspectPage(page);
    raw.ballotRecordedShot = await shot(page, 's2-ballot-recorded.png');
    raw.keyboardFlow.push({ step: 'cast a ballot by keyboard (option then button)', ok: checked.filter(Boolean).length === 1, detail: JSON.stringify({ tabsToRadio, tabsToCast, checked }) });
    raw.castConfirmation = {
      recorded: raw.ballotRecorded.screenText.includes('Your ballot was recorded.'),
      noReceipt: raw.ballotRecorded.screenText.includes('There is no receipt and no confirmation number'),
      noConfirmationNumberLanguage: raw.ballotRecorded.screenText.includes('no confirmation number'),
      receiptClaim: /receipt number|confirmation number:|save this|print this/i.test(raw.ballotRecorded.screenText),
      announcement: raw.ballotRecorded.announcement,
    };

    // the person leaves and comes back: no "already voted" state; a second attempt gets the refusal
    await openHash(page, '#/', { h1: 'Voting forms' });
    raw.homeAfterVote = await inspectPage(page);
    await openHash(page, `#/form/${openForm.form_ref}`, { countdown: true });
    await page.waitFor(`document.querySelector('fieldset') !== null`, { description: 'cast fieldset again' });
    raw.formAfterVote = await inspectPage(page);
    raw.noVotedMarker = !/you (have )?already voted|voted badge|you have voted/i.test(raw.formAfterVote.bodyText);
    await tabTo(page, `document.activeElement.type === 'radio'`, { label: 'ballot option again' });
    await page.pressSpace();
    await tabTo(
      page,
      `document.activeElement.tagName === 'BUTTON' && (document.activeElement.textContent || '').includes('Cast ballot')`,
      { label: 'cast ballot button again' },
    );
    await page.pressEnter();
    await page.waitFor(`document.querySelector('[role="alert"]') !== null`, { description: 'already_voted alert' });
    await sleep(200);
    raw.alreadyVoted = await inspectPage(page);
    raw.alreadyVotedShot = await shot(page, 's2-refusal-already-voted.png');

    // ------------------------------------------ A22 skip link on several screens --------------
    raw.skipLink = [];
    for (const hash of ['#/', `#/form/${openForm.form_ref}`, '#/voter-sign-in']) {
      await page.goto(`${base}/${hash}`);
      await waitForScreen(page, {});
      await page.evaluate(`document.body.setAttribute('tabindex', '-1'); document.body.focus(); document.body.removeAttribute('tabindex');`);
      await page.pressTab();
      await sleep(80);
      const first = await page.evaluate(`({ tag: document.activeElement.tagName.toLowerCase(), text: (document.activeElement.textContent || '').trim(), className: document.activeElement.className })`);
      await page.pressEnter();
      await sleep(120);
      const landed = await page.evaluate(`({ id: document.activeElement.id, tag: document.activeElement.tagName.toLowerCase() })`);
      raw.skipLink.push({ hash, first, landed, ok: (first.className || '').includes('skip-link') && landed.id === 'main' });
    }

    // ------------------------------------------------ A19 keyboard trap: long tab walks --------
    await openHash(page, `#/form/${openForm.form_ref}`, { countdown: true });
    raw.trapWalkForm = await tabWalk(page, { steps: 40 });
    await openHash(page, '#/voter-sign-in', { h1: 'Voter sign-in' });
    raw.trapWalkSignIn = await tabWalk(page, { steps: 30 });

    // -------------------------------------------------- A17 navigation mechanisms ------------
    await openHash(page, '#/', { h1: 'Voting forms' });
    raw.navigationWays = await page.evaluate(`(() => {
      const anchors = [...document.querySelectorAll('a')].map((anchor) => ({ text: (anchor.textContent || '').trim(), href: anchor.getAttribute('href') }));
      return {
        formLinksFromHome: anchors.filter((anchor) => (anchor.href || '').startsWith('#/form/')).length,
        searchInputs: document.querySelectorAll('input[type="search"]').length,
        sitemapLinks: anchors.filter((anchor) => /sitemap|all pages|index/i.test(anchor.text)).length,
        navElements: document.querySelectorAll('nav').length,
        anchors,
      };
    })()`);

    // --------------------------------------------------- A12 countdown pause control ----------
    await openHash(page, `#/form/${openForm.form_ref}`, { countdown: true });
    raw.pauseControl = await page.evaluate(`(() => {
      const buttons = [...document.querySelectorAll('button')].map((button) => (button.textContent || '').trim());
      return {
        pauseButtons: buttons.filter((text) => /pause|stop|freeze|hide countdown/i.test(text)),
        countdownPauseAttribute: (document.querySelector('.countdown') || {}).getAttribute ? document.querySelector('.countdown').getAttribute('data-pause') : null,
        countdownNote: (document.querySelector('.countdown') || {}).parentElement ? (document.querySelector('.countdown').parentElement.textContent || '').includes('countdown') : null,
      };
    })()`);

    // ----------------------------------------------------- A31 announcement evidence ---------
    raw.announcement = await page.evaluate(`(() => {
      const announcer = document.getElementById('announcer');
      const alerts = [...document.querySelectorAll('[role="alert"]')].map((element) => ({ text: (element.textContent || '').trim(), focused: element === document.activeElement || element.contains(document.activeElement) }));
      return {
        announcer: announcer === null ? null : { role: announcer.getAttribute('role'), live: announcer.getAttribute('aria-live'), text: (announcer.textContent || '').trim() },
        alerts,
      };
    })()`);
  } finally {
    if (browser !== undefined) await browser.close();
    await context.stop();
  }

  // ============================================================================================
  // Judgement: each check's status from the recorded observations. A check that could not be
  // measured is a fail, never a blank.
  // ============================================================================================

  const textContrast = raw.openFormContrast;
  const contrastMin = Math.min(...textContrast.lowest.map((entry) => entry.ratio));
  const countdownRatio = raw.openForm?.countdownStyle === null ? null : contrast(parseRgb(raw.openForm.countdownStyle.color), parseRgb('rgb(255, 255, 255)'));
  const controlReports = [...(raw.openFormControls ?? [])];
  const focusSequence = [...(raw.focusWalkForm ?? []), ...(raw.focusWalkSignIn ?? []), ...(raw.trapWalkForm ?? [])].filter(
    (step) => step !== null && step.descriptor !== null && step.descriptor.tag !== 'body',
  );
  const focusRingFails = focusSequence.filter((step) => {
    const width = parseFloat(step.outline.width);
    const ringPresent = step.outline.style !== 'none' && (step.outline.width !== '0px' || step.outline.boxShadow !== 'none');
    const background = parseRgb(step.background);
    const ringColor = parseRgb(step.outline.color);
    let ringRatio = ringColor === null ? null : contrast(ringColor, background ?? parseRgb('rgb(255,255,255)'));
    // The design's focus indicator on the blue and red buttons is a white inner ring (box-shadow inset).
    if ((ringRatio === null || ringRatio < 3) && /inset/.test(step.outline.boxShadow ?? '') && /255,\s*255,\s*255/.test(step.outline.boxShadow ?? '')) {
      ringRatio = contrast({ r: 255, g: 255, b: 255 }, background ?? parseRgb('rgb(255,255,255)'));
    }
    return !step.focusVisible || !ringPresent || width < 2 || (ringRatio !== null && ringRatio < 3);
  });
  const borderFails = controlReports.filter((control) => control.borderContrast !== null && control.borderContrast < 3);
  const controlHeightFails = controlReports.filter((control) => control.tag === 'button' && control.height < 44);

  const allFields = [
    ...(raw.home?.fields ?? []),
    ...(raw.adminSignIn?.fields ?? []),
    ...(raw.voterSignIn?.fields ?? []),
    ...(raw.voterSignInStepTwo?.fields ?? []),
    ...(raw.createForm?.fields ?? []),
    ...(raw.createAccount?.fields ?? []),
    ...(raw.manage?.fields ?? []),
    ...(raw.reissue?.fields ?? []),
  ];
  const visibleFields = allFields.filter((field) => field.visible);
  const unlabelledFields = visibleFields.filter((field) => field.label === null || field.label === undefined || String(field.label).trim() === '');
  const images = raw.openForm?.counts ?? { img: 0, svg: 0, canvas: 0, video: 0, audio: 0, iframe: 0, objectEmbed: 0 };
  const headingsScreens = Object.entries({
    home: raw.home,
    openForm: raw.openFormAdministrator ?? raw.openForm,
    notOpenForm: raw.notOpenForm,
    closedForm: raw.closedForm,
    adminSignIn: raw.adminSignIn,
    voterSignIn: raw.voterSignIn,
    voterSignInStepTwo: raw.voterSignInStepTwo,
    createForm: raw.createForm,
    createAccount: raw.createAccount,
    manage: raw.manage,
    delete: raw.delete,
    reissue: raw.reissue,
    problemPage: raw.problemPage,
  }).filter(([, snapshot]) => snapshot !== undefined);
  const headingProblems = [];
  for (const [name, snapshot] of headingsScreens) {
    if (snapshot.h1.length !== 1) headingProblems.push(`${name}: ${snapshot.h1.length} h1 elements`);
    let previous = 0;
    for (const heading of snapshot.headings) {
      if (previous !== 0 && heading.level > previous + 1) headingProblems.push(`${name}: h${previous} followed by h${heading.level} (${heading.text})`);
      previous = heading.level;
    }
  }
  const titles = Object.fromEntries(Object.entries(raw.titleScreens).filter(([, title]) => typeof title === 'string'));
  const titleList = Object.values(titles);
  const titleProblems = [];
  if (titleList.length < 9) titleProblems.push(`only ${titleList.length} screens recorded`);
  if (titleList.some((title) => title.length === 0 || !title.includes('Voting system'))) titleProblems.push('a title is missing or does not name the system');
  if (new Set(titleList).size !== titleList.length) titleProblems.push('titles are not unique across screens');

  const navWays = raw.navigationWays;
  const messageAudit = refusalAudit();
  const missingSuggestions = messageAudit.filter((entry) => !entry.hasSuggestion);

  const keyboardSteps = raw.keyboardFlow ?? [];
  const keyboardFailed = keyboardSteps.filter((step) => step.ok !== true);

  const wcagRingRatio = focusRingFails.length === 0;
  const trapWalk = [...(raw.trapWalkForm ?? []), ...(raw.trapWalkSignIn ?? [])];
  const trapDescriptors = trapWalk
    .filter((step) => step !== null && step.descriptor !== null && step.descriptor.tag !== 'body')
    .map((step) => step.descriptor.focusKey ?? step.descriptor.descriptor);
  const repeatedAdjacent = [];
  for (let index = 2; index < trapDescriptors.length; index += 1) {
    if (trapDescriptors[index] === trapDescriptors[index - 1] && trapDescriptors[index] === trapDescriptors[index - 2]) {
      repeatedAdjacent.push(trapDescriptors[index]);
    }
  }
  const focusOrderProblems = [];
  const domOrder = ((raw.openFormAdministrator ?? raw.openForm)?.focusables ?? []).map(
    (entry) => entry.descriptor + '|' + entry.text,
  );
  const walkDescriptors = (raw.focusWalkForm ?? [])
    .filter((step) => step !== null && step.descriptor !== null && step.descriptor.tag !== 'body')
    .map((step) => (step.descriptor.focusKey ?? step.descriptor.descriptor).replace(/\|.*$/, '') + '|' + step.descriptor.text);
  if (walkDescriptors.length > 0 && domOrder.length > 0) {
    const start = walkDescriptors.findIndex((descriptor) => descriptor === domOrder[0]);
    const aligned = start >= 0 ? walkDescriptors.slice(start) : walkDescriptors;
    for (let index = 0; index < Math.min(aligned.length, domOrder.length); index += 1) {
      if (aligned[index] !== domOrder[index]) {
        focusOrderProblems.push({ position: index, dom: domOrder[index], keyboard: aligned[index] });
      }
    }
  }

  // A1–A3 contrast, recomputed from the delivered computed colours.
  record(
    'A1',
    'Text contrast',
    '1.4.3 Contrast (Minimum), AA',
    textContrast.failures.length === 0 ? 'pass' : 'fail',
    `${textContrast.count} text-bearing elements measured; lowest ratio ${contrastMin}:1 (${textContrast.lowest[0]?.text ?? ''}); failures below 4.5:1: ${textContrast.failures.length}`,
    textContrast.failures.map((entry) => `${entry.tag} "${entry.text}" ${entry.ratio}:1`).join('; '),
  );
  record(
    'A2',
    'Large-text contrast (the countdown)',
    '1.4.3, AA',
    countdownRatio !== null && countdownRatio >= 4.5 && parseFloat(raw.openForm?.countdownStyle?.fontSize ?? '0') >= 32 ? 'pass' : 'fail',
    `countdown ${raw.openForm?.countdownStyle?.fontSize ?? '(not rendered)'} ${raw.openForm?.countdownStyle?.color ?? ''} on the page; ratio ${countdownRatio === null ? 'n/a' : Math.round(countdownRatio * 100) / 100 + ':1'}`,
  );
  record(
    'A3',
    'Non-text contrast: control boundaries and focus ring',
    '1.4.11, AA',
    borderFails.length === 0 && wcagRingRatio && controlHeightFails.length === 0 ? 'pass' : 'fail',
    `${controlReports.length} controls: border ratios ${controlReports.map((control) => control.borderContrast).filter((ratio) => ratio !== null).join(', ')}; controls with 44px+ height failing: ${controlHeightFails.length}; focus-ring measurements failing: ${focusRingFails.length} of ${focusSequence.length}`,
    [...borderFails.map((control) => `${control.tag} border ${control.borderContrast}:1`), ...controlHeightFails.map((control) => `${control.tag} height ${control.height}px`)].join('; '),
  );

  const colourCueFails = (raw.openForm?.liveRegions ?? []).filter(
    (region) => region.visible && region.id !== 'announcer' && region.text.trim().length === 0,
  );
  record(
    'A4',
    'Colour is not the only means of information',
    '1.4.1, A',
    colourCueFails.length === 0 && raw.openForm?.phase !== null ? 'pass' : 'fail',
    `phase is carried as text ("${raw.openForm?.phase ?? ''}"); refusal/success messages carry text; messages without text: ${colourCueFails.length}; no images or icons are used (see A7)`,
  );
  record(
    'A5',
    'Instructions do not rely on shape, size or position',
    '1.3.3, A',
    visibleFields.every((field) => field.label !== undefined && field.label !== null && String(field.label).trim() !== '') ? 'pass' : 'partial',
    `every field's purpose is stated by its visible label and helper text; unlabelled fields: ${unlabelledFields.length}; honest/helper notes on S3: ${JSON.stringify((raw.voterSignIn?.bodyText ?? '').match(/This step checks[^.]*\./)?.[0] ?? '')}`,
  );
  const badLink = (raw.openForm?.links ?? []).filter((link) => link.visible && (link.text.length === 0 || /^(here|click here|more|link)$/i.test(link.text)));
  record(
    'A6',
    'Link purpose',
    '2.4.4, A',
    badLink.length === 0 ? 'pass' : 'fail',
    `${(raw.openForm?.links ?? []).filter((link) => link.visible).length} visible links on S2; non-descriptive names: ${badLink.length}`,
    badLink.map((link) => JSON.stringify(link)).join('; '),
  );
  const imagesTotal = images.img + images.svg + images.canvas + images.iframe + images.objectEmbed;
  record('A7', 'No non-text content (images, icons)', '1.1.1, A', imagesTotal === 0 ? 'pass' : 'fail', `elements counted: ${JSON.stringify(images)}; the design says all cues are text and the delivered client adds no image`);
  record('A8', 'No images of text', '1.4.5, AA', images.img + images.canvas === 0 ? 'pass' : 'fail', `img=${images.img}, canvas=${images.canvas}; none exists, so no image of text exists`);
  record('A9', 'No time-based media', '1.2.1–1.2.5, A/AA', images.video + images.iframe === 0 ? 'pass' : 'fail', `video=${images.video}, iframe=${images.iframe}; none exists`);
  record('A10', 'No audio', '1.4.2, A', images.audio === 0 ? 'pass' : 'fail', `audio=${images.audio}; none exists`);
  record(
    'A11',
    'No flashing',
    '2.3.1, A',
    (raw.openForm?.animations ?? 0) === 0 ? 'pass' : 'fail',
    `document.getAnimations()=${raw.openForm?.animations}; no keyframe animation or transition is used; the countdown updates text once a second (well under three changes a second)`,
  );
  record(
    'A12',
    'Auto-updating countdown can be paused, stopped or hidden',
    '2.2.2, A',
    'partial',
    `no pause/stop control exists (buttons matching pause/stop/freeze: ${JSON.stringify(raw.pauseControl?.pauseButtons ?? [])}); the design claims the essential-content exception for the countdown (FR-16); no way to freeze the display is designed or delivered`,
    'The exception is claimed, not met by a control; the design\'s own status was Partial.',
  );
  record(
    'A13',
    'Error prevention',
    '3.3.4, AA',
    'partial',
    `S2 cast: the choice is visible (a single radio selection) then the Cast ballot button; S7 delete is a separate confirmation screen with "This cannot be undone" and the ballot protection statement; no reversal of a cast or delete exists by design`,
    'Review/confirmation steps exist (S7 is a confirmation screen; S2 shows the selection before the button); the permanence means no reversible-check exists, as the design records.',
  );
  record(
    'A14',
    'Text can be resized',
    '1.4.4, AA',
    raw.zoom?.report?.viewport?.horizontalScroll === true || (raw.zoom?.report?.overflows?.length ?? 0) > 0 || (raw.zoom?.report?.clipped?.length ?? 0) > 0 ? 'fail' : 'pass',
    `method: ${raw.zoom?.method}; viewport ${JSON.stringify(raw.zoom?.report?.viewport)}; elements beyond the viewport: ${(raw.zoom?.report?.overflows ?? []).length}; clipped scroll areas: ${(raw.zoom?.report?.clipped ?? []).length}`,
    JSON.stringify(raw.zoom?.report?.overflows ?? []),
    ['a11y-200-percent-text.png'],
  );
  record(
    'A15',
    'Text spacing',
    '1.4.12, AA',
    raw.textSpacing?.report?.viewport?.horizontalScroll === true || (raw.textSpacing?.report?.overflows?.length ?? 0) > 0 || (raw.textSpacing?.report?.clipped?.length ?? 0) > 0 ? 'fail' : 'pass',
    `WCAG text-spacing overrides applied (line-height 1.5, letter-spacing 0.12em, word-spacing 0.16em, paragraph margin 2em): viewport ${JSON.stringify(raw.textSpacing?.report?.viewport)}; elements beyond the viewport: ${(raw.textSpacing?.report?.overflows ?? []).length}; clipped: ${(raw.textSpacing?.report?.clipped ?? []).length}`,
    JSON.stringify(raw.textSpacing?.report?.overflows ?? []),
    ['a11y-text-spacing.png'],
  );
  record(
    'A16',
    'Reflow',
    '1.4.10, AA',
    raw.reflow?.report?.viewport?.horizontalScroll === true || (raw.reflow?.report?.overflows?.length ?? 0) > 0 ? 'fail' : 'pass',
    `320 CSS px viewport: ${JSON.stringify(raw.reflow?.report?.viewport)}; elements beyond the viewport: ${(raw.reflow?.report?.overflows ?? []).length}`,
    JSON.stringify((raw.reflow?.report?.overflows ?? []).slice(0, 5)),
    ['a11y-reflow-320.png'],
  );
  record(
    'A17',
    'Multiple ways to find the pages',
    '2.4.5, AA',
    'fail',
    `navigation mechanisms: form links on S1=${navWays?.formLinksFromHome ?? 0}, search inputs=${navWays?.searchInputs ?? 0}, sitemap links=${navWays?.sitemapLinks ?? 0}, nav elements=${navWays?.navElements ?? 0}; a form is reached only from the voting-forms list or by typing its URL`,
    'One way (the list); no search, sitemap, table of contents or second navigation path. The design recorded this failure; the delivered client does not add one.',
  );
  record(
    'A18',
    'Keyboard operability',
    '2.1.1, A',
    keyboardFailed.length === 0 ? 'pass' : 'fail',
    `${keyboardSteps.length} keyboard-only steps recorded; failed: ${keyboardFailed.length}`,
    keyboardFailed.map((step) => `${step.step}: ${step.detail}`).join(' | '),
  );
  record(
    'A19',
    'No keyboard trap',
    '2.1.2, A',
    repeatedAdjacent.length === 0 ? 'pass' : 'fail',
    `${trapDescriptors.length} keyboard stops walked across S2 and S3; adjacent repeated focus: ${repeatedAdjacent.length}; no modal dialog exists`,
    repeatedAdjacent.slice(0, 3).join('; '),
  );
  record(
    'A20',
    'Focus order',
    '2.4.3, A',
    focusOrderProblems.length === 0 ? 'pass' : 'partial',
    `S2 keyboard order compared with DOM order: ${focusOrderProblems.length} mismatches over ${Math.min(walkDescriptors.length, domOrder.length)} positions`,
    JSON.stringify(focusOrderProblems.slice(0, 5)),
  );
  record(
    'A21',
    'Focus visible',
    '2.4.7, AA',
    focusRingFails.length === 0 ? 'pass' : 'fail',
    `${focusSequence.length} focused stops measured: ${focusSequence.filter((step) => step.focusVisible).length} matched :focus-visible; visible ring width/style on all but ${focusRingFails.length}; ring contrast below 3:1 on ${focusRingFails.filter((step) => parseRgb(step.outline.color) !== null).length}`,
    JSON.stringify(focusRingFails.slice(0, 4).map((step) => ({ active: step.descriptor, outline: step.outline, background: step.background }))),
    raw.formFocusShot === undefined ? [] : [raw.formFocusShot, raw.signInFocusShot].filter(Boolean),
  );
  record(
    'A22',
    'Bypass blocks (skip link)',
    '2.4.1, A',
    (raw.skipLink ?? []).every((entry) => entry.ok) ? 'pass' : 'fail',
    `${(raw.skipLink ?? []).length} screens tested: first Tab reaches the skip link and Enter moves focus to #main; ${(raw.skipLink ?? []).filter((entry) => entry.ok).length} passed`,
    JSON.stringify(raw.skipLink ?? []),
  );
  record(
    'A23',
    'Page titles',
    '2.4.2, A',
    titleProblems.length === 0 ? 'pass' : 'partial',
    `${titleList.length} screens recorded, titles: ${JSON.stringify(titles)}`,
    titleProblems.join('; '),
  );
  record(
    'A24',
    'Headings and labels',
    '2.4.6, AA',
    headingProblems.length === 0 ? 'pass' : 'partial',
    `one h1 per screen and no skipped heading level across ${headingsScreens.length} screens; problems: ${headingProblems.length}`,
    headingProblems.join('; '),
  );
  const landmarkScreens = [
    ['home', raw.home],
    ['openForm', raw.openFormAdministrator ?? raw.openForm],
    ['voterSignIn', raw.voterSignIn],
    ['adminSignIn', raw.adminSignIn],
  ].filter(([, snapshot]) => snapshot !== undefined);
  const landmarkProblems = landmarkScreens.filter(([, snapshot]) => snapshot.landmarks.header !== 1 || snapshot.landmarks.main !== 1 || snapshot.landmarks.footer !== 1);
  const relationships = {
    fieldsetLegend: raw.openFormVoter?.fieldsetLegends ?? [],
    labelledFields: visibleFields.filter((field) => field.label !== null && field.label !== undefined).length,
    totalFields: visibleFields.length,
  };
  record(
    'A25',
    'Information and relationships',
    '1.3.1, A',
    landmarkProblems.length === 0 && relationships.labelledFields === relationships.totalFields && relationships.fieldsetLegend.every((legend) => legend !== null) ? 'pass' : 'partial',
    `landmarks header/main/footer on ${landmarkScreens.length} screens: ${landmarkProblems.length} problem screens; fields with an associated label: ${relationships.labelledFields}/${relationships.totalFields}; ballot options in a fieldset with legend: ${JSON.stringify(relationships.fieldsetLegend)}`,
    landmarkProblems.map(([name]) => name).join('; '),
  );
  record(
    'A26',
    'Meaningful sequence',
    '1.3.2, A',
    (raw.openFormSequence?.inversions ?? []).length === 0 ? 'pass' : 'fail',
    `S2 DOM order and visual top-to-bottom order agree: ${(raw.openFormSequence?.inversions ?? []).length} inversions over ${(raw.openFormSequence?.blocks ?? []).length} blocks`,
    JSON.stringify((raw.openFormSequence?.inversions ?? []).slice(0, 4)),
  );

  const errorEvidence = {
    wrongCredentials: raw.wrongCredentials?.messages ?? [],
    wrongCredentialsFocused: (raw.wrongCredentials?.messages ?? []).some((message) => message.focused)
      || raw.wrongCredentials?.active?.id === 'administrator-secret',
    wrongCredentialsSecretValue: raw.wrongCredentialsSecretValue,
    accountNotFound: raw.accountNotFound?.messages ?? [],
    wrongSignInCode: raw.wrongSignInCode?.messages ?? [],
    alreadyVoted: raw.alreadyVoted?.messages ?? [],
  };
  const focusedRefusals = [
    errorEvidence.wrongCredentials,
    errorEvidence.accountNotFound,
    errorEvidence.wrongSignInCode,
    errorEvidence.alreadyVoted,
  ].filter((messages) => messages.some((message) => message.focused));
  record(
    'A27',
    'Error identification',
    '3.3.1, A',
    focusedRefusals.length >= 3 ? 'pass' : 'partial',
    `refusals measured: wrong_credentials, account_not_found, wrong_sign_in_code, already_voted; messages carry role=alert and text in the design's words; focused on the message in ${focusedRefusals.length}/4 cases; the administrator secret is cleared after wrong_credentials (value now "${errorEvidence.wrongCredentialsSecretValue ?? ''}")`,
    JSON.stringify(errorEvidence),
  );

  const nameMissing = [];
  for (const snapshot of landmarkScreens.map(([, snapshot]) => snapshot)) {
    for (const button of snapshot.buttons ?? []) {
      if (button.visible && (button.text ?? '').trim() === '' && (button.aria ?? '') === '') nameMissing.push(`button with no name on ${snapshot.hash}`);
    }
    for (const link of snapshot.links ?? []) {
      if (link.visible && link.text === '' && (link.aria ?? null) === null) nameMissing.push(`link with no name on ${snapshot.hash}`);
    }
  }
  record(
    'A28',
    'Labels or instructions',
    '3.3.2, A',
    unlabelledFields.length === 0 && nameMissing.length === 0 ? 'pass' : 'partial',
    `${visibleFields.length} visible fields across the screens; fields without a visible label/accessible name: ${unlabelledFields.length}; unnamed controls: ${nameMissing.length}; every form field is labelled by a visible label (e.g. "${visibleFields[0]?.label ?? ''}")`,
    JSON.stringify(unlabelledFields.concat(nameMissing).slice(0, 5)),
  );
  record(
    'A29',
    'Error suggestion',
    '3.3.3, AA',
    missingSuggestions.length === 0 ? 'pass' : 'partial',
    `${messageAudit.length} refusal/transport messages audited for a next step; messages with no suggestion: ${missingSuggestions.length}`,
    missingSuggestions.map((entry) => `${entry.code}: "${entry.text}"`).join(' | '),
  );
  const axNodes = [...(raw.openFormAx ?? []), ...(raw.openFormAdministratorAx ?? []), ...(raw.castFormAx ?? [])];
  const axControls = axNodes.filter((node) => ['button', 'link', 'textbox', 'radio'].includes(node.role));
  const axWithoutName = axControls.filter((node) => (node.name ?? '').trim() === '');
  const radioValues = axNodes.filter((node) => node.role === 'radio').map((node) => ({ name: node.name, checked: node.properties.checked }));
  record(
    'A30',
    'Name, role, value',
    '4.1.2, A',
    axControls.length > 0 && axWithoutName.length === 0 && radioValues.every((radio) => radio.checked !== undefined) ? 'pass' : 'partial',
    `accessibility tree controls: buttons/links/textboxes/radios=${axControls.length}, controls without an accessible name=${axWithoutName.length}; radio checked values exposed: ${JSON.stringify(radioValues)}`,
    JSON.stringify(axWithoutName.slice(0, 5)),
  );
  const announcer = raw.announcement?.announcer ?? null;
  record(
    'A31',
    'Status messages',
    '4.1.3, AA',
    announcer !== null && announcer.role === 'status' && announcer.live === 'polite' ? 'pass' : 'partial',
    `polite announcement region: ${JSON.stringify(announcer)}; refusal alerts measured: ${JSON.stringify((raw.wrongCredentials?.liveRegions ?? []).filter((region) => region.role === 'alert').map((region) => region.text.slice(0, 80)))}; success confirmations use role=status panels (announcement after cast: "${raw.castConfirmation?.announcement ?? ''}")`,
  );
  record('A32', 'Language of the page', '3.1.1, A', raw.home?.lang === 'en' ? 'pass' : 'fail', `document.documentElement.lang="${raw.home?.lang}"; the interface is English only`);
  const autocompleteFields = visibleFields.filter((field) => field.tag === 'input').map((field) => ({ id: field.id, type: field.type, autocomplete: field.autocomplete }));
  const identityFields = autocompleteFields.filter((field) => ['voter-phone', 'account-name', 'account-phone', 'sign-in-code', 'administrator-secret', 'reissue-phone'].includes(field.id));
  const missingPurpose = identityFields.filter((field) => field.autocomplete === null || field.autocomplete === undefined || field.autocomplete === '');
  record(
    'A33',
    'Identify input purpose',
    '1.3.5, AA',
    identityFields.length >= 5 && missingPurpose.length === 0 ? 'pass' : 'partial',
    `identity fields and their delivered autocomplete tokens: ${JSON.stringify(identityFields)}`,
    missingPurpose.length > 0 ? JSON.stringify(missingPurpose) : '',
  );

  const counts = { pass: 0, partial: 0, fail: 0 };
  for (const check of checks) counts[check.status] += 1;

  const interfaceFindings = [];
  if ((raw.notOpenForm?.phase ?? '').includes('not_open')) {
    interfaceFindings.push({
      id: 'IF-1',
      where: 'S2 voting form, not-yet-open phase',
      observed: `the phase paragraph renders the raw phase token: "${raw.notOpenForm.phase}"`,
      expected: 'the phase words of docs/10 §4.2 and §7.3 ("not yet open")',
      why: 'a person reads the machine token not_open; the M.PHASE table keys are NOT_OPEN/OPEN/CLOSED, so phaseWord falls back to the raw value',
    });
  }
  if (raw.s3FormAssociation !== undefined) {
    interfaceFindings.push({
      id: 'IF-2',
      where: 'S3 voter sign-in, both steps',
      observed: `the phone and code inputs are outside their form element: ${JSON.stringify(raw.s3FormAssociation)}`,
      expected: 'form fields inside the form they submit, so Enter in the field submits and the fields participate in the form',
      why: `the form element contains only the action buttons; measured by pressing Enter in the phone field: ${raw.enterInSignInFieldSubmits === true ? 'it submitted' : 'it did not submit'}`,
    });
  }
  const report = {
    generatedAt: new Date().toISOString(),
    interfaceFindings,
    browser: raw.browser,
    baseUrl: raw.setup?.baseUrl,
    screenCount: Object.keys(raw.titleScreens ?? {}).length,
    counts,
    checks,
    keyboardFlow: raw.keyboardFlow,
    castConfirmation: raw.castConfirmation,
    messageAudit,
    measuredEvidence: {
      textContrastCount: textContrast.count,
      lowestContrast: textContrast.lowest,
      countdown: raw.openForm?.countdownStyle,
      countdownTick: raw.countdownTick,
      borders: controlReports.map((control) => ({ tag: control.tag, text: control.text, border: control.borderContrast, height: control.height })),
      focusStopCount: focusSequence.length,
      titles,
      screenTitles: raw.titleScreens,
      fieldsWithoutLabel: unlabelledFields,
      navigationWays: navWays,
      skipLink: raw.skipLink,
      zoom: raw.zoom,
      textSpacing: raw.textSpacing,
      reflow: raw.reflow,
      announcements: raw.announcement,
      axRadioValues: radioValues,
      simulationCodeShown: raw.simulatedCodeBox,
      announcementAfterCast: raw.castConfirmation?.announcement,
      pageScreenshots: Object.entries(raw).filter(([key]) => key.endsWith('Shot')).map(([, value]) => value),
    },
  };
  try {
    rmSync(join(EVIDENCE, 'a11y-failure.json'), { force: true });
  } catch {
    /* no stale file */
  }
  writeFileSync(join(EVIDENCE, 'a11y-report.json'), JSON.stringify(report, null, 2), 'utf8');
  writeFileSync(join(EVIDENCE, 'a11y-raw.json'), JSON.stringify(raw, null, 2), 'utf8');
  console.log(JSON.stringify({ counts, checks: checks.map((check) => ({ id: check.id, status: check.status, evidence: check.evidence.slice(0, 160) })) }, null, 2));
  console.log(`report: ${join(EVIDENCE, 'a11y-report.json')}`);
}

main().catch((error) => {
  console.error(error);
  writeFileSync(join(EVIDENCE, 'a11y-failure.json'), JSON.stringify({ error: error.message, stack: error.stack, checks }, null, 2), 'utf8');
  process.exitCode = 1;
});
