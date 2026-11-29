/**
 * Pure domain rules. No database, no HTTP, no clock of their own — every rule is exercised at
 * an injected instant, including exactly on a boundary.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { phaseOf, canAcceptVotes, timeRemaining, validateWindow, PHASE }
  from '../src/domain/window.js';
import { checkEligibility, checkOption } from '../src/domain/eligibility.js';
import { tally } from '../src/domain/tally.js';

const T0 = Date.parse('2026-11-30T10:00:00.000Z');
const form = (over = {}) => ({
  status: 'open',
  opens_at: new Date(T0 - 3600_000).toISOString(),
  closes_at: new Date(T0 + 3600_000).toISOString(),
  ...over,
});

// ------------------------------------------------------------------ window phases
test('D1  a form is not_started before opens_at', () => {
  assert.equal(phaseOf(form(), T0 - 7200_000), PHASE.NOT_STARTED);
});

test('D2  a form is open strictly between the two boundaries', () => {
  assert.equal(phaseOf(form(), T0), PHASE.OPEN);
  assert.equal(phaseOf(form(), T0 - 1), PHASE.OPEN);
  assert.equal(phaseOf(form(), T0 + 1), PHASE.OPEN);
});

test('D3  exactly on closes_at the window is already ended', () => {
  // This is the customer's "归零时不允许再投票" rule: when the countdown reads zero, voting stops.
  const f = form({ closes_at: new Date(T0).toISOString() });
  assert.equal(phaseOf(f, T0), PHASE.ENDED);
  assert.equal(phaseOf(f, T0 - 1), PHASE.OPEN);
});

test('D4  exactly on opens_at the window is already open', () => {
  const f = form({ opens_at: new Date(T0).toISOString() });
  assert.equal(phaseOf(f, T0), PHASE.OPEN);
  assert.equal(phaseOf(f, T0 - 1), PHASE.NOT_STARTED);
});

// ------------------------------------------------------------------ acceptance
test('D5  a draft form accepts nothing even inside its window', () => {
  const r = canAcceptVotes(form({ status: 'draft' }), T0);
  assert.equal(r.ok, false);
  assert.equal(r.code, 'form_not_open');
});

test('D6  a closed form accepts nothing', () => {
  assert.equal(canAcceptVotes(form({ status: 'closed' }), T0).code, 'form_not_open');
});

test('D7  an open form outside its window is refused with the right code', () => {
  assert.equal(canAcceptVotes(form(), T0 - 7200_000).code, 'voting_not_started');
  assert.equal(canAcceptVotes(form(), T0 + 7200_000).code, 'voting_ended');
  assert.equal(canAcceptVotes(form(), T0).ok, true);
});

test('D8  timeRemaining counts to the boundary that is next', () => {
  const before = timeRemaining(form(), T0 - 5400_000);
  assert.equal(before.phase, PHASE.NOT_STARTED);
  assert.equal(before.ms, 1800_000);

  const during = timeRemaining(form(), T0);
  assert.equal(during.phase, PHASE.OPEN);
  assert.equal(during.ms, 3600_000);

  const after = timeRemaining(form(), T0 + 7200_000);
  assert.equal(after.phase, PHASE.ENDED);
  assert.equal(after.ms, 0);
});

// ------------------------------------------------------------------ window validation
test('D9  a window must end after it starts', () => {
  const bad = validateWindow(new Date(T0).toISOString(), new Date(T0).toISOString());
  assert.equal(bad.ok, false);
  assert.equal(bad.code, 'invalid_dates');

  const ok = validateWindow(new Date(T0).toISOString(), new Date(T0 + 1000).toISOString());
  assert.equal(ok.ok, true);
});

test('D10  an unparsable window is refused', () => {
  assert.equal(validateWindow('not-a-date', new Date(T0).toISOString()).ok, false);
});

// ------------------------------------------------------------------ eligibility
test('D11  not on the roll is not_eligible', () => {
  assert.equal(checkEligibility({ onRoll: false, alreadyVoted: false }).code, 'not_eligible');
});

test('D12  already voted is refused even when on the roll', () => {
  const r = checkEligibility({ onRoll: true, alreadyVoted: true });
  assert.equal(r.ok, false);
  assert.equal(r.code, 'already_voted');
});

test('D13  a clean voter passes', () => {
  assert.equal(checkEligibility({ onRoll: true, alreadyVoted: false }).ok, true);
});

test('D14  an option from another form is refused', () => {
  const options = [{ id: 1, label: 'A' }, { id: 2, label: 'B' }];
  assert.equal(checkOption({ options, optionId: 2 }).ok, true);
  assert.equal(checkOption({ options, optionId: 9 }).code, 'option_not_in_form');
});

// ------------------------------------------------------------------ tally
test('D15  the tally counts, sorts and shares correctly', () => {
  const options = [{ id: 1, label: 'A' }, { id: 2, label: 'B' }, { id: 3, label: 'C' }];
  const choices = [{ optionId: 2 }, { optionId: 2 }, { optionId: 1 }];
  const r = tally(options, choices);
  assert.equal(r.total, 3);
  assert.equal(r.failures, 0);
  assert.deepEqual(r.rows.map((x) => x.optionId), [2, 1, 3]);
  assert.equal(r.rows[0].votes, 2);
  assert.equal(r.rows[0].share, 66.7);
  assert.equal(r.rows[2].votes, 0);
});

test('D16  a ballot naming an unknown option is counted as a failure, not dropped silently', () => {
  const r = tally([{ id: 1, label: 'A' }], [{ optionId: 1 }, { optionId: 99 }]);
  assert.equal(r.total, 1);
  assert.equal(r.failures, 1);
});

test('D17  an empty tally has no division by zero', () => {
  const r = tally([{ id: 1, label: 'A' }], []);
  assert.equal(r.total, 0);
  assert.equal(r.rows[0].share, 0);
});
