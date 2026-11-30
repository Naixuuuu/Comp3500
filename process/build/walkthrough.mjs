/**
 * Live walkthrough of the delivered server.
 *
 * Provsions an administrator, starts the real process, and drives the whole voter journey over HTTP.
 * This is the prototype demonstration: every line below is a real request to the real server.
 *
 * Usage: node _build/walkthrough.mjs
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', 'src', 'server');
const STORE = path.join(os.tmpdir(), `walkthrough-${Date.now()}.sqlite`);
const SECRET = 'walkthrough-administrator-secret';
const PORT = 3187;
const BASE = `http://127.0.0.1:${PORT}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let step = 0;

function show(label, value) {
  step += 1;
  console.log(`\n[${String(step).padStart(2, '0')}] ${label}`);
  if (value !== undefined) console.log('     ' + JSON.stringify(value));
}

/** A cookie jar: one session per browser, which is what ADR-7 fixes. */
function jar() {
  let cookie = '';
  return {
    async call(method, url, body) {
      const res = await fetch(BASE + url, {
        method,
        headers: {
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
          ...(cookie ? { cookie } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const set = res.headers.get('set-cookie');
      if (set) cookie = set.split(';')[0];
      let json = null;
      try { json = await res.json(); } catch { /* empty */ }
      return { status: res.status, body: json };
    },
  };
}

const administrator = jar();
const voter = jar();

async function provision() {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, ['src/provision-administrator.js'], {
      cwd: ROOT,
      env: { ...process.env, ELECTION_STORE_PATH: STORE, ELECTION_ADMINISTRATOR_SECRET: SECRET },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { out += d; });
    p.on('exit', (code) => (code === 0 ? resolve(out.trim()) : reject(new Error(out))));
  });
}

async function start() {
  const p = spawn(process.execPath, ['src/main.js'], {
    cwd: ROOT,
    env: {
      ...process.env,
      ELECTION_STORE_PATH: STORE,
      ELECTION_HTTP_PORT: String(PORT),
      ELECTION_HTTP_HOST: '127.0.0.1',
      ELECTION_DELIVERY_ROUTE: 'simulated',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  p.stderr.on('data', (d) => process.stderr.write('[server stderr] ' + d));
  p.stdout.on('data', (d) => process.stderr.write('[server] ' + d));
  for (let i = 0; i < 60; i += 1) {
    try {
      const r = await fetch(`${BASE}/api/forms`);
      if (r.ok) return p;
    } catch { /* not up yet */ }
    await sleep(150);
  }
  p.kill();
  throw new Error('server did not start');
}

const iso = (offsetMs) => new Date(Date.now() + offsetMs).toISOString();

async function main() {
  console.log('=== COMP 3500SEF voting system — live prototype walkthrough ===');
  console.log(`store: ${STORE}`);

  const provOut = await provision();
  show('administrator provisioned out of band', provOut.split('\n').slice(-1)[0]);

  const server = await start();
  try {
    show('server started, form list is empty', (await administrator.call('GET', '/api/forms')).body);

    // ---------------------------------------------------------------- administrator journey
    const signIn = await administrator.call('POST', '/api/administrator/sign-in', { secret: SECRET });
    show('administrator signs in', { status: signIn.status, body: signIn.body });

    const wrong = await jar().call('POST', '/api/administrator/sign-in', { secret: 'not-the-secret' });
    show('a wrong secret is refused', { status: wrong.status, body: wrong.body });

    const created = await administrator.call('POST', '/api/forms', {
      name: 'Student Union President 2027',
      opens_at: iso(4000),
      closes_at: iso(6 * 86400_000),
    });
    show('a voting form is created', { status: created.status, body: created.body });

    const formRef = created.body.form.form_ref;
    const options = await administrator.call('PUT', `/api/forms/${formRef}/options`, {
      options: [{ label: 'Chan Ka-yan' }, { label: 'Leung Wai-ming' }, { label: 'Ng Sze-chit' }],
    });
    show('three options are set while the form is still before opening', {
      status: options.status,
      phase: options.body.form?.phase,
      option_refs: (options.body.form?.options || []).map((o) => o.option_ref),
    });

    const account = await administrator.call('POST', '/api/accounts', {
      name: 'Alice Chan', phone_number: '+85291230001',
    });
    show('a voter account is created (no account reference returned)', { status: account.status, body: account.body });

    const duplicate = await administrator.call('POST', '/api/accounts', {
      name: 'Someone Else', phone_number: '+85291230001',
    });
    show('the same phone number cannot hold a second account', { status: duplicate.status, body: duplicate.body });

    console.log('\n     (waiting for the opening instant…)');
    await sleep(4500);

    // ---------------------------------------------------------------- voter journey
    const start = await voter.call('POST', '/api/voter/sign-in/start', { phone_number: '+85291230001' });
    show('voter starts sign-in; the simulated route shows the code', {
      status: start.status,
      masked_phone: start.body.masked_phone,
      sign_in_code: start.body.sign_in_code,
    });

    const complete = await voter.call('POST', '/api/voter/sign-in/complete', { code: start.body.sign_in_code });
    show('voter completes sign-in', { status: complete.status, body: complete.body });

    const view = await voter.call('GET', `/api/forms/${formRef}`);
    show('the voter sees the form and its options', {
      status: view.status,
      phase: view.body.phase,
      remaining_ms: view.body.remaining_ms,
      options: (view.body.form.options || []).length,
    });

    const optionRef = view.body.form.options[0].option_ref;
    const cast = await voter.call('POST', `/api/forms/${formRef}/ballots`, { option_refs: [optionRef] });
    show('the voter casts a ballot', { status: cast.status, body: cast.body });

    const again = await voter.call('POST', `/api/forms/${formRef}/ballots`, { option_refs: [optionRef] });
    show('a second ballot is refused', { status: again.status, body: again.body });

    const two = await jar().call('GET', `/api/forms/${formRef}/final-count`);
    show('an unsigned requester cannot read the final count', { status: two.status, body: two.body });

    const live = await administrator.call('GET', `/api/forms/${formRef}/live-count`);
    show('the administrator reads the live count', { status: live.status, body: live.body });

    const finalWhileOpen = await voter.call('GET', `/api/forms/${formRef}/final-count`);
    show('the final count is not available while the form is open', { status: finalWhileOpen.status, body: finalWhileOpen.body });

    // closing time moved into the past, then the final count is published
    const closetime = await administrator.call('PUT', `/api/forms/${formRef}/closing-time`, {
      closes_at: iso(-1000),
    });
    show('the administrator moves the closing time into the past', { status: closetime.status, body: closetime.body });

    const afterClose = await voter.call('POST', `/api/forms/${formRef}/ballots`, { option_refs: [optionRef] });
    show('after the closing time no ballot is accepted', { status: afterClose.status, body: afterClose.body });

    const final = await voter.call('GET', `/api/forms/${formRef}/final-count`);
    show('any signed-in account now sees the final count', { status: final.status, body: final.body });

    const withBallots = await administrator.call('DELETE', `/api/forms/${formRef}`);
    show('a form holding a ballot cannot be deleted', { status: withBallots.status, body: withBallots.body });

    // ---------------------------------------------------------------- store inspection
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(STORE, { readOnly: true });
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map((r) => r.name);
    show('tables in the delivered store', tables);
    const ballots = db.prepare('SELECT * FROM recorded_ballot').all();
    show('the recorded ballot, with no voter identifier', ballots);
    const rights = db.prepare('SELECT * FROM ballot_right').all();
    show('the who-voted record, with no ballot reference', rights);
    const rowidProbe = db.prepare("SELECT name, wr FROM pragma_table_list WHERE name IN ('recorded_ballot','ballot_right')").all();
    show('both privacy-sensitive records are WITHOUT ROWID (no implicit ordinal)', rowidProbe);
    db.close();

    console.log('\n=== walkthrough complete ===');
  } finally {
    server.kill();
    await sleep(300);
    try { fs.rmSync(STORE, { force: true }); } catch { /* ignore */ }
  }
}

main().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
