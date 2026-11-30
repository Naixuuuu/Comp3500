/**
 * TST-33 — the unit layer of the masked-phone value type (AC-33.1).
 *
 * The mask shape is fixed by `docs/06-ux-design.md` §4.6 and the data model: keep the last two
 * characters visible and replace every other character with `*` when the stored text is at least six
 * characters; a shorter stored text is masked entirely. There is no phone-number format rule (gap
 * G-11), so the mask must work on arbitrary text.
 *
 * The falsifier: a mask that equals the stored text, or that reveals more than the last two
 * characters of a value long enough to have two hidden, fails. The client-rendering half of AC-33.1
 * is deferred because the client does not exist in this round.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { maskPhoneNumber } from '../../src/server/src/domain/masked-phone.js';

test('TST-33/AC-33.1 (unit): a stored number of six or more characters keeps only the last two', () => {
  assert.equal(maskPhoneNumber('+852 1234 5678'), '************78');
  assert.equal(maskPhoneNumber('123456'), '****56');
  assert.equal(maskPhoneNumber('abcdef'), '****ef');
});

test('TST-33/AC-33.1 (unit): a stored value shorter than six characters is masked entirely', () => {
  assert.equal(maskPhoneNumber('12345'), '*****');
  assert.equal(maskPhoneNumber('1'), '*');
  assert.equal(maskPhoneNumber(''), '');
});

test('TST-33/AC-33.1 (unit): the mask never equals the stored text and never reveals the hidden part', () => {
  const values = ['+852 1234 5678', '1234567890', '123456', 'abcdefghij', 'phone-number-text'];
  for (const value of values) {
    const masked = maskPhoneNumber(value);
    assert.notEqual(masked, value, `the mask of ${value} must not be the full value`);
    assert.equal(masked.length, value.length, 'the mask preserves length');
    if (value.length >= 6) {
      assert.equal(masked.slice(-2), value.slice(-2), 'the last two characters stay visible');
      assert.ok(
        masked.slice(0, -2).split('').every((character) => character === '*'),
        'every hidden character is replaced',
      );
      assert.ok(!masked.startsWith(value.slice(0, 2)), 'the first characters must not be visible');
    } else {
      assert.equal(masked, '*'.repeat(value.length), 'a short value is fully masked');
    }
  }
});

test('TST-33/AC-33.1 (unit): the mask works on arbitrary text, not on a digit pattern (gap G-11)', () => {
  // There is no phone-number format rule; a mask that assumed one would fail on a non-digit value.
  assert.equal(maskPhoneNumber('no-format-rule'), '************le');
});
