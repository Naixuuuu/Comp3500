/**
 * The application layer's port definitions.
 *
 * The application layer orchestrates one use case per operation and may depend only on the domain
 * and on the ports it defines (`docs/04-architecture.md` §2.1). The ports are the seams the
 * infrastructure implements and the composition root binds:
 *
 * ```text
 * clock            now() -> instant (epoch milliseconds, UTC)
 * randomSource     opaqueRef() -> identifier; ballotNonce() -> identifier; signInCode() -> text
 * delivery         deliver(request) -> { outcome: 'delivered'|'failed', route, displayCode? }
 *                  a failed outcome carries a `reason` category (a fact, not stored: the data
 *                  model keeps only `delivered`/`failed`, so no failure reason becomes personal
 *                  data — ADR-4, data model §3.7)
 * transactionObserver  afterPreChecks(event) -> Promise<void>
 * unitOfWork       read(fn) -> Promise<value>; write(fn) -> Promise<value>
 * repositories     the stored facts, reached only through unitOfWork
 * ```
 *
 * Two facts about the store port matter enough to be stated here rather than in an adapter:
 *
 * 1. **A constraint rejection is a fact, not a refusal.** A repository reports the store's
 *    rejection (`{ conflict: '...' }`) and the application maps it to the refusal code the
 *    specification names for that operation (`docs/04-architecture.md` §8 note 2). The store never
 *    chooses a refusal code.
 * 2. **Contention is an exception, not a refusal.** When the store reports that a transaction
 *    collided with another transaction, the transaction runner throws `StoreContentionError`; the
 *    retry rule of ADR-2 restarts the whole transaction from the beginning. An application
 *    operation must never turn a contention into a refusal it invented.
 *
 * A transaction callback may also ask for a rollback while producing a normal outcome. That is
 * needed in exactly one place: the cast transaction inserts the who-voted row (the guard) before
 * inserting the recorded ballot, so a failure of the second insert must remove the first.
 * `rolledBack(outcome)` is how the callback says "produce this outcome and commit nothing".
 */

/**
 * The result kinds a repository reports for a write that the store itself refused. They are
 * facts: "a unique key rejected this row", "a foreign key rejected this reference".
 *
 * - `duplicate`     a unique/primary key rejected the row (who-voted row, phone number)
 * - `reference`     a foreign key rejected the row (a form or option no longer exists)
 * - `has_ballots`   a foreign key refused the deletion (a recorded ballot references the form)
 */
export const STORE_CONFLICT = Object.freeze({
  DUPLICATE: 'duplicate',
  REFERENCE: 'reference',
  HAS_BALLOTS: 'has_ballots',
});

/** Thrown by the transaction runner when the store reports a lock/contention outcome. */
export class StoreContentionError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = 'StoreContentionError';
    this.cause = cause;
  }
}

const ROLLBACK = Symbol('application.transaction.rollback');

/** Wrap a transaction callback's outcome so that the transaction rolls back and returns it. */
export function rolledBack(outcome) {
  return { [ROLLBACK]: true, outcome };
}

/** Used by the transaction runner to recognise a rollback request. */
export function rollbackOutcome(value) {
  return value !== null && typeof value === 'object' && value[ROLLBACK] === true
    ? value.outcome
    : undefined;
}
