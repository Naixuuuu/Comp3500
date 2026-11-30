/**
 * Acceptance tests for CR-1..CR-3 (`docs/02-specification.md` §3.1–§3.3): voting forms exist
 * separately, ballots are recorded against a form and an option, the recorded ballots are readable,
 * they survive a stop and start and a closing time, and a ballot-bearing form cannot be deleted.
 * One test per acceptance criterion, named by its test id and criterion.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  BASE_INSTANT,
  ballotAggregate,
  ballotCount,
  castBallot,
  createAcceptanceContext,
  createAccount,
  deleteForm,
  expectRefusal,
  expectSuccess,
  finalCount,
  liveCount,
  seedForm,
  signedInVoter,
  storeRows,
  viewForm,
  withAcceptanceContext,
} from './support/harness.mjs';

test('TST-1 — AC-1.1: two voting forms are presented separately, each with its own options and times', async () => {
  await withAcceptanceContext({}, async (context) => {
    const firstSeed = await seedForm(context, { labels: ['A1', 'A2'], name: 'First', now: BASE_INSTANT });
    const admin = firstSeed.admin;
    const second = await seedForm(context, { admin, labels: ['B1', 'B2'], name: 'Second', opensIn: 120_000, now: BASE_INSTANT });
    const forms = (await context.client().get('/api/voting-forms')).body.forms;
    assert.equal(forms.length, 2);
    const first = forms.find((form) => form.name === 'First');
    const other = forms.find((form) => form.name === 'Second');
    assert.notEqual(first.form_ref, other.form_ref);
    assert.notEqual(first.opens_at, other.opens_at);
    const firstDetail = (await viewForm(context.client(), first.form_ref)).body.form;
    const secondDetail = (await viewForm(context.client(), second.form.form_ref)).body.form;
    assert.deepEqual(firstDetail.options.map((option) => option.label), ['A1', 'A2']);
    assert.deepEqual(secondDetail.options.map((option) => option.label), ['B1', 'B2']);
    assert.equal(firstDetail.opens_at, new Date(BASE_INSTANT + 60_000).toISOString());
    assert.notEqual(firstDetail.opens_at, secondDetail.opens_at);
    assert.notEqual(firstDetail.closes_at, secondDetail.closes_at);
  });
});

test('TST-1 — AC-1.2: a ballot on one form leaves the other form unchanged and both remain viewable', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form: first, opensAt } = await seedForm(context, { labels: ['First one', 'First two'], name: 'First' });
    const { form: second } = await seedForm(context, { admin, labels: ['Second one'], name: 'Second' });
    await createAccount(admin, 'Voter One', '+852 9000 1001');
    const voter = await signedInVoter(context, '+852 9000 1001');
    context.clock.set(opensAt + 1000);
    const firstBefore = (await viewForm(context.client(), first.form_ref)).body.form;
    const secondBefore = (await viewForm(context.client(), second.form_ref)).body.form;
    const cast = await castBallot(voter, first.form_ref, [firstBefore.options[0].option_ref]);
    expectSuccess(cast, 201);
    const secondAfter = (await viewForm(context.client(), second.form_ref)).body.form;
    assert.deepEqual(secondAfter, secondBefore, 'the second form must be unchanged');
    assert.equal(ballotCount(context.storePath, second.form_ref), 0);
    assert.equal(ballotCount(context.storePath, first.form_ref), 1);
    expectSuccess(await viewForm(context.client(), first.form_ref), 200);
  });
});

test('TST-2 — AC-2.1: a form presents every one of its own options and no option of another form', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'], name: 'Mine' });
    const other = await seedForm(context, { admin, labels: ['Other one'], name: 'Other' });
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    assert.deepEqual(view.options.map((option) => option.label), ['One', 'Two']);
    const ownRefs = new Set(view.options.map((option) => option.option_ref));
    const otherView = (await viewForm(context.client(), other.form.form_ref)).body.form;
    assert.ok(otherView.options.every((option) => !ownRefs.has(option.option_ref)));
  });
});

test('TST-3 — AC-3.1: a signed-in account casts one named option and the ballot is accepted and recorded', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    await createAccount(admin, 'Voter Three', '+852 9000 1003');
    const voter = await signedInVoter(context, '+852 9000 1003');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    const before = ballotCount(context.storePath, form.form_ref);
    expectSuccess(await castBallot(voter, form.form_ref, [view.options[1].option_ref]), 201);
    assert.equal(ballotCount(context.storePath, form.form_ref), before + 1);
    const rows = storeRows(context.storePath, 'recorded_ballot').filter((row) => row.form_ref === form.form_ref);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].option_ref, view.options[1].option_ref);
    assert.equal(rows[0].form_ref, form.form_ref);
  });
});

test('TST-4 — AC-4.1: an option of another form is refused invalid_option and no count changes', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['Mine one'] });
    const other = await seedForm(context, { admin, labels: ['Other one'] });
    await createAccount(admin, 'Voter Four', '+852 9000 1004');
    const voter = await signedInVoter(context, '+852 9000 1004');
    context.clock.set(opensAt + 1000);
    const otherView = (await viewForm(context.client(), other.form.form_ref)).body.form;
    expectRefusal(await castBallot(voter, form.form_ref, [otherView.options[0].option_ref]), 'invalid_option');
    assert.equal(ballotCount(context.storePath, form.form_ref), 0);
    assert.equal(ballotCount(context.storePath, other.form.form_ref), 0);
  });
});

test('TST-4 — AC-4.2: naming two options is refused multiple_options and the number of recorded ballots is unchanged', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    await createAccount(admin, 'Voter Five', '+852 9000 1005');
    const voter = await signedInVoter(context, '+852 9000 1005');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    expectRefusal(await castBallot(voter, form.form_ref, view.options.map((option) => option.option_ref)), 'multiple_options');
    assert.equal(ballotCount(context.storePath, form.form_ref), 0);
  });
});

test('TST-4 — AC-4.3: naming no option is refused invalid_option and the number of recorded ballots is unchanged', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    await createAccount(admin, 'Voter Six', '+852 9000 1006');
    const voter = await signedInVoter(context, '+852 9000 1006');
    context.clock.set(opensAt + 1000);
    expectRefusal(await castBallot(voter, form.form_ref, []), 'invalid_option');
    assert.equal(ballotCount(context.storePath, form.form_ref), 0);
  });
});

test('TST-5 — AC-5.1: an accepted ballot is among the recorded ballots, naming its option and form', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    await createAccount(admin, 'Voter Seven', '+852 9000 1007');
    const voter = await signedInVoter(context, '+852 9000 1007');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    expectSuccess(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 201);
    const rows = storeRows(context.storePath, 'recorded_ballot').filter((row) => row.form_ref === form.form_ref);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].option_ref, view.options[0].option_ref);
    assert.equal(rows[0].form_ref, form.form_ref);
  });
});

test('TST-5 — AC-5.2: the live and final counts equal the recorded ballots per option', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt, closesAt } = await seedForm(context, { labels: ['One', 'Two'] });
    await createAccount(admin, 'Voter Eight A', '+852 9000 1008');
    await createAccount(admin, 'Voter Eight B', '+852 9000 1009');
    const first = await signedInVoter(context, '+852 9000 1008');
    const second = await signedInVoter(context, '+852 9000 1009');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    expectSuccess(await castBallot(first, form.form_ref, [view.options[0].option_ref]), 201);
    expectSuccess(await castBallot(second, form.form_ref, [view.options[0].option_ref]), 201);
    const expected = new Map([[view.options[0].label, 2], [view.options[1].label, 0]]);
    const live = (await liveCount(admin, form.form_ref)).body.count;
    for (const option of live.options) assert.equal(option.count, expected.get(option.label));
    assert.deepEqual([...ballotAggregate(context.storePath, form.form_ref).entries()], [[view.options[0].option_ref, 2]]);
    context.clock.set(closesAt + 1000);
    const final = (await finalCount(first, form.form_ref)).body.count;
    for (const option of final.options) assert.equal(option.count, expected.get(option.label));
  });
});

test('TST-6 — AC-6.1: a ballot survives a stop and start with the store file preserved', async () => {
  const context = await createAcceptanceContext({});
  try {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    await createAccount(admin, 'Voter Nine', '+852 9000 1009');
    const voter = await signedInVoter(context, '+852 9000 1009');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    expectSuccess(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 201);
    const aggregateBefore = ballotAggregate(context.storePath, form.form_ref);
    const directory = context.directory;
    await context.stop({ preserve: true });
    const restarted = await createAcceptanceContext({ directory, provision: false });
    try {
      const reloaded = (await viewForm(restarted.client(), form.form_ref)).body.form;
      assert.equal(reloaded.form_ref, form.form_ref);
      assert.deepEqual(ballotAggregate(restarted.storePath, form.form_ref), aggregateBefore);
    } finally {
      await restarted.stop();
    }
  } catch (error) {
    await context.stop({ preserve: true }).catch(() => {});
    throw error;
  }
});

test('TST-6 — AC-6.2: a ballot remains recorded after the closing time passes', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt, closesAt } = await seedForm(context, { labels: ['One', 'Two'] });
    await createAccount(admin, 'Voter Ten', '+852 9000 1010');
    const voter = await signedInVoter(context, '+852 9000 1010');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    expectSuccess(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 201);
    context.clock.set(closesAt + 60_000);
    assert.equal(ballotCount(context.storePath, form.form_ref), 1);
    assert.deepEqual([...ballotAggregate(context.storePath, form.form_ref).entries()], [[view.options[0].option_ref, 1]]);
  });
});

test('TST-7 — AC-7.1: deleting a form that holds recorded ballots is refused and everything remains', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    await createAccount(admin, 'Voter Eleven', '+852 9000 1011');
    const voter = await signedInVoter(context, '+852 9000 1011');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    expectSuccess(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 201);
    expectRefusal(await deleteForm(admin, form.form_ref), 'form_has_ballots');
    expectSuccess(await viewForm(context.client(), form.form_ref), 200);
    assert.equal(ballotCount(context.storePath, form.form_ref), 1);
  });
});

test('TST-7 — AC-7.2: a simultaneous cast and delete leaves either the ballot or the deleted form, never both inconsistent', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    await createAccount(admin, 'Voter Twelve', '+852 9000 1012');
    const voter = await signedInVoter(context, '+852 9000 1012');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    const [cast, deletion] = await Promise.all([
      castBallot(voter, form.form_ref, [view.options[0].option_ref]),
      deleteForm(admin, form.form_ref),
    ]);
    const ballots = ballotCount(context.storePath, form.form_ref);
    const formStillExists = (await viewForm(admin, form.form_ref)).status === 200;
    if (cast.status === 201) {
      assert.equal(cast.body.recorded, true);
      expectRefusal(deletion, 'form_has_ballots');
      assert.equal(ballots, 1);
      assert.equal(formStillExists, true);
    } else {
      expectRefusal(cast, 'form_not_found');
      assert.equal(deletion.status, 200);
      assert.equal(ballots, 0);
      assert.equal(formStillExists, false);
    }
  });
});
