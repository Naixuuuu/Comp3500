# 3 Module Design and Interfaces

This document describes every module of the rebuilt system in `app/`: its purpose, why it is a separate module, how it works, the interface it exposes, the boundary it must respect, and the tests that cover it. The code is the source of truth. Where a claim here and the code disagree, the code is right and this document is wrong.

**Unit of documentation.** A module is one source file or one small group of source files with a single responsibility. Every module that exists in `app/server/src` and `app/web/src` has a section; nothing is skipped, including the modules with no logic of their own.

**Test identifiers.** The automated suite has three files and the same letter/number can occur in two of them (`C1` is both an API test and a contract test; `D1` is both a boundary test and a working-setup test). Test identifiers are therefore always qualified by file:

| File | Identifiers | What it covers |
|---|---|---|
| `server/test/domain.test.js` | `D1`–`D17` | the pure rules, no database |
| `server/test/api.test.js` | `A1`–`A10`, `B1`–`B2`, `C1`–`C6`, `D1`–`D4`, `E1`–`E4`, `F1`–`F8` | the HTTP surface against an in-memory database |
| `server/test/sms.contract.test.js` | `C1`–`C11` | the provider request/response shapes, offline |

**Client coverage.** There is no automated test for the browser client. The only executable check of it is `server/scripts/ui-check.js`, which drives the built client in a headless browser; it is a script, not part of `node --test`, and the run that produced the screenshots in `app/server/docs/screenshots/` exercised both sign-in steps, the vote screen with its countdown, the receipt, the results screen, the administration forms, the window editor, live counts and the audit trail. Screenshots evidence rendering, not assertions. Each client section below says so rather than implying coverage that does not exist.

## 3.1 Module map

| Module | Layer | Depends on |
|---|---|---|
| `server/src/config.js` | shared / configuration | `node:crypto`, `node:path`, `node:url` |
| `server/src/crypto.js` | infrastructure | `node:crypto`, `config` |
| `server/src/db.js` | data | `node:fs`, `node:path`, `node:sqlite`, `config`, `crypto` (seed only) |
| `server/src/errors.js` | shared / error type | nothing |
| `server/src/middleware/auth.js` | HTTP boundary | `services/authService`, `errors` |
| `server/src/domain/window.js` | domain | nothing |
| `server/src/domain/eligibility.js` | domain | nothing |
| `server/src/domain/tally.js` | domain | nothing |
| `server/src/sms/index.js` | adapter (outbound) | `config`, `sms/textbelt` |
| `server/src/sms/textbelt.js` | adapter (protocol) | nothing |
| `server/src/services/audit.js` | service | `db` |
| `server/src/services/authService.js` | service | `db`, `config`, `crypto`, `sms/index`, `services/audit`, `errors` |
| `server/src/services/formService.js` | service | `db`, `crypto`, `domain/window`, `services/audit`, `errors` |
| `server/src/services/voteService.js` | service | `db`, `crypto`, `domain/window`, `domain/eligibility`, `services/audit`, `errors` |
| `server/src/services/reportService.js` | service | `db`, `crypto`, `domain/tally`, `services/audit`, `errors` |
| `server/src/routes/auth.js` | HTTP boundary | `express`, `services/authService`, `middleware/auth` |
| `server/src/routes/forms.js` | HTTP boundary | `express`, `middleware/auth`, `services/formService`, `services/voteService` |
| `server/src/routes/admin.js` | HTTP boundary | `express`, `middleware/auth`, `services/formService`, `services/reportService` |
| `server/src/index.js` | composition root / HTTP boundary | `node:fs`, `node:path`, `express`, `config`, `db`, `errors`, all routers, `services/reportService`, `middleware/auth` |
| `web/src/api.js` | client / HTTP access | browser `fetch` only |
| `web/src/datetime.js` | client / utility | nothing |
| `web/src/App.vue` | client / shell | `vue`, `api`, the four views |
| `web/src/components/Countdown.vue` | client / component | `vue`, `datetime` |
| `web/src/views/LoginView.vue` | client / view | `vue`, `api` |
| `web/src/views/VoteView.vue` | client / view | `vue`, `api`, `Countdown`, `datetime` |
| `web/src/views/ResultsView.vue` | client / view | `vue`, `api`, `datetime` |
| `web/src/views/AdminView.vue` | client / view | `vue`, `api`, `datetime` |
| `web/src/style.css` | client / presentation | nothing |
| `web/src/main.js` | client / entry point | `vue`, `App.vue`, `style.css` |

The layers follow the architecture chapter: routes may call services; services may call the domain and `db`; the domain calls nothing; the data layer decides nothing. The HTTP layer never touches SQL or crypto, and the domain never touches HTTP, SQL, crypto or the clock.

### 3.1.1 Shared server response shapes

Several modules return the same shapes; they are defined once here and referenced by name below.

| Name | Shape |
|---|---|
| `OptionView` | `{ id: number, label: string, detail: string }` |
| `FormView` | `{ id: number, title: string, note: string, status: 'draft' \| 'open' \| 'closed', opensAt: ISO string, closesAt: ISO string, phase: 'not_started' \| 'open' \| 'ended', remainingMs: number }` |
| `FormDetail` | `FormView` plus `{ options: OptionView[], hasVoted: boolean, canVote: boolean, blockedBy: null \| 'not_eligible' \| 'form_not_open' \| 'voting_not_started' \| 'voting_ended' \| 'already_voted' }` |
| `AdminDetail` | `FormView` plus `{ options: OptionView[], votersOnRoll: number, votersVoted: number, ballots: number, invariantHolds: boolean }` |
| `LiveCount` | `{ formId: number, status: string, phase: string, live: true, counts: { optionId: number, label: string, votes: number }[], totalBallots: number, decryptFailures: number }` |
| `ResultSet` | `{ form: { id, title, status, opensAt, closesAt }, rows: { optionId, label, votes, share }[], totalCounted, ballotsRecorded, undecryptable, decryptFailures, votersOnRoll, votersVoted, turnoutPercent, invariantHolds }` |
| `AuditEntry` | `{ id: number, actor: string, action: string, detail: string, at: ISO string }` |
| `ReceiptLookup` | `{ recorded: false }` or `{ recorded: true, formTitle: string, castAt: ISO string }` |
| `SendResult` | `{ ok: boolean, id: number \| string \| null, error: string \| null, mode: string }` |

---

## 3.2 `config`

**Path:** `app/server/src/config.js`. **Layer:** shared configuration.

**Purpose.** One module decides everything the process reads from its environment and everything derived from its own location.

**Design rationale.** Every deployment-dependent value is read once, in one file, so there is one place to audit for secrets and one place to change a default. The alternative — reading `process.env` where it is used — would scatter the same default logic across the database, crypto and SMS code and make it impossible to see the whole configuration surface at once. The module also derives `WEB_DIR` and `DB_PATH` from `import.meta.url` instead of the working directory, so the server behaves the same however it is started. Cost: the exports are computed at import time, so a test cannot change an environment variable between two imports of the same module; tests that need a different database pass a path to `openDb` instead of setting `DB_PATH`.

**Implementation.** `PORT` (default `3000`) and `DB_PATH` (default `app/server/data/vote.db`) are numeric/string settings. `APP_KEY` is a 32-byte `Buffer`: `APP_KEY_HEX` is decoded when set, otherwise it is the SHA-256 of the deliberately obvious string `dev-only-do-not-use-in-production`. The comment on it says plainly that a real deployment must supply the key. `SESSION_TTL_MS`, `OTP_TTL_MS` and `OTP_MAX_ATTEMPTS` are the three authentication timings/limits. `WEB_DIR` points at `app/web/dist`, the directory `index.js` serves when the client has been built. The three SMS exports (`SMS_MODE`, `SMS_API_KEY`, `SMS_ENDPOINT`) default to `mock`, `textbelt` and the documented Textbelt endpoint; the comment records that `mock` is the safe default because an accidental run then sends nothing.

**Interface.** Ten constant exports, no functions: `PORT: number`, `DB_PATH: string`, `APP_KEY: Buffer`, `SESSION_TTL_MS: number`, `OTP_TTL_MS: number`, `OTP_MAX_ATTEMPTS: number`, `WEB_DIR: string`, `SMS_MODE: string`, `SMS_API_KEY: string`, `SMS_ENDPOINT: string`. (`SMS_MODE` is not validated here; an unknown value surfaces later from `sms/index.js`.)

**Depends on / must never do.** Depends on `node:crypto`, `node:path` and `node:url`. It must never contain a rule, open a connection, or expose a secret to the client — it only names values; `crypto.js` is the only module that imports `APP_KEY`.

**Tests.** Not covered directly. Every test inherits its defaults: the mock SMS mode, the in-memory database override, and the TTLs. No test asserts the environment-variable parsing or the `APP_KEY` fallback.

---

## 3.3 `crypto`

**Path:** `app/server/src/crypto.js`. **Layer:** infrastructure.

**Purpose.** Every cryptographic primitive the system uses, in one file.

**Design rationale.** Key material and the primitives that use it are kept in one module so that `APP_KEY` has exactly one importer and so that no service has to handle raw key bytes. The alternative — calling `node:crypto` inline in the services — would spread key access across the business code, make an accidental log of a plaintext value more likely, and leave the rule modules one import away from holding secrets. Cost: services still hold plaintext transiently (they must, to encrypt it), and this module is hand-written rather than delegated to a library such as bcrypt or a JWT package; that is a deliberate zero-dependency choice, at the cost of owning the format.

**Implementation.** Passwords use scrypt with a random 16-byte salt and a 64-byte derived key, stored as `scrypt$<salt hex>$<hash hex>`; verification recomputes and compares with `timingSafeEqual`. Session tokens are 32 random bytes as hex. One-time codes are six decimal digits; the table stores `hashOtp(code)`, a keyed HMAC-SHA-256 over `otp:<code>`, because a six-digit code has only a million possibilities and a plain digest would be enumerable in milliseconds — the comment states this. Receipts are ten random bytes mapped onto a 32-character alphabet with `I`, `O`, `0` and `1` removed, in `ABCDE-FGHJK` form. `voterHash` is HMAC-SHA-256 of `<formId>:<voterId>` under `APP_KEY`: enough to detect a repeat ballot, not enough to identify the voter without the key. Ballots use AES-256-GCM with a random 12-byte IV; `encrypt` returns `{ payload, iv, tag }` as base64 and `decrypt` throws when the authentication tag does not verify. `maskPhone` keeps enough leading digits for a country code and the last two digits.

**Interface.**
- `hashPassword(password: string): string`
- `verifyPassword(password: string, stored: string): boolean`
- `newToken(): string` (64 hex characters)
- `newOtp(): string` (six digits, zero-padded)
- `hashOtp(code: string): string` (64 hex characters)
- `newReceipt(): string` (`ABCDE-FGHJK`)
- `voterHash(voterId: string, formId: number): string`
- `encrypt(plainObject: object): { payload: string, iv: string, tag: string }`
- `decrypt({ payload: string, iv: string, tag: string }): any` — throws on tamper
- `safeEqual(a: unknown, b: unknown): boolean`
- `maskPhone(phone: string): string` (`****` for very short inputs)

**Depends on / must never do.** Depends on `node:crypto` and `config`. It must never touch the database, the request, or the rule modules; it must never return `APP_KEY` or log a plaintext code, password or ballot.

**Tests.** Not covered by a unit test. The primitives are exercised through the API: `api.test.js A1` (masking), `A3` (constant-time comparison path), `A5`/`A6` (the stored code is a keyed digest, and the flow still verifies), `C1` (receipt format), `C3` (voter hash shape and ciphertext columns) and `E4` (decrypt-and-tally path). There is no direct test for a tampered ciphertext (`decrypt` throwing), although `reportService` and `liveCounts` catch that case by construction.

---

## 3.4 `db`

**Path:** `app/server/src/db.js`. **Layer:** data.

**Purpose.** Owns the SQLite connection, the schema, the one transaction primitive, and the demo seed.

**Design rationale.** One schema definition and one `inTransaction` helper mean that the transaction boundary cannot vary by caller; a service either runs its work inside that helper or not at all. The alternative — a connection or a `BEGIN`/`COMMIT` pair opened per service — would let two write paths enforce atomicity differently, and the single-vote rule depends on exactly one sequence. Keeping the schema in one string also makes the load-bearing constraints (no `user_id` on ballots, roll keyed by form, unique indexes) readable in one place. Cost, admitted in the architecture chapter: the SQL statements themselves live in the services, so knowledge of the schema is split between this file and the services; adding a repository layer was rejected as extra indirection for a small schema.

**Implementation.** `SCHEMA` creates eight tables: `users` (unique `username`, unique `phone`, scrypt hash, role `voter`/`admin`, failed-attempt counter), `forms` (title, note, status `draft`/`open`/`closed`, window, creation time), `options`, `roll` (primary key `(form_id, user_id)`, nullable `voted_at`), `ballots` (no `user_id`; `payload`/`iv`/`tag`; unique `receipt`; unique index `ux_ballot_once` on `(form_id, voter_hash)`), `audit` (no foreign keys, append-only), `sessions` and `otp`. `PRAGMA journal_mode = WAL` and `PRAGMA foreign_keys = ON` are set with the schema. `inTransaction` issues `BEGIN IMMEDIATE` before the work, `COMMIT` after it, and `ROLLBACK` on any throw, rethrowing the original error. `seedIfEmpty` inserts demo users, two forms, options, a roll entry for every user on both forms, three ballots in the closed form, and a `system / seed` audit entry — only when the `users` table is empty.

**Interface.**
- `getDb(): DatabaseSync` — throws if no database is open
- `openDb(file = DB_PATH): DatabaseSync` — creates the parent directory and executes the schema
- `closeDb(): void`
- `inTransaction<T>(work: () => T): T` — commits, or rolls back and rethrows
- `seedIfEmpty(): void`

**Depends on / must never do.** Depends on `node:fs`, `node:path`, `node:sqlite`, `config`, and `crypto` (for hashing and encryption of demo data only). It must never decide eligibility, the window or ordering; it exposes a connection and a transaction, not rules, and the domain layer does not import it.

**Tests.** Used by every API test as its harness: `api.test.js` calls `openDb(':memory:')`, `seedIfEmpty()` and `closeDb()` in its setup and teardown. `F7` tests the unique phone constraint at the schema level, `C3` inspects the ballot columns, and every write test exercises `inTransaction` through a service. There is no unit test for the rollback branch itself, and no test uses a second connection.

---

## 3.5 `errors`

**Path:** `app/server/src/errors.js`. **Layer:** shared error type.

**Purpose.** One error class that carries an HTTP status and a stable machine-readable code, plus the five constructors the services use.

**Design rationale.** Services need to refuse an operation with a specific reason (`options_locked`, `already_voted`, …) and the HTTP layer needs to turn that into a response; putting both on one class lets `index.js` map every known failure in one place. The alternative — routes deciding status codes per call — would duplicate the mapping at every route and let two endpoints return different codes for the same condition. Cost, admitted in the architecture chapter: the status code is chosen inside the service, so the service layer knows about HTTP even though it never sees a request or response object.

**Implementation.** `AppError` extends `Error`, stores `status` and `code`, and uses `message || code`. The five helpers are one-liners: `badRequest` 400, `unauthorized` 401, `forbidden` 403, `notFound` 404, `conflict` 409. `index.js` recognises an `AppError` and serialises `{ error: code, message }`; anything else becomes a 500 with `{ error: 'internal_error' }`.

**Interface.** `class AppError extends Error { status: number; code: string; constructor(status: number, code: string, message?: string) }`; `badRequest(code, msg): AppError`; `unauthorized(code, msg): AppError`; `forbidden(code, msg): AppError`; `notFound(code, msg): AppError`; `conflict(code, msg): AppError`.

**Depends on / must never do.** Imports nothing — deliberately not Express, so it stays a plain error type. It must never be thrown where a rule module is expected to return a result object; the domain returns `{ ok, code, message }`, and only services translate that into an `AppError`.

**Tests.** Not covered directly. Every 4xx test asserts the `error` code produced through this class (`A2`, `A3`, `F2`, `F3`, `F4`, `D3`, `D4`, `E1`–`E3`, …).

---

## 3.6 `middleware/auth`

**Path:** `app/server/src/middleware/auth.js`. **Layer:** HTTP boundary.

**Purpose.** Express middleware that resolves a bearer token to a user and that admits administrators only.

**Design rationale.** Authentication and the administrator check are applied at the router, once, instead of at each route. The alternative — re-reading the `Authorization` header in every handler — is exactly how an endpoint ends up unprotected when a route is added later; `routes/admin.js` mounts both guards on the router itself, so a new route is guarded before anyone writes it. Cost: every authenticated request performs one session lookup, which is a database read on the hot path (accepted in the architecture chapter as the cost of revocable server-side sessions).

**Implementation.** `requireAuth` reads `Authorization: Bearer <token>`, calls `userForToken` (which also deletes an expired session row), and on success sets `req.user` to the joined session/user row and `req.token` to the raw token; otherwise it passes a 401 `not_authenticated` to the error handler. `requireAdmin` assumes `requireAuth` ran first and refuses a non-admin with 403 `forbidden_role`.

**Interface.** `requireAuth(req, res, next): void` — Express middleware; sets `req.user: { id, username, name, phone, password_hash, role, failed_attempts, expires_at }` and `req.token: string`. `requireAdmin(req, res, next): void` — Express middleware; 401 if unauthenticated, 403 unless `req.user.role === 'admin'`.

**Depends on / must never do.** Depends on `services/authService` and `errors`. It must never parse the body, decide anything about a specific form, or issue a session; it only resolves one that already exists.

**Tests.** Covered through the API: `api.test.js A4` (no token → 401 on a voter route and an administrator route), `F1` and `A10` (a voter is refused with `forbidden_role` on administrator endpoints), `E3` (the same for live counts). Every other authenticated test exercises `requireAuth` implicitly.

---

## 3.7 `domain/window`

**Path:** `app/server/src/domain/window.js`. **Layer:** domain.

**Purpose.** The voting-window rule: which phase a form is in, whether it may accept a ballot when it is, how long is left, and whether an administrator-supplied window is valid.

**Design rationale.** The window is the rule most likely to be wrong at an instant — the moment a countdown shows zero. Keeping it as a pure module with the current time passed in means every boundary can be asserted exactly, in a unit test, without a database or a server; the alternative, computing the phase inside a service that also reads the form row and the clock, would make those boundaries reachable only through HTTP with wall-clock-relative dates, which is how the earlier implementation missed the exactly-at-closing case. Cost: every caller must pass a time or accept `Date.now()` as the default, and the module owns the vocabulary (`phase`) that the client also renders.

**Implementation.** `phaseOf` computes `not_started` when `now < opens_at`, `ended` when `now >= closes_at`, and `open` otherwise; exactly `opens_at` is open and exactly `closes_at` is ended, which is the customer's countdown-zero rule. `canAcceptVotes` first requires `status === 'open'` and then routes through `timeRemaining` so the phase is derived in one place; it returns a code (`form_not_open`, `voting_not_started`, `voting_ended`) and a human message. `timeRemaining` returns the milliseconds to the next boundary: to opening before the window opens, to closing while it is open, and zero once it has ended. `validateWindow` parses both ends, normalises them to ISO strings, and requires the close to be strictly after the open.

**Interface.**
- `PHASE = { NOT_STARTED: 'not_started', OPEN: 'open', ENDED: 'ended' }`
- `phaseOf(form: { opens_at?: string, closes_at?: string }, now?: number): 'not_started' | 'open' | 'ended'`
- `canAcceptVotes(form: { status: string, opens_at?: string, closes_at?: string }, now?: number): { ok: true, code: null, message: '' } | { ok: false, code: 'form_not_open' | 'voting_not_started' | 'voting_ended', message: string }`
- `timeRemaining(form, now?: number): { phase: string, ms: number }`
- `validateWindow(opensAt: string, closesAt: string): { ok: true, opensAt: ISO string, closesAt: ISO string } | { ok: false, code: 'invalid_dates', message: string }`

**Depends on / must never do.** Imports nothing: no database, no HTTP, no crypto, no clock of its own. It must never write a response, read a row, or store a phase — the phase is always derived.

**Tests.** `domain.test.js` covers it comprehensively: `D1`–`D4` (each phase and both exact boundaries), `D5`–`D7` (`canAcceptVotes` and its codes), `D8` (`timeRemaining` at each phase), `D9`–`D10` (window validation). Through the API, `api.test.js D2` (editing a live window), `F8` (a window edit that would stop a live form), `D3`/`D4` (ended and not-started forms) and `B1` (`remainingMs` present on every listed form) exercise the same rules end to end.

---

## 3.8 `domain/eligibility`

**Path:** `app/server/src/domain/eligibility.js`. **Layer:** domain.

**Purpose.** The two rules that decide whether a particular voter may cast a particular ballot: are they on this form's roll, and is the chosen option on this form.

**Design rationale.** The caller supplies what the database knows and the module decides; that split is what makes the single-vote rule testable without a database. Had the checks stayed inline in `voteService` beside the SQL reads — the shape of the previous implementation — the only way to test "already voted is refused even when on the roll" would have been to build a database and a request. Cost: the service must fetch the roll row and the option list before it can ask, so the module cannot save a query; it centralises the decision, not the data access.

**Implementation.** `checkEligibility` checks `onRoll` first (`not_eligible`) and then `alreadyVoted` (`already_voted`), returning a result object rather than throwing; the caller turns the code into a 409. `checkOption` looks the option up in the list for this form and returns the found option on success, or `option_not_in_form`; the caller turns that into a 400.

**Interface.** `checkEligibility({ onRoll: boolean, alreadyVoted: boolean }): { ok: true, code: null, message: '' } | { ok: false, code: 'not_eligible' | 'already_voted', message: string }`. `checkOption({ options: { id: number, label: string }[], optionId: number | string }): { ok: true, option: object, code: null, message: '' } | { ok: false, code: 'option_not_in_form', message: string }`.

**Depends on / must never do.** Imports nothing. It must never query, and it must never know about forms, users or ballots directly — only the boolean facts and the option list passed in.

**Tests.** `domain.test.js D11`–`D14`: not on roll, already voted, a clean voter, and an option from another form. Through the API, `api.test.js C1`/`C2` (a clean ballot, then `already_voted`), `C6` (two simultaneous requests, one refused) and `E3` (a voter is not an administrator) exercise it.

---

## 3.9 `domain/tally`

**Path:** `app/server/src/domain/tally.js`. **Layer:** domain.

**Purpose.** Count already-decrypted choices per option, and report choices that cannot be attributed to an option.

**Design rationale.** The arithmetic that decides an election is separated from the decryption and the queries that feed it, so it can be tested exhaustively with plain arrays. The alternative — counting inside `reportService` after decryption — would bind the count to the query, and the "a ballot that names an unknown option is a failure, not a silent drop" rule would be untestable without a ballot row. Cost: the caller must decrypt first and pass the choices in, so `tally` cannot enforce that only authenticated ciphertext is counted; that is the caller's job.

**Implementation.** It builds a count map for the options, increments for each choice whose `optionId` is on the form, counts everything else in `failures`, computes the total and each option's share to one decimal place (zero when the total is zero), and sorts rows by votes descending, then by option id. A tampered ballot that decrypts to an unknown option is reported in `failures` rather than dropped, because the administrator needs to see it.

**Interface.** `tally(options: { id: number, label: string }[], choices: ({ optionId: number } | null | undefined)[]): { rows: { optionId: number, label: string, votes: number, share: number }[], total: number, failures: number }`.

**Depends on / must never do.** Imports nothing — no database and no crypto. It must never decrypt, query or decide that an election is publishable; it only counts what it is given.

**Tests.** `domain.test.js D15`–`D17`: counting, sorting and shares; an unknown option counted as a failure; an empty tally with no division by zero. Through the API, `api.test.js E4` (a closed form's published rows and totals) and `E2` (nothing published while open) exercise the path.

---

## 3.10 `sms/index`

**Path:** `app/server/src/sms/index.js`. **Layer:** adapter (outbound).

**Purpose.** Chooses the outbound SMS transport and normalises every transport to one result shape.

**Design rationale.** The authentication service should not know whether a text is captured, validated against a test key, or really sent; it needs one answer — did the message leave? Putting the selection in one adapter means the three modes are a configuration choice rather than three code paths in `authService`, and the default mode (`mock`) makes an accidental run physically incapable of sending a message. The alternative — calling Textbelt from `authService` — would put a network call, a provider shape and a mode branch inside a service that also owns OTP state. Cost: the in-memory capture is lost on restart, so `captured()` is only useful within one process (it exists for the tests and the demo, not for production).

**Implementation.** `SMS_MODE` selects a branch: `mock` appends to an in-memory array and returns a synthetic id; `textbelt` and `textbelt_test` delegate to `sms/textbelt.js` and map its reply to the common shape; any other value throws. A transport exception is converted to `{ ok: false, error: 'transport_error:<name>' }` rather than being thrown, so a network failure cannot take sign-in down with it — the caller decides what to tell the user. `otpMessage` is the one text template. `captured()` returns a copy of the in-memory array.

**Interface.** `captured(): { id: number, phone: string, message: string, at: ISO string }[]`; `resetCaptured(): void`; `otpMessage(code: string, minutes: number): string`; `sendMessage({ phone, message, mode = SMS_MODE, key = SMS_API_KEY, endpoint = SMS_ENDPOINT, fetchImpl = fetch } = {}): Promise<SendResult>`; `sendOtp(phone: string, code: string, minutes: number, options?: object): Promise<SendResult>`.

**Depends on / must never do.** Depends on `config` and `sms/textbelt`. It must never know about users, OTP rows or HTTP responses; it must never leak the code into its return value — the decision to expose `devCode` belongs to `authService`, and it is taken only in `mock` mode.

**Tests.** `api.test.js A1` (in `mock` mode exactly one message reaches `captured()`, carrying a six-digit code) and `A5` (the captured code is recovered to test the stored digest). `sms.contract.test.js C11` tests `otpMessage`. The real transports are not exercised end to end; see the next module.

---

## 3.11 `sms/textbelt`

**Path:** `app/server/src/sms/textbelt.js`. **Layer:** adapter (protocol).

**Purpose.** The Textbelt HTTP protocol: build the request, parse the documented replies, and send once.

**Design rationale.** Building and parsing are separated from sending so the contract against the provider's published documentation can be tested with no network and no credit. The alternative — one `send()` function that builds, fetches and parses — would mean the only way to know whether our request matches the documented parameters is to send a real message, which spends quota and makes the test environment-dependent. Cost: one more indirection and two exported functions whose only external callers are tests and the transport selector.

**Implementation.** `buildRequest` produces a `POST` with `content-type: application/x-www-form-urlencoded` and exactly the documented `phone`, `message`, `key` fields; `effectiveKey` appends `_test` in test mode and never appends it twice. `parseResponse` understands the documented success, out-of-quota and incomplete shapes and treats anything malformed as a failure rather than a success. `send` performs the fetch with an `AbortController` timeout and returns `parseResponse` of the body; it throws only when the network or an abort fails (or the request is missing a required field), and a malformed JSON body is converted to a failed result rather than a throw.

**Interface.** `DEFAULT_ENDPOINT: string`; `isTestMode(mode: string): boolean`; `effectiveKey(key: string, mode: string): string`; `buildRequest({ phone, message, key, mode = 'textbelt', endpoint = DEFAULT_ENDPOINT }): { url, method: 'POST', headers, body }` (throws if either required field is missing); `parseResponse(json: unknown): { ok: boolean, id: number | string | null, error: string | null, quotaRemaining: number | null }`; `send({ phone, message, key, mode, endpoint, fetchImpl = fetch, timeoutMs = 8000 }): Promise<{ ok, id, error, quotaRemaining }>`.

**Depends on / must never do.** Imports nothing. It must never read configuration directly (the caller passes key, mode and endpoint), and it must never decide whether a failed send should fail the sign-in.

**Tests.** `sms.contract.test.js C1`–`C10` cover the documented request shape, the `_test` suffix (and that it is not doubled), the refusal of an incomplete request, all three documented response shapes, a malformed body, and the send wiring against a fake fetch. Not tested: the abort/timeout path. **Documentation defect found:** the file's header and its comments refer the reader to `scripts/sms-live-check.js`, and `package.json` still has an `sms:live` script pointing at that file, but `app/server/scripts/` contains only `ui-check.js` — the referenced script does not exist. Either the script should be restored or both references removed.

---

## 3.12 `services/audit`

**Path:** `app/server/src/services/audit.js`. **Layer:** service.

**Purpose.** The append-only audit trail: one way to write an entry, one way to read recent entries, and a defensive wrapper for entries written on a failure path.

**Design rationale.** An append-only record is guaranteed by the code never containing an update or a delete for that table, so the entire write surface is this one small module. The alternative — a general logger, or direct SQL inserts at each call site — would make it a matter of review discipline to keep the trail append-only, and would let an audit failure crash the operation it was recording. Cost: callers must remember to record events; the module cannot enforce that every event is instrumented, and there is no schema-level trigger preventing an UPDATE if someone later writes one.

**Implementation.** `record` inserts `(actor, action, detail, created_at)` with an ISO timestamp; `list` returns the newest entries first, limited by `LIMIT`; `recordQuietly` wraps `record` in a try/catch that swallows failures, so recording a refusal can never replace the refusal the caller receives. There is deliberately no update or delete statement anywhere in the module.

**Interface.** `record(actor: string, action: string, detail = ''): void`; `list(limit = 200): AuditEntry[]`; `recordQuietly(actor: string, action: string, detail = ''): void`.

**Depends on / must never do.** Depends on `db`. It must never be called from a rule module, must never update or delete a row, and must never let its own failure change the outcome of the operation being audited (hence `recordQuietly`).

**Tests.** Not directly unit-tested. `api.test.js C5` proves a refused vote appears in the trail with its reason; `A2`/`A3` rely on quiet recording on the authentication failure path. The content of `form.created`, `option.updated`, `user.created` and similar entries is not asserted by any test.

---

## 3.13 `services/authService`

**Path:** `app/server/src/services/authService.js`. **Layer:** service.

**Purpose.** Two-step sign-in (password, then an SMS one-time code), server-side sessions, sign-out, and the caller's own account details.

**Design rationale.** Sign-in is the only flow where the system talks to an external service, so it belongs in a service that can hold the two-step state machine and the transaction that consumes a challenge. The alternative — JWTs — keeps no session table but makes revocation a key-management problem; the chosen opaque-token-in-a-table design makes "sign this user out now" a row delete, at the cost of one indexed read per request. The phone is treated as the second factor because the customer asked for phone verification, and the response never returns the table's clear code.

**Implementation.** `requestOtp` looks the user up and deliberately returns the same 401 for an unknown username and a bad password, so it is not an account-enumeration oracle. It refuses a locked account (403), increments `failed_attempts` on a bad password and resets it on a good one, mints a challenge id (`newToken`) and a six-digit code, stores `hashOtp(code)` with a five-minute expiry, and then sends the code through `sendOtp`. If the transport fails it throws a 502 `sms_failed` and writes the attempt to the audit trail rather than pretending delivery; the challenge row remains. The mock transport is the only mode in which the response includes `devCode`. `verifyOtp` checks the challenge exists, is unconsumed and is unexpired, compares the keyed digest with `safeEqual`, and on a wrong code burns the challenge and increments the failure counter. On success it consumes the challenge and inserts a session token (30-minute expiry) in one transaction. `userForToken` joins the token to the user and deletes the row when it has expired. `logout` deletes the session. `me` returns the account with a masked phone number.

**Interface.**
- `async requestOtp(username: string, password: string): Promise<{ challengeId: string, sentTo: string, expiresAt: ISO string, devCode?: string }>` — throws `AppError` 400 `missing_fields`, 401 `invalid_credentials`, 403 `account_locked`, 502 `sms_failed`
- `verifyOtp(challengeId: string, code: string): { token: string, user: { username, name, role } }` — throws 400 `missing_fields`, 401 `unknown_challenge` / `challenge_used` / `challenge_expired` / `invalid_otp`
- `userForToken(token: string | null): (user row & { expires_at }) | null`
- `logout(token: string): { ok: true }`
- `me(username: string): { username, name, role, phone: masked }` — throws 404 `user_not_found`

**Depends on / must never do.** Depends on `db`, `config`, `crypto`, `sms/index`, `services/audit` and `errors`. It must never return a full phone number, a plaintext or stored OTP digest, or a session token for anyone but the user who just verified; it must never decide authorisation for a specific form.

**Tests.** `api.test.js A1`–`A6` cover the two steps: masked number and delivered code, identical answer for unknown user and wrong password, a wrong code burning the challenge, no token meaning no access (with the middleware), the hashed storage, and the flow still verifying with the right code. `A7`–`A10` use the flow for provisioned accounts. **`POST /api/auth/logout` and `GET /api/auth/me` have no automated test**, and `logout`/`me` are therefore untested functions (the browser script clicks Sign out, which calls logout, but that is not part of the suite).

---

## 3.14 `services/formService`

**Path:** `app/server/src/services/formService.js`. **Layer:** service.

**Purpose.** Reads for voters, and the administrator's form/option/account operations: create, edit, delete, open, close, provision users, live counts, and the shared form-detail shape.

**Design rationale.** Form reading and form administration are deliberately one module because they share the shape function, the option list and the roll counts — splitting them would duplicate the `FormView`/`AdminDetail` construction that the countdown depends on. The alternative, letting the routes perform the reads and writes, would put validation, transaction boundaries and audit calls in the HTTP layer. The cost is visible: this is the largest service and it contains rules that the domain layer does not own (title and label validation, the transition table, the live-window guard, account validation) because those rules are inseparable from the rows they guard — the architecture chapter admits this as the layer's residual exception rather than pretending the split is absolute.

**Implementation.** `shape` is the one place `remainingMs` and `phase` are computed, using `timeRemaining` so the displayed countdown and the ballot decision share a rule. `createForm` validates title and window, inserts a draft inside a transaction, enrols every existing user on the roll, audits and returns the admin detail. `updateForm` refuses a closed form, re-validates the window, and — for an open form — refuses any change that would stop it accepting ballots now (`window_would_stop_voting` if the new open is in the future or the new close is not in the future); shortening to a future instant is allowed. Options are writable only while the form is `draft`; `addOption` also refuses a duplicate label, while `updateOption` does not check for duplicates. `setStatus` only permits `draft → open` and `open → closed`, requires at least two options to open, and writes `form.open`/`form.closed` audit actions. `deleteForm` refuses when ballots exist. `createUser` validates username, name, phone and role, refuses a taken username or phone, creates the account with a temporary password, enrols it on every non-closed form's roll, audits, and returns the temporary password once. `listUsers` returns all accounts with full phone numbers in `id` order. `adminDetail` computes the invariant `ballots <= votersVoted`; `liveCounts` decrypts the form's ballots and returns per-option counts.

**Interface.**
- `listForms(now?: number): FormView[]`
- `getForm(username: string, formId: number | string, now?: number): FormDetail` — throws 404 `form_not_found`, 403 `not_eligible`
- `createForm(admin, { title, note?, opensAt, closesAt }, now?): AdminDetail` — throws 400 `invalid_title` / `invalid_dates`
- `updateForm(admin, formId, { title?, note?, opensAt?, closesAt? }, now?): AdminDetail` — throws 400 `invalid_title` / `invalid_dates`, 404 `form_not_found`, 409 `form_closed` / `window_would_stop_voting`
- `deleteForm(admin, formId): { ok: true, deletedId: number }` — throws 404, 409 `form_has_ballots`
- `createUser(admin, { username, name, phone, role = 'voter' }): { id, username, name, role, tempPassword, enrolledOn }` — throws 400 `invalid_username` / `invalid_name` / `invalid_phone` / `invalid_role`, 409 `username_taken` / `phone_taken`
- `listUsers(): { id, username, name, phone, role }[]`
- `addOption(admin, formId, { label, detail }, now?): AdminDetail` — throws 400 `invalid_label`, 404, 409 `options_locked` / `duplicate_option`
- `updateOption(admin, optionId, { label?, detail? }, now?): AdminDetail` — throws 400 `invalid_label`, 404 `option_not_found`, 409 `options_locked`
- `deleteOption(admin, optionId, now?): AdminDetail` — throws 404 `option_not_found`, 409 `options_locked`
- `setStatus(admin, formId, target: 'open' | 'closed', now?): AdminDetail` — throws 404, 409 `invalid_transition` / `not_enough_options`
- `adminDetail(formId, now?): AdminDetail` — throws 404
- `liveCounts(formId, now?): LiveCount` — throws 404

**Depends on / must never do.** Depends on `db`, `crypto` (temporary password hashing and ballot decryption for live counts), `domain/window`, `services/audit` and `errors`. It must never bypass the domain window rule when reporting `remainingMs` or deciding whether an edit is allowed, must never write a ballot (that is `voteService`), and must never return a ballot's option to a non-administrator path.

**Tests.** Most of it is covered through HTTP: `api.test.js B1`/`B2` (list and detail), `D1` (create, add options, open), `D2` (edit window), `F2` (options frozen), `F3` (closed form not editable), `F4`/`F5` (delete refused with ballots, allowed without), `F6` (two options needed to open), `F8` (live-window guard), `A7`–`A10` (provisioning), `E3` (live counts), `C1`/`C2`/`C6` (the roll and `blockedBy` seen by voters). **Not covered by any test:** `listUsers` (its route is untested), `updateOption`, `deleteOption`, the `open → closed` branch of `setStatus`, and the `GET /api/admin/forms/:id` route that exposes `adminDetail` directly.

---

## 3.15 `services/voteService`

**Path:** `app/server/src/services/voteService.js`. **Layer:** service.

**Purpose.** Cast one ballot inside one transaction, and answer a receipt lookup.

**Design rationale.** This is the module where the four rules — window, eligibility, option membership, single use — meet the two writes they must control; keeping it small and dedicated means the atomic unit is easy to audit. The alternative, distributing the checks between the route and the repository or trusting a client-side guard, would make the single-vote rule depend on the HTTP path taken. Cost: the module must fetch everything it needs inside the transaction, so it performs several reads that other modules could have cached; correctness was chosen over a shorter transaction.

**Implementation.** `castBallot` validates the ids, then runs the whole decision in `inTransaction`: read the form, apply `canAcceptVotes`, read the voter and the roll, apply `checkEligibility`, read this form's options, apply `checkOption`, encrypt `{ optionId, label }`, insert the ballot with `voterHash(voter.username, formId)`, stamp `roll.voted_at`, write the `vote.accepted` audit entry, and return the receipt, timestamp and form title. Any throw rolls back both writes; the outer catch then writes a `vote.refused` audit entry with the reason code through `recordQuietly` (after the rollback, so the entry survives) and rethrows the original `AppError`. `checkReceipt` looks up the receipt, normalises case, and returns only whether it was recorded, its form title and its time — never the option.

**Interface.** `castBallot(user: { id, username }, formId: number | string, optionId: number | string, now?: number): { receipt: string, castAt: ISO string, formTitle: string }` — throws 400 `missing_fields` / `option_not_in_form`, 403 `not_eligible`, 404 `form_not_found`, 409 `form_not_open` / `voting_not_started` / `voting_ended` / `not_eligible` / `already_voted`. `checkReceipt(code: string): ReceiptLookup`.

**Depends on / must never do.** Depends on `db`, `crypto`, `domain/window`, `domain/eligibility`, `services/audit` and `errors`. It must never accept a ballot outside `inTransaction`, never store the option in clear, never store the username or user id on the ballot, and never let the receipt reveal the choice.

**Tests.** `api.test.js C1` (receipt returned and the right consumed), `C2` (second ballot refused), `C3` (ciphertext, no user id), `C4` (receipt lookup without the choice), `C5` (refusal audited), `C6` (two simultaneous requests yield exactly one ballot), `D3`/`D4` (refused at/was before the window), `E3` (a refused non-admin read is not this path). The audit-entry write for an accepted ballot is exercised but its detail is not asserted.

---

## 3.16 `services/reportService`

**Path:** `app/server/src/services/reportService.js`. **Layer:** service.

**Purpose.** The published result set for a closed form, and the administrator's audit-trail read.

**Design rationale.** Published results and the audit read are both "read a record that already exists"; keeping them together leaves the write paths in their own services. The alternative considered in design was to fold results into the administration service, which would have put the tally behind an administrator guard; the customer's rule that live counts are administrator-only while closed results are publishable to any signed-in user is expressed by keeping this module separate from `liveCounts`. Cost: it decrypts every ballot on each read and audits the view, so a results read is not free.

**Implementation.** `results` refuses any form whose status is not `closed` (for every role), reads options and ballot ciphertext, decrypts each ballot, passes the plaintext choices to `tally`, and computes turnout and an invariant (`total + undecryptable + failures <= voted`) rather than trusting the write path. Undecryptable ballots are counted, not dropped. `auditTrail` reads the audit table through `audit.list`, defaulting to 200 rows and capping at 500.

**Interface.** `results(user: { username }, formId: number | string): ResultSet` — throws 404 `form_not_found`, 403 `results_not_published`. `auditTrail(limit = 200): AuditEntry[]`. It also re-exports `audit` (`export { audit }`), which **no module imports**; the re-export is dead interface and could be removed.

**Depends on / must never do.** Depends on `db`, `crypto`, `domain/tally`, `services/audit` and `errors`. It must never return a running count for an open form, must never return a ballot's plaintext or a voter identifier, and must never be the path an administrator uses to see live counts (that is `formService.liveCounts`).

**Tests.** `api.test.js E1` (a voter refused while open), `E2` (an administrator refused while open — the same endpoint for every role), `E3` (live counts stay on the administrator endpoint), `E4` (a closed form's rows, totals and invariant). `auditTrail` is covered by `C5`.

---

## 3.17 `routes/auth`

**Path:** `app/server/src/routes/auth.js`. **Layer:** HTTP boundary.

**Purpose.** The four authentication endpoints, wired to `authService` and the bearer guard.

**Design rationale.** The router is a translation table: parse the fields it needs, call one service function, pass errors on. Keeping the HTTP shape here is what lets `authService` stay Express-free. The alternative — handlers with logic — would duplicate validation and make the service harder to test through anything but HTTP. Cost: the request fields are read positionally (`username`, `password`, …) rather than validated by a schema; missing fields surface as the service's `missing_fields` error.

**Implementation.** `POST /request-otp` is `async` and awaits the service; `POST /verify` is synchronous; `POST /logout` and `GET /me` are behind `requireAuth`. All handlers pass unknown errors to `next`, where `index.js` maps them.

**Interface.** HTTP surface (full details in the API reference): `POST /api/auth/request-otp` → 200 `{ challengeId, sentTo, expiresAt, devCode? }`; `POST /api/auth/verify` → 200 `{ token, user }`; `POST /api/auth/logout` (auth) → 200 `{ ok: true }`; `GET /api/auth/me` (auth) → 200 `{ user: { username, name, role, phone } }`. Exports the default router; mounts nothing else.

**Depends on / must never do.** Depends on `express`, `services/authService` and `middleware/auth`. It must never contain a credential comparison, a session lookup, or a response shape assembled from several services; it must never touch the database or crypto directly.

**Tests.** `api.test.js A1`–`A6` cover `request-otp` and `verify` through this router; the `signIn` helper uses both in every other test. **No test calls `POST /api/auth/logout` or `GET /api/auth/me`.**

---

## 3.18 `routes/forms`

**Path:** `app/server/src/routes/forms.js`. **Layer:** HTTP boundary.

**Purpose.** The voter-facing form routes, the ballot route, and the deliberately public receipt router.

**Design rationale.** The form and vote routes are separated from the administration router because they have a different guard (`requireAuth`, not administrator) and a different audience. The receipt lookup lives here but is exported as a separate router mounted at `/api/receipt`, because it deliberately has no guard: a voter must be able to check a receipt after their session has expired, and the lookup reveals nothing about the choice. The alternative — putting the receipt under the authenticated forms router — would have made a receipt unverifiable exactly when a voter most wants to verify it (after signing out). Cost: one unauthenticated endpoint on the public surface, which returns only a boolean and metadata.

**Implementation.** `GET /` returns every form with phase and `remainingMs`; `GET /:id` returns `FormDetail` for the signed-in user; `POST /:id/vote` reads `optionId` from the body and returns 201 with the receipt. `receiptRouter.get('/:code')` calls `checkReceipt`.

**Interface.** HTTP surface: `GET /api/forms` → 200 `{ forms: FormView[] }`; `GET /api/forms/:id` → 200 `FormDetail`; `POST /api/forms/:id/vote` → 201 `{ receipt, castAt, formTitle }`; `GET /api/receipt/:code` (unauthenticated) → 200 `ReceiptLookup`. Exports the default router and the named `receiptRouter`.

**Depends on / must never do.** Depends on `express`, `middleware/auth`, `services/formService` and `services/voteService`. It must never decide eligibility or window state, never read the database, and never add authentication to the receipt router without a design change (the public lookup is intentional).

**Tests.** `api.test.js B1` (list), `B2` (detail), `C1`–`C6` (vote), `C4` (receipt, including an unknown code), `D3`/`D4` (refused votes), `A4` (401 without a token on the list route). All four routes are exercised.

---

## 3.19 `routes/admin`

**Path:** `app/server/src/routes/admin.js`. **Layer:** HTTP boundary.

**Purpose.** The administrator's HTTP surface: form and option CRUD, session transitions, live counts, account provisioning, and the audit trail.

**Design rationale.** Every route here is administrator-only, and the guard is mounted on the router (`r.use(requireAuth, requireAdmin)`) rather than repeated on each handler, so a route added later cannot ship unguarded — the file says so in a comment next to the mount. The alternative — per-route guards — relies on every future author remembering. Cost: the router cannot host a public administrative endpoint; that is the point, and any future exception would have to be mounted outside this router.

**Implementation.** Twelve handlers map directly to `formService` functions and one to `reportService`; all use `try/catch` with `next(e)`, and the three creation routes return 201. `GET /forms/:id/live` is the only place a pre-close per-option count is available, which is what keeps the results endpoint closed-only. `GET /audit` passes `req.query.limit` to `auditTrail`. `GET /users` returns every account; `POST /users` provisions one.

**Interface.** HTTP surface: `GET /api/admin/forms/:id` → 200 `AdminDetail`; `POST /api/admin/forms` → 201 `AdminDetail`; `PATCH /api/admin/forms/:id` → 200 `AdminDetail`; `DELETE /api/admin/forms/:id` → 200 `{ ok, deletedId }`; `POST /api/admin/forms/:id/options` → 201 `AdminDetail`; `PATCH /api/admin/options/:id` → 200 `AdminDetail`; `DELETE /api/admin/options/:id` → 200 `AdminDetail`; `POST /api/admin/forms/:id/open` → 200 `AdminDetail`; `POST /api/admin/forms/:id/close` → 200 `AdminDetail`; `GET /api/admin/forms/:id/live` → 200 `LiveCount`; `GET /api/admin/users` → 200 `{ users: { id, username, name, phone, role }[] }`; `POST /api/admin/users` → 201 `{ id, username, name, role, tempPassword, enrolledOn }`; `GET /api/admin/audit?limit` → 200 `{ entries: AuditEntry[] }`. All require an administrator.

**Depends on / must never do.** Depends on `express`, `middleware/auth`, `services/formService` and `services/reportService`. It must never decide a rule, read the database, or be reachable by a voter; it must never be mounted without its guard.

**Tests.** Covered by `api.test.js` `D1` (create, options, open), `D2` (edit window), `F1` (voter refused), `F2`–`F6` (guards), `F8` (window guard), `A7`–`A10` (provisioning POST), `E3` (live counts), `C5` (audit), `C6`/`D1`/`F5` (delete). **Routes with no automated test: `GET /api/admin/forms/:id`, `PATCH /api/admin/options/:id`, `DELETE /api/admin/options/:id`, `POST /api/admin/forms/:id/close`, and `GET /api/admin/users`.** The corresponding service functions are listed in §3.14.

---

## 3.20 `index`

**Path:** `app/server/src/index.js`. **Layer:** composition root and HTTP boundary.

**Purpose.** Builds the Express application — JSON parsing, the routers, the results route, the built client's static files, the 404 and the error handler — and boots it with a database.

**Design rationale.** Separating `createApp()` from `boot()` is what lets the API tests build the app against an in-memory database without opening a port from an import side effect. The alternative — a module that starts listening when imported — would force every test to fight the server it did not ask for. Cost: the composition root also holds the SPA fallback and the error serialisation, so a change in response formatting is a change in this file rather than in a module of its own.

**Implementation.** `createApp` installs `express.json()`, `GET /api/health`, the three routers, the public receipt router, `GET /api/results/:id` behind `requireAuth`, static hosting of `WEB_DIR` and an SPA fallback when `app/web/dist/index.html` exists, a JSON 404 for anything unmatched, and the error middleware: `AppError` becomes its status with `{ error, message }`, a body-parse failure becomes 400 `bad_json`, anything else is logged and becomes 500 `internal_error`. `boot` opens the database, seeds it when empty, creates the app and listens. The `if (process.argv[1] …)` guard runs `boot()` only when the file is executed directly.

**Interface.** `createApp(): express.Express`; `boot(): http.Server`. `boot` is exported but imported by no other module — it is the entry point, reached only through the file's execution guard.

**Depends on / must never do.** Depends on `node:fs`, `node:path`, `express`, `config`, `db`, `errors`, all three routers, `services/reportService` and `middleware/auth`. It must never contain a business rule; the results route only forwards to `reportService`. It must never expose the API under the static fallback (the fallback skips `/api/` paths).

**Tests.** `api.test.js` builds the app through `createApp()` in its setup and exercises the routers and the `AppError` mapping through every test. **No test covers `GET /api/health`, the 404 JSON, the `bad_json` and `internal_error` branches, the static/SPA fallback, or `boot()`.**

---

## 3.21 `api` (client)

**Path:** `app/web/src/api.js`. **Layer:** client HTTP access.

**Purpose.** The only module in the client that speaks HTTP: one request wrapper, the bearer token, and one method per endpoint.

**Design rationale.** All token handling and error parsing live in one place, so no view has to know how the token is attached or how an error is shaped. The alternative — `fetch` in every view — would duplicate the `Authorization` header and produce two different error formats. The token is kept in a module variable rather than `localStorage` on purpose: a token in storage survives the tab and is readable by any script on the origin, which is a bad trade for staying signed in across a reload. Cost: a reload signs the user out, and the shell must say so rather than showing an empty page.

**Implementation.** `request` adds `content-type: application/json` only when there is a body, adds `Bearer <token>` when a token exists, parses the JSON body if any, clears the token and calls the registered handler on a 401 when a token was sent, and throws an `Error` carrying `.code` (the server's `error` string) and `.status`. The exported `api` object is one method per endpoint; `getToken` exists but no view calls it, and neither `api.me` nor `api.updateOption` is called by any view — see §3.30.

**Interface.**
- `setToken(value: string | null): void`; `getToken(): string | null`; `clearToken(): void`; `setUnauthorizedHandler(fn: () => void): void`
- `api.requestOtp(username, password)`, `api.verify(challengeId, code)`, `api.logout()`, `api.me()` — response shapes as in the API reference
- `api.listForms()`, `api.getForm(id)`, `api.vote(id, optionId)`, `api.receipt(code)`, `api.results(id)`
- `api.adminDetail(id)`, `api.createForm(payload)`, `api.updateForm(id, payload)`, `api.deleteForm(id)`, `api.addOption(id, payload)`, `api.updateOption(id, payload)`, `api.deleteOption(id)`, `api.openForm(id)`, `api.closeForm(id)`, `api.live(id)`, `api.audit(limit = 100)`
- Every method returns a `Promise` of the parsed response and rejects with `Error & { code?: string, status?: number }`

**Depends on / must never do.** Depends on the browser's `fetch`; no Vue import, no DOM access. It must never persist the token, never render anything, and never decide what a response means beyond transport-level error handling.

**Tests.** No automated test. `scripts/ui-check.js` exercises every method the views use (sign-in, list, detail, vote, receipt, results, administration, live counts, audit) against the running client, and the run's screenshots in `app/server/docs/screenshots/` are the evidence that it rendered. `api.me`, `api.updateOption` and `getToken` are not called by any view and therefore not exercised even there.

---

## 3.22 `datetime` (client)

**Path:** `app/web/src/datetime.js`. **Layer:** client utility.

**Purpose.** Converts between the API's ISO-8601 UTC strings and the `datetime-local` inputs, formats dates in a pinned locale, and splits milliseconds into countdown parts.

**Design rationale.** Two conversions are needed at the window editor, one formatting style is needed on three screens, and the countdown needs one splitter; writing them once prevents the classic date bug where one view constructs a `datetime-local` value with the wrong offset. The locale is pinned to `en-GB` rather than left to the host so screenshots and the report are English regardless of the machine. Reusing the first implementation's helpers is what made this a five-minute module rather than a debugging task. Cost: a hard-coded locale means a future localised client would need this module changed, and `describeRelative` was carried over but is not used by the rebuilt screens.

**Implementation.** `toLocalInput` formats a date's local year/month/day/hour/minute for an `<input type="datetime-local">`; `fromLocalInput` parses one back and returns an ISO string (or `null`); `defaultWindow` returns a seven-day window in input form for the create form; `formatDateTime` renders `dd Mon yyyy, hh:mm` and `—` for an empty value; `formatWindow` joins two with `→`; `describeRelative` produces `in 3 days` / `2 hours ago`; `phaseBadge` maps an API phase to a label and a CSS tone; `splitRemaining` returns `{ days, hours, minutes, seconds }`.

**Interface.** `toLocalInput(iso: string): string`; `fromLocalInput(value: string): string | null`; `defaultWindow(): { opensAt: string, closesAt: string }`; `formatDateTime(iso: string): string`; `formatWindow(opensAt: string, closesAt: string): string`; `describeRelative(iso: string, now?: number): string`; `phaseBadge(phase: string): { text: string, tone: 'draft' | 'open' | 'closed' }`; `splitRemaining(ms: number): { days, hours, minutes, seconds }`.

**Depends on / must never do.** Imports nothing. It must never call the API, hold state, or read the host locale for output. `formatDateTime` is exported but imported by no other module (it is used internally by `formatWindow`), and `describeRelative` is imported by nothing at all — see §3.30.

**Tests.** No automated test. The window editor (`AdminView`) exercises both conversions through `scripts/ui-check.js`, and the countdown exercises `splitRemaining`; screenshots `03-vote-countdown.png` and `07-admin-window-editor.png` from that run record their output. No test asserts the timezone handling or the two conversions directly.

---

## 3.23 `App.vue`

**Path:** `app/web/src/App.vue`. **Layer:** client shell.

**Purpose.** The application shell: session state, which screen is showing, sign-out, and the session-ended message.

**Design rationale.** One component owns the signed-in user and the current view so that no child view needs a store or a router. The alternative — `vue-router` plus a state store — would add two dependencies and two concepts for four screens and one linear flow; the architecture chapter records that choice. Cost: there are no deep links and a reload returns to the sign-in screen; that is acceptable for a single-purpose client whose only navigation is three tabs.

**Implementation.** It holds `user`, `view` (`vote`, `results`, `admin`) and `flash`; LoginView emits `signed-in`, at which point the token is stored through `api.setToken` and the vote view is selected. Sign-out calls the API (ignoring failure), clears the token and the user. `onMounted` registers the unauthorized handler, which clears the user and shows "Your session has ended". The Administration tab is rendered only for `user.role === 'admin'`.

**Interface.** No props and no emits. Template contract: `LoginView @signed-in="signedIn"` receives `{ token, user }`; the other three views take no props; the shell renders one of them by `view`; the sign-out button is always present when signed in.

**Depends on / must never do.** Depends on `vue`, `api.js` and the four views. It must never call an endpoint directly (only through `api`), never persist a token, and never show the Administration tab to a non-administrator.

**Tests.** No automated test. The browser run's screenshots `01-login.png` to `09-admin-audit.png` all come through this component, since every screen is rendered inside the shell.

---

## 3.24 `components/Countdown.vue`

**Path:** `app/web/src/components/Countdown.vue`. **Layer:** client component.

**Purpose.** Displays a live countdown to the next boundary, and tells its parent when the displayed time reaches zero.

**Design rationale.** The countdown is a display of a decision already made on the server; isolating it in a component keeps the once-per-second timer out of the voting view and makes the rule explicit — the component never decides that voting has stopped, it only renders what it was given and emits when the display reaches zero so the parent can re-read the server's answer. The alternative — a server-push timer (SSE or WebSocket) — would keep every client in exact sync at the cost of a second protocol and server load for a value that changes once per second. Cost: the displayed time can drift from the server until the next read, which is why the component re-synchronises its target on every new `remainingMs` and why the server re-checks the window on every ballot.

**Implementation.** It copies `remainingMs` into a local `left`, sets a target instant, and ticks every second; when the value reaches zero it emits `finished` exactly once until the prop changes. A watcher on `remainingMs` re-synchronises the target and re-arms the emit. The caption and the "ended" style follow the `phase` prop, and the numbers come from `splitRemaining`.

**Interface.** Props: `remainingMs: Number` (default `0`), `phase: String` (default `'open'`). Emits: `finished` (no payload), once per zero transition. No slots.

**Depends on / must never do.** Depends on `vue` and `datetime`. It must never call the API, never decide `canVote`, and never mutate its props — the parent owns the reload and the server owns the rule.

**Tests.** No automated test. `scripts/ui-check.js` waits for the "Voting closes in" caption on the voting screen, which proves the component rendered, and the run's `03-vote-countdown.png` records it; nothing asserts the ticking or the `finished` emission.

---

## 3.25 `views/LoginView.vue`

**Path:** `app/web/src/views/LoginView.vue`. **Layer:** client view.

**Purpose.** The two-step sign-in screen: credentials, then the one-time code.

**Design rationale.** The two steps are one view with a local `challenge` state rather than two screens, because losing the challenge id between screens would force it into a store; keeping it in the component means a "Start over" is a state reset. The masked number and the expiry are shown so a user knows where the code went without the full number being echoed. In the mock transport only, the code is displayed on screen so the demo can proceed; the comment says a real transport never returns it. The alternative — a separate administrator login page — was rejected in design because the administrator is a role on the same account.

**Implementation.** Step 1 calls `api.requestOtp` and stores the returned challenge, clearing the password from the component; step 2 calls `api.verify` and emits `{ token, user }`. Errors from either call are shown as the server's message. `restart` returns to step 1. Inputs have `id`s used by the browser script (`#u`, `#p`, `#c`).

**Interface.** Emits `signed-in({ token: string, user: { username, name, role } })`. No props. No slots.

**Depends on / must never do.** Depends on `vue` and `api`. It must never store a token itself, never print a full phone number, and never assume the second step succeeded without the server's token.

**Tests.** No automated test. `scripts/ui-check.js` completes both sign-in steps for a voter and for an administrator; the run's screenshots `01-login.png` and `02-one-time-code.png` record the two states. No test covers the error branch or a real SMS transport.

---

## 3.26 `views/VoteView.vue`

**Path:** `app/web/src/views/VoteView.vue`. **Layer:** client view.

**Purpose.** The voting screen: list the forms, show the selected form with its countdown and options, cast one ballot, show the receipt, and look up a receipt.

**Design rationale.** The list comes before the form because several forms can be open at once (CR-1); selecting one loads its detail. The receipt card and the receipt lookup live on the same screen because a voter's two questions — "was it recorded?" and "what is my code?" — belong together, and the lookup works without a session. The alternative, a separate receipt screen, was rejected in the simplified-interface design. Cost: this is the largest of the voter views and it mixes the vote flow with the lookup utility.

**Implementation.** `loadForms` fetches the list, selects the first form (or keeps the current selection), and loads its detail; `pick` switches forms and clears the receipt. The countdown is rendered with the server's `remainingMs` and `phase`, and its `finished` event re-reads the forms so the server's answer replaces the client's assumption. `submit` posts the chosen option, shows the receipt in a green card, and re-reads the detail; on an error it shows the message and re-reads anyway. `checkReceipt` calls the public receipt lookup with the typed code.

**Interface.** No props, no emits. Internal state only; it is rendered by `App.vue` and uses `api` and `Countdown`.

**Depends on / must never do.** Depends on `vue`, `api`, `Countdown` and `datetime`. It must never decide that a ballot is acceptable — `detail.canVote` comes from the server — and must never show a receipt before the server returns one. It must not persist the receipt anywhere; the user copies it.

**Tests.** No automated test. `scripts/ui-check.js` signs in, waits for the countdown, selects the first radio, casts a ballot, waits for "Ballot recorded", and later opens Results; the run's screenshots `03-vote-countdown.png` and `04-receipt.png` record the two screens. The receipt lookup card is not exercised.

---

## 3.27 `views/ResultsView.vue`

**Path:** `app/web/src/views/ResultsView.vue`. **Layer:** client view.

**Purpose.** Shows the published tally of closed forms for any signed-in user.

**Design rationale.** The screen can be shown to a voter only because the server refuses to publish anything for an open form; the view filters the form list to `closed` for display and lets the endpoint enforce the rule again. The alternative — showing live counts here — is exactly the influence channel the customer ruled out; the administration screen has its own live endpoint. Cost: a voter sees an empty screen until at least one form has closed.

**Implementation.** On mount it lists forms, selects the first closed one and loads the result set; picking another closed form reloads it. It renders the tallies as a table with share bars, plus turnout and an invariant line that prints `consistent` or `INCONSISTENT`, and the number of unreadable ballots when they exist.

**Interface.** No props, no emits. Rendered by `App.vue`; uses `api` and `datetime`.

**Depends on / must never do.** Depends on `vue`, `api` and `datetime`. It must never call the administration endpoints, and it must never try to display a count for an open form — the endpoint would refuse it.

**Tests.** No automated test. `scripts/ui-check.js` opens Results as a voter and waits for "Closed forms"; the run's `05-results.png` records the screen. No test checks the empty-state path or the invariant display.

---

## 3.28 `views/AdminView.vue`

**Path:** `app/web/src/views/AdminView.vue`. **Layer:** client view.

**Purpose.** The administration screen: create and list forms, edit title/note/window, add and remove options, open and close a form, delete a form, read live counts, and read the audit trail.

**Design rationale.** The screen is one view because all of these actions operate on the same selected form and reload the same detail; splitting it into a form-editor page and an audit page would have introduced navigation for no gain. The window editor is deliberately not free: the view says in place that a live form refuses changes that would stop it accepting ballots, and it relies on the server's `window_would_stop_voting` refusal rather than trying to reproduce the rule. Cost: this is by far the largest client component, and it is a single file with many responsibilities — acceptable because every action is a thin call through `api`.

**Implementation.** Form list and detail loading; a create card using `defaultWindow`; a window editor using `toLocalInput`/`fromLocalInput`; option add and remove (remove asks `window.confirm`); open/close/delete buttons with confirmations for the destructive ones; a "Read now" button for live counts; an audit table loaded on mount and after each change. `saveForm`, `createForm`, `addOption`, `removeOption`, `openForm`, `closeForm`, `deleteForm` and `loadLive` each call one `api` method and refresh the lists.

**Interface.** No props, no emits. Rendered by `App.vue` only when the user is an administrator. It uses `api` and `datetime`.

**Depends on / must never do.** Depends on `vue`, `api` and `datetime`. It must never be reachable by a voter (the shell does not render it, and the server guards every route), never re-implement the window rule, and never show a ballot's choice. Note that it does **not** expose option editing or account provisioning even though the API has both: `api.updateOption` is unused, and there is no users screen at all.

**Tests.** No automated test. `scripts/ui-check.js` signs in as the administrator, opens Administration, reads the window editor, reads live counts and scrolls the audit trail; the run's screenshots `06-admin-forms.png`, `07-admin-window-editor.png`, `08-admin-live-count.png` and `09-admin-audit.png` record those states. The create/delete/close actions and the option controls are not exercised.

---

## 3.29 `style`

**Path:** `app/web/src/style.css`. **Layer:** client presentation.

**Purpose.** The single global stylesheet: design tokens, layout, and the visual language of cards, tables, badges and the countdown.

**Design rationale.** One stylesheet with CSS custom properties keeps the palette and spacing in one place for a six-screen application. The alternative — scoped styles per component, or a CSS framework dependency — would either duplicate the tokens across files or add a dependency and a build-class vocabulary for a small UI. Cost: the class names are global, so two components can collide by accident, and there is no per-component isolation.

**Implementation.** `:root` defines the colour, radius and spacing variables; the rest is plain CSS organised by region (top bar, cards, controls, choices, feedback, badges, countdown, table, bars). Values are deliberately simple and accessible in contrast, and the countdown uses tabular numerals so the digits do not jitter. No JavaScript and no imports.

**Interface.** No functions. The contract is the set of global class names used by the templates (`.wrap`, `.card`, `.choice`, `.note`, `.badge`, `.countdown`, `.clock`, `.field`, `.row`, `.spread`, `.bar`, `.tab`, …) and the CSS custom properties.

**Depends on / must never do.** Depends on nothing. It must never contain behaviour, and it must never use a selector that assumes one screen's DOM outside that screen's subtree.

**Tests.** No automated test. The screenshots in `app/server/docs/screenshots/` are the only visual check — they record the styling but assert nothing about it; no test asserts styling.

---

## 3.30 `main.js` (client entry; not on the original module list)

**Path:** `app/web/src/main.js`. **Layer:** client entry point.

**Purpose.** Creates the Vue application, mounts it on `#app`, and imports the global stylesheet.

**Design rationale.** The entry is kept to three imports and one mount call so that everything else can be imported and reasoned about as a normal module; the alternative — registering global components, plugins or a router here — would make the entry a configuration file the tests cannot exercise. This file was not in the brief's module list but exists in the tree, so it is documented here rather than left undocumented.

**Implementation.** `import { createApp } from 'vue'; import App from './App.vue'; import './style.css'; createApp(App).mount('#app');` — no plugins, no global state, no router.

**Interface.** No exports. The contract with `index.html` is the `#app` element; the contract with the build is the module graph entry `src/main.js`.

**Depends on / must never do.** Depends on `vue`, `App.vue` and `style.css`. It must never contain application logic, endpoint calls or global mutable state.

**Tests.** No automated test. `scripts/ui-check.js` proves the entry mounted by finding the sign-in screen (`01-login.png`); a build failure would surface at `npm run build`.

---

## 3.31 Gaps found while writing this document

These are recorded rather than smoothed over, because a module document that hides them is less useful than one that does not.

**Exported but unused.** `getToken` in `web/src/api.js`; `api.me` and `api.updateOption` on the exported `api` object (no view calls either — the corresponding endpoints are `GET /api/auth/me` and `PATCH /api/admin/options/:id`); `describeRelative` in `web/src/datetime.js`; `formatDateTime` in `web/src/datetime.js` is exported but only used inside that file; `isTestMode` in `sms/textbelt.js` is exported but only used inside that file; `sendMessage` in `sms/index.js` is exported but only called by `sendOtp` in the same file; `captured`/`resetCaptured` in `sms/index.js` have no production caller (they are test hooks); `closeDb` in `db.js` has no production caller (test teardown only); `boot` in `index.js` is exported but imported by nobody (reached only through the file's execution guard); `audit` is re-exported from `services/reportService.js` and imported by nobody; and `PHASE` in `domain/window.js` has no importer outside the module and the domain tests. Some of these are deliberate seams (test hooks, entry point); the client ones (`getToken`, `api.me`, `api.updateOption`, `describeRelative`) are simply dead interface and should be removed or wired up.

**Routes with no automated test.** `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/health`, `GET /api/admin/forms/:id`, `PATCH /api/admin/options/:id`, `DELETE /api/admin/options/:id`, `POST /api/admin/forms/:id/close`, and `GET /api/admin/users`. Correspondingly untested functions: `authService.logout`, `authService.me`, `formService.listUsers`, `formService.updateOption`, `formService.deleteOption`, and the `closed` branch of `formService.setStatus`. The HTTP behaviours of `index.js` other than the router dispatch — 404, `bad_json`, `internal_error`, static/SPA fallback and `boot` — are also untested.

**No client tests.** No file under `app/web/src` has an automated test. The browser script `server/scripts/ui-check.js` is the only executable evidence: its run produced the screenshots in `app/server/docs/screenshots/`, which evidence rendering rather than assertions. The script also asserts against screen text ("Voting closes in", "Closed forms", "Administration", "Total ballots"), so a copy change breaks it, and its header comment names `app/docs/screenshots` as the output directory while the code writes `app/server/docs/screenshots` — a stale comment, not a bug in the run.

**Broken references.** `app/server/package.json` defines `"sms:live": "node scripts/sms-live-check.js"`, and `sms/textbelt.js` and `sms.contract.test.js` mention the same script, but `app/server/scripts/sms-live-check.js` does not exist. Either restore the script or remove the claim and the npm entry.

**Data path that leaves the server unmasked.** `GET /api/admin/users` (via `formService.listUsers`) returns full phone numbers. Every other response masks them. This is defensible — the administrator provisions accounts — but it is the one place a full number leaves the process, and the architecture chapter's masking statement should be read as applying to voter-facing responses.

**Temporary passwords.** `formService.createUser` generates the temporary password with `Math.random` (eight base-36 characters) rather than a cryptographic source, returns it once in the response, and no endpoint changes a password. The account therefore keeps a weak, non-rotating credential until the database is edited. This should be replaced with `crypto.randomBytes` and a password-change endpoint before the system is used for anything but a demonstration.
