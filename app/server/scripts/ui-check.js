/**
 * Drive the real client in a headless browser and screenshot every screen.
 *
 * This exists because the API tests prove the server works and say nothing about whether the Vue
 * templates render. A broken template passes all 62 tests and still shows a blank page to the
 * marker. The script walks the two-step sign-in, casts a real ballot, then signs in as the
 * administrator and exercises the window editor and the live count.
 *
 * Usage: node scripts/ui-check.js [baseUrl]
 * Output: app/server/docs/screenshots/NN-*.png
 *
 * The CDP-over-WebSocket technique is carried over from the first implementation's ui-check
 * script; the flow is new because the client and the sign-in are new.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = process.argv[2] || 'http://127.0.0.1:3000';
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const OUT = path.resolve(HERE, '..', 'docs', 'screenshots');
const PORT = 9334;

const EDGE = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('Edge not found'); process.exit(1); }

fs.mkdirSync(OUT, { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-check-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Minimal CDP client: just enough to navigate, evaluate and screenshot. */
class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

async function connect() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) {
        const ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((res, rej) => {
          ws.addEventListener('open', res, { once: true });
          ws.addEventListener('error', rej, { once: true });
        });
        return new CDP(ws);
      }
    } catch { /* browser not up yet */ }
    await sleep(250);
  }
  throw new Error('could not attach to the browser');
}

let cdp;
let n = 0;

async function shot(name) {
  n += 1;
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const file = path.join(OUT, `${String(n).padStart(2, '0')}-${name}.png`);
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(`  ${path.basename(file)}`);
}

async function evaluate(expression) {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' :: ' + expression);
  return r.result.value;
}

/** Bring a section into the viewport so the screenshot shows it rather than the page top. */
async function scrollToText(text) {
  return evaluate(`(() => {
    const el = [...document.querySelectorAll('h2, h3, legend')]
      .find((h) => h.innerText.trim() === ${JSON.stringify(text)});
    if (!el) throw new Error('no heading ' + ${JSON.stringify(text)});
    el.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -20);
    return true;
  })()`);
}

async function waitFor(text, timeout = 12000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const ok = await evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`);
    if (ok) return;
    await sleep(150);
  }
  throw new Error(`timed out waiting for "${text}"`);
}

/** Set a Vue v-model bound input by value plus a bubbling input event. */
function setInput(selector, value) {
  return evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error('missing ' + ${JSON.stringify(selector)});
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
}

function clickText(text) {
  return evaluate(`(() => {
    const el = [...document.querySelectorAll('button')]
      .find((b) => b.innerText.trim() === ${JSON.stringify(text)} && !b.disabled);
    if (!el) throw new Error('no enabled button ' + ${JSON.stringify(text)});
    el.click();
    return true;
  })()`);
}

async function signIn(username, password) {
  await waitFor('Sign in');
  await setInput('#u', username);
  await setInput('#p', password);
  await clickText('Continue');
  await waitFor('Verification code');

  const code = await evaluate(`(() => {
    const m = document.body.innerText.match(/code for this run is\\s*(\\d{6})/i);
    return m ? m[1] : null;
  })()`);
  if (!code) throw new Error('the demo code was not shown on screen');

  await setInput('#c', code);
  await clickText('Verify');
}

async function signOut() {
  await clickText('Sign out');
  await waitFor('Sign in');
}

async function main() {
  const browser = spawn(EDGE, [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--disable-gpu',
    '--no-first-run',
    // The report is English-only, and every date on screen comes from toLocaleString(). Without
    // forcing the locale the screenshots render the host's locale, which on this machine produced
    // Chinese dates in an otherwise English report.
    '--lang=en-US',
    '--accept-lang=en-US,en',
    '--window-size=1280,940',
    'about:blank',
  ], { stdio: 'ignore', env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' } });

  try {
    cdp = await connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Page.navigate', { url: BASE });
    await sleep(1200);

    console.log('screenshots:');

    // 01 — sign in
    await waitFor('Sign in');
    await shot('login');

    // 02 — one-time code, with the demo transport's code visible
    await setInput('#u', 'alice');
    await setInput('#p', 'voter123');
    await clickText('Continue');
    await waitFor('Verification code');
    await shot('one-time-code');

    // 03 — vote screen with the live countdown
    const code = await evaluate(`(() => {
      const m = document.body.innerText.match(/code for this run is\\s*(\\d{6})/i);
      return m ? m[1] : null;
    })()`);
    if (!code) throw new Error('demo code not shown');
    await setInput('#c', code);
    await clickText('Verify');
    await waitFor('Forms');
    await waitFor('Voting closes in');
    await shot('vote-countdown');

    // 04 — pick an option and cast the ballot
    await evaluate(`(() => {
      const radio = document.querySelector('input[type=radio]');
      radio.click();
      return true;
    })()`);
    await sleep(250);
    await clickText('Cast ballot');
    await waitFor('Ballot recorded');
    await shot('receipt');

    // 05 — results are closed-only
    await clickText('Results');
    await waitFor('Closed forms');
    await shot('results');

    // 06 — administration
    await signOut();
    await signIn('admin', 'admin123');
    await waitFor('Administration');
    await clickText('Administration');
    await waitFor('Forms');
    await shot('admin-forms');

    // 07 — actually CHANGE the countdown window, then capture the confirmation.
    // The earlier version of this script captured before doing anything, which produced two
    // byte-identical screenshots and made the round-3 report cite evidence that did not exist.
    await scrollToText('Countdown window');
    await sleep(300);
    const before = await evaluate(`document.querySelector('#edit-closes').value`);
    await evaluate(`(() => {
      const el = document.querySelector('#edit-closes');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const d = new Date(Date.now() + 3 * 86400000);
      const pad = (n) => String(n).padStart(2, '0');
      const v = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
        + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
      setter.call(el, v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return v;
    })()`);
    await clickText('Save changes');
    await waitFor('Saved.');
    await scrollToText('Countdown window');
    await sleep(400);
    const after = await evaluate(`document.querySelector('#edit-closes').value`);
    if (before === after) throw new Error('the window did not change; the screenshot would be fake');
    await shot('admin-window-editor');

    // 08 — read the live counts and capture the section that actually shows them
    await scrollToText('Live count');
    await sleep(300);
    await clickText('Read now');
    await waitFor('Total ballots');
    await sleep(400);
    await scrollToText('Live count');
    await sleep(300);
    await shot('admin-live-count');

    // 09 — audit trail
    await waitFor('Audit trail');
    await evaluate(`window.scrollTo(0, document.body.scrollHeight)`);
    await sleep(300);
    await shot('admin-audit');

    console.log(`\nOK  ${n} screenshots written to ${OUT}`);
  } finally {
    browser.kill();
    await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

main().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
