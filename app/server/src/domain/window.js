/**
 * The voting window — CR-5.
 *
 * Pure functions: no database, no clock of their own. `now` is always injected so every rule
 * below can be tested at any instant, including exactly on a boundary.
 *
 * The customer's rule: "归零时不允许再投票" — when the countdown reaches zero, voting stops.
 * The boundary is therefore decisive: at exactly `closes_at` the window is already closed.
 * That matters because the client renders a countdown from the same numbers, and the two must
 * agree at the moment the timer shows 00:00:00.
 */

export const PHASE = {
  NOT_STARTED: 'not_started',
  OPEN: 'open',
  ENDED: 'ended',
};

/** Which phase of its window a form is in. */
export function phaseOf(form, now = Date.now()) {
  const from = form.opens_at ? Date.parse(form.opens_at) : null;
  const until = form.closes_at ? Date.parse(form.closes_at) : null;
  if (from !== null && Number.isFinite(from) && now < from) return PHASE.NOT_STARTED;
  // Exactly on the closing instant counts as ended, not open.
  if (until !== null && Number.isFinite(until) && now >= until) return PHASE.ENDED;
  return PHASE.OPEN;
}

/**
 * May this form accept a ballot right now?
 *
 * Two independent controls, and either one can refuse:
 *   - the administrative session must be `open`
 *   - the clock must be inside [opens_at, closes_at]
 */
export function canAcceptVotes(form, now = Date.now()) {
  if (form.status !== 'open') {
    return { ok: false, code: 'form_not_open', message: 'This form is not open for voting' };
  }
  // Deliberately routed through `timeRemaining` rather than re-deriving the phase: the number the
  // client renders and the decision the server makes must come from the same call, or the two can
  // disagree at the instant the displayed countdown reaches zero.
  const { phase } = timeRemaining(form, now);
  if (phase === PHASE.NOT_STARTED) {
    return { ok: false, code: 'voting_not_started', message: 'Voting has not started yet' };
  }
  if (phase === PHASE.ENDED) {
    return { ok: false, code: 'voting_ended', message: 'Voting has ended' };
  }
  return { ok: true, code: null, message: '' };
}

/** Milliseconds until the next boundary, and which boundary that is. */
export function timeRemaining(form, now = Date.now()) {
  const phase = phaseOf(form, now);
  if (phase === PHASE.NOT_STARTED) return { phase, ms: Date.parse(form.opens_at) - now };
  if (phase === PHASE.OPEN) return { phase, ms: Date.parse(form.closes_at) - now };
  return { phase, ms: 0 };
}

/** Validate an administrator-supplied window. Throws a plain Error the route converts. */
export function validateWindow(opensAt, closesAt) {
  const from = Date.parse(opensAt);
  const until = Date.parse(closesAt);
  if (!Number.isFinite(from)) return { ok: false, code: 'invalid_dates', message: 'A start time is required' };
  if (!Number.isFinite(until)) return { ok: false, code: 'invalid_dates', message: 'An end time is required' };
  if (until <= from) {
    return { ok: false, code: 'invalid_dates', message: 'The end time must be after the start time' };
  }
  return { ok: true, opensAt: new Date(from).toISOString(), closesAt: new Date(until).toISOString() };
}
