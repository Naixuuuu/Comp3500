/**
 * The repository layer: every SQL statement the delivered system executes, one place.
 *
 * It reports facts, never meanings. Three kinds of fact appear below and nothing else:
 *
 * - **rows** (a stored record, or `undefined` when absent);
 * - **a change count / an insert outcome** (`inserted`, `deleted`, `form_not_found`);
 * - **a store rejection, translated to the fact it represents** (`duplicate` for the FR-36 insert's
 *   unique rejection, `phone_taken` for the account's unique phone number, `form_has_ballots` for the
 *   restrict rule on deletion, `reference_missing` for a foreign-key rejection).
 *
 * The mapping from a fact to a refusal code belongs to the rule part that asked for the write; the
 * single-ballot rule in particular depends on this split (ADR-003): the FR-36 insert's `duplicate`
 * outcome *is* the deciding step, and there is deliberately no read that could replace it.
 */

import { isForeignKeyRejection, isUniqueRejection } from './sqlite-errors.js';

const FR36_RECORD = 'account_right';

export function createRepositories(connection) {
  // ------------------------------------------------------------------------- voting_form
  const form = {
    insert({ formRef, name, opensAt, closesAt }) {
      connection
        .prepare('INSERT INTO voting_form (form_ref, name, opens_at, closes_at) VALUES (?, ?, ?, ?)')
        .run(formRef, name, opensAt, closesAt);
    },
    get(formRef) {
      return connection
        .prepare('SELECT form_ref, name, opens_at, closes_at FROM voting_form WHERE form_ref = ?')
        .get(formRef);
    },
    list() {
      // Deterministic presentation order without inventing a semantic ordering: form-key order.
      return connection
        .prepare('SELECT form_ref, name, opens_at, closes_at FROM voting_form ORDER BY form_ref')
        .all();
    },
    updateClosingTime(formRef, closesAt) {
      connection.prepare('UPDATE voting_form SET closes_at = ? WHERE form_ref = ?').run(closesAt, formRef);
    },
    /**
     * Replace the option set as one operation (FR-10): the old rows are removed and the new ones
     * inserted in the caller's transaction, positions reassigned from the supplied order. Because no
     * ballot can exist before opening (FR-11), no recorded ballot's composite reference can be broken
     * by the replacement.
     */
    replaceOptions(formRef, options) {
      connection.prepare('DELETE FROM option WHERE form_ref = ?').run(formRef);
      const insert = connection.prepare(
        'INSERT INTO option (option_ref, form_ref, label, position) VALUES (?, ?, ?, ?)',
      );
      for (const option of options) {
        insert.run(option.optionRef, formRef, option.label, option.position);
      }
    },
    listOptions(formRef) {
      return connection
        .prepare(
          'SELECT option_ref, form_ref, label, position FROM option WHERE form_ref = ? ORDER BY position',
        )
        .all(formRef);
    },
    countBallots(formRef) {
      return connection
        .prepare('SELECT COUNT(*) AS count FROM recorded_ballot WHERE form_ref = ?')
        .get(formRef).count;
    },
    /**
     * Delete a form. The restrict foreign keys refuse this when a ballot or an FR-36 record references
     * the form; the fact is reported so the caller maps it to `form_has_ballots`. The option rows go
     * with the form through the declared cascade.
     */
    delete(formRef) {
      try {
        const result = connection.prepare('DELETE FROM voting_form WHERE form_ref = ?').run(formRef);
        return result.changes === 0 ? { outcome: 'form_not_found' } : { outcome: 'deleted' };
      } catch (error) {
        if (isForeignKeyRejection(error)) return { outcome: 'form_has_ballots' };
        throw error;
      }
    },
  };

  // ------------------------------------------------------------------------- option reads for counts
  const option = {
    /**
     * The per-option aggregate the counts are made from (FR-5): one row per option of the form,
     * including options with no ballots. No stored count exists anywhere (S-12).
     */
    countByOption(formRef) {
      return connection
        .prepare(
          `SELECT o.option_ref AS option_ref,
                  o.label AS label,
                  o.position AS position,
                  COUNT(b.ballot_nonce) AS count
             FROM option o
             LEFT JOIN recorded_ballot b
               ON b.form_ref = o.form_ref AND b.option_ref = o.option_ref
            WHERE o.form_ref = ?
            GROUP BY o.option_ref
            ORDER BY o.position`,
        )
        .all(formRef);
    },
  };

  // ------------------------------------------------------------------------- account
  const account = {
    /** Exact-text lookup on the canonical value, the sign-in identification step (ADR-011 Amendment 2). */
    findByPhone(phoneNumber) {
      return connection
        .prepare('SELECT account_ref, name, phone_number FROM account WHERE phone_number = ? COLLATE BINARY')
        .get(phoneNumber);
    },
    /** The rows the phone canonicalisation migration converts at open (one transaction). */
    listForPhoneMigration() {
      return connection
        .prepare('SELECT account_ref, phone_number FROM account ORDER BY account_ref')
        .all();
    },
    /** Write a migrated canonical value. Only the migration calls this. */
    updatePhoneNumber(accountRef, phoneNumber) {
      connection
        .prepare('UPDATE account SET phone_number = ? WHERE account_ref = ?')
        .run(phoneNumber, accountRef);
    },
    findByRef(accountRef) {
      return connection
        .prepare('SELECT account_ref, name, phone_number FROM account WHERE account_ref = ?')
        .get(accountRef);
    },
    insert({ accountRef, name, phoneNumber }) {
      try {
        connection
          .prepare('INSERT INTO account (account_ref, name, phone_number) VALUES (?, ?, ?)')
          .run(accountRef, name, phoneNumber);
        return { outcome: 'inserted' };
      } catch (error) {
        if (isUniqueRejection(error)) return { outcome: 'phone_taken' };
        throw error;
      }
    },
  };

  // ------------------------------------------------------------------------- delivery_settings
  const deliverySettings = {
    /** The one row (S12). The token is read only by the delivery adapter and the settings service. */
    get() {
      return connection
        .prepare(
          `SELECT mode, provider_account_identifier, provider_auth_token, sender
             FROM delivery_settings WHERE settings_key = 'delivery'`,
        )
        .get();
    },
    /** Replace the one row. The caller has already validated the merged values. */
    update({ mode, providerAccountIdentifier, providerAuthToken, sender }) {
      connection
        .prepare(
          `UPDATE delivery_settings
              SET mode = ?, provider_account_identifier = ?, provider_auth_token = ?, sender = ?
            WHERE settings_key = 'delivery'`,
        )
        .run(mode, providerAccountIdentifier, providerAuthToken, sender);
    },
  };

  // ------------------------------------------------------------------------- recorded_ballot
  const ballot = {
    /**
     * Insert one recorded ballot: the form, the option and a random nonce, and nothing else. A foreign
     * key rejection can only mean the form or the option disappeared under the transaction; the caller
     * maps it to `form_not_found` (the FR-7 allowed outcome of a cast losing to a deletion).
     */
    insert({ formRef, ballotNonce, optionRef }) {
      try {
        connection
          .prepare('INSERT INTO recorded_ballot (form_ref, ballot_nonce, option_ref) VALUES (?, ?, ?)')
          .run(formRef, ballotNonce, optionRef);
        return { outcome: 'inserted' };
      } catch (error) {
        if (isForeignKeyRejection(error)) return { outcome: 'reference_missing' };
        throw error;
      }
    },
  };

  // ------------------------------------------------------------------------- account_right (FR-36 record)
  const accountRight = {
    /**
     * The single-ballot guard (ADR-003). Its only argument is the pair; there is no read on the cast
     * path. A unique rejection means the pair already existed — that rejection is the deciding step
     * and becomes the `already_voted` refusal in the rule part.
     *
     * @returns {{outcome: 'inserted'}|{outcome: 'duplicate'}|{outcome: 'reference_missing'}}
     */
    insert({ formRef, accountRef }) {
      try {
        connection
          .prepare(`INSERT INTO ${FR36_RECORD} (form_ref, account_ref) VALUES (?, ?)`)
          .run(formRef, accountRef);
        return { outcome: 'inserted' };
      } catch (error) {
        // Both keys are part of the primary key, so a uniqueness rejection means the pair exists.
        if (isUniqueRejection(error)) return { outcome: 'duplicate' };
        if (isForeignKeyRejection(error)) return { outcome: 'reference_missing' };
        throw error;
      }
    },
  };

  // ------------------------------------------------------------------------- sign_in
  const signIn = {
    insert({ signInRef, subjectKind, subjectRef, state, codeDigest, deliveryState }) {
      connection
        .prepare(
          `INSERT INTO sign_in (sign_in_ref, subject_kind, subject_ref, state, code_digest, delivery_state)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(signInRef, subjectKind, subjectRef, state, codeDigest, deliveryState);
    },
    get(signInRef) {
      return connection
        .prepare(
          `SELECT sign_in_ref, subject_kind, subject_ref, state, code_digest, delivery_state, ended_at
             FROM sign_in WHERE sign_in_ref = ?`,
        )
        .get(signInRef);
    },
    /** Replace the current code digest and delivery outcome (the re-issue, FR-27). */
    updateCode({ signInRef, codeDigest, deliveryState }) {
      connection
        .prepare('UPDATE sign_in SET code_digest = ?, delivery_state = ? WHERE sign_in_ref = ?')
        .run(codeDigest, deliveryState, signInRef);
    },
    /** Complete a started voter sign-in: the code is consumed (ADR-010; data model §3.7). */
    complete(signInRef) {
      connection
        .prepare(
          `UPDATE sign_in
              SET state = 'completed', code_digest = NULL, delivery_state = NULL
            WHERE sign_in_ref = ? AND state = 'started'`,
        )
        .run(signInRef);
    },
    /**
     * End one session on the server (operation 17, CR-D24). The row stays for its audit reference;
     * the ended_at value makes it resolve to no requester. Idempotent: a second call changes nothing.
     */
    endSession(signInRef) {
      const result = connection
        .prepare(
          `UPDATE sign_in SET ended_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
            WHERE sign_in_ref = ? AND ended_at IS NULL`,
        )
        .run(signInRef);
      return { outcome: result.changes === 0 ? 'not_live' : 'ended' };
    },
    /**
     * The started voter sign-ins of one account. Used only to resolve the target of a re-issue: there
     * is no per-account sign-in listing and no time or sequence to order them by (the design stores
     * neither, ADR-010 and data model §3.7).
     */
    listStartedForAccount(accountRef) {
      return connection
        .prepare(
          `SELECT sign_in_ref, subject_ref, state, delivery_state
             FROM sign_in
            WHERE subject_kind = 'account' AND subject_ref = ? AND state = 'started'
              AND ended_at IS NULL
            ORDER BY sign_in_ref`,
        )
        .all(accountRef);
    },
    readAdministratorVerifier() {
      const row = connection
        .prepare("SELECT credential_verifier FROM administrator_identity WHERE administrator_key = 'administrator'")
        .get();
      return row === undefined ? undefined : row.credential_verifier;
    },
    /**
     * Provision or re-provision the one administrator identity. This is the only write to
     * `administrator_identity`; it is called only by the out-of-band provisioning step, never by an
     * interface operation (ADR-012).
     */
    provisionAdministrator(credentialVerifier) {
      connection
        .prepare(
          `INSERT INTO administrator_identity (administrator_key, credential_verifier)
           VALUES ('administrator', ?)
           ON CONFLICT (administrator_key) DO UPDATE SET credential_verifier = excluded.credential_verifier`,
        )
        .run(credentialVerifier);
    },
  };

  // ------------------------------------------------------------------------- audit_event
  const auditEvent = {
    insert({ eventRef, eventKind, signInRef, accountRef, deliveryRoute, codeValue }) {
      connection
        .prepare(
          `INSERT INTO audit_event
             (event_ref, event_kind, sign_in_ref, account_ref, delivery_route, code_value)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(eventRef, eventKind, signInRef, accountRef, deliveryRoute, codeValue);
    },
  };

  // ------------------------------------------------------------------------- pending_registration
  const pendingRegistration = {
    get(registrationRef) {
      return connection
        .prepare(
          `SELECT registration_ref, name, phone_number, code_digest, delivery_state
             FROM pending_registration WHERE registration_ref = ?`,
        )
        .get(registrationRef);
    },
    findByPhone(phoneNumber) {
      return connection
        .prepare(
          `SELECT registration_ref, name, phone_number, code_digest, delivery_state
             FROM pending_registration WHERE phone_number = ?`,
        )
        .get(phoneNumber);
    },
    insert({ registrationRef, name, phoneNumber, codeDigest, deliveryState }) {
      connection
        .prepare(
          `INSERT INTO pending_registration
             (registration_ref, name, phone_number, code_digest, delivery_state)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .run(registrationRef, name, phoneNumber, codeDigest, deliveryState);
    },
    delete(registrationRef) {
      return connection
        .prepare('DELETE FROM pending_registration WHERE registration_ref = ?')
        .run(registrationRef).changes;
    },
    deleteByPhone(phoneNumber) {
      return connection
        .prepare('DELETE FROM pending_registration WHERE phone_number = ?')
        .run(phoneNumber).changes;
    },
  };

  return Object.freeze({ form, option, account, ballot, accountRight, signIn, auditEvent, deliverySettings, pendingRegistration });
}

/** Exposed for the tests' inspection, not for any delivered path. */
export const APPEND_ONLY_TABLES = Object.freeze(['recorded_ballot', FR36_RECORD, 'audit_event']);
