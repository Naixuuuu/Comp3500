/**
 * The transaction retry rule.
 *
 * ADR-2 step 7 fixes it for the cast: "if the store reports contention at the write step, the
 * operation restarts the whole transaction from step 1; it never resumes from a pre-check made in
 * the failed attempt". ADR-10 relies on the same rule when a cast and a deletion race. The rule is
 * implemented once, here, for every writing operation, because the two racing operations must not
 * drift apart: if one of them resumed from a stale pre-check, the check and the write would no
 * longer be in the same transaction and the design's second line of defence would be defeated.
 *
 * The callback receives the zero-based attempt number so that the transaction observer can report
 * it, and the application can pass it on. That matters for the test binding of C-11: a paused
 * transaction that is released loses its first attempt to contention and has to retry, and the
 * test's pause predicate must be able to pause the first attempt only. The release composition
 * binds a no-op observer, so the attempt number is never observable through the interface.
 */

import { StoreContentionError } from './ports.js';

const MAX_ATTEMPTS = 8;
const RETRY_DELAY_MILLISECONDS = 2;

function defaultDelay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/**
 * Run one operation as a transaction, restarting the whole transaction when the store reports
 * contention. A refusal returned by the callback is a normal outcome and is not retried.
 *
 * @param {object} options
 * @param {{write: (fn: Function) => Promise<any>}} options.unitOfWork
 * @param {(transaction: object, attempt: number) => Promise<any>} options.attempt
 * @param {number} [options.maxAttempts]
 * @param {(milliseconds: number) => Promise<void>} [options.delay]
 * @returns {Promise<any>}
 */
export async function withTransactionRetry({
  unitOfWork,
  attempt,
  maxAttempts = MAX_ATTEMPTS,
  delay = defaultDelay,
}) {
  let lastContention;
  for (let number = 0; number < maxAttempts; number += 1) {
    try {
      return await unitOfWork.write((transaction) => attempt(transaction, number));
    } catch (error) {
      if (!(error instanceof StoreContentionError)) throw error;
      lastContention = error;
      // Yield before the restart so that the operation that holds the lock can commit. Without
      // the delay a retry would spin against a lock held by a request that is about to finish in
      // the same event loop turn.
      await delay(RETRY_DELAY_MILLISECONDS);
    }
  }
  throw lastContention;
}
