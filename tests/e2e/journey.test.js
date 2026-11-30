/**
 * End-to-end journey — the system is usable at all.
 *
 * One real process (`node src/main.js`), provisioned out of band, driven over HTTP exactly as a
 * browser would be: the administrator journey (sign in, create a form with options, create an
 * account), the voter journey (sign in with the simulated code, view the form, cast a ballot), the
 * closed phase (move the closing time into the past, read the final count), the protections
 * (duplicate ballot, undeletable form) and the stored-record inspection.
 *
 * This test exists because a green unit/integration suite can still leave the system unusable: the
 * delivered server returned 500 on `POST /api/voter/sign-in/start` when a route stopped passing the
 * session reference to its operation, and a single end-to-end run over the real process is the check
 * that answers "can a person use this at all?". It fails on any step that is not the documented
 * outcome — it asserts, it does not narrate.
 *
 * Adapted from the live prototype walkthrough (`_build/walkthrough.mjs`), which was outside the
 * repository and therefore not evidence.
 */

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { Client, expectRefusal, expectSuccess } from '../helpers/http.js';
import { delay, freeLoopbackPort, startServerProcess } from '../helpers/process-server.js';
import {
  castBallot,
  completeVoterSignIn,
  createAccount,
  createVotingForm,
  instantText,
  setOptions,
  signInAdministrator,
  startVoterSignIn,
} from '../helpers/seed.js';
import { ballotCountFromStore, hasImplicitRowid, rowsOf, tableNames, withStore } from '../helpers/store.js';
import { provisionAdministrator } from '../helpers/system.js';

const SECRET = 'journey-administrator-secret';

test('journey: a whole election is usable over HTTP, from provisioning to the final count', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'election-journey-'));
  const storePath = join(directory, 'store.sqlite');
  provisionAdministrator(storePath, SECRET);
  const port = await freeLoopbackPort();
  const server = await startServerProcess({ storePath, port });
  // The seed helpers need a context-like view of the running process: an HTTP client factory, the
  // real clock (this is the release composition) and the administrator secret.
  const context = {
    baseUrl: server.baseUrl,
    client: () => new Client(server.baseUrl),
    clock: { read: () => Date.now() },
    adminSecret: SECRET,
    storePath,
  };

  try {
    // --- the interface answers before anything exists ---------------------------------------
    const empty = expectSuccess(await context.client().get('/api/forms'), 200);
    assert.deepEqual(empty.body, { forms: [] });

    // --- administrator journey --------------------------------------------------------------
    const admin = context.client();
    await signInAdministrator(admin, SECRET);
    expectRefusal(
      await context.client().post('/api/administrator/sign-in', { secret: 'not-the-secret' }),
      'wrong_credentials',
    );

    const now = Date.now();
    const form = await createVotingForm(admin, {
      name: 'Student Union President 2027',
      opensAt: now + 3000,
      closesAt: now + 3_600_000,
    });
    const withOptions = await setOptions(admin, form.form_ref, ['Chan Ka-yan', 'Leung Wai-ming', 'Ng Sze-chit']);
    assert.equal(withOptions.options.length, 3);
    assert.equal(withOptions.phase, 'not_open');

    const phoneNumber = '+85291230001';
    const account = await createAccount(admin, 'Alice Chan', phoneNumber);
    assert.equal(account.masked_phone, '**********01');
    expectRefusal(
      await admin.post('/api/accounts', { name: 'Someone Else', phone_number: phoneNumber }),
      'phone_taken',
    );

    // --- the opening instant, on the real clock ---------------------------------------------
    await delay(3300);
    const opened = expectSuccess(await context.client().get(`/api/forms/${form.form_ref}`), 200).body.form;
    assert.equal(opened.phase, 'open');
    assert.equal(typeof opened.remaining_ms, 'number');
    assert.ok(opened.remaining_ms > 0);

    // --- voter journey (this is the step the route-wiring defect broke) ---------------------
    const voter = context.client();
    const started = await voter.post('/api/voter/sign-in/start', { phone_number: phoneNumber });
    expectSuccess(started, 200);
    assert.match(started.body.sign_in_code, /^\d{6}$/);
    assert.equal(started.body.masked_phone, '**********01');

    const stateAfterStart = expectSuccess(await voter.get('/api/sign-in-state'), 200).body;
    assert.equal(stateAfterStart.voter.state, 'started');
    assert.equal(stateAfterStart.pending_code, started.body.sign_in_code);

    await completeVoterSignIn(voter, started.body.sign_in_code);
    const stateAfterComplete = expectSuccess(await voter.get('/api/sign-in-state'), 200).body;
    assert.equal(stateAfterComplete.voter.state, 'completed');
    assert.equal(stateAfterComplete.pending_code, null);

    const view = expectSuccess(await voter.get(`/api/forms/${form.form_ref}`), 200).body.form;
    assert.equal(view.options.length, 3);
    const optionRef = view.options[0].option_ref;
    const cast = await castBallot(voter, form.form_ref, [optionRef]);
    expectSuccess(cast, 201);
    assert.deepEqual(cast.body, { recorded: true });
    expectRefusal(await castBallot(voter, form.form_ref, [optionRef]), 'already_voted');

    // --- counts and phase -------------------------------------------------------------------
    const live = expectSuccess(await admin.get(`/api/forms/${form.form_ref}/live-count`), 200).body;
    assert.equal(live.count_available, true);
    const liveByOption = new Map(live.counts.map((row) => [row.option_ref, row.count]));
    assert.equal(liveByOption.get(optionRef), 1);
    expectRefusal(await context.client().get(`/api/forms/${form.form_ref}/final-count`), 'not_signed_in');
    expectRefusal(await voter.get(`/api/forms/${form.form_ref}/final-count`), 'final_count_not_available');

    // --- close the form by moving its closing time into the past ----------------------------
    expectSuccess(
      await admin.put(`/api/forms/${form.form_ref}/closing-time`, { closes_at: instantText(Date.now() - 1000) }),
      200,
    );
    expectRefusal(await castBallot(voter, form.form_ref, [view.options[1].option_ref]), 'form_closed');
    const final = expectSuccess(await voter.get(`/api/forms/${form.form_ref}/final-count`), 200).body;
    assert.equal(final.phase, 'closed');
    const finalByOption = new Map(final.counts.map((row) => [row.option_ref, row.count]));
    assert.equal(finalByOption.get(optionRef), 1);

    // --- the protections and the administrative reads --------------------------------------
    expectRefusal(await admin.delete(`/api/forms/${form.form_ref}`), 'form_has_ballots');
    expectSuccess(await admin.get('/api/failed-sign-ins'), 200);
    expectRefusal(
      await context.client().post('/api/failed-sign-ins/0123456789abcdef0123456789abcdef/reissue'),
      'not_administrator',
    );

    // --- stored records: the ballot is one, unlinkable, and there is no implicit ordinal ----
    const stored = withStore(storePath, (database) => ({
      tables: tableNames(database).sort(),
      ballots: ballotCountFromStore(database, form.form_ref),
      rights: rowsOf(database, 'ballot_right').length,
      ballotRowid: hasImplicitRowid(database, 'recorded_ballot'),
      rightRowid: hasImplicitRowid(database, 'ballot_right'),
    }));
    assert.equal(stored.ballots, 1);
    assert.equal(stored.rights, 1);
    assert.equal(stored.ballotRowid, false);
    assert.equal(stored.rightRowid, false);
    assert.ok(stored.tables.includes('recorded_ballot'));

    // No response in the whole journey may have been a 5xx: a system fault is never a documented
    // outcome, and a 500 anywhere means the system is not usable even if a later step recovered.
    for (const response of [...admin.history, ...voter.history]) {
      assert.ok(response.status < 500, `a journey step returned ${response.status}: ${response.text}`);
    }
  } finally {
    await server.stop();
    rmSync(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});
