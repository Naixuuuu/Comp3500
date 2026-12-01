/**
 * The phone-number canonical form and its input rules (`ADR-011` Amendment 2; `docs/05-data-model.md`
 * §2, §5.4).
 *
 * A number is entered as a **calling code** plus a **national number**. The canonical stored form is
 * `+<calling-code><national-number>`, and it is what the `UNIQUE` constraint, every lookup, every
 * refusal and the mask use. The normalisation is textual, not a numbering plan: no trunk prefix is
 * stripped and no country-specific rule is invented. Leading zeros are significant.
 *
 * Two functions exist because the two callers need different contracts:
 *
 * - `canonicalPhoneNumber(callingCode, nationalNumber)` for a request that the HTTP edge has already
 *   shape-validated. It throws on a value that should be impossible at that point (a defect), so a bad
 *   value can never be stored.
 * - `normaliseLegacyPhoneNumber(storedValue, legacyCallingCode)` for the store migration, where a
 *   failure must be a reported, non-throwing outcome so the migration can abort with an
 *   operator-readable reason and roll back.
 */

const SEPARATORS = /[ \t\r\n\-().]/g;
const CALLING_CODE = /^\d{1,3}$/;
const NATIONAL_DIGITS = /^\d{2,15}$/;
const CANONICAL = /^\+\d{4,15}$/;

/** Strip the separators the design says are ignored: ASCII spaces, hyphens, parentheses and dots. */
export function stripPhoneSeparators(value) {
  return String(value).replace(SEPARATORS, '');
}

/** The digits of a national-number input, after separator removal. */
export function nationalNumberDigits(nationalNumber) {
  return stripPhoneSeparators(nationalNumber);
}

export function isValidCallingCode(callingCode) {
  return typeof callingCode === 'string' && CALLING_CODE.test(callingCode);
}

/** 2–15 digits after removing the separators; leading zeros are significant. */
export function isValidNationalNumber(nationalNumber) {
  return typeof nationalNumber === 'string' && NATIONAL_DIGITS.test(nationalNumberDigits(nationalNumber));
}

/** The total digit count of the canonical form is 4–15 (`ADR-011` Amendment 2). */
export function isValidCanonicalPhoneNumber(value) {
  return typeof value === 'string' && CANONICAL.test(value);
}

/**
 * The one canonical form. Throws when the values cannot be the documented input; the HTTP edge has
 * already refused a request that reaches here with a bad shape, so a throw is a defect, not a refusal.
 */
export function canonicalPhoneNumber(callingCode, nationalNumber) {
  if (!isValidCallingCode(callingCode)) {
    throw new Error(`invalid calling code: ${String(callingCode)}`);
  }
  const digits = nationalNumberDigits(nationalNumber);
  if (!NATIONAL_DIGITS.test(digits)) {
    throw new Error('invalid national number: it must be 2-15 digits after removing separators');
  }
  const canonical = `+${callingCode}${digits}`;
  if (!CANONICAL.test(canonical)) {
    throw new Error(
      'the canonical phone number must have 4-15 digits in total (calling code plus national number)',
    );
  }
  return canonical;
}

/** The mask of a canonical phone number: `+`, twelve asterisks, the last two national digits. */
export function maskCanonicalPhoneNumber(canonicalPhone) {
  const text = String(canonicalPhone);
  const lastTwo = text.slice(-2);
  return `+${'*'.repeat(12)}${lastTwo}`;
}

/**
 * Convert one stored value for the legacy-store migration (`docs/05-data-model.md` §5.4):
 *
 * 1. strip the separators;
 * 2. a value that begins with `+` is already an international number: the remaining digits are the
 *    canonical number and only the total 4–15 digit rule is checked (the legacy value is not re-split);
 * 3. otherwise the value is a legacy national number: prefix the operator-configured calling code and
 *    check the total rule;
 * 4. a value with no digits, a failing length, or no configured calling code is an outcome, not a throw.
 *
 * @returns {{ok: true, canonical: string} | {ok: false, reason: string}}
 */
export function normaliseLegacyPhoneNumber(storedValue, legacyCallingCode) {
  const stripped = stripPhoneSeparators(storedValue);
  if (stripped.length === 0) return { ok: false, reason: 'the stored value is empty' };
  if (stripped.startsWith('+')) {
    const digits = stripped.slice(1);
    if (!/^\d+$/.test(digits)) {
      return { ok: false, reason: 'the stored international value contains non-digits' };
    }
    if (!CANONICAL.test(stripped)) {
      return { ok: false, reason: 'the stored international value fails the 4-15 digit rule' };
    }
    return { ok: true, canonical: stripped };
  }
  if (!/^\d+$/.test(stripped)) {
    return { ok: false, reason: 'the stored value contains no usable digits' };
  }
  if (legacyCallingCode === undefined) {
    return {
      ok: false,
      reason:
        'the stored number is a legacy national number and ELECTION_LEGACY_CALLING_CODE is not set',
    };
  }
  if (!isValidCallingCode(legacyCallingCode)) {
    return { ok: false, reason: 'ELECTION_LEGACY_CALLING_CODE must be 1-3 digits' };
  }
  const canonical = `+${legacyCallingCode}${stripped}`;
  if (!CANONICAL.test(canonical)) {
    return { ok: false, reason: 'the converted value fails the 4-15 digit rule' };
  }
  return { ok: true, canonical };
}
