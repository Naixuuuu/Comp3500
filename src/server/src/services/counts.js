/**
 * The count application operations (operations 7 and 8; FR-5, FR-29, FR-30).
 *
 * Counts are made from the recorded ballots by one aggregate read per request; no stored count and no
 * count column exists anywhere (data model S-12), and the view never computes one.
 *
 * - **Live count** (operation 7): the administrator, while the voting form is open. The ordered
 *   refusal list is `not_administrator → form_not_found`. Outside the open phase the requirements
 *   define no refusal (specification gap G-9, UC-11 A1: "no live count exists, and the administrator
 *   sees the voting form's phase instead"), so the operation succeeds with the phase and a null count;
 *   it invents no refusal code and no count.
 * - **Final count** (operation 8): ANYONE once the form has closed (CR-D36, 1 December 2026 - the
 *   customer asked to see the result without signing in; the live count stays administrator-only).
 *   The ordered list is
 *   `not_signed_in → form_not_found → final_count_not_available`.
 */

import { OPERATION } from '../identity/operations.js';
import { phaseOf, PHASE } from '../model/domain/phase.js';
import { firstRefusalFor, REQUIRED } from './requester-policy.js';
import { success } from './result.js';

function countView(rows) {
  return {
    options: rows.map((row) => ({
      optionRef: row.option_ref,
      label: row.label,
      count: row.count,
    })),
  };
}

/**
 * @param {{store: object, clock: object, identity: object, mint: Function}} bindings
 */
export function createCountService({ store, clock, identity, mint }) {
  const repositories = store.repositories;

  function viewLiveCount({ sessionRef, formRef }) {
    const requester = identity.resolveRequester(sessionRef);
    const first = firstRefusalFor({
      requester,
      required: REQUIRED.ADMINISTRATOR,
      operation: OPERATION.VIEW_LIVE_COUNT,
      mint,
    });
    if (first !== null) return first;
    const now = clock.now();
    const form = repositories.form.get(formRef);
    if (form === undefined) {
      return mint({ code: 'form_not_found', operation: OPERATION.VIEW_LIVE_COUNT });
    }
    const phase = phaseOf(form.opens_at, form.closes_at, now);
    if (phase !== PHASE.OPEN) {
      // The gap-G-9 reading: no live count exists outside the open phase, and the phase is returned
      // instead. This is not a refusal because the specification names none for this operation.
      return success(OPERATION.VIEW_LIVE_COUNT, { formRef, phase, count: null });
    }
    return success(OPERATION.VIEW_LIVE_COUNT, {
      formRef,
      phase,
      count: countView(repositories.option.countByOption(formRef)),
    });
  }

  function viewFinalCount({ sessionRef, formRef }) {
    const requester = identity.resolveRequester(sessionRef);
    const first = firstRefusalFor({
      requester,
        // CR-D36: once the form has closed the final count is public. The live count stays
        // administrator-only (CR-11) - this is the result, not a running tally.
      required: REQUIRED.ANY,
      operation: OPERATION.VIEW_FINAL_COUNT,
      mint,
    });
    if (first !== null) return first;
    const now = clock.now();
    const form = repositories.form.get(formRef);
    if (form === undefined) {
      return mint({ code: 'form_not_found', operation: OPERATION.VIEW_FINAL_COUNT });
    }
    const phase = phaseOf(form.opens_at, form.closes_at, now);
    if (phase !== PHASE.CLOSED) {
      return mint({ code: 'final_count_not_available', operation: OPERATION.VIEW_FINAL_COUNT });
    }
    return success(OPERATION.VIEW_FINAL_COUNT, {
      formRef,
      phase,
      count: countView(repositories.option.countByOption(formRef)),
    });
  }

  return Object.freeze({ viewLiveCount, viewFinalCount });
}
