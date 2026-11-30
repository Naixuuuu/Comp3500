/**
 * The contention retry rule of ADR-008: "a store-contention outcome restarts the whole operation from
 * its start".
 *
 * The attempt callback must contain the whole operation — the requester resolution, the clock
 * sample, the form read and the transaction — not just the transaction. That is the point: a retry
 * after another writer committed must re-decide everything, never resume from a read taken before
 * the failed attempt.
 *
 * Contention cannot occur in the delivered operating model (one process, one synchronous connection),
 * so this path never runs in a normal round; it exists because the decision requires that it be
 * handled if a store configuration ever produces it, and the unit tests exercise the rule directly.
 */

import { StoreContentionError } from './sqlite-errors.js';

const MAX_ATTEMPTS = 3;

export async function runWithContentionRetry(attempt, { maxAttempts = MAX_ATTEMPTS } = {}) {
  let lastContention;
  for (let number = 1; number <= maxAttempts; number += 1) {
    try {
      return await attempt(number);
    } catch (error) {
      if (!(error instanceof StoreContentionError)) throw error;
      lastContention = error;
    }
  }
  throw lastContention;
}
