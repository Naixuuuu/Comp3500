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
 *
 * It also owns the sign-in-state read of ADR-13 and the pending simulated code of ADR-14. The read
 * takes no subject argument: it resolves the caller's own cookie and returns only the caller's own
 * state, the masked phone number of the account concerned, its own delivery outcome and the
 * delivery mode. The pending code is obtained from the delivered adapter's transient memory through
 * a port that only the simulated composition binds, so the release composition has no provider, no
 * value and no response member (ADR-14). The read never touches a ballot, a who-voted record or a
 * count, and carries no sign-in reference, account reference or ballot value (ADR-13).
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

const VOTER_SIGN_IN_STATE = Object.freeze({
  NONE: 'none',
  STARTED: 'started',
  COMPLETED: 'completed',
});

const IDENTITY_AUDIT_EVENT = Object.freeze({
  CODE_GENERATED: 'sign_in_code_generated',
  DELIVERY_FAILED: 'sign_in_code_delivery_failed',
  CODE_REISSUED: 'sign_in_code_reissued',
});

export function createIdentityOperations({ unitOfWork, randomSource, delivery, pendingCodeProvider }) {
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

  /**
   * A replaced sign-in no longer has a browser that can show its code; drop the transient copy. A
   * refusal that leaves the old cookie in place must not call this, which is why it is invoked only
   * after an operation has established a new sign-in.
   */
  function clearReplacedPendingCode(previousSignInRef, newSignInRef) {
    if (pendingCodeProvider === undefined) return;
    if (previousSignInRef === undefined || previousSignInRef === newSignInRef) return;
    pendingCodeProvider.clearPendingCode(previousSignInRef);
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
     * `sessionRef` is the caller's current sign-in reference (or `undefined`). It is needed because
     * a new sign-in replaces the previous one in this browser; when it does, the replaced sign-in's
     * pending-code display can never be shown again and is cleared (ADR-14). The reference is not
     * otherwise used: the account is found by the phone number, never by the session.
     *
     * A delivery failure is reported with `code_delivery_failed`, but the started sign-in is still
     * recorded and its session reference still returned to the browser: the administrator's
     * re-issue acts on that sign-in (FR-27, UC-13).
     */
    async startVoterSignIn({ sessionRef, phoneNumber }) {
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

      const result = await unitOfWork.write((transaction) => {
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

      // The new sign-in replaces any previous one in this browser, so a pending code belonging to
      // the replaced sign-in can never be displayed again. Only a result that established the new
      // sign-in does this; a refusal before the session cookie changes leaves the old code alone.
      if (result.sessionRef !== undefined) {
        clearReplacedPendingCode(sessionRef, result.sessionRef);
      }
      return result;
    },

    /**
     * Complete voter sign-in with the presented code.
     *
     * The exact-code check is `transaction.signIns.matchesCode`, which hashes the presented text
     * and compares it with the stored digest of the current code. A wrong presentation does not
     * consume the code (ADR-7), and a replaced code no longer matches.
     */
    async completeVoterSignIn({ sessionRef, code }) {
      const result = await unitOfWork.write((transaction) => {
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

      // A completed sign-in has no current code: the pending display is cleared so the read cannot
      // return a code after completion (ADR-14, invariant I-17).
      if (result.ok === true && sessionRef !== undefined) {
        pendingCodeProvider?.clearPendingCode(sessionRef);
      }
      return result;
    },

    /**
     * The caller's own sign-in state (ADR-13) and, in the simulated composition, the current
     * pending simulated sign-in code (ADR-14).
     *
     * The operation takes no subject input of any kind: the only identity is the session-scoped
     * cookie reference the presentation layer resolved. It reads `sign_in` (subject kind,
     * started/completed state, delivery outcome) and the caller's own `account` row for the masked
     * phone number. It never reads a recorded ballot, a who-voted record or a count, and returns no
     * sign-in reference, account reference or ballot value (architecture §2.7; invariant I-16).
     *
     * The pending code is added only when the composition bound the simulated pending-code provider
     * and the caller's sign-in is a started voter sign-in; the release composition binds no provider
     * and its serializer has no member for it, so no release response can carry a code (ADR-14).
     */
    async readSignInState({ sessionRef }) {
      const facts = await unitOfWork.read((transaction) => {
        const signIn = sessionRef === undefined ? undefined : transaction.signIns.get(sessionRef);
        const account =
          signIn !== undefined && signIn.subject_kind === 'account'
            ? transaction.accounts.findById(signIn.subject_ref)
            : undefined;
        return { signIn, account };
      });

      const administratorSignedIn =
        facts.signIn !== undefined &&
        facts.signIn.subject_kind === 'administrator' &&
        facts.signIn.state === 'completed';

      let voterState = VOTER_SIGN_IN_STATE.NONE;
      if (facts.signIn !== undefined && facts.signIn.subject_kind === 'account') {
        voterState =
          facts.signIn.state === 'started'
            ? VOTER_SIGN_IN_STATE.STARTED
            : VOTER_SIGN_IN_STATE.COMPLETED;
      }

      const data = {
        administrator: { signed_in: administratorSignedIn },
        voter: {
          state: voterState,
          masked_phone:
            facts.account === undefined ? null : maskPhoneNumber(facts.account.phone_number),
          delivery_state: voterState === VOTER_SIGN_IN_STATE.STARTED ? facts.signIn.delivery_state : null,
        },
        // The delivery mode the deployment is in, so the client can render the honest copy about
        // the code after a reload without guessing (ADR-13).
        delivery_mode: delivery.route === 'release' ? 'release' : 'simulated',
      };

      if (
        pendingCodeProvider !== undefined &&
        voterState === VOTER_SIGN_IN_STATE.STARTED &&
        sessionRef !== undefined
      ) {
        const pending = pendingCodeProvider.pendingCode(sessionRef);
        if (typeof pending === 'string') data.pendingCode = pending;
      }

      return { ok: true, data };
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
