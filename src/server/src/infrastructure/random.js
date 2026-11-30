/**
 * The random source.
 *
 * ADR-1 makes the ballot nonce a cryptographically secure random value that is not derived from
 * the account, the sign-in, the option, the voting form, a time or a counter; ADR-9 and the data
 * model make every opaque identifier random and unguessable for the same family of reasons (a
 * sequence would be an ordering channel and a guessable reference). The random source is a port so
 * that the domain stays deterministic and the digits never come from anything personal.
 *
 * The identifier shape is the domain's value type (`domain/values.js`); this adapter asserts its
 * own output against it, so a broken adapter fails loudly instead of writing a malformed reference
 * into the store.
 *
 * The sign-in code is a short decimal code — an implementation choice; the requirements fix no
 * length and no alphabet. It is generated with `randomInt` from the cryptographic generator, digit
 * by digit, so every code is equally likely.
 */

import { randomBytes, randomInt } from 'node:crypto';

import { isOpaqueIdentifier } from '../domain/values.js';

const IDENTIFIER_BYTES = 16;
const SIGN_IN_CODE_DIGITS = 6;

function opaqueIdentifier() {
  const value = randomBytes(IDENTIFIER_BYTES).toString('hex');
  if (!isOpaqueIdentifier(value)) {
    throw new Error('the random source produced a value outside the documented identifier shape');
  }
  return value;
}

export function createSecureRandom() {
  return Object.freeze({
    kind: 'secure',
    /** An opaque identifier: 16 random bytes as 32 lower-case hex characters. */
    opaqueRef: opaqueIdentifier,
    /** A ballot nonce: the same shape, unrelated to anything about the voter or the ballot. */
    ballotNonce: opaqueIdentifier,
    /** A sign-in code: six decimal digits from the cryptographic generator. */
    signInCode() {
      let code = '';
      for (let digit = 0; digit < SIGN_IN_CODE_DIGITS; digit += 1) {
        code += String(randomInt(0, 10));
      }
      return code;
    },
  });
}
