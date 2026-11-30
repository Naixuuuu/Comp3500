/**
 * The per-operation decision policies.
 *
 * `docs/04-architecture.md` §8 fixes one policy per operation, each returning the ordered
 * decisions the specification's precedence table names (`docs/02-specification.md` §3.0). The
 * policies are pure: the caller gathers the facts (a sign-in subject, whether the form exists, the
 * phase, the options of the form, the who-voted record) and passes them as values; the policy
 * returns the first refusal, or a decision. A refusal is returned as a value from
 * `domain/refusals.js`; no interface text, store access, clock read, randomness or transport
 * concept appears here (ADR-5).
 *
 * The order of the checks in each function is the observable behaviour. Tests assert exact
 * codes, so a reordering is a defect even when every individual check is right.
 */

import { PHASE } from './phase.js';
import { REFUSAL_CODE } from './refusals.js';

/**
 * The administrator-only pre-check. It is the first step of every administrator operation, so a
 * voter subject and an unauthenticated requester both receive `not_administrator` before any other
 * condition is considered (invariant I-6).
 */
export function administratorOnlyDecision({ isAdministrator }) {
  return isAdministrator ? null : REFUSAL_CODE.NOT_ADMINISTRATOR;
}

// ---------------------------------------------------------------------------------------------
// Casting a ballot — `docs/02-specification.md` §3.0 item 1:
//   not_signed_in → form_not_found → form_not_open → form_closed
//   → invalid_option → multiple_options → already_voted
// ---------------------------------------------------------------------------------------------

/**
 * @param {object} facts
 * @param {boolean} facts.signedIn          a completed voter sign-in on an account exists
 * @param {boolean} facts.formFound
 * @param {string|undefined} facts.phase    only when the form was found
 * @param {string[]} facts.optionRefs       the option references the request named
 * @param {string[]} facts.formOptionRefs   every option reference belonging to the form
 * @param {boolean} facts.alreadyVoted      the account already holds a who-voted record
 * @returns {{refusal: string}|{accepted: true, optionRef: string}}
 */
export function castBallotDecision({
  signedIn,
  formFound,
  phase,
  optionRefs,
  formOptionRefs,
  alreadyVoted,
}) {
  if (!signedIn) return { refusal: REFUSAL_CODE.NOT_SIGNED_IN };
  if (!formFound) return { refusal: REFUSAL_CODE.FORM_NOT_FOUND };
  if (phase === PHASE.NOT_OPEN) return { refusal: REFUSAL_CODE.FORM_NOT_OPEN };
  if (phase === PHASE.CLOSED) return { refusal: REFUSAL_CODE.FORM_CLOSED };

  // "No option named, or any named option not belonging to that voting form" is one condition:
  // a foreign option and a missing option are both `invalid_option` (FR-4, AC-4.3, AC-4.1).
  const knownOptions = new Set(formOptionRefs);
  if (optionRefs.length === 0 || optionRefs.some((ref) => !knownOptions.has(ref))) {
    return { refusal: REFUSAL_CODE.INVALID_OPTION };
  }

  // Only after the ownership check: a request naming two foreign options is `invalid_option`,
  // not `multiple_options` (the precedence says "more than one option named, after the previous
  // check"). Two references to the same option name one option; a repeated reference is not a
  // second option.
  const namedOptions = new Set(optionRefs);
  if (namedOptions.size > 1) return { refusal: REFUSAL_CODE.MULTIPLE_OPTIONS };

  if (alreadyVoted) return { refusal: REFUSAL_CODE.ALREADY_VOTED };

  return { accepted: true, optionRef: optionRefs[0] };
}

// ---------------------------------------------------------------------------------------------
// Administrator changes a voting form — §3.0 item 2:
//   not_administrator → form_not_found → form_closed → options_frozen
// The closing-time change is the same operation without the `options_frozen` condition: changing
// the closing time is allowed while the form is open, and only `form_closed` stops it (FR-20).
// ---------------------------------------------------------------------------------------------

/**
 * @param {object} facts
 * @param {'options'|'closing_time'} facts.change
 * @param {boolean} facts.isAdministrator
 * @param {boolean} facts.formFound
 * @param {string|undefined} facts.phase
 * @returns {string|null} first refusal code, or null when the change may be applied
 */
export function changeVotingFormDecision({ change, isAdministrator, formFound, phase }) {
  if (!isAdministrator) return REFUSAL_CODE.NOT_ADMINISTRATOR;
  if (!formFound) return REFUSAL_CODE.FORM_NOT_FOUND;
  if (phase === PHASE.CLOSED) return REFUSAL_CODE.FORM_CLOSED;
  // The options freeze at the opening instant; before it they may be replaced as a whole. A
  // closing-time change is not an option change and is not subject to this condition (FR-20).
  if (change === 'options' && phase === PHASE.OPEN) return REFUSAL_CODE.OPTIONS_FROZEN;
  return null;
}

// ---------------------------------------------------------------------------------------------
// Administrator deletes a voting form — §3.0 item 3:
//   not_administrator → form_not_found → form_has_ballots
// Deletion is not a change: no phase condition applies. A closed form holding no recorded ballots
// is not protected from deletion by any stated rule (FR-13 notes, ADR-10 item 5).
// ---------------------------------------------------------------------------------------------

export function deleteVotingFormDecision({ isAdministrator, formFound, ballotCount }) {
  if (!isAdministrator) return REFUSAL_CODE.NOT_ADMINISTRATOR;
  if (!formFound) return REFUSAL_CODE.FORM_NOT_FOUND;
  if (ballotCount > 0) return REFUSAL_CODE.FORM_HAS_BALLOTS;
  return null;
}

// ---------------------------------------------------------------------------------------------
// Account creation — §3.0 item 5: not_administrator → phone_taken
// ---------------------------------------------------------------------------------------------

export function createAccountDecision({ isAdministrator, phoneTaken }) {
  if (!isAdministrator) return REFUSAL_CODE.NOT_ADMINISTRATOR;
  if (phoneTaken) return REFUSAL_CODE.PHONE_TAKEN;
  return null;
}

// ---------------------------------------------------------------------------------------------
// Voter sign-in — §3.0 item 4: account_not_found → code_delivery_failed → wrong_sign_in_code
// The precedence is split across the two steps of the flow: the account lookup happens when
// sign-in is started, and the delivery outcome and code check happen when it is completed.
// ---------------------------------------------------------------------------------------------

export function startVoterSignInDecision({ accountFound }) {
  return accountFound ? null : REFUSAL_CODE.ACCOUNT_NOT_FOUND;
}

/**
 * @param {object} facts
 * @param {boolean} facts.alreadyCompleted  this session's sign-in is already a completed voter sign-in
 * @param {boolean} facts.voterSignInStarted the sign-in exists and is a started voter sign-in
 * @param {boolean} facts.deliveryFailed     the recorded delivery outcome is a failure
 * @param {boolean} facts.codeMatches        the presented code matches the current code digest
 * @returns {string|null}
 */
export function completeVoterSignInDecision({
  alreadyCompleted,
  voterSignInStarted,
  deliveryFailed,
  codeMatches,
}) {
  // A session whose sign-in has already completed needs no second step; this is the voter flow's
  // form of UC-1 A1 and is not a failure.
  if (alreadyCompleted) return null;
  if (deliveryFailed) return REFUSAL_CODE.CODE_DELIVERY_FAILED;
  // A consumed or replaced code matches nothing, and so does a code presented with no started
  // sign-in at all; the register has no other condition for this request.
  if (!voterSignInStarted || !codeMatches) return REFUSAL_CODE.WRONG_SIGN_IN_CODE;
  return null;
}

// ---------------------------------------------------------------------------------------------
// Administrator sign-in — §3.0 item 5's separate row: wrong_credentials
// ---------------------------------------------------------------------------------------------

export function administratorSignInDecision({ credentialMatches }) {
  return credentialMatches ? null : REFUSAL_CODE.WRONG_CREDENTIALS;
}

// ---------------------------------------------------------------------------------------------
// Re-issue a sign-in code — the register contains only not_administrator. The operation is
// normally reached from the recorded-failure list; a re-issue for a sign-in without a recorded
// failure is the same operation rather than a new refusal (architecture §8).
// ---------------------------------------------------------------------------------------------

export function reissueSignInCodeDecision({ isAdministrator }) {
  return administratorOnlyDecision({ isAdministrator });
}

// ---------------------------------------------------------------------------------------------
// Counts — §3.0 items 6 and 7, plus the design's answer to gap G-9.
// ---------------------------------------------------------------------------------------------

/**
 * Live count — `not_administrator → form_not_found`. The design's answer to gap G-9
 * (`docs/04-architecture.md` §11): the count is returned only while the form is open; before
 * opening and after closing the operation succeeds and reports that no live count is available,
 * because the requirements define no refusal for that state (UC-11 A1).
 *
 * @returns {{refusal: string}|{available: boolean}}
 */
export function liveCountDecision({ isAdministrator, formFound, phase }) {
  if (!isAdministrator) return { refusal: REFUSAL_CODE.NOT_ADMINISTRATOR };
  if (!formFound) return { refusal: REFUSAL_CODE.FORM_NOT_FOUND };
  return { available: phase === PHASE.OPEN };
}

/**
 * Final count — `not_signed_in → form_not_found → final_count_not_available`. "Signed in" is any
 * completed sign-in subject, administrator or account (FR-30, AC-30.2).
 */
export function finalCountDecision({ signedIn, formFound, phase }) {
  if (!signedIn) return REFUSAL_CODE.NOT_SIGNED_IN;
  if (!formFound) return REFUSAL_CODE.FORM_NOT_FOUND;
  if (phase !== PHASE.CLOSED) return REFUSAL_CODE.FINAL_COUNT_NOT_AVAILABLE;
  return null;
}

// ---------------------------------------------------------------------------------------------
// The option set — a pure rule rather than a check: the option set is replaced as a whole and the
// positions are assigned from the order the administrator supplied (FR-10, data model §3.2).
// There is no uniqueness rule on labels and no minimum number of options (gaps G-7, G-11).
// ---------------------------------------------------------------------------------------------

export function positionedOptionSet(labels) {
  return labels.map((label, position) => ({ label, position }));
}
