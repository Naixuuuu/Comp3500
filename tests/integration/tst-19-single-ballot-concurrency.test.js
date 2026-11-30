/**
 * TST-19 — concurrent attempts from one account on one form produce at most one recorded ballot
 * (FR-19; AC-19.1, AC-19.2; NFR-1; ES-1, mandatory).
 *
 * A sequential test does not demonstrate FR-19. This test holds two attempts after the duplicate
 * pre-check and before the first write (C-11), releases them together, and asserts:
 *   1. the observer's hold record shows both attempts were held before either wrote — evidence that
 *      they genuinely overlapped rather than being hoped to;
 *   2. exactly one attempt is accepted and every other receives `already_voted`;
 *   3. exactly one recorded ballot and exactly one who-voted row exist after the race (computed from
 *      the store, never from a count operation);
 *   4. a further attempt afterwards is refused `already_voted` (AC-19.2).
 *
 * The guard-removal demonstration lives in its own file; it patches a *copy* of the source tree to
 * show this test's scenario is sensitive to the single-step guard.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPausableObserver } from '../../src/server/src/infrastructure/observer.js';
import { Client, expectRefusal, expectSuccess } from '../helpers/http.js';
import { castBallot, completeVoterSignIn, createAccount, createVotingForm, setOptions, startVoterSignIn } from '../helpers/seed.js';
import { ballotCountFromStore, withStore } from '../helpers/store.js';
import { withSystem, withTimeout } from '../helpers/system.js';

/** Two browsers signed in to the same account: the same sign-in subject, two cookie jars. */
async function twoSessionsOnOneAccount(context, phoneNumber) {
  const clients = [];
  for (let index = 0; index < 2; index += 1) {
    const client = new Client(context.baseUrl);
    const started = await startVoterSignIn(client, phoneNumber);
    await completeVoterSignIn(client, started.sign_in_code);
    clients.push(client);
  }
  return clients;
}

test('TST-19/AC-19.1 and AC-19.2 (shared AC-36.3): simultaneous attempts record exactly one ballot', async () => {
  const observer = createPausableObserver({
    pauseOn: (event) => event.operation === 'cast_ballot' && event.attempt === 0,
  });
  await withSystem({ observer }, async (context) => {
    const now = context.clock.read();
    const admin = context.client();
    const adminSignIn = await admin.post('/api/administrator/sign-in', { secret: context.adminSecret });
    expectSuccess(adminSignIn, 200);
    const form = await createVotingForm(admin, { name: 'Race form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    const phoneNumber = '+852 9000 1201';
    await createAccount(admin, 'Voter', phoneNumber);
    context.clock.set(now + 70_000);
    const [first, second] = await twoSessionsOnOneAccount(context, phoneNumber);
    const optionRef = withOptions.options[0].option_ref;

    const firstAttempt = castBallot(first, form.form_ref, [optionRef]);
    const secondAttempt = castBallot(second, form.form_ref, [optionRef]);

    const holds = await withTimeout(
      observer.waitForHold(2),
      10_000,
      'both simultaneous attempts must reach the duplicate pre-check pause',
    );

    // The hold record is the evidence of overlap. Both attempts are at the pause point (after the
    // duplicate pre-check, before the first write) and neither has been released, so neither write
    // has happened. Without this assertion the test would pass for two sequential requests too.
    assert.equal(holds.length, 2, 'two attempts must be held');
    assert.ok(holds.every((hold) => hold.operation === 'cast_ballot'));
    assert.ok(holds.every((hold) => hold.attempt === 0), 'the first attempt of each request is held');
    assert.ok(holds.every((hold) => hold.released === false), 'no attempt may have written before the release');
    assert.equal(typeof holds[0].accountRef, 'string', 'the held attempt must belong to a resolved account');
    assert.equal(holds[0].accountRef, holds[1].accountRef, 'both attempts must be from the same account');

    observer.releaseAll();
    const [firstResponse, secondResponse] = await withTimeout(
      Promise.all([firstAttempt, secondAttempt]),
      20_000,
      'both attempts must finish',
    );

    const responses = [firstResponse, secondResponse];
    const accepted = responses.filter((response) => response.status === 201);
    const refused = responses.filter((response) => response.status !== 201);
    assert.equal(accepted.length, 1, 'exactly one attempt must be accepted');
    assert.deepEqual(accepted[0].body, { recorded: true });
    assert.equal(refused.length, 1);
    expectRefusal(refused[0], 'already_voted');

    const stored = withStore(context.storePath, (database) => ({
      ballots: ballotCountFromStore(database, form.form_ref),
      rights: database.prepare('SELECT COUNT(*) AS count FROM ballot_right WHERE form_ref = ?').get(form.form_ref).count,
    }));
    assert.equal(stored.ballots, 1, 'exactly one recorded ballot may exist after the race');
    assert.equal(stored.rights, 1, 'exactly one who-voted row may exist after the race');

    // AC-19.2: a further attempt afterwards is refused and changes nothing.
    expectRefusal(await castBallot(first, form.form_ref, [optionRef]), 'already_voted');
    expectRefusal(await castBallot(second, form.form_ref, [withOptions.options[1].option_ref]), 'already_voted');
    const after = withStore(context.storePath, (database) => ({
      ballots: ballotCountFromStore(database, form.form_ref),
      rights: database.prepare('SELECT COUNT(*) AS count FROM ballot_right WHERE form_ref = ?').get(form.form_ref).count,
    }));
    assert.deepEqual(after, stored, 'the further attempts must not change the stored record');
  });
});
