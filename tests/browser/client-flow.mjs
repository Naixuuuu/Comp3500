/**
 * Client-driving helpers shared by the interface evidence: launch the delivered server and the
 * rebuilt Vue client in a real Chromium browser, act through the screens the client renders, and read
 * what the page shows.
 *
 * The Vue client takes the phone number as two documented request fields (`calling_code` and
 * `national_number`) and presents them as a calling-code selector plus a national-number field. These
 * helpers use the documented two-part entry; they do not send a legacy phone string.
 */

import { launchBrowser } from './cdp.mjs';
import { waitForScreen } from './probes.mjs';

/** '+852 9000 1001' -> { callingCode: '852', nationalNumber: '90001001' } (the fixture range). */
export function fixturePhoneParts(phoneText) {
  const digits = String(phoneText).replace(/[^0-9]/g, '');
  if (!digits.startsWith('852')) throw new Error(`fixture phone is not in the +852 test range: ${phoneText}`);
  return { callingCode: '852', nationalNumber: digits.slice(3) };
}

export class ClientSession {
  constructor({ context, browser, page }) {
    this.context = context;
    this.browser = browser;
    this.page = page;
    this.base = context.baseUrl;
  }

  async goto(hash, options = {}) {
    await this.page.goto(`${this.base}/${hash}`);
    await waitForScreen(this.page, options);
  }

  async hash(hash, options = {}) {
    await this.page.evaluate(`location.hash = ${JSON.stringify(hash)}`);
    await waitForScreen(this.page, options);
  }

  async bodyText() {
    return this.page.evaluate(`document.body.innerText`);
  }

  async screenText() {
    return this.page.evaluate(`document.getElementById('main').innerText`);
  }

  async setField(id, value) {
    await this.page.evaluate(`(() => {
      const field = document.getElementById(${JSON.stringify(id)});
      if (field === null) throw new Error('field not found: ' + ${JSON.stringify(id)});
      field.value = ${JSON.stringify(value)};
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
      field.focus();
    })()`);
  }

  async setSelect(id, value) {
    await this.page.evaluate(`(() => {
      const select = document.getElementById(${JSON.stringify(id)});
      if (select === null) throw new Error('select not found: ' + ${JSON.stringify(id)});
      select.value = ${JSON.stringify(value)};
      select.dispatchEvent(new Event('change', { bubbles: true }));
      select.focus();
    })()`);
  }

  async clickButton(label) {
    await this.page.evaluate(`(() => {
      const button = [...document.querySelectorAll('button')].find((candidate) => (candidate.textContent || '').includes(${JSON.stringify(label)}));
      if (button === undefined) throw new Error('button not found: ' + ${JSON.stringify(label)});
      button.click();
    })()`);
  }

  async clickLink(label) {
    await this.page.evaluate(`(() => {
      const anchor = [...document.querySelectorAll('a')].find((candidate) => (candidate.textContent || '').includes(${JSON.stringify(label)}));
      if (anchor === undefined) throw new Error('link not found: ' + ${JSON.stringify(label)});
      anchor.click();
    })()`);
  }

  async signInAdministrator() {
    await this.goto('#/administrator-sign-in', { h1: 'Administrator sign-in' });
    await this.setField('administrator-secret', this.context.secret);
    await this.clickButton('Sign in as administrator');
    // CR-D42: signing in navigates straight to the voting forms list. The header carries the state, so
    // the wait is for the destination AND the header - which is what a person sees.
    await this.page.waitFor(
      `document.body.innerText.includes('Voting forms') && document.body.innerText.includes('Signed in as administrator')`,
      {
        description: 'administrator signed in and on the forms list',
    });
  }

  /** Fill the phone group for a screen prefix (voter-sign-in, register, create-account, reissue). */
  async fillPhoneGroup(prefix, phoneText) {
    const { callingCode, nationalNumber } = fixturePhoneParts(phoneText);
    await this.setSelect(`${prefix}-calling-code`, callingCode);
    await this.setField(`${prefix}-national-number`, nationalNumber);
  }

  /** Starts voter sign-in, returning the code the simulated composition shows on the screen. */
  async startVoterSignIn(phoneText) {
    await this.goto('#/voter-sign-in', { h1: 'Voter sign-in' });
    await this.fillPhoneGroup('voter-sign-in', phoneText);
    await this.clickButton('Start sign-in');
    await this.page.waitFor(`document.querySelector('.code-box') !== null`, { description: 'sign-in code screen' });
    await new Promise((resolveWait) => setTimeout(resolveWait, 150));
    const codeBox = await this.page.evaluate(`(document.querySelector('.code-box') || {}).textContent || ''`);
    const match = /(\d{6})/.exec(codeBox);
    if (match === null) throw new Error(`the simulated composition did not show a code on the screen: ${codeBox}`);
    return match[1];
  }

  async completeVoterSignIn(code) {
    await this.setField('sign-in-code', code);
    await this.clickButton('Complete sign-in');
    await waitForScreen(this.page, { text: 'You are signed in to the account' });
  }

  async signInVoter(phoneText) {
    const code = await this.startVoterSignIn(phoneText);
    await this.completeVoterSignIn(code);
    return code;
  }

  /** Create an account on the public registration screen (S11); returns the shown success text. */
  async register(phoneText, name) {
    // CR-D30: registration is two steps, like sign-in. Step 1 asks for a code, step 2 completes.
    await this.goto('#/register', { h1: 'Create your account' });
    await this.setField('register-name', name);
    await this.fillPhoneGroup('register', phoneText);
    await this.clickButton('Send the code');
    await this.page.waitFor(`document.querySelector('.code-box') !== null`, {
      description: 'registration code step',
    });
    const codeBox = await this.page.evaluate(`(document.querySelector('.code-box') || {}).textContent || ''`);
    const match = /(\d{6})/.exec(String(codeBox));
    if (match === null) throw new Error(`the registration code was not shown: ${codeBox}`);
    await this.setField('register-code', match[1]);
    await this.clickButton('Create my account');
    await this.page.waitFor(
      `document.getElementById('main').innerText.includes('Your account was created') || document.querySelector('[role="alert"]') !== null`,
      { description: 'registration outcome' },
    );
  }


  async castFirstOption(formRef) {
    await this.hash(`#/form/${formRef}`, { countdown: true });
    await this.page.waitFor(`document.querySelector('input[name="ballot-option"]') !== null`, {
      description: 'cast options',
    });
    await this.page.evaluate(`document.querySelector('input[name="ballot-option"]').click()`);
    await this.clickButton('Cast ballot');
    await this.page.waitFor(`document.querySelector('#main').innerText.includes('Your ballot was recorded.')`, {
      description: 'ballot recorded confirmation',
    });
    await new Promise((resolveWait) => setTimeout(resolveWait, 150));
  }

  async close() {
    await this.browser.close();
    await this.context.stop();
  }
}

/** Open a browser on an acceptance context (which the caller has already seeded). */
export async function openClientSession(context) {
  const { browser, page } = await launchBrowser({ headless: true });
  return new ClientSession({ context, browser, page });
}
