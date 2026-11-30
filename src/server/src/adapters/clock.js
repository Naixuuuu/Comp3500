/**
 * The clock adapters (ADR-009 arrangement 1).
 *
 * The rule parts sample the clock port once per operation and pass the instant into the domain; the
 * domain reads no clock and the store's wall clock is never consulted, so the phase of every voting
 * form is always the function of the two stored instants and the one sampled instant (ADR-008).
 *
 * The controllable adapter exists for the test composition only. It is a composition binding, never
 * a route: no operation, request field or screen sets or reads the clock, and the release
 * configuration binds the system clock.
 */

import { CLOCK_BINDING } from '../ports/ports.js';

function requireInstant(instant) {
  if (!Number.isSafeInteger(instant)) {
    throw new Error('a clock instant must be an integer count of milliseconds since the Unix epoch');
  }
  return instant;
}

/** The release binding: the host's notion of the current instant. */
export function createSystemClock() {
  return Object.freeze({
    kind: CLOCK_BINDING.SYSTEM,
    now: () => Date.now(),
  });
}

/**
 * The test binding: an instant the test can set or advance. `read()` is only for the test; the rule
 * parts call `now()` exactly once per operation, which is what makes "one operation, one sampled
 * instant" observable.
 */
export function createControllableClock(initialInstant = Date.now()) {
  let current = requireInstant(initialInstant);
  return Object.freeze({
    kind: CLOCK_BINDING.CONTROLLABLE,
    now: () => current,
    set(instant) {
      current = requireInstant(instant);
    },
    advance(milliseconds) {
      if (!Number.isSafeInteger(milliseconds)) {
        throw new Error('a clock advance must be an integer count of milliseconds');
      }
      current += milliseconds;
    },
    read: () => current,
  });
}
