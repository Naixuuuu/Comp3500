/**
 * The transaction observer adapters.
 *
 * ADR-12 arrangement 4 needs "at the same moment" to be reproducible rather than hoped for: the
 * cast and delete operations accept an observer and call it once, after their refusal pre-checks
 * and before their first write. The release composition binds the no-op observer, which cannot
 * block. A test composition binds the pausable observer, holds two operations at that point,
 * releases them together or in a chosen order, and can show from the recorded holds that the two
 * attempts really overlapped (C-11). That record is evidence the test reads; it is not stored in
 * the voting records.
 *
 * The pause event names the operation, the voting form, the account for a cast, and the zero-based
 * attempt number. The attempt number matters: a paused transaction that loses to contention is
 * retried from step 1 (ADR-2) and would pause again; a test's pause predicate normally pauses
 * attempt 0 only, so the retry runs without a second hold.
 *
 * Neither binding is reachable through the delivered interface (ES-6, C-20).
 */

/** The release binding: a no-op that cannot block. */
export function createNoopObserver() {
  return Object.freeze({
    kind: 'noop',
    async afterPreChecks() {
      // Deliberately empty: the release composition must never pause a transaction.
    },
  });
}

/**
 * The test binding: pauses at the declared point until released by the test.
 *
 * Usage shape (documented for the verifier):
 *
 * ```js
 * const observer = createPausableObserver({ pauseOn: (event) => event.attempt === 0 });
 * const first = client.cast(...);      // reaches the pause point and waits
 * const second = client.cast(...);     // reaches the pause point and waits
 * await observer.waitForHold(2);       // both operations are held
 * observer.releaseAll();               // or release(0) / release(1) in a chosen order
 * await Promise.all([first, second]);
 * ```
 *
 * @param {{pauseOn?: (event: object) => boolean}} [options]
 */
export function createPausableObserver({ pauseOn = () => true } = {}) {
  const holds = [];
  const waiters = [];

  function notifyWaiters() {
    for (let index = waiters.length - 1; index >= 0; index -= 1) {
      if (holds.length >= waiters[index].count) {
        waiters[index].resolve(holds.slice());
        waiters.splice(index, 1);
      }
    }
  }

  return {
    kind: 'pausable',
    /** Every hold the observer took, with the release state, so the test can present evidence. */
    holds,
    /** Resolve once at least `count` holds exist (immediately if they already do). */
    waitForHold(count) {
      if (holds.length >= count) return Promise.resolve(holds.slice());
      return new Promise((resolve) => waiters.push({ count, resolve }));
    },
    /** Release the hold at `index` (insertion order). */
    release(index) {
      const hold = holds[index];
      if (hold === undefined || hold.released) return false;
      hold.released = true;
      hold.releasedAt = Date.now();
      hold.resolve();
      notifyWaiters();
      return true;
    },
    /** Release every hold that is currently waiting. */
    releaseAll() {
      let released = 0;
      for (let index = 0; index < holds.length; index += 1) {
        if (this.release(index)) released += 1;
      }
      return released;
    },
    /**
     * Forget the recorded holds so a second race can be arranged in the same composition. A test
     * calls this after it has awaited every operation of the previous race.
     */
    reset() {
      if (holds.some((hold) => !hold.released)) {
        throw new Error('the pausable observer has unreleased holds; release them before resetting');
      }
      holds.length = 0;
    },
    async afterPreChecks(event) {
      if (!pauseOn(event)) return;
      await new Promise((resolve) => {
        holds.push({
          operation: event.operation,
          formRef: event.formRef,
          accountRef: event.accountRef,
          attempt: event.attempt,
          released: false,
          resolve,
        });
        notifyWaiters();
      });
    },
  };
}
