/**
 * The stored schema.
 *
 * This is the relational form of `docs/05-data-model.md` §3, and the parts that are not obvious
 * are all there because a requirement says they must be:
 *
 * 1. **`WITHOUT ROWID` on every record type.** An ordinary SQLite table carries an implicit
 *    monotonically increasing row identifier. On `recorded_ballot` or `ballot_right` that value
 *    would be exactly the cast-order sequence that AC-36.2 forbids, and `docs/09b-test-constraints.md`
 *    C-8 requires the inspection to be able to prove its absence. Keying each table by the natural
 *    key and declaring it `WITHOUT ROWID` removes the implicit ordinal; storage order follows the
 *    declared key, which on the two privacy-sensitive records is unrelated to cast order.
 * 2. **Declarative constraints are the second line of defence** (ADR-9, ADR-10): uniqueness on the
 *    account phone number, the who-voted pair, the option set's positions and the composite
 *    (form, option) reference; foreign keys with `RESTRICT` where a recorded ballot or who-voted
 *    record must be permanent and `CASCADE` only for the options of a deleted form.
 * 3. **Insert-only records are enforced, not documented.** `BEFORE UPDATE` and `BEFORE DELETE`
 *    triggers abort on `recorded_ballot`, `ballot_right` and `audit_event` (data model §4, S-5).
 * 4. **No time, sequence, phase, count or personal-data column exists where the data model says it
 *    must not.** The absences are the requirement (ADR-1, ADR-11), so a future migration adds one
 *    only as a design change.
 * 5. **Enumerated columns are closed sets with CHECK constraints**, and the `audit_event` CHECK
 *    additionally refuses to store a code value on the release route (FR-26).
 */

export const SCHEMA_STATEMENTS = Object.freeze([
  `CREATE TABLE IF NOT EXISTS voting_form (
     form_ref TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     opens_at INTEGER NOT NULL,
     closes_at INTEGER NOT NULL
   ) WITHOUT ROWID`,

  `CREATE TABLE IF NOT EXISTS option (
     option_ref TEXT PRIMARY KEY,
     form_ref TEXT NOT NULL REFERENCES voting_form(form_ref) ON DELETE CASCADE,
     label TEXT NOT NULL,
     position INTEGER NOT NULL CHECK (position >= 0),
     UNIQUE (form_ref, position),
     UNIQUE (form_ref, option_ref)
   ) WITHOUT ROWID`,

  `CREATE TABLE IF NOT EXISTS account (
     account_ref TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     phone_number TEXT NOT NULL UNIQUE COLLATE BINARY
   ) WITHOUT ROWID`,

  // The recorded ballot: voting form, option, random nonce, and nothing else (ADR-1). The option
  // reference is a composite foreign key, so the store cannot hold a ballot whose option belongs
  // to another voting form even if the domain validation were bypassed (data model S-3).
  `CREATE TABLE IF NOT EXISTS recorded_ballot (
     form_ref TEXT NOT NULL,
     ballot_nonce TEXT NOT NULL,
     option_ref TEXT NOT NULL,
     PRIMARY KEY (form_ref, ballot_nonce),
     FOREIGN KEY (form_ref) REFERENCES voting_form(form_ref) ON DELETE RESTRICT,
     FOREIGN KEY (form_ref, option_ref)
       REFERENCES option(form_ref, option_ref) ON DELETE RESTRICT
   ) WITHOUT ROWID`,

  // The only secondary index on recorded ballots: the per-option aggregate (ADR-11) and the child
  // side of the composite reference. No index orders ballots by anything else, because nothing
  // else is stored.
  `CREATE INDEX IF NOT EXISTS recorded_ballot_by_option
     ON recorded_ballot (form_ref, option_ref)`,

  // The who-voted record: one row means this account has cast a ballot on this voting form. Its
  // primary key is the single-ballot guard (ADR-2); the record holds no ballot, option, nonce,
  // time or sequence (FR-36).
  `CREATE TABLE IF NOT EXISTS ballot_right (
     form_ref TEXT NOT NULL REFERENCES voting_form(form_ref) ON DELETE RESTRICT,
     account_ref TEXT NOT NULL REFERENCES account(account_ref) ON DELETE RESTRICT,
     PRIMARY KEY (form_ref, account_ref)
   ) WITHOUT ROWID`,

  // One administrator, provisioned out of band. The CHECK keeps a second row impossible even if a
  // future code path tried: only one distinct key value can exist (ADR-8, data model S-6).
  `CREATE TABLE IF NOT EXISTS administrator_identity (
     administrator_key TEXT PRIMARY KEY CHECK (administrator_key = 'administrator'),
     credential_verifier TEXT NOT NULL
   ) WITHOUT ROWID`,

  // The sign-in state the session-scoped cookie refers to (ADR-7). The CHECK keeps the states the
  // design allows and keeps the code digest and the delivery outcome on started voter sign-ins
  // only: a completed sign-in has no current code (the submitted one is consumed), and an
  // administrator sign-in has neither.
  `CREATE TABLE IF NOT EXISTS sign_in (
     sign_in_ref TEXT PRIMARY KEY,
     subject_kind TEXT NOT NULL CHECK (subject_kind IN ('administrator', 'account')),
     subject_ref TEXT NOT NULL,
     state TEXT NOT NULL CHECK (state IN ('started', 'completed')),
     code_digest TEXT,
     delivery_state TEXT CHECK (delivery_state IN ('delivered', 'failed')),
     CHECK (
       (subject_kind = 'administrator' AND state = 'completed'
          AND code_digest IS NULL AND delivery_state IS NULL)
       OR (subject_kind = 'account' AND state = 'started'
          AND code_digest IS NOT NULL AND delivery_state IS NOT NULL)
       OR (subject_kind = 'account' AND state = 'completed'
          AND code_digest IS NULL AND delivery_state IS NULL)
     )
   ) WITHOUT ROWID`,

  `CREATE INDEX IF NOT EXISTS sign_in_by_delivery_state ON sign_in (delivery_state)`,

  // The audit events the requirements name. The delivery target is the account reference, not a
  // second copy of the phone number (data model §5.3), and no event carries a time or a sequence
  // beyond its opaque identifier (ADR-1). A simulated route may record the code value; the
  // release route may not (FR-26, FR-28).
  `CREATE TABLE IF NOT EXISTS audit_event (
     event_ref TEXT PRIMARY KEY,
     event_kind TEXT NOT NULL CHECK (event_kind IN (
       'sign_in_code_generated',
       'sign_in_code_delivery_failed',
       'sign_in_code_reissued'
     )),
     sign_in_ref TEXT NOT NULL REFERENCES sign_in(sign_in_ref) ON DELETE RESTRICT,
     account_ref TEXT NOT NULL REFERENCES account(account_ref) ON DELETE RESTRICT,
     delivery_route TEXT NOT NULL CHECK (delivery_route IN ('simulated', 'release')),
     code_value TEXT,
     CHECK (code_value IS NULL OR delivery_route = 'simulated')
   ) WITHOUT ROWID`,

  `CREATE INDEX IF NOT EXISTS audit_event_by_sign_in ON audit_event (sign_in_ref)`,
  `CREATE INDEX IF NOT EXISTS audit_event_by_kind ON audit_event (event_kind)`,

  // Permanence (data model S-5). The triggers are the delivered schema's rejection of update and
  // delete; the application has no operation that would attempt one.
  `CREATE TRIGGER IF NOT EXISTS recorded_ballot_is_insert_only_update
     BEFORE UPDATE ON recorded_ballot
   BEGIN SELECT RAISE(ABORT, 'recorded_ballot is insert-only'); END`,
  `CREATE TRIGGER IF NOT EXISTS recorded_ballot_is_insert_only_delete
     BEFORE DELETE ON recorded_ballot
   BEGIN SELECT RAISE(ABORT, 'recorded_ballot is insert-only'); END`,
  `CREATE TRIGGER IF NOT EXISTS ballot_right_is_insert_only_update
     BEFORE UPDATE ON ballot_right
   BEGIN SELECT RAISE(ABORT, 'ballot_right is insert-only'); END`,
  `CREATE TRIGGER IF NOT EXISTS ballot_right_is_insert_only_delete
     BEFORE DELETE ON ballot_right
   BEGIN SELECT RAISE(ABORT, 'ballot_right is insert-only'); END`,
  `CREATE TRIGGER IF NOT EXISTS audit_event_is_insert_only_update
     BEFORE UPDATE ON audit_event
   BEGIN SELECT RAISE(ABORT, 'audit_event is insert-only'); END`,
  `CREATE TRIGGER IF NOT EXISTS audit_event_is_insert_only_delete
     BEFORE DELETE ON audit_event
   BEGIN SELECT RAISE(ABORT, 'audit_event is insert-only'); END`,
]);
