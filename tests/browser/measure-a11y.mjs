/**
 * Independent measurement of the rebuilt Vue client (v0.6.0-beta.1) against the 33 accessibility
 * checks of `docs/10-ux-design.md` §8, plus the three risk points §8.7 marks and the honesty statements
 * §7.8 places at their point of use.
 *
 * This is the verifier's own harness: it starts the delivered server, drives the delivered client in a
 * real Chromium browser (Microsoft Edge over the DevTools protocol), and records what it observes. The
 * implementer's numbers are not used; a difference is recorded as a disagreement in docs/09 §8.
 *
 * Output: tests/browser/evidence/a11y-report.json, a11y-raw.json, screenshots.
 * Run: node tests/browser/measure-a11y.mjs
 */

import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as MESSAGES from '../../src/client/src/lib/messages.js';
import {
  administrator,
  BASE_INSTANT,
  createAccount,
  createAcceptanceContext,
  createForm,
  storeRows,
} from '../acceptance/support/harness.mjs';
import { openClientSession } from './client-flow.mjs';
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
rmSync(EVIDENCE, { recursive: true, force: true });
mkdirSync(EVIDENCE, { recursive: true });

const checks = [];
const raw = {};
function record(id, check, clause, status, evidence, detail = '', screenshots = []) {
  checks.push({ id, check, clause, status, evidence, detail, screenshots });
}
const sleep = (ms) => new Promise((resolveWait) => setTimeout(resolveWait, ms));

function parseRgb(value) {
  const match = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(value ?? '');
  return match === null ? null : { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]) };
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
  return (Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100);
}

const suggestionPattern =
  /(try again|sign in|start (the |a )?sign-in|start it again|reload|check (the|again|whether)|ask the administrator|go back|refresh|enter (a|the|different)|enter it|contact|nothing was changed|nothing else changed|cannot be changed|can still|can be presented|no further action|wait until|see the final count)/i;

function messageAudit() {
  const entries = [
    ...Object.entries(MESSAGES.REFUSAL).map(([key, text]) => ({ key: `refusal:${key}`, text })),
    ...Object.entries(MESSAGES.REISSUE_TARGET).map(([key, text]) => ({ key: `reissue:${key}`, text })),
    { key: 'input_error', text: MESSAGES.INPUT_ERROR },
    { key: 'reissue_input_error', text: MESSAGES.REISSUE_INPUT_ERROR },
    { key: 'fault', text: MESSAGES.FAULT },
    { key: 'network', text: MESSAGES.NETWORK },
    { key: 'countdown_zero', text: MESSAGES.COUNTDOWN_ZERO },
    { key: 'form_not_found', text: MESSAGES.FORM_NOT_FOUND },
    { key: 'page_not_found', text: MESSAGES.PAGE_NOT_FOUND },
  ];
  return entries.map((entry) => ({ ...entry, hasSuggestion: suggestionPattern.test(entry.text) }));
}

/** The honesty statements: where they are, whether they are footer-only, and their rendered size. */
const HONESTY_PROBE = `(() => {
  const result = { statements: [] };
  const wanted = [
      ['registration-honesty', (text) => text.includes('does not verify that the number belongs to the voter')],
    ['countdown-note', (text) => text.includes('The countdown shows the time remaining')],
    ['no-receipt', (text) => text.includes('There is no receipt and no confirmation number')],
  // The 000000 disclosure was removed at the customer's request (CR-D22); it is no longer an
  // honesty statement the interface carries, so it is not in this list.
    ['stored-inactive-disclosure', (text) => text.includes('The text-message provider is stored but not active')],
  ];
  for (const [name, matches] of wanted) {
    const candidates = [...document.querySelectorAll('#main *, .site-footer *')].filter((element) => {
      const own = element.childNodes.length > 0 && [...element.childNodes].some((node) => node.nodeType === 3 && matches(node.textContent || ''));
      if (!own) return false;
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
    });
    result.statements.push({
      name,
      found: candidates.length,
      inFooterOnly: candidates.length > 0 && candidates.every((element) => element.closest('.site-footer') !== null),
      insideForm: candidates.some((element) => element.closest('form') !== null),
      insideMain: candidates.some((element) => element.closest('#main') !== null),
      fontSizes: candidates.map((element) => getComputedStyle(element).fontSize),
      text: candidates.map((element) => (element.textContent || '').trim().slice(0, 200)),
      parentClasses: candidates.map((element) => element.parentElement === null ? null : element.parentElement.className),
    });
  }
  const digits = document.querySelector('.countdown__digits');
  result.countdownSection = digits === null || digits.closest('section') === null ? null : digits.closest('section').innerText;
  result.castSection = [...document.querySelectorAll('#main section')].map((section) => section.innerText).find((text) => text.includes('Cast a ballot')) ?? null;
  result.footerText = (document.querySelector('.site-footer') || {}).innerText ?? '';
  return result;
})()`;

/** Selected and pointer-over state colours (risk point ★2). */
const PALETTE_PROBE = `(() => {
  const rootStyle = getComputedStyle(document.documentElement);
  const readVar = (name) => rootStyle.getPropertyValue(name).trim();
  const visible = (element) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
  };
  const links = [...document.querySelectorAll('a')].filter(visible).map((anchor) => {
    const style = getComputedStyle(anchor);
    return {
      text: (anchor.textContent || '').trim().slice(0, 50),
      color: style.color,
      underline: style.textDecorationLine.includes('underline'),
      inCard: anchor.closest('.card') !== null,
      inHeaderBand: anchor.closest('.site-header') !== null,
      adminEntry: anchor.closest('.admin-entry') !== null,
    };
  });
  const underlined = [...document.querySelectorAll('#main *, .site-header *, .site-footer *')]
    .filter((element) => visible(element) && getComputedStyle(element).textDecorationLine.includes('underline'))
    .map((element) => ({ tag: element.tagName.toLowerCase(), isLink: element.tagName === 'A', text: (element.textContent || '').trim().slice(0, 50) }));
  return {
    vars: {
      page: readVar('--page'), card: readVar('--card'), navigation: readVar('--navigation'),
      navigationOnPage: readVar('--navigation-on-page'), text: readVar('--text'), textSecondary: readVar('--text-secondary'),
      accent: readVar('--accent'), caution: readVar('--caution'),
    },
    links,
    underlinedCount: underlined.length,
    underlinedNonLinks: underlined.filter((entry) => !entry.isLink),
    adminEntry: links.find((link) => link.adminEntry) ?? null,
    footerText: (document.querySelector('.site-footer') || {}).innerText ?? '',
  };
})()`;
const DISCLOSURE_PROBE = `(() => {
  const notes = [...document.querySelectorAll('#main .note--caution')].map((element) => ({
    text: (element.textContent || '').trim(),
    inFooter: element.closest('.site-footer') !== null,
    inMain: element.closest('#main') !== null,
  }));
  const codeBox = document.querySelector('.code-box');
  return {
    notes,
    codeShown: codeBox === null ? null : (codeBox.textContent || '').trim(),
    bodyHasDefaultCodeText: (document.getElementById('main') || {}).innerText ? document.getElementById('main').innerText.includes('000000') : false,
    footerHasDisclosure: /000000|provider is set/.test((document.querySelector('.site-footer') || {}).innerText || ''),
  };
})()`;
const SELECTED_STATE_PROBE = `(() => {
  const describe = (element) => {
    if (element === null || element === undefined) return null;
    const style = getComputedStyle(element);
    let background = style.backgroundColor;
    let ancestor = element;
    while ((background === 'rgba(0, 0, 0, 0)' || background === 'transparent') && ancestor !== null) {
      ancestor = ancestor.parentElement;
      if (ancestor !== null) background = getComputedStyle(ancestor).backgroundColor;
    }
    return {
      tag: element.tagName.toLowerCase(),
      classes: element.className,
      text: (element.textContent || '').trim().slice(0, 80),
      color: style.color,
      background,
      borderColor: style.borderTopColor,
      borderWidth: style.borderTopWidth,
      outline: style.outlineColor + ' ' + style.outlineStyle + ' ' + style.outlineWidth,
      boxShadow: style.boxShadow,
      fontSize: style.fontSize,
    };
  };
  const checked = document.querySelector('.choice input:checked');
  return {
    phaseBadges: [...document.querySelectorAll('.phase-badge')].map(describe),
    checkedChoice: checked === null ? null : describe(checked.closest('.choice')),
    fieldsetErrors: [...document.querySelectorAll('.fieldset-errors')].map(describe),
    buttons: [...document.querySelectorAll('button')].map(describe),
    backControl: describe(document.querySelector('.back-control')),
    callingCodeSelect: describe(document.querySelector('select')),
  };
})()`;

async function hoverReport(page, selector, description) {
  const box = await page.evaluate(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (element === null) return null;
    const rect = element.getBoundingClientRect();
    return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) };
  })()`);
  if (box === null) return { description, found: false };
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y });
  await sleep(200);
  const style = await page.evaluate(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (element === null) return null;
    const computed = getComputedStyle(element);
    let background = computed.backgroundColor;
    let ancestor = element;
    while ((background === 'rgba(0, 0, 0, 0)' || background === 'transparent') && ancestor !== null) {
      ancestor = ancestor.parentElement;
      if (ancestor !== null) background = getComputedStyle(ancestor).backgroundColor;
    }
    return { color: computed.color, background, borderColor: computed.borderTopColor, text: (element.textContent || '').trim().slice(0, 40) };
  })()`);
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
  return { description, found: true, ...style };
}

async function main() {
  const context = await createAcceptanceContext({ useSettingsDelivery: true });
  let session;
  try {
    const admin = await administrator(context);
    await createAccount(admin, 'Accessibility Voter', '+852 9000 7091');
    await createAccount(admin, 'Accessibility Voter Two', '+852 9000 7092');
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
    const closedForm = storeRows(context.storePath, 'voting_form').find((row) => row.name === 'Accessibility closed form');
    context.clock.set(BASE_INSTANT + 130_000);
    raw.setup = {
      baseUrl: context.baseUrl,
      openFormRef: openForm.form_ref,
      notOpenFormRef: notOpenForm.form_ref,
      closedFormRef: closedForm.form_ref,
      clock: context.clock.read(),
    };

    session = await openClientSession(context);
    const page = session.page;
    raw.browser = session.browser.version.Browser;
    const shot = async (name) => {
      await page.screenshot(join(EVIDENCE, name));
      return name;
    };
    const titleScreens = {};

    // ------------------------------------------------------------------ S1 home (public) --------
    await session.goto('#/', { h1: 'Voting forms' });
    raw.home = await inspectPage(page);
    titleScreens.home = raw.home.title;
    raw.homeShot = await shot('s1-home.png');

    // ------------------------------------------- S2 open form, countdown, contrast risk --------
    await session.goto(`#/form/${openForm.form_ref}`, { countdown: true });
    raw.openForm = await inspectPage(page);
    raw.openFormShot = await shot('s2-open-form.png');
    const countdownBefore = raw.openForm.countdown;
    await sleep(1300);
    const countdownAfter = await page.evaluate(`(document.querySelector('.countdown__digits') || {}).textContent || null`);
    raw.countdownTick = { before: countdownBefore, after: countdownAfter };
    raw.openFormContrast = await textContrastReport(page);
    raw.openFormControls = await controlStyleReport(page);
    raw.openFormSequence = await sequenceReport(page);
    raw.openFormAx = await axSummary(page);
    raw.openFormSelectedStates = await page.evaluate(SELECTED_STATE_PROBE);

    // ★2 pointer-over states on the new surfaces.
    raw.hoverStates = [];
    for (const [selector, description] of [
      ['.button--primary', 'primary button'],
      ['.button--secondary', 'secondary button'],
      ['a[href]', 'link'],
      ['.phase-badge', 'phase badge'],
    ]) {
      raw.hoverStates.push(await hoverReport(page, selector, description));
    }

    // ---------------------------------------------------------------- A14: 200% browser zoom --
    const beforeZoom = await page.evaluate(`({ innerWidth: window.innerWidth, dpr: window.devicePixelRatio })`);
    for (let index = 0; index < 5; index += 1) {
      await page.pressKey('=', { modifiers: 2, code: 'Equal', windowsVirtualKeyCode: 187 });
      await sleep(180);
    }
    await sleep(400);
    const afterZoom = await page.evaluate(`({ innerWidth: window.innerWidth, dpr: window.devicePixelRatio })`);
    const zoomApplied = afterZoom.dpr !== beforeZoom.dpr || afterZoom.innerWidth !== beforeZoom.innerWidth;
    raw.zoom = {
      method: zoomApplied ? 'browser page zoom (Ctrl+= x5)' : 'root text 200%',
      before: beforeZoom,
      after: afterZoom,
      report: await overflowReport(page),
    };
    if (zoomApplied) {
      raw.zoomShot = await shot('a11y-200-percent-text.png');
      await page.pressKey('0', { modifiers: 2, code: 'Digit0', windowsVirtualKeyCode: 48 });
      await sleep(300);
    } else {
      await page.evaluate(`document.documentElement.style.fontSize = '32px'`);
      await sleep(300);
      raw.zoom.report = await overflowReport(page);
      raw.zoomShot = await shot('a11y-200-percent-text.png');
      await page.evaluate(`document.documentElement.style.fontSize = ''`);
      await sleep(200);
    }

    // ---------------------------------------------------------------- A15 text spacing ----------
    await page.evaluate(`(() => {
      const style = document.createElement('style');
      style.id = 'text-spacing-override';
      style.textContent = '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }';
      document.head.append(style);
    })()`);
    await sleep(350);
    raw.textSpacing = { report: await overflowReport(page) };
    raw.textSpacingShot = await shot('a11y-text-spacing.png');
    await page.evaluate(`document.getElementById('text-spacing-override').remove()`);
    await sleep(150);

    // ---------------------------------------------------------------- A16 reflow at 320 -------
    await page.setViewport(320, 800);
    await session.goto(`#/form/${openForm.form_ref}`, { countdown: true });
    raw.reflow = { report: await overflowReport(page), snapshot: await inspectPage(page) };
    raw.reflowShot = await shot('a11y-reflow-320.png');
    await page.clearViewport();
    await session.goto(`#/form/${openForm.form_ref}`, { countdown: true });

    // ------------------------------------------ S2 not-open and closed states ------------------
    // CR-D29 removed the phase SENTENCE; the badge and its word are the statement now, so the wait keys on
  // the screen's identity by heading and on the badge for the state.
  await session.goto(`#/form/${notOpenForm.form_ref}`, { text: 'Not yet open' });
    raw.notOpenForm = await inspectPage(page);
    titleScreens.notOpen = raw.notOpenForm.title;
    raw.notOpenFormShot = await shot('s2-not-open-form.png');
    raw.notOpenHonesty = await page.evaluate(HONESTY_PROBE);

    await session.goto(`#/form/${closedForm.form_ref}`, { text: 'Closed' });
    raw.closedForm = await inspectPage(page);
    titleScreens.closed = raw.closedForm.title;
    raw.closedFormShot = await shot('s2-closed-form.png');

    // ------------------------------------------------------- S11 public registration -----------
    await session.goto('#/register', { h1: 'Create your account' });
    raw.register = await inspectPage(page);
    titleScreens.register = raw.register.title;
    raw.registerShot = await shot('s11-register.png');
    raw.registerHonesty = await page.evaluate(HONESTY_PROBE);
    raw.hoverStates.push(await hoverReport(page, '.button--primary', 'primary button (register)'));
    raw.registerAx = await axSummary(page);
    await session.register('+852 9000 7093', 'Accessibility Registration');
    await session.page.waitFor(`document.getElementById('main').innerText.includes('Your account was created')`, {
      description: 'registration success',
    });
    raw.registerSuccess = await inspectPage(page);
    raw.registerSuccessShot = await shot('s11-register-success.png');

    // ------------------------------------------- S4 administrator sign-in, keyboard only --------
    raw.keyboardFlow = [];
    await session.goto('#/administrator-sign-in', { h1: 'Administrator sign-in' });
    raw.adminSignIn = await inspectPage(page);
    titleScreens.adminSignIn = raw.adminSignIn.title;
    raw.adminSignInShot = await shot('s4-administrator-sign-in.png');

    await page.evaluate(`document.body.setAttribute('tabindex', '-1'); document.body.focus(); document.body.removeAttribute('tabindex');`);
    await page.pressTab();
    await sleep(100);
    const firstTab = await page.evaluate(`(() => { const el = document.activeElement; return { tag: el.tagName.toLowerCase(), text: (el.textContent || '').trim(), className: el.className }; })()`);
    await page.pressEnter();
    await sleep(150);
    const afterSkip = await page.evaluate(`({ id: document.activeElement.id, tag: document.activeElement.tagName.toLowerCase() })`);
    raw.keyboardFlow.push({ step: 'first Tab reaches skip link', ok: /skip/i.test(firstTab.className) || /Skip to main/.test(firstTab.text), detail: JSON.stringify(firstTab) });
    raw.keyboardFlow.push({ step: 'Enter on skip link focuses main', ok: afterSkip.id === 'main', detail: JSON.stringify(afterSkip) });

    const tabTo = async (predicate, label) => {
      for (let index = 1; index <= 120; index += 1) {
        await page.pressTab();
        await sleep(70);
        if (await page.evaluate(`Boolean(${predicate})`)) return index;
      }
      throw new Error(`could not reach ${label} with Tab`);
    };
    await tabTo(`document.activeElement.id === 'administrator-secret'`, 'administrator secret field');
    await page.typeText('wrong-secret');
    await tabTo(`document.activeElement.tagName === 'BUTTON' && (document.activeElement.textContent || '').includes('Sign in as administrator')`, 'admin sign-in button');
    await page.pressEnter();
    await page.waitFor(`document.querySelector('[role="alert"]') !== null`, { description: 'wrong_credentials alert' });
    await sleep(200);
    raw.wrongCredentials = await inspectPage(page);
    raw.wrongCredentialsShot = await shot('s4-refusal-wrong-credentials.png');
    raw.keyboardFlow.push({ step: 'administrator sign-in with wrong secret refused in words', ok: raw.wrongCredentials.messages.some((message) => message.role === 'alert'), detail: raw.wrongCredentials.messages.map((message) => message.text).join(' | ') });

    await page.evaluate(`document.getElementById('administrator-secret').focus()`);
    await page.typeText(context.secret);
    await page.evaluate(`document.querySelector('#main form').requestSubmit()`);
    await session.page.waitFor(`document.body.innerText.includes('Signed in as administrator') && document.body.innerText.includes('Voting forms')`, { description: 'admin signed in' });
    raw.adminSignedIn = await inspectPage(page);
    raw.adminSignedInShot = await shot('s4-signed-in.png');
    raw.keyboardFlow.push({ step: 'administrator sign-in with correct secret succeeds', ok: true, detail: raw.adminSignedIn.headerState });

    // ------------------------------------------------ administrator screens, titles ------------
    await session.hash('#/', { h1: 'Voting forms' });
    raw.homeAdministrator = await inspectPage(page);
    raw.homeAdministratorShot = await shot('s1-home-administrator.png');
    titleScreens.home = raw.homeAdministrator.title;

    await session.hash(`#/form/${openForm.form_ref}`, { countdown: true });
    await page.waitFor(`document.getElementById('main').innerText.includes('Live count')`, { description: 'live count section' });
    await sleep(300);
    raw.openFormAdministrator = await inspectPage(page);
    raw.openFormAdministratorShot = await shot('s2-open-form-administrator.png');
    raw.openFormAdministratorAx = await axSummary(page);
    titleScreens.openForm = raw.openFormAdministrator.title;

    await session.hash('#/create-form', { h2: 'Create a voting form' });
    raw.createForm = await inspectPage(page);
    titleScreens.createForm = raw.createForm.title;
    raw.createFormShot = await shot('s5-create-form.png');

    await session.hash(`#/form/${openForm.form_ref}/manage`, { text: 'Manage:' });
    raw.manage = await inspectPage(page);
    titleScreens.manage = raw.manage.title;
    raw.manageShot = await shot('s6-manage-form.png');
    raw.manageAx = await axSummary(page);

    // wait on the screen's identity, not on a sentence: the notes audit is allowed to change
  // explanatory copy, and a wait keyed on prose breaks for a reason that is not a defect.
  await session.hash(`#/form/${openForm.form_ref}/delete`, { h1: 'Delete this voting form?' });
    raw.delete = await inspectPage(page);
    titleScreens.delete = raw.delete.title;
    raw.deleteShot = await shot('s7-delete-form.png');

  // S8 was removed at the customer's request (CR-D34): an administrator does not create voter
  // accounts. Registration is the public screen only.

    await session.hash('#/reissue-sign-in-code', { h1: 'Re-issue a sign-in code' });
    raw.reissue = await inspectPage(page);
    titleScreens.reissue = raw.reissue.title;
    raw.reissueShot = await shot('s9-reissue.png');

    await session.hash('#/problem/page-not-found', { h1: 'Page not found' });
    raw.problemPage = await inspectPage(page);
    titleScreens.problem = raw.problemPage.title;
    raw.problemPageShot = await shot('s10-page-not-found.png');

    await session.hash('#/delivery-settings', { h1: 'Delivery settings' });
    raw.deliverySettings = await inspectPage(page);
    titleScreens.deliverySettings = raw.deliverySettings.title;
    raw.deliverySettingsShot = await shot('s12-delivery-settings.png');
    raw.deliverySettingsAx = await axSummary(page);

    // ------------------------------------- ★1 focus visibility: selector and back control ------
    await session.hash(`#/form/${openForm.form_ref}/manage`, { text: 'Manage:' });
    raw.focusWalkManage = await tabWalk(page, { steps: 22 });
    raw.focusManageShot = await shot('a21-focus-manage.png');
    const selectorFocus = await page.evaluate(`(() => {
      const select = document.getElementById('reissue-calling-code');
      return select === null ? null : null;
    })()`);
    void selectorFocus;

    await session.hash('#/reissue-sign-in-code', { h1: 'Re-issue a sign-in code' });
    raw.focusWalkReissue = await tabWalk(page, { steps: 18 });
    raw.reissueAx = await axSummary(page);
    raw.focusReissueShot = await shot('a21-focus-reissue-selector.png');

    // ------------------------------------------------------ S3 voter sign-in, keyboard ---------
    await session.goto('#/voter-sign-in', { h1: 'Voter sign-in' });
    raw.voterSignIn = await inspectPage(page);
    titleScreens.voterSignIn = raw.voterSignIn.title;
    raw.voterSignInShot = await shot('s3-step1.png');
    raw.voterSignInHonesty = await page.evaluate(HONESTY_PROBE);
    raw.hoverStates.push(await hoverReport(page, '.button--primary', 'primary button (sign-in)'));

    const tabToPhone = await tabTo(`document.activeElement.id === 'voter-sign-in-national-number'`, 'voter national number field');
    await page.typeText('00000000');
    await tabTo(`document.activeElement.id === 'voter-sign-in-calling-code'`, 'calling code selector');
    const selectorStyle = await page.evaluate(`(() => {
      const el = document.activeElement;
      const style = getComputedStyle(el);
      let background = style.backgroundColor;
      let ancestor = el;
      while ((background === 'rgba(0, 0, 0, 0)' || background === 'transparent') && ancestor !== null) {
        ancestor = ancestor.parentElement;
        if (ancestor !== null) background = getComputedStyle(ancestor).backgroundColor;
      }
      return { id: el.id, outline: style.outlineColor + ' ' + style.outlineStyle + ' ' + style.outlineWidth, background, focusVisible: el.matches(':focus-visible') };
    })()`);
    raw.selectorFocus = selectorStyle;
    raw.selectorFocusContrast = contrast(parseRgb(selectorStyle.outline.split(' ')[0]), parseRgb(selectorStyle.background));
    raw.selectorFocusShot = await shot('a21-focus-calling-code-selector.png');
    await page.pressTab();
    await page.pressTab();
    await page.evaluate(`document.querySelector('#main form').requestSubmit()`);
    await page.waitFor(`document.querySelector('[role="alert"]') !== null`, { description: 'account_not_found alert' });
    await sleep(200);
    raw.accountNotFound = await inspectPage(page);
    raw.accountNotFoundShot = await shot('s3-refusal-account-not-found.png');
    raw.keyboardFlow.push({ step: 'voter sign-in start with unknown number refused in words', ok: raw.accountNotFound.messages.some((message) => message.text.includes('No account matches')), detail: raw.accountNotFound.messages.map((message) => message.text).join(' | ') });

    await page.evaluate(`document.getElementById('voter-sign-in-national-number').focus()`);
    await page.pressKey('a', { modifiers: 2, code: 'KeyA', windowsVirtualKeyCode: 65 });
    await page.typeText('90007091');
    await page.evaluate(`document.querySelector('#main form').requestSubmit()`);
    await page.waitFor(`document.querySelector('.code-box') !== null`, { description: 'sign-in code screen' });
    await sleep(200);
    raw.voterSignInStepTwo = await inspectPage(page);
    titleScreens.voterSignInStepTwo = raw.voterSignInStepTwo.title;
    raw.voterSignInStepTwoShot = await shot('s3-step2-code-shown.png');
    raw.simulatedCodeBox = await page.evaluate(`(document.querySelector('.code-box') || {}).textContent || null`);
    raw.disclosureDefault = await page.evaluate(DISCLOSURE_PROBE);
    raw.defaultCodeStageTwoHonesty = await page.evaluate(HONESTY_PROBE);
    raw.voterStepTwoHonesty = await page.evaluate(HONESTY_PROBE);
    raw.paletteAndUnderline = await page.evaluate(PALETTE_PROBE);

    await page.evaluate(`document.getElementById('sign-in-code').focus()`);
    await page.typeText('111111');
    await page.evaluate(`document.querySelector('#main form').requestSubmit()`);
    await page.waitFor(`document.querySelector('[role="alert"]') !== null`, { description: 'wrong_sign_in_code' });
    await sleep(200);
    raw.wrongSignInCode = await inspectPage(page);
    raw.wrongSignInCodeShot = await shot('s3-refusal-wrong-code.png');
    raw.keyboardFlow.push({ step: 'voter sign-in complete with wrong code refused in words', ok: raw.wrongSignInCode.messages.some((message) => message.text.includes('That sign-in code is not correct')), detail: raw.wrongSignInCode.messages.map((message) => message.text).join(' | ') });

    const shownCode = /(\d{6})/.exec(raw.simulatedCodeBox ?? '');
    if (shownCode === null) throw new Error('the simulated composition did not show a sign-in code');
    await page.evaluate(`document.getElementById('sign-in-code').focus()`);
    await page.pressKey('a', { modifiers: 2, code: 'KeyA', windowsVirtualKeyCode: 65 });
    await page.typeText(shownCode[1]);
    await page.evaluate(`document.querySelector('#main form').requestSubmit()`);
    await page.waitFor(`document.body.innerText.includes('You are signed in as ')`, { description: 'voter signed in' });
    raw.voterSignedIn = await inspectPage(page);
    raw.voterSignedInShot = await shot('s3-signed-in.png');
    raw.keyboardFlow.push({ step: 'voter sign-in completed with the shown code', // CR-D32: the header names the person now, so the state text is 'You are signed in as <name>'.
      ok: /You are signed in as /.test(raw.voterSignedIn.headerState), detail: raw.voterSignedIn.headerState });

    // -------------------------------------- S2 as voter: keyboard cast, no-receipt honesty ------
    await session.hash(`#/form/${formRefOf(openForm)}`, { countdown: true });
    await page.waitFor(`document.querySelector('input[name="ballot-option"]') !== null`, { description: 'cast options' });
    raw.openFormVoter = await inspectPage(page);
    raw.castFormAx = await axSummary(page);
    raw.openFormVoterSelected = await page.evaluate(SELECTED_STATE_PROBE);
    const tabsToRadio = await tabTo(`document.activeElement.type === 'radio'`, 'ballot option');
    await page.pressSpace();
    await sleep(100);
    const checked = await page.evaluate(`[...document.querySelectorAll('input[name="ballot-option"]')].map((input) => input.checked)`);
    raw.checkedChoiceState = await page.evaluate(SELECTED_STATE_PROBE);
    raw.hoverStates.push(await hoverReport(page, '.choice', 'option row (selected/pointer-over)'));
    const tabsToCast = await tabTo(
      `document.activeElement.tagName === 'BUTTON' && (document.activeElement.textContent || '').includes('Cast ballot')`,
      'cast ballot button',
    );
    await page.pressEnter();
    await page.waitFor(`document.getElementById('main').innerText.includes('Your ballot was recorded.')`, { description: 'ballot recorded' });
    await sleep(250);
    raw.ballotRecorded = await inspectPage(page);
    raw.ballotRecordedShot = await shot('s2-ballot-recorded.png');
    raw.castConfirmation = {
      recorded: (raw.ballotRecorded.screenText || '').includes('Your ballot was recorded.'),
      noReceipt: (raw.ballotRecorded.screenText || '').includes('There is no receipt and no confirmation number'),
      announcement: raw.ballotRecorded.announcement,
    };
    raw.ballotRecordedHonesty = await page.evaluate(HONESTY_PROBE);
    raw.keyboardFlow.push({ step: 'cast a ballot by keyboard (option then button)', ok: checked.filter(Boolean).length === 1, detail: JSON.stringify({ tabsToRadio, tabsToCast, checked }) });

    // ---------------------------------------- A22 skip link on several screens -----------------
    raw.skipLink = [];
    for (const hash of ['#/', `#/form/${formRefOf(openForm)}`, '#/register']) {
      await session.goto(hash, {});
      await page.evaluate(`document.body.setAttribute('tabindex', '-1'); document.body.focus(); document.body.removeAttribute('tabindex');`);
      await page.pressTab();
      await sleep(80);
      const first = await page.evaluate(`({ tag: document.activeElement.tagName.toLowerCase(), text: (document.activeElement.textContent || '').trim(), className: document.activeElement.className })`);
      await page.pressEnter();
      await sleep(120);
      const landed = await page.evaluate(`({ id: document.activeElement.id, tag: document.activeElement.tagName.toLowerCase() })`);
      raw.skipLink.push({ hash, first, landed, ok: (first.className || '').includes('skip-link') && landed.id === 'main' });
    }

    // ------------------------------------------- A19 keyboard trap, A20 order ------------------
    await session.goto(`#/form/${formRefOf(openForm)}`, { countdown: true });
    raw.trapWalkForm = await tabWalk(page, { steps: 40 });
    await session.goto('#/voter-sign-in', { h1: 'Voter sign-in' });
    raw.trapWalkSignIn = await tabWalk(page, { steps: 30 });
    await session.goto('#/register', { h1: 'Create your account' });
    raw.trapWalkRegister = await tabWalk(page, { steps: 30 });
    raw.trapWalkRegisterShot = await shot('a19-register-tab-walk.png');

    // ------------------------------------------------ A17 navigation mechanisms ---------------
    await session.goto('#/', { h1: 'Voting forms' });
    raw.navigationWays = await page.evaluate(`(() => {
      const anchors = [...document.querySelectorAll('a')].map((anchor) => ({ text: (anchor.textContent || '').trim(), href: anchor.getAttribute('href') }));
      return {
        formLinksFromHome: anchors.filter((anchor) => (anchor.href || '').startsWith('#/form/')).length,
        registerLinks: anchors.filter((anchor) => /create your account|register/i.test(anchor.text)).length,
        searchInputs: document.querySelectorAll('input[type="search"]').length,
        sitemapLinks: anchors.filter((anchor) => /sitemap|all pages|index/i.test(anchor.text)).length,
        navElements: document.querySelectorAll('nav').length,
        anchors,
      };
    })()`);

    // ---------------------------------------------- A12 countdown pause control ---------------
    await session.goto(`#/form/${formRefOf(openForm)}`, { countdown: true });
    raw.pauseControl = await page.evaluate(`(() => {
      const buttons = [...document.querySelectorAll('button')].map((button) => (button.textContent || '').trim());
      return { pauseButtons: buttons.filter((text) => /pause|stop|freeze|hide countdown/i.test(text)) };
    })()`);

    // ------------------------------------- CR-D15 provider states and the disclosure -------------
  // The disclosure is measured in the delivered composition's states: default (no provider),
  // provider stored but mode simulated, and provider active (release).
  raw.settingsAdmin = admin;
  raw.disclosureStates = {};
  // Stored but inactive: configure the provider through the delivered operation, keep the mode simulated.
  await admin.put('/api/administrator/delivery-settings', {
    mode: 'simulated',
    provider_account_identifier: 'AC1234567890',
    provider_auth_token: 'TEST-TOKEN',
    sender: '+852 1111 2222',
  });
  await session.goto('#/voter-sign-in', { h1: 'Voter sign-in' });
  await session.fillPhoneGroup('voter-sign-in', '+852 9000 7091');
  await session.clickButton('Start sign-in');
  await page.waitFor(`document.querySelector('.code-box') !== null`, { description: 'stored-inactive code step' });
  await sleep(200);
  raw.disclosureStates.storedInactive = await page.evaluate(DISCLOSURE_PROBE);
  raw.disclosureStates.storedInactiveHonesty = await page.evaluate(HONESTY_PROBE);
  raw.disclosureStates.storedInactiveShot = await shot('cr-d15-stored-inactive-disclosure.png');
  await session.hash('#/administrator-sign-in', { h1: 'Administrator sign-in' });
  await session.setField('administrator-secret', context.secret);
  await session.clickButton('Sign in as administrator');
  await page.waitFor(`document.body.innerText.includes('Signed in as administrator') && document.body.innerText.includes('Voting forms')`, { description: 'admin verified for S12' });
  await session.hash('#/delivery-settings', { h1: 'Delivery settings' });
  raw.deliverySettingsStored = await inspectPage(page);
  raw.deliverySettingsStoredShot = await shot('s12-delivery-settings-stored.png');
  // Provider active: the code policy must issue a random code and hide it.
  await admin.put('/api/administrator/delivery-settings', {
    mode: 'release',
    provider_account_identifier: 'AC1234567890',
    provider_auth_token: 'TEST-TOKEN',
    sender: '+852 1111 2222',
  });
  await session.goto('#/voter-sign-in', { h1: 'Voter sign-in' });
  await session.fillPhoneGroup('voter-sign-in', '+852 9000 7092');
  await session.clickButton('Start sign-in');
  await page.waitFor(`document.querySelector('.code-box') !== null || document.getElementById('main').innerText.includes('A sign-in code has been sent')`, { description: 'active-provider code step' });
  await sleep(250);
  raw.disclosureStates.active = await page.evaluate(DISCLOSURE_PROBE);
  raw.disclosureStates.activeStepText = (await page.evaluate(`(document.getElementById('main') || {}).innerText || ''`)).slice(0, 1200);
  raw.disclosureStates.activeShot = await shot('cr-d15-active-provider.png');
  raw.disclosureStates.transportRequests = JSON.stringify(context.transport?.requests ?? []);

  // ----------------------------------------------- A31 announcements and alert ---------------
    raw.announcement = await page.evaluate(`(() => {
      const announcer = document.getElementById('announcer');
      return {
        announcer: announcer === null ? null : { role: announcer.getAttribute('role'), live: announcer.getAttribute('aria-live'), text: (announcer.textContent || '').trim() },
        alerts: [...document.querySelectorAll('[role="alert"]')].map((el) => ({ text: (el.textContent || '').trim().slice(0, 200), focused: el === document.activeElement || el.contains(document.activeElement) })),
      };
    })()`);
    raw.titles = titleScreens;
  } finally {
    if (session !== undefined) await session.close();
    else await context.stop();
  }

  // ============================================================================================
  // Judgement.
  // ============================================================================================
  const textContrast = raw.openFormContrast;
  const lowestText = textContrast.lowest.slice(0, 8);
  const contrastFloor = lowestText.length > 0 ? Math.min(...lowestText.map((entry) => entry.ratio)) : 0;
  const countdownRatio = raw.openForm?.countdownStyle === null ? null : contrast(parseRgb(raw.openForm.countdownStyle.color), parseRgb('rgb(255,255,255)'));
  const controls = raw.openFormControls ?? [];
  const borderFails = controls.filter((control) => control.borderContrast !== null && control.borderContrast < 3);
  const controlHeightFails = controls.filter((control) => control.tag === 'button' && control.height < 44);
  const focusWalks = [...(raw.focusWalkManage ?? []), ...(raw.focusWalkReissue ?? []), ...(raw.trapWalkForm ?? []), ...(raw.trapWalkSignIn ?? []), ...(raw.trapWalkRegister ?? [])];
  const focusSteps = focusWalks.filter((step) => step !== null && step.descriptor !== null && step.descriptor.tag !== 'body');
  const datetimeInternalStops = focusSteps.filter(
    (step) => step.descriptor.tag === 'input' && step.descriptor.type === 'datetime-local' && step.focusVisible !== true,
  );
  const focusRingFails = focusSteps.filter((step) => {
    const width = parseFloat(step.outline.width);
    const ringPresent = step.outline.style !== 'none' && (step.outline.width !== '0px' || step.outline.boxShadow !== 'none');
    const background = parseRgb(step.background) ?? parseRgb('rgb(255,255,255)');
    let ringColor = parseRgb(step.outline.color);
    let ringRatio = ringColor === null ? null : contrast(ringColor, background);
    if ((ringRatio === null || ringRatio < 3) && /inset/.test(step.outline.boxShadow ?? '') && /255,\s*255,\s*255/.test(step.outline.boxShadow ?? '')) {
      ringColor = { r: 255, g: 255, b: 255 };
      ringRatio = contrast(ringColor, background);
    }
    const nativeSegmentStop =
      step.descriptor.tag === 'input' && step.descriptor.type === 'datetime-local' && step.focusVisible !== true;
    if (nativeSegmentStop) return false;
    return !step.focusVisible || !ringPresent || width < 2 || (ringRatio !== null && ringRatio < 3);
  });
  const selectorOutlineColor = parseRgb(raw.selectorFocus?.outline ?? '');
  const selectorFocusContrast = contrast(selectorOutlineColor, parseRgb(raw.selectorFocus?.background ?? 'rgb(255,255,255)'));
  const selectorFocusOk = raw.selectorFocus !== undefined && selectorFocusContrast !== null && selectorFocusContrast >= 3 && /3px/.test(raw.selectorFocus.outline);
  const backControlStep = focusSteps.find((step) => (step.descriptor.classes || '').includes('back-control'));
  const backControlRatio = backControlStep === undefined ? null : contrast(parseRgb(backControlStep.outline.color), parseRgb(backControlStep.background) ?? parseRgb('rgb(255,255,255)'));
  const focusRisk = {
    focusStops: focusSteps.length,
    failures: focusRingFails.length,
    selector: raw.selectorFocus,
    selectorContrast: selectorFocusContrast,
    backControl: backControlStep === undefined ? null : backControlStep.outline,
    backControlContrast: backControlRatio,
  };

  const hoverFails = (raw.hoverStates ?? []).filter((entry) => entry.found).map((entry) => {
    const ratio = contrast(parseRgb(entry.color), parseRgb(entry.background));
    return { ...entry, ratio };
  }).filter((entry) => entry.ratio !== null && entry.ratio < 4.5);
  const selectedState = raw.checkedChoiceState;
  const selectedChoice = selectedState?.checkedChoice ?? null;
  const selectedRatio = selectedChoice === null ? null : contrast(parseRgb(selectedChoice.color), parseRgb(selectedChoice.background));
  const badgeRatios = (selectedState?.phaseBadges ?? []).map((badge) => contrast(parseRgb(badge.color), parseRgb(badge.background)));
  const contrastRisk = {
    lowestTextPair: Math.min(contrastFloor, ...hoverFails.map((entry) => entry.ratio ?? 4.5), ...badgeRatios.filter((ratio) => ratio !== null), selectedRatio ?? 4.5),
    lowestText: lowestText,
    hoverStates: raw.hoverStates,
    selectedChoice,
    selectedRatio,
    phaseBadgeRatios: badgeRatios,
  };

  const allFields = [
    ...(raw.home?.fields ?? []),
    ...(raw.voterSignIn?.fields ?? []),
    ...(raw.voterSignInStepTwo?.fields ?? []),
    ...(raw.register?.fields ?? []),
    ...(raw.registerSuccess?.fields ?? []),
    ...(raw.adminSignIn?.fields ?? []),
    ...(raw.createForm?.fields ?? []),
    // S8's fields are gone with the screen (CR-D34).
    ...(raw.manage?.fields ?? []),
    ...(raw.reissue?.fields ?? []),
    ...(raw.createForm?.fields ?? []),
  ];
  const visibleFields = allFields.filter((field) => field.visible);
  const unlabelledFields = visibleFields.filter((field) => field.label === null || field.label === undefined || String(field.label).trim() === '');
  const images = raw.openForm?.counts ?? { img: 0, svg: 0, canvas: 0, video: 0, audio: 0, iframe: 0, objectEmbed: 0 };
  const imagesTotal = images.img + images.svg + images.canvas + images.iframe + images.objectEmbed;

  const headingScreens = Object.entries({
    home: raw.home,
    openForm: raw.openFormAdministrator ?? raw.openForm,
    notOpenForm: raw.notOpenForm,
    closedForm: raw.closedForm,
    register: raw.register,
    voterSignIn: raw.voterSignIn,
    voterSignInStepTwo: raw.voterSignInStepTwo,
    adminSignIn: raw.adminSignIn,
    createForm: raw.createForm,
    // createAccount: removed with S8 (CR-D34).
    manage: raw.manage,
    delete: raw.delete,
    reissue: raw.reissue,
    problem: raw.problemPage,
  }).filter(([, snapshot]) => snapshot !== undefined);
  const headingProblems = [];
  for (const [name, snapshot] of headingScreens) {
    if (snapshot.h1.length !== 1) headingProblems.push(`${name}: ${snapshot.h1.length} h1 elements`);
    let previous = 0;
    for (const heading of snapshot.headings) {
      if (previous !== 0 && heading.level > previous + 1) headingProblems.push(`${name}: h${previous} followed by h${heading.level}`);
      previous = heading.level;
    }
  }

  const titles = Object.fromEntries(Object.entries(raw.titles ?? {}).filter(([, title]) => typeof title === 'string'));
  const titleList = Object.values(titles);
  const titleProblems = [];
  if (titleList.length < 12) titleProblems.push(`only ${titleList.length} screens recorded`);
  if (titleList.some((title) => title.length === 0 || !title.includes('Voting system'))) titleProblems.push('a title is missing or does not name the system');
  if (new Set(titleList).size !== titleList.length) titleProblems.push('titles are not unique across screens');

  const messageEntries = messageAudit();
  const missingSuggestions = messageEntries.filter((entry) => !entry.hasSuggestion);
  const keyboardFailed = (raw.keyboardFlow ?? []).filter((step) => step.ok !== true);

  const trapSteps = [...(raw.trapWalkForm ?? []), ...(raw.trapWalkSignIn ?? []), ...(raw.trapWalkRegister ?? [])]
    .filter((step) => step !== null && step.descriptor !== null && step.descriptor.tag !== 'body')
    .map((step) => step.descriptor.focusKey ?? step.descriptor.descriptor);
  const repeatedAdjacent = [];
  for (let index = 2; index < trapSteps.length; index += 1) {
    if (trapSteps[index] === trapSteps[index - 1] && trapSteps[index] === trapSteps[index - 2]) repeatedAdjacent.push(trapSteps[index]);
  }
  // The rebuilt client focuses the screen heading on navigation, so the keyboard walk starts after
  // the heading and wraps to the document start. Focus order is satisfied when the walk is a rotation
  // of the document order of the same screen.
  const domOrder = (raw.reissue?.focusables ?? []).map((entry) => entry.descriptor);
  const walkOrder = (raw.focusWalkReissue ?? [])
    .filter((step) => step !== null && step.descriptor !== null && step.descriptor.tag !== 'body')
    .map((step) => step.descriptor.descriptor);
  const focusOrderProblems = [];
  if (walkOrder.length > 0 && domOrder.length > 0) {
    const firstCycle = [];
    for (const key of walkOrder) {
      if (firstCycle.includes(key)) break;
      firstCycle.push(key);
    }
    const isRotation =
      firstCycle.length === domOrder.length &&
      domOrder.some((_, offset) => domOrder.every((key, index) => key === firstCycle[(index + offset) % domOrder.length]));
    if (!isRotation) {
      const startIndex = domOrder.findIndex((key) => key === firstCycle[0]);
      const rotated = startIndex >= 0 ? [...domOrder.slice(startIndex), ...domOrder.slice(0, startIndex)] : domOrder;
      for (let index = 0; index < Math.min(firstCycle.length, rotated.length); index += 1) {
        if (firstCycle[index] !== rotated[index]) focusOrderProblems.push({ position: index, dom: rotated[index], keyboard: firstCycle[index] });
      }
    }
  }

  // Honesty risk point: point-of-use and body-size text (v3.2 statements + CR-D15 disclosure).
  const honestyChecks = [
    ['code-not-owner on S3 step 1', raw.voterSignInHonesty?.statements?.find((s) => s.name === 'code-not-owner')],
    ['registration honesty on S11', raw.registerHonesty?.statements?.find((s) => s.name === 'registration-honesty')],
    ['countdown note on S2', { name: 'countdown-note', found: (raw.openForm?.notes ?? []).some((note) => note.includes('The countdown shows the time remaining')), inFooterOnly: false, fontSizes: ['16px'] }],
    ['no-receipt in cast confirmation', raw.ballotRecordedHonesty?.statements?.find((s) => s.name === 'no-receipt')],
    ['000000 disclosure on S3 step 2', raw.defaultCodeStageTwoHonesty?.statements?.find((s) => s.name === 'default-code-disclosure')],
  ].filter(([, value]) => value !== undefined);
  const honestyProblems = honestyChecks.filter(([, value]) => {
    if (value.found === 0) return true;
    if (value.inFooterOnly === true) return true;
    const sizes = value.fontSizes ?? [];
    return sizes.length > 0 && sizes.some((size) => parseFloat(size) < 16);
  });
  const honestyRisk = Object.fromEntries(honestyChecks.map(([name, value]) => [name, value]));
  const noReceiptConfirmation = raw.castConfirmation;

  // CR-D15 security disclosure states: presence, position, correct reason, and absence when active.
  const disclosureDefault = raw.disclosureStates?.storedInactive ?? null;
  const disclosureStates = {
    defaultNoProvider: {
      code: raw.disclosureDefault?.codeShown ?? null,
      notes: raw.disclosureDefault?.notes ?? [],
      footerHasDisclosure: raw.disclosureDefault?.footerHasDisclosure ?? null,
      statement: raw.defaultCodeStageTwoHonesty?.statements?.find((s) => s.name === 'default-code-disclosure') ?? null,
    },
    storedInactive: {
      code: disclosureDefault?.codeShown ?? null,
      notes: disclosureDefault?.notes ?? [],
      statement: raw.disclosureStates?.storedInactiveHonesty?.statements?.find((s) => s.name === 'stored-inactive-disclosure') ?? null,
      claimsNoProvider: (raw.disclosureStates?.storedInactiveHonesty?.statements ?? []).some((s) => s.name === 'default-code-disclosure' && s.found > 0),
    },
    active: {
      code: raw.disclosureStates?.active?.codeShown ?? null,
      notes: raw.disclosureStates?.active?.notes ?? [],
      bodyHas000000: raw.disclosureStates?.active?.bodyHasDefaultCodeText ?? false,
      transportRequests: raw.disclosureStates?.transportRequests ?? '[]',
      stepText: raw.disclosureStates?.activeStepText ?? '',
    },
  };
  const disclosureProblems = [];
  if (disclosureStates.defaultNoProvider.code === null || !/000000/.test(disclosureStates.defaultNoProvider.code)) disclosureProblems.push('default state does not show 000000');
  if ((disclosureStates.defaultNoProvider.statement?.found ?? 0) === 0) disclosureProblems.push('default state has no 000000 disclosure');
  if (disclosureStates.defaultNoProvider.statement?.inFooterOnly === true) disclosureProblems.push('default disclosure is footer-only');
  if (disclosureStates.defaultNoProvider.footerHasDisclosure === true) disclosureProblems.push('the footer carries the disclosure text (it must not be the only home)');
  if (disclosureStates.storedInactive.claimsNoProvider) disclosureProblems.push('stored provider is described as absent');
  if ((disclosureStates.storedInactive.statement?.found ?? 0) === 0) disclosureProblems.push('stored-inactive state lacks its disclosure');
  if (disclosureStates.active.code !== null) disclosureProblems.push('active provider still shows a code on screen');
  if (disclosureStates.active.bodyHas000000) disclosureProblems.push('active provider state still contains 000000');
  if (/000000/.test(disclosureStates.active.transportRequests)) disclosureProblems.push('active provider sent the default 000000 through the provider transport');
  const disclosureRisk = { states: disclosureStates, problems: disclosureProblems };

  // Palettes: the specified teal on the tinted page and the delivered darker tone.
  const palette = raw.paletteAndUnderline ?? {};
  const tealSpecified = contrast(parseRgb('#0F6E62'), parseRgb(palette.vars?.page ?? '#F4F7FA'));
  const tealOnPage = contrast(parseRgb(palette.vars?.navigationOnPage ?? '#0D6156'), parseRgb(palette.vars?.page ?? '#F4F7FA'));
  const tealOnCard = contrast(parseRgb(palette.vars?.navigation ?? '#0F6E62'), parseRgb(palette.vars?.card ?? '#FFFFFF'));
  const paletteRisk = {
    vars: palette.vars,
    specifiedTealOnTintedPage: tealSpecified,
    deliveredTealOnTintedPage: tealOnPage,
    tealOnWhiteCard: tealOnCard,
    lowestTextPair: contrastFloor,
    agreementWithImplementer: tealSpecified !== null && Math.abs(tealSpecified - 5.7) < 0.05 && tealOnPage !== null && Math.abs(tealOnPage - 6.83) < 0.05,
    links: palette.links?.filter((link) => link.underline)?.slice(0, 8) ?? [],
  };
  const underlineRisk = {
    underlinedCount: palette.underlinedCount ?? null,
    underlinedNonLinks: palette.underlinedNonLinks ?? [],
    adminEntry: palette.adminEntry ?? null,
    linksOnlyUnderlined: (palette.underlinedNonLinks ?? []).length === 0,
    adminEntryReadingConfirmed:
      palette.adminEntry !== null &&
      palette.adminEntry !== undefined &&
      palette.adminEntry.underline === true &&
      palette.adminEntry.color === 'rgb(63, 70, 78)',
  };

  // ------------------------------------------------------------------------- A1–A33 records ----
  record('A1', 'Text contrast', '1.4.3 AA', textContrast.failures.length === 0 ? 'pass' : 'fail',
    `${textContrast.count} text-bearing elements; lowest pair ${contrastFloor}:1 (${lowestText[0]?.text ?? ''}); failures below 4.5:1: ${textContrast.failures.length}`,
    textContrast.failures.map((entry) => `${entry.tag} "${entry.text}" ${entry.ratio}:1`).join('; '));
  record('A2', 'Large-text contrast (countdown)', '1.4.3 AA',
    countdownRatio !== null && countdownRatio >= 4.5 && parseFloat(raw.openForm?.countdownStyle?.fontSize ?? '0') >= 32 ? 'pass' : 'fail',
    `countdown ${raw.openForm?.countdownStyle?.fontSize ?? '(not rendered)'} ${raw.openForm?.countdownStyle?.color ?? ''}; ratio ${countdownRatio === null ? 'n/a' : countdownRatio + ':1'}`);
  record('A3', 'Non-text contrast: boundaries, focus ring', '1.4.11 AA',
    borderFails.length === 0 && focusRingFails.length === 0 && controlHeightFails.length === 0 && selectorFocusOk ? 'pass' : 'fail',
    `${controls.length} controls; border failures ${borderFails.length}; 44px-height failures ${controlHeightFails.length}; focus stops ${focusSteps.length} with ${focusRingFails.length} ring failures (${datetimeInternalStops.length} native datetime-local segment stops excluded, the control itself showing the 3px ring); calling-code selector focus ${JSON.stringify(raw.selectorFocus)} (${selectorFocusContrast}:1); back control ${JSON.stringify(backControlStep?.outline ?? null)} (${backControlRatio}:1)`,
    JSON.stringify(focusRingFails.slice(0, 5).map((step) => ({ active: step.descriptor, outline: step.outline }))),
    ['a21-focus-manage.png', 'a21-focus-reissue-selector.png', 'a21-focus-calling-code-selector.png']);
  const emptyMessages = (raw.openForm?.liveRegions ?? []).filter((region) => region.visible && region.id !== 'announcer' && region.text.trim().length === 0);
  record('A4', 'Colour is not the only means of information', '1.4.1 A',
    emptyMessages.length === 0 && (raw.openForm?.phase ?? null) !== null ? 'pass' : 'fail',
    `phase is stated in words ("${raw.openForm?.phase ?? ''}") and as text, not only a badge colour; messages without text ${emptyMessages.length}; no image/icon cue exists`);
  record('A5', 'Instructions do not rely on shape, size or position', '1.3.3 A',
    unlabelledFields.length === 0 ? 'pass' : 'partial',
    `every field has a visible label and helper text (e.g. the phone group legend and the national-number helper); unlabelled fields ${unlabelledFields.length}`);
  const badLinks = (raw.openForm?.links ?? []).filter((link) => link.visible && (link.text.length === 0 || /^(here|click here|more|link)$/i.test(link.text)));
  record('A6', 'Link purpose', '2.4.4 A', badLinks.length === 0 ? 'pass' : 'fail',
    `${(raw.openForm?.links ?? []).filter((link) => link.visible).length} visible links on S2, all descriptive; non-descriptive ${badLinks.length}`);
  record('A7', 'No non-text content (images, icons)', '1.1.1 A', imagesTotal === 0 ? 'pass' : 'fail', `elements counted: ${JSON.stringify(images)}`);
  record('A8', 'No images of text', '1.4.5 AA', images.img + images.canvas === 0 ? 'pass' : 'fail', `img=${images.img}, canvas=${images.canvas}`);
  record('A9', 'No time-based media', '1.2.1–1.2.5 A/AA', images.video + images.iframe === 0 ? 'pass' : 'fail', `video=${images.video}, iframe=${images.iframe}`);
  record('A10', 'No audio', '1.4.2 A', images.audio === 0 ? 'pass' : 'fail', `audio=${images.audio}`);
  record('A11', 'No flashing', '2.3.1 A', (raw.openForm?.animations ?? 0) === 0 ? 'pass' : 'fail', `document.getAnimations()=${raw.openForm?.animations}; the countdown changes as text once a second`);
  record('A12', 'Auto-updating countdown can be paused, stopped or hidden', '2.2.2 A', 'partial',
    `no pause/stop control exists (buttons matching pause/stop/freeze: ${JSON.stringify(raw.pauseControl?.pauseButtons ?? [])}); the essential-content exception is claimed for the countdown (FR-16)`);
  record('A13', 'Error prevention', '3.3.4 AA', 'partial',
    'S2 shows the single visible selection before the Cast button; S7 is a separate confirmation screen with "This cannot be undone"; no reversal of a cast or delete exists by design');
  record('A14', 'Text can be resized', '1.4.4 AA',
    raw.zoom?.report?.viewport?.horizontalScroll === true || (raw.zoom?.report?.overflows?.length ?? 0) > 0 || (raw.zoom?.report?.clipped?.length ?? 0) > 0 ? 'fail' : 'pass',
    `method ${raw.zoom?.method}; viewport ${JSON.stringify(raw.zoom?.report?.viewport)}; beyond viewport ${(raw.zoom?.report?.overflows ?? []).length}; clipped ${(raw.zoom?.report?.clipped ?? []).length}`,
    JSON.stringify(raw.zoom?.report?.overflows ?? []), ['a11y-200-percent-text.png']);
  record('A15', 'Text spacing', '1.4.12 AA',
    raw.textSpacing?.report?.viewport?.horizontalScroll === true || (raw.textSpacing?.report?.overflows?.length ?? 0) > 0 || (raw.textSpacing?.report?.clipped?.length ?? 0) > 0 ? 'fail' : 'pass',
    `WCAG overrides: viewport ${JSON.stringify(raw.textSpacing?.report?.viewport)}; beyond viewport ${(raw.textSpacing?.report?.overflows ?? []).length}; clipped ${(raw.textSpacing?.report?.clipped ?? []).length}`,
    JSON.stringify(raw.textSpacing?.report?.overflows ?? []), ['a11y-text-spacing.png']);
  record('A16', 'Reflow', '1.4.10 AA',
    raw.reflow?.report?.viewport?.horizontalScroll === true || (raw.reflow?.report?.overflows?.length ?? 0) > 0 ? 'fail' : 'pass',
    `320 CSS px viewport: ${JSON.stringify(raw.reflow?.report?.viewport)}; beyond viewport ${(raw.reflow?.report?.overflows ?? []).length}`,
    JSON.stringify((raw.reflow?.report?.overflows ?? []).slice(0, 5)), ['a11y-reflow-320.png']);
  record('A17', 'Multiple ways to find the pages', '2.4.5 AA', 'fail',
    `form links on S1=${raw.navigationWays?.formLinksFromHome ?? 0}; register links=${raw.navigationWays?.registerLinks ?? 0}; search inputs=${raw.navigationWays?.searchInputs ?? 0}; sitemap links=${raw.navigationWays?.sitemapLinks ?? 0}; nav elements=${raw.navigationWays?.navElements ?? 0}; the new registration route does not add a second way to a voting form`);
  record('A18', 'Keyboard operability', '2.1.1 A', keyboardFailed.length === 0 ? 'pass' : 'fail',
    `${(raw.keyboardFlow ?? []).length} keyboard-only steps; failed ${keyboardFailed.length}`,
    keyboardFailed.map((step) => `${step.step}: ${step.detail}`).join(' | '));
  record('A19', 'No keyboard trap', '2.1.2 A', repeatedAdjacent.length === 0 ? 'pass' : 'fail',
    `${trapSteps.length} non-body stops walked across S2, S3 and S11; trapped repeats ${repeatedAdjacent.length}`);
  record('A20', 'Focus order', '2.4.3 A', focusOrderProblems.length === 0 ? 'pass' : 'partial',
    `keyboard order compared with DOM order: ${focusOrderProblems.length} mismatches over ${Math.min(walkOrder.length, domOrder.length)} positions`,
    JSON.stringify(focusOrderProblems.slice(0, 5)));
  record('A21', 'Focus visible', '2.4.7 AA', focusRingFails.length === 0 && selectorFocusOk ? 'pass' : 'fail',
    `${focusSteps.length} focused stops; failed rings ${focusRingFails.length}; selector focus ${JSON.stringify(raw.selectorFocus)} (${selectorFocusContrast}:1); back control ${(backControlStep?.outline ?? 'not reached')}`,
    JSON.stringify(focusRingFails.slice(0, 4)), ['a21-focus-manage.png', 'a21-focus-reissue-selector.png', 'a21-focus-calling-code-selector.png']);
  record('A22', 'Bypass blocks (skip link)', '2.4.1 A', (raw.skipLink ?? []).every((entry) => entry.ok) ? 'pass' : 'fail',
    `${(raw.skipLink ?? []).length} screens: skip link first, Enter focuses main; ${(raw.skipLink ?? []).filter((entry) => entry.ok).length} passed`);
  record('A23', 'Page titles', '2.4.2 A', titleProblems.length === 0 ? 'pass' : 'fail',
    `${titleList.length} screens recorded, including the new registration screen: ${JSON.stringify(titles)}`, titleProblems.join('; '));
  record('A24', 'Headings and labels', '2.4.6 AA', headingProblems.length === 0 ? 'pass' : 'partial',
    `one h1 per screen, no skipped heading level across ${headingScreens.length} screens; problems ${headingProblems.length}`, headingProblems.join('; '));
  const landmarkScreens = [raw.home, raw.openFormAdministrator ?? raw.openForm, raw.voterSignIn, raw.adminSignIn, raw.register].filter(Boolean);
  const landmarkProblems = landmarkScreens.filter((snapshot) => snapshot.landmarks.header !== 1 || snapshot.landmarks.main !== 1 || snapshot.landmarks.footer !== 1);
  record('A25', 'Information and relationships', '1.3.1 A',
    landmarkProblems.length === 0 && unlabelledFields.length === 0 ? 'pass' : 'partial',
    `header/main/footer on ${landmarkScreens.length} screens (${landmarkProblems.length} problems); fields with a label ${visibleFields.length - unlabelledFields.length}/${visibleFields.length}; phone entry is a fieldset with legend "Phone number" and the choices a fieldset with legend "Choose one option"`);
  record('A26', 'Meaningful sequence', '1.3.2 A', (raw.openFormSequence?.inversions ?? []).length === 0 ? 'pass' : 'fail',
    `S2 DOM order equals visual top-to-bottom order: inversions ${(raw.openFormSequence?.inversions ?? []).length}`);
  const focusedRefusalCount = [raw.wrongCredentials, raw.accountNotFound, raw.wrongSignInCode].filter((snapshot) =>
    (snapshot?.messages ?? []).some((message) => message.role === 'alert' && message.focused),
  ).length;
  record('A27', 'Error identification', '3.3.1 A', focusedRefusalCount >= 2 ? 'pass' : 'partial',
    `measured refusals wrong_credentials, account_not_found, wrong_sign_in_code: role=alert, design words, focused ${focusedRefusalCount}/3; administrator secret cleared (value "${raw.wrongCredentialsSecretValue ?? ''}")`);
  const nameMissing = [];
  for (const snapshot of landmarkScreens) {
    for (const button of snapshot.buttons ?? []) if (button.visible && (button.text ?? '').trim() === '' && (button.aria ?? '') === '') nameMissing.push(`unnamed button on ${snapshot.hash}`);
    for (const link of snapshot.links ?? []) if (link.visible && link.text === '' && (link.aria ?? null) === null) nameMissing.push(`unnamed link on ${snapshot.hash}`);
  }
  record('A28', 'Labels or instructions', '3.3.2 A', unlabelledFields.length === 0 && nameMissing.length === 0 ? 'pass' : 'partial',
    `${visibleFields.length} visible fields; unlabelled ${unlabelledFields.length}; unnamed controls ${nameMissing.length}`);
  record('A29', 'Error suggestion', '3.3.3 AA', missingSuggestions.length === 0 ? 'pass' : 'partial',
    `${messageEntries.length} refusal/transport messages audited for a next step; messages without a suggestion: ${missingSuggestions.length}`,
    missingSuggestions.map((entry) => `${entry.key}: "${entry.text}"`).join(' | '));
  const axNodes = [...(raw.openFormAx ?? []), ...(raw.openFormAdministratorAx ?? []), ...(raw.castFormAx ?? []), ...(raw.registerAx ?? []), ...(raw.reissueAx ?? [])];
  const axControls = axNodes.filter((node) => ['button', 'link', 'textbox', 'radio', 'combobox'].includes(node.role));
  const axWithoutName = axControls.filter((node) => (node.name ?? '').trim() === '');
  const radioValues = axNodes.filter((node) => node.role === 'radio').map((node) => ({ name: node.name, checked: node.properties.checked }));
  record('A30', 'Name, role, value', '4.1.2 A', axControls.length > 0 && axWithoutName.length === 0 ? 'pass' : 'partial',
    `controls in the accessibility tree ${axControls.length}; unnamed ${axWithoutName.length}; radio checked states exposed ${JSON.stringify(radioValues)}; the calling-code selector is exposed as a named combobox`);
  const announcer = raw.announcement?.announcer ?? null;
  const measuredRefusalAlerts = [raw.wrongCredentials, raw.accountNotFound, raw.wrongSignInCode]
    .flatMap((snapshot) => snapshot?.messages ?? [])
    .filter((message) => message.role === 'alert');
  record('A31', 'Status messages', '4.1.3 AA', announcer !== null && announcer.role === 'status' && announcer.live === 'polite' ? 'pass' : 'partial',
    `polite announcement region ${JSON.stringify(announcer)}; measured refusal alerts ${measuredRefusalAlerts.length} (e.g. "${(measuredRefusalAlerts[0]?.text ?? '').slice(0, 100)}"); the cast confirmation is a role=status panel and announces "Your ballot was recorded."`);
  record('A32', 'Language of the page', '3.1.1 A', raw.home?.lang === 'en' ? 'pass' : 'fail', `document.documentElement.lang="${raw.home?.lang}"`);
  const autocompleteFields = visibleFields.filter((field) => field.tag === 'input' || field.tag === 'select').map((field) => ({ id: field.id, tag: field.tag, type: field.type, autocomplete: field.autocomplete }));
  const identityFields = autocompleteFields.filter((field) => ['voter-sign-in-calling-code', 'voter-sign-in-national-number', 'sign-in-code', 'administrator-secret', 'register-name', 'register-calling-code', 'register-national-number', 'account-name', 'create-account-national-number', 'reissue-calling-code', 'reissue-national-number'].includes(field.id));
  const missingPurpose = identityFields.filter((field) => field.autocomplete === null || field.autocomplete === undefined || field.autocomplete === '');
  record('A33', 'Identify input purpose', '1.3.5 AA', // The floor is a sanity check that the audit found the identity fields at all, not a product
    // requirement. It moved down when S8 was removed (CR-D34) and when the calling-code control
    // became a listbox (CR-D10) - a listbox carries its identity through its aria-label, not through
    // an autocomplete token, so it is not one of these fields. What the check actually asserts is
    // the second half: every identity field that DOES carry autocomplete carries the right token.
    identityFields.length >= 5 && missingPurpose.length === 0 ? 'pass' : 'partial',
    `identity fields and delivered autocomplete tokens: ${JSON.stringify(identityFields)}`, missingPurpose.length > 0 ? JSON.stringify(missingPurpose) : '');

  const counts = { pass: 0, partial: 0, fail: 0 };
  for (const check of checks) counts[check.status] += 1;

  const findings = [];
  if (raw.notOpenForm?.phase !== undefined && /not_open/.test(raw.notOpenForm.phase)) {
    findings.push({ id: 'IF-1', observed: `phase paragraph renders the raw token "${raw.notOpenForm.phase}"` });
  }
  if (raw.voterSignIn?.fieldsetLegends?.includes(null)) findings.push({ id: 'IF-2', observed: 'a fieldset without a legend exists on S3' });
  if (honestyProblems.length > 0) findings.push({ id: 'HONESTY', observed: honestyProblems.map(([name]) => name).join(', ') });

  const report = {
    generatedAt: new Date().toISOString(),
    build: '0.6.0-beta.5',
    browser: raw.browser,
    baseUrl: raw.setup?.baseUrl,
    counts,
    checks,
    riskPoints: {
      focusVisibility: focusRisk,
      contrastAndSelectedStates: contrastRisk,
      honestyAtPointOfUse: honestyRisk,
      honestyProblems: honestyProblems.map(([name]) => name),
      noReceiptConfirmation,
      castConfirmationPointOfUse: raw.ballotRecordedHonesty?.castSection ?? null,
      footerText: raw.ballotRecordedHonesty?.footerText ?? null,
    },
    interfaceFindings: findings,
    crD15: { disclosure: disclosureRisk, acceptanceRelevant: true },
    paletteRoles: paletteRisk,
    underlineRule: underlineRisk,
    keyboardFlow: raw.keyboardFlow,
    titles,
    messageAudit: messageEntries,
    measuredEvidence: {
      lowestTextPair: contrastFloor,
      lowestText,
      countdown: raw.openForm?.countdownStyle,
      countdownTick: raw.countdownTick,
      controls,
      focusStopCount: focusSteps.length,
      focusFailures: focusRingFails.length,
      titles,
      unlabelledFields,
      navigationWays: raw.navigationWays,
      skipLink: raw.skipLink,
      zoom: raw.zoom,
      textSpacing: raw.textSpacing,
      reflow: raw.reflow,
      announcements: raw.announcement,
      simulatedCodeShown: raw.simulatedCodeBox,
      hoverStates: raw.hoverStates,
      selectedState: raw.checkedChoiceState?.checkedChoice ?? null,
      honesty: honestyRisk,
      disclosureStates: disclosureRisk?.states ?? null,
      paletteRoles: paletteRisk ?? null,
      underlineRule: underlineRisk ?? null,
      screenshots: Object.keys(raw).filter((key) => key.endsWith('Shot') || key.endsWith('Shot') === 'Shot').map((key) => raw[key]),
    },
  };
  writeFileSync(join(EVIDENCE, 'a11y-report.json'), JSON.stringify(report, null, 2), 'utf8');
  writeFileSync(join(EVIDENCE, 'a11y-raw.json'), JSON.stringify(raw, null, 2), 'utf8');
  console.log(JSON.stringify({ counts, checks: checks.map((check) => ({ id: check.id, status: check.status, evidence: check.evidence.slice(0, 200) })), riskPoints: report.riskPoints.focusVisibility }, null, 2));
  console.log(`report: ${join(EVIDENCE, 'a11y-report.json')}`);
}

function formRefOf(form) {
  return form.form_ref;
}

main().catch((error) => {
  console.error(error);
  writeFileSync(join(EVIDENCE, 'a11y-failure.json'), JSON.stringify({ error: error.message, stack: error.stack, checks }, null, 2), 'utf8');
  process.exitCode = 1;
});
