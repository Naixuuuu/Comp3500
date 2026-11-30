/**
 * Direct read-only inspection of the stored records (C-8, `docs/09b-test-constraints.md`).
 *
 * The inspection opens the same SQLite file the delivered system uses, with the same engine and the
 * read-only flag the README documents. It never calls an application operation to learn a stored
 * fact: a count asserted from the store is computed here from the ballot rows, so the assertion
 * cannot be circular.
 *
 * The schema statements are read from `sqlite_master`, so an absent column is assertable and the
 * `WITHOUT ROWID` declaration on the two privacy-sensitive records can be read at the physical
 * schema rather than trusted from the data-model document.
 */

import { DatabaseSync } from 'node:sqlite';

/** Open the store read-only, as `src/server/README.md` documents for the inspection. */
export function openStore(storePath) {
  return new DatabaseSync(storePath, { readOnly: true });
}

export function withStore(storePath, fn) {
  const database = openStore(storePath);
  try {
    return fn(database);
  } finally {
    database.close();
  }
}

/** Every user-created table or index or trigger, with its `sqlite_master` SQL. */
export function schemaObjects(database, type) {
  return database
    .prepare('SELECT name, type, sql FROM sqlite_master WHERE name NOT LIKE ? ORDER BY type, name')
    .all('sqlite_%')
    .filter((object) => type === undefined || object.type === type);
}

export function tableNames(database) {
  return schemaObjects(database, 'table').map((object) => object.name);
}

export function tableSql(database, table) {
  const object = schemaObjects(database, 'table').find((candidate) => candidate.name === table);
  return object?.sql;
}

/** The declared columns of a table, as `{ name, type, notnull, pk }`. */
export function columnsOf(database, table) {
  return database.prepare(`PRAGMA table_info("${table}")`).all();
}

/** Every row of a table. The order is the store's; assertions that care about order sort first. */
export function rowsOf(database, table) {
  return database.prepare(`SELECT * FROM "${table}"`).all();
}

export function rowCount(database, table) {
  return database.prepare(`SELECT COUNT(*) AS count FROM "${table}"`).get().count;
}

/** True when the engine exposes an implicit row identifier on the table. */
export function hasImplicitRowid(database, table) {
  try {
    database.prepare(`SELECT rowid FROM "${table}" LIMIT 1`).all();
    return true;
  } catch {
    return false;
  }
}

/**
 * The per-option aggregate, computed by the test from the recorded ballots — never from the
 * application's count operation (C-8, `docs/09-verification.md` §2.2 rule 2).
 *
 * @returns {Map<string, number>} option_ref -> number of recorded ballots naming it
 */
export function ballotAggregateFromStore(database, formRef) {
  const rows = database
    .prepare('SELECT option_ref, COUNT(*) AS count FROM recorded_ballot WHERE form_ref = ? GROUP BY option_ref')
    .all(formRef);
  return new Map(rows.map((row) => [row.option_ref, row.count]));
}

/** The number of recorded ballots on a form, computed from the store. */
export function ballotCountFromStore(database, formRef) {
  return database
    .prepare('SELECT COUNT(*) AS count FROM recorded_ballot WHERE form_ref = ?')
    .get(formRef).count;
}

/**
 * A deep, order-insensitive snapshot of every record type. Used by AC-1.2, AC-9.1, AC-13.1 and the
 * refusal criteria that assert "nothing else changed".
 */
export function snapshotStore(storePath) {
  return withStore(storePath, (database) => {
    const snapshot = {};
    for (const table of tableNames(database)) {
      snapshot[table] = rowsOf(database, table)
        .map((row) => JSON.stringify(row))
        .sort();
    }
    return snapshot;
  });
}

/** Assert two store snapshots are equal. Exported so the assertion message names the table. */
export function compareSnapshots(before, after, ignoredTables = [], label = 'store') {
  const differences = [];
  const tables = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const table of tables) {
    if (ignoredTables.includes(table)) continue;
    const left = JSON.stringify(before[table] ?? []);
    const right = JSON.stringify(after[table] ?? []);
    if (left !== right) differences.push(`${table}: ${left} -> ${right}`);
  }
  return differences.length === 0 ? null : `${label} differs: ${differences.join('; ')}`;
}
