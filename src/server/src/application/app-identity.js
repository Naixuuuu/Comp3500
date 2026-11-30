/**
 * `app-identity` — administrator sign-in, voter sign-in, code re-issue, and the recorded-failure
 * list.
 *
 * The operations here own the sign-in state, the audit events the requirements name (FR-23,
 * FR-27) and the delivery calls. They never name a provider: delivery is the port of ADR-4 and the
 * adapter bound at composition decides whether a code is shown or sent, which is what makes FR-28's
 * honesty a property of the binding rather than a conditional in this file.
 *
 * Two orderings are worth stating because they are decisions the code cannot otherwise express:
 *
 * 1. **Delivery happens before the sign-in state is written, and the state is written in one
 *    transaction with its audit event.** Holding a transaction open across the delivery call would
 *    keep a store write lock across network I/O. If the process dies between a successful delivery
 *    and the write, a code exists that matches nothing; the voter starts again. That is the
 *    cheaper failure, and it is not a requirement violation.
 * 2. **The completion step reports a recorded delivery failure before it checks the code** — the
 *    precedence `account_not_found → code_delivery_failed → wrong_sign_in_code` of
 *    `docs/02-specification.md` §3.0. A voter whose code was never delivered is told that, not
 *    told they typed the wrong code.
 */

import { maskPhoneNumber } from '../domain/masked-phone.js';
import {
  administratorSignInDecision,
  completeVoterSignInDecision,
  reissueSignInCodeDecision,
  startVoterSignInDecision,
} from '../domain/policies.js';
import { REFUSAL_CODE } from '../domain/refusals.js';
import { sessionSubject } from './session.js';

const ADMINISTRATOR_KEY = 'administrator';

const IDENTITY_AUDIT_EVENT = Object.freeze({
  CODE_GENERATED: 'sign_in_code_generated',
  DELIVERY_FAILED: 'sign_in_code_delivery_failed',
  CODE_REISSUED: 'sign_in_code_reissued',
});

export function createIdentityOperations({ unitOfWork, randomSource, delivery }) {
  /**
   * Write the sign-in state and the audit event that describes the delivery attempt in one
   * transaction. A simulated delivery carries the code value into the audit trail (FR-23); the
   * release route never records the code as a value (FR-26) — the store's own constraint enforces
   * that with a CHECK on `audit_event`.
   */
  function recordSignInCodeDelivery(transaction, { signInRef, accountRef, code, outcome }) {
    const delivered = outcome.outcome === 'delivered';
    const route = outcome.route;
    transaction.audit.insert({
      eventRef: randomSource.opaqueRef(),
      eventKind: delivered
        ? IDENTITY_AUDIT_EVENT.CODE_GENERATED
        : IDENTITY_AUDIT_EVENT.DELIVERY_FAILED,
      signInRef,
      accountRef,
      deliveryRoute: route,
      codeValue: delivered && route === 'simulated' ? code : null,
    });
  }

  return {
    /**
     * Sign in as administrator. The single administrator identity is read only; it is provisioned
     * out of band (ADR-8) and no operation here can create or change it.
     *
     * @returns {Promise<{ok: true, data: object, sessionRef: string}|{ok: false, refusal: string}>}
     */
    async signInAdministrator({ secret }) {
      return unitOfWork.write((transaction) => {
        const credentialMatches = transaction.administratorIdentity.verifySecret(secret);
        const refusal = administratorSignInDecision({ credentialMatches });
        if (refusal !== null) return { ok: false, refusal };

        const signInRef = randomSource.opaqueRef();
        transaction.signIns.create({
          signInRef,
          subjectKind: 'administrator',
          subjectRef: ADMINISTRATOR_KEY,
          state: 'completed',
          code: null,
          deliveryState: null,
        });
        return {
          ok: true,
          sessionRef: signInRef,
          data: { signed_in: true, subject: 'administrator' },
        };
      });
    },

    /**
     * Start voter sign-in: identify the account by its stored phone number (exact text, ADR-6),
     * generate a sign-in code and hand it to the delivery port.
     *
     * A delivery failure is reported with `code_delivery_failed`, but the started sign-in is still
     * recorded and its session reference still returned to the browser: the administrator's
     * re-issue acts on that sign-in (FR-27, UC-13).
     */
    async startVoterSignIn({ phoneNumber }) {
      const account = await unitOfWork.read((transaction) =>
        transaction.accounts.findByPhone(phoneNumber),
      );
      const refusal = startVoterSignInDecision({ accountFound: account !== undefined });
      if (refusal !== null) return { ok: false, refusal };

      const signInRef = randomSource.opaqueRef();
      const code = randomSource.signInCode();
      const outcome = await delivery.deliver({
        signInRef,
        accountRef: account.account_ref,
        phoneNumber: account.phone_number,
        code,
      });
      const deliveryState = outcome.outcome === 'delivered' ? 'delivered' : 'failed';

      return unitOfWork.write((transaction) => {
        transaction.signIns.create({
          signInRef,
          subjectKind: 'account',
          subjectRef: account.account_ref,
          state: 'started',
          code,
          deliveryState,
        });
        recordSignInCodeDelivery(transaction, {
          signInRef,
          accountRef: account.account_ref,
          code,
          outcome,
        });

        if (deliveryState === 'failed') {
          return { ok: false, refusal: REFUSAL_CODE.CODE_DELIVERY_FAILED, sessionRef: signInRef };
        }

        const data = {
          signed_in: false,
          subject: 'account',
          masked_phone: maskPhoneNumber(account.phone_number),
        };
        // The code crosses to the client only when the bound adapter exposes it for display; the
        // release adapter has no display value at all, so the release path cannot leak it (ADR-4).
        if (typeof outcome.displayCode === 'string') data.sign_in_code = outcome.displayCode;
        return { ok: true, sessionRef: signInRef, data };
      });
    },

    /**
     * Complete voter sign-in with the presented code.
     *
     * The exact-code check is `transaction.signIns.matchesCode`, which hashes the presented text
     * and compares it with the stored digest of the current code. A wrong presentation does not
     * consume the code (ADR-7), and a replaced code no longer matches.
     */
    async completeVoterSignIn({ sessionRef, code }) {
      return unitOfWork.write((transaction) => {
        const row = sessionRef === undefined ? undefined : transaction.signIns.get(sessionRef);
        const alreadyCompleted =
          row !== undefined && row.subject_kind === 'account' && row.state === 'completed';
        const voterSignInStarted =
          row !== undefined && row.subject_kind === 'account' && row.state === 'started';
        const deliveryFailed = voterSignInStarted && row.delivery_state === 'failed';
        const codeMatches =
          voterSignInStarted && sessionRef !== undefined
            ? transaction.signIns.matchesCode(sessionRef, code)
            : false;

        const refusal = completeVoterSignInDecision({
          alreadyCompleted,
          voterSignInStarted,
          deliveryFailed,
          codeMatches,
        });
        if (refusal !== null) return { ok: false, refusal };
        if (alreadyCompleted) {
          return { ok: true, data: { signed_in: true, subject: 'account' } };
        }

        transaction.signIns.complete(sessionRef);
        return { ok: true, data: { signed_in: true, subject: 'account' } };
      });
    },

    /**
     * The administrator's recorded-failure list (UC-13 step 1). It is built from started voter
     * sign-ins whose most recent delivery failed, joined to the account for the name and the
     * masked phone number (data model §3.7). The sign-in code is never shown.
     */
    async listFailedSignIns({ sessionRef }) {
      return unitOfWork.read((transaction) => {
        const signIn = sessionRef === undefined ? undefined : transaction.signIns.get(sessionRef);
        const subject = sessionSubject(signIn);
        const refusal = reissueSignInCodeDecision({ isAdministrator: subject.isAdministrator });
        if (refusal !== null) return { ok: false, refusal };

        const rows = transaction.signIns.listFailedVoterSignIns();
        return {
          ok: true,
          data: {
            failed_sign_ins: rows.map((row) => ({
              sign_in_ref: row.sign_in_ref,
              account_name: row.account_name,
              masked_phone: maskPhoneNumber(row.phone_number),
            })),
          },
        };
      });
    },

    /**
     * Re-issue the sign-in code for one recorded sign-in. The new code replaces the stored digest
     * before the voter can use it, so the previous code stops matching (ADR-7); a successful
     * re-issue is recorded in the audit trail (FR-27).
     *
     * The specification defines no refusal for an unknown or non-re-issuable reference, so that
     * case is reported as a transport-level input error by the presentation layer, not as a new
     * refusal code. The ordinary path is the recorded-failure list above, which only ever names
     * re-issuable sign-ins.
     */
    async reissueSignInCode({ sessionRef, signInRef }) {
      const facts = await unitOfWork.read((transaction) => {
        const administratorSignIn =
          sessionRef === undefined ? undefined : transaction.signIns.get(sessionRef);
        const target = transaction.signIns.get(signInRef);
        const account =
          target !== undefined && target.subject_kind === 'account'
            ? transaction.accounts.findById(target.subject_ref)
            : undefined;
        return { administratorSignIn, target, account };
      });

      const subject = sessionSubject(facts.administratorSignIn);
      const refusal = reissueSignInCodeDecision({ isAdministrator: subject.isAdministrator });
      if (refusal !== null) return { ok: false, refusal };
      if (
        facts.target === undefined ||
        facts.target.subject_kind !== 'account' ||
        facts.target.state !== 'started' ||
        facts.account === undefined
      ) {
        return { ok: false, inputError: 'unknown_sign_in_ref' };
      }

      const code = randomSource.signInCode();
      const outcome = await delivery.deliver({
        signInRef,
        accountRef: facts.account.account_ref,
        phoneNumber: facts.account.phone_number,
        code,
      });
      const deliveryState = outcome.outcome === 'delivered' ? 'delivered' : 'failed';

      return unitOfWork.write((transaction) => {
        // Re-read inside the write transaction: the voter may have completed this sign-in while
        // the delivery call was in flight, and a completed sign-in has no current code to replace.
        const current = transaction.signIns.get(signInRef);
        if (
          current === undefined ||
          current.subject_kind !== 'account' ||
          current.state !== 'started'
        ) {
          return { ok: false, inputError: 'unknown_sign_in_ref' };
        }
        transaction.signIns.setCode({ signInRef, code, deliveryState });
        if (deliveryState === 'delivered') {
          transaction.audit.insert({
            eventRef: randomSource.opaqueRef(),
            eventKind: IDENTITY_AUDIT_EVENT.CODE_REISSUED,
            signInRef,
            accountRef: facts.account.account_ref,
            deliveryRoute: outcome.route,
            codeValue: outcome.route === 'simulated' ? code : null,
          });
        } else {
          transaction.audit.insert({
            eventRef: randomSource.opaqueRef(),
            eventKind: IDENTITY_AUDIT_EVENT.DELIVERY_FAILED,
            signInRef,
            accountRef: facts.account.account_ref,
            deliveryRoute: outcome.route,
            codeValue: null,
          });
        }
        return { ok: true, data: { sign_in_ref: signInRef, delivery_state: deliveryState } };
      });
    },
  };
}
