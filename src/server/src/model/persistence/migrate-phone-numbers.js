/**
 * The phone canonicalisation migration (`docs/05-data-model.md` §5.4; `ADR-011` Amendment 2).
 *
 * A store written by the pre-selector build holds free-text phone numbers. At open, before the system
 * serves a request, every stored number is converted to the canonical form in **one transaction**:
 *
 * - strip the separators; a value beginning with `+` is already international and keeps its digits
 *   (only the total 4–15 digit rule is checked — the legacy value is not re-split);
 * - a legacy national number is prefixed with the operator's `ELECTION_LEGACY_CALLING_CODE`;
 * - if any value has no digits, fails the rule, or two values collapse to the same canonical value, the
 *   migration **aborts and the server refuses to start**, with an operator-readable message naming the
 *   failing account value, and **no record is changed** (the transaction rolls back);
 * - if every value converts, the canonical values are written in the same transaction; a store with no
 *   legacy values is a no-op.
 *
 * The migration is idempotent: a canonical value beginning with `+` normalises to itself, so running it
 * on an already-canonical store writes nothing and needs no schema-version marker.
 */

import { normaliseLegacyPhoneNumber } from '../domain/phone-number.js';

/** The operator-actionable migration failure; it is not a refusal and not a store-contention outcome. */
export class PhoneMigrationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PhoneMigrationError';
  }
}

/**
 * @param {object} repositories the persistence repository bundle of the open store
 * @param {{legacyCallingCode?: string}} options the operator's configured legacy calling code
 * @returns {{checked: number, migrated: number}}
 */
export function migratePhoneNumbers(repositories, { legacyCallingCode } = {}) {
  const rows = repositories.account.listForPhoneMigration();
  const canonicalByAccount = new Map();
  const accountByCanonical = new Map();

  for (const row of rows) {
    const outcome = normaliseLegacyPhoneNumber(row.phone_number, legacyCallingCode);
    if (outcome.ok !== true) {
      throw new PhoneMigrationError(
        `cannot convert the stored phone number of account ${row.account_ref}: ${outcome.reason}`,
      );
    }
    const existing = accountByCanonical.get(outcome.canonical);
    if (existing !== undefined && existing !== row.account_ref) {
      throw new PhoneMigrationError(
        `accounts ${existing} and ${row.account_ref} both canonicalise to the same phone number ` +
          `(${outcome.canonical}); the store must be corrected before it can start`,
      );
    }
    accountByCanonical.set(outcome.canonical, row.account_ref);
    if (outcome.canonical !== row.phone_number) {
      canonicalByAccount.set(row.account_ref, outcome.canonical);
    }
  }

  for (const [accountRef, canonical] of canonicalByAccount) {
    repositories.account.updatePhoneNumber(accountRef, canonical);
  }
  return { checked: rows.length, migrated: canonicalByAccount.size };
}
