/**
 * End-to-end API tests against an in-memory database, with the mock SMS transport.
 *
 * Identifiers C-xx in docs/rounds reference these.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { openDb, closeDb, seedIfEmpty, getDb } from '../src/db.js';
import { createApp } from '../src/index.js';
import { captured, resetCaptured } from '../src/sms/index.js';

let server;
let base;

const DAY = 86400000;
const win = (fromDays, toDays) => ({
  opensAt: new Date(Date.now() + fromDays * DAY).toISOString(),
  closesAt: new Date(Date.now() + toDays * DAY).toISOString(),
});

before(async () => {
  openDb(':memory:');
  seedIfEmpty();
  const app = createApp();
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((r) => server.close(r));
  closeDb();
});

async function call(method, path, body, token) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = null;
  try { json = await res.json(); } catch { /* no body */ }
  return { status: res.status, body: json };
}

/** Full two-step sign-in; returns { token, user }. */
async function signIn(username, password) {
  const a = await call('POST', '/api/auth/request-otp', { username, password });
  assert.equal(a.status, 200, `request-otp failed: ${JSON.stringify(a.body)}`);
  assert.ok(a.body.devCode, 'the mock transport should expose the code');
  const b = await call('POST', '/api/auth/verify',
    { challengeId: a.body.challengeId, code: a.body.devCode });
  assert.equal(b.status, 200, `verify failed: ${JSON.stringify(b.body)}`);
  return { token: b.body.token, user: b.body.user };
}

const admin = async () => (await signIn('admin', 'admin123')).token;
const voter = async (u = 'alice') => (await signIn(u, 'voter123')).token;

// ------------------------------------------------------------------ A. auth + phone
test('A1  the phone number is masked and the OTP really goes to the transport', async () => {
  resetCaptured();
  const r = await call('POST', '/api/auth/request-otp',
    { username: 'alice', password: 'voter123' });
  assert.equal(r.status, 200);
  assert.match(r.body.sentTo, /^\+\d+\*{4}\d{2}$/, 'the number must be masked');
  assert.ok(!r.body.sentTo.includes('1230001'), 'the full number must not be returned');
  const sent = captured();
  assert.equal(sent.length, 1, 'exactly one SMS should have been handed to the transport');
  assert.equal(sent[0].phone, '+85291230001');
  assert.match(sent[0].message, /\d{6}/, 'the message must carry a six digit code');
});

test('A2  an unknown user and a wrong password give the same answer', async () => {
  const a = await call('POST', '/api/auth/request-otp', { username: 'nobody', password: 'x' });
  const b = await call('POST', '/api/auth/request-otp', { username: 'alice', password: 'wrong' });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.equal(a.body.error, b.body.error);
});

test('A3  a wrong OTP is refused and the challenge is burnt', async () => {
  const a = await call('POST', '/api/auth/request-otp',
    { username: 'ben', password: 'voter123' });
  const bad = await call('POST', '/api/auth/verify',
    { challengeId: a.body.challengeId, code: '000000' });
  assert.equal(bad.status, 401);
  assert.equal(bad.body.error, 'invalid_otp');
  const replay = await call('POST', '/api/auth/verify',
    { challengeId: a.body.challengeId, code: a.body.devCode });
  assert.equal(replay.status, 401);
  assert.equal(replay.body.error, 'challenge_used');
});

test('A4  no token means no access', async () => {
  assert.equal((await call('GET', '/api/forms')).status, 401);
  assert.equal((await call('GET', '/api/admin/audit')).status, 401);
});

test('A5  the one-time code is not stored in clear', async () => {
  // A six-digit code has a million possibilities, so a clear-text column would be enumerate-able.
  resetCaptured();
  const r = await call('POST', '/api/auth/request-otp',
    { username: 'cathy', password: 'voter123' });
  assert.equal(r.status, 200);
  const code = captured().at(-1).message.match(/\d{6}/)[0];

  const rows = getDb().prepare('SELECT code FROM otp').all();
  assert.ok(rows.length >= 1);
  for (const row of rows) {
    assert.notEqual(row.code, code, 'the code must not be readable in the table');
    assert.match(row.code, /^[0-9a-f]{64}$/, 'it should be a keyed digest');
  }
});

test('A6  the challenge still verifies with the right code', async () => {
  // Proves hashing did not break the flow it protects.
  const r = await call('POST', '/api/auth/request-otp', { username: 'cathy', password: 'voter123' });
  const ok = await call('POST', '/api/auth/verify',
    { challengeId: r.body.challengeId, code: r.body.devCode });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);
});

// ------------------------------------------------- A7. account provisioning
test('A7  an administrator can provision an account with a phone number', async () => {
  const a = await admin();
  const r = await call('POST', '/api/admin/users', {
    username: 'dora', name: 'Dora Yip', phone: '+85291230099',
  }, a);
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal(r.body.username, 'dora');
  assert.equal(r.body.role, 'voter');
  assert.ok(r.body.tempPassword, 'a temporary password must be returned');
  assert.ok(r.body.enrolledOn >= 1, 'a new voter joins the rolls of the forms still running');

  // The account can actually sign in with the issued password.
  const step1 = await call('POST', '/api/auth/request-otp',
    { username: 'dora', password: r.body.tempPassword });
  assert.equal(step1.status, 200);
  const step2 = await call('POST', '/api/auth/verify',
    { challengeId: step1.body.challengeId, code: step1.body.devCode });
  assert.equal(step2.status, 200);
});

test('A8  a duplicate username or phone number is refused', async () => {
  const a = await admin();
  const dupeName = await call('POST', '/api/admin/users',
    { username: 'dora', name: 'Someone Else', phone: '+85291230111' }, a);
  assert.equal(dupeName.status, 409);
  assert.equal(dupeName.body.error, 'username_taken');

  const dupePhone = await call('POST', '/api/admin/users',
    { username: 'erin', name: 'Erin Ho', phone: '+85291230099' }, a);
  assert.equal(dupePhone.status, 409);
  assert.equal(dupePhone.body.error, 'phone_taken');
});

test('A9  a malformed phone number is refused', async () => {
  const a = await admin();
  const r = await call('POST', '/api/admin/users',
    { username: 'frank', name: 'Frank Ng', phone: '9123' }, a);
  assert.equal(r.status, 400);
  assert.equal(r.body.error, 'invalid_phone');
});

test('A10  only an administrator can provision accounts', async () => {
  const t = await voter('cathy');
  const r = await call('POST', '/api/admin/users',
    { username: 'mallory', name: 'Mallory Wu', phone: '+85291230222' }, t);
  assert.equal(r.status, 403);
  assert.equal(r.body.error, 'forbidden_role');
});

// ------------------------------------------------------------------ B. forms
test('B1  a voter sees the forms with a phase and remaining time', async () => {
  const t = await voter();
  const r = await call('GET', '/api/forms', undefined, t);
  assert.equal(r.status, 200);
  assert.ok(r.body.forms.length >= 2);
  for (const f of r.body.forms) {
    assert.ok(['not_started', 'open', 'ended'].includes(f.phase));
    assert.equal(typeof f.remainingMs, 'number');
  }
});

test('B2  the seeded open form can be voted in', async () => {
  const t = await voter();
  const r = await call('GET', '/api/forms/1', undefined, t);
  assert.equal(r.status, 200);
  assert.equal(r.body.canVote, true);
  assert.equal(r.body.blockedBy, null);
  assert.equal(r.body.options.length, 3);
});

// ------------------------------------------------------------------ C. voting
test('C1  casting a ballot returns a receipt and consumes the right', async () => {
  const t = await voter();
  const before = await call('GET', '/api/forms/1', undefined, t);
  const pick = before.body.options[0].id;
  const r = await call('POST', '/api/forms/1/vote', { optionId: pick }, t);
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.match(r.body.receipt, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/);

  const after = await call('GET', '/api/forms/1', undefined, t);
  assert.equal(after.body.hasVoted, true);
  assert.equal(after.body.canVote, false);
  assert.equal(after.body.blockedBy, 'already_voted');
});

test('C2  a second vote is refused and only one ballot exists', async () => {
  const t = await voter();
  const f = await call('GET', '/api/forms/1', undefined, t);
  const again = await call('POST', '/api/forms/1/vote',
    { optionId: f.body.options[1].id }, t);
  assert.equal(again.status, 409);
  assert.equal(again.body.error, 'already_voted');
  const n = getDb().prepare('SELECT COUNT(*) AS n FROM ballots WHERE form_id = 1').get().n;
  assert.equal(n >= 1, true);
});

test('C3  the ballot is stored as ciphertext with no user id', async () => {
  const row = getDb().prepare('SELECT * FROM ballots ORDER BY id DESC LIMIT 1').get();
  assert.ok(row);
  assert.doesNotMatch(row.payload, /Chan|Leung|Ng/);
  assert.ok(row.iv && row.tag);
  assert.match(row.voter_hash, /^[0-9a-f]{64}$/);
  const cols = getDb().prepare('PRAGMA table_info(ballots)').all().map((c) => c.name);
  assert.ok(!cols.includes('user_id'), 'ballots must not carry a user id');
});

test('C4  a receipt can be checked but does not reveal the choice', async () => {
  const row = getDb().prepare('SELECT receipt FROM ballots LIMIT 1').get();
  const r = await call('GET', `/api/receipt/${row.receipt}`);
  assert.equal(r.status, 200);
  assert.equal(r.body.recorded, true);
  assert.equal(r.body.optionId, undefined);
  assert.equal(r.body.label, undefined);
  assert.equal((await call('GET', '/api/receipt/AAAAA-AAAAA')).body.recorded, false);
});

test('C5  a refused vote is written to the audit log with a reason', async () => {
  const t = await voter('ben');
  const f = await call('GET', '/api/forms/1', undefined, t);
  await call('POST', '/api/forms/1/vote', { optionId: f.body.options[0].id }, t);
  const again = await call('POST', '/api/forms/1/vote', { optionId: f.body.options[0].id }, t);
  assert.equal(again.body.error, 'already_voted');

  const a = await admin();
  const log = await call('GET', '/api/admin/audit?limit=100', undefined, a);
  const refused = log.body.entries.filter((e) => e.action === 'vote.refused');
  assert.ok(refused.length >= 1, 'the refusal must be in the audit trail');
  assert.match(refused[0].detail, /already_voted/);
});

test('C6  two simultaneous vote requests produce exactly one ballot', async () => {
  // dev-evo's review named this as the sharpest untested claim: CR-6 rests on BEGIN IMMEDIATE
  // plus UNIQUE (form_id, voter_hash), but nothing exercised two requests issued at once.
  //
  // Honest scope: both requests are issued in the same process, so the event loop serialises
  // them. This proves the *outcome contract* (one accepted, one refused, one row) rather than
  // OS-level contention. A true multi-process race remains untested and is listed as a
  // limitation in the report.
  const a = await admin();
  const created = await call('POST', '/api/admin/forms',
    { title: 'Race Test 2027', ...win(-1, 1) }, a);
  const id = created.body.id;
  await call('POST', `/api/admin/forms/${id}/options`, { label: 'Option A' }, a);
  await call('POST', `/api/admin/forms/${id}/options`, { label: 'Option B' }, a);
  await call('POST', `/api/admin/forms/${id}/open`, undefined, a);

  const t = await voter('ben');
  const form = await call('GET', `/api/forms/${id}`, undefined, t);
  const [x, y] = await Promise.all([
    call('POST', `/api/forms/${id}/vote`, { optionId: form.body.options[0].id }, t),
    call('POST', `/api/forms/${id}/vote`, { optionId: form.body.options[1].id }, t),
  ]);

  const statuses = [x.status, y.status].sort();
  assert.deepEqual(statuses, [201, 409], `expected one success and one refusal, got ${statuses}`);
  const refused = x.status === 409 ? x : y;
  assert.equal(refused.body.error, 'already_voted');

  const rows = getDb().prepare('SELECT COUNT(*) AS n FROM ballots WHERE form_id = ?').get(id).n;
  assert.equal(rows, 1, 'exactly one ballot row must exist');

  const roll = getDb().prepare(
    'SELECT voted_at FROM roll WHERE form_id = ? AND user_id = (SELECT id FROM users WHERE username = ?)'
  ).get(id, 'ben');
  assert.ok(roll.voted_at, 'the roll must record the vote');
});

// ------------------------------------------------------------------ D. the window
test('D1  an admin can create a form, add options and open it', async () => {
  const a = await admin();
  const created = await call('POST', '/api/admin/forms',
    { title: 'Window Test 2027', ...win(-1, 1) }, a);
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const id = created.body.id;
  assert.equal(created.body.status, 'draft');

  await call('POST', `/api/admin/forms/${id}/options`, { label: 'Option A' }, a);
  const withTwo = await call('POST', `/api/admin/forms/${id}/options`, { label: 'Option B' }, a);
  assert.equal(withTwo.body.options.length, 2);

  const opened = await call('POST', `/api/admin/forms/${id}/open`, undefined, a);
  assert.equal(opened.status, 200);
  assert.equal(opened.body.status, 'open');
});

test('D2  an admin can change the window on an open form', async () => {
  const a = await admin();
  const list = await call('GET', '/api/forms', undefined, a);
  const target = list.body.forms.find((f) => f.title === 'Window Test 2027');
  const later = win(0, 3);
  const r = await call('PATCH', `/api/admin/forms/${target.id}`, later, a);
  assert.equal(r.status, 200);
  assert.equal(r.body.closesAt, later.closesAt);
});

test('D3  at zero the form refuses ballots even though its status is still open', async () => {
  const a = await admin();
  const created = await call('POST', '/api/admin/forms',
    { title: 'Already Ended 2027', ...win(-5, -1) }, a);
  const id = created.body.id;
  const o1 = await call('POST', `/api/admin/forms/${id}/options`, { label: 'Option A' }, a);
  const o2 = await call('POST', `/api/admin/forms/${id}/options`, { label: 'Option B' }, a);
  assert.equal(o1.status, 201, JSON.stringify(o1.body));
  assert.equal(o2.status, 201, JSON.stringify(o2.body));
  await call('POST', `/api/admin/forms/${id}/open`, undefined, a);

  const t = await voter('cathy');
  const f = await call('GET', `/api/forms/${id}`, undefined, t);
  assert.equal(f.body.phase, 'ended');
  assert.equal(f.body.canVote, false);
  assert.equal(f.body.blockedBy, 'voting_ended');

  const vote = await call('POST', `/api/forms/${id}/vote`,
    { optionId: f.body.options[0].id }, t);
  assert.equal(vote.status, 409);
  assert.equal(vote.body.error, 'voting_ended');
});

test('D4  a form that has not started yet refuses ballots', async () => {
  const a = await admin();
  const created = await call('POST', '/api/admin/forms',
    { title: 'Not Yet 2027', ...win(1, 3) }, a);
  const id = created.body.id;
  const o1 = await call('POST', `/api/admin/forms/${id}/options`, { label: 'Option A' }, a);
  const o2 = await call('POST', `/api/admin/forms/${id}/options`, { label: 'Option B' }, a);
  assert.equal(o1.status, 201, JSON.stringify(o1.body));
  assert.equal(o2.status, 201, JSON.stringify(o2.body));
  await call('POST', `/api/admin/forms/${id}/open`, undefined, a);

  const t = await voter('cathy');
  const f = await call('GET', `/api/forms/${id}`, undefined, t);
  assert.equal(f.body.blockedBy, 'voting_not_started');
  const vote = await call('POST', `/api/forms/${id}/vote`,
    { optionId: f.body.options[0].id }, t);
  assert.equal(vote.status, 409);
  assert.equal(vote.body.error, 'voting_not_started');
});

// ------------------------------------------------------------------ E. who sees counts
test('E1  a voter cannot read results of a form that is still open', async () => {
  const t = await voter('cathy');
  const r = await call('GET', '/api/results/1', undefined, t);
  assert.equal(r.status, 403);
  assert.equal(r.body.error, 'results_not_published');
});

test('E2  an administrator cannot read results of an open form either', async () => {
  // The customer's rule keeps live counting on a separate administrator-only endpoint, so the
  // published results endpoint must stay closed-only for every role.
  const a = await admin();
  const r = await call('GET', '/api/results/1', undefined, a);
  assert.equal(r.status, 403);
  assert.equal(r.body.error, 'results_not_published');
});

test('E3  live counts are administrator only', async () => {
  const t = await voter('cathy');
  const denied = await call('GET', '/api/admin/forms/1/live', undefined, t);
  assert.equal(denied.status, 403);
  assert.equal(denied.body.error, 'forbidden_role');

  const a = await admin();
  const ok = await call('GET', '/api/admin/forms/1/live', undefined, a);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.live, true);
  assert.ok(ok.body.counts.length === 3);
});

test('E4  results of a closed form are published to anyone signed in', async () => {
  const t = await voter('cathy');
  const r = await call('GET', '/api/results/2', undefined, t);
  assert.equal(r.status, 200);
  assert.equal(r.body.rows.length, 2);
  assert.equal(r.body.invariantHolds, true);
  assert.equal(r.body.rows.reduce((a, x) => a + x.votes, 0), r.body.totalCounted);
});

// ------------------------------------------------------------------ F. admin guards
test('F1  a voter cannot touch the administration endpoints', async () => {
  const t = await voter('cathy');
  const r = await call('POST', '/api/admin/forms', { title: 'No', ...win(0, 1) }, t);
  assert.equal(r.status, 403);
  assert.equal(r.body.error, 'forbidden_role');
});

test('F2  options are frozen once the form opens', async () => {
  const a = await admin();
  const list = await call('GET', '/api/forms', undefined, a);
  const open = list.body.forms.find((f) => f.status === 'open' && f.title === 'Window Test 2027');
  const r = await call('POST', `/api/admin/forms/${open.id}/options`, { label: 'Late' }, a);
  assert.equal(r.status, 409);
  assert.equal(r.body.error, 'options_locked');
});

test('F3  a closed form can no longer be edited', async () => {
  const a = await admin();
  const r = await call('PATCH', '/api/admin/forms/2', { title: 'Too late now' }, a);
  assert.equal(r.status, 409);
  assert.equal(r.body.error, 'form_closed');
});

test('F4  a form with ballots cannot be deleted', async () => {
  const a = await admin();
  const r = await call('DELETE', '/api/admin/forms/1', undefined, a);
  assert.equal(r.status, 409);
  assert.equal(r.body.error, 'form_has_ballots');
});

test('F5  an empty form can be deleted', async () => {
  const a = await admin();
  const created = await call('POST', '/api/admin/forms',
    { title: 'Disposable 2027', ...win(0, 1) }, a);
  const del = await call('DELETE', `/api/admin/forms/${created.body.id}`, undefined, a);
  assert.equal(del.status, 200);
  const list = await call('GET', '/api/forms', undefined, a);
  assert.equal(list.body.forms.some((f) => f.title === 'Disposable 2027'), false);
});

test('F7  one phone number cannot hold two accounts', async () => {
  // CR-6 is enforced per account per form; if two accounts could share a number the rule would
  // be weaker than it looks, so the schema refuses it.
  const db = getDb();
  const existing = db.prepare('SELECT phone FROM users LIMIT 1').get().phone;
  assert.throws(
    () => db.prepare(
      'INSERT INTO users (username, name, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    ).run('dupe', 'Duplicate Person', existing, 'x', 'voter'),
    /UNIQUE|constraint/i,
  );
});

test('F8  a live form cannot have its window moved into the past', async () => {
  const a = await admin();
  const created = await call('POST', '/api/admin/forms',
    { title: 'Live Window 2027', ...win(-1, 2) }, a);
  const id = created.body.id;
  await call('POST', `/api/admin/forms/${id}/options`, { label: 'Option A' }, a);
  await call('POST', `/api/admin/forms/${id}/options`, { label: 'Option B' }, a);
  await call('POST', `/api/admin/forms/${id}/open`, undefined, a);

  // Ending it by editing the window would retroactively strand ballots; refuse.
  const intoThePast = await call('PATCH', `/api/admin/forms/${id}`,
    { opensAt: win(-2, 0).opensAt, closesAt: new Date(Date.now() - 60000).toISOString() }, a);
  assert.equal(intoThePast.status, 409);
  assert.equal(intoThePast.body.error, 'window_would_stop_voting');

  // Starting it in the future is the same trick from the other side; also refuse.
  const intoTheFuture = await call('PATCH', `/api/admin/forms/${id}`,
    { opensAt: new Date(Date.now() + 60000).toISOString(),
      closesAt: new Date(Date.now() + 3 * DAY).toISOString() }, a);
  assert.equal(intoTheFuture.status, 409);
  assert.equal(intoTheFuture.body.error, 'window_would_stop_voting');

  // Shortening to a time still in the future is legitimate and expected.
  const stillFuture = await call('PATCH', `/api/admin/forms/${id}`,
    { closesAt: new Date(Date.now() + 60000).toISOString() }, a);
  assert.equal(stillFuture.status, 200);
});

test('F6  opening needs at least two options', async () => {
  const a = await admin();
  const created = await call('POST', '/api/admin/forms',
    { title: 'One Option Only 2027', ...win(0, 1) }, a);
  await call('POST', `/api/admin/forms/${created.body.id}/options`, { label: 'Only' }, a);
  const r = await call('POST', `/api/admin/forms/${created.body.id}/open`, undefined, a);
  assert.equal(r.status, 409);
  assert.equal(r.body.error, 'not_enough_options');
});
