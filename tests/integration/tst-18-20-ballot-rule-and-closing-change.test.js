/**
 * TST-18 and TST-20 — one ballot per account per form, and the administrator's closing-time change
 * (CR-6, CR-8; AC-18.1, AC-18.2, AC-20.1, AC-20.2).
 *
 * TST-18 is the polite sequence; the simultaneous case is TST-19 in its own file and is mandatory.
 * The counts here are computed from the stored ballot rows, not from the count operations.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { expectRefusal, expectSuccess } from '../helpers/http.js';
import {
  administrator,
  castBallot,
  changeClosingTime,
  createVotingForm,
  setOptions,
  signedInVoter,
  viewVotingForm,
} from '../helpers/seed.js';
import { ballotCountFromStore, snapshotStore, withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

test('TST-18/AC-18.1 and AC-18.2: a second ballot on the same form is refused; another form is accepted', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const formA = await createVotingForm(admin, { name: 'Form A', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const aOptions = await setOptions(admin, formA.form_ref, ['One', 'Two']);
    const formB = await createVotingForm(admin, { name: 'Form B', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const bOptions = await setOptions(admin, formB.form_ref, ['One', 'Two']);
    await admin.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 1101' });
    context.clock.set(now + 70_000);
    const voter = await signedInVoter(context, '+852 9000 1101');

    expectSuccess(await castBallot(voter, formA.form_ref, [aOptions.options[0].option_ref]), 201);
    const countBeforeSecondAttempt = withStore(context.storePath, (database) => ballotCountFromStore(database, formA.form_ref));
    expectRefusal(await castBallot(voter, formA.form_ref, [aOptions.options[1].option_ref]), 'already_voted');
    assert.equal(
      withStore(context.storePath, (database) => ballotCountFromStore(database, formA.form_ref)),
      countBeforeSecondAttempt,
      'the refused second ballot must not change the count',
    );

    // The same account may cast on each other open form on which it has not voted.
    expectSuccess(await castBallot(voter, formB.form_ref, [bOptions.options[0].option_ref]), 201);
    const stored = withStore(context.storePath, (database) => ({
      a: ballotCountFromStore(database, formA.form_ref),
      b: ballotCountFromStore(database, formB.form_ref),
    }));
    assert.deepEqual(stored, { a: 1, b: 1 });
  });
});

test('TST-20/AC-20.1: a closing-time change moves the countdown and the acceptance boundary', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const opensAt = now + 60_000;
    const firstClose = now + 120_000;
    const changedClose = now + 600_000;
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt, closesAt: firstClose });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    for (const [name, phone] of [
      ['Voter One', '+852 9000 1102'],
      ['Voter Two', '+852 9000 1103'],
    ]) {
      await admin.post('/api/accounts', { name, phone_number: phone });
    }
    context.clock.set(opensAt + 1000);
    const voterOne = await signedInVoter(context, '+852 9000 1102');
    const voterTwo = await signedInVoter(context, '+852 9000 1103');

    const changeInstant = opensAt + 2000;
    context.clock.set(changeInstant);
    const changed = await changeClosingTime(admin, form.form_ref, changedClose);
    assert.equal(changed.closes_at, new Date(changedClose).toISOString());
    const view = expectSuccess(await viewVotingForm(context.client(), form.form_ref), 200).body.form;
    assert.equal(view.remaining_ms, changedClose - changeInstant, 'the countdown targets the changed closing time');

    // A ballot before the changed closing time is accepted…
    context.clock.set(changedClose - 1000);
    expectSuccess(await castBallot(voterOne, form.form_ref, [withOptions.options[0].option_ref]), 201);
    // …and a ballot at the changed closing time is refused form_closed.
    context.clock.set(changedClose);
    expectRefusal(await castBallot(voterTwo, form.form_ref, [withOptions.options[1].option_ref]), 'form_closed');

    assert.equal(withStore(context.storePath, (database) => ballotCountFromStore(database, form.form_ref)), 1);
  });
});

test('TST-20/AC-20.2: a change before opening sets the countdown target and the stopping instant', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const opensAt = now + 60_000;
    const originalClose = now + 120_000;
    const changedClose = now + 300_000;
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt, closesAt: originalClose });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    await admin.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 1104' });

    // The change is made while the form has neither opened nor closed.
    const changeInstant = now + 30_000;
    context.clock.set(changeInstant);
    const changed = await changeClosingTime(admin, form.form_ref, changedClose);
    assert.equal(changed.closes_at, new Date(changedClose).toISOString());
    assert.equal(changed.phase, 'not_open');

    // The countdown, once the form opens, targets the changed instant.
    context.clock.set(opensAt + 1000);
    const view = expectSuccess(await viewVotingForm(context.client(), form.form_ref), 200).body.form;
    assert.equal(view.remaining_ms, changedClose - (opensAt + 1000));

    // The stopping instant follows the changed value: a ballot at it is refused form_closed, and a
    // ballot just before it is accepted.
    const voter = await signedInVoter(context, '+852 9000 1104');
    context.clock.set(changedClose - 1000);
    expectSuccess(await castBallot(voter, form.form_ref, [withOptions.options[0].option_ref]), 201);
    context.clock.set(changedClose);
    expectRefusal(await castBallot(voter, form.form_ref, [withOptions.options[1].option_ref]), 'form_closed');
    assert.equal(withStore(context.storePath, (database) => ballotCountFromStore(database, form.form_ref)), 1);
    assert.deepEqual(snapshotStore(context.storePath).voting_form.length, 1);
  });
});
