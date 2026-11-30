/**
 * Throwaway verification probe (runs against an in-memory DB; writes nothing).
 * Used to test claims in the round-03 demo report and the report chapters.
 */
import { openDb, closeDb, seedIfEmpty, getDb } from '../../app/server/src/db.js';
import { createApp } from '../../app/server/src/index.js';

const out = [];
const log = (...a) => { out.push(a.join(' ')); };

openDb(':memory:');
seedIfEmpty();
const app = createApp();
const server = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
const base = `http://127.0.0.1:${server.address().port}`;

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
  try { json = await res.json(); } catch { /* none */ }
  return { status: res.status, body: json };
}
async function signIn(username, password) {
  const a = await call('POST', '/api/auth/request-otp', { username, password });
  const b = await call('POST', '/api/auth/verify', { challengeId: a.body.challengeId, code: a.body.devCode });
  return b.body.token;
}
const admin = await signIn('admin', 'admin123');
const alice = await signIn('alice', 'voter123');

// ---- P1: does GET /api/admin/users hand out unmasked phone numbers?
const users = await call('GET', '/api/admin/users', undefined, admin);
log('P1 admin users list status:', users.status);
log('P1 phones returned:', JSON.stringify(users.body.users.map((u) => u.phone)));

// ---- P2: is the administrator account itself on the roll and able to vote?
const f1 = await call('GET', '/api/forms/1', undefined, admin);
log('P2 admin canVote on form 1:', f1.body.canVote, '| roll members:', (await call('GET', '/api/admin/forms/1', undefined, admin)).body.votersOnRoll);

// ---- P3: turnout denominator on the seeded closed form (3 voters + 1 admin)
const r2 = await call('GET', '/api/results/2', undefined, alice);
log('P3 results form 2: votersOnRoll =', r2.body.votersOnRoll, '| votersVoted =', r2.body.votersVoted, '| turnout =', r2.body.turnoutPercent + '%');

// ---- P4: can an administrator edit the title of a form whose status is open but whose window has lapsed?
const past = { opensAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  closesAt: new Date(Date.now() - 86400000).toISOString() };
const c = await call('POST', '/api/admin/forms', { title: 'Lapsed Window 2027', ...past }, admin);
const id = c.body.id;
await call('POST', `/api/admin/forms/${id}/options`, { label: 'Option A' }, admin);
await call('POST', `/api/admin/forms/${id}/options`, { label: 'Option B' }, admin);
const opened = await call('POST', `/api/admin/forms/${id}/open`, undefined, admin);
log('P4 open lapsed form status:', opened.status, opened.body.status);
const titleOnly = await call('PATCH', `/api/admin/forms/${id}`, { title: 'Lapsed Window 2027 (typo fixed)' }, admin);
log('P4 PATCH title only on open-but-lapsed form:', titleOnly.status, JSON.stringify(titleOnly.body));
const noteOnly = await call('PATCH', `/api/admin/forms/${id}`, { note: 'a note' }, admin);
log('P4 PATCH note only on open-but-lapsed form:', noteOnly.status, JSON.stringify(noteOnly.body));

// ---- P5: window edit on a live form — extending is allowed (03-requirements says "shorten only")
const c2 = await call('POST', '/api/admin/forms', { title: 'Live Window A', opensAt: new Date(Date.now() - 3600000).toISOString(), closesAt: new Date(Date.now() + 3600000).toISOString() }, admin);
const id2 = c2.body.id;
await call('POST', `/api/admin/forms/${id2}/options`, { label: 'Option A' }, admin);
await call('POST', `/api/admin/forms/${id2}/options`, { label: 'Option B' }, admin);
await call('POST', `/api/admin/forms/${id2}/open`, undefined, admin);
const extend = await call('PATCH', `/api/admin/forms/${id2}`, { closesAt: new Date(Date.now() + 7 * 86400000).toISOString() }, admin);
log('P5 extend an open window:', extend.status, '| new closesAt accepted:', extend.body.closesAt);
const shiftOpen = await call('PATCH', `/api/admin/forms/${id2}`, { opensAt: new Date(Date.now() - 2 * 86400000).toISOString() }, admin);
log('P5 move opens_at earlier while open:', shiftOpen.status);

// ---- P6: atomicity of ballot + roll (drop the audit table so the in-transaction audit write throws)
const ben = await signIn('ben', 'voter123');
const before = getDb().prepare('SELECT COUNT(*) AS n FROM ballots WHERE form_id = 1').get().n;
const beforeRoll = getDb().prepare("SELECT COUNT(*) AS n FROM roll WHERE form_id = 1 AND voted_at IS NOT NULL").get().n;
getDb().exec('DROP TABLE audit');
const crash = await call('POST', '/api/forms/1/vote', { optionId: 1 }, ben);
const after = getDb().prepare('SELECT COUNT(*) AS n FROM ballots WHERE form_id = 1').get().n;
const afterRoll = getDb().prepare("SELECT COUNT(*) AS n FROM roll WHERE form_id = 1 AND voted_at IS NOT NULL").get().n;
log('P6 with the in-transaction audit write failing: HTTP', crash.status, JSON.stringify(crash.body));
log('P6 ballots before/after:', before, after, '| roll voted before/after:', beforeRoll, afterRoll);

server.close();
closeDb();
console.log(out.join('\n'));
