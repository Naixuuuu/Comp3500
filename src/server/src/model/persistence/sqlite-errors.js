/**
 * Classification of the SQLite driver's failures into the three facts the rule parts may act on.
 *
 * The store is not allowed to decide what an error means; it reports a fact, and the rule part maps
 * the fact to behaviour. Three facts exist in this design:
 *
 * - **contention** — another writer held the database. No other writer can exist in the delivered
 *   operating model (one process, one synchronous connection), but ADR-008 requires the handling:
 *   the whole operation restarts from its start, never from a stale intermediate read.
 * - **a constraint rejection** — the store itself refused the row. The caller that performed the
 *   write maps it to its fact: "the FR-36 insert was rejected because the pair already existed" is
 *   the `already_voted` step (ADR-003), a unique rejection on the account is `phone_taken`, and the
 *   restrict rules are what refuse a form deletion or a missing reference.
 * - **anything else** — a defect. It is rethrown unchanged; the edge turns it into a fault, never
 *   into a refusal.
 *
 * SQLite reports an extended result code; the primary code is the low byte.
 */

const SQLITE_BUSY = 5;
const SQLITE_LOCKED = 6;
const SQLITE_CONSTRAINT = 19;

const SQLITE_CONSTRAINT_PRIMARYKEY = 1555;
const SQLITE_CONSTRAINT_UNIQUE = 2067;
const SQLITE_CONSTRAINT_FOREIGNKEY = 787;
const SQLITE_CONSTRAINT_TRIGGER = 1811;

/** The typed contention fact. The composition's rule parts retry on it (ADR-008). */
export class StoreContentionError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = 'StoreContentionError';
    this.cause = cause;
  }
}

function isDriverError(error) {
  return error !== null && typeof error === 'object' && error.code === 'ERR_SQLITE_ERROR';
}

function primaryCode(error) {
  return typeof error.errcode === 'number' ? error.errcode & 0xff : undefined;
}

function extendedCode(error) {
  return typeof error.errcode === 'number' ? error.errcode : undefined;
}

export function isContention(error) {
  if (!isDriverError(error)) return false;
  const primary = primaryCode(error);
  return primary === SQLITE_BUSY || primary === SQLITE_LOCKED;
}

/** A uniqueness rule (unique index or primary key) rejected the row. */
export function isUniqueRejection(error) {
  if (!isDriverError(error)) return false;
  const extended = extendedCode(error);
  return extended === SQLITE_CONSTRAINT_UNIQUE || extended === SQLITE_CONSTRAINT_PRIMARYKEY;
}

/**
 * A declared foreign key rejected the row or refused the delete.
 *
 * The driver reports an immediate foreign-key rejection as the SQLite constraint-trigger code and
 * distinguishes it only in the message (`FOREIGN KEY constraint failed`), while a plain foreign-key
 * rejection on an ordinary table arrives as its own code. Both are recognised, and the custom message
 * of an append-only trigger is not mistaken for one.
 */
export function isForeignKeyRejection(error) {
  if (!isDriverError(error)) return false;
  const extended = extendedCode(error);
  if (extended === SQLITE_CONSTRAINT_FOREIGNKEY) return true;
  return (
    extended === SQLITE_CONSTRAINT_TRIGGER &&
    typeof error.message === 'string' &&
    /FOREIGN KEY constraint failed/.test(error.message)
  );
}

/** True for any constraint rejection (used only where a repository maps a single constraint). */
export function isConstraintRejection(error) {
  if (!isDriverError(error)) return false;
  return extendedCode(error) === SQLITE_CONSTRAINT || primaryCode(error) === SQLITE_CONSTRAINT;
}

/** Wrap driver failures for the layer above: contention becomes the typed retry fact. */
export function classifyStoreError(error) {
  if (isContention(error)) {
    return new StoreContentionError('the store reported a contention outcome; restart the operation', error);
  }
  return error;
}
