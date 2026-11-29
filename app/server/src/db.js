import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DB_PATH } from './config.js';
import { hashPassword, encrypt, voterHash, newReceipt } from './crypto.js';

/**
 * Schema.
 *
 * Names follow the customer's vocabulary: a ballot form is a `form`, what you vote for is an
 * `option`. `roll` answers "who is entitled in this form", and it is keyed by form — a single
 * flag on the user would be wrong the moment a second form exists.
 */
const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  username        TEXT    NOT NULL UNIQUE,
  name            TEXT    NOT NULL,
  -- One account per phone number. CR-6 is enforced per account per form, so an account that
  -- could share a number with another account would quietly weaken it.
  phone           TEXT    NOT NULL UNIQUE,
  password_hash   TEXT    NOT NULL,
  role            TEXT    NOT NULL CHECK (role IN ('voter','admin')),
  failed_attempts INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS forms (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT    NOT NULL,
  note       TEXT    NOT NULL DEFAULT '',
  status     TEXT    NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','open','closed')),
  opens_at   TEXT    NOT NULL,
  closes_at  TEXT    NOT NULL,
  created_at TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS options (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  form_id INTEGER NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  label   TEXT    NOT NULL,
  detail  TEXT    NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS roll (
  form_id  INTEGER NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  voted_at TEXT,
  PRIMARY KEY (form_id, user_id)
);

-- No user_id column: a ballot is keyed by a per-form hash of the voter id, which is enough to
-- detect a duplicate and not enough to identify the voter.
CREATE TABLE IF NOT EXISTS ballots (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  form_id    INTEGER NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  voter_hash TEXT    NOT NULL,
  payload    TEXT    NOT NULL,
  iv         TEXT    NOT NULL,
  tag        TEXT    NOT NULL,
  receipt    TEXT    NOT NULL UNIQUE,
  created_at TEXT    NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_ballot_once ON ballots (form_id, voter_hash);

CREATE TABLE IF NOT EXISTS audit (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  actor      TEXT NOT NULL,
  action     TEXT NOT NULL,
  detail     TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS otp (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code       TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  consumed   INTEGER NOT NULL DEFAULT 0
);
`;

let db;

export function getDb() {
  if (!db) throw new Error('database not initialised');
  return db;
}

export function openDb(file = DB_PATH) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  db.exec(SCHEMA);
  return db;
}

export function closeDb() {
  if (db) {
    db.close();
    db = undefined;
  }
}

/**
 * Run `work` in one write transaction.
 *
 * BEGIN IMMEDIATE takes the write lock before the first read, so two concurrent requests cannot
 * both see "not yet voted" and both proceed. This is what makes CR-6 hold under load and not
 * just in a single-threaded test.
 */
export function inTransaction(work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const out = work();
    db.exec('COMMIT');
    return out;
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* connection may already be clean */ }
    throw err;
  }
}

/** Demo data, only on an empty database. */
export function seedIfEmpty() {
  if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n > 0) return;

  const now = new Date().toISOString();
  const day = 86400000;

  const insUser = db.prepare(
    'INSERT INTO users (username, name, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
  );
  insUser.run('admin', 'Site Administrator', '+85291230000', hashPassword('admin123'), 'admin');
  insUser.run('alice', 'Alice Chan', '+85291230001', hashPassword('voter123'), 'voter');
  insUser.run('ben', 'Ben Wong', '+85291230002', hashPassword('voter123'), 'voter');
  insUser.run('cathy', 'Cathy Lam', '+85291230003', hashPassword('voter123'), 'voter');

  const insForm = db.prepare(
    'INSERT INTO forms (title, note, status, opens_at, closes_at, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const openForm = Number(insForm.run(
    'Student Union President 2027', 'One option per voter.',
    'open',
    new Date(Date.now() - day).toISOString(),
    new Date(Date.now() + 6 * day).toISOString(),
    now
  ).lastInsertRowid);

  const closedForm = Number(insForm.run(
    'Faculty Representative 2026', 'Closed, kept so the results screen has content.',
    'closed',
    new Date(Date.now() - 14 * day).toISOString(),
    new Date(Date.now() - 7 * day).toISOString(),
    now
  ).lastInsertRowid);

  const insOption = db.prepare('INSERT INTO options (form_id, label, detail) VALUES (?, ?, ?)');
  for (const [l, d] of [['Chan Ka-yan', 'Unity Slate'], ['Leung Wai-ming', 'Reform Slate'],
    ['Ng Sze-chit', 'Independent']]) insOption.run(openForm, l, d);
  for (const [l, d] of [['Tam Ho-yin', 'Staff List'], ['Yip Man-ki', 'Student Voice']]) {
    insOption.run(closedForm, l, d);
  }

  // Everyone is on the roll of both forms.
  const insRoll = db.prepare('INSERT INTO roll (form_id, user_id, voted_at) VALUES (?, ?, NULL)');
  const users = db.prepare('SELECT id FROM users').all();
  for (const f of [openForm, closedForm]) for (const u of users) insRoll.run(f, u.id);

  // Two ballots already cast in the closed form, so the results screen is not empty.
  const insBallot = db.prepare(
    `INSERT INTO ballots (form_id, voter_hash, payload, iv, tag, receipt, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const markVoted = db.prepare('UPDATE roll SET voted_at = ? WHERE form_id = ? AND user_id = ?');
  const closedOptions = db.prepare('SELECT id, label FROM options WHERE form_id = ? ORDER BY id')
    .all(closedForm);
  const seeded = [
    [users[1], closedOptions[0]],
    [users[2], closedOptions[0]],
    [users[3], closedOptions[1]],
  ];
  for (const [u, opt] of seeded) {
    const enc = encrypt({ optionId: opt.id, label: opt.label });
    const uname = db.prepare('SELECT username FROM users WHERE id = ?').get(u.id).username;
    insBallot.run(closedForm, voterHash(uname, closedForm), enc.payload, enc.iv, enc.tag,
      newReceipt(), now);
    markVoted.run(now, closedForm, u.id);
  }

  db.prepare('INSERT INTO audit (actor, action, detail, created_at) VALUES (?, ?, ?, ?)')
    .run('system', 'seed', 'demo data created', now);
}
