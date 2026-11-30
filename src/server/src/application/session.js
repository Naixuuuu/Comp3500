/**
 * The sign-in subject convention.
 *
 * Every operation that needs to know who is asking resolves the session-scoped sign-in reference
 * to a sign-in record and reads the subject kind from that record — never from a request field
 * (ADR-8). A *completed* sign-in is the only kind that grants anything; a started voter sign-in
 * does not count as signed in (FR-25, invariant I-11). This is shared by the identity, accounts,
 * forms, balloting and counts operations, so it lives in one place: if the rule were repeated, one
 * copy could slowly drift into accepting a started sign-in.
 */

/**
 * @param {{subject_kind: string, subject_ref: string, state: string}|undefined} signInRow the row
 *   resolved from the cookie, or `undefined` when the request carried no known sign-in reference
 * @returns {{completed: boolean, isAdministrator: boolean, isVoterAccount: boolean,
 *   accountRef: string|undefined}}
 */
export function sessionSubject(signInRow) {
  const completed = signInRow !== undefined && signInRow.state === 'completed';
  const isAdministrator = completed && signInRow.subject_kind === 'administrator';
  const isVoterAccount = completed && signInRow.subject_kind === 'account';
  return {
    completed,
    isAdministrator,
    isVoterAccount,
    accountRef: isVoterAccount ? signInRow.subject_ref : undefined,
  };
}
