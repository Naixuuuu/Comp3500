/**
 * The ballot validation rule (FR-3, FR-4) — what a ballot may name, decided before anything is
 * written.
 *
 * The order of the two refusals is the specification's, and the cast operation's ordered list writes
 * it out: `invalid_option` before `multiple_options` (`docs/02-specification.md` §3.0 list 1,
 * `docs/04-architecture.md` §3.6). "After the ownership check" is the deciding phrase: every named
 * option must belong to the ballot's voting form first, and only then does the number of named
 * options matter. A ballot naming no option and a ballot naming another form's option are the same
 * refusal — both are `invalid_option`.
 *
 * A pushed value is a decision, not an outcome: the accepted decision carries the one option
 * reference to store. The transaction that follows writes the ballot and nothing else.
 */

export const BALLOT_DECISION = Object.freeze({
  INVALID_OPTION: 'invalid_option',
  MULTIPLE_OPTIONS: 'multiple_options',
  ACCEPTED: 'accepted',
});

/**
 * @param {string[]} optionRefs the option references the request named (order irrelevant)
 * @param {{option_ref: string}[]} formOptions the options of the ballot's voting form
 * @returns {{decision: string, optionRef?: string}}
 */
export function decideBallot(optionRefs, formOptions) {
  if (!Array.isArray(optionRefs) || optionRefs.length === 0) {
    return { decision: BALLOT_DECISION.INVALID_OPTION };
  }
  const known = new Set(formOptions.map((option) => option.option_ref));
  if (optionRefs.some((optionRef) => !known.has(optionRef))) {
    return { decision: BALLOT_DECISION.INVALID_OPTION };
  }
  // The same option named twice is still one option (the record stores one option reference); two
  // distinct options are "more than one option". No requirement defines the duplicate case, and this
  // reading refuses nothing a voter could intend.
  const distinct = new Set(optionRefs);
  if (distinct.size > 1) {
    return { decision: BALLOT_DECISION.MULTIPLE_OPTIONS };
  }
  return { decision: BALLOT_DECISION.ACCEPTED, optionRef: optionRefs[0] };
}
