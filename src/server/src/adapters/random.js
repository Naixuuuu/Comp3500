/**
 * The random source adapter (ADR-009).
 *
 * Every opaque reference and every ballot nonce is 128 random bits, written as 32 lower-case hex
 * characters, from the platform's cryptographically secure generator. The ballot nonce must not be
 * derived from the account, the sign-in, the form, the option, a time or a counter (ADR-004); a
 * sequence or a derived value on either privacy-critical record would be a pairing or ordering
 * channel. The adapter asserts its own output shape so a broken source fails loudly instead of
 * writing a malformed reference into a record.
 *
 * The sign-in code is a short decimal code generated digit by digit from the same generator. Its
 * length is an implementation choice; the requirements fix none, and the code is stored only as a
 * digest (ADR-010).
 */

import { randomBytes, randomInt } from 'node:crypto';

import { RANDOM_BINDING } from '../ports/ports.js';

const IDENTIFIER_BYTES = 16;
const OPAQUE_IDENTIFIER_PATTERN = /^[0-9a-f]{32}$/;
const SIGN_IN_CODE_DIGITS = 6;

function opaqueIdentifier() {
  const value = randomBytes(IDENTIFIER_BYTES).toString('hex');
  if (!OPAQUE_IDENTIFIER_PATTERN.test(value)) {
    throw new Error('the random source produced a value outside the documented identifier shape');
  }
  return value;
}

export function createRandomSource() {
  return Object.freeze({
    kind: RANDOM_BINDING.SECURE,
    opaqueRef: opaqueIdentifier,
    ballotNonce: opaqueIdentifier,
    signInCode() {
      let code = '';
      for (let digit = 0; digit < SIGN_IN_CODE_DIGITS; digit += 1) {
        code += String(randomInt(0, 10));
      }
      return code;
    },
  });
}
