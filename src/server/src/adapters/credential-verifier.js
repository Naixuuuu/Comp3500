/**
 * The credential-verifier adapter (ADR-012; FR-8).
 *
 * The administrator's secret is never stored. Provisioning writes a salted, deliberately slow
 * verifier — a scrypt derivation with a random per-provisioning salt — and sign-in recomputes it and
 * compares in constant time. The choice of scrypt is an implementation choice inside this adapter;
 * the design fixes only "salted, deliberately slow verifier" and "the plaintext secret is never
 * stored" (ADR-012), which this satisfies.
 *
 * The reason for a real derivation rather than a hash: an administrator secret is chosen by a person
 * and is the only credential the administrator side has. A fast hash of a weak secret is a store of
 * a guessable value. The cost parameters are fixed here and recorded in the module documentation
 * rather than tuned at run time; no requirement asks for configurable work factors.
 */

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const VERIFIER_SCHEME = 'scrypt';
const SALT_BYTES = 16;
const DERIVED_KEY_BYTES = 64;
const SCRYPT_COST = Object.freeze({ N: 16384, r: 8, p: 1 });

function derive(secret, salt) {
  return scryptSync(secret, salt, DERIVED_KEY_BYTES, SCRYPT_COST);
}

/** Build the stored verifier for a secret. Called only by the out-of-band provisioning step. */
export function createCredentialVerifier(secret) {
  if (typeof secret !== 'string' || secret.length === 0) {
    throw new Error('the administrator secret must be a non-empty string');
  }
  const salt = randomBytes(SALT_BYTES);
  const derived = derive(secret, salt);
  return `${VERIFIER_SCHEME}$${salt.toString('hex')}$${derived.toString('hex')}`;
}

/**
 * Verify a presented secret against a stored verifier. A malformed or absent verifier verifies
 * nothing: the administrator side stays unavailable rather than accepting a partial match, which is
 * the honest consequence of one provisioned identity with no recovery feature (ADR-012).
 */
export function verifyCredential(presentedSecret, storedVerifier) {
  if (typeof presentedSecret !== 'string' || presentedSecret.length === 0) return false;
  if (typeof storedVerifier !== 'string') return false;
  const parts = storedVerifier.split('$');
  if (parts.length !== 3 || parts[0] !== VERIFIER_SCHEME) return false;
  let salt;
  let expected;
  try {
    salt = Buffer.from(parts[1], 'hex');
    expected = Buffer.from(parts[2], 'hex');
  } catch {
    return false;
  }
  if (salt.length !== SALT_BYTES || expected.length !== DERIVED_KEY_BYTES) return false;
  const derived = derive(presentedSecret, salt);
  return timingSafeEqual(derived, expected);
}
