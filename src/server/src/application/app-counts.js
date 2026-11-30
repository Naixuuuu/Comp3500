/**
 * `app-counts` — the live count and the final count.
 *
 * ADR-11: a count is never stored. Both operations are per-option aggregates computed at read
 * time from the recorded ballots, so a count cannot disagree with the ballots it counts and there
 * is no second source of truth to repair. An option with no ballots is returned with a zero count,
 * so the aggregate covers every option of the form.
 *
 * The two operations differ only in audience and phase. The live count is administrator-only and
 * available while the form is open (FR-29); outside the open phase it succeeds and reports that no
 * live count is available (the design's answer to gap G-9 — the requirements define no refusal for
 * that state). The final count is any completed sign-in and available from the closing instant
 * (FR-30). Neither operation writes anything, so reading a count leaves no record.
 */

import { phaseOf } from '../domain/phase.js';
import { finalCountDecision, liveCountDecision } from '../domain/policies.js';
import { sessionSubject } from './session.js';

export function createCountOperations({ unitOfWork, clock }) {
  return {
    /** FR-29: only a completed administrator sign-in, and only while the form is open. */
    async liveCount({ sessionRef, formRef }) {
      const now = clock.now();
      return unitOfWork.read((transaction) => {
        const signIn =
          sessionRef === undefined ? undefined : transaction.signIns.get(sessionRef);
        const subject = sessionSubject(signIn);
        const form = transaction.forms.get(formRef);
        const phase =
          form === undefined ? undefined : phaseOf(form.opens_at, form.closes_at, now);

        const decision = liveCountDecision({
          isAdministrator: subject.isAdministrator,
          formFound: form !== undefined,
          phase,
        });
        if (decision.refusal !== undefined) return { ok: false, refusal: decision.refusal };

        if (!decision.available) {
          return {
            ok: true,
            data: { form_ref: formRef, phase, count_available: false, counts: null },
          };
        }
        return {
          ok: true,
          data: {
            form_ref: formRef,
            phase,
            count_available: true,
            counts: transaction.ballots.countByOption(formRef),
          },
        };
      });
    },

    /** FR-30: any completed sign-in, administrator or account, from the closing instant onward. */
    async finalCount({ sessionRef, formRef }) {
      const now = clock.now();
      return unitOfWork.read((transaction) => {
        const signIn =
          sessionRef === undefined ? undefined : transaction.signIns.get(sessionRef);
        const subject = sessionSubject(signIn);
        const form = transaction.forms.get(formRef);
        const phase =
          form === undefined ? undefined : phaseOf(form.opens_at, form.closes_at, now);

        const refusal = finalCountDecision({
          signedIn: subject.completed,
          formFound: form !== undefined,
          phase,
        });
        if (refusal !== null) return { ok: false, refusal };

        return {
          ok: true,
          data: {
            form_ref: formRef,
            phase,
            counts: transaction.ballots.countByOption(formRef),
          },
        };
      });
    },
  };
}
