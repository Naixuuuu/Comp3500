import { getDb, inTransaction } from '../db.js';
import { decrypt, hashPassword, randomPassword, maskPhone } from '../crypto.js';
import { phaseOf, canAcceptVotes, timeRemaining, validateWindow } from '../domain/window.js';
import * as audit from './audit.js';
import { badRequest, conflict, notFound, forbidden } from '../errors.js';

/** Shape returned to the client for a form. `remainingMs` drives the countdown (CR-5). */
function shape(form, now) {
  // The countdown the client renders and the decision the server makes must come from the same
  // rule, or the two disagree at the instant the timer shows zero. `timeRemaining` is that rule.
  const { phase, ms } = timeRemaining(form, now);
  return {
    id: form.id,
    title: form.title,
    note: form.note,
    status: form.status,
    opensAt: form.opens_at,
    closesAt: form.closes_at,
    phase,
    remainingMs: Math.max(0, ms),
  };
}

export function listForms(now = Date.now()) {
  return getDb().prepare('SELECT * FROM forms ORDER BY id').all().map((f) => shape(f, now));
}

/** One form plus its options, and whether this user may vote right now. */
export function getForm(username, formId, now = Date.now()) {
  const db = getDb();
  const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(Number(formId));
  if (!form) throw notFound('form_not_found', 'No such form');

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username));
  if (!user) throw forbidden('not_eligible', 'Unknown user');

  const options = db.prepare('SELECT id, label, detail FROM options WHERE form_id = ? ORDER BY id')
    .all(form.id);
  const roll = db.prepare('SELECT * FROM roll WHERE form_id = ? AND user_id = ?')
    .get(form.id, user.id);

  const window = canAcceptVotes(form, now);
  const alreadyVoted = Boolean(roll && roll.voted_at);
  const eligible = Boolean(roll);

  let blockedBy = null;
  if (!eligible) blockedBy = 'not_eligible';
  else if (!window.ok) blockedBy = window.code;
  else if (alreadyVoted) blockedBy = 'already_voted';

  return {
    ...shape(form, now),
    options,
    hasVoted: alreadyVoted,
    canVote: blockedBy === null,
    blockedBy,
  };
}

/* ------------------------------------------------------------------ admin */

function cleanTitle(title) {
  const t = String(title || '').trim();
  if (t.length < 3) throw badRequest('invalid_title', 'The title needs at least 3 characters');
  if (t.length > 120) throw badRequest('invalid_title', 'The title is too long');
  return t;
}

/**
 * Create a form (CR-1 / CR-4).
 *
 * Every registered voter is enrolled on the new form's roll at creation, so the roll can be
 * inspected before the session opens.
 */
export function createForm(admin, { title, note, opensAt, closesAt }, now = Date.now()) {
  const clean = cleanTitle(title);
  const w = validateWindow(opensAt, closesAt);
  if (!w.ok) throw badRequest(w.code, w.message);
  const db = getDb();

  return inTransaction(() => {
    const ts = new Date(now).toISOString();
    const id = Number(db.prepare(
      'INSERT INTO forms (title, note, status, opens_at, closes_at, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(clean, String(note || '').trim(), 'draft', w.opensAt, w.closesAt, ts).lastInsertRowid);

    const voters = db.prepare('SELECT id FROM users').all();
    const ins = db.prepare('INSERT INTO roll (form_id, user_id, voted_at) VALUES (?, ?, NULL)');
    for (const v of voters) ins.run(id, v.id);

    audit.record(admin.username, 'form.created', `${id}: ${clean} (${voters.length} on roll)`);
    return adminDetail(id, now);
  });
}

/**
 * Edit a form, including its window — CR-5 says the administrator can change the countdown on
 * the form. Allowed while draft or open; refused once closed, because the count has become the
 * record of the question that was actually asked.
 */
export function updateForm(admin, formId, changes, now = Date.now()) {
  const id = Number(formId);
  const db = getDb();

  return inTransaction(() => {
    const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(id);
    if (!form) throw notFound('form_not_found', 'No such form');
    if (form.status === 'closed') {
      throw conflict('form_closed', 'A closed form can no longer be edited');
    }

    const title = changes.title === undefined ? form.title : cleanTitle(changes.title);
    const w = validateWindow(
      changes.opensAt === undefined ? form.opens_at : changes.opensAt,
      changes.closesAt === undefined ? form.closes_at : changes.closesAt,
    );
    if (!w.ok) throw badRequest(w.code, w.message);
    const note = changes.note === undefined ? form.note : String(changes.note).trim();

    // A live form must stay live. Without this, an administrator could move the end of the
    // window into the past and retroactively stop voting — or move the start into the future
    // and do the same — which would silently strand ballots the voters believed they had cast.
    // Ending a session is a status transition, not a window edit.
    if (form.status === 'open') {
      const nowMs = now;
      if (Date.parse(w.opensAt) > nowMs || Date.parse(w.closesAt) <= nowMs) {
        throw conflict('window_would_stop_voting',
          'This change would stop voting on a live form. Use "close the session" instead');
      }
    }

    db.prepare('UPDATE forms SET title = ?, note = ?, opens_at = ?, closes_at = ? WHERE id = ?')
      .run(title, note, w.opensAt, w.closesAt, id);

    const changed = [];
    if (title !== form.title) changed.push('title');
    if (note !== form.note) changed.push('note');
    if (w.opensAt !== form.opens_at || w.closesAt !== form.closes_at) changed.push('window');
    audit.record(admin.username, 'form.updated', `${id}: ${changed.join('+') || 'no change'}`);
    return adminDetail(id, now);
  });
}

/** Delete a form, unless it already holds ballots: those are evidence. */
export function deleteForm(admin, formId) {
  const id = Number(formId);
  const db = getDb();

  return inTransaction(() => {
    const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(id);
    if (!form) throw notFound('form_not_found', 'No such form');
    const ballots = db.prepare('SELECT COUNT(*) AS n FROM ballots WHERE form_id = ?').get(id).n;
    if (ballots > 0) {
      throw conflict('form_has_ballots',
        `This form has ${ballots} recorded ballot(s) and cannot be deleted`);
    }
    db.prepare('DELETE FROM options WHERE form_id = ?').run(id);
    db.prepare('DELETE FROM roll WHERE form_id = ?').run(id);
    db.prepare('DELETE FROM forms WHERE id = ?').run(id);
    audit.record(admin.username, 'form.deleted', `${id}: ${form.title}`);
    return { ok: true, deletedId: id };
  });
}

/**
 * Provision an account — CR-6, and the reason "the administrator provisions accounts" is a
 * capability rather than an assumption.
 *
 * There is deliberately no self-registration: entitlement is an administrative act, and a person
 * cannot enrol themselves onto a roll. The phone number is required because it is the second
 * factor at sign-in, and it is unique because one number must not hold two accounts.
 */
export function createUser(admin, { username, name, phone, role = 'voter' }) {
  const cleanUsername = String(username || '').trim().toLowerCase();
  const cleanName = String(name || '').trim();
  const cleanPhone = String(phone || '').trim();

  if (!/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
    throw badRequest('invalid_username', 'Username must be 3-32 characters: letters, digits, . _ -');
  }
  if (cleanName.length < 2) throw badRequest('invalid_name', 'A real name is required');
  if (!/^\+[1-9]\d{6,14}$/.test(cleanPhone)) {
    throw badRequest('invalid_phone', 'Phone must be in international form, e.g. +85291230001');
  }
  if (!['voter', 'admin'].includes(role)) throw badRequest('invalid_role', 'Unknown role');

  const db = getDb();
  return inTransaction(() => {
    if (db.prepare('SELECT id FROM users WHERE username = ?').get(cleanUsername)) {
      throw conflict('username_taken', 'That username already exists');
    }
    if (db.prepare('SELECT id FROM users WHERE phone = ?').get(cleanPhone)) {
      throw conflict('phone_taken', 'That phone number already belongs to an account');
    }

    // Math.random is not a credential source; this is from the same CSPRNG as the session tokens.
    const temp = randomPassword();
    const id = Number(db.prepare(
      'INSERT INTO users (username, name, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    ).run(cleanUsername, cleanName, cleanPhone, hashPassword(temp), role).lastInsertRowid);

    // A new voter is entitled on every form that has not closed yet, so they can vote in what is
    // running without a second administrative step.
    const openForms = db.prepare("SELECT id FROM forms WHERE status != 'closed'").all();
    const ins = db.prepare('INSERT INTO roll (form_id, user_id, voted_at) VALUES (?, ?, NULL)');
    for (const f of openForms) ins.run(f.id, id);

    audit.record(admin.username, 'user.created', `${cleanUsername} (${role}), ${openForms.length} roll(s)`);
    return {
      id,
      username: cleanUsername,
      name: cleanName,
      role,
      tempPassword: temp,
      enrolledOn: openForms.length,
    };
  });
}

export function listUsers() {
  return getDb()
    .prepare('SELECT id, username, name, phone, role FROM users ORDER BY id')
    .all()
    // Masked, consistently with every other response: the list exists to show who holds an
    // account, not to export the numbers out of the database.
    .map((u) => ({ id: u.id, username: u.username, name: u.name, role: u.role,
      phone: maskPhone(u.phone) }));
}

export function addOption(admin, formId, { label, detail }, now = Date.now()) {
  const id = Number(formId);
  const text = String(label || '').trim();
  if (text.length < 2) throw badRequest('invalid_label', 'The option label is too short');
  const db = getDb();

  return inTransaction(() => {
    const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(id);
    if (!form) throw notFound('form_not_found', 'No such form');
    if (form.status !== 'draft') {
      throw conflict('options_locked', `Options cannot change while the form is ${form.status}`);
    }
    const dup = db.prepare('SELECT id FROM options WHERE form_id = ? AND label = ?').get(id, text);
    if (dup) throw conflict('duplicate_option', 'That option already exists');
    db.prepare('INSERT INTO options (form_id, label, detail) VALUES (?, ?, ?)')
      .run(id, text, String(detail || '').trim());
    audit.record(admin.username, 'option.added', `${id}: ${text}`);
    return adminDetail(id, now);
  });
}

export function updateOption(admin, optionId, { label, detail }, now = Date.now()) {
  const oid = Number(optionId);
  const db = getDb();
  return inTransaction(() => {
    const opt = db.prepare('SELECT * FROM options WHERE id = ?').get(oid);
    if (!opt) throw notFound('option_not_found', 'No such option');
    const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(opt.form_id);
    if (form.status !== 'draft') {
      throw conflict('options_locked', `Options cannot change while the form is ${form.status}`);
    }
    const text = label === undefined ? opt.label : String(label).trim();
    if (text.length < 2) throw badRequest('invalid_label', 'The option label is too short');
    const d = detail === undefined ? opt.detail : String(detail).trim();
    db.prepare('UPDATE options SET label = ?, detail = ? WHERE id = ?').run(text, d, oid);
    audit.record(admin.username, 'option.updated', `${opt.form_id}: ${text}`);
    return adminDetail(opt.form_id, now);
  });
}

export function deleteOption(admin, optionId, now = Date.now()) {
  const oid = Number(optionId);
  const db = getDb();
  return inTransaction(() => {
    const opt = db.prepare('SELECT * FROM options WHERE id = ?').get(oid);
    if (!opt) throw notFound('option_not_found', 'No such option');
    const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(opt.form_id);
    if (form.status !== 'draft') {
      throw conflict('options_locked', `Options cannot change while the form is ${form.status}`);
    }
    db.prepare('DELETE FROM options WHERE id = ?').run(oid);
    audit.record(admin.username, 'option.deleted', `${opt.form_id}: ${opt.label}`);
    return adminDetail(opt.form_id, now);
  });
}

const TRANSITIONS = { draft: ['open'], open: ['closed'], closed: [] };

export function setStatus(admin, formId, target, now = Date.now()) {
  const id = Number(formId);
  const db = getDb();
  return inTransaction(() => {
    const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(id);
    if (!form) throw notFound('form_not_found', 'No such form');
    if (!(TRANSITIONS[form.status] || []).includes(target)) {
      throw conflict('invalid_transition', `Cannot go from ${form.status} to ${target}`);
    }
    if (target === 'open') {
      const n = db.prepare('SELECT COUNT(*) AS n FROM options WHERE form_id = ?').get(id).n;
      if (n < 2) throw conflict('not_enough_options', 'A form needs at least two options to open');
    }
    db.prepare('UPDATE forms SET status = ? WHERE id = ?').run(target, id);
    audit.record(admin.username, `form.${target}`, `${id}: ${form.title}`);
    return adminDetail(id, now);
  });
}

/** Everything the administrator's screen needs for one form, including live counts. */
export function adminDetail(formId, now = Date.now()) {
  const db = getDb();
  const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(Number(formId));
  if (!form) throw notFound('form_not_found', 'No such form');
  const options = db.prepare('SELECT id, label, detail FROM options WHERE form_id = ? ORDER BY id')
    .all(form.id);
  const onRoll = db.prepare('SELECT COUNT(*) AS n FROM roll WHERE form_id = ?').get(form.id).n;
  const voted = db.prepare('SELECT COUNT(*) AS n FROM roll WHERE form_id = ? AND voted_at IS NOT NULL')
    .get(form.id).n;
  const ballots = db.prepare('SELECT COUNT(*) AS n FROM ballots WHERE form_id = ?').get(form.id).n;
  return {
    ...shape(form, now),
    options,
    votersOnRoll: onRoll,
    votersVoted: voted,
    ballots,
    // D2 invariant, computed rather than trusted.
    invariantHolds: ballots <= voted,
  };
}

/**
 * Live counts — administrators only (the customer's rule: 实时计票只允许管理员查看).
 *
 * This is the only place a per-option count is available before the form closes. It lives in
 * the admin path deliberately, so the ordinary results endpoint can stay closed-only.
 */
export function liveCounts(formId, now = Date.now()) {
  const db = getDb();
  const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(Number(formId));
  if (!form) throw notFound('form_not_found', 'No such form');
  const options = db.prepare('SELECT id, label FROM options WHERE form_id = ? ORDER BY id').all(form.id);
  const ballots = db.prepare('SELECT payload, iv, tag FROM ballots WHERE form_id = ?').all(form.id);
  const counts = new Map(options.map((o) => [o.id, 0]));
  let failures = 0;
  for (const b of ballots) {
    try {
      const c = decrypt(b);
      if (counts.has(Number(c.optionId))) counts.set(Number(c.optionId), counts.get(Number(c.optionId)) + 1);
      else failures += 1;
    } catch { failures += 1; }
  }
  return {
    formId: form.id,
    status: form.status,
    phase: phaseOf(form, now),
    live: true,
    counts: options.map((o) => ({ optionId: o.id, label: o.label, votes: counts.get(o.id) })),
    totalBallots: ballots.length,
    decryptFailures: failures,
  };
}
