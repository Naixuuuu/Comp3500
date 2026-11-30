/**
 * TST-8 … TST-14 — administrator sign-in and management of voting forms (CR-4).
 *
 * The administrator identity is provisioned by the documented out-of-band command (C-9), never by
 * writing the singleton row. Every assertion of "nothing changed" compares a store snapshot or a
 * stored row value-for-value, so a wrong refusal code and a wrong state change both fail.
 *
 * TST-44 (the delivered-surface closure) and TST-38/TST-39 (the precedence) cover the combined
 * conditions; the tests here cover each criterion's own positive and negative case.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { expectRefusal, expectSuccess } from '../helpers/http.js';
import {
  administrator,
  castBallot,
  changeClosingTime,
  createAccount,
  createVotingForm,
  instantText,
  setOptions,
  signInAdministrator,
  signedInVoter,
  viewVotingForm,
} from '../helpers/seed.js';
import { ballotCountFromStore, snapshotStore, withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

test('TST-8/AC-8.1 and AC-8.2: a valid administrator sign-in entitles the operations; wrong credentials do not', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = context.client();
    await signInAdministrator(admin);
    const created = await admin.post('/api/forms', {
      name: 'Admin form',
      opens_at: instantText(now + 60_000),
      closes_at: instantText(now + 3_600_000),
    });
    expectSuccess(created, 201);
    assert.equal(typeof created.body.form.form_ref, 'string', 'the administrator operation must have its effect');

    const wrong = context.client();
    expectRefusal(
      await wrong.post('/api/administrator/sign-in', { secret: 'not-the-provisioned-secret' }),
      'wrong_credentials',
    );
    // No entitlement was granted: the subsequent administrator operation is refused.
    const attemptAfterWrong = await wrong.post('/api/forms', {
      name: 'Should not exist',
      opens_at: instantText(now + 60_000),
      closes_at: instantText(now + 3_600_000),
    });
    expectRefusal(attemptAfterWrong, 'not_administrator');

    const forms = withStore(context.storePath, (database) =>
      database.prepare('SELECT name FROM voting_form').all().map((row) => row.name),
    );
    assert.deepEqual(forms, ['Admin form'], 'the wrong credential must not have created a form');
  });
});

test('TST-9/AC-9.1, AC-9.2, AC-9.3: create, view, and an unknown reference', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const formA = await createVotingForm(admin, { name: 'Form A', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const withOptions = await setOptions(admin, formA.form_ref, ['One', 'Two']);

    const view = expectSuccess(await viewVotingForm(context.client(), formA.form_ref), 200).body.form;
    assert.equal(view.name, 'Form A');
    assert.deepEqual(view.options.map((option) => option.option_ref).sort(), withOptions.options.map((option) => option.option_ref).sort());
    assert.equal(view.opens_at, instantText(now + 60_000));
    assert.equal(view.closes_at, instantText(now + 3_600_000));

    // AC-9.1's "does not replace, hide or change any other voting form": snapshot form A's own rows,
    // create form B, and require A's rows value-for-value unchanged and A still viewable.
    const formARows = () =>
      withStore(context.storePath, (database) => ({
        form: database.prepare('SELECT * FROM voting_form WHERE form_ref = ?').get(formA.form_ref),
        options: database.prepare('SELECT * FROM option WHERE form_ref = ? ORDER BY position').all(formA.form_ref),
      }));
    const aBefore = formARows();
    const formB = await createVotingForm(admin, { name: 'Form B', opensAt: now + 120_000, closesAt: now + 7_200_000 });
    assert.deepEqual(formARows(), aBefore, 'creating another form must not change the first');
    const viewAgain = expectSuccess(await viewVotingForm(context.client(), formA.form_ref), 200).body.form;
    assert.deepEqual(viewAgain, view, 'creating another form must not change the first form view');

    // AC-9.3: a well-formed reference that exists on no form.
    expectRefusal(await viewVotingForm(context.client(), '0123456789abcdef0123456789abcdef'), 'form_not_found');
    assert.notEqual(formB.form_ref, formA.form_ref);
  });
});

test('TST-10/AC-10.1: options can be added, removed and replaced before opening, and the change shows', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });

    const added = await setOptions(admin, form.form_ref, ['One']);
    assert.deepEqual(added.options.map((option) => option.label), ['One']);
    const addedTwo = await setOptions(admin, form.form_ref, ['One', 'Two']);
    assert.deepEqual(addedTwo.options.map((option) => option.label), ['One', 'Two'], 'adding an option must show');
    const removed = await setOptions(admin, form.form_ref, ['Two']);
    assert.deepEqual(removed.options.map((option) => option.label), ['Two'], 'removing an option must show');
    const replaced = await setOptions(admin, form.form_ref, ['Two', 'Three']);
    assert.deepEqual(replaced.options.map((option) => option.label), ['Two', 'Three'], 'replacing an option must show');

    const stored = withStore(context.storePath, (database) =>
      database.prepare('SELECT label, position FROM option WHERE form_ref = ? ORDER BY position').all(form.form_ref),
    );
    assert.deepEqual(
      stored.map((row) => ({ label: row.label, position: row.position })),
      [
        { label: 'Two', position: 0 },
        { label: 'Three', position: 1 },
      ],
    );
  });
});

test('TST-11/AC-11.1: changing options after opening is refused options_frozen and changes nothing', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    context.clock.set(now + 70_000); // open

    const before = snapshotStore(context.storePath);
    expectRefusal(
      await admin.put(`/api/forms/${form.form_ref}/options`, { options: [{ label: 'Changed' }] }),
      'options_frozen',
    );
    const after = snapshotStore(context.storePath);
    assert.deepEqual(after, before, 'a refused option change must change nothing');
    const view = expectSuccess(await viewVotingForm(context.client(), form.form_ref), 200).body.form;
    assert.deepEqual(view.options.map((option) => option.option_ref).sort(), withOptions.options.map((option) => option.option_ref).sort());
  });
});

test('TST-12/AC-12.1 and AC-12.2: every change and a ballot are refused after the closing time', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 120_000 });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    await admin.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 0801' });
    context.clock.set(now + 130_000); // closed
    const voter = await signedInVoter(context, '+852 9000 0801');

    const before = snapshotStore(context.storePath);
    expectRefusal(
      await admin.put(`/api/forms/${form.form_ref}/options`, { options: [{ label: 'Changed' }] }),
      'form_closed',
    );
    expectRefusal(
      await admin.put(`/api/forms/${form.form_ref}/closing-time`, { closes_at: instantText(now + 800_000) }),
      'form_closed',
    );
    expectRefusal(await castBallot(voter, form.form_ref, [withOptions.options[0].option_ref]), 'form_closed');
    const after = snapshotStore(context.storePath);
    assert.deepEqual(after, before, 'refused changes and a refused ballot must change nothing');
  });
});

test('TST-13/AC-13.1 and AC-13.2: delete a ballot-free form; refuse a form with ballots', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const empty = await createVotingForm(admin, { name: 'Empty', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const other = await createVotingForm(admin, { name: 'Other', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const withOptions = await setOptions(admin, other.form_ref, ['One', 'Two']);
    await admin.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 0802' });
    context.clock.set(now + 70_000);
    const voter = await signedInVoter(context, '+852 9000 0802');
    expectSuccess(await castBallot(voter, other.form_ref, [withOptions.options[0].option_ref]), 201);

    const beforeDelete = snapshotStore(context.storePath);
    expectSuccess(await admin.delete(`/api/forms/${empty.form_ref}`), 200);
    expectRefusal(await viewVotingForm(context.client(), empty.form_ref), 'form_not_found');
    const afterDelete = snapshotStore(context.storePath);
    assert.deepEqual(afterDelete.voting_form.length, beforeDelete.voting_form.length - 1);
    assert.deepEqual(afterDelete.recorded_ballot, beforeDelete.recorded_ballot, 'the other form\'s ballots must not change');
    assert.deepEqual(afterDelete.ballot_right, beforeDelete.ballot_right);

    const beforeRefusal = snapshotStore(context.storePath);
    expectRefusal(await admin.delete(`/api/forms/${other.form_ref}`), 'form_has_ballots');
    const afterRefusal = snapshotStore(context.storePath);
    assert.deepEqual(afterRefusal, beforeRefusal, 'the refused deletion must change nothing');
  });
});

test('TST-14/AC-14.1, AC-14.2, AC-14.3: create, change and delete are refused without administrator entitlement', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    await admin.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 0803' });
    context.clock.set(now + 70_000);
    const voter = await signedInVoter(context, '+852 9000 0803');

    for (const requester of [context.client(), voter]) {
      expectRefusal(
        await requester.post('/api/forms', {
          name: 'Refused',
          opens_at: instantText(now + 60_000),
          closes_at: instantText(now + 3_600_000),
        }),
        'not_administrator',
      );
      expectRefusal(await requester.put(`/api/forms/${form.form_ref}/options`, { options: [{ label: 'Changed' }] }), 'not_administrator');
      expectRefusal(await requester.put(`/api/forms/${form.form_ref}/closing-time`, { closes_at: instantText(now + 800_000) }), 'not_administrator');
      expectRefusal(await requester.delete(`/api/forms/${form.form_ref}`), 'not_administrator');
    }

    const state = withStore(context.storePath, (database) => ({
      forms: database.prepare('SELECT name FROM voting_form').all().map((row) => row.name),
      options: database.prepare('SELECT label FROM option').all().map((row) => row.label),
      closes: database.prepare('SELECT closes_at FROM voting_form WHERE form_ref = ?').get(form.form_ref).closes_at,
      ballots: ballotCountFromStore(database, form.form_ref),
    }));
    assert.deepEqual(state.forms, ['Form'], 'no form was created or deleted');
    assert.deepEqual(state.options.sort(), ['One', 'Two'], 'the options were not changed');
    assert.equal(state.closes, now + 3_600_000, 'the closing time was not changed');
    assert.equal(withOptions.options.length, 2);
  });
});
