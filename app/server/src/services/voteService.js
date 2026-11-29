import { getDb, inTransaction } from '../db.js';
import { encrypt, voterHash, newReceipt } from '../crypto.js';
import { canAcceptVotes } from '../domain/window.js';
import { checkEligibility, checkOption } from '../domain/eligibility.js';
import * as audit from './audit.js';
import { badRequest, conflict, forbidden, notFound } from '../errors.js';

/**
 * Cast a ballot — CR-2, CR-3, CR-6, and the "归零时不允许再投票" rule.
 *
 * The whole decision runs inside one IMMEDIATE transaction: the form is open, the clock is
 * inside the window, the voter is on the roll, the right is unused, and the option belongs to
 * this form. Writing the ballot and marking the roll are the same unit of work — there is no
 * observable state in which a ballot exists and the voter is still able to vote again.
 */
export function castBallot(user, formId, optionId, now = Date.now()) {
  const id = Number(formId);
  const oid = Number(optionId);

  try {
    if (!Number.isInteger(id) || !Number.isInteger(oid)) {
      throw badRequest('missing_fields', 'formId and optionId are required');
    }
    return inTransaction(() => cast(user, id, oid, now));
  } catch (err) {
    // NF6: a refused attempt is recorded with a reason code. Written after the rollback, so it
    // survives; wrapped so an audit failure never replaces the refusal the voter actually got.
    audit.recordQuietly(user ? user.username : 'unknown', 'vote.refused',
      `form ${id}, reason ${err.code || 'unknown_error'}`);
    throw err;
  }
}

function cast(user, formId, optionId, now) {
  const db = getDb();

  const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(formId);
  if (!form) throw notFound('form_not_found', 'No such form');

  const window = canAcceptVotes(form, now);
  if (!window.ok) throw conflict(window.code, window.message);

  const voter = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  if (!voter) throw forbidden('not_eligible', 'Unknown voter');

  const roll = db.prepare('SELECT * FROM roll WHERE form_id = ? AND user_id = ?')
    .get(formId, voter.id);
  const eligible = checkEligibility({
    onRoll: Boolean(roll),
    alreadyVoted: Boolean(roll && roll.voted_at),
  });
  if (!eligible.ok) throw conflict(eligible.code, eligible.message);

  const options = db.prepare('SELECT id, label FROM options WHERE form_id = ?').all(formId);
  const pick = checkOption({ options, optionId });
  if (!pick.ok) throw badRequest(pick.code, pick.message);

  const enc = encrypt({ optionId: pick.option.id, label: pick.option.label });
  const receipt = newReceipt();
  const ts = new Date(now).toISOString();

  db.prepare(
    `INSERT INTO ballots (form_id, voter_hash, payload, iv, tag, receipt, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(formId, voterHash(voter.username, formId), enc.payload, enc.iv, enc.tag, receipt, ts);

  db.prepare('UPDATE roll SET voted_at = ? WHERE form_id = ? AND user_id = ?')
    .run(ts, formId, voter.id);

  audit.record(voter.username, 'vote.accepted', `form ${formId}, receipt ${receipt}`);

  return { receipt, castAt: ts, formTitle: form.title };
}

/**
 * Check a receipt — CR-3.
 *
 * Returns only whether the receipt exists. Returning the option would turn the receipt into a
 * way to prove how someone voted.
 */
export function checkReceipt(code) {
  const row = getDb().prepare(
    `SELECT b.receipt, b.created_at, f.title
       FROM ballots b JOIN forms f ON f.id = b.form_id
      WHERE b.receipt = ?`
  ).get(String(code || '').trim().toUpperCase());
  if (!row) return { recorded: false };
  return { recorded: true, formTitle: row.title, castAt: row.created_at };
}
