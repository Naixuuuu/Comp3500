/**
 * `app-accounts` — administrator-only voter-account creation with one name and one phone number.
 *
 * FR-31 fixes two guarantees: one account per phone number, and only an administrator may create
 * one. The uniqueness check in this operation produces the readable `phone_taken` refusal; the
 * store's unique index on the exact stored text is the second line and its rejection is mapped to
 * the same refusal (ADR-6, ADR-9). There is no format rule and no name-uniqueness rule: the
 * specification invents none and this module adds none (gap G-11).
 *
 * The full phone number never leaves this module except as a masked value: the creation response
 * carries the masked phone number only (FR-33, ADR-5).
 */

import { maskPhoneNumber } from '../domain/masked-phone.js';
import { createAccountDecision } from '../domain/policies.js';
import { REFUSAL_CODE } from '../domain/refusals.js';
import { STORE_CONFLICT } from './ports.js';
import { withTransactionRetry } from './retry-transaction.js';
import { sessionSubject } from './session.js';

export function createAccountsOperations({ unitOfWork, randomSource }) {
  return {
    /**
     * Create a voter account. The account reference is generated, stored and never returned: the
     * interface has no operation that takes an account reference, so exposing one would be surface
     * without a use (and the ballot path must never accept an account identifier — ADR-1).
     */
    async createAccount({ sessionRef, name, phoneNumber }) {
      return withTransactionRetry({
        unitOfWork,
        attempt: (transaction) => {
          const signIn =
            sessionRef === undefined ? undefined : transaction.signIns.get(sessionRef);
          const subject = sessionSubject(signIn);
          if (!subject.isAdministrator) {
            return {
              ok: false,
              refusal: createAccountDecision({ isAdministrator: false, phoneTaken: false }),
            };
          }

          const existing = transaction.accounts.findByPhone(phoneNumber);
          const refusal = createAccountDecision({
            isAdministrator: true,
            phoneTaken: existing !== undefined,
          });
          if (refusal !== null) return { ok: false, refusal };

          const accountRef = randomSource.opaqueRef();
          const inserted = transaction.accounts.insert({
            accountRef,
            name,
            phoneNumber,
          });
          if (inserted.conflict === STORE_CONFLICT.DUPLICATE) {
            return { ok: false, refusal: REFUSAL_CODE.PHONE_TAKEN };
          }

          return {
            ok: true,
            data: { account: { name, masked_phone: maskPhoneNumber(phoneNumber) } },
          };
        },
      });
    },
  };
}
