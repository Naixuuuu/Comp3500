/**
 * The ballot application operation (operation 13, FR-3/4/17/18/19/21, FR-25).
 *
 * The ordered refusal list is the specification's first list, exactly:
 * `not_signed_in → form_not_found → form_not_open → form_closed → invalid_option → multiple_options →
 * already_voted` (`docs/02-specification.md` §3.0; `docs/04-architecture.md` §3.6).
 *
 * The single-ballot rule is decided by the FR-36 record's insert (ADR-003): there is **no read of that
 * record anywhere on this path**. The insert is attempted inside the same transaction as the ballot;
 * its unique rejection is mapped to `already_voted` and the transaction rolls back without writing
 * the ballot. The schema's unique constraint is the enforcement point; the transaction boundary is
 * what makes it sufficient.
 */

import { OPERATION } from '../identity/operations.js';
import { BALLOT_DECISION, decideBallot } from '../model/domain/ballot.js';
import { phaseOf, PHASE } from '../model/domain/phase.js';
import { runWithContentionRetry } from '../model/persistence/retry.js';
import { firstRefusalFor, REQUIRED } from './requester-policy.js';
import { success } from './result.js';

/**
 * @param {{store: object, clock: object, identity: object, mint: Function, random: object}} bindings
 */
export function createBallotService({ store, clock, identity, mint, random }) {
  async function castBallot({ sessionRef, formRef, optionRefs }) {
    return runWithContentionRetry(async () => {
      const requester = identity.resolveRequester(sessionRef);
      const first = firstRefusalFor({
        requester,
        required: REQUIRED.COMPLETED_VOTER,
        operation: OPERATION.CAST_BALLOT,
        mint,
      });
      if (first !== null) return first;
      // The snapshot binds the operation: the account reference comes from the resolved sign-in, never
      // from a request field (FR-25, ADR-002).
      const accountRef = requester.accountRef;
      const now = clock.now();
      return store.runTransaction((transaction) => {
        const form = transaction.form.get(formRef);
        if (form === undefined) {
          return mint({ code: 'form_not_found', operation: OPERATION.CAST_BALLOT });
        }
        const phase = phaseOf(form.opens_at, form.closes_at, now);
        if (phase === PHASE.NOT_OPEN) {
          return mint({ code: 'form_not_open', operation: OPERATION.CAST_BALLOT });
        }
        if (phase === PHASE.CLOSED) {
          return mint({ code: 'form_closed', operation: OPERATION.CAST_BALLOT });
        }
        const options = transaction.form.listOptions(formRef);
        const decision = decideBallot(optionRefs, options);
        if (decision.decision !== BALLOT_DECISION.ACCEPTED) {
          return mint({ code: decision.decision, operation: OPERATION.CAST_BALLOT });
        }

        // FR-36 record first: the unique rejection of this insert is the deciding step (ADR-003).
        const right = transaction.accountRight.insert({ formRef, accountRef });
        if (right.outcome === 'duplicate') {
          return mint({ code: 'already_voted', operation: OPERATION.CAST_BALLOT });
        }
        if (right.outcome === 'reference_missing') {
          // The form or the account disappeared under the transaction; no ballot may be stored.
          return mint({ code: 'form_not_found', operation: OPERATION.CAST_BALLOT });
        }

        // The recorded ballot carries the form, the option and a random nonce, and nothing else
        // (FR-35; ADR-004): no account value, no time, no order-bearing value.
        const ballot = transaction.ballot.insert({
          formRef,
          ballotNonce: random.ballotNonce(),
          optionRef: decision.optionRef,
        });
        if (ballot.outcome === 'reference_missing') {
          return mint({ code: 'form_not_found', operation: OPERATION.CAST_BALLOT });
        }
        return success(OPERATION.CAST_BALLOT, { recorded: true });
      });
    });
  }

  return Object.freeze({ castBallot });
}
