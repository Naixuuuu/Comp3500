/**
 * The refusal-code vocabulary.
 *
 * The codes are the specification's (`docs/02-specification.md` §3.0) and the precedence is part
 * of the observable behaviour. The domain owns the vocabulary so that no other layer can introduce
 * a code: `application/policies` return values from this list or a decision, and the presentation
 * layer carries a code through unchanged.
 */

export const REFUSAL_CODE = Object.freeze({
  NOT_ADMINISTRATOR: 'not_administrator',
  WRONG_CREDENTIALS: 'wrong_credentials',
  NOT_SIGNED_IN: 'not_signed_in',
  WRONG_SIGN_IN_CODE: 'wrong_sign_in_code',
  CODE_DELIVERY_FAILED: 'code_delivery_failed',
  ACCOUNT_NOT_FOUND: 'account_not_found',
  FORM_NOT_FOUND: 'form_not_found',
  FORM_NOT_OPEN: 'form_not_open',
  FORM_CLOSED: 'form_closed',
  INVALID_OPTION: 'invalid_option',
  MULTIPLE_OPTIONS: 'multiple_options',
  ALREADY_VOTED: 'already_voted',
  FORM_HAS_BALLOTS: 'form_has_ballots',
  OPTIONS_FROZEN: 'options_frozen',
  PHONE_TAKEN: 'phone_taken',
  FINAL_COUNT_NOT_AVAILABLE: 'final_count_not_available',
});

/** The closed set of stable refusal codes, in the order the specification lists them. */
export const REFUSAL_CODES = Object.freeze(Object.values(REFUSAL_CODE));

export function isRefusalCode(value) {
  return typeof value === 'string' && REFUSAL_CODES.includes(value);
}
