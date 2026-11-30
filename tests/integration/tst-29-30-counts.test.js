/**
 * TST-29 and TST-30 — the live count is administrator-only while open, and the final count is
 * available to any signed-in account after closing (CR-11; AC-29.1 … AC-30.4).
 *
 * Every displayed number is compared with the per-option aggregate the test computes from the stored
 * ballot rows (C-8), and the two audiences are compared with each other. The client-rendering half of
 * the display is deferred (the client does not exist in this round); the server values the interface
 * receives are asserted here.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { expectRefusal, expectSuccess } from '../helpers/http.js';
import {
  administrator,
  castBallot,
  createVotingForm,
  finalCount,
  liveCount,
  setOptions,
  signedInVoter,
} from '../helpers/seed.js';
import { ballotAggregateFromStore, withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

async function arrangement(context) {
  const now = context.clock.read();
  const admin = await administrator(context);
  const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 120_000 });
  const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
  const [one, two] = withOptions.options;
  await admin.post('/api/accounts', { name: 'Voter One', phone_number: '+852 9000 2901' });
  await admin.post('/api/accounts', { name: 'Voter Two', phone_number: '+852 9000 2902' });
  context.clock.set(now + 70_000);
  const voterOne = await signedInVoter(context, '+852 9000 2901');
  const voterTwo = await signedInVoter(context, '+852 9000 2902');
  expectSuccess(await castBallot(voterOne, form.form_ref, [one.option_ref]), 201);
  expectSuccess(await castBallot(voterTwo, form.form_ref, [one.option_ref]), 201);
  return { admin, form, one, two, voterOne, now };
}

test('TST-29/AC-29.1, AC-29.2, AC-29.3: the live count is per-option and administrator-only', async () => {
  await withSystem({}, async (context) => {
    const { admin, form, one, two, voterOne } = await arrangement(context);
    const aggregate = withStore(context.storePath, (database) => ballotAggregateFromStore(database, form.form_ref));

    const live = expectSuccess(await liveCount(admin, form.form_ref), 200).body;
    assert.equal(live.count_available, true);
    assert.equal(live.phase, 'open');
    const byOption = new Map(live.counts.map((row) => [row.option_ref, row.count]));
    assert.equal(byOption.get(one.option_ref), aggregate.get(one.option_ref), 'the live count must equal the stored aggregate');
    assert.equal(byOption.get(two.option_ref), 0, 'an option with no ballots appears with zero');
    assert.equal(live.counts.length, 2);

    expectRefusal(await liveCount(voterOne, form.form_ref), 'not_administrator');
    expectRefusal(await liveCount(context.client(), form.form_ref), 'not_administrator');
  });
});

test('TST-30/AC-30.1, AC-30.2, AC-30.3, AC-30.4: the final count is per-option, available only after closing, to any completed sign-in', async () => {
  await withSystem({}, async (context) => {
    const { admin, form, one, two, voterOne, now } = await arrangement(context);
    const aggregate = withStore(context.storePath, (database) => ballotAggregateFromStore(database, form.form_ref));

    // AC-30.4: while the form is open, a signed-in account cannot see the final count.
    expectRefusal(await finalCount(voterOne, form.form_ref), 'final_count_not_available');

    // Close without any further ballot.
    context.clock.set(now + 120_000);

    // AC-30.1: a signed-in voter reads the final count, equal to the stored aggregate.
    const voterFinal = expectSuccess(await finalCount(voterOne, form.form_ref), 200).body;
    const voterByOption = new Map(voterFinal.counts.map((row) => [row.option_ref, row.count]));
    assert.equal(voterByOption.get(one.option_ref), aggregate.get(one.option_ref));
    assert.equal(voterByOption.get(two.option_ref), 0);

    // AC-30.2: the administrator reads the same per-option numbers.
    const adminFinal = expectSuccess(await finalCount(admin, form.form_ref), 200).body;
    assert.deepEqual(adminFinal.counts, voterFinal.counts, 'both audiences must see the same numbers');

    // AC-30.3: an anonymous requester is refused and no count is returned.
    expectRefusal(await finalCount(context.client(), form.form_ref), 'not_signed_in');
  });
});
