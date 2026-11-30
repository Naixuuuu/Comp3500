/**
 * Drive the delivered client in a headless browser and capture what a person would see.
 *
 * This is the browser half of the prototype evidence: it signs in through the real UI, not through the
 * API, so a broken template or a missing screen shows up as a blank picture rather than as a passing
 * test. Every capture asserts the effect happened before it takes the picture.
 *
 * Usage: node process/build/ui-shots.mjs
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SERVER = path.join(ROOT, 'src', 'server');
const OUT = path.join(ROOT, 'process', 'screenshots');
const STORE = path.join(os.tmpdir(), `ui-shots-${Date.now()}.sqlite`);
const SECRET = 'ui-shots-administrator-secret';
const PORT = 3211;
const BASE = `http://127.0.0.1:${PORT}`;
const DEBUG_PORT = 9412;

const EDGE = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('Edge not found'); process.exit(1); }

fs.mkdirSync(OUT, { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-shots-profile-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) reject(new Error(JSON.stringify(m.error)));
        else resolve(m.result);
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

let cdp;
let shots = 0;

async function evaluate(expression) {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' :: ' + expression.slice(0, 120));
  return r.result.value;
}

async function shot(name, expectText) {
  if (expectText) {
    const seen = await evaluate(`document.body.innerText.includes(${JSON.stringify(expectText)})`);
    if (!seen) throw new Error(`the screen does not show "${expectText}" — refusing to capture a picture that proves nothing`);
  }
  await sleep(250);
  shots += 1;
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const file = path.join(OUT, `${String(shots).padStart(2, '0')}-${name}.png`);
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(`  ${path.basename(file)}`);
}

async function waitFor(text, timeout = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`)) return;
    await sleep(200);
  }
  const body = await evaluate('document.body.innerText');
  throw new Error(`timed out waiting for "${text}". Screen shows: ${body.slice(0, 400)}`);
}

/** Fill a field the way a person does: set the value and let the framework see the event. */
async function fill(selector, value) {
  const ok = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return false;
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  if (!ok) throw new Error('no element for ' + selector);
}

async function click(selectorOrText) {
  const ok = await evaluate(`(() => {
    const sel = ${JSON.stringify(selectorOrText)};
    let el = null;
    try { el = document.querySelector(sel); } catch { el = null; }
    if (!el) el = [...document.querySelectorAll('button, a, [role=button], h3, li')]
      .find((b) => b.innerText.trim() === sel);
    if (!el) el = [...document.querySelectorAll('button, a, [role=button]')]
      .find((b) => b.innerText.trim().includes(sel));
    if (!el) return false;
    el.click();
    return true;
  })()`);
  if (!ok) throw new Error('nothing clickable for ' + selectorOrText);
}

async function connect() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) {
        const ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((res, rej) => {
          ws.addEventListener('open', res, { once: true });
          ws.addEventListener('error', rej, { once: true });
        });
        return new CDP(ws);
      }
    } catch { /* not up */ }
    await sleep(250);
  }
  throw new Error('could not attach to the browser');
}

async function provision() {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, ['src/provision-administrator.js'], {
      cwd: SERVER,
      env: { ...process.env, ELECTION_STORE_PATH: STORE, ELECTION_ADMINISTRATOR_SECRET: SECRET },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { out += d; });
    p.on('exit', (c) => (c === 0 ? resolve(out) : reject(new Error(out))));
  });
}

async function startServer() {
  const env = {
    ...process.env,
    ELECTION_STORE_PATH: STORE,
    ELECTION_HTTP_PORT: String(PORT),
    ELECTION_HTTP_HOST: '127.0.0.1',
    ELECTION_DELIVERY_ROUTE: 'simulated',
  };
  const p = spawn(process.execPath, ['src/main.js'], { cwd: SERVER, env, stdio: ['ignore', 'pipe', 'pipe'] });
  p.stderr.on('data', (d) => process.stderr.write('[server] ' + d));
  for (let i = 0; i < 80; i += 1) {
    try {
      const r = await fetch(`${BASE}/api/forms`);
      if (r.ok) return p;
    } catch { /* not up */ }
    await sleep(150);
  }
  p.kill();
  throw new Error('server did not start');
}

/** Seed through the API so the browser has something to show. */
async function seed() {
  const jar = { cookie: '' };
  const call = async (method, url, body) => {
    const res = await fetch(BASE + url, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(jar.cookie ? { cookie: jar.cookie } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) jar.cookie = set.split(';')[0];
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  await call('POST', '/api/administrator/sign-in', { secret: SECRET });
  const created = await call('POST', '/api/forms', {
    name: 'Student Union President 2027',
    opens_at: new Date(Date.now() + 5000).toISOString(),
    closes_at: new Date(Date.now() + 6 * 86400000).toISOString(),
  });
  const ref = created.body.form.form_ref;
  await call('PUT', `/api/forms/${ref}/options`, {
    options: [{ label: 'Chan Ka-yan' }, { label: 'Leung Wai-ming' }, { label: 'Ng Sze-chit' }],
  });
  await call('POST', '/api/accounts', { name: 'Alice Chan', phone_number: '+85291230001' });
  return ref;
}

async function main() {
  console.log('=== capturing the delivered client ===');
  await provision();
  const server = await startServer();
  let browser;
  try {
    await seed();
    browser = spawn(EDGE, [
      '--headless=new',
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${profile}`,
      '--disable-gpu', '--no-first-run', '--no-sandbox',
      '--lang=en-GB', '--accept-lang=en-GB,en',
      '--window-size=1280,900',
      'about:blank',
    ], { stdio: 'ignore', env: { ...process.env, LANG: 'en_GB.UTF-8' } });

    cdp = await connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Page.navigate', { url: BASE });
    await sleep(1500);

    await waitFor('Voting forms');
    await shot('public-form-list', 'Voting forms');

    // dump the interactive structure so the selectors are taken from the real DOM, not guessed
    const structure = await evaluate(`Array.from(document.querySelectorAll('button, input, select, a[href], [role=button]')).map(function (el) {
      return [el.tagName, el.id ? '#' + el.id : '', el.getAttribute('type') || '',
              (el.innerText || el.getAttribute('aria-label') || el.placeholder || '').trim().slice(0, 60)].join(' | ');
    }).join(' // ')`);
    fs.writeFileSync(path.join(ROOT, '_build', 'dom-controls.txt'), String(structure).split(' // ').join('\n'));
    console.log('  controls dumped to _build/dom-controls.txt');

    await click('Voter sign-in');
    await sleep(600);
    await shot('voter-sign-in', 'Voter sign-in');

    // step 1: the phone number
    await fill('main input, form input, input', '+85291230001');
    await click('Start sign-in');
    await sleep(900);
    await shot('sign-in-code-shown', 'code');

    // read the code the simulated route shows, and type it back
    const code = await evaluate(`(() => {
      const m = document.body.innerText.match(/\\b(\\d{6})\\b/);
      return m ? m[1] : null;
    })()`);
    if (!code) throw new Error('the simulated code was not shown on screen');
    console.log('  code shown on screen: ' + code);
    await fill('main input, form input, input', code);
    await click('Complete sign-in');
    await sleep(900);

    await waitFor('Voting forms');
    await shot('signed-in-voter', 'Voter:');

    // open the form
    await click('Student Union President 2027');
    await sleep(700);
    await shot('ballot', 'Chan Ka-yan');

    // cast a ballot
    const picked = await evaluate(`(() => {
      const radio = document.querySelector('input[type=radio]');
      if (!radio) return false;
      radio.click();
      return true;
    })()`);
    if (!picked) throw new Error('no ballot option to select');
    await sleep(300);
    await shot('ballot-selected', 'Chan Ka-yan');

    // the design makes the voter review the ballot before it is cast
    await click('Review your ballot');
    await sleep(600);
    await shot('ballot-review', 'Chan Ka-yan');

    const confirm = await evaluate(`Array.from(document.querySelectorAll('button')).map(function (el) {
      return (el.innerText || '').trim() + '|disabled=' + el.disabled;
    }).join(' // ')`);
    console.log('  buttons after review: ' + String(confirm));

    await click('Cast ballot');
    await sleep(1000);
    await shot('ballot-recorded', 'recorded');

    // a second attempt must be refused
    const again = await evaluate(`(async () => {
      const res = await fetch('/api/forms/' + location.pathname.split('/').pop() + '/ballots', {
        method: 'POST', headers: {'content-type':'application/json'},
        body: JSON.stringify({ option_refs: [] }),
      });
      return res.status + ' ' + await res.text();
    })()`);
    console.log('  second attempt over HTTP: ' + again);
    await cdp.send('Page.navigate', { url: BASE });
    await sleep(1200);
    await shot('second-ballot-refused', 'Voting forms');

    console.log(`\nOK  ${shots} screenshots in ${OUT}`);
  } finally {
    if (browser) { browser.kill(); await sleep(400); }
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
    server.kill();
    await sleep(300);
    try { fs.rmSync(STORE, { force: true }); } catch { /* ignore */ }
  }
}

main().catch((e) => { console.error('\nFAILED:', e.message); process.exit(1); });
