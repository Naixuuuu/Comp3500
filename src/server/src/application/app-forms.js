/**
 * `app-forms` — the administration of voting forms: list, view, create, replace options, change
 * the closing time and delete.
 *
 * This module is the only write path for a voting form and its options (`docs/04-architecture.md`
 * §2.3). Every change is decided by the domain policy for its operation before anything is
 * written, and the whole decision and write happen in one transaction (ADR-9): a check separated
 * from the write it justifies is exactly the kind of gap the closing-time and option-freeze rules
 * could slip through.
 *
 * Two rules from the design are visible in the code:
 *
 * - **The phase is computed from one sampled instant per operation** (ADR-3). The instant is
 *   sampled before the transaction in the read operations and at the start of the operation in the
 *   write operations, and the same value decides the refusal and the phase reported in the
 *   response.
 * - **Deletion has no phase rule.** The only protection the requirements state is the recorded
 *   ballots (FR-13, ADR-10): an open or closed form holding no ballots may be deleted, and the
 *   delete transaction counts the ballots and refuses `form_has_ballots`. The store's restrict
 *   rule is the second line; it is mapped to the same refusal.
 */

import { maskPhoneNumber } from '../domain/masked-phone.js';
import { phaseOf, PHASE, remainingMilliseconds } from '../domain/phase.js';
import {
  administratorOnlyDecision,
  changeVotingFormDecision,
  deleteVotingFormDecision,
  positionedOptionSet,
} from '../domain/policies.js';
import { REFUSAL_CODE } from '../domain/refusals.js';
import { withTransactionRetry } from './retry-transaction.js';
import { sessionSubject } from './session.js';

/**
 * The shape of a voting form as the application returns it. Instants are epoch milliseconds at
 * this layer (the domain value type); the presentation layer renders them as ISO-8601 UTC text.
 *
 * `remaining_ms` deliberately differs by phase:
 * - `null` before the opening time — FR-15 forbids presenting a countdown value;
 * - the positive remaining interval while open;
 * - `0` from the closing instant — AC-16.3 requires the zero state and AC-16.4 forbids a positive
 *   value, while ADR-3 makes that instant already `closed`.
 */
function votingFormView({ form, options, now }) {
  const phase = phaseOf(form.opens_at, form.closes_at, now);
  const remaining =
    phase === PHASE.NOT_OPEN
      ? null
      : phase === PHASE.CLOSED
        ? 0
        : remainingMilliseconds(form.closes_at, now);
  return {
    form_ref: form.form_ref,
    name: form.name,
    opens_at: form.opens_at,
    closes_at: form.closes_at,
    phase,
    remaining_ms: remaining,
    options: options.map((option) => ({
      option_ref: option.option_ref,
      label: option.label,
      position: option.position,
    })),
  };
}

function summarizeForm(form, now, options = []) {
  return {
    form_ref: form.form_ref,
    name: form.name,
    opens_at: form.opens_at,
    closes_at: form.closes_at,
    phase: phaseOf(form.opens_at, form.closes_at, now),
    options,
  };
}

export function createFormOperations({ unitOfWork, clock, randomSource, observer }) {
  function administratorOf(transaction, sessionRef) {
    const signIn = sessionRef === undefined ? undefined : transaction.signIns.get(sessionRef);
    return sessionSubject(signIn);
  }

  return {
    /**
     * The selection route the use cases assume (UC-3 step 1, UC-9 step 1). Anyone may call it; it
     * exposes the name and phase of every voting form and nothing else (`docs/04-architecture.md`
     * §5.3).
     */
    async listVotingForms() {
      const now = clock.now();
      return unitOfWork.read((transaction) => {
        const forms = transaction.forms.list();
        return {
          ok: true,
          data: { forms: forms.map((form) => summarizeForm(form, now)) },
        };
      });
    },

    /** View one voting form, its options, its phase and (while open) the remaining interval. */
    async viewVotingForm({ formRef }) {
      const now = clock.now();
      return unitOfWork.read((transaction) => {
        const form = transaction.forms.get(formRef);
        if (form === undefined) return { ok: false, refusal: REFUSAL_CODE.FORM_NOT_FOUND };
        const options = transaction.forms.optionsOf(formRef);
        return { ok: true, data: { form: votingFormView({ form, options, now }) } };
      });
    },

    /**
     * Create a voting form with its name, opening time and closing time. It is created with no
     * options: a zero-option form is permitted (gap G-7), and the option set is replaced through
     * the change operation. No closing-time value is refused (gap G-6).
     */
    async createVotingForm({ sessionRef, name, opensAt, closesAt }) {
      const now = clock.now();
      return withTransactionRetry({
        unitOfWork,
        attempt: (transaction) => {
          const subject = administratorOf(transaction, sessionRef);
          const refusal = administratorOnlyDecision({
            isAdministrator: subject.isAdministrator,
          });
          if (refusal !== null) return { ok: false, refusal };

          const formRef = randomSource.opaqueRef();
          transaction.forms.insert({ formRef, name, opensAt, closesAt });
          const form = transaction.forms.get(formRef);
          return { ok: true, data: { form: votingFormView({ form, options: [], now }) } };
        },
      });
    },

    /**
     * Replace the voting form's option set as a whole. Allowed only before the opening instant;
     * once open, `options_frozen` (FR-11); once closed, `form_closed` (FR-12).
     */
    async changeOptions({ sessionRef, formRef, labels }) {
      const now = clock.now();
      return withTransactionRetry({
        unitOfWork,
        attempt: (transaction) => {
          const subject = administratorOf(transaction, sessionRef);
          const form = transaction.forms.get(formRef);
          const phase =
            form === undefined ? undefined : phaseOf(form.opens_at, form.closes_at, now);
          const refusal = changeVotingFormDecision({
            change: 'options',
            isAdministrator: subject.isAdministrator,
            formFound: form !== undefined,
            phase,
          });
          if (refusal !== null) return { ok: false, refusal };

          const options = positionedOptionSet(labels).map((option) => ({
            ...option,
            optionRef: randomSource.opaqueRef(),
          }));
          transaction.forms.replaceOptions(formRef, options);
          const storedOptions = transaction.forms.optionsOf(formRef);
          return {
            ok: true,
            data: { form: votingFormView({ form, options: storedOptions, now }) },
          };
        },
      });
    },

    /**
     * Change the closing time while the form has not closed (FR-20). The change is refused
     * `form_closed` once the closing instant has arrived, which is what makes a closed voting form
     * impossible to reopen (FR-22, ADR-3).
     */
    async changeClosingTime({ sessionRef, formRef, closesAt }) {
      const now = clock.now();
      return withTransactionRetry({
        unitOfWork,
        attempt: (transaction) => {
          const subject = administratorOf(transaction, sessionRef);
          const form = transaction.forms.get(formRef);
          const phase =
            form === undefined ? undefined : phaseOf(form.opens_at, form.closes_at, now);
          const refusal = changeVotingFormDecision({
            change: 'closing_time',
            isAdministrator: subject.isAdministrator,
            formFound: form !== undefined,
            phase,
          });
          if (refusal !== null) return { ok: false, refusal };

          transaction.forms.updateClosingTime(formRef, closesAt);
          const options = transaction.forms.optionsOf(formRef);
          const changed = { ...form, closes_at: closesAt };
          return {
            ok: true,
            data: { form: votingFormView({ form: changed, options, now }) },
          };
        },
      });
    },

    /**
     * Delete a voting form that holds no recorded ballots (FR-13). The ballot count and the delete
     * are one transaction; the observer's pause point is after the count and before the delete, so
     * the test arrangement can hold a cast and a delete against each other (C-11, ADR-10). If a
     * cast commits in that window, the store's restrict rule refuses the deletion and the outcome
     * is mapped to the same `form_has_ballots` the count would have produced.
     */
    async deleteVotingForm({ sessionRef, formRef }) {
      return withTransactionRetry({
        unitOfWork,
        attempt: async (transaction, attemptNumber) => {
          const subject = administratorOf(transaction, sessionRef);
          const form = transaction.forms.get(formRef);
          const ballotCount =
            form !== undefined && subject.isAdministrator
              ? transaction.forms.countBallots(formRef)
              : 0;
          const refusal = deleteVotingFormDecision({
            isAdministrator: subject.isAdministrator,
            formFound: form !== undefined,
            ballotCount,
          });
          if (refusal !== null) return { ok: false, refusal };

          await observer.afterPreChecks({
            operation: 'delete_voting_form',
            formRef,
            attempt: attemptNumber,
          });

          const outcome = transaction.forms.delete(formRef);
          if (outcome === 'has_ballots') return { ok: false, refusal: REFUSAL_CODE.FORM_HAS_BALLOTS };
          if (outcome === 'not_found') return { ok: false, refusal: REFUSAL_CODE.FORM_NOT_FOUND };
          return { ok: true, data: { deleted: true } };
        },
      });
    },
  };
}
