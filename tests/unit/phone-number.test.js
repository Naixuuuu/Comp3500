/**
 * Unit tests for the canonical phone form (`ADR-011` Amendment 2): the input rules, the canonical form,
 * the mask and the legacy-store conversion outcomes.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  canonicalPhoneNumber,
  isValidCallingCode,
  isValidNationalNumber,
  maskCanonicalPhoneNumber,
  normaliseLegacyPhoneNumber,
  stripPhoneSeparators,
} from '../../src/server/src/model/domain/phone-number.js';
import { maskPhoneNumber } from '../../src/server/src/model/domain/masked-phone.js';

test('canonical form: calling code plus national number, separators removed, leading zeros kept', () => {
  assert.equal(canonicalPhoneNumber('852', '91234567'), '+85291234567');
  assert.equal(canonicalPhoneNumber('852', '9123 4567'), '+85291234567');
  assert.equal(canonicalPhoneNumber('852', '9123-4567'), '+85291234567');
  assert.equal(canonicalPhoneNumber('852', '(9123).4567'), '+85291234567');
  assert.equal(canonicalPhoneNumber('44', '020 7946 0958'), '+4402079460958');
  // Leading zeros are significant and are not reinterpreted as a trunk prefix.
  assert.equal(canonicalPhoneNumber('86', '01012345678'), '+8601012345678');
});

test('canonical form: the calling code is 1-3 digits and the national number 2-15 digits', () => {
  assert.equal(isValidCallingCode('1'), true);
  assert.equal(isValidCallingCode('852'), true);
  assert.equal(isValidCallingCode('1234'), false);
  assert.equal(isValidCallingCode('+852'), false);
  assert.equal(isValidNationalNumber('12'), true);
  assert.equal(isValidNationalNumber('123456789012345'), true);
  assert.equal(isValidNationalNumber('1'), false);
  assert.equal(isValidNationalNumber('1234567890123456'), false);
  assert.equal(isValidNationalNumber('abc'), false);
  assert.equal(stripPhoneSeparators(' +852 (9123)-4567. '), '+85291234567');
});

test('canonical form: the total is 4-15 digits and an invalid input throws (a defect past the edge)', () => {
  assert.equal(canonicalPhoneNumber('1', '234'), '+1234');
  assert.throws(() => canonicalPhoneNumber('1', '23'), /4-15 digits/);
  assert.throws(() => canonicalPhoneNumber('1234', '5678'), /invalid calling code/);
  assert.throws(() => canonicalPhoneNumber('852', 'abc'), /invalid national number/);
});

test('the canonical mask: +, twelve asterisks, the last two national digits', () => {
  assert.equal(maskCanonicalPhoneNumber('+85291234567'), '+************67');
  assert.equal(String(maskPhoneNumber('+85291234567')), '+************67');
});

test('legacy migration: an international value keeps its digits and only the total rule applies', () => {
  assert.deepEqual(normaliseLegacyPhoneNumber('+852 9123 4567', undefined), {
    ok: true,
    canonical: '+85291234567',
  });
  assert.deepEqual(normaliseLegacyPhoneNumber('+44 (20) 7946-0958', undefined), {
    ok: true,
    canonical: '+442079460958',
  });
  assert.equal(normaliseLegacyPhoneNumber('+12', '852').ok, false);
  assert.equal(normaliseLegacyPhoneNumber('+852abc', '852').ok, false);
});

test('legacy migration: a national value needs the configured calling code', () => {
  assert.deepEqual(normaliseLegacyPhoneNumber('9123 4567', '852'), {
    ok: true,
    canonical: '+85291234567',
  });
  assert.deepEqual(normaliseLegacyPhoneNumber('020 7946 0958', '44'), {
    ok: true,
    canonical: '+4402079460958',
  });
  const missing = normaliseLegacyPhoneNumber('9123 4567', undefined);
  assert.equal(missing.ok, false);
  assert.match(missing.reason, /ELECTION_LEGACY_CALLING_CODE/);
});

test('legacy migration: no digits or a failing length is a reported outcome, never a stored value', () => {
  assert.equal(normaliseLegacyPhoneNumber('no digits here', '852').ok, false);
  assert.equal(normaliseLegacyPhoneNumber('', '852').ok, false);
  // The migration rule checks only the total digit count for a converted national number; '1' would
  // become +8521 (4 digits) and is therefore accepted as a convertable value, even though a new
  // request would refuse a one-digit national number at the transport boundary.
  assert.deepEqual(normaliseLegacyPhoneNumber('1', '852'), { ok: true, canonical: '+8521' });
  assert.equal(normaliseLegacyPhoneNumber('1234567890123456', '852').ok, false);
});
