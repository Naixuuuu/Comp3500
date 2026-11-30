/**
 * The clock adapters.
 *
 * ADR-3 and ADR-12 make the clock a port: every operation samples the current instant once through
 * it, the domain receives that instant as a value, and the release composition binds the system
 * clock while a test composition can bind a controllable one. The domain cannot read a clock at
 * all, which is the tripwire: a phase decision taken against ambient time cannot hide from the
 * bound clock.
 *
 * The controllable clock is a composition binding, not a capability: no route reads or sets it
 * (C-2, ES-6), and the release composition does not contain it.
 */

import { isInstantValue } from '../domain/values.js';

/** The release binding: the system's notion of the current instant, in epoch milliseconds. */
export function createSystemClock() {
  return Object.freeze({
    kind: 'system',
    now: () => Date.now(),
  });
}

/**
 * The test binding: a clock whose instant the harness sets or advances. `now` is what every
 * operation samples; `read` exists so a test can assert what the server will observe next.
 *
 * @param {number} [initialInstant] epoch milliseconds; defaults to the system instant at creation
 */
export function createControllableClock(initialInstant = Date.now()) {
  if (!isInstantValue(initialInstant)) {
    throw new Error('the controllable clock needs an integer epoch-millisecond instant');
  }
  let current = initialInstant;
  return {
    kind: 'controllable',
    now() {
      return current;
    },
    set(instant) {
      if (!isInstantValue(instant)) {
        throw new Error('the controllable clock needs an integer epoch-millisecond instant');
      }
      current = instant;
    },
    advance(milliseconds) {
      current += milliseconds;
    },
    read() {
      return current;
    },
  };
}
