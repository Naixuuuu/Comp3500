/**
 * TST-1 — several voting forms coexist and remain independent (CR-1; AC-1.1, AC-1.2).
 *
 * The criterion is about coexistence, so the assertion compares the forms against the stored values,
 * not against a rendered page. AC-1.2 snapshots the second form, its options and the recorded
 * ballots before the cast and requires a value-for-value match afterwards: a status-code assertion,
 * or a comparison of one rendered field, could miss a stored change.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { expectSuccess } from '../helpers/http.js';
import {
  administrator,
  castBallot,
  createVotingForm,
  instantText,
  setOptions,
  signedInVoter,
  viewVotingForm,
} from '../helpers/seed.js';
import { snapshotStore, withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

test('TST-1/AC-1.1: two forms exist at once, each with its own options and instants', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const formA = await createVotingForm(admin, {
      name: 'Form A',
      opensAt: now + 60_000,
      closesAt: now + 3_600_000,
    });
    const withA = await setOptions(admin, formA.form_ref, ['A one', 'A two']);
    const formB = await createVotingForm(admin, {
      name: 'Form B',
      opensAt: now + 120_000,
      closesAt: now + 7_200_000,
    });
    const withB = await setOptions(admin, formB.form_ref, ['B one', 'B two']);

    // Both forms are open at this instant; the views are made anonymously (no sign-in gate).
    context.clock.set(now + 130_000);
    const viewA = expectSuccess(await viewVotingForm(context.client(), formA.form_ref), 200).body.form;
    const viewB = expectSuccess(await viewVotingForm(context.client(), formB.form_ref), 200).body.form;

    assert.equal(viewA.form_ref, formA.form_ref);
    assert.equal(viewA.name, 'Form A');
    assert.equal(viewA.opens_at, instantText(now + 60_000));
    assert.equal(viewA.closes_at, instantText(now + 3_600_000));
    assert.deepEqual(
      viewA.options.map((option) => option.option_ref).sort(),
      withA.options.map((option) => option.option_ref).sort(),
      'form A must carry its own option set',
    );

    assert.equal(viewB.form_ref, formB.form_ref);
    assert.equal(viewB.name, 'Form B');
    assert.equal(viewB.opens_at, instantText(now + 120_000));
    assert.equal(viewB.closes_at, instantText(now + 7_200_000));
    assert.deepEqual(
      viewB.options.map((option) => option.option_ref).sort(),
      withB.options.map((option) => option.option_ref).sort(),
      'form B must carry its own option set',
    );

    // Neither view may present the other form's options or instants: a value from the wrong form
    // fails exactly here.
    const aOptionRefs = new Set(withA.options.map((option) => option.option_ref));
    const bOptionRefs = new Set(withB.options.map((option) => option.option_ref));
    assert.ok(viewA.options.every((option) => aOptionRefs.has(option.option_ref) && !bOptionRefs.has(option.option_ref)));
    assert.ok(viewB.options.every((option) => bOptionRefs.has(option.option_ref) && !aOptionRefs.has(option.option_ref)));

    const storedNames = withStore(context.storePath, (database) =>
      database.prepare('SELECT name FROM voting_form ORDER BY name').all().map((row) => row.name),
    );
    assert.deepEqual(storedNames, ['Form A', 'Form B'], 'both forms must be stored at the same time');
  });
});

test('TST-1/AC-1.2: a ballot cast on the first form leaves the second unchanged and the first viewable', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const formA = await createVotingForm(admin, {
      name: 'Form A',
      opensAt: now + 60_000,
      closesAt: now + 3_600_000,
    });
    const withA = await setOptions(admin, formA.form_ref, ['A one', 'A two']);
    const formB = await createVotingForm(admin, {
      name: 'Form B',
      opensAt: now + 60_000,
      closesAt: now + 3_600_000,
    });
    await setOptions(admin, formB.form_ref, ['B one', 'B two']);

    const phoneNumber = '+852 9000 0101';
    await admin.post('/api/accounts', { name: 'Voter', phone_number: phoneNumber });
    const voter = await signedInVoter(context, phoneNumber);
    context.clock.set(now + 70_000);

    // Snapshot everything except the two tables a successful cast is supposed to write. The second
    // form's own rows and every other record must be value-for-value identical afterwards.
    const before = snapshotStore(context.storePath);
    const cast = await castBallot(voter, formA.form_ref, [withA.options[0].option_ref]);
    expectSuccess(cast, 201);
    const after = snapshotStore(context.storePath);
    for (const table of Object.keys(before)) {
      if (table === 'recorded_ballot' || table === 'ballot_right') continue;
      assert.deepEqual(after[table], before[table], `the ${table} rows must be unchanged by a cast on another form`);
    }

    const stored = withStore(context.storePath, (database) => ({
      formABallots: database.prepare('SELECT COUNT(*) AS count FROM recorded_ballot WHERE form_ref = ?').get(formA.form_ref).count,
      formBBallots: database.prepare('SELECT COUNT(*) AS count FROM recorded_ballot WHERE form_ref = ?').get(formB.form_ref).count,
    }));
    assert.equal(stored.formABallots, 1, 'the first form holds exactly the one new ballot');
    assert.equal(stored.formBBallots, 0, 'the second form must hold no ballot');

    const viewA = expectSuccess(await viewVotingForm(context.client(), formA.form_ref), 200);
    assert.equal(viewA.body.form.form_ref, formA.form_ref);
    assert.equal(viewA.body.form.options.length, 2, 'the first form is still viewable with its own options');
  });
});
