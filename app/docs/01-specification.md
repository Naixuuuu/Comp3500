# Software Specification — Voting System (rebuilt implementation)

| | |
|---|---|
| Document | Software specification |
| Applies to | `app/server` (Node.js API + SQLite) and `app/web` (Vue browser client) |
| System state | Rebuilt system, increments 1 and 2 (see `final_project/TEAM.md` §3); `legacy/` is an evolutionary prototype and is **not** specified here |
| Companion document | `app/docs/02-use-cases.md` |
| Status | Specification of the delivered system |

**How this document cites evidence.** Code is cited as `file · function`, relative to `app/server/src/`. Test ids refer to `app/server/test/`: `D1`–`D17` are the domain-rule tests in `domain.test.js`; `A1`–`A10`, `B1`–`B2`, `C1`–`C6`, `E1`–`E4` and `F1`–`F8` are the HTTP tests in `api.test.js`. Two series would otherwise be ambiguous, so four HTTP window tests are written `api D1`–`api D4`, and the provider-contract tests in `sms.contract.test.js` are written `sms C1`–`sms C11`. UI evidence, where it is the only evidence, is a screenshot in `app/server/docs/screenshots/`.

---

## 1 Purpose and scope

### 1.1 Purpose

This document specifies the behaviour of the rebuilt voting system: what actors may do, the functional obligations the system must meet, the service qualities that are claimed, the constraints the implementation accepts, and the boundaries it does not cross. It is a specification, not a design document; the internal structure is cited only where a requirement is enforced.

### 1.2 The system in one paragraph

A single Node.js server with an embedded SQLite database, plus a Vue browser client served by the same process. The stored record uses eight tables: `users` (accounts and roles), `forms` (a ballot form: title, note, status `draft` / `open` / `closed`, and voting window), `options` (the choices on a form), `roll` (who is entitled on a specific form and whether that right has been used), `ballots` (one encrypted choice per voter per form, with a unique receipt), `otp` (one-time-code challenges, stored as keyed digests), `sessions` (issued sign-in tokens and their expiry) and `audit` (an append-only trail). A voter signs in with a password and a phone-delivered one-time code, sees every form with its phase and countdown, casts at most one ballot per form, receives a receipt, and can read results once a form is closed. An administrator manages forms, options and sessions, edits windows, reads live counts and the audit trail, and provisions accounts.

### 1.3 In scope

- Several forms coexisting, each with its own options, roll, status and voting window (CR-1, CR-2).
- Two-step sign-in with a phone-delivered one-time code as the second factor (CR-4, CR-6).
- One ballot per account per form, written atomically with the right to vote, and persisted encrypted (CR-3, CR-6).
- A receipt that proves a ballot was recorded without revealing the choice (CR-3).
- Administrator management of forms, options, windows and sessions, with record-protecting guards (CR-4, CR-5).
- A live countdown derived from the voting window, decisive at the closing boundary (CR-5).
- Administrator provisioning of accounts; no self-registration (CR-4, CR-6).
- Administrator-only live per-option counts; published results only for closed forms (project decision, inherited as P-3).
- An append-only audit trail of authentication, administration, voting and result-reading events (CR-3, CR-4).

### 1.4 What it is not

- Not a voter-registration or identity system: there is no self-registration and no identity proofing (see §6).
- Not a multi-tenant service: one deployment serves one organisation's forms.
- Not a verifiable-voting scheme: there is no end-to-end cryptographic proof that the published tally is correct; trust is placed in the server, the application key holder and the audit trail.
- Not a high-availability or multi-process system: one server process, one SQLite file (see §5).
- Not a paper-ballot or paper-to-electronic reconciliation system; no presiding-officer role exists.

---

## 2 Actors

| Actor | Type | Description | Can do |
|---|---|---|---|
| **Voter** | Primary | An account with role `voter` that is on at least one form's roll | Sign in; list forms; read a form's options, phase and countdown; cast one ballot per form; receive and check a receipt; read published results of closed forms |
| **Administrator** | Primary | An account with role `admin` | Sign in; everything a voter can do on a form whose roll contains the account; create, read, edit and delete forms and options; edit windows; open and close sessions; read live per-option counts; read the audit trail; provision accounts |
| **SMS provider** | Supporting (external) | The external delivery channel for one-time codes | Receive a phone number and a message from the server and deliver it; not an actor with goals inside the system. In the delivered build the default transport is an in-process mock; Textbelt is the real provider (see NFR-6) |

### 2.1 Account rules

- **No self-registration exists.** An account comes into being in one of two ways only: the administrator provisions it (`FR-16`), or — in a development database only — the seed in `db.js · seedIfEmpty` creates four demonstration accounts and two forms on first start. The seed is bootstrap data, not a user-facing path.
- Both roles use the **same sign-in** (`FR-10`); administrator access is a role on the account, checked on every administration request, not a separate login.
- The schema stores exactly two roles (`users.role CHECK (role IN ('voter','admin'))`). There is no auditor, presiding-officer or observer role.
- Account creation fixes the username and phone number; there is no password-change, password-reset, account-deletion or role-change operation in the delivered system.

---

## 3 Functional requirements

**Form of an entry.** Each requirement is derived from a customer requirement (CR-n) and, where applicable, reuses a derived requirement from the report (`P-1`–`P-3`); no duplicate identifiers are minted. Every requirement is stated as an obligation and is accompanied by Given/When/Then acceptance criteria. "Code" names the file and function that implements it; "Tests" names the tests that exercise it (a test id is evidence of behaviour, not a claim about the whole suite). Coverage gaps are listed in §7.2 and summarised in §7.4.

**Derived-requirement reuse.** `P-1` (one atomic write for the ballot and the voting right; database-level duplicate refusal) is embodied by `FR-6` and `FR-20`. `P-2` (ciphertext ballot with no direct voter identifier) is embodied by `NFR-1` and `NFR-3`, with `FR-6` storing the encrypted row. `P-3` (administrator-only live counts; published tally only for a closed form) is embodied by `FR-8` and `FR-9`.

### FR-1 — Read the list of forms with their countdown data

- **Derived from:** CR-1.
- **Code:** `services/formService.js` · `listForms` → `shape`; `domain/window.js` · `timeRemaining`, `phaseOf`.
- **Tests:** `B1`.

1. **AC-1.1** Given a signed-in account, when it sends `GET /api/forms`, then the server responds `200` with `{forms: […]}` and every element contains `id`, `title`, `note`, `status`, `opensAt`, `closesAt`, `phase` and `remainingMs`.
2. **AC-1.2** Given the response, when `phase` is read, then it is exactly one of `not_started`, `open` or `ended`, and `remainingMs` is a number greater than or equal to zero.
3. **AC-1.3** Given no valid token, when `GET /api/forms` is sent, then the server responds `401` with error code `not_authenticated`.

### FR-2 — Create a form and enrol every existing account

- **Derived from:** CR-1, CR-4.
- **Code:** `services/formService.js` · `createForm` → `adminDetail`.
- **Tests:** `api D1` (creation), `F5` (creation and deletion); the roll-enrolment and validation branches are not directly tested.

1. **AC-2.1** Given an administrator token and a title of 3–120 characters with a closing time after the opening time, when the administrator sends `POST /api/admin/forms` with `{title, note?, opensAt, closesAt}`, then the server responds `201` with a form detail whose `status` is `draft` and whose window equals the submitted window.
2. **AC-2.2** Given a form has just been created, then its roll contains every account that existed at creation time, and the returned detail's `votersOnRoll` equals that count.
3. **AC-2.3** Given a title shorter than 3 or longer than 120 characters, then the server responds `400` with error code `invalid_title`; given an unparsable date or a closing time not after the opening time, then `400` with error code `invalid_dates`.
4. **AC-2.4** Given a voter or no token, then the server responds `403 forbidden_role` or `401 not_authenticated` respectively.

### FR-3 — Read one form's options and this account's voting state

- **Derived from:** CR-1, CR-2.
- **Code:** `services/formService.js` · `getForm` (uses `domain/window.js` · `canAcceptVotes`, `domain/eligibility.js` · `checkEligibility`).
- **Tests:** `B2`, `C1` (post-vote state), `D11`–`D13` (domain eligibility).

1. **AC-3.1** Given a signed-in account and an existing form, when it sends `GET /api/forms/{id}`, then the server responds `200` with the form shape plus `options: [{id, label, detail}]`, `hasVoted`, `canVote` and `blockedBy`.
2. **AC-3.2** Given the account is not on the form's roll, then `canVote` is `false` and `blockedBy` is `not_eligible`; given the form's status is not `open`, then `blockedBy` is `form_not_open`; given the window has not started or has ended, then `blockedBy` is `voting_not_started` or `voting_ended`; given the account has already voted, then `blockedBy` is `already_voted`.
3. **AC-3.3** Given an unknown form id, then the server responds `404` with error code `form_not_found`.

### FR-4 — Accept exactly one selected option per ballot

- **Derived from:** CR-2.
- **Code:** `services/voteService.js` · `castBallot` → `cast`, using `domain/eligibility.js` · `checkOption`.
- **Tests:** `B2`, `C1`, `D14` (domain option check).

1. **AC-4.1** Given an eligible voter inside the live window, when they select exactly one option and send `POST /api/forms/{id}/vote` with `{optionId}`, then the ballot is built from exactly that one option.
2. **AC-4.2** Given the selected option belongs to a different form or does not exist, then the server responds `400` with error code `option_not_in_form`.
3. **AC-4.3** Given `optionId` is absent or not an integer, then the server responds `400` with error code `missing_fields`.

### FR-5 — Manage the options of a draft form

- **Derived from:** CR-2, CR-4.
- **Code:** `services/formService.js` · `addOption`, `updateOption`, `deleteOption`; `setStatus` enforces the two-option minimum.
- **Tests:** `api D1` (add), `F2` (frozen after opening), `F6` (minimum to open); update, delete and duplicate-refusal branches are not directly tested.

1. **AC-5.1** Given a draft form, when an administrator sends `POST /api/admin/forms/{id}/options` with a label of at least 2 characters, then the server responds `201` with the updated form detail including the new option.
2. **AC-5.2** Given the form's status is not `draft`, when an option is added, edited or removed, then the server responds `409` with error code `options_locked`.
3. **AC-5.3** Given a label already used on the same form, when an option is added, then the server responds `409` with error code `duplicate_option`; given a label shorter than 2 characters, then `400 invalid_label`.
4. **AC-5.4** Given an unknown option id, when an option is edited or removed, then the server responds `404` with error code `option_not_found`.
5. **AC-5.5** Given a draft form with fewer than two options, when it is opened, then the server responds `409` with error code `not_enough_options`.

### FR-6 — Record an accepted ballot atomically and issue a receipt

- **Derived from:** CR-3; embodied derived requirement `P-1`.
- **Code:** `services/voteService.js` · `castBallot` → `cast`; `db.js` · `inTransaction` (`BEGIN IMMEDIATE`), `ballots` schema and unique index `ux_ballot_once`; `crypto.js` · `encrypt`, `newReceipt`, `voterHash`.
- **Tests:** `C1`, `C6`; `C3` proves the stored row is ciphertext.

1. **AC-6.1** Given a ballot is accepted, then in one committed transaction the server inserts exactly one `ballots` row (encrypted payload, IV, authentication tag, per-form voter hash, unique receipt), sets the matching `roll.voted_at`, and writes the `vote.accepted` audit entry; only then does it respond `201` with `{receipt, castAt, formTitle}`.
2. **AC-6.2** Given the response, then `receipt` matches `^[A-Z2-9]{5}-[A-Z2-9]{5}$`.
3. **AC-6.3** Given two concurrent vote requests for the same account and form, then exactly one succeeds with `201`, the other fails with `409 already_voted`, and exactly one ballot row exists (`C6`; same-process scope, see §5 and §6).
4. **AC-6.4** Given any refusal inside the transaction, then neither a ballot row nor a roll update survives the rollback, and the refusal is recorded with its reason code (`vote.refused`) as described in FR-21.

### FR-7 — Check a receipt without revealing the choice

- **Derived from:** CR-3.
- **Code:** `services/voteService.js` · `checkReceipt`; `routes/forms.js` · `receiptRouter`.
- **Tests:** `C4`.

1. **AC-7.1** Given an accepted ballot's receipt code, when `GET /api/receipt/{code}` is sent (no token required), then the server responds `200` with `{recorded: true, formTitle, castAt}` and the response contains no option id or option label.
2. **AC-7.2** Given any other code, then the server responds `200` with `{recorded: false}`; this endpoint does not use an error response for an unknown code.
3. **AC-7.3** Given a code in lower case or with surrounding whitespace, then the lookup trims and upper-cases it before matching.

### FR-8 — Read the tally published for a closed form

- **Derived from:** CR-3; embodied derived requirement `P-3`.
- **Code:** `services/reportService.js` · `results`; `domain/tally.js` · `tally`; `crypto.js` · `decrypt`.
- **Tests:** `E1`, `E2`, `E4`; `D15`–`D17` (tally arithmetic).

1. **AC-8.1** Given a signed-in account and a form whose status is `closed`, when it sends `GET /api/results/{id}`, then the server responds `200` with the form summary, `rows` (`optionId`, `label`, `votes`, `share`), `totalCounted`, `ballotsRecorded`, `undecryptable`, `decryptFailures`, `votersOnRoll`, `votersVoted`, `turnoutPercent` and `invariantHolds`.
2. **AC-8.2** Given the form's status is `draft` or `open`, then the endpoint responds `403` with error code `results_not_published` for every role, including administrators.
3. **AC-8.3** Given a ballot that cannot be decrypted, then it is counted in a failure field and not silently dropped from the accounting.
4. **AC-8.4** Given an unknown form id, then the server responds `404 form_not_found`.

### FR-9 — Read live per-option counts as an administrator

- **Derived from:** CR-4; embodied derived requirement `P-3`.
- **Code:** `services/formService.js` · `liveCounts`; `routes/admin.js` · `GET /forms/:id/live` under `requireAdmin`.
- **Tests:** `E3`.

1. **AC-9.1** Given an administrator token, when `GET /api/admin/forms/{id}/live` is sent, then the server responds `200` with `{formId, status, phase, live: true, counts: [{optionId, label, votes}], totalBallots, decryptFailures}`.
2. **AC-9.2** Given a voter token or any non-administrator token, then the server responds `403 forbidden_role`; given no token, `401 not_authenticated`.
3. **AC-9.3** Given a form that is still open, then the published-results endpoint (FR-8) remains unavailable, so the only route to a running count is this administrator-only view.

### FR-10 — Two-step sign-in with a phone one-time code

- **Derived from:** CR-4, CR-6.
- **Code:** `services/authService.js` · `requestOtp`, `verifyOtp`; `crypto.js` · `hashOtp`, `safeEqual`, `maskPhone`; `sms/index.js` · `sendOtp`; `middleware/auth.js` · `requireAuth`.
- **Tests:** `A1`, `A2`, `A3`, `A6`; `A5` proves the stored digest (NFR-2).

1. **AC-10.1** Given a known account and correct password, when `POST /api/auth/request-otp` is sent, then the server responds `200` with `{challengeId, sentTo, expiresAt}`; `sentTo` is the masked phone number, and exactly one message carrying a six-digit code is handed to the SMS transport (`A1`).
2. **AC-10.2** Given an unknown username or a wrong password, then the server responds `401 invalid_credentials` with the same code and message in both cases; for a known account the failed-attempt counter increases, and at five failures further challenges are refused with `403 account_locked`.
3. **AC-10.3** Given the correct code for a live challenge, when `POST /api/auth/verify` is sent, then the server consumes the challenge, creates a token valid for 30 minutes, and responds `200` with `{token, user: {username, name, role}}` (`A6`).
4. **AC-10.4** Given a wrong code, then the server responds `401 invalid_otp`, consumes the challenge and increments the failed-attempt counter; a replay then fails with `401 challenge_used` (`A3`).
5. **AC-10.5** Given an expired challenge (5-minute lifetime) then the server responds `401 challenge_expired`; given an unknown challenge id, `401 unknown_challenge`.
6. **AC-10.6** Given the account exceeds five failed attempts, then `request-otp` responds `403 account_locked`.
7. **AC-10.7** Given an SMS transport failure, then the server responds `502 sms_failed` rather than pretending delivery succeeded.

### FR-11 — Restrict administration to the administrator role

- **Derived from:** CR-4.
- **Code:** `middleware/auth.js` · `requireAuth`, `requireAdmin`; `routes/admin.js` · `r.use(requireAuth, requireAdmin)`.
- **Tests:** `A4`, `A10`, `F1`; `E3` (voter denied the live-count endpoint).

1. **AC-11.1** Given no valid token, any administration request responds `401 not_authenticated`.
2. **AC-11.2** Given a voter token, any administration request responds `403 forbidden_role`.
3. **AC-11.3** The authorisation check is mounted on the administration router, so every route below it inherits the check; a route added to that router cannot be reachable without it.

### FR-12 — Read a form's administration detail

- **Derived from:** CR-4.
- **Code:** `services/formService.js` · `adminDetail`; `routes/admin.js` · `GET /forms/:id`.
- **Tests:** `api D1` (the create and open responses use this shape); the standalone `GET` endpoint has no dedicated test.

1. **AC-12.1** Given an administrator token and an existing form, when `GET /api/admin/forms/{id}` is sent, then the server responds `200` with the form shape plus `options`, `votersOnRoll`, `votersVoted`, `ballots` and `invariantHolds`.
2. **AC-12.2** Given the detail, then `invariantHolds` is computed as `ballots <= votersVoted` rather than trusted from the writer.
3. **AC-12.3** Given an unknown form id, then `404 form_not_found`; given a voter, `403 forbidden_role`; given no token, `401 not_authenticated`.

### FR-13 — Edit a form's title, note and voting window

- **Derived from:** CR-4, CR-5.
- **Code:** `services/formService.js` · `updateForm`; `domain/window.js` · `validateWindow`.
- **Tests:** `api D2`, `F3`, `F8`; `D9`–`D10` (window validation).

1. **AC-13.1** Given an administrator token and a form whose status is `draft` or `open`, when `PATCH /api/admin/forms/{id}` is sent with any of `title`, `note`, `opensAt`, `closesAt`, then the server validates the supplied values, updates the row, writes a `form.updated` audit entry naming the changed fields, and responds `200` with the updated detail.
2. **AC-13.2** Given the form's status is `closed`, then the server responds `409 form_closed`.
3. **AC-13.3** Given the change is invalid — an unparsable date or a closing time not after the opening time — then the server responds `400 invalid_dates`; a title outside 3–120 characters gives `400 invalid_title`.
4. **AC-13.4** Given the form's status is `open`, then the change is accepted only if the current instant remains inside the new window (FR-19); otherwise the response is `409 window_would_stop_voting`.
5. **AC-13.5** Given an unknown form id, then `404 form_not_found`.

### FR-14 — Delete a form only while no ballot has been recorded

- **Derived from:** CR-4.
- **Code:** `services/formService.js` · `deleteForm`.
- **Tests:** `F4`, `F5`.

1. **AC-14.1** Given a form with at least one recorded ballot, when `DELETE /api/admin/forms/{id}` is sent, then the server responds `409 form_has_ballots` and deletes nothing.
2. **AC-14.2** Given a form with no ballots, then the server deletes the form's options, roll and row in one transaction, writes a `form.deleted` audit entry and responds `200` with `{ok: true, deletedId}`.
3. **AC-14.3** Given an unknown form id, then `404 form_not_found`.

### FR-15 — Open or close a session by a status transition

- **Derived from:** CR-4, CR-5.
- **Code:** `services/formService.js` · `setStatus` with the fixed transition table `draft → open → closed`.
- **Tests:** `api D1` (open), `api D3` (opening a form whose window has already ended), `F6` (minimum options), `F2` (post-open freeze); the `close` endpoint has no automated test.

1. **AC-15.1** Given a draft form with at least two options, when `POST /api/admin/forms/{id}/open` is sent, then the server sets the status to `open`, writes a `form.open` audit entry and responds `200` with the detail.
2. **AC-15.2** Given a form whose status is `open`, when `POST /api/admin/forms/{id}/close` is sent, then the status becomes `closed`, a `form.closed` audit entry is written, and the form's tally becomes publishable through FR-8.
3. **AC-15.3** Given a transition that is not in the table (for example `draft → closed`), then the server responds `409 invalid_transition`.
4. **AC-15.4** Given a draft form with fewer than two options, when it is opened, then the server responds `409 not_enough_options`.
5. **AC-15.5** Opening a form whose window has already ended is permitted; from that point the window rule (FR-18) refuses every ballot.

### FR-16 — Provision an account with a unique username and phone number

- **Derived from:** CR-4, CR-6.
- **Code:** `services/formService.js` · `createUser`, `listUsers`; `routes/admin.js` · `GET/POST /users`; schema `users.username UNIQUE`, `users.phone UNIQUE`.
- **Tests:** `A7`, `A8`, `A9`, `A10`, `F7`; listing and role/username/name validation are not directly tested.

1. **AC-16.1** Given an administrator token, when `POST /api/admin/users` is sent with `{username, name, phone, role?}`, then the server validates the fields, creates the account with a generated temporary password, enrols the account on every form whose status is not `closed`, writes a `user.created` audit entry and responds `201` with `{id, username, name, role, tempPassword, enrolledOn}`.
2. **AC-16.2** Given the returned temporary password, then the new account can complete two-step sign-in with it (`A7`).
3. **AC-16.3** Given a username or phone number already in use, then the server responds `409 username_taken` or `409 phone_taken`; the phone uniqueness is also enforced by the database schema (`A8`, `F7`).
4. **AC-16.4** Given a malformed phone number, then `400 invalid_phone` (`A9`); given an invalid username, name or role, then `400 invalid_username`, `400 invalid_name` or `400 invalid_role`.
5. **AC-16.5** Given a voter token or no token, then `403 forbidden_role` or `401 not_authenticated` (`A10`).
6. **AC-16.6** Given an administrator token, when `GET /api/admin/users` is sent, then the server responds `200` with `{users: [{id, username, name, phone, role}]}`.

### FR-17 — Expose the phase and countdown from one rule

- **Derived from:** CR-5.
- **Code:** `domain/window.js` · `phaseOf`, `timeRemaining`; `services/formService.js` · `shape` (returns `phase` and `remainingMs`).
- **Tests:** `B1`, `D1`–`D8`, `api D3`, `api D4`; screenshot `app/server/docs/screenshots/03-vote-countdown.png` shows the rendered timer.

1. **AC-17.1** Given the current instant is before `opensAt`, then `phase = not_started` and `remainingMs = opensAt − now`.
2. **AC-17.2** Given the current instant is inside `[opensAt, closesAt)`, then `phase = open` and `remainingMs = closesAt − now`.
3. **AC-17.3** Given the current instant is exactly `closesAt` or later, then `phase = ended` and `remainingMs = 0`; the closing instant itself is already ended.
4. **AC-17.4** Given the current instant is exactly `opensAt`, then `phase = open`.
5. **AC-17.5** The value the client receives as `remainingMs` and the value used to decide whether a ballot is accepted both come from `timeRemaining`; the client's ticking display visually resynchronises whenever it re-reads a form.

### FR-18 — Refuse ballots outside the live window

- **Derived from:** CR-5.
- **Code:** `domain/window.js` · `canAcceptVotes` (calls `timeRemaining`); `services/voteService.js` · `castBallot`.
- **Tests:** `D5`–`D7`, `api D3`, `api D4`.

1. **AC-18.1** Given the form's status is not `open`, then a vote attempt responds `409 form_not_open`.
2. **AC-18.2** Given the status is `open` and the current instant is before `opensAt`, then the attempt responds `409 voting_not_started`.
3. **AC-18.3** Given the status is `open` and the current instant is at or after `closesAt`, then the attempt responds `409 voting_ended`, even if no administrator has closed the form.
4. **AC-18.4** Every such refusal is recorded in the audit trail as `vote.refused` with the reason code in its detail (see FR-21).

### FR-19 — Protect a live form from a window edit that would stop voting

- **Derived from:** CR-5.
- **Code:** `services/formService.js` · `updateForm` (`window_would_stop_voting` guard); `domain/window.js` · `validateWindow`.
- **Tests:** `F8`; `api D2` (a permitted change); `D9`–`D10` (window validation).

1. **AC-19.1** Given a form whose status is `open`, when a window edit would place the current instant outside the new window (opening moved into the future, or closing moved to the past), then the server responds `409 window_would_stop_voting` and leaves the window unchanged.
2. **AC-19.2** Given an open form, when the new closing time is still in the future, then the edit is accepted and the countdown follows the new window.
3. **AC-19.3** Ending a live session is a status transition (FR-15), not a window edit; the guard exists so an administrator cannot retroactively strand ballots by moving the clock.

### FR-20 — Enforce at most one ballot per account per form

- **Derived from:** CR-6; embodied derived requirement `P-1`.
- **Code:** `services/voteService.js` · `castBallot` → `cast` (roll check via `domain/eligibility.js` · `checkEligibility`); `db.js` · `roll` primary key `(form_id, user_id)`, unique index `ux_ballot_once (form_id, voter_hash)`.
- **Tests:** `C1`, `C2`, `C6`, `D11`–`D13`.

1. **AC-20.1** Given an eligible account's first accepted ballot, then the roll's `voted_at` is set; any later vote attempt for the same account and form responds `409 already_voted` (`C1`, `C2`).
2. **AC-20.2** Given two concurrent attempts by the same account in one form, then exactly one is accepted (`C6`).
3. **AC-20.3** The database refuses a second `ballots` row for the same `(form_id, voter_hash)` even if the service-level check were bypassed; the roll's primary key provides the parallel guard for the right to vote.
4. **AC-20.4** Given an account that is not on the form's roll, then the attempt responds `409 not_eligible` (`D11`).

### FR-21 — Record and expose an append-only audit trail

- **Derived from:** CR-3, CR-4.
- **Code:** `services/audit.js` · `record`, `recordQuietly`, `list`; `services/reportService.js` · `auditTrail`; `routes/admin.js` · `GET /audit`.
- **Tests:** `C5` (a refused vote is recorded and readable); no automated test asserts the accepted-vote, form-lifecycle or result-view entries.

1. **AC-21.1** The audit trail is append-only: the service exposes only insert and list operations; there is no update or delete statement for the `audit` table.
2. **AC-21.2** The following events are recorded with an actor, an action and a detail: sign-in events (`auth.unknown_user`, `auth.locked`, `auth.bad_password`, `auth.otp_sent`, `auth.bad_otp`, `auth.signed_in`, `auth.signed_out`), form lifecycle (`form.created`, `form.updated`, `form.open`, `form.closed`, `form.deleted`), options (`option.added`, `option.updated`, `option.deleted`), account provisioning (`user.created`), voting (`vote.accepted`, `vote.refused` with reason code) and result reads (`results.viewed`).
3. **AC-21.3** Given an administrator token, when `GET /api/admin/audit?limit={n}` is sent, then the server responds `200` with `{entries: [{id, actor, action, detail, at}]}`, newest first; the limit defaults to 200 and is capped at 500 (`C5`).
4. **AC-21.4** Given a voter token or no token, then `403 forbidden_role` or `401 not_authenticated`.
5. **AC-21.5** A refused ballot is audited after the failed transaction is rolled back, and an audit failure never replaces the error returned to the voter (`recordQuietly`).

---

## 4 Non-functional requirements

Each requirement names the evidence that exists and what it does **not** cover.

### NFR-1 — Ballot content is ciphertext at rest

- **Statement:** The option recorded in a ballot must not be readable from the database without the application key.
- **Mechanism:** `crypto.js` · `encrypt` uses AES-256-GCM with a fresh 12-byte IV and stores `payload`, `iv` and `tag` as base64 in `ballots`; `decrypt` verifies the authentication tag before parsing.
- **Evidence:** test `C3` reads a stored ballot row, finds no option label in the payload, and asserts that IV and tag are present.
- **Does not cover:** the SQLite file itself is not encrypted; `APP_KEY` comes from `APP_KEY_HEX` with an obvious development fallback compiled into `config.js`; there is no key rotation or key separation (the same key feeds ballot encryption, the voter hash and the OTP digest); anyone who holds the key can decrypt every ballot.

### NFR-2 — One-time codes are stored as keyed digests

- **Statement:** A one-time code must never be stored in clear, and verification must compare digests.
- **Mechanism:** `crypto.js` · `hashOtp` computes HMAC-SHA-256 over `otp:<code>` keyed with `APP_KEY`; `authService.js` · `requestOtp` stores only the digest in `otp.code`, and `verifyOtp` compares `safeEqual(hashOtp(input), stored)`.
- **Evidence:** test `A5` proves the stored value is a 64-character hexadecimal digest and differs from the delivered code; test `A6` proves the flow still verifies with the correct code.
- **Does not cover:** if `APP_KEY` leaks, the digest can be enumerated offline (the input space is one million codes); in the default `mock` SMS mode the code is also returned in the HTTP response (`devCode`) and displayed on screen so the demo can proceed — this is documented demo behaviour, not production behaviour; the SMS message itself is plain text at the transport level; there is no rate limit at the HTTP layer beyond the per-account failed-attempt counter, and the counter is checked when a challenge is requested, not on every verification.

### NFR-3 — Ballots carry no direct voter identifier

- **Statement:** A ballot row must not contain a user id or any value from which the voter can be recovered without the application key.
- **Mechanism:** `ballots` has no `user_id` column; `crypto.js` · `voterHash` stores HMAC-SHA-256 of `formId:username` keyed with `APP_KEY`, which is enough to detect a duplicate and not enough to identify the voter without the key; the right to vote is recorded separately in `roll`.
- **Evidence:** test `C3` asserts that the `ballots` table has no `user_id` column and that `voter_hash` is a 64-character hex value.
- **Does not cover:** the voter hash is deterministic. Whoever holds `APP_KEY` and the database can recompute every voter's hash for a form and link a ballot to a person, and the roll records who voted and when. This is a recorded trade-off against the database-level duplicate guard (a random per-ballot salt would remove linkability but also the `UNIQUE (form_id, voter_hash)` guard); it is accepted, not solved.

### NFR-4 — The countdown boundary is one rule and the server is decisive

- **Statement:** The displayed countdown and the server's decision to accept or refuse a ballot must be derived from the same window rule; the closing instant must be decisive even if the status has not changed.
- **Mechanism:** `domain/window.js` · `timeRemaining` returns the phase and milliseconds to the next boundary; `phaseOf` defines `not_started` / `open` / `ended`; `formService.js` · `shape` returns `timeRemaining`'s value as `remainingMs`; `canAcceptVotes` calls `timeRemaining` and `voteService.castBallot` calls `canAcceptVotes`.
- **Evidence:** `D3` (exactly `closes_at` is already ended), `D4` (exactly `opens_at` is already open), `D8` (counts to the next boundary), `api D3` (a live-status form past its window refuses with `voting_ended`), `api D4`; screenshot `app/server/docs/screenshots/03-vote-countdown.png` shows the rendered timer.
- **Does not cover:** the browser timer ticks on the browser clock after an initial `remainingMs` is received, and resynchronises only when the client re-reads a form (on load, refresh, or when the local timer reaches zero); there is no server push and no clock-drift correction between reads. A client left stale or offline can display a wrong time, but it cannot make the server accept a ballot. Time-zone and daylight-saving behaviour is not specifically tested; the server stores and compares ISO-8601 UTC instants while the client renders local time.

### NFR-5 — The audit trail is append-only and readable by administrators

- **Statement:** Every significant authentication, administration, voting and result-reading event must leave an append-only entry, readable by an administrator.
- **Mechanism:** `services/audit.js` has only `record` (INSERT), `recordQuietly` (an INSERT that never masks the original error) and `list` (SELECT); `reportService.js` · `auditTrail` bounds the read; the `audit` table has no update/delete code path.
- **Evidence:** test `C5` causes a refused ballot, reads the audit trail through `GET /api/admin/audit`, finds an entry with action `vote.refused` and a detail containing `already_voted`; screenshot `app/server/docs/screenshots/09-admin-audit.png` shows the rendered table.
- **Does not cover:** an accepted ballot's entry and the form/option/sign-in entries are written by code paths that no test asserts; the refusal entry is written after the transaction rolls back, so a process crash in that gap loses the entry; there is no cryptographic tamper-evidence or hash chain — anyone with write access to the SQLite file can alter history; there is no retention policy or export function; the read endpoint is capped at 500 entries and has no pagination.

### NFR-6 — The SMS transport is replaceable without changing the calling code

- **Statement:** The application must be able to run with different SMS transports, and development must not spend real SMS credit.
- **Mechanism:** `config.js` selects `SMS_MODE` (`mock` by default, `textbelt_test`, `textbelt`); `sms/index.js` · `sendMessage` returns the same `{ok, id, error, mode}` shape for every mode; `sms/textbelt.js` builds the documented provider request (`POST https://textbelt.com/text`, form fields `phone`, `message`, `key`) and parses the documented success/out-of-quota/incomplete responses; `textbelt_test` appends the documented `_test` suffix so the provider validates the request without spending quota.
- **Evidence:** the provider-contract tests `sms C1`–`sms C11` assert the request shape, the `_test` suffix behaviour, the documented response shapes, the response mapping and the OTP message; the default mode is `mock`, whose transport captures messages in memory for tests (`A1`).
- **Does not cover:** only Textbelt is implemented; there is no retry, queue or second provider; the HTTP call has an 8-second abort timeout; real paid delivery was never exercised in this project — `textbelt_test` validates the request but proves nothing about a phone receiving a message; the mock mode returns the code in the HTTP response for the demo.

---

## 5 Constraints

| # | Constraint | Consequence accepted |
|---|---|---|
| C-1 | **Node.js 24 with the built-in `node:sqlite`.** The server uses `DatabaseSync` from `node:sqlite`; `package.json` requires Node `>= 22.5.0`; development and validation ran on Node `v24.20.0`. | No ORM, no database server, no migration framework; the schema is created idempotently by `openDb` (`CREATE TABLE IF NOT EXISTS`) and the database is a single file (`server/data/vote.db` by default, `DB_PATH` override). |
| C-2 | **One runtime dependency for the server: `express`.** Every other server import is a Node built-in (`node:sqlite`, `node:crypto`, `node:fs`, `node:path`, `node:child_process` in scripts). | No JWT library, no crypto library, no validation library, no test framework dependency. The client is a Vue 3 single-page application built with Vite; `vue` is its runtime dependency and Vite is build-time only. |
| C-3 | **Single process, single writer.** One Node process serves the API and, when `app/web/dist` exists, the built client as static files; SQLite runs in WAL mode and every write goes through `db.js` · `inTransaction` (`BEGIN IMMEDIATE`). | There is no clustering, load balancing or multi-process guarantee; SQLite serialises writers; the no-double-vote guarantee is argued and tested at the single-process level, and a true multi-process race is not tested (see §6). |
| C-4 | **English-only user interface.** All interface strings are English; date and time text in the client is formatted with a pinned `en-GB` locale in `app/web/src/datetime.js`. | No internationalisation layer and no translated content; native date-picker controls still follow the browser's own locale (they are input controls, not system text); the only non-English text in the server's source files is the customer's original wording quoted in code comments. |
| C-5 | **Paid SMS only at release.** `SMS_MODE` defaults to `mock`; development and validation use `mock` or `textbelt_test` (quota-free validation); the plain `textbelt` mode is release-only. | No real text message is sent by development or automated testing, so phone delivery is simulated in the demo; enabling release delivery is a deployment decision. |
| C-6 | **Configuration by environment.** `PORT` (default 3000), `DB_PATH`, `APP_KEY_HEX`, `SMS_MODE`, `SMS_API_KEY` and `SMS_ENDPOINT` are environment variables; `APP_KEY_HEX` has an obvious development fallback in `config.js`. | The fallback key is not a production secret; a deployment must supply a real key, and changing the key after ballots exist would make stored ballots undecryptable. |

---

## 6 Out of scope

The following are deliberately not provided. They are boundaries, not omissions:

1. **No self-registration.** Accounts cannot be created by their owner; the only creation route is the administrator's provisioning operation (FR-16). The development seed is bootstrap data.
2. **No identity proofing.** The system does not see an identity document, does not verify a person's legal identity, and cannot prove that a phone number belongs to the person using it. One person who controls two phone numbers can hold two accounts and therefore vote twice in the same form; the one-ballot rule is per account per form (FR-20).
3. **No multi-process concurrency guarantee.** The single-vote rule rests on one write transaction plus a unique index inside one process. Two independent server processes sharing one SQLite file, or a multi-writer deployment, are outside the design and are not tested; the concurrency test (`C6`) issues two requests in one process and proves the outcome contract, not OS-level contention.
4. **No live public counts.** Per-option counts are never published to voters while a form is open; the only running count is the administrator-only endpoint (FR-9), and the published tally exists only for closed forms (FR-8).
5. **No mobile-specific layout.** The client is a responsive web page, not a native application and not a separately designed mobile client.
6. **No paper-ballot support.** There is no presiding-officer role, no way to mark a voter as having voted on paper, and no reconciliation between paper and electronic ballots.
7. **No cryptographic verifiability.** There is no zero-knowledge proof, no end-to-end verifiable tally and no voter-verifiable audit trail; a voter can confirm that a receipt exists, not that the ballot was counted for the chosen option.
8. **No account lifecycle operations.** No password change, password reset, account deletion or role change exists; a provisioned account's temporary password is returned once and never expires.
9. **No operational hardening.** There is no TLS termination, reverse proxy, rate limiter, backup procedure or monitoring in the delivered code; the server trusts its local environment.
10. **No multi-tenancy.** One deployment serves one organisation's forms; there is no tenant isolation.

---

## 7 Traceability matrix

### 7.1 Customer requirement → functional requirement

| CR | Meaning | Functional requirements |
|---|---|---|
| CR-1 | Several ballot forms can coexist | FR-1, FR-2, FR-3 |
| CR-2 | Each form presents options; a voter chooses one | FR-3, FR-4, FR-5 |
| CR-3 | Every ballot is recorded | FR-6, FR-7, FR-8, FR-21 |
| CR-4 | Administrator login and form CRUD | FR-2, FR-5, FR-9, FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-16, FR-21 |
| CR-5 | A live countdown | FR-13, FR-15, FR-17, FR-18, FR-19 |
| CR-6 | One vote per user; phone verification | FR-6, FR-10, FR-16, FR-20 |

### 7.2 Functional requirement → code → tests

| FR | Code (under `app/server/src/`) | Tests | Coverage |
|---|---|---|---|
| FR-1 | `services/formService.js · listForms, shape`; `domain/window.js · timeRemaining` | `B1`, `A4` | full |
| FR-2 | `services/formService.js · createForm` | `api D1`, `F5` | partial — roll enrolment (AC-2.2) and the validation branches (AC-2.3) untested |
| FR-3 | `services/formService.js · getForm` | `B2`, `C1`, `D11`–`D13` | partial — shape and `already_voted` tested; the `not_eligible`, `form_not_open` and window `blockedBy` wiring and the 404 are untested |
| FR-4 | `services/voteService.js · castBallot`; `domain/eligibility.js · checkOption` | `B2`, `C1`, `D14` | partial — `option_not_in_form` is covered only at the pure-function level, and `missing_fields` is untested |
| FR-5 | `services/formService.js · addOption, updateOption, deleteOption, setStatus` | `api D1`, `F2`, `F6` | partial — update, delete, `duplicate_option` and `invalid_label` (AC-5.1, AC-5.3, AC-5.4) untested |
| FR-6 | `services/voteService.js · castBallot`; `db.js · inTransaction`; `crypto.js · encrypt, newReceipt` | `C1`, `C2`, `C6`, `C3` | partial — the accepted-path audit entry in AC-6.1 and the rollback state in AC-6.4 are not asserted |
| FR-7 | `services/voteService.js · checkReceipt` | `C4` | partial — the code-normalisation case (AC-7.3) untested |
| FR-8 | `services/reportService.js · results`; `domain/tally.js · tally` | `E1`, `E2`, `E4`, `D15`–`D17` | partial — undecryptable ballots over HTTP (AC-8.3) and the unknown-form case (AC-8.4) untested |
| FR-9 | `services/formService.js · liveCounts` | `E3` | full |
| FR-10 | `services/authService.js · requestOtp, verifyOtp` | `A1`, `A2`, `A3`, `A6` | partial — `account_locked`, challenge expiry, `unknown_challenge` and `sms_failed` untested |
| FR-11 | `middleware/auth.js · requireAuth, requireAdmin` | `A4`, `A10`, `F1`, `E3` | full |
| FR-12 | `services/formService.js · adminDetail` | `api D1` | partial — the standalone read endpoint, `invariantHolds` and the 404/403 cases (AC-12.1–AC-12.3) untested |
| FR-13 | `services/formService.js · updateForm`; `domain/window.js · validateWindow` | `api D2`, `F3`, `F8`, `D9`–`D10` | partial — title/note validation and the unknown-form case (AC-13.1, AC-13.3, AC-13.5) untested |
| FR-14 | `services/formService.js · deleteForm` | `F4`, `F5` | partial — the unknown-form case (AC-14.3) untested; both delete guards are tested |
| FR-15 | `services/formService.js · setStatus` | `api D1`, `api D3`, `F6`, `F2` | partial — the close transition (AC-15.2) and `invalid_transition` (AC-15.3) untested; opening an already-ended window is covered by `api D3` |
| FR-16 | `services/formService.js · createUser, listUsers` | `A7`, `A8`, `A9`, `A10`, `F7` | partial — listing (AC-16.6), role choice and username/name validation (AC-16.4) untested |
| FR-17 | `domain/window.js · phaseOf, timeRemaining`; `services/formService.js · shape` | `B1`, `D1`–`D8`; screenshot `03-vote-countdown.png` | full |
| FR-18 | `domain/window.js · canAcceptVotes`; `services/voteService.js · castBallot` | `D5`–`D7`, `api D3`, `api D4`, `C5` | full |
| FR-19 | `services/formService.js · updateForm` | `F8`, `api D2`, `D9`–`D10` | full |
| FR-20 | `services/voteService.js · castBallot`; `db.js · roll`, `ux_ballot_once`; `domain/eligibility.js · checkEligibility` | `C1`, `C2`, `C6`, `D11`–`D13` | partial — the schema-level duplicate guard (AC-20.3) and `not_eligible` over HTTP (AC-20.4) are untested |
| FR-21 | `services/audit.js · record, recordQuietly, list`; `services/reportService.js · auditTrail` | `C5` | partial — only the refused-vote entry (AC-21.2) is asserted; limit cap and role guards (AC-21.3, AC-21.4) untested |

### 7.3 Derived-requirement reuse

| Derived requirement (report §3) | Where it is specified here | Not re-issued as |
|---|---|---|
| P-1 — atomic ballot write plus database-level duplicate refusal | FR-6, FR-20 | no new id |
| P-2 — ciphertext ballot, no direct voter identifier | NFR-1, NFR-3, and the storage step in FR-6 | no new id |
| P-3 — administrator-only live counts and closed-form-only published tally | FR-8, FR-9 | no new id |

### 7.4 Coverage summary

Every one of the 21 functional requirements cites at least one existing automated test. Coverage is complete — every observable acceptance criterion is exercised by a cited test — for 6 requirements (FR-1, FR-9, FR-11, FR-17, FR-18, FR-19). The remaining 15 have at least one named gap in the "Coverage" column of §7.2; those gaps are the honest statement of what the automated suite does not prove. UI behaviour that is not covered by tests is evidenced by the browser walkthrough screenshots in `app/server/docs/screenshots/` (produced by `app/server/scripts/ui-check.js`), which are evidence of rendering, not an automated assertion.

---

## Appendix — document conventions and glossary

Terms follow `final_project/report/src/00-glossary.md`: **form**, **option**, **voter**, **administrator**, **ballot** (the recorded choice), **vote** (the act), **roll** (entitlement per form), **voting window**, **phase** (`not_started`, `open`, `ended`, derived from the window), **status** (`draft`, `open`, `closed`, the administrative state), **receipt**, **audit entry**, **tally**. The words *election*, *candidate* and the `F/NF/D` identifier series belong to the earlier implementation in `legacy/` and are not used for the current system except where the customer's quoted wording is explicitly reproduced in the report.

Error codes in this specification are the exact `error` field values returned by the server; the HTTP status is given with them. The error envelope is `{error: "<code>", message: "<human text>"}`. A malformed JSON body produces `400 bad_json`; an unhandled failure produces `500 internal_error`; an unknown route produces `404 not_found`.
