/**
 * `app-balloting` — the one cast operation.
 *
 * **The single-ballot rule has one guard, and this is it.** The who-voted row (the unique
 * `(voting form, account)` pair) and the recorded ballot are inserted in one transaction, and the
 * store's unique constraint decides every simultaneous attempt. The duplicate pre-check exists
 * only so a polite sequence gets a readable `already_voted`; it is not the guard, because two
 * simultaneous attempts can both pass it. The reported cost of this design is recorded in ADR-1,
 * ADR-2 and CR-13: if this transaction is ever split, or a second write path appears, the rule is
 * gone and the unlinkable records cannot prove it afterwards. Do not restructure this operation
 * without re-reading ADR-2.
 *
 * The transaction restarts from step 1 on store contention (ADR-2 step 7). Because the instant is
 * sampled inside the attempt, a retry re-runs every pre-check against the current time and the
 * current store state — it never resumes from the failed attempt's pre-check. The rollback request
 * on the ballot insert covers the one case where the guard has already been written: if the
 * recorded ballot cannot be written, the who-voted row must not be committed either.
 */

import { phaseOf } from '../domain/phase.js';
import { castBallotDecision } from '../domain/policies.js';
import { REFUSAL_CODE } from '../domain/refusals.js';
import { rolledBack, STORE_CONFLICT } from './ports.js';
import { withTransactionRetry } from './retry-transaction.js';
import { sessionSubject } from './session.js';

export function createBallotingOperations({ unitOfWork, clock, randomSource, observer }) {
  return {
    /**
     * Cast one ballot naming exactly one option of one voting form.
     *
     * The request carries no account identifier: the account comes from the session-scoped
     * sign-in reference resolved server-side (ADR-1, ADR-2, invariant I-11). The response carries
     * the recorded outcome as a fact, and no ballot reference, nonce or receipt.
     */
    async castBallot({ sessionRef, formRef, optionRefs }) {
      return withTransactionRetry({
        unitOfWork,
        attempt: async (transaction, attemptNumber) => {
          // ADR-2 restarts the whole transaction from step 1 on contention, and step 1 samples the
          // server instant: the sample therefore belongs inside the attempt, not before the loop.
          const now = clock.now();
          const signIn =
            sessionRef === undefined ? undefined : transaction.signIns.get(sessionRef);
          const subject = sessionSubject(signIn);
          const form = transaction.forms.get(formRef);
          const phase =
            form === undefined ? undefined : phaseOf(form.opens_at, form.closes_at, now);
          const formOptions =
            form === undefined ? [] : transaction.forms.optionsOf(formRef);
          const alreadyVoted =
            subject.accountRef !== undefined &&
            transaction.ballotRights.exists(formRef, subject.accountRef);

          const decision = castBallotDecision({
            signedIn: subject.isVoterAccount,
            formFound: form !== undefined,
            phase,
            optionRefs,
            formOptionRefs: formOptions.map((option) => option.option_ref),
            alreadyVoted,
          });
          if (decision.refusal !== undefined) return { ok: false, refusal: decision.refusal };

          // The declared pause point for the concurrency arrangement (C-11): every refusal
          // pre-check has run, and the first write has not. Releasing two attempts here is what
          // makes TST-19 exercise the constraint instead of two sequential requests.
          await observer.afterPreChecks({
            operation: 'cast_ballot',
            formRef,
            accountRef: subject.accountRef,
            attempt: attemptNumber,
          });

          // Step 9 of the cast path: the guard. Its rejection is the store deciding a simultaneous
          // attempt; the refusal is `already_voted` and nothing is committed.
          const right = transaction.ballotRights.insert({
            formRef,
            accountRef: subject.accountRef,
          });
          if (right.conflict === STORE_CONFLICT.DUPLICATE) {
            return { ok: false, refusal: REFUSAL_CODE.ALREADY_VOTED };
          }

          // Step 10: the recorded ballot, carrying the voting form, the option and a fresh random
          // nonce — and nothing else (ADR-1, FR-35). A rejection means the form or option vanished
          // under the transaction; the who-voted row written above must be rolled back with it,
          // and the requirement's allowed outcome is that the ballot is refused `form_not_found`.
          const ballot = transaction.ballots.insert({
            formRef,
            optionRef: decision.optionRef,
            nonce: randomSource.ballotNonce(),
          });
          if (ballot.conflict === STORE_CONFLICT.REFERENCE) {
            return rolledBack({ ok: false, refusal: REFUSAL_CODE.FORM_NOT_FOUND });
          }

          return { ok: true, data: { recorded: true } };
        },
      });
    },
  };
}
