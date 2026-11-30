# 05 — Data model

| | |
|---|---|
| Document | A3 — the data model: the entities, their columns, the constraints and indexes, the invariants the schema itself enforces, and what the schema deliberately does not store |
| Version | 1.0 |
| Status | **For implementation and verification.** The data model of the single design (`docs/04-architecture.md`); the decisions that shape it are `decisions/ADR-1.md`, `ADR-2.md`, `ADR-6.md`, `ADR-8.md`, `ADR-9.md`, `ADR-10.md` and `ADR-11.md`. |
| Prepared by | `dg-design`, architect, design group |
| Prepared for | `dv-impl` (schema and repositories), `dv-verify` (the inspection tests), `ca` (the inspection criterion FR-34, and the personal-data criterion FR-32) |
| Input | `docs/02-specification.md` v1.0; `docs/01-requirements.md` v3 (FROZEN); `docs/00-glossary.md` v4; `process/01-journal.md` entries 005–009; `docs/04-architecture.md` |
| Vocabulary | `docs/00-glossary.md`. This document shortens "the record of which accounts have cast a ballot", the separate record FR-36 permits, to **the who-voted record**; it is the same object the specification describes and it carries no ballot pairing (ADR-1). |
| Date | 30 November 2026 |

---

## 1. Purpose, and the principles the model is built on

This document defines the stored records: what each one is, what it may contain, what the store itself enforces, and — this is the part an ordinary data model leaves out — what it deliberately does not store and why. The absences are design decisions, not omissions; several of them are the requirement.

The model is built on five principles:

1. **The schema carries the invariants that can be made structural.** A uniqueness rule, a referential rule and an append-only rule are enforced by the store as well as by the application; the second line of defence is the schema (ADR-9, ADR-10). `docs/04-architecture.md` §3 lists every invariant and says which enforcement is the schema's.
2. **The unlinkability requirement is met by absence.** CR-13 is not satisfied by a rule that the application follows; it is satisfied by the pairing, time and sequence columns not existing at all (ADR-1). A future column that adds one of them is a change to the decision, not an optimisation.
3. **Personal data is what CR-12 says it is.** A voter's name and one phone number are the only personal data stored. No timestamps, no request metadata, no second identifier and no behavioural record about an account is stored, because each of those would be data about a person beyond the two values the customer allowed.
4. **Nothing is stored that can be derived.** Counts are made from recorded ballots (ADR-11); a stored count would be a second source of truth. A "has voted" flag is the who-voted record; a published count is the aggregate. No derived value is stored.
5. **The records are permanent.** Recorded ballots and who-voted records are insert-only; a recorded ballot cannot be edited or deleted and a voting form that holds one cannot be deleted (CR-3, CR-4, FR-7, FR-13). The schema states this as a rule the store enforces, not as a convention.

---

## 2. The entities and their relationships

| Entity | What it is | Key requirements |
|---|---|---|
| **voting_form** | The voting form: a name, its opening time, its closing time | CR-1, CR-4, CR-5, CR-8, CR-9; ADR-3 |
| **option** | One option of a voting form, in presentation order | CR-2, CR-4; FR-2, FR-10, FR-11 |
| **recorded_ballot** | A ballot the system accepted: the voting form, the option and a random nonce, and nothing else | CR-2, CR-3, CR-13; FR-3, FR-5, FR-35; ADR-1, ADR-11 |
| **ballot_right** | The who-voted record: one row means this account has cast a ballot on this voting form. No ballot reference, no time, no option | CR-6, CR-13; FR-18, FR-19, FR-36; ADR-1, ADR-2 |
| **account** | A voter's account: a name and exactly one phone number | CR-12; FR-31, FR-32, FR-33; ADR-6 |
| **administrator_identity** | The one administrator identity: a fixed singleton row holding only a salted credential verifier | CR-4; FR-8; ADR-8 |
| **sign_in** | A voter sign-in attempt that becomes the sign-in state when completed, or an administrator sign-in state; the state the session-scoped cookie refers to | CR-10; FR-23, FR-24, FR-25, FR-27; ADR-7, ADR-8 |
| **audit_event** | The record of the events the requirements name: a sign-in code generated, a delivery failure, a re-issue | CR-10; FR-23, FR-27; ADR-4 |

**Relationships.** A voting form has zero or more options, zero or more recorded ballots and zero or more who-voted records. An option belongs to exactly one voting form. A recorded ballot belongs to exactly one voting form and names exactly one option of that form. A who-voted record belongs to exactly one voting form and exactly one account. An account has zero or more who-voted records and zero or more sign-ins. The administrator identity has zero or more administrator sign-ins. A sign-in has zero or more audit events. There is **no relationship between a recorded ballot and an account or a sign-in**, and there is **no relationship between a recorded ballot and a who-voted record**; that absence is the requirement (CR-13; ADR-1).

---

## 3. Data definitions

The kinds in the tables are logical: an **opaque identifier** is a random, unguessable reference of a fixed kind chosen by the implementation (never a sequence number and never derived from personal data); an **instant** is a point in time in UTC, stored in a form that compares correctly; a **text** is a string; an **enum** is a closed set of values enforced by the store; a **reference** is a value of another record's primary key. The concrete types are the implementation's choice within these kinds; the properties stated in the constraint column are not.

### 3.1 voting_form

| Column | Kind | Null | Constraint | Notes |
|---|---|---|---|---|
| `form_ref` | opaque identifier | no | primary key | Random; not a sequence (ADR-1's rule applies to every identifier, so the store never generates one that reveals creation order) |
| `name` | text | no | — | Supplied at creation; **not unique** and no uniqueness rule is added (gap G-11); a blank name is rejected by transport input validation (architecture §5.3) |
| `opens_at` | instant | no | — | Set at creation; **no operation changes it** (ADR-3; contract document 1 §3 item 4) |
| `closes_at` | instant | no | — | Changeable only while the form has not closed (FR-20); **no constraint against `opens_at`**, because the requirements fix no rule for closing-time values (gap G-6) and the design invents none |
| — | — | — | no `created_at`, no `updated_at`, no `closed` flag, no stored count, no phase column | The phase is computed from `opens_at`, `closes_at` and the server-sampled instant (ADR-3); a stored flag would be a second authority |

**Indexes.** The primary key only. No query filters voting forms by time or by name.

### 3.2 option

| Column | Kind | Null | Constraint | Notes |
|---|---|---|---|---|
| `option_ref` | opaque identifier | no | primary key | Random; no sequence |
| `form_ref` | reference to voting_form | no | foreign key; **on delete cascade** | The options of a deleted voting form go with it; the deletion is refused if any recorded ballot exists (see 3.3), so a cascade never destroys a ballot |
| `label` | text | no | — | The option's wording; no uniqueness rule on labels within a form (the requirements state none) |
| `position` | integer | no | unique together with `form_ref`; not negative | Presentation order only; the option set is replaced as a whole before opening, and positions are reassigned in that one transaction (FR-10) |
| — | — | — | unique (`form_ref`, `option_ref`) | The referenced key for a recorded ballot's composite reference (3.3): this is what makes "the option belongs to the ballot's voting form" enforceable by the store |

**Indexes.** Primary key `option_ref`; unique (`form_ref`, `position`) for presenting a voting form's options; unique (`form_ref`, `option_ref`) as the referenced key of the ballot's composite foreign key.

### 3.3 recorded_ballot

This is the security-relevant record. Its definition is deliberately short: three columns and no more.

| Column | Kind | Null | Constraint | Notes |
|---|---|---|---|---|
| `form_ref` | reference to voting_form | no | part of the primary key; foreign key with **restrict on delete** | A voting form that holds a ballot cannot be deleted (FR-7, FR-13; ADR-10) |
| `ballot_nonce` | opaque identifier (random) | no | part of the primary key | Produced by the cryptographically secure random source at the moment the ballot is recorded; **not derived** from the account, the sign-in, the option, the voting form, a time or a counter (ADR-1) |
| `option_ref` | opaque identifier | no | composite foreign key (`form_ref`, `option_ref`) to option, **restrict on delete** | The store cannot hold a ballot whose option belongs to another voting form, or whose option does not exist (I-1's second line) |
| — | — | — | primary key (`form_ref`, `ballot_nonce`) | The primary key uses the random nonce, so the store's own order within a voting form is the nonce order, not the cast order. There is **no** separately generated row identifier, no auto-increment and no time column (ADR-1) |
| — | — | — | **insert only** | The delivered schema must reject update and delete on this record; the mechanism (a trigger, the store's permission model or both) is the implementation's choice, but the property is required (ADR-1, ADR-9) |

**What the record does not have, and why.** No account reference, no phone number, no session or sign-in reference, no sign-in code, no value derived from any of them (FR-35); no recorded-at, cast-at or any time value; no sequence, ordinal or auto-increment; no option count; no form name; no voter-visible reference. The absences are the requirement (CR-13, journal entry 009 ruling on G-2), and `docs/04-architecture.md` §3 invariant I-5 is enforced by them.

**Indexes.** Primary key (`form_ref`, `ballot_nonce`); secondary index (`form_ref`, `option_ref`) for the per-option count (ADR-11) and for the child side of the composite foreign key. No index on any value that could order ballots by time, because no such value exists.

### 3.4 ballot_right — the who-voted record

| Column | Kind | Null | Constraint | Notes |
|---|---|---|---|---|
| `form_ref` | reference to voting_form | no | part of the primary key; foreign key with **restrict on delete** | — |
| `account_ref` | reference to account | no | part of the primary key; foreign key with **restrict on delete** | No account deletion exists (out of scope), and the restrict rule keeps the record permanent |
| — | — | — | primary key (`form_ref`, `account_ref`) | The key is the single-ballot guard: the store permits at most one row for a pair, and the cast transaction inserts it before the ballot (ADR-2). The key order is (voting form, account), so the stored order follows account references, never cast order |
| — | — | — | **insert only** | Update and delete are rejected: a row is permanent (ADR-1, ADR-2) |
| — | — | — | no other column | No ballot reference, no nonce, no option, no time, no sequence. A row means "this account has cast a ballot on this voting form" and says nothing about which ballot (FR-36) |

**Indexes.** The primary key only. No query lists who voted, so no secondary index is provided; the key serves the duplicate check. The absence of a secondary index is deliberate: no operation needs one, and a list of who voted is not a capability (§5.2 of the architecture).

### 3.5 account

| Column | Kind | Null | Constraint | Notes |
|---|---|---|---|---|
| `account_ref` | opaque identifier | no | primary key | Random; no sequence |
| `name` | text | no | — | **Not unique** and no uniqueness rule is added (gap G-11) |
| `phone_number` | text | no | **unique** on the exact stored text | Exactly one phone number per account, structurally: there is one column and no second-phone structure (FR-31). Uniqueness is exact-text uniqueness — no format rule, no normalisation, no case-folding or locale collation, because the specification invents no phone-number format (gap G-11; ADR-6 records the choice and its risk) |
| — | — | — | no other column | No email, address, identity document, date of birth, second phone number, account creation timestamp, last sign-in timestamp, status flag or note. The only personal data is the name and the one phone number (FR-32) |
| — | — | — | no account lifecycle | No delete, no change operation exists; the record is not edited after creation (confirmed out of scope) |

**Indexes.** Primary key `account_ref`; unique index `phone_number` (exact text) — the store enforces one account per phone number (FR-31), and the sign-in lookup by phone number uses the same index (ADR-6). The index must use exact comparison, not a locale-aware or case-insensitive collation.

### 3.6 administrator_identity

| Column | Kind | Null | Constraint | Notes |
|---|---|---|---|---|
| `administrator_key` | fixed text | no | primary key, constrained to a single permitted value | The fixed key makes "at most one administrator row" a schema rule: only one distinct value can exist, so a second row cannot be inserted (ADR-8) |
| `credential_verifier` | opaque value | no | — | A salted, deliberately slow verifier of the administrator secret; the plaintext secret is never stored. The exact verifier construction is the implementation's choice; personal data is not involved (the administrator has no phone number or other personal data in this system) |
| — | — | — | no other column | No name, no phone, no email, no creation timestamp, no reset state. There is no interface operation that inserts, updates or deletes this row after provisioning (ADR-8) |

**Indexes.** Primary key only. The row is provisioned out of band (composition/provisioning, ADR-8) and read by administrator sign-in.

### 3.7 sign_in

| Column | Kind | Null | Constraint | Notes |
|---|---|---|---|---|
| `sign_in_ref` | opaque identifier | no | primary key | The value carried in the session-scoped cookie; the client never presents an account or administrator reference (I-6, I-11) |
| `subject_kind` | enum: `administrator`, `account` | no | — | Set by the sign-in operation that completed, never by a request field (ADR-8) |
| `subject_ref` | opaque reference | no | interpreted with `subject_kind` | The administrator identity or the account. A single column is used because the two subject kinds are never mixed; the application maintains the reference (a polymorphic reference cannot be a declarative foreign key) |
| `state` | enum: `started`, `completed` | no | — | An administrator sign-in is created `completed` on a valid credential; a voter sign-in is `started` until the correct code is presented, then `completed` (FR-24). A `started` voter sign-in does not count as signed in (FR-25) |
| `code_digest` | opaque value | yes | required when `subject_kind` = `account` and `state` = `started` | The digest of the current voter sign-in code; the plaintext code is not stored here. A re-issue replaces the digest, so the previous code stops matching (ADR-7) |
| `delivery_state` | enum: `delivered`, `failed` | yes | required when `subject_kind` = `account` and `state` = `started` | The outcome of the most recent delivery attempt for this sign-in; the administrator's re-issue list is built from rows where this is `failed` (FR-27, UC-13). The audit trail records the event (3.8) |
| — | — | — | no other column | No timestamp, no validity end, no idle count, no IP address, no browser identification string, no account metadata. Sign-ins do not expire by time (ADR-7); the browser session ends the sign-in |

**Indexes.** Primary key `sign_in_ref`; a secondary index on `delivery_state` for the recorded-failure list (the only query that filters sign-ins; it joins to the account for the masked display).

**How the administrator's re-issue list identifies a failed sign-in (UC-13).** The list is built from `sign_in` rows with `subject_kind` = `account`, `state` = `started` and `delivery_state` = `failed`, joined to the account for its name and masked phone number. The sign-in code is never shown to the administrator: the re-issue generates a new code and delivers it through the configured route (ADR-4). This is the answer to "how the administrator identifies the failed sign-in", which the use case leaves to design.

### 3.8 audit_event

| Column | Kind | Null | Constraint | Notes |
|---|---|---|---|---|
| `event_ref` | opaque identifier | no | primary key | Random; no sequence, for the same reason as every other identifier |
| `event_kind` | enum: `sign_in_code_generated`, `sign_in_code_delivery_failed`, `sign_in_code_reissued` | no | — | Only the events the requirements name (FR-23, FR-27). No ballot cast is an audit event (ADR-1) |
| `sign_in_ref` | reference to sign_in | no | foreign key with **restrict on delete** | The sign-in the event belongs to |
| `account_ref` | reference to account | no | foreign key with **restrict on delete** | The delivery target is recorded by account reference, not by a second copy of the phone number; the AC-23.2 inspection resolves the account's one stored number (ADR-4; this is point XD-3 in `docs/04-architecture.md` §12) |
| `delivery_route` | enum: `simulated`, `release` | no | — | Which delivery route the event describes; the FR-28 audit uses it to check that a simulated event shows a code and a release event never does |
| `code_value` | text | yes | present only for the two simulated code-recording events | Until release the sign-in code is shown on screen and recorded in the audit trail (FR-23); at release the code is not recorded as a value (FR-26). The value is not read by any verification path |
| — | — | — | **insert only**; no update, no delete | The audit trail is append-only in software only; it is not tamper-evident (confirmed out of scope) |
| — | — | — | no timestamp | No event time is stored. A time attached to a sign-in event is behavioural data about a person, and CR-12 limits personal data to the name and one phone number; the requirements do not ask for an event time. This also removes one theoretical ordering channel between sign-in events and the records (ADR-1) |

**Indexes.** Primary key `event_ref`; secondary index `sign_in_ref` (an inspection may look at the events of one sign-in) and `event_kind` (the FR-34 inspection enumerates event kinds, and the delivery-failure inspection looks at failures). No index on `account_ref` alone: no operation lists events per account.

**The simulated pending code is not a second stored value.** The sign-in-state read's `pending_code` member (ADR-13, ADR-14) is served from the simulated delivery adapter's transient copy of the code it delivered for that started sign-in; it is not stored in `sign_in` (which holds only a digest of the current code) and it is not a second copy of `audit_event.code_value`. It is absent from the release composition entirely: no plaintext code exists after delivery there (FR-26), and no release response member can carry one.

---

## 4. The invariants the schema itself enforces

These are the invariants where the store, not the application, is the enforcement point or the second line of defence. `docs/04-architecture.md` §3 says which line each one is; this table says what exactly the schema does.

| # | Invariant | What the schema does | Source | ADR |
|---|---|---|---|---|
| S-1 | One account per phone number | The unique index on `account.phone_number`, exact text | FR-31; CR-12 | ADR-6, ADR-9 |
| S-2 | One who-voted row per (voting form, account) | The primary key of `ballot_right` is that pair; a second insert is rejected | FR-18, FR-19; CR-6 | ADR-2 |
| S-3 | A ballot names an option of its own voting form | The composite foreign key (`form_ref`, `option_ref`) on `recorded_ballot` references the unique (`form_ref`, `option_ref`) of `option`; an option of another form or a missing option cannot be stored | FR-3, FR-4; CR-2 | ADR-10 |
| S-4 | A voting form that holds a recorded ballot cannot be deleted | The restrict rule on `recorded_ballot.form_ref` and on `recorded_ballot`'s composite option reference | FR-7, FR-13; CR-3, CR-4 | ADR-10 |
| S-5 | A recorded ballot and a who-voted record are permanent | Update and delete are rejected on both records (required property; mechanism the implementation's choice) | FR-5; CR-3, CR-13 | ADR-1, ADR-9 |
| S-6 | There is at most one administrator identity | The fixed singleton primary key on `administrator_identity` permits at most one row | CR-4 design matter | ADR-8 |
| S-7 | The schema cannot store a ballot–account pairing | `recorded_ballot` has no account, phone, sign-in or derived column, and no time or sequence column; `ballot_right` has no ballot, nonce, option, time or sequence column | FR-35, FR-36; CR-13 | ADR-1 |
| S-8 | Each account holds exactly one phone number, and only the allowed personal data | `account` has one phone-number column and no other personal-data column; there is no second-phone table and no other account-linked personal record | FR-31, FR-32; CR-12 | ADR-5, ADR-6, ADR-8 |
| S-9 | Every recorded ballot has its required values | The not-null constraints on `form_ref`, `ballot_nonce` and `option_ref` | FR-3, FR-5 | ADR-9 |
| S-10 | The who-voted record is all-or-nothing with the ballot | The transaction boundary of ADR-2 (not a schema constraint): the two inserts are in one commit, so no row of one exists without the other | FR-18, FR-19 | ADR-2, ADR-9 |
| S-11 | Option presentation order is unambiguous | Unique (`form_ref`, `position`) on `option` | FR-10 (design detail) | ADR-3 |

**What the schema does *not* enforce, and must not.** The phase rules (no ballot before opening, none at or after closing, options frozen at opening, no change after closing) are **not** schema constraints, because they depend on the server's sampled instant and the design deliberately does not use the store's clock (ADR-3). They are domain rules enforced in one place, with the controlled-clock tests as the evidence. A schema trigger using the store's own current time would be a second clock and a second authority; it is forbidden by this design.

---

## 5. What the schema deliberately does not store, and why

This section is the requirement as much as any column. Each absence is a design decision with a reason; a future change that adds one is a change to a decision record, not a routine migration.

### 5.1 Absences that CR-13 requires

| Not stored | Why |
|---|---|
| An account reference, a phone number, a sign-in reference, a sign-in code, or any value computed from any of them, on a recorded ballot | FR-35 forbids it; a value that can be turned into the account is a pairing value (ADR-1) |
| A time, a timestamp, a sequence, an ordinal or an auto-increment identifier on a recorded ballot or on a who-voted record | The strict reading of CR-13 (journal entry 009, G-2) forbids correlation by order or timing; a stored order or time is exactly that channel (FR-36 AC-36.2; ADR-1) |
| Any audit event, event log or counter that records a ballot cast | A second, time-ordered record of the cast would be a who-voted record with an ordering channel (ADR-1). The requirements do not ask for a ballot-cast event; the audit trail records only sign-in delivery events |
| A `voted_at`, `last_voted_at` or "has voted" flag on the account for each voting form | The per-form who-voted record is `ballot_right`; a second flag would be a second guard and could disagree with the first (ADR-2) and is redundant |
| A pre-created voter roll: a row for every account on every voting form, before any ballot | It is not needed (the guard inserts on cast), it would be a list of who may vote rather than who voted, and it would multiply a record that has no benefit (ADR-2) |
| A pairing between the administrator identity and any account | The two subjects are independent; storing a link would answer gap G-8 the requirements do not ask to answer, and would create a new personal-data association (ADR-8) |

### 5.2 Absences that keep one source of truth

| Not stored | Why |
|---|---|
| A stored count, running total, cache, count table or "count is current" flag | FR-5 makes the recorded ballots the only source of every count; a stored count is a second source that can disagree (ADR-11) |
| A stored phase, "open" flag or "closed" flag | The phase is computed from the two times and the server's sampled instant; a flag would be a second authority (ADR-3) |
| A stored validity end for a sign-in or a sign-in code | The design adds no expiry (ADR-7); an expiry would be a behaviour with no requirement behind it |
| A countdown-change history, an option-change history, or a form creation or modification timestamp | No requirement asks for any history (CR-8 design matter states that no countdown-change record is required); history is also a timing channel and extra data |

### 5.3 Absences that CR-12 requires (personal data minimality)

| Not stored | Why |
|---|---|
| Any personal data about a voter other than the name and the one phone number: no email address, postal address, identity document, date of birth, photograph, second phone number, notes | CR-12 limits the personal data to exactly those two values (FR-32) |
| A timestamp, IP address, browser identification string or request metadata attached to an account, a sign-in or an audit event | Each would be behavioural or technical data about a person beyond the two allowed values; a time attached to a person's action is personal data in effect, and the requirements ask for no event time (ADR-1, ADR-7) |
| A second copy of the phone number outside `account` | The delivery record references the account and the inspection resolves the account's one number (ADR-4; the interpretation is XD-3 in `docs/04-architecture.md` §12). The number has exactly one stored home |
| A plaintext administrator secret | Only the salted verifier is stored (ADR-8) |
| A full phone number in any interface response or message | FR-33: every interface shows a masked phone number; the masked value is the only phone representation the presentation layer can obtain (ADR-5; architecture §2.7) |

### 5.4 Absences that keep the record permanent and the system in scope

| Not stored | Why |
|---|---|
| Any record that could be deleted, edited or corrected to change a recorded ballot, a who-voted record or the audit trail | CR-3 protects the record; no operation on an individual recorded ballot is required (`docs/02-specification.md` §6.4) and none is added. The audit trail is append-only in software only and is not tamper-evident, by the confirmed out-of-scope boundary |
| A receipt, a ballot token or any voter-usable evidence of a ballot | A receipt is a reserved concept and a scope addition (`docs/00-glossary.md` §4); a ballot token would be a value a voter could later use to pair their ballot. The confirmation is a message only (FR-3's use case, UC-10 step 6; ADR-1) |
| Any state for a test arrangement (a fake clock value, a delivery-failure flag, a pause flag) | Test seams are composition bindings, not stored data (ES-6; ADR-12) |

### 5.5 The inspection surface

The records above are the complete set of stored record types. For the inspection criteria, this means:

- **FR-35 and FR-36 (TST-35, TST-36):** the inspector examines `recorded_ballot` and `ballot_right`. `recorded_ballot` has three columns, none of which is an account, a phone, a sign-in, a time, a sequence or a derived value. `ballot_right` has two columns, neither of which is a ballot, a nonce, an option, a time or a sequence. A correlation check over every value, derived value, sequence value and time value in the two records finds nothing to pair, because the only shared value is the voting form reference, which every ballot and every who-voted row on that form shares and which therefore distinguishes nothing.
- **FR-34 (NE-1 inspection):** the inspector enumerates every use of the phone number against the list in `docs/04-architecture.md` §6; the schema shows the number's single home in `account` and the delivery record's account reference.
- **FR-32 (NE-3 inspection):** the inspector lists every stored record type and finds personal data only in `account` — a name and one phone number. No other record type holds a name, a phone number, an address or any other value about a person; the `sign_in` and `audit_event` records reference the account without copying its data.
- **AC-23.2:** the inspector reads the delivery event, follows its account reference to `account.phone_number`, and confirms that the target of the delivery attempt was that account's number. The record stores the reference, not a second copy (XD-3).
- **The sign-in-state read (ADR-13, ADR-14):** it reads `sign_in` (subject kind, started/completed state, delivery outcome) and `account` (the masked phone number of the caller's own account) only. It never reads `recorded_ballot`, `ballot_right` or a count; the pending simulated code it may return is the simulated adapter's transient copy, not a stored value (§3.8). This is the reason the read cannot pair a ballot with an account: it carries no ballot and touches neither ballot-bearing record.

Any additional record type that stores voter data, or any column added to `recorded_ballot` or `ballot_right`, changes this inspection surface and is a design change under ADR-1 and CR-13.

---

## 6. Indexes, and the queries they serve

| Index | On | Serves | Notes |
|---|---|---|---|
| Primary key | `voting_form.form_ref` | Read a voting form by reference | — |
| Primary key | `option.option_ref` | Read one option | — |
| Unique | `option (form_ref, position)` | Present a voting form's options in order | Also the child side of the form's cascade |
| Unique | `option (form_ref, option_ref)` | The referenced key of the recorded ballot's composite reference; option membership checks | This is the constraint S-3 relies on |
| Primary key | `recorded_ballot (form_ref, ballot_nonce)` | Insert and existence | Uses the random nonce, so the index order is not cast order (ADR-1) |
| Secondary | `recorded_ballot (form_ref, option_ref)` | The per-option count (ADR-11) and the child side of the composite reference | The only read of recorded ballots is this aggregate |
| Primary key | `ballot_right (form_ref, account_ref)` | The duplicate check and the insert that is the guard | No secondary index: no operation lists who voted |
| Primary key | `account.account_ref` | Read an account by reference | — |
| Unique | `account.phone_number` (exact text) | Sign-in lookup by phone number (ADR-6) and one-account-per-number (FR-31) | Exact comparison, not a locale or case-folding collation |
| Primary key | `administrator_identity.administrator_key` | Read the one administrator | The fixed singleton key |
| Primary key | `sign_in.sign_in_ref` | Resolve the session-scoped cookie reference | — |
| Secondary | `sign_in.delivery_state` | The administrator's recorded-failure list (FR-27, UC-13) | It is the only filtered sign-in query |
| Primary key | `audit_event.event_ref` | Read one event | — |
| Secondary | `audit_event.sign_in_ref`; `audit_event.event_kind` | Inspect a sign-in's events; enumerate events by kind for the FR-34 and FR-28 audits | No per-account listing |

No index is provided on a value that could order ballots by time or by account, because no such value is stored. That absence is deliberate (ADR-1).

---

## 7. Constraints and where each is enforced

| Constraint | Enforced by the store | Enforced by the application | Second line | ADR |
|---|---|---|---|---|
| One account per phone number | Unique index on the exact text | Pre-check producing `phone_taken` | The store's uniqueness rejection is mapped to the same refusal | ADR-6, ADR-9 |
| One who-voted row per (voting form, account) | Primary key of `ballot_right` | Pre-check producing `already_voted` | The store's rejection aborts the transaction and is mapped to `already_voted` | ADR-2 |
| One ballot per account per voting form | The composite of the who-voted key and the transaction | The cast transaction (ADR-2) | No independent runtime line (stated; TST-19 is the evidence) | ADR-2 |
| A ballot's option belongs to its voting form | Composite foreign key | Domain validation producing `invalid_option` / `multiple_options` | The store cannot store the invalid pairing | ADR-10 |
| A voting form holding ballots cannot be deleted | Restrict foreign keys | The delete transaction's count producing `form_has_ballots` | The store refuses the deletion after a racing cast | ADR-10 |
| A recorded ballot / who-voted record is permanent | Update/delete rejection (required property) | No operation exists that would update or delete one | The record is insert-only by both layers | ADR-1, ADR-9 |
| At most one administrator | Fixed singleton key | Provisioning is out of band; no interface operation writes the record | The schema refuses a second row | ADR-8 |
| No pairing, time or sequence on a ballot | The columns do not exist | The ballot repository takes no account parameter | The inspection tests TST-35/TST-36 and the schema-review rule | ADR-1 |
| Phone number shown only masked | — (not a store rule) | The masked-phone value type is the only phone representation presentation receives | The message audit TST-33 and the response-type review | ADR-5 |
| Phase rules (open/closed, freeze, no reopening) | **Not a store rule** (no store clock, ADR-3) | The domain phase function on one sampled instant; a contention retry restarts the transaction with a fresh instant and a fresh read | One write path per form operation and the controlled-clock tests | ADR-3 |
| Refusal codes and precedence | **Not a store rule** | The domain policy per operation | The tests assert the code; the review checklist compares with `docs/02-specification.md` §3.0 | The FRs; architecture §8 |

---

## 8. Value conventions

- **Opaque identifiers.** Every identifier is a random, unguessable value of a fixed kind, produced by the random port; no identifier is a sequence, a timestamp or a value derived from personal data. This applies to `form_ref`, `option_ref`, `account_ref`, `sign_in_ref`, `event_ref` and `ballot_nonce`. The reason for the ballot nonce is ADR-1; the reason for the rest is uniformity and the rule that a sequence must not become an ordering channel by accident.
- **Instants.** `opens_at` and `closes_at` are stored as UTC instants that compare correctly; the application obtains the current instant only from the clock port and passes it to the domain as a value (ADR-3, ADR-5). The store's own current-time function is never used for a decision, and no column has a store-generated default time.
- **Exact text.** `account.phone_number` and the phone-number lookup compare exactly: no trimming, no normalisation, no case-folding and no locale-aware collation, because the specification invents no phone-number format (gap G-11; ADR-6 records the risk). `voting_form.name` and `option.label` are text with presence required and no uniqueness rule.
- **Enumerated values.** The state and kind columns are closed enums enforced by the store; an unknown value is rejected. The values are: `subject_kind` = `administrator` | `account`; `sign_in.state` = `started` | `completed`; `sign_in.delivery_state` = `delivered` | `failed`; `audit_event.event_kind` = `sign_in_code_generated` | `sign_in_code_delivery_failed` | `sign_in_code_reissued`; `audit_event.delivery_route` = `simulated` | `release`.
- **No derived values.** No column stores a count, a hash of an account on a ballot, a phase, a remaining time, a "has voted" flag or any other value that can be computed from another stored value. The records hold facts; the system computes from them.

---

## 9. Permanence, change and migration rules

1. **Append-only records.** `recorded_ballot`, `ballot_right` and `audit_event` are insert-only. The delivered schema must reject update and delete on them; the application has no operation that would attempt one.
2. **The one deletion that exists.** A voting form that holds no recorded ballots can be deleted; its options are removed with it (cascade) and nothing else references it. A voting form that holds any recorded ballot cannot be deleted, and after that point it can never become deletable (ADR-10). The administrator may delete an open or closed voting form that holds no recorded ballots, because the requirements protect only recorded ballots (FR-13 notes).
3. **The one replacement that exists.** A voting form's option set is replaced as a whole before the voting form opens (FR-10, FR-11); when it opens, the set is frozen for the life of the form (FR-11), and no ballot can exist before opening, so the replacement never conflicts with a recorded ballot's reference.
4. **The one change that exists.** A voting form's closing time can be changed while the form has not closed (FR-20); the store holds the new value, and every phase decision uses it from then on. No history of the change is stored (CR-8 design matter).
5. **Schema migration rule.** A migration that adds to `recorded_ballot` or `ballot_right` a column carrying an account identifier, an account-derived value, a time, a sequence or a ballot–account pairing is **not a routine change**: it supersedes ADR-1 and needs a new decision record and the customer's acceptance of the reversal condition. A migration that adds a count column or a stored phase has the same status against ADR-11 and ADR-3. A routine migration may add a new record type only if it holds no voter personal data and no ballot–account correlation surface, and the FR-32/NE-3 inspection is updated.
6. **The schema is not a tamper-evidence mechanism.** The audit trail's insert-only rule is a software convention; someone with write access to the store can alter the records, and the requirements confirm that no tamper-evident record of events is in scope. The design does not claim otherwise.

---

## 10. Limits and values the requirements do not constrain

| Question | Design answer |
|---|---|
| Maximum number of voting forms | None invented. The requirements state no maximum and the design adds none |
| Maximum number of accounts, options or ballots per voting form | None invented |
| Minimum number of options on a voting form | None invented: a voting form may be created with zero options, and every ballot on such a form is refused `invalid_option` (gap G-7; architecture §11) |
| Uniqueness of voting form names or option labels | None: the requirements state none and the design adds none (gap G-11) |
| Uniqueness of account names | None: the requirements state none and the design adds none (gap G-11) |
| Phone-number format | None invented: exact stored text, exact match, no normalisation (gap G-11; ADR-6) |
| Closing time in the past, or before the opening time | Accepted; the phase rule decides and no new refusal is invented (gap G-6; ADR-3) |
| Maximum length of a name, a label or a phone number | Not constrained by the design beyond what the implementation needs for a safe text value; no requirement states a length and none is asserted |
| When a sign-in or a sign-in code expires | There is no expiry (contract proposal 5 answered by ADR-7): a code is valid until used or replaced, a sign-in lasts for the browser session |
| Counting history or an export of the records | None: no count is stored (ADR-11) and no export is a capability (out of scope) |

---

## 11. Traceability from the data model

| Record or constraint | Requirements | Decisions |
|---|---|---|
| voting_form, option | FR-1, FR-2, FR-9, FR-10, FR-11, FR-20 | ADR-3, ADR-9 |
| recorded_ballot | FR-3, FR-4, FR-5, FR-6, FR-35 | ADR-1, ADR-11 |
| recorded_ballot ↔ voting_form and option constraints | FR-3, FR-4, FR-7, FR-13 | ADR-9, ADR-10 |
| ballot_right | FR-18, FR-19, FR-36 | ADR-1, ADR-2, ADR-9 |
| account, its one phone number and its name | FR-31, FR-32, FR-33, FR-34 | ADR-5, ADR-6, ADR-9 |
| administrator_identity | FR-8, FR-14 | ADR-8 |
| sign_in | FR-23, FR-24, FR-25, FR-27 | ADR-4, ADR-6, ADR-7, ADR-8 |
| audit_event | FR-23, FR-26, FR-27, FR-28 | ADR-1, ADR-4 |
| the absences of §5 | CR-13 (all of 5.1), FR-5 (5.2), FR-32 (5.3), CR-3/CR-4 (5.4) | ADR-1, ADR-2, ADR-3, ADR-11 |
| the schema-enforced invariants of §4 | the FRs named in the Source column | the ADRs named in the table |

**What this document does not claim.** It does not claim that any test exists or has passed; the inspection criteria (FR-34, FR-32's wider negative) are evidenced by a recorded inspection under the contract's evidence standard, and the data definitions here are that inspection's target (`docs/04-architecture.md` §12 point XD-8).

---

**End of the data model.** The structural design it belongs to is `docs/04-architecture.md`; the decisions that shape it are `decisions/ADR-1.md` … `decisions/ADR-12.md`.
