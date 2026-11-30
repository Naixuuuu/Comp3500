/**
 * TST-37 … TST-43, TST-8, TST-14, TST-29, TST-31 — the unit layer of the refusal precedence.
 *
 * `docs/02-specification.md` §3.0 fixes seven precedence orders and says the order is part of the
 * observable behaviour. The policies are pure functions over facts (`docs/07-modules.md` §4.5), so
 * the exact decision for a combined-facts case can be asserted here, before the integration tests
 * make the same requests through the interface.
 *
 * Each assertion is the code that the specification names for that combination; a reordering of the
 * checks fails it even when every individual check is right.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PHASE } from '../../src/server/src/domain/phase.js';
import {
  administratorOnlyDecision,
  administratorSignInDecision,
  castBallotDecision,
  changeVotingFormDecision,
  completeVoterSignInDecision,
  createAccountDecision,
  deleteVotingFormDecision,
  finalCountDecision,
  liveCountDecision,
  positionedOptionSet,
  reissueSignInCodeDecision,
  startVoterSignInDecision,
} from '../../src/server/src/domain/policies.js';
import { REFUSAL_CODE } from '../../src/server/src/domain/refusals.js';

const ref = (suffix) => `0000000000000000000000000000000${suffix}`;

// ---------------------------------------------------------------------------------------------
// TST-37 — cast a ballot: not_signed_in → form_not_found → form_not_open → form_closed
//          → invalid_option → multiple_options → already_voted
// ---------------------------------------------------------------------------------------------

function castDecision(overrides = {}) {
  return castBallotDecision({
    signedIn: false,
    formFound: false,
    phase: undefined,
    optionRefs: [],
    formOptionRefs: [],
    alreadyVoted: false,
    ...overrides,
  });
}

test('TST-37 (unit): not signed in wins over a form that does not exist', () => {
  assert.deepEqual(castDecision({ signedIn: false, formFound: false }), {
    refusal: REFUSAL_CODE.NOT_SIGNED_IN,
  });
});

test('TST-37 (unit): signed in + form absent → form_not_found', () => {
  assert.deepEqual(castDecision({ signedIn: true, formFound: false }), {
    refusal: REFUSAL_CODE.FORM_NOT_FOUND,
  });
});

test('TST-37 (unit): not open wins over a foreign option', () => {
  assert.deepEqual(
    castDecision({ signedIn: true, formFound: true, phase: PHASE.NOT_OPEN, optionRefs: [ref('b')] }),
    { refusal: REFUSAL_CODE.FORM_NOT_OPEN },
  );
});

test('TST-37 (unit): closed wins over a foreign option', () => {
  assert.deepEqual(
    castDecision({ signedIn: true, formFound: true, phase: PHASE.CLOSED, optionRefs: [ref('b')] }),
    { refusal: REFUSAL_CODE.FORM_CLOSED },
  );
});

test('TST-37 (unit): a foreign option wins over the count of options (ownership check first)', () => {
  assert.deepEqual(
    castDecision({
      signedIn: true,
      formFound: true,
      phase: PHASE.OPEN,
      optionRefs: [ref('a'), ref('b')],
      formOptionRefs: [ref('a')],
    }),
    { refusal: REFUSAL_CODE.INVALID_OPTION },
  );
});

test('TST-37 (unit): no option named → invalid_option', () => {
  assert.deepEqual(
    castDecision({ signedIn: true, formFound: true, phase: PHASE.OPEN, optionRefs: [], formOptionRefs: [ref('a')] }),
    { refusal: REFUSAL_CODE.INVALID_OPTION },
  );
});

test('TST-37 (unit): two valid options → multiple_options', () => {
  assert.deepEqual(
    castDecision({
      signedIn: true,
      formFound: true,
      phase: PHASE.OPEN,
      optionRefs: [ref('a'), ref('b')],
      formOptionRefs: [ref('a'), ref('b')],
    }),
    { refusal: REFUSAL_CODE.MULTIPLE_OPTIONS },
  );
});

test('TST-37 (unit): already_voted is the last decision, after every option rule', () => {
  assert.deepEqual(
    castDecision({
      signedIn: true,
      formFound: true,
      phase: PHASE.OPEN,
      optionRefs: [ref('a')],
      formOptionRefs: [ref('a')],
      alreadyVoted: true,
    }),
    { refusal: REFUSAL_CODE.ALREADY_VOTED },
  );
  // A second attempt that also names a foreign option is invalid_option, not already_voted.
  assert.deepEqual(
    castDecision({
      signedIn: true,
      formFound: true,
      phase: PHASE.OPEN,
      optionRefs: [ref('b')],
      formOptionRefs: [ref('a')],
      alreadyVoted: true,
    }),
    { refusal: REFUSAL_CODE.INVALID_OPTION },
  );
});

test('TST-37 (unit): one valid option is accepted, and a repeated reference names one option', () => {
  assert.deepEqual(
    castDecision({
      signedIn: true,
      formFound: true,
      phase: PHASE.OPEN,
      optionRefs: [ref('a')],
      formOptionRefs: [ref('a')],
    }),
    { accepted: true, optionRef: ref('a') },
  );
  assert.deepEqual(
    castDecision({
      signedIn: true,
      formFound: true,
      phase: PHASE.OPEN,
      optionRefs: [ref('a'), ref('a')],
      formOptionRefs: [ref('a')],
    }),
    { accepted: true, optionRef: ref('a') },
    'a repeated reference to the same option is not a second option',
  );
});

// ---------------------------------------------------------------------------------------------
// TST-38 — administrator changes a voting form:
//          not_administrator → form_not_found → form_closed → options_frozen
// ---------------------------------------------------------------------------------------------

test('TST-38 (unit): not_administrator wins over a form that does not exist', () => {
  assert.equal(
    changeVotingFormDecision({ change: 'options', isAdministrator: false, formFound: false, phase: undefined }),
    REFUSAL_CODE.NOT_ADMINISTRATOR,
  );
});

test('TST-38 (unit): administrator + form absent → form_not_found', () => {
  assert.equal(
    changeVotingFormDecision({ change: 'options', isAdministrator: true, formFound: false, phase: undefined }),
    REFUSAL_CODE.FORM_NOT_FOUND,
  );
});

test('TST-38 (unit): a closed form returns form_closed, not options_frozen, for an options change', () => {
  assert.equal(
    changeVotingFormDecision({ change: 'options', isAdministrator: true, formFound: true, phase: PHASE.CLOSED }),
    REFUSAL_CODE.FORM_CLOSED,
  );
});

test('TST-38 (unit): an open form refuses an options change with options_frozen', () => {
  assert.equal(
    changeVotingFormDecision({ change: 'options', isAdministrator: true, formFound: true, phase: PHASE.OPEN }),
    REFUSAL_CODE.OPTIONS_FROZEN,
  );
});

test('TST-38 (unit): before opening, an options change is allowed; a closing-time change is allowed', () => {
  assert.equal(
    changeVotingFormDecision({ change: 'options', isAdministrator: true, formFound: true, phase: PHASE.NOT_OPEN }),
    null,
  );
  assert.equal(
    changeVotingFormDecision({ change: 'closing_time', isAdministrator: true, formFound: true, phase: PHASE.OPEN }),
    null,
    'changing the closing time is allowed while open (FR-20); options_frozen does not apply',
  );
  assert.equal(
    changeVotingFormDecision({ change: 'closing_time', isAdministrator: true, formFound: true, phase: PHASE.CLOSED }),
    REFUSAL_CODE.FORM_CLOSED,
  );
});

// ---------------------------------------------------------------------------------------------
// TST-39 — delete: not_administrator → form_not_found → form_has_ballots (no phase condition)
// ---------------------------------------------------------------------------------------------

test('TST-39 (unit): delete precedence and the absence of a phase condition', () => {
  assert.equal(
    deleteVotingFormDecision({ isAdministrator: false, formFound: false, ballotCount: 0 }),
    REFUSAL_CODE.NOT_ADMINISTRATOR,
  );
  assert.equal(
    deleteVotingFormDecision({ isAdministrator: true, formFound: false, ballotCount: 0 }),
    REFUSAL_CODE.FORM_NOT_FOUND,
  );
  assert.equal(
    deleteVotingFormDecision({ isAdministrator: true, formFound: true, ballotCount: 1 }),
    REFUSAL_CODE.FORM_HAS_BALLOTS,
  );
  assert.equal(deleteVotingFormDecision({ isAdministrator: true, formFound: true, ballotCount: 0 }), null);
});

// ---------------------------------------------------------------------------------------------
// TST-40 — voter sign-in: account_not_found → code_delivery_failed → wrong_sign_in_code
// ---------------------------------------------------------------------------------------------

test('TST-40 (unit): an unknown account at the start step and the completion-step order', () => {
  assert.equal(startVoterSignInDecision({ accountFound: false }), REFUSAL_CODE.ACCOUNT_NOT_FOUND);
  assert.equal(startVoterSignInDecision({ accountFound: true }), null);

  // Delivery failure is reported before the code check: the voter is told the code never came,
  // not that they typed the wrong code.
  assert.equal(
    completeVoterSignInDecision({
      alreadyCompleted: false,
      voterSignInStarted: true,
      deliveryFailed: true,
      codeMatches: false,
    }),
    REFUSAL_CODE.CODE_DELIVERY_FAILED,
  );
  assert.equal(
    completeVoterSignInDecision({
      alreadyCompleted: false,
      voterSignInStarted: false,
      deliveryFailed: false,
      codeMatches: false,
    }),
    REFUSAL_CODE.WRONG_SIGN_IN_CODE,
    'no started voter sign-in means there is no code to match',
  );
  assert.equal(
    completeVoterSignInDecision({
      alreadyCompleted: false,
      voterSignInStarted: true,
      deliveryFailed: false,
      codeMatches: true,
    }),
    null,
  );
});

// ---------------------------------------------------------------------------------------------
// TST-41 — account creation: not_administrator → phone_taken
// ---------------------------------------------------------------------------------------------

test('TST-41 (unit): not_administrator wins over a taken phone number', () => {
  assert.equal(
    createAccountDecision({ isAdministrator: false, phoneTaken: true }),
    REFUSAL_CODE.NOT_ADMINISTRATOR,
  );
  assert.equal(createAccountDecision({ isAdministrator: true, phoneTaken: true }), REFUSAL_CODE.PHONE_TAKEN);
  assert.equal(createAccountDecision({ isAdministrator: true, phoneTaken: false }), null);
});

// ---------------------------------------------------------------------------------------------
// TST-42 and TST-43 — the two counts
// ---------------------------------------------------------------------------------------------

test('TST-42 (unit): final count precedence: not_signed_in → form_not_found → final_count_not_available', () => {
  assert.equal(
    finalCountDecision({ signedIn: false, formFound: false, phase: undefined }),
    REFUSAL_CODE.NOT_SIGNED_IN,
  );
  assert.equal(finalCountDecision({ signedIn: true, formFound: false, phase: undefined }), REFUSAL_CODE.FORM_NOT_FOUND);
  assert.equal(
    finalCountDecision({ signedIn: true, formFound: true, phase: PHASE.OPEN }),
    REFUSAL_CODE.FINAL_COUNT_NOT_AVAILABLE,
  );
  assert.equal(finalCountDecision({ signedIn: true, formFound: true, phase: PHASE.CLOSED }), null);
});

test('TST-43 (unit): live count precedence and the gap G-9 availability answer', () => {
  assert.deepEqual(liveCountDecision({ isAdministrator: false, formFound: false, phase: undefined }), {
    refusal: REFUSAL_CODE.NOT_ADMINISTRATOR,
  });
  assert.deepEqual(liveCountDecision({ isAdministrator: true, formFound: false, phase: undefined }), {
    refusal: REFUSAL_CODE.FORM_NOT_FOUND,
  });
  assert.deepEqual(liveCountDecision({ isAdministrator: true, formFound: true, phase: PHASE.OPEN }), {
    available: true,
  });
  // Gap G-9: outside the open phase the operation succeeds and reports no count; no refusal code
  // is invented for it. AC-29.x does not depend on this case.
  assert.deepEqual(liveCountDecision({ isAdministrator: true, formFound: true, phase: PHASE.NOT_OPEN }), {
    available: false,
  });
  assert.deepEqual(liveCountDecision({ isAdministrator: true, formFound: true, phase: PHASE.CLOSED }), {
    available: false,
  });
});

// ---------------------------------------------------------------------------------------------
// The entitlement rule shared by every administrator operation (TST-8, TST-14, TST-29, TST-31)
// ---------------------------------------------------------------------------------------------

test('TST-14/TST-29/TST-31 (unit): only a completed administrator subject passes the entitlement check', () => {
  assert.equal(administratorOnlyDecision({ isAdministrator: false }), REFUSAL_CODE.NOT_ADMINISTRATOR);
  assert.equal(administratorOnlyDecision({ isAdministrator: true }), null);
  assert.equal(administratorSignInDecision({ credentialMatches: false }), REFUSAL_CODE.WRONG_CREDENTIALS);
  assert.equal(administratorSignInDecision({ credentialMatches: true }), null);
  assert.equal(reissueSignInCodeDecision({ isAdministrator: false }), REFUSAL_CODE.NOT_ADMINISTRATOR);
});

// ---------------------------------------------------------------------------------------------
// The option-set rule (TST-10): positions come from the supplied order, replacing the whole set
// ---------------------------------------------------------------------------------------------

test('TST-10 (unit): the option set is positioned from the supplied order', () => {
  assert.deepEqual(positionedOptionSet(['One', 'Two', 'Three']), [
    { label: 'One', position: 0 },
    { label: 'Two', position: 1 },
    { label: 'Three', position: 2 },
  ]);
  assert.deepEqual(positionedOptionSet([]), [], 'a zero-option form is permitted (gap G-7)');
});
