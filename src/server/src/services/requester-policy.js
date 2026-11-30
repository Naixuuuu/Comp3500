/**
 * The shared first-refusal policy (ADR-002 choice 2).
 *
 * Every operation's ordered refusal list begins with the requester's entitlement state, and the
 * mapping from a requester value to the first code is the same for every operation that needs it. This
 * is the one helper that decides it; an operation supplies the subject kind it requires and never its
 * own mapping. That is what keeps "the first condition is first, in every list, in one place" true
 * after the tenth operation is added.
 *
 * The four requirement kinds:
 * - `any`              — no entitlement condition (form listing and viewing);
 * - `administrator`    — a completed administrator sign-in (`not_administrator` otherwise, for a
 *                        voter and for a person not signed in alike);
 * - `completedVoter`   — a completed voter sign-in on an account (`not_signed_in` otherwise);
 * - `completedSignIn`  — any completed sign-in, voter or administrator (the final count's audience).
 */

import { REQUESTER } from '../identity/requester.js';

export const REQUIRED = Object.freeze({
  ANY: 'any',
  ADMINISTRATOR: 'administrator',
  COMPLETED_VOTER: 'completedVoter',
  COMPLETED_SIGN_IN: 'completedSignIn',
});

/**
 * @returns {object|null} the minted first refusal, or null when the operation may continue
 */
export function firstRefusalFor({ requester, required, operation, mint }) {
  if (required === REQUIRED.ADMINISTRATOR) {
    if (requester.kind === REQUESTER.ADMINISTRATOR) return null;
    return mint({ code: 'not_administrator', operation });
  }
  if (required === REQUIRED.COMPLETED_VOTER) {
    if (requester.kind === REQUESTER.COMPLETED_VOTER) return null;
    return mint({ code: 'not_signed_in', operation });
  }
  if (required === REQUIRED.COMPLETED_SIGN_IN) {
    if (requester.kind === REQUESTER.COMPLETED_VOTER || requester.kind === REQUESTER.ADMINISTRATOR) {
      return null;
    }
    return mint({ code: 'not_signed_in', operation });
  }
  return null;
}
