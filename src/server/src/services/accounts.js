/**
 * The voter-account application operation (operation 14; `CR-16`, FR-31/32/33, ADR-011 Amendment 2,
 * ADR-012 amendment).
 *
 * **The operation is public.** A person who is not signed in creates their own account; an
 * administrator may use the same operation for someone else and gets no special privilege. The ordered
 * refusal list is `phone_taken` only — there is no entitlement condition, so `not_administrator` is not
 * part of this operation (`docs/08-api.md` v1.2; `docs/04` §3.6).
 *
 * The phone number is entered as a calling code plus a national number and is stored in the canonical
 * form `+<calling-code><national-number>`; the uniqueness the schema enforces is on that canonical
 * value, and the response carries the domain's masked value of it (never the stored text).
 *
 * Creating an account does **not** sign the person in: nothing here writes a sign-in record.
 */

import { OPERATION } from '../identity/operations.js';
import { maskPhoneNumber } from '../model/domain/masked-phone.js';
import { canonicalPhoneNumber } from '../model/domain/phone-number.js';
import { runWithContentionRetry } from '../model/persistence/retry.js';
import { firstRefusalFor, REQUIRED } from './requester-policy.js';
import { success } from './result.js';

/**
 * @param {{store: object, identity: object, mint: Function, random: object}} bindings
 */
export function createAccountService({ store, identity, mint, random }) {
  async function createVoterAccount({ sessionRef, name, callingCode, nationalNumber }) {
    return runWithContentionRetry(async () => {
      // Every operation resolves the requester once (ADR-002); for a public operation the snapshot has
      // no entitlement condition and the request may carry any sign-in state or none.
      const requester = identity.resolveRequester(sessionRef);
      const first = firstRefusalFor({
        requester,
        required: REQUIRED.ANY,
        operation: OPERATION.CREATE_VOTER_ACCOUNT,
        mint,
      });
      if (first !== null) return first;
      const canonical = canonicalPhoneNumber(callingCode, nationalNumber);
      return store.runTransaction((transaction) => {
        const accountRef = random.opaqueRef();
        const outcome = transaction.account.insert({
          accountRef,
          name,
          phoneNumber: canonical,
        });
        if (outcome.outcome === 'phone_taken') {
          return mint({ code: 'phone_taken', operation: OPERATION.CREATE_VOTER_ACCOUNT });
        }
        return success(OPERATION.CREATE_VOTER_ACCOUNT, {
          account: { name, maskedPhone: maskPhoneNumber(canonical) },
        });
      });
    });
  }

  return Object.freeze({ createVoterAccount });
}
