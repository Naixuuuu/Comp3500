/**
 * TST-6 — a recorded ballot survives a stop and start and remains after closing (CR-3; AC-6.1,
 * AC-6.2).
 *
 * AC-6.1 says "the system is stopped and started again". The first test uses a **real process**
 * stop/start of the delivered `src/main.js` command (C-12), not an in-process reconstruction: the
 * committed record must survive the process, which is the claim the criterion makes.
 *
 * AC-6.2 is the closing-instant half and uses the controlled clock (A-1); the release command used
 * for the restart cannot have a clock injected, so the two halves use the arrangement each needs.
 */

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { Client, expectSuccess } from '../helpers/http.js';
import { delay, freeLoopbackPort, startServerProcess } from '../helpers/process-server.js';
import {
  castBallot,
  completeVoterSignIn,
  createVotingForm,
  setOptions,
  signInAdministrator,
  startVoterSignIn,
} from '../helpers/seed.js';
import { withStore } from '../helpers/store.js';
import { provisionAdministrator, withSystem } from '../helpers/system.js';

function ballotRows(storePath) {
  return withStore(storePath, (database) => database.prepare('SELECT * FROM recorded_ballot').all());
}

function rightsRows(storePath) {
  return withStore(storePath, (database) => database.prepare('SELECT * FROM ballot_right').all());
}

test('TST-6/AC-6.1: a recorded ballot survives a real process stop and start', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'election-restart-'));
  const storePath = join(directory, 'store.sqlite');
  provisionAdministrator(storePath);

  let formRef;
  let optionRef;
  let firstRunBallots;
  const firstPort = await freeLoopbackPort();
  const first = await startServerProcess({ storePath, port: firstPort });
  try {
    const admin = new Client(first.baseUrl);
    await signInAdministrator(admin);
    const now = Date.now();
    // The options can only be set before the opening instant, and the release command's clock is
    // the system clock, so the form opens a couple of seconds after it is created.
    const form = await createVotingForm(admin, {
      name: 'Restart form',
      opensAt: now + 2000,
      closesAt: now + 3_600_000,
    });
    formRef = form.form_ref;
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    optionRef = withOptions.options[0].option_ref;
    await admin.post('/api/accounts', { name: 'Voter One', phone_number: '+852 9000 0601' });
    await delay(2200);
    const voter = new Client(first.baseUrl);
    const started = await startVoterSignIn(voter, '+852 9000 0601');
    await completeVoterSignIn(voter, started.sign_in_code);
    expectSuccess(await castBallot(voter, form.form_ref, [optionRef]), 201);
    firstRunBallots = ballotRows(storePath);
    assert.equal(firstRunBallots.length, 1, 'one ballot is recorded before the stop');
    assert.equal(rightsRows(storePath).length, 1);
  } finally {
    await first.stop();
  }

  // The record is on disk after the process stopped.
  assert.deepEqual(ballotRows(storePath), firstRunBallots, 'the ballot must be on disk after the process stopped');

  const secondPort = await freeLoopbackPort();
  const second = await startServerProcess({ storePath, port: secondPort });
  try {
    const admin = new Client(second.baseUrl);
    await signInAdministrator(admin);
    const live = expectSuccess(await admin.get(`/api/forms/${formRef}/live-count`), 200).body;
    assert.equal(live.count_available, true);
    const byOption = new Map(live.counts.map((row) => [row.option_ref, row.count]));
    assert.equal(byOption.get(optionRef), 1, 'the restart must preserve the per-option count');
    assert.deepEqual(ballotRows(storePath), firstRunBallots, 'the ballot rows must be unchanged by the restart');
    assert.equal(rightsRows(storePath).length, 1, 'the who-voted row must be unchanged by the restart');
  } finally {
    await second.stop();
    rmSync(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});

test('TST-6/AC-6.2: a recorded ballot remains after the closing time', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const opensAt = now + 60_000;
    const closesAt = now + 120_000;
    const adminClient = context.client();
    await signInAdministrator(adminClient);
    const form = await createVotingForm(adminClient, { name: 'Form', opensAt, closesAt });
    const withOptions = await setOptions(adminClient, form.form_ref, ['One', 'Two']);
    await adminClient.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 0602' });
    context.clock.set(opensAt + 1000);

    const voter = context.client();
    const started = await startVoterSignIn(voter, '+852 9000 0602');
    await completeVoterSignIn(voter, started.sign_in_code);
    expectSuccess(await castBallot(voter, form.form_ref, [withOptions.options[0].option_ref]), 201);

    const before = ballotRows(context.storePath);
    assert.equal(before.length, 1);

    context.clock.set(closesAt);
    const view = expectSuccess(await context.client().get(`/api/forms/${form.form_ref}`), 200).body.form;
    assert.equal(view.phase, 'closed', 'the closing instant is already closed');

    assert.deepEqual(ballotRows(context.storePath), before, 'the ballot must remain recorded after the closing time');

    const final = expectSuccess(await voter.get(`/api/forms/${form.form_ref}/final-count`), 200).body;
    const byOption = new Map(final.counts.map((row) => [row.option_ref, row.count]));
    assert.equal(byOption.get(withOptions.options[0].option_ref), 1, 'the closed form still counts the ballot');
  });
});
