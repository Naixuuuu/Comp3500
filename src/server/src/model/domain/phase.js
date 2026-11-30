/**
 * The phase rule — the one definition of not-yet-open, open and closed (FR-15, FR-16, FR-17,
 * FR-20, FR-21; ADR-002/ADR-008).
 *
 * The phase is a function of the voting form's two stored instants and the instant the operation
 * sampled from the clock port. It is pure and reads no clock: there is no stored phase, no closed
 * flag and no store time (data model §6.4), so there is nothing that can disagree with the two
 * stored instants.
 *
 * The comparison order matters: before the opening instant is `not_open` even when the closing
 * instants is also in the past (a closing time at or before the opening time produces a form that
 * never opens; the requirements fix no rule for that value — G-6 — and the design invents none).
 * At or after the closing instant is `closed`.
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
 * The remaining interval to the closing instant, clamped at zero. The caller decides whether the
 * interface presents it: before opening there is no countdown value (FR-15); at and after closing
 * the value is zero, which is the one value that satisfies AC-16.3 (zero at the closing instant)
 * and AC-16.4 (no positive value afterwards).
 */
export function remainingInterval(closesAt, now) {
  return Math.max(0, closesAt - now);
}
