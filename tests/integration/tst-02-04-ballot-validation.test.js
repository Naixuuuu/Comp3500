/**
 * TST-2, TST-3, TST-4 — options, and a ballot for exactly one option (CR-2; AC-2.1, AC-3.1,
 * AC-4.1, AC-4.2, AC-4.3).
 *
 * Every count in these assertions is computed by the test from the stored rows (`docs/09b-test-
 * constraints.md` C-8), never by calling the application's count operation and comparing it with
 * itself.
 *
 * The client-rendering half of AC-2.1 (the form "presents" its options as choices) is deferred: the
 * client does not exist in this round. The server half asserted here is the option set the interface
 * is given, by option identity rather than by label — two forms may carry the same label.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { expectRefusal, expectSuccess } from '../helpers/http.js';
import {
  administrator,
  castBallot,
  createVotingForm,
  setOptions,
  signedInVoter,
  viewVotingForm,
} from '../helpers/seed.js';
import { ballotCountFromStore, snapshotStore, withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

/** Two open forms with option identities that cannot be confused: same labels, different refs. */
async function twoOpenForms(context) {
  const now = context.clock.read();
  const admin = await administrator(context);
  const formA = await createVotingForm(admin, { name: 'Form A', opensAt: now + 60_000, closesAt: now + 3_600_000 });
  const withA = await setOptions(admin, formA.form_ref, ['Same label', 'Only on A']);
  const formB = await createVotingForm(admin, { name: 'Form B', opensAt: now + 60_000, closesAt: now + 3_600_000 });
  const withB = await setOptions(admin, formB.form_ref, ['Same label', 'Only on B']);
  context.clock.set(now + 70_000);
  return { admin, formA: withA, formB: withB };
}

async function oneOpenFormWithVoter(context, labels = ['One', 'Two'], phoneNumber = '+852 9000 0201') {
  const now = context.clock.read();
  const admin = await administrator(context);
  const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
  const withOptions = await setOptions(admin, form.form_ref, labels);
  await admin.post('/api/accounts', { name: 'Voter', phone_number: phoneNumber });
  context.clock.set(now + 70_000);
  const voter = await signedInVoter(context, phoneNumber);
  return { admin, form: withOptions, voter, phoneNumber };
}

test('TST-2/AC-2.1: the form view presents that form\'s own options, by identity, and no other form\'s', async () => {
  await withSystem({}, async (context) => {
    const { formA, formB } = await twoOpenForms(context);
    const view = expectSuccess(await viewVotingForm(context.client(), formA.form_ref), 200).body.form;

    const presented = view.options.map((option) => option.option_ref);
    const expected = formA.options.map((option) => option.option_ref);
    const foreign = formB.options.map((option) => option.option_ref);

    assert.deepEqual([...presented].sort(), [...expected].sort(), 'every option of the form is presented');
    assert.equal(presented.length, expected.length);
    for (const ref of foreign) {
      assert.ok(!presented.includes(ref), `an option of another form (${ref}) must not be presented on this one`);
    }
    // The two forms deliberately share a label; the assertion above is by identity, so a text-only
    // implementation would have passed. Presentation order is the stored position order.
    assert.deepEqual(view.options.map((option) => option.position), [0, 1]);
  });
});

test('TST-3/AC-3.1: an accepted ballot is recorded against the form and the option chosen', async () => {
  await withSystem({}, async (context) => {
    const { form, voter } = await oneOpenFormWithVoter(context);
    const before = withStore(context.storePath, (database) => ballotCountFromStore(database, form.form_ref));
    const chosen = form.options[1];

    const response = await castBallot(voter, form.form_ref, [chosen.option_ref]);
    expectSuccess(response, 201);
    assert.deepEqual(response.body, { recorded: true });
    assert.equal(response.body.ballot_ref, undefined, 'the response carries no ballot reference');

    const stored = withStore(context.storePath, (database) => ({
      count: ballotCountFromStore(database, form.form_ref),
      rows: database.prepare('SELECT form_ref, option_ref FROM recorded_ballot').all(),
    }));
    assert.equal(stored.count, before + 1, 'the recorded-ballot count must increase by exactly one');
    assert.equal(stored.rows.length, 1);
    assert.equal(stored.rows[0].form_ref, form.form_ref);
    assert.equal(stored.rows[0].option_ref, chosen.option_ref);
  });
});

test('TST-4/AC-4.1: an option belonging to another form is refused invalid_option and changes no count', async () => {
  await withSystem({}, async (context) => {
    const { admin, formA, formB } = await twoOpenForms(context);
    const phoneNumber = '+852 9000 0202';
    await admin.post('/api/accounts', { name: 'Voter', phone_number: phoneNumber });
    const voter = await signedInVoter(context, phoneNumber);

    const before = snapshotStore(context.storePath);
    const response = await castBallot(voter, formA.form_ref, [formB.options[0].option_ref]);
    expectRefusal(response, 'invalid_option');
    const after = snapshotStore(context.storePath);
    assert.deepEqual(after.recorded_ballot, before.recorded_ballot, 'no ballot may be recorded');
    assert.deepEqual(after.ballot_right, before.ballot_right, 'no who-voted row may be recorded');
    assert.equal(withStore(context.storePath, (database) => ballotCountFromStore(database, formA.form_ref)), 0);
    assert.equal(withStore(context.storePath, (database) => ballotCountFromStore(database, formB.form_ref)), 0);
  });
});

test('TST-4/AC-4.2: a ballot naming two options is refused multiple_options and records nothing', async () => {
  await withSystem({}, async (context) => {
    const { form, voter } = await oneOpenFormWithVoter(context);
    const before = snapshotStore(context.storePath);
    const response = await castBallot(voter, form.form_ref, [form.options[0].option_ref, form.options[1].option_ref]);
    expectRefusal(response, 'multiple_options');
    const after = snapshotStore(context.storePath);
    assert.deepEqual(after.recorded_ballot, before.recorded_ballot);
    assert.deepEqual(after.ballot_right, before.ballot_right);
  });
});

test('TST-4/AC-4.3: a ballot naming no option is refused invalid_option and records nothing', async () => {
  await withSystem({}, async (context) => {
    const { form, voter } = await oneOpenFormWithVoter(context);
    for (const body of [{}, { option_refs: [] }]) {
      const before = snapshotStore(context.storePath);
      const response = await voter.post(`/api/forms/${form.form_ref}/ballots`, body);
      expectRefusal(response, 'invalid_option');
      const after = snapshotStore(context.storePath);
      assert.deepEqual(after.recorded_ballot, before.recorded_ballot);
    }
  });
});
