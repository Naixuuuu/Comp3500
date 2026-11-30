/**
 * Turning the store engine's errors into the two facts the application layer is allowed to act on.
 *
 * The engine reports failures as error codes, and the design draws a hard line between three kinds
 * (`docs/04-architecture.md` §8 note 2):
 *
 * - **contention** — another transaction holds the database (or the transaction's snapshot is
 *   stale). This is not a refusal: the transaction runner rolls back and ADR-2's retry rule
 *   restarts the whole operation. It is the outcome a simultaneous attempt produces before the
 *   constraint can decide.
 * - **a constraint rejection** — the store itself refused the row. This is a fact the repository
 *   reports to the application, which maps it to the refusal the operation's register names. The
 *   store never picks a code.
 * - **anything else** — a system fault. It must not be disguised as a refusal, because a refusal
 *   means "nothing changed and this is the specified outcome".
 *
 * SQLite reports extended result codes in `errcode`; the primary code is the low byte.
 */

import { StoreContentionError } from '../../application/ports.js';

const SQLITE_BUSY = 5;
const SQLITE_LOCKED = 6;
const SQLITE_CONSTRAINT = 19;

const SQLITE_CONSTRAINT_PRIMARYKEY = 1555;
const SQLITE_CONSTRAINT_UNIQUE = 2067;
const SQLITE_CONSTRAINT_FOREIGNKEY = 787;

function isSqliteError(error) {
  return error !== null && typeof error === 'object' && error.code === 'ERR_SQLITE_ERROR';
}

function primaryCode(error) {
  return typeof error.errcode === 'number' ? error.errcode & 0xff : undefined;
}

function extendedCode(error) {
  return typeof error.errcode === 'number' ? error.errcode : undefined;
}

/** True when the error is the store's "another transaction holds it" outcome. */
export function isStoreContention(error) {
  if (!isSqliteError(error)) return false;
  const primary = primaryCode(error);
  return primary === SQLITE_BUSY || primary === SQLITE_LOCKED;
}

/** True when a declared uniqueness rule (unique index or primary key) rejected the row. */
export function isUniqueConstraint(error) {
  if (!isSqliteError(error)) return false;
  const extended = extendedCode(error);
  return extended === SQLITE_CONSTRAINT_UNIQUE || extended === SQLITE_CONSTRAINT_PRIMARYKEY;
}

/** True when a declared foreign key rejected the row or refused the delete. */
export function isForeignKeyConstraint(error) {
  if (!isSqliteError(error)) return false;
  return extendedCode(error) === SQLITE_CONSTRAINT_FOREIGNKEY;
}

/**
 * Wrap a store failure for the application layer: contention becomes the typed error the retry
 * rule catches, and every other error is returned unchanged so a system fault stays a system
 * fault. Constraint rejections are normally caught by the repository that performed the write; an
 * uncaught one is a defect and stays a fault.
 */
export function classifyStoreError(error) {
  if (isStoreContention(error)) {
    return new StoreContentionError(
      'the store reported a contention outcome; the transaction must restart',
      error,
    );
  }
  if (isSqliteError(error) && primaryCode(error) === SQLITE_CONSTRAINT) {
    // A constraint the repository did not map means the code has a write path the design did not
    // describe; surfacing it as a refusal would hide the defect.
    return error;
  }
  return error;
}
