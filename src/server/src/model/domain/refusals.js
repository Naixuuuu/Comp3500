/**
 * The refusal-code vocabulary and the refusal minting capability (ADR-006).
 *
 * Refusals are values, not exceptions: an operation returns a typed refusal, and the only way to
 * create one is to mint it here. The mint function is distributed to the rule parts (identity and
 * application services); the verify function is distributed to the HTTP edge. A value that looks
 * like a refusal but was not minted by this capability is a fault, not a refusal — that is the
 * behavioural half of the C-4 boundary (B-1b).
 *
 * The codes are the seventeen stable codes of `docs/02-specification.md` §3.0. The vocabulary is
 * closed: minting an unknown code is a programming defect and throws, so no part can invent an
 * eighteenth code and have it reach a response. **A new code is therefore a five-place change** -
 * this array, the status map in `views.js`, `docs/02` §3.0, `docs/08` §2.3, and the checks that
 * count them - and `CR-D41` is the change that proved it, because the first attempt skipped this
 * array and the refusal became a 500.
 */

export const REFUSAL_CODES = Object.freeze([
  'not_administrator',
  'wrong_credentials',
  'not_signed_in',
  'wrong_sign_in_code',
  'code_delivery_failed',
  'account_not_found',
  'form_not_found',
  'form_not_open',
  'form_closed',
  'invalid_option',
  'multiple_options',
  'already_voted',
  'form_has_ballots',
  'options_frozen',
  'phone_taken',
  'final_count_not_available',
  // CR-D41: a closing instant that is not after the opening instant.
  'closing_time_not_after_opening',
]);

export function isRefusalCode(value) {
  return typeof value === 'string' && REFUSAL_CODES.includes(value);
}

/**
 * Create the one mint/verify pair the composition root distributes. The provenance is a private
 * `WeakSet` inside this closure: no import, no export and no symbol check can forge a member, and a
 * refusal that is copied or rebuilt as a plain object loses its provenance.
 *
 * `sessionRef` is the one extra value a refusal may carry. Voter sign-in start returns
 * `code_delivery_failed` after the started sign-in record and its audit event already exist (FR-27);
 * the browser must keep the session reference so the voter can complete after the administrator
 * re-issues the code. The reference is an opaque transport value supplied by the identity part, not
 * a rule and not personal data, so the refusal value is where it travels. A refusal still changes
 * nothing a rule forbids: the sign-in row was created, not changed.
 *
 * @returns {{mint: (input: {code: string, operation: string, sessionRef?: string}) => object,
 *            verify: (value: unknown) => boolean}}
 */
export function createRefusalCapability() {
  const provenance = new WeakSet();

  function mint({ code, operation, sessionRef }) {
    if (!isRefusalCode(code)) {
      throw new Error(`cannot mint a refusal with an unknown code: ${String(code)}`);
    }
    if (typeof operation !== 'string' || operation.length === 0) {
      throw new Error('cannot mint a refusal without the operation identity');
    }
    if (sessionRef !== undefined && (typeof sessionRef !== 'string' || sessionRef.length === 0)) {
      throw new Error('a refusal may only carry a non-empty opaque session reference');
    }
    const refusal = Object.freeze(
      sessionRef === undefined
        ? { kind: 'refusal', code, operation }
        : { kind: 'refusal', code, operation, sessionRef },
    );
    provenance.add(refusal);
    return refusal;
  }

  function verify(value) {
    return value !== null && typeof value === 'object' && provenance.has(value);
  }

  return Object.freeze({ mint, verify });
}
