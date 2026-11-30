/**
 * The account repository.
 *
 * The account holds exactly a name and one phone number (FR-31, FR-32). The phone-number lookup is
 * the voter sign-in identification route (ADR-6): exact text, `COLLATE BINARY`, no trimming, no
 * normalisation, no case folding — the specification invents no phone-number format and this module
 * adds none (gap G-11). The unique index on the same column is the store's second line for the
 * one-account-per-number rule; its rejection is reported as `duplicate` and mapped to `phone_taken`.
 *
 * Two statements only: the exact-text lookup and the insert. There is no update, no delete and no
 * listing statement — the requirements define no account lifecycle and no account view.
 */

import { isUniqueConstraint } from './store-errors.js';

export function createAccountStore(connection) {
  const findByPhone = connection.prepare(
    'SELECT account_ref, name, phone_number FROM account WHERE phone_number = ? COLLATE BINARY',
  );
  const findById = connection.prepare(
    'SELECT account_ref, name, phone_number FROM account WHERE account_ref = ?',
  );
  const insertAccount = connection.prepare(
    'INSERT INTO account (account_ref, name, phone_number) VALUES (?, ?, ?)',
  );

  return {
    /** Exact-text lookup by the stored number — the sign-in identification step (ADR-6). */
    findByPhone(phoneNumber) {
      return findByPhone.get(phoneNumber);
    },
    /** Resolve the account behind a sign-in (the delivery target of a sign-in code). */
    findById(accountRef) {
      return findById.get(accountRef);
    },
    /**
     * @returns {{inserted: true}|{conflict: 'duplicate'}}
     */
    insert({ accountRef, name, phoneNumber }) {
      try {
        insertAccount.run(accountRef, name, phoneNumber);
        return { inserted: true };
      } catch (error) {
        if (isUniqueConstraint(error)) return { conflict: 'duplicate' };
        throw error;
      }
    },
  };
}
