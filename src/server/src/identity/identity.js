/**
 * The identity and sign-in-state part (ADR-002, ADR-010, ADR-011, ADR-012).
 *
 * It owns: administrator sign-in against the stored credential verifier; voter sign-in start (the
 * exact-text lookup of the account by phone number, the code generation, the delivery, the audit
 * record); voter sign-in completion (the code check, the state issued); the re-issue after a delivery
 * failure; and the one read every other operation uses — `resolveRequester(opaqueReference)`.
 *
 * It owns the refusal order of the sign-in operations themselves. That order is the specification's:
 *
 * - voter sign-in start: `account_not_found` → `code_delivery_failed`
 * - voter sign-in complete: `code_delivery_failed` → `wrong_sign_in_code`
 * - administrator sign-in: `wrong_credentials`
 * - re-issue: `not_administrator` first, then the target is a transport-level input error (not a
 *   refusal), because the specification gives operation 4 no other refusal code.
 * - sign out (operation 17, CR-D24): no refusals. It is idempotent: an absent, unknown or already
 *   ended session is a successful no-op that still clears the cookie.
 * - read the session (operation 18, CR-D25): no refusals. Anonymous is a successful answer.
 *
 * Refusals are values: every one below is created by the injected `mint` capability, so its provenance
 * is the domain capability's and the edge's verifier can accept it (ADR-006). Nothing here throws a
 * refusal.
 *
 * Data model rules this module obeys and does not bend:
 * - only a digest of a sign-in code is stored; a simulated code is also recorded in the audit event
 *   while the simulated route is bound (FR-23), and a release event never carries a value (FR-26);
 * - a completed voter sign-in consumes its code, so the digest and delivery state are cleared in the
 *   same statement that completes it (data model §3.7, S-14);
 * - sign-in rows carry no time and no expiry (ADR-010);
 * - one sign-in per browser session is a property of the cookie the edge sets, not of this part.
 */

import { createHash, timingSafeEqual } from 'node:crypto';

import { maskPhoneNumber } from '../model/domain/masked-phone.js';
import { canonicalPhoneNumber } from '../model/domain/phone-number.js';
import { runWithContentionRetry } from '../model/persistence/retry.js';
import { OPERATION } from './operations.js';
import { REQUESTER, requesterFromSignIn } from './requester.js';

/** The fixed singleton key of the administrator identity (data model S-6; migration rule §5.4). */
export const ADMINISTRATOR_KEY = 'administrator';

const UNAUTHENTICATED = Object.freeze({ kind: REQUESTER.NONE });

function digestSignInCode(code) {
  return createHash('sha256').update(code, 'utf8').digest('hex');
}

function digestMatches(code, storedDigest) {
  if (typeof storedDigest !== 'string' || typeof code !== 'string' || code.length === 0) return false;
  const candidate = Buffer.from(digestSignInCode(code), 'hex');
  let stored;
  try {
    stored = Buffer.from(storedDigest, 'hex');
  } catch {
    return false;
  }
  if (stored.length !== candidate.length) return false;
  return timingSafeEqual(stored, candidate);
}

function success(operation, view, sessionRef) {
  return sessionRef === undefined
    ? { kind: 'success', operation, view }
    : { kind: 'success', operation, view, sessionRef };
}

/**
 * @param {{store: object, random: object, delivery: object, mint: Function,
 *          codePolicy?: {nextCode: Function},
 *          verifyCredential: (secret: string, storedVerifier: string) => boolean}} bindings
 */
export function createIdentityService({ store, random, delivery, mint, codePolicy, verifyCredential }) {
  if (typeof verifyCredential !== 'function') {
    throw new Error('the identity part needs the credential-verifier port');
  }
  const repositories = store.repositories;

  /**
   * The code the next sign-in attempt uses, and whether the interface may show it. The delivered
   * composition binds the delivery-settings policy (unconfigured → `000000`, visible; configured →
   * random, not visible); a test composition that binds a delivery adapter directly keeps the
   * original random-and-displayable behaviour.
   */
  async function nextSignInCode() {
    if (codePolicy !== undefined && typeof codePolicy.nextCode === 'function') {
      return codePolicy.nextCode();
    }
    return { code: random.signInCode(), visible: true, defaultCode: false };
  }

  /** The one read the rest of the system gets: an opaque reference in, a requester value out. */
  function resolveRequester(signInRef) {
    if (typeof signInRef !== 'string' || signInRef.length === 0) return UNAUTHENTICATED;
    return requesterFromSignIn(repositories.signIn.get(signInRef));
  }

  // ------------------------------------------------------------------ administrator sign-in (FR-8)
  async function signInAdministrator({ secret }) {
    return runWithContentionRetry(async () => {
      const storedVerifier = repositories.signIn.readAdministratorVerifier();
      if (!verifyCredential(secret, storedVerifier)) {
        return mint({ code: 'wrong_credentials', operation: OPERATION.ADMINISTRATOR_SIGN_IN });
      }
      const signInRef = random.opaqueRef();
      store.runTransaction((transaction) => {
        transaction.signIn.insert({
          signInRef,
          subjectKind: 'administrator',
          subjectRef: ADMINISTRATOR_KEY,
          state: 'completed',
          codeDigest: null,
          deliveryState: null,
        });
      });
      return success(OPERATION.ADMINISTRATOR_SIGN_IN, { subject: 'administrator' }, signInRef);
    });
  }

  // ------------------------------------------------------------------ voter sign-in start (FR-23/FR-27)
  async function startVoterSignIn({ callingCode, nationalNumber }) {
    return runWithContentionRetry(async () => {
      // The canonical value, not the typed text, is what is compared (ADR-011 Amendment 2).
      const account = repositories.account.findByPhone(canonicalPhoneNumber(callingCode, nationalNumber));
      if (account === undefined) {
        return mint({ code: 'account_not_found', operation: OPERATION.VOTER_SIGN_IN_START });
      }

      const signInRef = random.opaqueRef();
      const issuedCode = await nextSignInCode();
      const code = issuedCode.code;
      const outcome = await delivery.deliver({
        accountRef: account.account_ref,
        phoneNumber: account.phone_number,
        code,
        signInRef,
      });
      const delivered = outcome.outcome === 'delivered';

      // The delivery has waited; everything below is one synchronous transaction, so the sign-in row
      // and its audit event exist together or not at all.
      store.runTransaction((transaction) => {
        transaction.signIn.insert({
          signInRef,
          subjectKind: 'account',
          subjectRef: account.account_ref,
          state: 'started',
          codeDigest: digestSignInCode(code),
          deliveryState: delivered ? 'delivered' : 'failed',
        });
        transaction.auditEvent.insert({
          eventRef: random.opaqueRef(),
          eventKind: delivered ? 'sign_in_code_generated' : 'sign_in_code_delivery_failed',
          signInRef,
          accountRef: account.account_ref,
          deliveryRoute: outcome.mode,
          // The simulated route records the code shown on screen (FR-23); the release route never
          // stores the plaintext code (FR-26).
          codeValue: delivered && outcome.mode === 'simulated' ? code : null,
        });
      });

      if (!delivered) {
        // The started sign-in is kept, so the administrator can re-issue it (FR-27); the session is
        // the browser's, so the cookie reference travels with the refusal result.
        return mint({
          code: 'code_delivery_failed',
          operation: OPERATION.VOTER_SIGN_IN_START,
          sessionRef: signInRef,
        });
      }

      return success(
        OPERATION.VOTER_SIGN_IN_START,
        {
          subject: 'account',
          maskedPhone: maskPhoneNumber(account.phone_number),
          // The code is shown only when the delivery policy says it is displayable. In the delivered
          // composition that is the unconfigured `000000`; a configured provider never returns it.
          signInCode: issuedCode.visible === true ? outcome.displayCode ?? code : undefined,
          defaultCode: issuedCode.defaultCode === true,
          // Why the default code is being issued: false = no provider stored; true = provider stored
          // but not active. The two states carry different disclosures (docs/10 §15.4.1).
          providerStored: issuedCode.providerStored,
        },
        signInRef,
      );
    });
  }

  // ------------------------------------------------------------------ voter sign-in complete (FR-24)
  async function completeVoterSignIn({ sessionRef, code }) {
    if (typeof sessionRef !== 'string' || sessionRef.length === 0) {
      // A completion with no session is a wrong code, not a system fault: the refusal list for
      // operation 3 has no "not started" code, and wrong_sign_in_code is the code for a presentation
      // that cannot match (there is no sign-in for it to match).
      return mint({
        code: 'wrong_sign_in_code',
        operation: OPERATION.VOTER_SIGN_IN_COMPLETE,
      });
    }
    return runWithContentionRetry(async () =>
      store.runTransaction((transaction) => {
        const row = transaction.signIn.get(sessionRef);
        if (row === undefined || row.subject_kind !== 'account') {
          return mint({
            code: 'wrong_sign_in_code',
            operation: OPERATION.VOTER_SIGN_IN_COMPLETE,
          });
        }
        // An ended session (operation 17) is not a live sign-in, so its code cannot complete it.
        if (row.ended_at !== null && row.ended_at !== undefined) {
          return mint({
            code: 'wrong_sign_in_code',
            operation: OPERATION.VOTER_SIGN_IN_COMPLETE,
          });
        }
        // A completed sign-in is terminal (ADR-010): a further completion on it is an idempotent
        // success, never a state change, so a double submit cannot undo a sign-in.
        if (row.state === 'completed') {
          return success(OPERATION.VOTER_SIGN_IN_COMPLETE, { subject: 'account' });
        }
        // The delivery failure is the first recorded condition of this sign-in (FR-27): the code the
        // voter has cannot have arrived, so the attempt is reported as the recorded failure, and the
        // sign-in is not consumed.
        if (row.delivery_state === 'failed') {
          return mint({
            code: 'code_delivery_failed',
            operation: OPERATION.VOTER_SIGN_IN_COMPLETE,
          });
        }
        if (!digestMatches(code, row.code_digest)) {
          return mint({
            code: 'wrong_sign_in_code',
            operation: OPERATION.VOTER_SIGN_IN_COMPLETE,
          });
        }
        transaction.signIn.complete(sessionRef);
        return success(OPERATION.VOTER_SIGN_IN_COMPLETE, { subject: 'account' });
      }),
    );
  }

  // ------------------------------------------------------------------ re-issue (FR-27, UC-13)
  async function reissueSignInCode({ sessionRef, callingCode, nationalNumber }) {
    return runWithContentionRetry(async () => {
      const requester = resolveRequester(sessionRef);
      if (requester.kind !== REQUESTER.ADMINISTRATOR) {
        return mint({
          code: 'not_administrator',
          operation: OPERATION.REISSUE_SIGN_IN_CODE,
        });
      }

      // The design assigns the re-issue to the administrator but does not say how the administrator
      // identifies the failed sign-in, and the catalogue has no operation that lists sign-ins or
      // accounts. The only account identifier the system stores is the phone number the administrator
      // typed when creating the account, so the request carries that and the identity part resolves
      // the account's recorded failure here. A target that is not exactly one current failed started
      // sign-in is a transport-level input error, not a refusal (docs/04 §3.6, operation 4).
      const account = repositories.account.findByPhone(canonicalPhoneNumber(callingCode, nationalNumber));
      if (account === undefined) {
        return { kind: 'input_error', operation: OPERATION.REISSUE_SIGN_IN_CODE, detail: 'reissue_target_account_not_found' };
      }
      const failedSignIns = repositories.signIn
        .listStartedForAccount(account.account_ref)
        .filter((row) => row.delivery_state === 'failed');
      if (failedSignIns.length === 0) {
        return { kind: 'input_error', operation: OPERATION.REISSUE_SIGN_IN_CODE, detail: 'reissue_target_not_found' };
      }
      if (failedSignIns.length > 1) {
        // The design stores no time or sequence to order two failures of one account, so there is no
        // defensible way to choose between them; the request is not resolvable to one sign-in.
        return { kind: 'input_error', operation: OPERATION.REISSUE_SIGN_IN_CODE, detail: 'reissue_target_ambiguous' };
      }
      const target = failedSignIns[0];

      const issuedCode = await nextSignInCode();
      const code = issuedCode.code;
      const outcome = await delivery.deliver({
        accountRef: account.account_ref,
        phoneNumber: account.phone_number,
        code,
        signInRef: target.sign_in_ref,
      });
      const delivered = outcome.outcome === 'delivered';

      const applied = store.runTransaction((transaction) => {
        // Re-read inside the transaction: the delivery awaited, so the sign-in could have completed in
        // the meantime. A target that is no longer a started voter sign-in is again an input error;
        // nothing is changed.
        const current = transaction.signIn.get(target.sign_in_ref);
        if (
          current === undefined ||
          current.subject_kind !== 'account' ||
          current.state !== 'started' ||
          (current.ended_at !== null && current.ended_at !== undefined)
        ) {
          return { applied: false, detail: 'reissue_target_no_longer_started' };
        }
        transaction.signIn.updateCode({
          signInRef: target.sign_in_ref,
          codeDigest: digestSignInCode(code),
          deliveryState: delivered ? 'delivered' : 'failed',
        });
        transaction.auditEvent.insert({
          eventRef: random.opaqueRef(),
          eventKind: delivered ? 'sign_in_code_reissued' : 'sign_in_code_delivery_failed',
          signInRef: target.sign_in_ref,
          accountRef: account.account_ref,
          deliveryRoute: outcome.mode,
          codeValue: delivered && outcome.mode === 'simulated' ? code : null,
        });
        return { applied: true };
      });

      if (!applied.applied) {
        return { kind: 'input_error', operation: OPERATION.REISSUE_SIGN_IN_CODE, detail: applied.detail };
      }
      // The operation 4 refusal list contains only not_administrator, so a re-issued delivery that
      // fails is reported in the safe view model's delivery state, not as a refusal from outside the
      // list. The failure is recorded in the audit trail and remains re-issuable (FR-27).
      return success(OPERATION.REISSUE_SIGN_IN_CODE, {
        reissued: true,
        deliveryState: delivered ? 'delivered' : 'failed',
      });
    });
  }

  // ------------------------------------------------------------------ sign out (operation 17; CR-D24)
  async function signOut({ sessionRef }) {
    return runWithContentionRetry(async () => {
      if (typeof sessionRef === 'string' && sessionRef.length > 0) {
        // The row stays for its audit reference; ended_at makes it resolve to no requester. The update
        // is idempotent, and an unknown reference is treated the same as an absent one.
        store.runTransaction((transaction) => {
          transaction.signIn.endSession(sessionRef);
        });
      }
      return {
        kind: 'success',
        operation: OPERATION.SIGN_OUT,
        view: {},
        // The emitter translates this into the cookie-clearing Set-Cookie header; the client also
        // clears its own memory after a successful response.
        clearSession: true,
      };
    });
  }

  // ------------------------------------------------------------------ read the session (operation 18; CR-D25)
  async function readSession({ sessionRef }) {
    const requester = resolveRequester(sessionRef);
    if (requester.kind === REQUESTER.ADMINISTRATOR) {
      return success(OPERATION.READ_SESSION, { signedIn: true, subject: 'administrator' });
    }
    if (requester.kind === REQUESTER.COMPLETED_VOTER) {
      // The account row holds no data this operation needs except the phone number, and that is
      // returned only masked — the same representation operation 3 uses. No option, ballot or full
      // phone value is in this view model.
      const account = repositories.account.findByRef(requester.accountRef);
      if (account !== undefined) {
        return success(OPERATION.READ_SESSION, {
          signedIn: true,
          subject: 'account',
          maskedPhone: maskPhoneNumber(account.phone_number),
          name: account.name,
        });
      }
    }
    return success(OPERATION.READ_SESSION, { signedIn: false });
  }

  return Object.freeze({
    resolveRequester,
    signInAdministrator,
    startVoterSignIn,
    completeVoterSignIn,
    reissueSignInCode,
    signOut,
    readSession,
  });
}
