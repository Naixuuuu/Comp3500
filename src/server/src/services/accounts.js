/**
 * The voter-account application operation (operation 14; FR-31, FR-32, FR-33, ADR-011, ADR-012).
 *
 * The ordered refusal list is `not_administrator → phone_taken`. The uniqueness of the stored phone
 * number is the schema's rule (S-1) and its rejection is mapped to `phone_taken`; the account holds a
 * name and exactly one phone number and nothing else (FR-32).
 *
 * The response carries the masked phone value and never the stored text (FR-33): the masking rule has
 * one home, the domain's masked-phone value type (ADR-007), and this operation returns that value in
 * its safe view model.
 */

import { OPERATION } from '../identity/operations.js';
import { maskPhoneNumber } from '../model/domain/masked-phone.js';
import { runWithContentionRetry } from '../model/persistence/retry.js';
import { firstRefusalFor, REQUIRED } from './requester-policy.js';
import { success } from './result.js';

/**
 * @param {{store: object, identity: object, mint: Function, random: object}} bindings
 */
export function createAccountService({ store, identity, mint, random }) {
  async function createVoterAccount({ sessionRef, name, phoneNumber }) {
    return runWithContentionRetry(async () => {
      const requester = identity.resolveRequester(sessionRef);
      const first = firstRefusalFor({
        requester,
        required: REQUIRED.ADMINISTRATOR,
        operation: OPERATION.CREATE_VOTER_ACCOUNT,
        mint,
      });
      if (first !== null) return first;
      return store.runTransaction((transaction) => {
        const accountRef = random.opaqueRef();
        const outcome = transaction.account.insert({ accountRef, name, phoneNumber });
        if (outcome.outcome === 'phone_taken') {
          return mint({ code: 'phone_taken', operation: OPERATION.CREATE_VOTER_ACCOUNT });
        }
        return success(OPERATION.CREATE_VOTER_ACCOUNT, {
          account: { name, maskedPhone: maskPhoneNumber(phoneNumber) },
        });
      });
    });
  }

  return Object.freeze({ createVoterAccount });
}
