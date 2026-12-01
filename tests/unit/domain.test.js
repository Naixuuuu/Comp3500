/**
 * Unit tests for the pure domain rules: the phase function, the refusal capability and the
 * masked-phone value type. These are the rules every layer above reproduces nothing of.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { maskPhoneNumber } from '../../src/server/src/model/domain/masked-phone.js';
import { phaseOf, PHASE, remainingInterval } from '../../src/server/src/model/domain/phase.js';
import {
  createRefusalCapability,
  isRefusalCode,
  REFUSAL_CODES,
} from '../../src/server/src/model/domain/refusals.js';

test('phase: before opening, open, at and after closing (FR-15/FR-16/FR-17/FR-21)', () => {
  const opensAt = 1_000;
  const closesAt = 2_000;
  assert.equal(phaseOf(opensAt, closesAt, 999), PHASE.NOT_OPEN);
  assert.equal(phaseOf(opensAt, closesAt, 1_000), PHASE.OPEN);
  assert.equal(phaseOf(opensAt, closesAt, 1_999), PHASE.OPEN);
  assert.equal(phaseOf(opensAt, closesAt, 2_000), PHASE.CLOSED);
  assert.equal(phaseOf(opensAt, closesAt, 2_001), PHASE.CLOSED);
});

test('phase: a closing instant at or before the opening instant produces a form that never opens', () => {
  // Before the opening instant the form is not open whatever the closing instant is; from the
  // opening instant on, the same instant already satisfies "at or after closing", so it is closed.
  assert.equal(phaseOf(2_000, 2_000, 1_999), PHASE.NOT_OPEN);
  assert.equal(phaseOf(2_000, 2_000, 2_000), PHASE.CLOSED);
  assert.equal(phaseOf(2_000, 1_000, 1_500), PHASE.NOT_OPEN);
  assert.equal(phaseOf(2_000, 1_000, 2_000), PHASE.CLOSED);
});

test('remaining interval: none before opening is the caller’s decision; zero at and after closing', () => {
  assert.equal(remainingInterval(2_000, 1_000), 1_000);
  assert.equal(remainingInterval(2_000, 2_000), 0);
  assert.equal(remainingInterval(2_000, 2_500), 0);
});

test('refusal capability: the vocabulary is the specification’s seventeen codes, closed', () => {
  assert.equal(REFUSAL_CODES.length, 17);
  assert.equal(new Set(REFUSAL_CODES).size, 17);
  assert.ok(isRefusalCode('already_voted'));
  assert.equal(isRefusalCode('made_up_code'), false);
});

test('refusal capability: minted refusals carry code, operation and provenance; verify rejects copies', () => {
  const { mint, verify } = createRefusalCapability();
  const refusal = mint({ code: 'form_closed', operation: 'cast-ballot' });
  assert.equal(refusal.kind, 'refusal');
  assert.equal(refusal.code, 'form_closed');
  assert.equal(refusal.operation, 'cast-ballot');
  assert.equal(verify(refusal), true);
  assert.equal(verify({ kind: 'refusal', code: 'form_closed', operation: 'cast-ballot' }), false);
  assert.equal(verify({ ...refusal }), false);
  assert.equal(verify(null), false);
  assert.equal(verify(undefined), false);
});

test('refusal capability: an unknown code throws instead of reaching a response', () => {
  const { mint } = createRefusalCapability();
  assert.throws(() => mint({ code: 'expired', operation: 'cast-ballot' }), /unknown code/);
  assert.throws(() => mint({ code: 'form_closed', operation: '' }), /operation identity/);
});

test('refusal capability: two capabilities do not accept each other’s refusals', () => {
  const first = createRefusalCapability();
  const second = createRefusalCapability();
  const refusal = first.mint({ code: 'not_signed_in', operation: 'cast-ballot' });
  assert.equal(second.verify(refusal), false);
});

test('refusal capability: a start failure may carry the opaque session reference', () => {
  const { mint, verify } = createRefusalCapability();
  const refusal = mint({
    code: 'code_delivery_failed',
    operation: 'voter-sign-in-start',
    sessionRef: 'abcdef',
  });
  assert.equal(refusal.sessionRef, 'abcdef');
  assert.equal(verify(refusal), true);
  assert.throws(
    () => mint({ code: 'code_delivery_failed', operation: 'voter-sign-in-start', sessionRef: '' }),
    /session reference/,
  );
});

test('masked phone: the canonical mask is +************ and the last two national digits (ADR-011 Amendment 2)', () => {
  const masked = maskPhoneNumber('+85291234567');
  assert.equal(String(masked), '+************67');
  assert.equal(`${masked}`, '+************67');
  assert.equal(JSON.stringify(String(masked)).includes('852'), false);
  assert.equal(JSON.stringify(String(masked)).includes('9123'), false);
  assert.equal(Object.getOwnPropertyNames(masked).includes('phoneNumber'), false);
});

test('masked phone: the mask hides the canonical length as well as the calling code', () => {
  assert.equal(String(maskPhoneNumber('+33555')), '+************55');
});
