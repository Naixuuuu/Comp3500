/**
 * The database adapter: connection handling, the transaction runner and the repository bundle.
 *
 * ADR-9 fixes the required properties and leaves the engine to the implementation. The engine is
 * the built-in `node:sqlite` `DatabaseSync`, which gives durable commits, real transactions,
 * enforced uniqueness and foreign keys, and never has its own clock consulted for a decision.
 *
 * **One connection per operation, opened and closed around it.** This is what makes the pausable
 * transaction arrangement of C-11 possible: a `DatabaseSync` connection can hold one transaction,
 * and the arrangement needs two transactions open at the same time, held after their pre-checks.
 * It also keeps operations independent — no connection state, no leaked transaction, no reader
 * blocking a writer across requests. The store runs in WAL journal mode so a reader never blocks
 * the commit of the first-released writer; that is what makes releasing one operation before the
 * other produce the outcome the test expects (ADR-10's two allowed orderings).
 *
 * **The transaction runner decides nothing.** It begins, calls the callback with the repository
 * bundle bound to the connection, commits, or rolls back on any thrown error or on an explicit
 * rollback request from the callback. Contention and constraint errors are classified in
 * `store-errors.js`; refusals and their mapping live in the application layer.
 *
 * **Stop and start.** Nothing is held in memory: the store is a file on disk, so stopping the
 * process and starting it again against the same path preserves every record (C-12, FR-6). The
 * schema is created only when it is missing, so a restart does not reset the store.
 */

import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { rollbackOutcome } from '../../application/ports.js';
import { SCHEMA_STATEMENTS } from './schema.js';
import { classifyStoreError } from './store-errors.js';
import { createAccountStore } from './account-store.js';
import { createAuditStore } from './audit-store.js';
import { createBallotStore, createBallotRightStore } from './ballot-store.js';
import { createFormStore } from './form-store.js';
import { createSignInStore } from './sign-in-store.js';

/**
 * The pragmas every connection runs. `journal_mode = WAL` is persistent in the file and is set
 * once at creation, but setting it on every connection is harmless and makes a store created by
 * an older process behave consistently. `busy_timeout = 0` is deliberate: the engine must report
 * contention immediately rather than block the single JavaScript thread, so the application's
 * retry rule can restart the transaction.
 */
const CONNECTION_PRAGMAS = Object.freeze([
  'PRAGMA foreign_keys = ON',
  'PRAGMA busy_timeout = 0',
]);

function openConnection(path, { readOnly = false } = {}) {
  const connection = new DatabaseSync(path, { readOnly });
  if (!readOnly) {
    for (const pragma of CONNECTION_PRAGMAS) connection.exec(pragma);
  }
  return connection;
}

function createRepositoryBundle(connection) {
  const signIns = createSignInStore(connection);
  return {
    forms: createFormStore(connection),
    ballots: createBallotStore(connection),
    ballotRights: createBallotRightStore(connection),
    accounts: createAccountStore(connection),
    signIns,
    audit: createAuditStore(connection),
    administratorIdentity: signIns.administratorIdentity,
  };
}

/**
 * Create the store at `path`, creating the schema and the parent directory when missing.
 *
 * @param {{path: string}} options
 * @returns {{path: string, read: Function, write: Function, close: Function}}
 */
export function createStore({ path }) {
  if (typeof path !== 'string' || path.length === 0) {
    throw new Error('the store location is required (a file path)');
  }
  mkdirSync(dirname(path), { recursive: true });

  const setup = openConnection(path);
  setup.exec('PRAGMA journal_mode = WAL');
  setup.exec('PRAGMA synchronous = FULL');
  for (const statement of SCHEMA_STATEMENTS) setup.exec(statement);
  setup.close();

  /**
   * Run `fn` against one connection. The callback receives the repository bundle; whatever it
   * returns is the operation's outcome. A thrown error rolls the transaction back and is
   * classified: contention becomes `StoreContentionError` for the retry rule, everything else is
   * rethrown untouched.
   */
  async function run(fn) {
    const connection = openConnection(path);
    try {
      connection.exec('BEGIN');
      let value;
      try {
        value = await fn(createRepositoryBundle(connection));
      } catch (error) {
        try {
          connection.exec('ROLLBACK');
        } catch {
          // The engine may already have rolled back; the original error is the one that matters.
        }
        throw classifyStoreError(error);
      }
      const rollback = rollbackOutcome(value);
      if (rollback !== undefined) {
        connection.exec('ROLLBACK');
        return rollback;
      }
      connection.exec('COMMIT');
      return value;
    } finally {
      connection.close();
    }
  }

  return {
    path,
    /** Run one write use case as one transaction (ADR-9). */
    write: run,
    /**
     * Run one read use case as one read transaction. It is a transaction so that a multi-row read
     * sees one snapshot; WAL means it never blocks a writer.
     */
    read: run,
    close() {
      // Connections are per operation; there is nothing long-lived to close. The method exists so
      // that the composition root has a documented way to release the store at stop.
    },
  };
}
