/**
 * The voter-account application operations (operations 14 and 19; `CR-16`, `CR-D30`, FR-31/32/33,
 * ADR-011 Amendment 2, ADR-012 amendment).
 *
 * **Both operations are public.** A person who is not signed in creates their own account; an
 * administrator may use the same route for someone else and gets no special privilege. The account
 * exists only after the code step (`CR-16` ordering held by `CR-D30`), and creating it does not sign
 * the person in.
 *
 * Operation 19 starts a registration: it checks the canonical phone against the account table, asks
 * the same code policy and delivery adapter as voter sign-in for a code, delivers it, and stores a
 * pending registration holding the name, canonical phone and code digest. Operation 14 completes it:
 * it verifies the code, creates the account and deletes the pending row in one transaction, so a code
 * is consumable once. There is no time expiry, the same rule as a started sign-in (ADR-010): a newer
 * start for the same number supersedes the older pending row, and a completed row is gone.
 *
 * Refusals are the existing vocabulary only: `phone_taken` (start and completion race) and
 * `wrong_sign_in_code` (completion); a delivery failure at start reuses `code_delivery_failed`. No
 * new refusal code is introduced.
 */

import { createHash, timingSafeEqual } from 'node:crypto';

import { OPERATION } from '../identity/operations.js';
import { maskPhoneNumber } from '../model/domain/masked-phone.js';
import { canonicalPhoneNumber } from '../model/domain/phone-number.js';
import { runWithContentionRetry } from '../model/persistence/retry.js';
import { firstRefusalFor, REQUIRED } from './requester-policy.js';
import { success } from './result.js';

function digestRegistrationCode(code) {
  return createHash('sha256').update(code, 'utf8').digest('hex');
}

function digestMatches(code, storedDigest) {
  if (typeof storedDigest !== 'string' || typeof code !== 'string' || code.length === 0) return false;
  const candidate = Buffer.from(digestRegistrationCode(code), 'hex');
  let stored;
  try {
    stored = Buffer.from(storedDigest, 'hex');
  } catch {
    return false;
  }
  if (stored.length !== candidate.length) return false;
  return timingSafeEqual(stored, candidate);
}

/**
 * @param {{store: object, identity: object, mint: Function, random: object,
 *          delivery: object, codePolicy?: object}} bindings
 */
export function createAccountService({ store, identity, mint, random, delivery, codePolicy }) {
  async function nextRegistrationCode() {
    if (codePolicy !== undefined && typeof codePolicy.nextCode === 'function') {
      return codePolicy.nextCode();
    }
    return { code: random.signInCode(), visible: true, defaultCode: false, providerStored: undefined };
  }

  // ------------------------------------------------------------------ start (operation 19; CR-D30)
  async function startRegistration({ sessionRef, name, callingCode, nationalNumber }) {
    return runWithContentionRetry(async () => {
      // Public operation: resolve the requester once for the invariant, with no entitlement condition.
      const requester = identity.resolveRequester(sessionRef);
      const first = firstRefusalFor({
        requester,
        required: REQUIRED.ANY,
        operation: OPERATION.START_REGISTRATION,
        mint,
      });
      if (first !== null) return first;

      const canonical = canonicalPhoneNumber(callingCode, nationalNumber);
      if (store.repositories.account.findByPhone(canonical) !== undefined) {
        return mint({ code: 'phone_taken', operation: OPERATION.START_REGISTRATION });
      }

      const issued = await nextRegistrationCode();
      const registrationRef = random.opaqueRef();
      const outcome = await delivery.deliver({
        // There is no account yet; the pending reference is the only identity this delivery has.
        accountRef: registrationRef,
        phoneNumber: canonical,
        code: issued.code,
        signInRef: registrationRef,
      });
      if (outcome.outcome !== 'delivered') {
        // No pending row is stored: there is no re-issue operation for a registration, so a failed
        // delivery is reported instead of leaving a code the person cannot receive (FR-27's shape).
        return mint({ code: 'code_delivery_failed', operation: OPERATION.START_REGISTRATION });
      }

      store.runTransaction((transaction) => {
        // One outstanding registration per phone number: a new start supersedes the older pending
        // row, which is this flow's equivalent of a started sign-in being replaced.
        transaction.pendingRegistration.deleteByPhone(canonical);
        transaction.pendingRegistration.insert({
          registrationRef,
          name,
          phoneNumber: canonical,
          codeDigest: digestRegistrationCode(issued.code),
          deliveryState: 'delivered',
        });
      });

      return success(OPERATION.START_REGISTRATION, {
        registrationRef,
        maskedPhone: maskPhoneNumber(canonical),
        signInCode: issued.visible === true ? outcome.displayCode ?? issued.code : undefined,
        providerStored: issued.providerStored,
      });
    });
  }

  // ------------------------------------------------------------------ complete (operation 14)
  async function createVoterAccount({ sessionRef, registrationRef, code }) {
    return runWithContentionRetry(async () => {
      const requester = identity.resolveRequester(sessionRef);
      const first = firstRefusalFor({
        requester,
        required: REQUIRED.ANY,
        operation: OPERATION.CREATE_VOTER_ACCOUNT,
        mint,
      });
      if (first !== null) return first;

      return store.runTransaction((transaction) => {
        const pending = transaction.pendingRegistration.get(registrationRef);
        if (pending === undefined || !digestMatches(code, pending.code_digest)) {
          // No pending registration, an already-consumed one, or a wrong code: the same code the
          // sign-in completion uses. A wrong code does not consume the pending registration.
          return mint({ code: 'wrong_sign_in_code', operation: OPERATION.CREATE_VOTER_ACCOUNT });
        }
        if (transaction.account.findByPhone(pending.phone_number) !== undefined) {
          // Another registration for this number won the race. This pending row can never complete,
          // so it is consumed rather than left to repeat the same refusal forever.
          transaction.pendingRegistration.delete(registrationRef);
          return mint({ code: 'phone_taken', operation: OPERATION.CREATE_VOTER_ACCOUNT });
        }
        const accountRef = random.opaqueRef();
        const inserted = transaction.account.insert({
          accountRef,
          name: pending.name,
          phoneNumber: pending.phone_number,
        });
        if (inserted.outcome === 'phone_taken') {
          transaction.pendingRegistration.delete(registrationRef);
          return mint({ code: 'phone_taken', operation: OPERATION.CREATE_VOTER_ACCOUNT });
        }
        // The code is consumed in the same transaction as the account insert: exactly once.
        transaction.pendingRegistration.delete(registrationRef);
        return success(OPERATION.CREATE_VOTER_ACCOUNT, {
          account: { name: pending.name, maskedPhone: maskPhoneNumber(pending.phone_number) },
        });
      });
    });
  }

  return Object.freeze({ startRegistration, createVoterAccount });
}
