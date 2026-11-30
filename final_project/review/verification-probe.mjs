/**
 * Verification probe for the review of rounds 1–3.
 *
 * This is evidence, not a test: it reproduces the API-level checks the review pack refers to.
 * It runs against an in-memory SQLite database (nothing on disk is created or changed), starts
 * the real Express app on a random port, and prints one line per check.
 *
 * Run from the repository root:
 *   node final_project/review/verification-probe.mjs
 *
 * Checks:
 *   P1  GET /api/admin/users returns phone numbers in full ("masked before leaving the process"
 *       is claimed in report/src/05-architecture.md:16)
 *   P2  the administrator account is on the roll and can vote
 *   P3  the published turnout denominator includes the administrator account
 *   P4  a title-only PATCH on an open form whose window has lapsed is refused with
 *       window_would_stop_voting (the report says only window edits that would stop voting are refused)
 *   P5  an open window can be extended and its opens_at moved earlier (03-requirements.md:30 says
 *       "shorten an open window only to a future time")
 *   P6  one transaction: with the in-transaction audit write made to fail, the ballot insert and
 *       the roll update both roll back (04-design.md:27)
 */
import { openDb, closeDb, seedIfEmpty, getDb } from '../../app/server/src/db.js';
import { createApp } from '../../app/server/src/index.js';

const lines = [];
const log = (...a) => lines.push(a.join(' '));

openDb(':memory:');
seedIfEmpty();
const app = createApp();
const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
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
  try { json = await res.json(); } catch { /* empty body */ }
  return { status: res.status, body: json };
}

async function signIn(username, password) {
  const a = await call('POST', '/api/auth/request-otp', { username, password });
  const b = await call('POST', '/api/auth/verify',
    { challengeId: a.body.challengeId, code: a.body.devCode });
  return b.body.token;
}

const admin = await signIn('admin', 'admin123');
const alice = await signIn('alice', 'voter123');

/* P1 */
const users = await call('GET', '/api/admin/users', undefined, admin);
log('P1 GET /api/admin/users ->', users.status);
log('P1 phones returned:', JSON.stringify(users.body.users.map((u) => u.phone)));

/* P2 */
const f1AsAdmin = await call('GET', '/api/forms/1', undefined, admin);
const f1Detail = await call('GET', '/api/admin/forms/1', undefined, admin);
log('P2 admin canVote on form 1:', f1AsAdmin.body.canVote,
  '| votersOnRoll:', f1Detail.body.votersOnRoll);

/* P3 */
const r2 = await call('GET', '/api/results/2', undefined, alice);
log('P3 results form 2: votersOnRoll =', r2.body.votersOnRoll,
  '| votersVoted =', r2.body.votersVoted, '| turnout =', r2.body.turnoutPercent + '%');

/* P4 */
const past = {
  opensAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  closesAt: new Date(Date.now() - 86400000).toISOString(),
};
const created = await call('POST', '/api/admin/forms', { title: 'Lapsed Window 2027', ...past }, admin);
const lapsedId = created.body.id;
await call('POST', `/api/admin/forms/${lapsedId}/options`, { label: 'Option A' }, admin);
await call('POST', `/api/admin/forms/${lapsedId}/options`, { label: 'Option B' }, admin);
await call('POST', `/api/admin/forms/${lapsedId}/open`, undefined, admin);
const titleOnly = await call('PATCH', `/api/admin/forms/${lapsedId}`,
  { title: 'Lapsed Window 2027 (typo fixed)' }, admin);
const noteOnly = await call('PATCH', `/api/admin/forms/${lapsedId}`, { note: 'a note' }, admin);
log('P4 PATCH title only on an open form whose window has lapsed:',
  titleOnly.status, JSON.stringify(titleOnly.body));
log('P4 PATCH note only on the same form:', noteOnly.status, JSON.stringify(noteOnly.body));

/* P5 */
const live = await call('POST', '/api/admin/forms', {
  title: 'Live Window A',
  opensAt: new Date(Date.now() - 3600000).toISOString(),
  closesAt: new Date(Date.now() + 3600000).toISOString(),
}, admin);
const liveId = live.body.id;
await call('POST', `/api/admin/forms/${liveId}/options`, { label: 'Option A' }, admin);
await call('POST', `/api/admin/forms/${liveId}/options`, { label: 'Option B' }, admin);
await call('POST', `/api/admin/forms/${liveId}/open`, undefined, admin);
const extend = await call('PATCH', `/api/admin/forms/${liveId}`,
  { closesAt: new Date(Date.now() + 7 * 86400000).toISOString() }, admin);
const earlier = await call('PATCH', `/api/admin/forms/${liveId}`,
  { opensAt: new Date(Date.now() - 2 * 86400000).toISOString() }, admin);
log('P5 extend an open window:', extend.status, '| closesAt =', extend.body.closesAt);
log('P5 move opens_at earlier while open:', earlier.status);

/* P6 — make the in-transaction audit write fail, then attempt a ballot.
 * Called through the service, not HTTP, so the expected failure does not spill error logging
 * into the probe output. */
import { castBallot } from '../../app/server/src/services/voteService.js';

const ben = getDb().prepare("SELECT * FROM users WHERE username = 'ben'").get();
const before = getDb().prepare('SELECT COUNT(*) AS n FROM ballots WHERE form_id = 1').get().n;
const beforeRoll = getDb()
  .prepare("SELECT COUNT(*) AS n FROM roll WHERE form_id = 1 AND voted_at IS NOT NULL").get().n;
getDb().exec('DROP TABLE audit');
let thrown = null;
try { castBallot(ben, 1, 1); } catch (err) { thrown = `${err.name}: ${err.message}`; }
const after = getDb().prepare('SELECT COUNT(*) AS n FROM ballots WHERE form_id = 1').get().n;
const afterRoll = getDb()
  .prepare("SELECT COUNT(*) AS n FROM roll WHERE form_id = 1 AND voted_at IS NOT NULL").get().n;
log('P6 in-transaction audit write fails -> castBallot threw:', thrown);
log('P6 ballots before/after:', before, after,
  '| roll rows with voted_at before/after:', beforeRoll, afterRoll);

server.close();
closeDb();
console.log(lines.join('\n'));
