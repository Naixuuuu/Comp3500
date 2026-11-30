import crypto from 'node:crypto';
import { APP_KEY } from './config.js';

const KEYLEN = 64;

/** scrypt password hash, format: scrypt$salt$hash */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `scrypt$${salt}$${crypto.scryptSync(password, salt, KEYLEN).toString('hex')}`;
}

export function verifyPassword(password, stored) {
  const [scheme, salt, hash] = String(stored).split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(password, salt, expected.length);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export const newToken = () => crypto.randomBytes(32).toString('hex');

/** A temporary password that is actually unpredictable (16 chars, mixed alphabet). */
export function randomPassword() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const b = crypto.randomBytes(16);
  let out = '';
  for (const x of b) out += alphabet[x % alphabet.length];
  return out;
}

export const newOtp = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');

/**
 * One-time codes are stored as a keyed digest, never in clear.
 *
 * A six-digit code has only a million possibilities, so a plain SHA-256 would be reversible by
 * enumeration in milliseconds; keying it with the application key is what makes a stolen
 * database useless for finishing someone else's live challenge.
 */
export function hashOtp(code) {
  return crypto.createHmac('sha256', APP_KEY).update(`otp:${String(code)}`).digest('hex');
}

/** Human-transcribable receipt: no I, O, 0 or 1. */
export function newReceipt() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const b = crypto.randomBytes(10);
  let out = '';
  for (const x of b) out += alphabet[x % alphabet.length];
  return `${out.slice(0, 5)}-${out.slice(5)}`;
}

/**
 * Per-form voter hash.
 *
 * The ballots table stores this instead of a user id, so a ballot cannot be tied back to a
 * voter even with full database access. It is still a function of (form, user), which is what
 * lets the same voter be detected twice.
 */
export function voterHash(voterId, formId) {
  return crypto.createHmac('sha256', APP_KEY).update(`${formId}:${voterId}`).digest('hex');
}

export function encrypt(plainObject) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', APP_KEY, iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(plainObject), 'utf8'), cipher.final()]);
  return {
    payload: body.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
  };
}

export function decrypt({ payload, iv, tag }) {
  const d = crypto.createDecipheriv('aes-256-gcm', APP_KEY, Buffer.from(iv, 'base64'));
  d.setAuthTag(Buffer.from(tag, 'base64'));
  const out = Buffer.concat([d.update(Buffer.from(payload, 'base64')), d.final()]);
  return JSON.parse(out.toString('utf8'));
}

export function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/** Mask a phone number for display: keep the country code and the last two digits. */
export function maskPhone(phone) {
  const s = String(phone || '');
  if (s.length < 5) return '****';
  return `${s.slice(0, Math.max(3, s.length - 6))}****${s.slice(-2)}`;
}
