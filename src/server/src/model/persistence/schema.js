/**
 * The database schema, exactly as `docs/05-data-model.md` §3 defines it.
 *
 * Why this file is data rather than logic: the schema is the design's second line of defence. The
 * uniqueness of the FR-36 record's (form, account) key is what decides the single-ballot rule
 * (ADR-003); the composite foreign key on the recorded ballot is what makes a ballot naming another
 * form's option unrepresentable; the restrict rules are what keep a ballot-bearing form immortal; and
 * the append-only triggers are what make three record types permanent. Every one of those is
 * declared here, not enforced by application code that a future query could bypass.
 *
 * The two privacy-critical tables — `recorded_ballot` and `account_right` — are `WITHOUT ROWID`.
 * An ordinary SQLite table carries an implicit, monotonically increasing row identifier; on these
 * two records that value would be the insertion order, and insertion order is exactly the order
 * channel the strict reading of CR-13 forbids (`docs/05-data-model.md` §6.1, §6.3). Keying them by
 * their natural keys removes the implicit ordinal, so the stored order is key order: nonce order
 * for ballots and account order for the FR-36 record, neither of which is cast order. The other six
 * tables do not carry a privacy-critical ordinal (nothing joins them to a ballot), so they are
 * ordinary tables.
 *
 * No table has a time column, a sequence column, a stored count or a stored phase. The absences are
 * requirements (`docs/05-data-model.md` §6.4); a migration that adds one is a decision change, not
 * a routine change (§5.4).
 */

/** One ordered statement list, executed at open. Idempotent: an existing store is reopened, not reset. */
export const SCHEMA_STATEMENTS = Object.freeze([
  // ------------------------------------------------------------------ voting_form
  `CREATE TABLE IF NOT EXISTS voting_form (
     form_ref TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     opens_at INTEGER NOT NULL,
     closes_at INTEGER NOT NULL
   )`,

  // ------------------------------------------------------------------ option
  // The composite unique (form_ref, option_ref) is not decoration: it is the referenced key of the
  // recorded ballot's composite foreign key, which is what makes "the option belongs to the ballot's
  // voting form" a schema rule (S-3).
  `CREATE TABLE IF NOT EXISTS option (
     option_ref TEXT PRIMARY KEY,
     form_ref TEXT NOT NULL REFERENCES voting_form(form_ref) ON DELETE CASCADE,
     label TEXT NOT NULL,
     position INTEGER NOT NULL CHECK (position >= 0),
     UNIQUE (form_ref, position),
     UNIQUE (form_ref, option_ref)
   )`,

  // ------------------------------------------------------------------ account
  // `COLLATE BINARY` makes the unique rule exact text, as ADR-011 requires: no trimming,
  // normalisation or case folding. The sign-in lookup uses the same index.
  `CREATE TABLE IF NOT EXISTS account (
     account_ref TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     phone_number TEXT NOT NULL UNIQUE COLLATE BINARY
   )`,

  // ------------------------------------------------------------------ administrator_identity
  // The CHECK keeps "at most one administrator identity" a schema rule: only one distinct key value
  // can exist (S-6). The row is written only by the out-of-band provisioning step (ADR-012).
  `CREATE TABLE IF NOT EXISTS administrator_identity (
     administrator_key TEXT PRIMARY KEY CHECK (administrator_key = 'administrator'),
     credential_verifier TEXT NOT NULL
   )`,

  // ------------------------------------------------------------------ delivery_settings
  // The single row the administrator edits on S12 (CR-D15; docs/10 §15.3). The auth token is stored,
  // so it is data at rest in this file: the accepted exposure T-19 and ADR-013. The read view masks
  // the account identifier and never returns the token. The mode is `release` only when a complete
  // provider is stored; the CHECK makes an incomplete release row unrepresentable.
  `CREATE TABLE IF NOT EXISTS delivery_settings (
     settings_key TEXT PRIMARY KEY CHECK (settings_key = 'delivery'),
     mode TEXT NOT NULL CHECK (mode IN ('simulated', 'release')),
     provider_account_identifier TEXT,
     provider_auth_token TEXT,
     sender TEXT,
     -- A provider is stored all-or-none, independent of the mode: the read screen must never say
     -- "no provider is set" while showing stored provider values, and a half-stored provider has no
     -- honest active/inactive description.
     CHECK (
       (provider_account_identifier IS NULL AND provider_auth_token IS NULL AND sender IS NULL)
       OR (provider_account_identifier IS NOT NULL AND length(provider_account_identifier) > 0
           AND provider_auth_token IS NOT NULL AND length(provider_auth_token) > 0
           AND sender IS NOT NULL AND length(sender) > 0)
     ),
     CHECK (
       mode = 'simulated'
       OR (provider_account_identifier IS NOT NULL AND length(provider_account_identifier) > 0
           AND provider_auth_token IS NOT NULL AND length(provider_auth_token) > 0
           AND sender IS NOT NULL AND length(sender) > 0)
     )
   )`,
  // The one row is seeded at schema creation. `IF NOT EXISTS` on the table plus `OR IGNORE` on the
  // seed makes the open idempotent: an edited row is never reset.
  `INSERT OR IGNORE INTO delivery_settings
     (settings_key, mode, provider_account_identifier, provider_auth_token, sender)
   VALUES ('delivery', 'simulated', NULL, NULL, NULL)`,

  // ------------------------------------------------------------------ pending_registration
  // A registration that has not yet proved control of its phone number (operation 19, CR-D30). The
  // row holds a code digest, exactly like a started sign-in; completion consumes the row atomically
  // and creates the account. There is no time expiry, the same rule as a started sign-in (ADR-010):
  // a newer registration for the same number supersedes an older one, and a completed row is deleted.
  `CREATE TABLE IF NOT EXISTS pending_registration (
     registration_ref TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     phone_number TEXT NOT NULL,
     code_digest TEXT NOT NULL,
     delivery_state TEXT NOT NULL CHECK (delivery_state IN ('delivered', 'failed'))
   )`,
  `CREATE INDEX IF NOT EXISTS pending_registration_by_phone ON pending_registration (phone_number)`,

  // ------------------------------------------------------------------ seed_marker
  // Records that this store has already been through the first-start seed decision (CR-D33). It
  // survives deletion of the demo form, so a deleted demo is never re-created; a store that already
  // had forms when first opened gets the marker without demo data.
  `CREATE TABLE IF NOT EXISTS seed_marker (
     seed_key TEXT PRIMARY KEY
   )`,

  // ------------------------------------------------------------------ sign_in
  // S-14: the shape must be consistent with the kind and state. A started account sign-in has a code
  // digest and a delivery outcome; an administrator sign-in is created completed and has neither; a
  // completed voter sign-in has consumed its code (ADR-010), so it has neither either. The sign-in
  // holds no time value and no expiry (ADR-010).
  `CREATE TABLE IF NOT EXISTS sign_in (
     sign_in_ref TEXT PRIMARY KEY,
     subject_kind TEXT NOT NULL CHECK (subject_kind IN ('administrator', 'account')),
     subject_ref TEXT NOT NULL,
     state TEXT NOT NULL CHECK (state IN ('started', 'completed')),
     code_digest TEXT,
     delivery_state TEXT CHECK (delivery_state IN ('delivered', 'failed')),
     -- Operation 17 (CR-D24): ending the session sets this value. A row with a non-null ended_at
     -- resolves to no requester at all, so the old cookie is dead even if it is replayed.
     ended_at TEXT,
     CHECK (
       (subject_kind = 'administrator' AND state = 'completed'
          AND code_digest IS NULL AND delivery_state IS NULL)
       OR (subject_kind = 'account' AND state = 'started'
          AND code_digest IS NOT NULL AND delivery_state IS NOT NULL)
       OR (subject_kind = 'account' AND state = 'completed'
          AND code_digest IS NULL AND delivery_state IS NULL)
     )
   )`,

  // The only filtered sign-in query is the recorded-failure lookup (delivery_state = 'failed').
  `CREATE INDEX IF NOT EXISTS sign_in_by_delivery_state ON sign_in (delivery_state)`,

  // ------------------------------------------------------------------ recorded_ballot
  // Three columns and no more: the form, the option, and a random 128-bit nonce that keys the row.
  // The table is WITHOUT ROWID so no implicit insertion-order ordinal exists. The composite foreign
  // key makes a cross-form option reference unrepresentable; the restrict rules keep the form and
  // the option undeletable once a ballot exists (S-3, S-4, S-7).
  `CREATE TABLE IF NOT EXISTS recorded_ballot (
     form_ref TEXT NOT NULL REFERENCES voting_form(form_ref) ON DELETE RESTRICT,
     ballot_nonce TEXT NOT NULL,
     option_ref TEXT NOT NULL,
     PRIMARY KEY (form_ref, ballot_nonce),
     FOREIGN KEY (form_ref, option_ref) REFERENCES option(form_ref, option_ref) ON DELETE RESTRICT
   ) WITHOUT ROWID`,

  // The per-option aggregate (FR-5) and the child side of the composite reference. No index orders
  // ballots by any time or account value, because no such value exists.
  `CREATE INDEX IF NOT EXISTS recorded_ballot_by_option ON recorded_ballot (form_ref, option_ref)`,

  // ------------------------------------------------------------------ account_right (FR-36 record)
  // The key is the single-ballot guard: the store permits at most one row for a pair, and the cast
  // operation makes its insert the deciding step (ADR-003). No ballot, option, time or sequence
  // column exists; the table is WITHOUT ROWID so the row's stored order is account-key order, not
  // cast order (S-2, S-8).
  `CREATE TABLE IF NOT EXISTS account_right (
     form_ref TEXT NOT NULL REFERENCES voting_form(form_ref) ON DELETE RESTRICT,
     account_ref TEXT NOT NULL REFERENCES account(account_ref) ON DELETE RESTRICT,
     PRIMARY KEY (form_ref, account_ref)
   ) WITHOUT ROWID`,

  // ------------------------------------------------------------------ audit_event
  // Only the three events the requirements name; no cast event exists (S-13). The delivery target is
  // the account reference, never a second copy of the phone number. `code_value` is present only for
  // the two simulated code-recording events, which is the database-level expression of FR-26:
  // a release event cannot carry the plaintext code (S-13, ADR-007).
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
     CHECK (
       (delivery_route = 'simulated'
          AND event_kind IN ('sign_in_code_generated', 'sign_in_code_reissued')
          AND code_value IS NOT NULL)
       OR (delivery_route = 'simulated'
          AND event_kind = 'sign_in_code_delivery_failed'
          AND code_value IS NULL)
       OR (delivery_route = 'release' AND code_value IS NULL)
     )
   )`,

  // The FR-34/FR-28 audits enumerate event kinds; an inspection may look at one sign-in's events.
  // No index on account_ref alone: no operation lists events per account.
  `CREATE INDEX IF NOT EXISTS audit_event_by_sign_in_ref ON audit_event (sign_in_ref)`,
  `CREATE INDEX IF NOT EXISTS audit_event_by_event_kind ON audit_event (event_kind)`,

  // ------------------------------------------------------------------ append-only rules
  // S-5: the ballot, the FR-36 record and the audit event may be inserted and read, never changed or
  // removed. A trigger is used rather than an application convention because a rule enforced in one
  // query today is a rule the next query forgets. The application has no path that attempts either.
  `CREATE TRIGGER IF NOT EXISTS recorded_ballot_refuses_update
     BEFORE UPDATE ON recorded_ballot
   BEGIN SELECT RAISE(ABORT, 'recorded_ballot is append-only'); END`,
  `CREATE TRIGGER IF NOT EXISTS recorded_ballot_refuses_delete
     BEFORE DELETE ON recorded_ballot
   BEGIN SELECT RAISE(ABORT, 'recorded_ballot is append-only'); END`,
  `CREATE TRIGGER IF NOT EXISTS account_right_refuses_update
     BEFORE UPDATE ON account_right
   BEGIN SELECT RAISE(ABORT, 'account_right is append-only'); END`,
  `CREATE TRIGGER IF NOT EXISTS account_right_refuses_delete
     BEFORE DELETE ON account_right
   BEGIN SELECT RAISE(ABORT, 'account_right is append-only'); END`,
  `CREATE TRIGGER IF NOT EXISTS audit_event_refuses_update
     BEFORE UPDATE ON audit_event
   BEGIN SELECT RAISE(ABORT, 'audit_event is append-only'); END`,
  `CREATE TRIGGER IF NOT EXISTS audit_event_refuses_delete
     BEFORE DELETE ON audit_event
   BEGIN SELECT RAISE(ABORT, 'audit_event is append-only'); END`,
]);
