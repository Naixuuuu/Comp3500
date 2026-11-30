/**
 * TST-7 — an accepted ballot is never lost to a concurrent deletion (FR-7; AC-7.1, AC-7.2).
 *
 * AC-7.2 allows two outcomes and forbids a third: no ballot may be accepted and then absent. One
 * simultaneous run can only observe one of the two branches, so the design requires three runs —
 * simultaneous release, cast-first, delete-first — using the pausable transaction observer (A-4).
 *
 * The observer record is asserted as evidence that the two operations really were held together
 * before either wrote: without that, a run could be evidence of two sequential operations only.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPausableObserver } from '../../src/server/src/infrastructure/observer.js';
import { expectRefusal, expectSuccess } from '../helpers/http.js';
import { administrator, castBallot, createVotingForm, setOptions, signedInVoter } from '../helpers/seed.js';
import { withStore } from '../helpers/store.js';
import { withSystem, withTimeout } from '../helpers/system.js';

const HOLD_TIMEOUT = 10_000;
const FINISH_TIMEOUT = 20_000;

function pausableObserver() {
  return createPausableObserver({ pauseOn: (event) => event.attempt === 0 });
}

async function raceArrangement(context) {
  const now = context.clock.read();
  const admin = await administrator(context);
  const form = await createVotingForm(admin, { name: 'Race form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
  const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
  await admin.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 0701' });
  context.clock.set(now + 70_000);
  const voter = await signedInVoter(context, '+852 9000 0701');
  return { formRef: form.form_ref, optionRef: withOptions.options[0].option_ref, admin, voter };
}

function storedState(context, formRef) {
  return withStore(context.storePath, (database) => ({
    formExists: database.prepare('SELECT 1 AS present FROM voting_form WHERE form_ref = ?').get(formRef) !== undefined,
    ballots: database.prepare('SELECT form_ref FROM recorded_ballot').all(),
    rights: database.prepare('SELECT form_ref, account_ref FROM ballot_right').all(),
  }));
}

async function startRace(context, observer, admin, voter, formRef, optionRef) {
  const castPromise = castBallot(voter, formRef, [optionRef]);
  const deletePromise = admin.delete(`/api/forms/${formRef}`);
  const holds = await withTimeout(
    observer.waitForHold(2),
    HOLD_TIMEOUT,
    'both the cast and the delete must reach the pause point (C-11)',
  );
  assert.equal(holds.length, 2, 'two operations must be held, not one');
  assert.deepEqual(
    holds.map((hold) => hold.operation).sort(),
    ['cast_ballot', 'delete_voting_form'],
    'the held operations must be the cast and the delete',
  );
  assert.ok(holds.every((hold) => hold.released === false), 'neither operation may have written before the release');
  return { castPromise, deletePromise, holds };
}

function releaseByOperation(observer, holds, operation) {
  const index = holds.findIndex((hold) => hold.operation === operation);
  assert.notEqual(index, -1, `no hold for ${operation}`);
  assert.equal(observer.release(index), true, `the ${operation} hold must be releaseable`);
}

test('TST-7/AC-7.2 (simultaneous): the outcome is one of the two allowed and no ballot is lost', async () => {
  const observer = pausableObserver();
  await withSystem({ observer }, async (context) => {
    const { admin, voter, formRef, optionRef } = await raceArrangement(context);
    const { castPromise, deletePromise } = await startRace(context, observer, admin, voter, formRef, optionRef);
    observer.releaseAll();
    const [castResponse, deleteResponse] = await withTimeout(
      Promise.all([castPromise, deletePromise]),
      FINISH_TIMEOUT,
      'the simultaneous cast and delete must both finish',
    );

    const state = storedState(context, formRef);
    const castAccepted = castResponse.status === 201;
    if (castAccepted) {
      expectSuccess(castResponse, 201);
      expectRefusal(deleteResponse, 'form_has_ballots');
      assert.equal(state.formExists, true, 'the form must still exist when the cast won');
      assert.equal(state.ballots.length, 1, 'the accepted ballot must be recorded');
      assert.equal(state.rights.length, 1, 'the who-voted row must be committed with the ballot');
      assert.equal(state.ballots[0].form_ref, formRef);
    } else {
      expectRefusal(castResponse, 'form_not_found');
      expectSuccess(deleteResponse, 200);
      assert.equal(state.formExists, false, 'the form must be gone when the deletion won');
      assert.equal(state.ballots.length, 0, 'no ballot may be recorded when the deletion won');
      assert.equal(state.rights.length, 0, 'a losing cast must commit neither row (the rollback property)');
    }
    // The third, forbidden outcome: a ballot accepted and then absent (a row for a deleted form).
    for (const ballot of state.ballots) {
      assert.equal(ballot.form_ref, formRef);
    }
  });
});

test('TST-7/AC-7.2 (cast-first): the ballot is recorded and the deletion is refused form_has_ballots', async () => {
  const observer = pausableObserver();
  await withSystem({ observer }, async (context) => {
    const { admin, voter, formRef, optionRef } = await raceArrangement(context);
    const { castPromise, deletePromise, holds } = await startRace(context, observer, admin, voter, formRef, optionRef);

    releaseByOperation(observer, holds, 'cast_ballot');
    const castResponse = await withTimeout(castPromise, FINISH_TIMEOUT, 'the cast must finish');
    expectSuccess(castResponse, 201);

    releaseByOperation(observer, holds, 'delete_voting_form');
    const deleteResponse = await withTimeout(deletePromise, FINISH_TIMEOUT, 'the delete must finish');
    expectRefusal(deleteResponse, 'form_has_ballots');

    const state = storedState(context, formRef);
    assert.equal(state.formExists, true, 'the form must remain after the refused deletion');
    assert.equal(state.ballots.length, 1, 'the accepted ballot must remain recorded');
    assert.equal(state.rights.length, 1, 'exactly one who-voted row must accompany the ballot');
  });
});

test('TST-7/AC-7.2 (delete-first): the deletion succeeds and the cast is refused form_not_found', async () => {
  const observer = pausableObserver();
  await withSystem({ observer }, async (context) => {
    const { admin, voter, formRef, optionRef } = await raceArrangement(context);
    const { castPromise, deletePromise, holds } = await startRace(context, observer, admin, voter, formRef, optionRef);

    releaseByOperation(observer, holds, 'delete_voting_form');
    const deleteResponse = await withTimeout(deletePromise, FINISH_TIMEOUT, 'the delete must finish');
    expectSuccess(deleteResponse, 200);

    releaseByOperation(observer, holds, 'cast_ballot');
    const castResponse = await withTimeout(castPromise, FINISH_TIMEOUT, 'the cast must finish');
    expectRefusal(castResponse, 'form_not_found');

    const state = storedState(context, formRef);
    assert.equal(state.formExists, false, 'the form must be deleted');
    assert.equal(state.ballots.length, 0, 'no ballot may be recorded for a deleted form');
    assert.equal(state.rights.length, 0, 'no who-voted row may survive for a deleted form without its ballot');
  });
});
