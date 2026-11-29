/**
 * Who may vote — CR-2 and CR-6.
 *
 * Pure: the caller supplies what the database knows (is the user on this form's roll, have they
 * already used it), and this module decides. Keeping it free of SQL is what makes the
 * single-vote rule testable without a database at all.
 */

export function checkEligibility({ onRoll, alreadyVoted }) {
  if (!onRoll) {
    return { ok: false, code: 'not_eligible', message: 'You are not entitled to vote in this form' };
  }
  if (alreadyVoted) {
    return { ok: false, code: 'already_voted', message: 'You have already voted in this form' };
  }
  return { ok: true, code: null, message: '' };
}

/** The chosen option must belong to this form — CR-2. */
export function checkOption({ options, optionId }) {
  const found = options.find((o) => o.id === Number(optionId));
  if (!found) {
    return { ok: false, code: 'option_not_in_form', message: 'That option is not on this form' };
  }
  return { ok: true, option: found, code: null, message: '' };
}
