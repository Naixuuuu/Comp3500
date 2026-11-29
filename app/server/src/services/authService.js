import { getDb, inTransaction } from '../db.js';
import { SESSION_TTL_MS, OTP_TTL_MS, OTP_MAX_ATTEMPTS, SMS_MODE } from '../config.js';
import {
  verifyPassword, newToken, newOtp, hashOtp, safeEqual, maskPhone,
} from '../crypto.js';
import { sendOtp } from '../sms/index.js';
import * as audit from './audit.js';
import { badRequest, unauthorized, forbidden, notFound, AppError } from '../errors.js';

/**
 * Sign-in, two steps (CR-4 and CR-6).
 *
 *   step 1  username + password  → an OTP is sent to the phone number on the account
 *   step 2  the OTP            → a session token is issued
 *
 * The phone number is the second factor, as the customer asked ("可以验证手机号等"). The number
 * is never returned in full — only masked — so the response cannot be used to harvest numbers.
 */
export async function requestOtp(username, password) {
  if (!username || !password) throw badRequest('missing_fields', 'username and password are required');
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username));

  // Same error for an unknown user and a wrong password: an enumeration oracle on a voter list
  // is itself a privacy leak.
  if (!user) {
    audit.recordQuietly(String(username), 'auth.unknown_user', '');
    throw unauthorized('invalid_credentials', 'Username or password is incorrect');
  }
  if (user.failed_attempts >= OTP_MAX_ATTEMPTS) {
    audit.recordQuietly(user.username, 'auth.locked', '');
    throw forbidden('account_locked', 'This account is locked after repeated failures');
  }
  if (!verifyPassword(password, user.password_hash)) {
    db.prepare('UPDATE users SET failed_attempts = failed_attempts + 1 WHERE id = ?').run(user.id);
    audit.recordQuietly(user.username, 'auth.bad_password', `attempt ${user.failed_attempts + 1}`);
    throw unauthorized('invalid_credentials', 'Username or password is incorrect');
  }

  db.prepare('UPDATE users SET failed_attempts = 0 WHERE id = ?').run(user.id);

  const challengeId = newToken();
  const code = newOtp();
  const minutes = Math.round(OTP_TTL_MS / 60000);
  db.prepare('INSERT INTO otp (id, user_id, code, expires_at, consumed) VALUES (?, ?, ?, ?, 0)')
    .run(challengeId, user.id, hashOtp(code), new Date(Date.now() + OTP_TTL_MS).toISOString());

  const sms = await sendOtp(user.phone, code, minutes);
  audit.record(user.username, 'auth.otp_sent',
    `to ${maskPhone(user.phone)} via ${sms.mode}${sms.ok ? '' : ` failed:${sms.error}`}`);

  if (!sms.ok) {
    // The challenge exists but never reached the phone. Do not pretend it did.
    throw new AppError(502, 'sms_failed',
      'The verification code could not be sent. Try again later');
  }

  return {
    challengeId,
    sentTo: maskPhone(user.phone),
    expiresAt: new Date(Date.now() + OTP_TTL_MS).toISOString(),
    // Only the mock transport has the code in-process; a real transport must never leak it.
    ...(SMS_MODE === 'mock' ? { devCode: code } : {}),
  };
}

export function verifyOtp(challengeId, code) {
  if (!challengeId || !code) throw badRequest('missing_fields', 'challengeId and code are required');
  const db = getDb();
  const ch = db.prepare('SELECT * FROM otp WHERE id = ?').get(String(challengeId));
  if (!ch) throw unauthorized('unknown_challenge', 'Challenge not found');
  if (ch.consumed) throw unauthorized('challenge_used', 'This code has already been used');
  if (Date.parse(ch.expires_at) < Date.now()) {
    throw unauthorized('challenge_expired', 'This code has expired');
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(ch.user_id);

  // The stored value is a keyed digest; compare digests, never the clear code.
  if (!safeEqual(hashOtp(code), ch.code)) {
    db.prepare('UPDATE users SET failed_attempts = failed_attempts + 1 WHERE id = ?').run(user.id);
    db.prepare('UPDATE otp SET consumed = 1 WHERE id = ?').run(ch.id);
    audit.recordQuietly(user.username, 'auth.bad_otp', '');
    throw unauthorized('invalid_otp', 'The verification code is incorrect');
  }

  const token = inTransaction(() => {
    db.prepare('UPDATE otp SET consumed = 1 WHERE id = ?').run(ch.id);
    const t = newToken();
    db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)')
      .run(t, user.id, new Date(Date.now() + SESSION_TTL_MS).toISOString());
    return t;
  });

  audit.record(user.username, 'auth.signed_in', '');
  return { token, user: { username: user.username, name: user.name, role: user.role } };
}

export function userForToken(token) {
  if (!token) return null;
  const db = getDb();
  const row = db.prepare(
    `SELECT s.expires_at, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`
  ).get(String(token));
  if (!row) return null;
  if (Date.parse(row.expires_at) < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(String(token));
    return null;
  }
  return row;
}

export function logout(token) {
  const db = getDb();
  const row = db.prepare('SELECT user_id FROM sessions WHERE token = ?').get(String(token));
  db.prepare('DELETE FROM sessions WHERE token = ?').run(String(token));
  if (row) {
    const u = db.prepare('SELECT username FROM users WHERE id = ?').get(row.user_id);
    audit.recordQuietly(u ? u.username : 'unknown', 'auth.signed_out', '');
  }
  return { ok: true };
}

export function me(username) {
  const user = getDb().prepare('SELECT * FROM users WHERE username = ?').get(String(username));
  if (!user) throw notFound('user_not_found', 'No such user');
  return { username: user.username, name: user.name, role: user.role, phone: maskPhone(user.phone) };
}
