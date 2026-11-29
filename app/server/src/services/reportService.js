import { getDb } from '../db.js';
import { decrypt } from '../crypto.js';
import { tally } from '../domain/tally.js';
import * as audit from './audit.js';
import { notFound, forbidden } from '../errors.js';

/**
 * Published results.
 *
 * Only for a **closed** form, for every role. The customer's rule is that live counts are an
 * administrator-only view (`GET /api/admin/forms/:id/live`), so this endpoint never reveals a
 * running count — which is also what makes it safe to show to a voter.
 */
export function results(user, formId) {
  const db = getDb();
  const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(Number(formId));
  if (!form) throw notFound('form_not_found', 'No such form');
  if (form.status !== 'closed') {
    throw forbidden('results_not_published', 'Results are published only after the form closes');
  }

  const options = db.prepare('SELECT id, label FROM options WHERE form_id = ? ORDER BY id').all(form.id);
  const ballots = db.prepare('SELECT payload, iv, tag FROM ballots WHERE form_id = ?').all(form.id);

  const choices = [];
  let undecryptable = 0;
  for (const b of ballots) {
    try { choices.push(decrypt(b)); } catch { undecryptable += 1; }
  }

  const { rows, total, failures } = tally(options, choices);
  const onRoll = db.prepare('SELECT COUNT(*) AS n FROM roll WHERE form_id = ?').get(form.id).n;
  const voted = db.prepare('SELECT COUNT(*) AS n FROM roll WHERE form_id = ? AND voted_at IS NOT NULL')
    .get(form.id).n;

  audit.recordQuietly(user.username, 'results.viewed', `form ${form.id}`);

  return {
    form: { id: form.id, title: form.title, status: form.status,
      opensAt: form.opens_at, closesAt: form.closes_at },
    rows,
    totalCounted: total,
    ballotsRecorded: ballots.length,
    undecryptable,
    decryptFailures: failures,
    votersOnRoll: onRoll,
    votersVoted: voted,
    turnoutPercent: onRoll === 0 ? 0 : Number(((voted / onRoll) * 100).toFixed(1)),
    invariantHolds: total + undecryptable + failures <= voted,
  };
}

/** The audit trail, for administrators. */
export function auditTrail(limit = 200) {
  return audit.list(Math.min(Number(limit) || 200, 500));
}

export { audit };
