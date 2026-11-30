/**
 * TST-15, TST-16, TST-17 — the phase statement, the countdown and the opening boundary (CR-5;
 * AC-15.1, AC-16.1 … AC-16.4, AC-17.1).
 *
 * The server half of the interface criteria is asserted exactly: the phase the interface is given,
 * the remaining interval sampled at the response, and the absence of a countdown value before the
 * opening time. The client-rendering half (the rendered countdown, the freezable client timer, the
 * rendered zero state) is deferred — the client does not exist in this round, and the design's
 * TST-15/TST-16 E-layer evidence is listed as deferred in the round log rather than stubbed here.
 *
 * The falsifier: a remaining interval off by one millisecond, a numeric value where FR-15 requires
 * none, or a positive value at/after the closing instant fails these assertions.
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
import { ballotCountFromStore, withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

test('TST-15/AC-15.1 and TST-16/AC-16.1, AC-16.2, AC-16.3, AC-16.4: phase and remaining interval across the window', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const opensAt = now + 60_000;
    const closesAt = now + 120_000;
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Phase form', opensAt, closesAt });
    await setOptions(admin, form.form_ref, ['One', 'Two']);
    const anonymous = context.client();

    // AC-15.1: before opening the phase is stated and no countdown value exists.
    context.clock.set(opensAt - 30_000);
    const before = expectSuccess(await viewVotingForm(anonymous, form.form_ref), 200).body.form;
    assert.equal(before.phase, 'not_open');
    assert.equal(before.remaining_ms, null, 'no countdown value may be presented before the opening time');
    assert.equal(typeof before.remaining_ms === 'number', false);

    // AC-16.1: while open, the remaining interval equals closing minus the sampled instant, exactly.
    context.clock.set(opensAt);
    const atOpening = expectSuccess(await viewVotingForm(anonymous, form.form_ref), 200).body.form;
    assert.equal(atOpening.phase, 'open', 'the opening instant itself is open (B-2)');
    assert.equal(atOpening.remaining_ms, closesAt - opensAt);

    // AC-16.2: two observations separated by a known interval differ by exactly that interval.
    context.clock.set(opensAt + 15_000);
    const later = expectSuccess(await viewVotingForm(anonymous, form.form_ref), 200).body.form;
    assert.equal(later.remaining_ms, closesAt - (opensAt + 15_000));
    assert.equal(atOpening.remaining_ms - later.remaining_ms, 15_000);

    // AC-16.3: at the closing instant the remaining value is the zero state.
    context.clock.set(closesAt);
    const atClosing = expectSuccess(await viewVotingForm(anonymous, form.form_ref), 200).body.form;
    assert.equal(atClosing.phase, 'closed');
    assert.equal(atClosing.remaining_ms, 0, 'the zero state at the closing instant (C-16)');

    // AC-16.4: after the closing instant no positive remaining time is shown.
    context.clock.set(closesAt + 1);
    const after = expectSuccess(await viewVotingForm(anonymous, form.form_ref), 200).body.form;
    assert.equal(after.phase, 'closed');
    assert.equal(after.remaining_ms, 0);
    assert.ok(!(after.remaining_ms > 0), 'no positive remaining value may be presented after closing');
  });
});

test('TST-17/AC-17.1: a ballot before opening is refused form_not_open; at opening it is accepted (B-2)', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const opensAt = now + 60_000;
    const closesAt = now + 120_000;
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt, closesAt });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    await admin.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 1001' });
    const voter = await signedInVoter(context, '+852 9000 1001');

    context.clock.set(opensAt - 1);
    expectRefusal(await castBallot(voter, form.form_ref, [withOptions.options[0].option_ref]), 'form_not_open');
    assert.equal(withStore(context.storePath, (database) => ballotCountFromStore(database, form.form_ref)), 0);

    // B-2, the boundary the phase function defines: at the opening instant the form accepts ballots.
    context.clock.set(opensAt);
    expectSuccess(await castBallot(voter, form.form_ref, [withOptions.options[0].option_ref]), 201);
    assert.equal(withStore(context.storePath, (database) => ballotCountFromStore(database, form.form_ref)), 1);
  });
});
