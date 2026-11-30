/**
 * TST-37 … TST-43 — the refusal precedence, at the integration layer (`docs/02-specification.md`
 * §3.0; `docs/04-architecture.md` §8).
 *
 * Each case builds a state in which several refusal conditions hold at once and asserts the first
 * applicable code. The code is asserted verbatim and the documented status with it; the stored
 * records are checked where the wrong refusal would have changed state.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createFailingDelivery } from '../../src/server/src/infrastructure/delivery-failing.js';
import { createSimulatedDelivery } from '../../src/server/src/infrastructure/delivery-simulated.js';
import { expectRefusal, expectSuccess } from '../helpers/http.js';
import {
  administrator,
  castBallot,
  createVotingForm,
  finalCount,
  instantText,
  liveCount,
  setOptions,
  signedInVoter,
} from '../helpers/seed.js';
import { ballotCountFromStore, withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

const ABSENT = 'ffffffffffffffffffffffffffffffff';

async function precedenceSetup(context) {
  const now = context.clock.read();
  const admin = await administrator(context);
  const make = async (name, labels, opensAt, closesAt) => {
    const form = await createVotingForm(admin, { name, opensAt, closesAt });
    return setOptions(admin, form.form_ref, labels);
  };
  const notOpen = await make('Not open', ['N1', 'N2'], now + 60_000, now + 120_000);
  const closed = await make('Closed', ['C1', 'C2'], now + 60_000, now + 120_000);
  const open = await make('Open', ['O1', 'O2'], now + 60_000, now + 600_000);
  const other = await make('Other', ['X1', 'X2'], now + 60_000, now + 600_000);
  await admin.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 3701' });
  const voter = await signedInVoter(context, '+852 9000 3701');
  return { now, admin, voter, notOpen, closed, open, other };
}

test('TST-37: cast a ballot — the seven refusal conditions in the specification\'s order', async () => {
  await withSystem({}, async (context) => {
    const { now, voter, notOpen, closed, open, other } = await precedenceSetup(context);

    context.clock.set(now + 30_000);
    // not_signed_in before form_not_found.
    expectRefusal(await castBallot(context.client(), ABSENT, []), 'not_signed_in');
    // form_not_found before form_not_open.
    expectRefusal(await castBallot(voter, ABSENT, []), 'form_not_found');
    // form_not_open before invalid_option.
    expectRefusal(await castBallot(voter, notOpen.form_ref, [other.options[0].option_ref]), 'form_not_open');

    context.clock.set(now + 70_000);
    // invalid_option (foreign option) before multiple_options.
    expectRefusal(
      await castBallot(voter, open.form_ref, [other.options[0].option_ref, open.options[0].option_ref]),
      'invalid_option',
    );
    // multiple_options before already_voted.
    expectRefusal(await castBallot(voter, open.form_ref, [open.options[0].option_ref, open.options[1].option_ref]), 'multiple_options');
    assert.equal(withStore(context.storePath, (database) => ballotCountFromStore(database, open.form_ref)), 0);
    expectSuccess(await castBallot(voter, open.form_ref, [open.options[0].option_ref]), 201);
    // already_voted is last: the second attempt names one valid option and is refused already_voted.
    expectRefusal(await castBallot(voter, open.form_ref, [open.options[1].option_ref]), 'already_voted');

    context.clock.set(now + 130_000);
    // form_closed before invalid_option.
    expectRefusal(await castBallot(voter, closed.form_ref, [other.options[0].option_ref]), 'form_closed');
  });
});

test('TST-38: administrator changes a form — not_administrator → form_not_found → form_closed → options_frozen', async () => {
  await withSystem({}, async (context) => {
    const { now, admin } = await precedenceSetup(context);
    const absentOptions = { options: [{ label: 'X' }] };

    // not_administrator before form_not_found.
    expectRefusal(await context.client().put(`/api/forms/${ABSENT}/options`, absentOptions), 'not_administrator');
    // form_not_found before anything else.
    expectRefusal(await admin.put(`/api/forms/${ABSENT}/options`, absentOptions), 'form_not_found');

    // form_closed before options_frozen: a closed form has also opened.
    context.clock.set(now + 130_000);
    const closedForm = await createVotingForm(admin, { name: 'Closed form', opensAt: now + 60_000, closesAt: now + 120_000 });
    expectRefusal(await admin.put(`/api/forms/${closedForm.form_ref}/options`, absentOptions), 'form_closed');

    // options_frozen for a form that has opened and has not closed.
    context.clock.set(now + 70_000);
    const openForm = await createVotingForm(admin, { name: 'Open form', opensAt: now + 60_000, closesAt: now + 600_000 });
    expectRefusal(await admin.put(`/api/forms/${openForm.form_ref}/options`, absentOptions), 'options_frozen');
  });
});

test('TST-39: delete — not_administrator → form_not_found → form_has_ballots, and no phase condition', async () => {
  await withSystem({}, async (context) => {
    const { now, admin } = await precedenceSetup(context);
    // not_administrator before form_not_found.
    expectRefusal(await context.client().delete(`/api/forms/${ABSENT}`), 'not_administrator');
    // form_not_found.
    expectRefusal(await admin.delete(`/api/forms/${ABSENT}`), 'form_not_found');

    // form_has_ballots.
    const form = await createVotingForm(admin, { name: 'Balloted', opensAt: now + 60_000, closesAt: now + 600_000 });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    await admin.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 3901' });
    context.clock.set(now + 70_000);
    const voter = await signedInVoter(context, '+852 9000 3901');
    expectSuccess(await castBallot(voter, form.form_ref, [withOptions.options[0].option_ref]), 201);
    expectRefusal(await admin.delete(`/api/forms/${form.form_ref}`), 'form_has_ballots');

    // No form_closed step in the delete precedence: a closed form holding no ballots is deletable.
    const closedEmpty = await createVotingForm(admin, { name: 'Closed empty', opensAt: now + 60_000, closesAt: now + 120_000 });
    context.clock.set(now + 130_000);
    expectSuccess(await admin.delete(`/api/forms/${closedEmpty.form_ref}`), 200);
  });
});

test('TST-40: voter sign-in — account_not_found → code_delivery_failed → wrong_sign_in_code', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    await admin.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 4001' });

    // account_not_found before any code consideration.
    expectRefusal(
      await context.client().post('/api/voter/sign-in/start', { phone_number: '+852 0000 0000' }),
      'account_not_found',
    );

    // wrong_sign_in_code for a started sign-in.
    const client = context.client();
    const startResponse = await client.post('/api/voter/sign-in/start', { phone_number: '+852 9000 4001' });
    expectSuccess(startResponse, 200);
    expectRefusal(await client.post('/api/voter/sign-in/complete', { code: '999999' }), 'wrong_sign_in_code');
  });

  // code_delivery_failed precedes wrong_sign_in_code: a voter whose code never arrived is told that,
  // not that they typed the wrong code.
  const failingDelivery = createFailingDelivery({ failAttempts: [1], delegate: createSimulatedDelivery() });
  await withSystem({ delivery: failingDelivery }, async (context) => {
    const admin = await administrator(context);
    await admin.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 4002' });
    const client = context.client();
    expectRefusal(await client.post('/api/voter/sign-in/start', { phone_number: '+852 9000 4002' }), 'code_delivery_failed');
    expectRefusal(await client.post('/api/voter/sign-in/complete', { code: '123456' }), 'code_delivery_failed');
  });
});

test('TST-41: account creation — not_administrator → phone_taken', async () => {
  await withSystem({}, async (context) => {
    const admin = await administrator(context);
    await admin.post('/api/accounts', { name: 'Voter One', phone_number: '+852 9000 4101' });
    // not_administrator before phone_taken.
    expectRefusal(await context.client().post('/api/accounts', { name: 'Voter Two', phone_number: '+852 9000 4101' }), 'not_administrator');
    // phone_taken for the administrator.
    expectRefusal(await admin.post('/api/accounts', { name: 'Voter Two', phone_number: '+852 9000 4101' }), 'phone_taken');
  });
});

test('TST-42: final count — not_signed_in → form_not_found → final_count_not_available', async () => {
  await withSystem({}, async (context) => {
    const { now, voter, open } = await precedenceSetup(context);
    // not_signed_in before form_not_found.
    expectRefusal(await finalCount(context.client(), ABSENT), 'not_signed_in');
    // form_not_found before the phase.
    expectRefusal(await finalCount(voter, ABSENT), 'form_not_found');
    // final_count_not_available while open.
    context.clock.set(now + 70_000);
    expectRefusal(await finalCount(voter, open.form_ref), 'final_count_not_available');
  });
});

test('TST-43: live count — not_administrator → form_not_found, and the open-phase count', async () => {
  await withSystem({}, async (context) => {
    const { now, voter, open, notOpen, closed } = await precedenceSetup(context);
    const admin = await administrator(context);
    // not_administrator before form_not_found, for both a voter subject and an anonymous requester.
    expectRefusal(await liveCount(voter, ABSENT), 'not_administrator');
    expectRefusal(await liveCount(context.client(), ABSENT), 'not_administrator');
    // form_not_found for an administrator.
    expectRefusal(await liveCount(admin, ABSENT), 'form_not_found');
    // The positive case: administrator and open form.
    context.clock.set(now + 70_000);
    const live = expectSuccess(await liveCount(admin, open.form_ref), 200).body;
    assert.equal(live.count_available, true);
    assert.equal(live.phase, 'open');
    assert.equal(live.counts.length, open.options.length);
    // Outside the open phase: no count and no new refusal code (gap G-9).
    context.clock.set(now + 30_000);
    const before = expectSuccess(await liveCount(admin, notOpen.form_ref), 200).body;
    assert.equal(before.count_available, false);
    assert.equal(before.counts, null);
    assert.equal(before.refusal, undefined, 'the requirements define no refusal for this state');
    context.clock.set(now + 130_000);
    const after = expectSuccess(await liveCount(admin, closed.form_ref), 200).body;
    assert.equal(after.count_available, false);
    assert.equal(after.counts, null);
  });
});
