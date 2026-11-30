/**
 * Client-driving helpers shared by the interface evidence: launch the delivered server and client,
 * act as a person would through the rendered page, and read what the page shows.
 *
 * The helpers deliberately act through the client's own screens (click the buttons it renders, type
 * into the fields it renders). They are not a substitute for the keyboard walkthrough in
 * `measure-a11y.mjs`; they are the shorter path for the acceptance tests whose evidence is the screen.
 */

import { launchBrowser } from './cdp.mjs';
import { waitForScreen } from './probes.mjs';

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
    return this.page.evaluate(`(document.getElementById('screen') || {}).innerText || ''`);
  }

  async setField(id, value) {
    await this.page.evaluate(`(() => {
      const field = document.getElementById(${JSON.stringify(id)});
      field.value = ${JSON.stringify(value)};
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.focus();
    })()`);
  }

  async clickButton(label) {
    await this.page.evaluate(`(() => {
      const button = [...document.querySelectorAll('button')].find((candidate) => (candidate.textContent || '').includes(${JSON.stringify(label)}));
      if (button === undefined) throw new Error('button not found: ' + ${JSON.stringify(label)});
      button.click();
    })()`);
  }

  async signInAdministrator() {
    await this.goto('#/administrator-sign-in', { h1: 'Administrator sign-in' });
    await this.setField('administrator-secret', this.context.secret);
    await this.clickButton('Sign in as administrator');
    await waitForScreen(this.page, { text: 'Signed in as administrator' });
  }

  /** Starts voter sign-in, returning the code the simulated composition shows on the screen. */
  async startVoterSignIn(phoneNumber) {
    await this.goto('#/voter-sign-in', { h1: 'Voter sign-in' });
    await this.setField('voter-phone', phoneNumber);
    await this.clickButton('Start sign-in');
    await this.page.waitFor(`document.querySelector('.code-box') !== null`, { description: 'sign-in code screen' });
    await new Promise((resolveWait) => setTimeout(resolveWait, 200));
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

  async signInVoter(phoneNumber) {
    const code = await this.startVoterSignIn(phoneNumber);
    await this.completeVoterSignIn(code);
    return code;
  }

  async castFirstOption(formRef) {
    await this.hash(`#/form/${formRef}`, { countdown: true });
    await this.page.waitFor(`document.querySelector('input[name="ballot-option"]') !== null`, {
      description: 'cast options',
    });
    await this.page.evaluate(`document.querySelector('input[name="ballot-option"]').click()`);
    await this.clickButton('Cast ballot');
    await this.page.waitFor(`document.querySelector('#screen').innerText.includes('Your ballot was recorded.')`, {
      description: 'ballot recorded confirmation',
    });
    await new Promise((resolveWait) => setTimeout(resolveWait, 200));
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
