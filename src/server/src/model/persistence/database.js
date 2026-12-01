/**
 * The persistence part's whole surface: connection handling, pragmas, the transaction boundary and
 * the repository bundle.
 *
 * `docs/05-data-model.md` §5.3 and ADR-008 fix the required properties, and this module is where
 * they are true:
 *
 * - **one embedded database file, one synchronous connection** — opened here, reopened on a restart;
 * - **rollback journal (`DELETE`) with `synchronous = FULL`** — a commit returns after the journal and
 *   database changes are synced, which is what makes the stop-and-start durability of FR-6 real. WAL
 *   is deliberately not used: its persistent side files retain a write history this single-process
 *   system does not need, and the record surface must not carry one;
 * - **`BEGIN IMMEDIATE` before the first read of a writing operation** — the transaction callback is
 *   synchronous, and a callback that returns a thenable is rejected, because the single-ballot
 *   decision depends on nothing suspending between the read and the insert (ADR-003/ADR-008);
 * - **no store clock, no store-generated identifier, no default time** — every instant and every
 *   identifier is supplied by a rule part.
 *
 * A store-contention outcome is reported as `StoreContentionError` for the rule part to restart the
 * whole operation; a constraint rejection is reported by the repository that performed the write.
 */

import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { SCHEMA_STATEMENTS } from './schema.js';
import { migratePhoneNumbers, PhoneMigrationError } from './migrate-phone-numbers.js';
import { createRepositories } from './repositories.js';
import { classifyStoreError } from './sqlite-errors.js';

function isThenable(value) {
  return value !== null && typeof value === 'object' && typeof value.then === 'function';
}

/**
 * Open the store, creating the file and the schema when they are absent. Reopening an existing file
 * keeps its records: every statement is `IF NOT EXISTS`.
 *
 * One migration runs at open (`docs/05-data-model.md` §5.4; `ADR-011` Amendment 2): a pre-selector
 * store's free-text phone numbers are converted to the canonical form in the same one transaction that
 * checks them. If any value cannot be converted, or two collapse to the same canonical value, the
 * migration rolls back and this function refuses to return a store, so the server cannot start and no
 * record is partly changed. A canonical store is a no-op and needs no schema-version marker.
 *
 * @param {{path: string, legacyCallingCode?: string}} options
 */
export function createStore({ path, legacyCallingCode }) {
  if (typeof path !== 'string' || path.length === 0) {
    throw new Error('the persistence store needs a database file path');
  }
  const absolutePath = resolve(path);
  mkdirSync(dirname(absolutePath), { recursive: true });

  const connection = new DatabaseSync(absolutePath);
  try {
    // Rollback journal, full sync: the durability the stop-and-start requirement needs. `DELETE` is
    // SQLite's default journal mode; it is set explicitly so a future default cannot change it.
    connection.exec('PRAGMA journal_mode = DELETE');
    connection.exec('PRAGMA synchronous = FULL');
    // Foreign keys are enforced per connection; a disabled constraint is not a constraint.
    connection.exec('PRAGMA foreign_keys = ON');
    // A second writer cannot exist in the delivered operating model; if one ever appears the failure
    // is immediate and is classified as contention instead of blocking the only connection.
    connection.exec('PRAGMA busy_timeout = 0');
    for (const statement of SCHEMA_STATEMENTS) connection.exec(statement);
    // CR-D24 (operation 17): an existing store written before sign-out existed has no ended_at column.
    // SQLite cannot add it in CREATE TABLE IF NOT EXISTS, so add it once, idempotently, before any
    // session row is read. No row changes; the column defaults to NULL (session still live).
    const signInColumns = connection.prepare('PRAGMA table_info(sign_in)').all();
    if (!signInColumns.some((column) => column.name === 'ended_at')) {
      connection.exec('ALTER TABLE sign_in ADD COLUMN ended_at TEXT');
    }
  } catch (error) {
    connection.close();
    throw error;
  }

  const repositories = createRepositories(connection);

  /**
   * Run one writing operation as one transaction. `BEGIN IMMEDIATE` is opened before the callback's
   * first statement, so every read the callback performs is inside the transaction that will commit
   * its writes.
   *
   * The callback must be synchronous: a thenable result is a defect, because an operation that
   * suspends inside its transaction would let another request interleave between the single-ballot
   * decision and its insert.
   */
  function runTransaction(callback) {
    connection.exec('BEGIN IMMEDIATE');
    try {
      const result = callback(repositories);
      if (isThenable(result)) {
        throw new Error(
          'a transaction callback must be synchronous: no operation may suspend inside a transaction (ADR-008)',
        );
      }
      connection.exec('COMMIT');
      return result;
    } catch (error) {
      try {
        connection.exec('ROLLBACK');
      } catch {
        // The engine may already have rolled back; the original error is the one that matters.
      }
      throw classifyStoreError(error);
    }
  }

  // The phone canonicalisation migration, in its own one transaction before the store is handed out.
  // A failure closes the connection and refuses the open; the rollback has already left the records
  // exactly as they were, so the operator can correct the value or the configured code and restart.
  try {
    runTransaction((transactionRepositories) =>
      migratePhoneNumbers(transactionRepositories, { legacyCallingCode }),
    );
  } catch (error) {
    connection.close();
    if (error instanceof PhoneMigrationError) {
      throw new Error(`the store cannot start: ${error.message}`);
    }
    throw error;
  }

  // The first-start demo content (CR-D33). It is decided once: a fresh empty store gets one clearly
  // labelled demo form and three options; a store that already has forms gets only the marker, so an
  // operator's data is never joined by demo content; a deleted demo is never re-created because the
  // marker survives it. The window is computed from the store's wall clock at open only because this
  // is seed content, not a phase decision (the rule parts never read this clock).
  function seedFirstStartData() {
    connection.exec('BEGIN IMMEDIATE');
    try {
      const marker = connection
        .prepare("SELECT seed_key FROM seed_marker WHERE seed_key = 'demo-form-v1'")
        .get();
      if (marker !== undefined) {
        connection.exec('COMMIT');
        return;
      }
      const existing = connection.prepare('SELECT COUNT(*) AS count FROM voting_form').get();
      if (existing.count === 0) {
        // Two demo forms, because a visitor has two questions: what does voting look like, and what
        // does a result look like. The second is CLOSED and carries sample ballots, so the result bars
        // are visible without signing in (CR-D36) and without waiting for a countdown. Both names make
        // it impossible to mistake them for real election data.
        const insertForm = connection.prepare(
          `INSERT INTO voting_form (form_ref, name, opens_at, closes_at) VALUES (?, ?, ?, ?)`,
        );
        insertForm.run(
          'demo-form-v1',
          'Demo: Student Union Election (sample data - open for voting)',
          // The columns are INTEGER epoch milliseconds (schema.js). Writing ISO text here was a real
          // bug: phaseOf compares numbers, a TEXT instant makes every comparison NaN, and the form then
          // reports `open` for ever. Numbers only.
          Date.now() - 3600 * 1000,
          Date.now() + 24 * 3600 * 1000,
        );
        insertForm.run(
          'demo-form-results-v1',
          'Demo: Student Union Election (sample data - closed, sample results)',
          Date.now() - 72 * 3600 * 1000,
          Date.now() - 48 * 3600 * 1000,
        );

        const insertOption = connection.prepare(
          'INSERT INTO option (option_ref, form_ref, label, position) VALUES (?, ?, ?, ?)',
        );
        insertOption.run('demo-option-v1-a', 'demo-form-v1', 'Sample option A', 1);
        insertOption.run('demo-option-v1-b', 'demo-form-v1', 'Sample option B', 2);
        insertOption.run('demo-option-v1-c', 'demo-form-v1', 'Sample option C', 3);
        insertOption.run('demo-option-r-a', 'demo-form-results-v1', 'Sample option A', 1);
        insertOption.run('demo-option-r-b', 'demo-form-results-v1', 'Sample option B', 2);
        insertOption.run('demo-option-r-c', 'demo-form-results-v1', 'Sample option C', 3);

        // Sample ballots for the closed form. recorded_ballot holds no account, no time and no order,
        // so these rows are indistinguishable from real ballots - which is the point of the unlinkable
        // record, and the reason this demo data must never be read as a real result.
        const insertBallot = connection.prepare(
          'INSERT INTO recorded_ballot (form_ref, ballot_nonce, option_ref) VALUES (?, ?, ?)',
        );
        const sample = ['demo-option-r-a', 'demo-option-r-a', 'demo-option-r-a',
                        'demo-option-r-b', 'demo-option-r-b', 'demo-option-r-c'];
        sample.forEach((optionRef, index) => {
          insertBallot.run('demo-form-results-v1', `demo-ballot-v1-${index}`, optionRef);
        });
      }

      connection.prepare("INSERT INTO seed_marker (seed_key) VALUES ('demo-form-v1')")
        .run();
      connection.exec('COMMIT');
    } catch (error) {
      try {
        connection.exec('ROLLBACK');
      } catch {
        // The engine may already have rolled back; the original failure is the one that matters.
      }
      throw error;
    }
  }

  seedFirstStartData();

  return Object.freeze({
    path: absolutePath,
    repositories,
    runTransaction,
    /** Close the one connection. The file and its records stay; a restart reopens them. */
    close() {
      connection.close();
    },
  });
}
