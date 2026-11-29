import { getDb } from '../db.js';

/**
 * Append-only audit trail.
 *
 * There is deliberately no update and no delete here: the only way to guarantee an append-only
 * record is to never write the other statements.
 */
export function record(actor, action, detail = '') {
  getDb()
    .prepare('INSERT INTO audit (actor, action, detail, created_at) VALUES (?, ?, ?, ?)')
    .run(actor, action, detail, new Date().toISOString());
}

export function list(limit = 200) {
  return getDb()
    .prepare('SELECT id, actor, action, detail, created_at FROM audit ORDER BY id DESC LIMIT ?')
    .all(limit)
    .map((r) => ({ id: r.id, actor: r.actor, action: r.action, detail: r.detail, at: r.created_at }));
}

/** A refusal must never replace the error that caused it. */
export function recordQuietly(actor, action, detail = '') {
  try { record(actor, action, detail); } catch { /* ignore */ }
}
