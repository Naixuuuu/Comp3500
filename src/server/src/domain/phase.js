/**
 * The phase function — the single definition of not-yet-open, open and closed.
 *
 * ADR-3: the opening and closing times stored on the voting form, evaluated against one instant
 * sampled by the server, are the only definition of the phase. There is no closed flag and no
 * scheduled job that could disagree with the stored times. The function is pure and takes the
 * sampled instant as a value; the domain never reads a clock (ADR-5).
 *
 * The order of the two comparisons is part of the decision. For a voting form whose closing time
 * is at or before its opening time (gap G-6 — no rule is invented for that value), a sampled
 * instant before the opening time is `not_open` even though it is also after the closing time,
 * because ADR-3 places the earlier condition (`not_open`) first: a ballot then receives
 * `form_not_open` rather than `form_closed`. From the closing instant onward the form is `closed`.
 */

export const PHASE = Object.freeze({
  NOT_OPEN: 'not_open',
  OPEN: 'open',
  CLOSED: 'closed',
});

export function phaseOf(opensAt, closesAt, now) {
  if (now < opensAt) return PHASE.NOT_OPEN;
  if (now >= closesAt) return PHASE.CLOSED;
  return PHASE.OPEN;
}

/**
 * The remaining interval to the closing time, clamped at zero. It is only meaningful while the
 * form is open or closed; the caller decides whether a countdown value is presented at all
 * (FR-15 forbids one before the opening time).
 */
export function remainingMilliseconds(closesAt, now) {
  return Math.max(0, closesAt - now);
}
