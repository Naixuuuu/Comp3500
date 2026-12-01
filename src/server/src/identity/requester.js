/**
 * The requester value type: the resolved sign-in state of one request (ADR-002).
 *
 * The edge passes one opaque sign-in reference — never an account, never a subject. `resolveRequester`
 * turns it into one of four small values, and the whole operation is decided under that snapshot,
 * including its transaction. A concurrent sign-in replacement affects future operations only; it
 * cannot retroactively change a decision already taken (ADR-002 choice 3).
 *
 * The value carries no name, no phone number and no credential: a rule part needs only the subject
 * kind and, where an account subject is required, the account reference. The account record itself is
 * read by the identity part when it needs the stored phone number, and nowhere else.
 */

export const REQUESTER = Object.freeze({
  NONE: 'none',
  ADMINISTRATOR: 'administrator',
  STARTED_VOTER: 'startedVoter',
  COMPLETED_VOTER: 'completedVoter',
});

/** The requester value for a request with no sign-in cookie at all. */
export const ANONYMOUS_REQUESTER = Object.freeze({ kind: REQUESTER.NONE });

/**
 * Map one stored sign-in row to a requester value.
 *
 * A started-but-not-completed voter sign-in is not signed in for any operation that requires a
 * completed sign-in (ADR-010 choice 5); it is a distinct value so the sign-in operations themselves
 * can act on the state they own, and so no service has to re-read the row to find out.
 *
 * @param {object|undefined} row
 * @returns {{kind: string, signInRef?: string, accountRef?: string}}
 */
export function requesterFromSignIn(row) {
  if (row === undefined) return ANONYMOUS_REQUESTER;
  // Operation 17 (CR-D24): an ended session is no session, whatever its historical state says.
  if (row.ended_at !== null && row.ended_at !== undefined) return ANONYMOUS_REQUESTER;
  if (row.subject_kind === 'administrator' && row.state === 'completed') {
    return Object.freeze({ kind: REQUESTER.ADMINISTRATOR, signInRef: row.sign_in_ref });
  }
  if (row.subject_kind === 'account' && row.state === 'completed') {
    return Object.freeze({
      kind: REQUESTER.COMPLETED_VOTER,
      signInRef: row.sign_in_ref,
      accountRef: row.subject_ref,
    });
  }
  if (row.subject_kind === 'account' && row.state === 'started') {
    return Object.freeze({
      kind: REQUESTER.STARTED_VOTER,
      signInRef: row.sign_in_ref,
      accountRef: row.subject_ref,
    });
  }
  // The schema's CHECK makes every other combination unrepresentable; a row reaching here would be a
  // corrupted store, and treating it as anonymous is the safe reading, never a grant.
  return ANONYMOUS_REQUESTER;
}
