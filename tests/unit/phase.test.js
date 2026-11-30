/**
 * TST-15, TST-16, TST-17, TST-20, TST-21, TST-22 — the unit layer.
 *
 * The layer rule (`docs/09-verification.md` §2.1): a unit test has no database, no HTTP and no clock
 * of its own. Every instant is passed in as a value; the domain cannot read a clock (ADR-5), which
 * is the tripwire that makes these tests possible and makes them exact.
 *
 * The falsifier of each case: the phase or the remaining interval would differ at the boundary if
 * the comparison (< versus <=, and the clamping) were wrong. A one-millisecond error fails these.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { phaseOf, PHASE, remainingMilliseconds } from '../../src/server/src/domain/phase.js';

const OPEN = Date.UTC(2026, 11, 1, 12, 0, 0);
const CLOSE = OPEN + 60_000;

test('TST-15/AC-15.1 (unit): before the opening instant the phase is not_open', () => {
  assert.equal(phaseOf(OPEN, CLOSE, OPEN - 1), PHASE.NOT_OPEN);
  assert.equal(phaseOf(OPEN, CLOSE, OPEN - 3_600_000), PHASE.NOT_OPEN);
});

test('TST-17/AC-17.1 (unit): one millisecond before opening is still before opening', () => {
  // The spec's opening time is "the moment at which the form starts accepting ballots"; a phase
  // that turned open one millisecond early would accept a ballot AC-17.1 requires to be refused.
  assert.equal(phaseOf(OPEN, CLOSE, OPEN - 1), PHASE.NOT_OPEN);
});

test('TST-16 boundary (unit): the opening instant itself is open (B-2)', () => {
  assert.equal(phaseOf(OPEN, CLOSE, OPEN), PHASE.OPEN);
});

test('TST-21/AC-21.1 and AC-21.2 (unit): the closing instant is already closed', () => {
  assert.equal(phaseOf(OPEN, CLOSE, CLOSE - 1), PHASE.OPEN);
  assert.equal(phaseOf(OPEN, CLOSE, CLOSE), PHASE.CLOSED);
  assert.equal(phaseOf(OPEN, CLOSE, CLOSE + 1), PHASE.CLOSED);
});

test('TST-22 (unit): a closed form stays closed for every later instant (no reopen)', () => {
  for (const later of [CLOSE + 1, CLOSE + 86_400_000, CLOSE + 315_360_000_000]) {
    assert.equal(phaseOf(OPEN, CLOSE, later), PHASE.CLOSED);
  }
});

test('TST-16/AC-16.1 and AC-16.2 (unit): the remaining interval is closing minus now, exactly', () => {
  assert.equal(remainingMilliseconds(CLOSE, OPEN), 60_000);
  assert.equal(remainingMilliseconds(CLOSE, OPEN + 15_000), 45_000);
  assert.equal(remainingMilliseconds(CLOSE, CLOSE - 1), 1);
  // Two observations separated by a known interval differ by exactly that interval.
  const first = remainingMilliseconds(CLOSE, OPEN + 10_000);
  const second = remainingMilliseconds(CLOSE, OPEN + 25_000);
  assert.equal(first - second, 15_000);
});

test('TST-16/AC-16.3 (unit): at the closing instant the remaining interval is zero', () => {
  assert.equal(remainingMilliseconds(CLOSE, CLOSE), 0);
});

test('TST-16/AC-16.4 (unit): after the closing instant the remaining interval is never positive', () => {
  for (const later of [CLOSE + 1, CLOSE + 3_600_000]) {
    assert.equal(remainingMilliseconds(CLOSE, later), 0);
  }
});

test('TST-20 (unit): the countdown target is the closing time value it is given (AC-20.2)', () => {
  // The remaining interval is a pure function of the close instant; a changed close instant moves
  // both the countdown and the acceptance boundary because both are decided from the same value.
  const changed = CLOSE + 120_000;
  assert.equal(remainingMilliseconds(changed, OPEN + 1000), changed - (OPEN + 1000));
  assert.equal(phaseOf(OPEN, changed, CLOSE), PHASE.OPEN, 'moving the close later keeps the form open');
  assert.equal(phaseOf(OPEN, changed, changed), PHASE.CLOSED, 'the new close instant stops ballots');
});

test('phase follows the sampled instant with no stored state (B-12 control)', () => {
  // The phase is a function of the instant passed in. Moving the instant backwards cannot be
  // remembered anywhere, because no stored phase exists (ADR-3); the function must simply follow.
  assert.equal(phaseOf(OPEN, CLOSE, OPEN + 10_000), PHASE.OPEN);
  assert.equal(phaseOf(OPEN, CLOSE, OPEN - 10_000), PHASE.NOT_OPEN);
});

test('gap G-6 design conformance: closing at or before opening never opens (not an acceptance test)', () => {
  // The requirements fix no rule for an unconstrained closing-time value; this records the design's
  // stated consequence (ADR-3 §6). It is not asserted as an acceptance criterion.
  const closesBeforeOpens = OPEN - 1000;
  assert.equal(phaseOf(OPEN, closesBeforeOpens, OPEN - 2000), PHASE.NOT_OPEN);
  assert.equal(phaseOf(OPEN, closesBeforeOpens, OPEN), PHASE.CLOSED);
});
