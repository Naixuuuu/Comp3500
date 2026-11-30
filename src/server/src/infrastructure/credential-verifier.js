/**
 * The administrator credential verifier.
 *
 * ADR-8: the one administrator identity is provisioned out of band with a salted, deliberately
 * slow verifier of the chosen secret; the plaintext secret is never stored. The construction is the
 * implementation's choice (data model §3.6). It is scrypt — memory-hard and slow — with a random
 * salt per provisioning, stored as `scrypt$<salt hex>$<hash hex>` in the singleton row.
 *
 * Verification is constant-time in the stored value comparison. That is not a claim of operational
 * hardening (out of scope): it is simply the cheapest way not to make a timing side channel part
 * of the new code.
 */

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const SALT_BYTES = 16;
const KEY_BYTES = 64;
const SCHEME = 'scrypt';
const SEPARATOR = '$';

/** Build the stored verifier string for a secret. */
export function createCredentialVerifier(secret) {
  const salt = randomBytes(SALT_BYTES);
  const hash = scryptSync(secret, salt, KEY_BYTES);
  return [SCHEME, salt.toString('hex'), hash.toString('hex')].join(SEPARATOR);
}

/** Compare a presented secret with a stored verifier string. A malformed verifier matches nothing. */
export function verifyCredential(secret, storedVerifier) {
  if (typeof storedVerifier !== 'string') return false;
  const parts = storedVerifier.split(SEPARATOR);
  if (parts.length !== 3 || parts[0] !== SCHEME) return false;
  let salt;
  let expected;
  try {
    salt = Buffer.from(parts[1], 'hex');
    expected = Buffer.from(parts[2], 'hex');
  } catch {
    return false;
  }
  if (salt.length === 0 || expected.length === 0) return false;
  const actual = scryptSync(secret, salt, expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
