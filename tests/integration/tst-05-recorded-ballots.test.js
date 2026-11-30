/**
 * TST-5 — recorded ballots, and counts made from them (CR-3; AC-5.1, AC-5.2).
 *
 * AC-5.2's assertion compares the displayed numbers with the per-option aggregate the test computes
 * from the stored ballot rows (C-8). Comparing the live count with the final count alone would pass
 * if both were produced from a wrong stored counter; the store-computed aggregate is the independent
 * side of the comparison.
 *
 * The client-rendering half of the count display is deferred: the client does not exist in this
 * round. The server values the interface is given are asserted here.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { expectSuccess } from '../helpers/http.js';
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

test('TST-5/AC-5.1: an accepted ballot is among the recorded ballots and names its option and form', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    await admin.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 0501' });
    context.clock.set(now + 70_000);
    const voter = await signedInVoter(context, '+852 9000 0501');

    const before = withStore(context.storePath, (database) =>
      database.prepare('SELECT * FROM recorded_ballot').all().length,
    );
    expectSuccess(await castBallot(voter, form.form_ref, [withOptions.options[1].option_ref]), 201);

    const stored = withStore(context.storePath, (database) =>
      database.prepare('SELECT * FROM recorded_ballot').all(),
    );
    assert.equal(stored.length, before + 1, 'exactly one ballot must be added');
    const recorded = stored[stored.length - 1];
    assert.equal(recorded.form_ref, form.form_ref);
    assert.equal(recorded.option_ref, withOptions.options[1].option_ref);
  });
});

test('TST-5/AC-5.2: the live and final counts equal the aggregate of the stored ballots, per option', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    const [one, two] = withOptions.options;

    for (const [name, phone] of [
      ['Voter One', '+852 9000 0502'],
      ['Voter Two', '+852 9000 0503'],
    ]) {
      await admin.post('/api/accounts', { name, phone_number: phone });
    }
    context.clock.set(now + 70_000);
    const voterOne = await signedInVoter(context, '+852 9000 0502');
    const voterTwo = await signedInVoter(context, '+852 9000 0503');
    expectSuccess(await castBallot(voterOne, form.form_ref, [one.option_ref]), 201);
    expectSuccess(await castBallot(voterTwo, form.form_ref, [one.option_ref]), 201);

    const storedAggregate = withStore(context.storePath, (database) =>
      ballotAggregateFromStore(database, form.form_ref),
    );
    assert.equal(storedAggregate.get(one.option_ref), 2);
    assert.equal(storedAggregate.get(two.option_ref), undefined, 'no ballot names the second option');

    const live = expectSuccess(await liveCount(admin, form.form_ref), 200).body;
    assert.equal(live.count_available, true);
    const liveByOption = new Map(live.counts.map((row) => [row.option_ref, row.count]));
    assert.equal(liveByOption.get(one.option_ref), 2, 'the live count must equal the stored aggregate');
    assert.equal(liveByOption.get(two.option_ref), 0, 'an option with no ballots is a zero, not an omission');
    assert.equal(live.counts.length, 2, 'every option of the form appears');

    // Closing the form without any further ballot leaves the count equal to the ballots: the final
    // count is the same aggregate, not a frozen copy that could disagree.
    context.clock.set(now + 3_600_000);
    const final = expectSuccess(await finalCount(voterOne, form.form_ref), 200).body;
    const finalByOption = new Map(final.counts.map((row) => [row.option_ref, row.count]));
    assert.equal(finalByOption.get(one.option_ref), 2);
    assert.equal(finalByOption.get(two.option_ref), 0);
    assert.deepEqual(final.counts, live.counts, 'the final count is the same per-option aggregate');
  });
});
