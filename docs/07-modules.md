# 07 — Module documentation: the delivered implementation

| | |
|---|---|
| Document | A5 — the module documentation: every module of the delivered implementation, its purpose, its interface and the boundary it sits behind |
| Version | 1.0 — delivered with prototype `v0.1.0` |
| Status | **Delivered.** Describes the tree under `src/server/src/`; `TST-38` Check A classifies every file in it into exactly one of the eight parts. |
| Prepared by | `dv-impl`, implementation (development group) |
| Prepared for | `ca`, `dv-verify`, the module review, and the report |
| Input | `docs/07-software-specification.md` §4 (the eight parts and their forbidden behaviour); `docs/04-architecture.md` §2.2–§2.3 (the permitted-edge table); `ADR-001` … `ADR-012` |
| Date | 1 December 2026 |

The four deliverable questions this document answers, per `process/prompts/dv-impl.md`: what each module
is for, why it is separate, what its interface is, and what it must never do.

---

## 1. The delivered layout

The eight parts of `docs/04-architecture.md` §2.2 are realised under the server package root:

| Part | Delivered location | Files |
|---|---|---|
| HTTP edge | `src/server/src/web/` | `catalogue.js`, `request-shapes.js`, `request-context.js`, `bind-operation.js`, `emit-result.js`, `create-app.js` |
| Views | `src/server/src/views/` | `views.js` |
| Identity and sign-in state | `src/server/src/identity/` | `operations.js`, `requester.js`, `identity.js` |
| Application services | `src/server/src/services/` | `result.js`, `requester-policy.js`, `forms.js`, `balloting.js`, `counts.js`, `accounts.js` |
| Domain | `src/server/src/model/domain/` | `refusals.js`, `phase.js`, `masked-phone.js`, `ballot.js` |
| Persistence | `src/server/src/model/persistence/` | `schema.js`, `database.js`, `repositories.js`, `sqlite-errors.js`, `retry.js` |
| Ports and adapters | `src/server/src/ports/`, `src/server/src/adapters/` | `ports.js`; `clock.js`, `random.js`, `delivery.js`, `credential-verifier.js` |
| Composition root | `src/server/src/composition/`, `src/server/src/main.js` | `config.js`, `create-system.js`, `provision.js`, `provision-administrator.js`; `main.js` |

**One deviation from `docs/07` §4's provisional locations, with the reason.** The document wrote the
part locations as `src/web/`, `src/views/` and so on. The delivered root is one level deeper —
`src/server/src/web/`, … — because the deliverable is a self-contained server package (`CR-14` makes
Express a declared runtime dependency, so the package root holds `package.json`, `package-lock.json`
and the installed dependencies) and the source tree is inside it. The part boundaries, their names and
their permitted edges are unchanged; `TST-38` Check A's part map recognises exactly this layout, and
the checked root is `src/server/src`.

**The browser client is not one of the eight parts.** It is the separate artefact the UX design and
`docs/04` §2.6 describe, delivered in `src/client/` (plain HTML, CSS and JavaScript, no framework and no
build step). It is deliberately outside the checked server root, so `TST-38` Check A still classifies
only the eight server parts. The edge serves it as **transport-level static file delivery**, not as an
operation: the lookup lives in `web/client-assets.js`, the bytes are written by the one terminal
emitter, and it is registered as terminal middleware rather than as an Express route. §13 states the
arrangement and what it cost the checks.

**`package.json` (at `src/server/`)**: `"type": "module"`, `engines.node >= 24`, one declared runtime
dependency (`express`, pinned exactly to `5.3.0`), and three scripts: `start` (`node src/main.js`),
`provision-administrator` (`node src/composition/provision-administrator.js`), `test`
(`node --test ../../tests`).

---

## 2. The module map

`Depends on` lists the project modules a module imports; same-part imports are included so a reader can
see each part's internal shape. The permitted cross-part edges are `docs/04-architecture.md` §2.3 and are
checked by `TST-38` Check A.

| Module (delivered path) | Layer | Depends on |
|---|---|---|
| `model/domain/refusals.js` | domain | — |
| `model/domain/phase.js` | domain | — |
| `model/domain/masked-phone.js` | domain | — |
| `model/domain/ballot.js` | domain | — |
| `model/domain/phone-number.js` | domain | — |
| `model/domain/delivery-settings.js` | domain | — |
| `model/persistence/schema.js` | persistence | — |
| `model/persistence/migrate-phone-numbers.js` | persistence | domain (`phone-number.js`) |
| `model/persistence/sqlite-errors.js` | persistence | — |
| `model/persistence/repositories.js` | persistence | `sqlite-errors.js` |
| `model/persistence/database.js` | persistence | `schema.js`, `repositories.js`, `sqlite-errors.js` |
| `model/persistence/retry.js` | persistence | `sqlite-errors.js` |
| `identity/operations.js` | identity | — |
| `identity/requester.js` | identity | — |
| `identity/identity.js` | identity | `operations.js`, `requester.js`, domain (`masked-phone.js`), persistence (`retry.js`) |
| `services/result.js` | services | — |
| `services/requester-policy.js` | services | identity (`requester.js`) |
| `services/forms.js` | services | identity (`operations.js`), domain (`phase.js`), persistence (`retry.js`), same-part (`result.js`, `requester-policy.js`) |
| `services/balloting.js` | services | identity (`operations.js`), domain (`ballot.js`, `phase.js`), persistence (`retry.js`), same-part |
| `services/counts.js` | services | identity (`operations.js`), domain (`phase.js`), same-part |
| `services/accounts.js` | services | identity (`operations.js`), domain (`masked-phone.js`), persistence (`retry.js`), same-part |
| `services/delivery-settings.js` | services | identity (`operations.js`), domain (`delivery-settings.js`), persistence (`retry.js`), same-part |
| `views/views.js` | views | — |
| `web/catalogue.js` | edge | identity (`operations.js`), Express is not imported here |
| `web/request-shapes.js` | edge | — |
| `web/request-context.js` | edge | — |
| `web/bind-operation.js` | edge | `request-shapes.js` |
| `web/emit-result.js` | edge | `request-context.js`, `request-shapes.js` |
| `web/create-app.js` | edge | `express`; same-part (`catalogue.js`, `bind-operation.js`, `emit-result.js`, `request-context.js`, `client-assets.js`) |
| `ports/ports.js` | ports-adapters | — |
| `adapters/clock.js` | ports-adapters | `ports.js` |
| `adapters/random.js` | ports-adapters | `ports.js` |
| `adapters/delivery.js` | ports-adapters | `ports.js` |
| `adapters/credential-verifier.js` | ports-adapters | — |
| `composition/config.js` | composition | `ports.js` |
| `composition/create-system.js` | composition | every other part |
| `composition/provision.js` | composition | persistence, `adapters/credential-verifier.js` |
| `composition/provision-administrator.js` | composition | same-part (`config.js`, `provision.js`) |
| `composition/version.js` | composition | Node built-ins only (reads `package.json`) |
| `main.js` | composition | `composition/create-system.js`, `composition/version.js` |

---

## 3. Domain (`src/server/src/model/domain/`)

### `refusals.js`

| | |
|---|---|
| Purpose | The refusal-code vocabulary and the one mint/verify capability (ADR-006). |
| Design rationale | Refusals are values, not exceptions; the only way to create one is to mint it, and the mint is distributed only to the rule parts. A separate module because the vocabulary and the provenance token are one asset: a second home for either would let a part invent a code or forge a refusal. |
| Implementation | The sixteen codes of `docs/02-specification.md` §3.0, frozen. `createRefusalCapability()` returns `{mint, verify}` closed over a private `WeakSet`: a minted refusal is frozen and remembered; `verify` reports membership; a copy or rebuild loses provenance. `mint` throws on an unknown code or a missing operation identity, so no seventeenth code can reach a response. A refusal may additionally carry the opaque `sessionRef` of a started sign-in whose delivery failed (operation 2 keeps the session so the administrator can re-issue). |
| Interface | `REFUSAL_CODES`, `isRefusalCode(value)`, `createRefusalCapability() → {mint({code, operation, sessionRef?}), verify(value)}`. |
| Depends on / must never do | Imports nothing. Must never create a code not in the register, accept a value as a refusal without provenance, or expose the mint through the capability object it hands the edge. |
| Tests | `tests/unit/domain.test.js` (vocabulary, mint/verify, forged copy rejected, two capabilities independent, session-carrying refusal). The fabricated-refusal fault is exercised over HTTP in `tests/unit/http-boundary.test.js`. |

### `phase.js`

| | |
|---|---|
| Purpose | The one phase function: not-yet-open, open, closed (FR-15/16/17/21). |
| Design rationale | The phase depends on the sampled instant, so it cannot be a stored value or a schema constraint (ADR-008). One pure function used by every operation that decides a phase means the cast, the view, the option change and the closing-time change cannot disagree. |
| Implementation | `phaseOf(opensAt, closesAt, now)` compares the two stored instants with the operation's one sampled instant: before opening `not_open`; at or after closing `closed`; otherwise `open`. The comparison order makes a closing instant at or before the opening instant a form that never opens (G-6, no rule invented). `remainingInterval` clamps at zero, which is the only value satisfying both AC-16.3 and AC-16.4. |
| Interface | `PHASE`, `phaseOf(opensAt, closesAt, now)`, `remainingInterval(closesAt, now)`. |
| Depends on / must never do | Imports nothing; never reads a clock; never stores or caches a phase. |
| Tests | `tests/unit/domain.test.js`; phases at the boundaries over HTTP in `tests/unit/http-interface.test.js`. |

### `masked-phone.js`

| | |
|---|---|
| Purpose | The masked-phone value type — the only phone representation a rule part may return (FR-33, ADR-007). |
| Design rationale | Masking must have one home. Putting it in the view would let a second operation build a view model with the full number; a domain value type that cannot be constructed outside the module and cannot be converted back makes the safe return the only return. |
| Implementation | A private-field class not exported; `maskPhoneNumber(text)` is the only constructor. The mask keeps the last two characters visible when the text is at least six characters, and masks shorter text entirely; `toString()` yields the masked text. No phone-number format is assumed (G-11). |
| Interface | `maskPhoneNumber(phoneNumber) → masked value` (serialisable only through `String()`). |
| Depends on / must never do | Imports nothing; never stores the full text on the value; never offers a method that recovers it. |
| Tests | `tests/unit/domain.test.js`; the interface assertion that no full number crosses is in `tests/unit/http-interface.test.js` and the release test in `tests/unit/http-boundary.test.js`. |

### `ballot.js`

| | |
|---|---|
| Purpose | The ballot validation rule and its order: `invalid_option` before `multiple_options` (FR-3/4). |
| Design rationale | The two refusals come from one rule and must keep the specification's order; a separate pure decision keeps the cast operation's transaction free of validation logic and makes the order unit-testable. |
| Implementation | `decideBallot(optionRefs, formOptions)`: no option or any option not of the form → `invalid_option`; more than one distinct option → `multiple_options`; otherwise accepted with the one option reference to store. The same option named twice is one option (no requirement defines the duplicate case; this reading refuses nothing a voter could intend). |
| Interface | `BALLOT_DECISION`, `decideBallot(optionRefs, formOptions) → {decision, optionRef?}`. |
| Depends on / must never do | Imports nothing; never writes, never reads the store, never decides the phase or the account. |
| Tests | `tests/unit/http-interface.test.js` (invalid, foreign, multiple, accepted over HTTP); the decision has no direct unit test — recorded as not covered directly. |

---

## 4. Persistence (`src/server/src/model/persistence/`)

### `schema.js`

| | |
|---|---|
| Purpose | The database schema, exactly as `docs/05-data-model.md` §3 defines it. |
| Design rationale | The schema is the second line of defence: the FR-36 unique key decides the single-ballot rule, the composite foreign key makes a cross-form option unrepresentable, the restrict rules keep a ballot-bearing form immortal, and the triggers make three record types permanent. As data, not application logic, those rules survive every later query. |
| Implementation | Eight tables. `recorded_ballot` and `account_right` are `WITHOUT ROWID` (no implicit insertion-order ordinal); the other six are ordinary tables. Append-only triggers on the ballot, the FR-36 record and the audit event refuse `UPDATE` and `DELETE` with a named message. `sign_in` carries the S-14 `CHECK`; `audit_event` carries the closed event-kind set and the rule that `code_value` exists only for the two simulated code-recording events. No time, sequence, count, phase or rowid on the two privacy-critical records. |
| Interface | `SCHEMA_STATEMENTS` (one ordered list, executed at open). |
| Depends on / must never do | Imports nothing. Must never add a column the data model forbids; a migration that would is a decision change (data model §5.4), not a routine change. |
| Tests | `tests/unit/persistence-schema.test.js` (records, `WITHOUT ROWID` set, column lists, no rowid, no forbidden columns, triggers, constraints); `tests/unit/persistence-transactions.test.js` (restrict rule fact, durability). |

### `sqlite-errors.js`

| | |
|---|---|
| Purpose | Translate the SQLite driver's failures into the three facts the layers may act on: contention, a unique rejection, a foreign-key rejection — and everything else is a defect. |
| Design rationale | The store may not decide what an error *means*. A shared classification keeps every repository mapping the same fact the same way, and keeps a driver quirk in one place (the immediate-FK rejection arrives as the constraint-trigger extended code, distinguished by its message). |
| Implementation | `StoreContentionError`; `isContention`, `isUniqueRejection`, `isForeignKeyRejection`, `classifyStoreError`. Errors whose shape is not the driver's are left untouched. |
| Interface | The four exported functions and the error class. |
| Depends on / must never do | Imports nothing; never maps an error to a refusal code. |
| Tests | `tests/unit/persistence-transactions.test.js` (contention class, typed outcomes), `tests/unit/persistence-schema.test.js` (unique/foreign-key facts). |

### `repositories.js`

| | |
|---|---|
| Purpose | Every SQL statement the delivered system executes, in one place. |
| Design rationale | One module for all statements makes the data model's absences reviewable: a reader can see there is no read of the FR-36 record on the cast path, no stored phase and no count table. It reports facts, never meanings, so the mapping to refusal codes stays in the rule parts. |
| Implementation | Repository groups for forms/options, accounts, ballots, the FR-36 record, sign-ins and audit events. Typed outcomes: `accountRight.insert` → `inserted`/`duplicate`/`reference_missing` (the duplicate is the deciding step of the single-ballot rule, ADR-003); `account.insert` → `phone_taken` on the unique rejection; `form.delete` → `form_has_ballots` on the restrict rule; `ballot.insert` → `reference_missing`; `option.countByOption` is the aggregate every count is made from (no stored count exists). Also the administrator-identity read and the out-of-band provisioning write. |
| Interface | `createRepositories(connection) → {form, option, account, ballot, accountRight, signIn, auditEvent}`; `APPEND_ONLY_TABLES`. |
| Depends on / must never do | Driver access is confined to this part (`B-1a`); must never decide a rule, map to a refusal code, or expose a way to update/delete an append-only record. |
| Tests | `tests/unit/persistence-schema.test.js`, `tests/unit/persistence-transactions.test.js`, and every identity/HTTP test exercises the delivered read/write paths. |

### `database.js`

| | |
|---|---|
| Purpose | The store: one synchronous connection, the pragmas ADR-008 fixes, the schema at open, and the one transaction boundary. |
| Design rationale | One owner for the connection, the durability settings and `BEGIN IMMEDIATE` is what makes the transaction claims true rather than conventional. The callback-is-synchronous guard is the runtime expression of "no asynchronous suspension inside a transaction": the single-ballot guard depends on it. |
| Implementation | `node:sqlite`'s `DatabaseSync` on one file; `PRAGMA journal_mode = DELETE`, `synchronous = FULL`, `foreign_keys = ON`, `busy_timeout = 0`; schema statements applied at open (`IF NOT EXISTS`, so a restart reopens the same records). `runTransaction(callback)`: `BEGIN IMMEDIATE`, synchronous callback over the repository bundle, `COMMIT`; a throw rolls back and is classified; a thenable result is rejected as a defect. |
| Interface | `createStore({path}) → {path, repositories, runTransaction, close}`. |
| Depends on / must never do | Imports `node:sqlite` (the only part allowed to). Must never use the store clock, generate an identifier, open a second connection, or migrate a schema. |
| Tests | `tests/unit/persistence-transactions.test.js` (rollback, promise rejection, nested begin, journal mode, reopen durability); `tests/unit/http-boundary.test.js` (stop/start against the same file). |

### `retry.js`

| | |
|---|---|
| Purpose | The contention rule: restart the whole operation from its start (ADR-008). |
| Design rationale | A retry around only the transaction would resume with stale reads; the callback is the whole operation (identity resolution, clock sample, reads, transaction), so a retry re-decides everything. In the delivered single-process store contention cannot occur, so this exists because the decision requires the handling, and it is unit-tested directly. |
| Implementation | `runWithContentionRetry(attempt, {maxAttempts = 3})`: awaits the attempt; retries only on `StoreContentionError`; rethrows everything else immediately; throws the last contention after the bound. |
| Interface | `runWithContentionRetry(attempt, options?) → Promise<result>`. |
| Depends on / must never do | Imports `sqlite-errors.js`. Must never catch a non-contention failure. |
| Tests | `tests/unit/persistence-transactions.test.js`. |

---

## 5. Identity and sign-in state (`src/server/src/identity/`)

### `operations.js`

| | |
|---|---|
| Purpose | The fourteen operation identities, defined once. |
| Design rationale | A refusal carries its operation identity (ADR-006) and the edge's route catalogue needs the same names; defining them twice would let a refusal name an operation the route table does not have. It lives here because every rule part and the edge may import identity, while the edge may not import the domain, persistence or ports. |
| Implementation | One frozen object of fourteen string constants (kebab-case), used by identity, the services, the views' renderer keys and the edge catalogue. They are identifiers, not interface wording, and never shown to a person. |
| Interface | `OPERATION`. |
| Depends on / must never do | Imports nothing; must never carry wording or paths (paths belong to the edge catalogue). |
| Tests | Indirectly every HTTP test (an operation identity reaches the refusal/rendering path). |

### `requester.js`

| | |
|---|---|
| Purpose | The requester value: the resolved sign-in state of one request (ADR-002). |
| Design rationale | Every ordered refusal list begins with the entitlement state; a small four-value snapshot with no personal data is the shared vocabulary between identity and the services, and it keeps the account reference out of the request. |
| Implementation | `REQUESTER` kinds (`none`, `administrator`, `startedVoter`, `completedVoter`); `requesterFromSignIn(row)` maps one stored row, treating a started voter sign-in as not signed in for any operation that requires a completed one. |
| Interface | `REQUESTER`, `ANONYMOUS_REQUESTER`, `requesterFromSignIn(row)`. |
| Depends on / must never do | Imports nothing; must never read the store itself, and must never carry a name, phone number or credential. |
| Tests | `tests/unit/identity.test.js` (resolution of each kind). |

### `identity.js`

| | |
|---|---|
| Purpose | The four sign-in operations and the one read every other operation uses: `resolveRequester`. |
| Design rationale | The first condition of every refusal order and the mutable sign-in state need one owner; the one read means services never see a raw sign-in row. The identity part owns its operations' refusal orders because the specification's voter-sign-in lists begin with a condition only it can decide (`account_not_found`, the code checks). |
| Implementation | Administrator sign-in verifies the provisioned salted verifier and creates a completed administrator sign-in. Voter sign-in start looks the account up by exact phone text, generates a code, stores only its SHA-256 digest, delivers through the port, and writes the started sign-in plus its audit event in one transaction; a failed delivery keeps the started sign-in and returns `code_delivery_failed` carrying the session reference. Completion compares the digest in constant time, reports a recorded delivery failure first, consumes the code on success, and is an idempotent success on an already-completed sign-in. Re-issue is administrator-first, resolves the target account's single failed started sign-in, delivers, and writes the new digest plus the reissued/failed audit event. |
| Interface | `createIdentityService({store, random, delivery, mint, verifyCredential}) → {resolveRequester, signInAdministrator, startVoterSignIn, completeVoterSignIn, reissueSignInCode}`; results are the typed result shapes of `services/result.js`. |
| Depends on / must never do | Imports `node:crypto`, the domain masked-phone value, the persistence retry helper, and its own sibling modules. Must never import an adapter implementation or an application service; must never store a plaintext code; must never read a clock for expiry (there is none). |
| Tests | `tests/unit/identity.test.js` (all four operations, delivery failure, re-issue, idempotent completion, input-error targets); over HTTP in `tests/unit/http-interface.test.js` and `tests/unit/http-boundary.test.js`. |

---

## 6. Application services (`src/server/src/services/`)

Every service operation follows the same order — resolve the requester (snapshot binds the operation),
apply the specified ordered refusal list, sample the clock once where a phase is decided, one transaction
for a writing operation — and maps store facts to refusal codes. The cast path maps the FR-36 insert's
`duplicate` to `already_voted`; there is no read of that record anywhere.

### `result.js`

| | |
|---|---|
| Purpose | The operation result shapes: success, refusal (domain-minted), transport-level input error. |
| Design rationale | One shape agreed by the rule parts, the edge and the views; the emitter's provenance rule is written against `kind: 'refusal'`, so every producer must use it. |
| Implementation | `success(operation, view, sessionRef?)`; `inputError(operation, detail)`. A refusal is not built here: it comes from the mint capability. |
| Interface | the two functions. |
| Depends on / must never do | Imports nothing; must never mint a refusal. |
| Tests | Covered indirectly by every operation test. |

### `requester-policy.js`

| | |
|---|---|
| Purpose | The shared first-refusal mapping (ADR-002 choice 2): requester value + required subject kind → `not_administrator`, `not_signed_in` or null. |
| Design rationale | The first condition is identical across seven lists; one helper means a new operation supplies its requirement, not its own mapping. |
| Implementation | `REQUIRED` kinds `any`, `administrator`, `completedVoter`, `completedSignIn`; `firstRefusalFor` mints the first code through the injected mint. |
| Interface | `REQUIRED`, `firstRefusalFor({requester, required, operation, mint})`. |
| Depends on / must never do | Imports identity (`requester.js`). Must never decide any later condition. |
| Tests | Every ordered-refusal test in `tests/unit/http-interface.test.js`. |

### `forms.js`

| | |
|---|---|
| Purpose | Operations 5, 6, 9, 10, 11, 12: list, view, create, change options, change closing time, delete. |
| Design rationale | The form operations share the phase rule, the option-set replacement and the refusal order; one service per command keeps each order in one place and one transaction per writing command. |
| Implementation | Read operations sample one instant and read forms/options; writing operations open one `BEGIN IMMEDIATE` transaction, read the form inside it, apply the phase rule, write, and build the safe view from the same transaction's reads. Option references are minted fresh for a replacement; positions follow the request's order. A form at or past closing refuses both changes (`form_closed`); a form that has opened refuses an option change (`options_frozen`); delete counts ballots inside its transaction and maps the restrict rule's rejection to `form_has_ballots`. |
| Interface | `createFormService({store, clock, identity, mint, random}) → {listVotingForms, viewVotingForm, createVotingForm, changeVotingFormOptions, changeVotingFormClosingTime, deleteVotingForm}`. |
| Depends on / must never do | Imports identity, domain phase, persistence retry and same-part helpers. Must never write a response, read the requester's cookie, or store a phase. |
| Tests | `tests/unit/http-interface.test.js` (every operation, every refusal order), `tests/unit/persistence-*` (store side). |

### `balloting.js`

| | |
|---|---|
| Purpose | Operation 13: cast a ballot. |
| Design rationale | The single most rule-heavy writing operation: one observable order, one transaction, and the single-ballot decision by insert rejection (ADR-003). A separate module makes the cast order reviewable and keeps its no-pre-read property explicit. |
| Implementation | Resolves a completed voter sign-in first, samples the clock once, opens the transaction, reads the form and options, applies the phase, the ballot decision, then inserts the FR-36 record (mapping `duplicate` → `already_voted`, and rolling back with no ballot) and the ballot with a fresh random nonce. No read of the FR-36 record exists on the path. |
| Interface | `createBallotService({store, clock, identity, mint, random}) → {castBallot}`. |
| Depends on / must never do | Identity, domain ballot/phase, persistence retry, same-part helpers. Must never read the FR-36 record, take an account value from the request, store a time or order-bearing value on the ballot, or write only part of the cast. |
| Tests | `tests/unit/http-interface.test.js` (accepted, duplicate, order); `tests/unit/persistence-transactions.test.js` (typed duplicate, atomicity); `tests/unit/identity.test.js` for the sign-in precondition. |

### `counts.js`

| | |
|---|---|
| Purpose | Operations 7 and 8: live count and final count. |
| Design rationale | Both counts are one aggregate read; keeping them together guarantees they are the same producer and no view computes a count. |
| Implementation | Entitlement first (administrator, or any completed sign-in), then form existence, then the phase: live count outside the open phase succeeds with the phase and `count: null` (the G-9 reading — no refusal is invented); final count before closing is refused `final_count_not_available`; both then read the per-option aggregate from the recorded ballots. |
| Interface | `createCountService({store, clock, identity, mint}) → {viewLiveCount, viewFinalCount}`. |
| Depends on / must never do | Identity, domain phase, same-part helpers. Must never store a count or compute one in the view. |
| Tests | `tests/unit/http-interface.test.js` (live counts, final count before/after closing, audiences). |

### `accounts.js`

| | |
|---|---|
| Purpose | Operations 19 + 14: start and complete a voter registration (FR-31/32/33; CR-D30). |
| Design rationale | Account creation is the one write that touches personal data; one module keeps the name/one-phone shape and the masked return in one place. |
| Implementation | Administrator first, then one transaction inserts the account with a fresh opaque reference and one phone number; the unique rejection is mapped to `phone_taken`; the response carries the masked-phone value, never the stored text. |
| Interface | `createAccountService({store, identity, mint, random}) → {createVoterAccount}`. |
| Depends on / must never do | Identity, domain masked-phone, persistence retry, same-part helpers. Must never return the full phone number, store a second personal value, or expose an account reference. |
| Tests | `tests/unit/http-interface.test.js` (creation, masked value, `phone_taken`), `tests/unit/persistence-schema.test.js` (exact-text uniqueness). |

---

## 7. Views (`src/server/src/views/`)

### `views.js`

| | |
|---|---|
| Purpose | The one place a typed result becomes an HTTP status and a body: status map, per-operation field whitelists, the mode-gated sign-in-code field. |
| Design rationale | Representation belongs to one part: putting a status or a field in a handler or a service would repeat the rule per operation. The release and simulated serialisers are two explicit tables, so the release one has no sign-in-code member to forget to omit (ADR-007). |
| Implementation | `STATUS_BY_REFUSAL` maps the sixteen codes to their statuses; success is 200, or 201 for the three creating operations. Each success renderer names its wire fields explicitly (a whitelist, never a spread of an internal object); instants are serialised to ISO-8601 UTC; a phone number is serialised only from the masked value with `String()`. Refusals render as `{refusal: code}`; transport input errors as `{error: {kind: "input_error", detail}}`. An unknown result kind or operation renders nothing, which the emitter turns into a fault. |
| Interface | `createSimulatedViews()`, `createReleaseViews()` → `{render(result) → {status, body, sessionRef?} | undefined}`; `statusForRefusal(code)`. |
| Depends on / must never do | Imports nothing project-specific (nor a Node built-in). Must never decide who may see a count or whether a ballot is accepted, read the store, receive a full phone number, or serialise the sign-in code in the release composition. |
| Tests | `tests/unit/http-interface.test.js` (shapes, masked numbers, statuses), `tests/unit/http-boundary.test.js` (release composition has no code field; no full phone number crosses). |

---

## 8. HTTP edge (`src/server/src/web/`)

The edge is transport only: no business rule, no refusal decision, no phase or entitlement check, no data
access, no transaction, no second routing mechanism. It is the only part that imports Express.

### `catalogue.js`

| | |
|---|---|
| Purpose | The one route table: one descriptor per documented operation. |
| Design rationale | One data table is the contract between `docs/08-api.md`, the binder and the route manifest; a route cannot exist outside it. |
| Implementation | Fourteen frozen descriptors: operation identity, HTTP method, path, request-shape key and the `{part, action}` the binder calls. |
| Interface | `OPERATION_CATALOGUE`. |
| Depends on / must never do | Imports identity's `OPERATION` (an edge→identity edge is permitted). Must never contain a rule, a handler or a second route. |
| Tests | `tests/unit/http-boundary.test.js` (manifest equals catalogue; Express routes equal catalogue). |

### `request-shapes.js`

| | |
|---|---|
| Purpose | Validate the documented request shape and produce the typed operation input; report a transport input error for anything else. |
| Design rationale | Request-shape validation is transport work and must not become a refusal. One parser table per catalogue request means the documented shape and the validated shape are the same list. |
| Implementation | One parser per request key; required JSON object bodies; text validated (non-empty, bounded) but never normalised; instants accepted only as ISO-8601 UTC text and converted to epoch milliseconds; arrays validated element by element. `TransportInputError` carries a field token. |
| Interface | `parseRequest(requestKey, context)`, `TransportInputError`. |
| Depends on / must never do | Imports nothing. Must never apply entitlement, phase, business validation or the ordered refusals. |
| Tests | `tests/unit/http-interface.test.js` (input errors are 400, not refusals; malformed body; bad instant). |

### `request-context.js`

| | |
|---|---|
| Purpose | Read the one opaque sign-in reference from the cookie and build the plain per-request context. |
| Design rationale | The edge must pass the opaque reference and never a subject (ADR-002). Cookie rules are transport, so the parser and the cookie value live here; the header itself is written only by the emitter. |
| Implementation | `parseCookies`, `readSessionReference`; a request-context middleware sets `request.election = {sessionRef}`. The `Set-Cookie` value is `election_session=<ref>; HttpOnly; SameSite=Lax; Path=/`, a session cookie with no expiry (ADR-010). |
| Interface | `SESSION_COOKIE_NAME`, `parseCookies`, `readSessionReference`, `requestContext` middleware, `sessionCookieHeader`. |
| Depends on / must never do | Imports nothing. Must never interpret the reference, resolve a subject, or write a response. |
| Tests | `tests/unit/http-interface.test.js` (cookie attributes, session continuity across operations). |

### `bind-operation.js`

| | |
|---|---|
| Purpose | The MVC controller role: one Express handler per catalogue entry, and the route manifest. |
| Design rationale | A single binder means the controller work exists once and every route is registered the same way; the manifest is the evidence the route table and the catalogue are one list. The handler writes no response, so the emitter is the only writer (ADR-006). |
| Implementation | `bindOperation(descriptor)` resolves the target operation at build time (a missing operation throws), returns an async handler that parses the request shape, calls exactly one operation, places the result on the request context and calls `next()`. Each binding appends `{operation, method, path}` to the manifest. |
| Interface | `createBinder({operations}) → {bindOperation(descriptor), manifest}`. |
| Depends on / must never do | Same-part `request-shapes.js`. Must never write a response, choose a status, or call more than one operation. |
| Tests | `tests/unit/http-boundary.test.js` (manifest, one route per operation). |

### `emit-result.js`

| | |
|---|---|
| Purpose | The single terminal emitter: the only module that writes a response, and the only place a refusal's provenance is verified. |
| Design rationale | One emission path plus a verify-only capability is what makes B-1b behavioural rather than structural: the edge cannot fabricate a refusal, because an unminted one becomes a fault instead of a body (ADR-006). |
| Implementation | `createResultEmitter({views, verifyRefusal})` reads the result from the request context; a `kind: 'refusal'` result must verify or it becomes a 500 fault; the views render the result; the emitter sets the session cookie if the result carries one, then writes status and JSON. Also provides the terminal not-found handler (404 transport) and the error-handling middleware: transport input errors and body-parser errors become 400 `input_error`, anything else a generic 500 `fault` (never a refusal path). |
| Interface | `createResultEmitter`, `createNotFoundHandler`, `createErrorHandler`. |
| Depends on / must never do | Same-part `request-context.js`, `request-shapes.js`. Must never be reached to produce a specified refusal, and no other module may write a header or a body. |
| Tests | `tests/unit/http-boundary.test.js` (fabricated refusal → fault; minted refusal verified; unknown render → fault), every HTTP test (emission). |

### `create-app.js`

| | |
|---|---|
| Purpose | The Express application factory: one application, transport middleware, the binder's routes, the terminal handlers. |
| Design rationale | Owning Express in one factory is B-2: the composition root never imports Express, no layer below knows HTTP, and there is no second HTTP surface. Taking operations/views/verify as arguments keeps the edge importing no service, view or adapter module. |
| Implementation | Creates the application, disables `x-powered-by`, installs the JSON body parser and request-context middleware, registers one route per catalogue descriptor through the binder, then the emitter, the client static-file middleware, the not-found handler and the error-handling middleware. Returns `{app, manifest, catalogue, client}`: the manifest serves the structural check, the catalogue serves the platform check, and `client.version` is the build version substituted into the served document. The live Express 5 router is enumerable as `app.router.stack`. |
| Interface | `createApp({operations, views, verifyRefusal, clientAssets?}) → {app, manifest, catalogue, client}`. `operations` is a record keyed by the catalogue's `invoke.part` (`identity`, `forms`, `balloting`, `counts`, `accounts`); each part object has the catalogue's `invoke.action` functions. `views` is `{render(result)}`; `verifyRefusal` is the verify-only half of the composition root's `createRefusalCapability()` pair. `clientAssets` defaults to the delivered `src/client/` tree (see `client-assets.js`). `manifest` is the binder's list of `{operation, method, path}`; `catalogue` is `OPERATION_CATALOGUE`. The live Express 5 router is enumerable as `app.router.stack` (route layers carry `route.path` and `route.methods`). |
| Depends on / must never do | `express` and same-part modules. Must never decide a rule, import a lower part, or register a route outside the binder. |
| Tests | `tests/unit/http-boundary.test.js` (manifest, Express route enumeration, fabricated-refusal fault), `tests/unit/http-interface.test.js` (all operations answered over HTTP), and the browser walkthrough recorded in the implementation log (client served, route table unchanged). |

### `client-assets.js`

| | |
|---|---|
| Purpose | Resolve a GET/HEAD request that no operation answered to the browser client's static files in `src/client/`, reading them and substituting the build version into the served document. |
| Design rationale | `docs/04` §2.6 and `docs/07` §4 give the edge "static files for a later browser client"; this is that delivery. It is a separate module because it is transport work with no rule in it, and it deliberately does no writing: the single terminal emitter writes the bytes, so the single-emission rule (ADR-006) survives the client's arrival. The client lives outside `src/server/src`, so Check A still classifies only the eight parts. |
| Implementation | Maps `/` to `index.html` and other paths to `.html`/`.css`/`.js` files under the resolved client root; rejects traversal, unknown extensions and missing files by returning nothing (the edge then answers its transport 404); substitutes the version placeholder in the document with the version the composition root read from the package manifest. A missing client directory is not a start-up error — the recorded negative runs copy the server tree without the client and must still start. |
| Interface | `createClientAssets({clientRoot?, version?}) → {version, lookup(requestUrl) → undefined | {status, contentType, cacheControl, body}}`. |
| Depends on / must never do | Node built-ins only. Must never write a response, add a route, decide a rule, or import Express. |
| Tests | The browser walkthrough recorded in the implementation log (document, CSS, JS, MIME types, version substitution, 404 for an unknown asset); `check-a-boundary.mjs` (classification and import edges); `tst-37` (the route table stays exactly the documented operations, now nineteen). |

---

## 9. Ports and adapters (`src/server/src/ports/`, `src/server/src/adapters/`)

### `ports.js`

| | |
|---|---|
| Purpose | The four port contracts (clock, random source, delivery, credential verifier) and the delivery-mode/outcome enums. |
| Design rationale | The test arrangements of ADR-009 exist because the rule parts receive an object behind a port: a controllable clock or a failing delivery adapter is bound at composition and never reachable through the interface. |
| Implementation | The contracts are documented in the module header; the exported data is the delivery mode and outcome enums (the audit record and the response boundary both name the route) and the binding names. |
| Interface | `DELIVERY_MODE`, `DELIVERY_OUTCOME`, `CLOCK_BINDING`, `RANDOM_BINDING`. |
| Depends on / must never do | Imports nothing. Must never implement a port or name a test control in an interface form. |
| Tests | Covered through the adapters' tests. |

### `adapters/clock.js`

| | |
|---|---|
| Purpose | The system clock (release) and the controllable clock (test). |
| Design rationale | The only source of "now"; the domain never reads a clock and the store's time is never used (ADR-008). The controllable adapter is the ADR-009 arrangement 1 binding. |
| Implementation | `createSystemClock()` → `{kind: 'system', now()}`; `createControllableClock(initial)` → `{kind: 'controllable', now, set, advance, read}` with integer-instant validation. |
| Interface | the two factories. |
| Depends on / must never do | `ports.js`. Must never be selectable through an operation. |
| Tests | `tests/unit/adapters.test.js`; clock control in `tests/unit/http-interface.test.js` / `http-boundary.test.js`. |

### `adapters/random.js`

| | |
|---|---|
| Purpose | The random source: opaque references, ballot nonces and sign-in codes. |
| Design rationale | Every identifier is 128 random bits from the platform generator, and the ballot nonce must not be derived from anything (ADR-004); the adapter asserts its own output shape so a broken source fails loudly. |
| Implementation | `crypto.randomBytes(16)` → 32 lower-case hex for references/nonces; six decimal digits per code; shape assertion. |
| Interface | `createRandomSource() → {kind, opaqueRef, ballotNonce, signInCode}`. |
| Depends on / must never do | `node:crypto`, `ports.js`. Must never use a counter, a time or a derived value. |
| Tests | `tests/unit/adapters.test.js`. |

### `adapters/delivery.js`

| | |
|---|---|
| Purpose | The delivery bindings: simulated, deterministic-failure (test), release (with injectable transport), and the transports. |
| Design rationale | The simulated/release split is the FR-23/FR-26 boundary; the release adapter returns no plaintext code, so no release response can carry one (ADR-007). The failing adapter is the ADR-009 arrangement 3 and is never in the release configuration. The transport injection makes the release request checkable offline (AC-26.2) and keeps the network effect out of the rule parts. |
| Implementation | Simulated: succeeds, returns the code as `displayCode`, route `simulated`. Failing: attempts counter, configurable failing attempts, optional delegate (fails, then succeeds); route `simulated` (the test composition is pre-release). Release: builds the service's documented message-creation request (form-encoded `To`/`From`/`Body`, HTTP Basic), returns only the outcome and route; provider/transport failures are `failed` outcomes. Recording transport (`{status}`) and HTTP transport (`fetch`), the latter with no retries. |
| Interface | `createSimulatedDelivery()`, `createFailingDelivery({failAttempts, delegate, mode})`, `createReleaseDelivery({transport, accountSid, authToken, fromNumber, messageTemplate, endpoint})`, `createRecordingTransport({status})`, `createHttpTransport()`. |
| Depends on / must never do | `ports.js`. Must never name a test control in an interface form, never return a code from the release binding, and never leak the phone number into a record beyond the delivery target. |
| Tests | `tests/unit/adapters.test.js` (all bindings and the documented request), `tests/unit/http-boundary.test.js` (release composition over HTTP, failing/re-issue recovery over HTTP). |

### `adapters/credential-verifier.js`

| | |
|---|---|
| Purpose | The salted, slow credential verifier for the administrator secret (ADR-012). |
| Design rationale | The plaintext secret is never stored; a fast hash of a person-chosen secret would be a store of a guessable value. The verifier's construction is the adapter's choice inside the port. |
| Implementation | scrypt (`N=16384, r=8, p=1`, 16-byte salt, 64-byte key), stored as `scrypt$<saltHex>$<keyHex>`; constant-time comparison; malformed/absent verifier verifies nothing. |
| Interface | `createCredentialVerifier(secret) → stored verifier`; `verifyCredential(secret, stored) → boolean`. |
| Depends on / must never do | `node:crypto`. Must never store or log the secret. |
| Tests | `tests/unit/adapters.test.js`; the full sign-in path in `tests/unit/identity.test.js` and over HTTP. |

---

## 10. Composition root (`src/server/src/composition/`, `main.js`)

### `config.js`

| | |
|---|---|
| Purpose | Load the environment configuration with development defaults that are obviously not production. |
| Design rationale | No secret or credential in source; the release composition must fail at start if its settings are missing rather than silently using simulated delivery. |
| Implementation | Development defaults `data/election.sqlite`, `127.0.0.1`, port 3000, simulated delivery; release requires the four text-message settings and a message template containing `{code}`; invalid delivery mode or port is a start-time error. |
| Interface | `loadConfig(environment?) → frozen config`; `DEVELOPMENT_DEFAULTS`. |
| Depends on / must never do | `ports.js`. Must never contain a secret, a default secret or a fallback from release to simulated. |
| Tests | Covered indirectly by every HTTP test (config passed directly) and by the start-command check recorded in the implementation log. |

### `create-system.js`

| | |
|---|---|
| Purpose | The composition root: build the store, adapters, identity, services, views and edge, distribute the refusal capability, choose release or test, and start/stop the server. |
| Design rationale | This is where the one mint/verify pair is created and split (mint to the rule parts, verify to the edge) and where the adapters are chosen — the test arrangements are bindings here and nowhere else (ADR-009). The root does not import Express; it calls the edge factory and `app.listen` (ADR-005). |
| Implementation | Optional bindings for store, clock, random, delivery and credential verification; otherwise the release adapters are selected from the configuration. Returns the app, the route manifest and catalogue, the operations, the store, the binding record (`clock`, `random`, `delivery`, `views`) and `start`/`stop`; `stop` closes the listener and the store it owns. |
| Interface | `createSystem(bindings?) → {app, manifest, catalogue, operations, store, config, bindings, start, stop}`. |
| Depends on / must never do | Every other part (the root is allowed to). Must never decide an operation, write a response, or import Express. |
| Tests | `tests/unit/http-boundary.test.js` (bindings, start/stop, stop/start durability); every HTTP test builds through it. |

### `provision.js`

| | |
|---|---|
| Purpose | The out-of-band administrator provisioning step: write the salted verifier of the chosen secret into the one administrator identity row (ADR-012). |
| Design rationale | Provisioning is an operator action, not an interface operation; keeping it a function in the composition root means no route can reach it. |
| Implementation | Opens the store if the caller did not supply one, creates the verifier, writes it in one transaction, closes the store it opened; returns the store path. Re-running replaces the verifier. |
| Interface | `provisionAdministrator({storePath, secret, store?}) → {storePath, administratorKey}`. |
| Depends on / must never do | Persistence, credential-verifier adapter. Must never be reachable through the interface or print the secret. |
| Tests | Every HTTP test provisions through it; the delivered command is checked in the implementation log. |

### `provision-administrator.js`

| | |
|---|---|
| Purpose | The `npm run provision-administrator` entry. |
| Design rationale | The operator's setup step needs a documented command; a separate entry keeps it out of the server start path. |
| Implementation | Reads `ELECTION_ADMINISTRATOR_SECRET` and the configuration, provisions, prints the store path (never the secret), exits non-zero on failure. |
| Interface | process entry; no exports. |
| Depends on / must never do | `config.js`, `provision.js`. Must never print or store the secret. |
| Tests | The delivered command was run in the implementation-log check; not covered by the automated suite. |

### `main.js`

| | |
|---|---|
| Purpose | The documented start command: build the system from the environment, serve it, handle termination. |
| Design rationale | The process lifecycle is composition-root work; it adds nothing to the rules. It prints the release operating condition (FR-22 under a monotonic clock, T-17) so a release operator cannot start the system without seeing the limitation. |
| Implementation | `createSystem()`, `start()`, logs the build version, the browser client address, the API address, the store and the delivery mode; under the release composition prints the monotonic-clock condition; `SIGINT`/`SIGTERM` stop the system and exit. |
| Interface | process entry; no exports. |
| Depends on / must never do | `composition/create-system.js`, `composition/version.js`. Must never import Express or any lower part. |
| Tests | The documented command was run and answered requests in the implementation-log check; `TST-37` (verifier) is the platform check for it. |

### `version.js`

| | |
|---|---|
| Purpose | Read the delivered build's version from `src/server/package.json` — one source for the start-up line and the browser footer. |
| Design rationale | `VERSIONS.md` requires the running system to answer "which build am I looking at" and the package manifest's `version` to equal the tag. One reader means the printed version and the client footer cannot disagree. |
| Implementation | Synchronous read of `../../package.json` relative to the module; returns `unknown` rather than throwing if the manifest is unreadable, so a broken manifest cannot stop the system from starting. |
| Interface | `readServerVersion() → string`. |
| Depends on / must never do | Node built-ins only. Must never hold a second copy of the version number. |
| Tests | The browser walkthrough (footer shows `0.5.0-alpha.1`, matching the start-up line); `TST-37` (start command runs). |

---

## 11. Delegated choices resolved (the decisions the design left to the implementation)

| Choice delegated by `docs/07` §7 / `docs/04` §9 | Resolved as | Why |
|---|---|---|
| The concrete SQLite driver | The built-in `node:sqlite` `DatabaseSync` | A synchronous connection with real transactions, `WITHOUT ROWID`, foreign keys and unique constraints, with no native build or extra dependency; it satisfies ADR-008's required properties. Recorded here as the driver choice. |
| Express major and minimum middleware | Express `5.3.0` (pinned exactly), JSON body parser plus one request-context middleware; no cookie-parser (the one cookie is parsed by the edge itself); `x-powered-by` disabled | The minimum middleware above the transport needs; fewer dependencies, fewer places for a rule to hide. |
| Operation paths, request and response shapes | Fixed in `docs/08-api.md` | It is the interface reference the platform check reads. |
| Module/file names within the declared parts | As in §1–§10 | The part boundaries are unchanged; `TST-38` Check A classifies this layout. |
| Transport-level input-error representation | HTTP 400, `{"error":{"kind":"input_error","detail":"<field>"}}`; never a refusal code | It must be distinguishable from, and never replace, a specified refusal. |
| Migration mechanism | **None delivered** | The prototype runs against a freshly created store; a schema change is a decision change (data model §5.4). Stated as a limitation in the prototype report. |
| Sign-in code generation and digest | Six decimal digits from the random port; SHA-256 digest stored | No requirement fixes a length; only a digest is stored (ADR-010). |
| Mask shape | Last two characters visible for text of at least six characters; shorter text fully masked | FR-33 leaves the shape to design; no phone-number format is assumed. |
| Credential verifier construction | scrypt with a random per-provisioning salt and constant-time comparison | ADR-012 says "salted, deliberately slow verifier"; the parameters are the adapter's choice. |
| The re-issue request's target | The account's exact phone text | The design assigns the re-issue to the administrator but the catalogue has no operation that lists sign-ins or accounts; the phone number is the only account identifier the system stores. Recorded as a design gap with the lead's ruling that `ADR-011`'s enumerated phone-number uses are amended in parallel. |
| Duplicate option references in one ballot | Treated as naming one option | No requirement defines the duplicate case; this reading refuses nothing a voter could intend. |
| How the browser client is served | Terminal static-file middleware in the edge, resolved by `web/client-assets.js` and written by the one emitter; the Vue/Vite build output in `src/client/dist/`, outside the checked server root | The design gives the edge "static files for a later browser client"; a middleware layer adds no Express route, so the documented operation list stays exactly fourteen, and the emitter stays the only response writer. |
| Version display | `composition/version.js` reads the package manifest; `main.js` prints it and the served document substitutes it into the footer | `VERSIONS.md`: the running system and a screenshot must name the build. |

**Known limitations carried into the prototype report.** No migration mechanism; the re-issue target
ambiguity when one account has more than one recorded failure; the FR-22 monotonic-clock condition
(T-17); the raw-store-page correlation limitation (T-2) inherited from ADR-004; and the FR-34
inspection is inspection-only, not automated.

---

## 12. Where the boundary checks attach

- **`TST-38` Check A** (structural): scans every `.js` file under `src/server/src`, classifies it into
  the eight parts by the locations in §1, resolves every import, enforces the permitted-edge table,
  the Express-only-in-the-edge rule, the storage-driver confinement, the ports/adapters rules and the
  single response-writing module. Delivered status: **PASS** (35 files, emitter `web/emit-result.js`).
- **`TST-38` Check B** (behavioural): the substance it checks is built and self-tested here —
  `createApp` returns the binder's `manifest`, which equals `OPERATION_CATALOGUE`; the live Express 5
  application carries exactly one route per operation (`app.router.stack`); `emit-result.js` verifies a
  refusal's provenance before the views see it; a hand-built refusal becomes a 500 fault; and every
  response is written only by `emit-result.js`. Delivered status: the verifier's Check B file **is now delivered and passes** — see the replacement below. Historical note (superseded): the file was not
  present when this increment was reported; the equivalent failing/ passing cases are recorded in
  `tests/unit/http-boundary.test.js`.
- **`TST-37`** (platform): reads the operation list from `docs/08-api.md`, checks Express is a declared
  and installed runtime dependency, runs the documented start command on Node.js and matches every
  documented operation to one route and one answer. The seams it needs are the `package.json` scripts
  and dependency record, `docs/08-api.md` §3, `createSystem`/`createApp`, and `app.router.stack`.
  Delivered status: the start command, route set and all fourteen answers were verified by hand (the
  implementation-log check); the verifier's test file **is now present and passing**; the historical note is that it was not present when this increment was
  reported.

### 12.1 Delivered status of the two boundary checks

This section supersedes any "not present" wording above it, which was written before the verification increment landed.

| Check | File | Status | Evidence |
|---|---|---|---|
| **`TST-38` Check A** (structural, `B-1a`/`B-2`) | `tests/checks/check-a-boundary.mjs` | **PASS** | 37 files classified into the eight parts (edge 7, views 1, identity 3, services 6, domain 4, persistence 5, ports-adapters 5, composition 6), no boundary violation, emitter `web/emit-result.js`. The client is served from `src/client/`, outside the checked root. |
| **`TST-38` Check B** (behavioural, `B-1b`) | `tests/checks/tst-38-check-b.test.js` | **PASS** | 14 catalogue entries = 14 manifest = 14 live Express routes = 14 documented; 54 driven responses; every emitted refusal verified; **a hand-built refusal is `500 {"error":{"kind":"fault"}}` and never reaches the view or the response** |
| **`TST-37`** (platform, `C-3`) | `tests/checks/tst-37-platform.test.js` | **PASS** | Node v24.20.0 on the documented start command; Express 5.3.0 declared and resolved; **exact two-way equality** documented ↔ manifest ↔ live `app.router.stack`; one Express importer, no second server, no path matching outside the edge |

**The recorded negative runs — `C-4`'s actual evidence — are in `tests/checks/negative-runs/`**, twelve files with a
`summary.json`: each check passes, then a deliberate violation makes it fail with its real output, then it passes
again. The failing outputs are quoted in `docs/09-verification.md`. Reproduce with
`node tests/checks/record-negative-runs.mjs`.

**One seam worth naming, because it is where the documents and the build diverge.** `docs/04` §4.4 describes Check B
"building the application in the test composition and injecting a recording verifier and view". The delivered
`createSystem` wires its own views and verify capability and exposes no injection point; the seam that exists is
**`createApp({ operations, views, verifyRefusal })`**, and Check B assembles it from the delivered part factories. The
behaviour is not weaker — the fabrication probe proves the delivered emitter rejects an unminted refusal — but the
sentence in `§4.4` names an injection that is not there, and a reader should not have to discover that.

---

## 13. The browser client (not one of the eight parts)

The client is the separate artefact `docs/04` §2.6 and `docs/10-ux-design.md` describe. It is **not** a
ninth part: it is delivered in `src/client/` and served by the edge, and the checked server tree keeps
exactly the eight parts.

**Files.** `index.html` (the shared shell: skip link, header, main, footer with the honesty summary and
the build version, the polite announcement region), `styles.css` (the design's exact colour and type
values; relative sizes; 44px controls; a 3px focus ring), `app.js` (hash router, the ten screen states,
the tab's sign-in memory, the countdown, focus and announcement handling), `api.js` (one function per
documented operation, and `classify()` for success/refusal/input-error/fault/network), `messages.js`
(the only source of interface wording — the §7.7 message table and the screen-local wording of §4).

**The ten screens and the operations they call.**

| Screen | Operations called |
|---|---|
| S1 Voting forms | 5 |
| S2 Voting form | 6; 13 (cast); 7 (live count); 8 (final count) |
| S3 Voter sign-in | 2; 3 |
| S4 Administrator sign-in | 1 |
| S5 Create a voting form | 9 |
| S6 Manage a voting form | 6; 10; 11 |
| S7 Delete a voting form | 6; 12 |
| S8 Create a voter account | 14 |
| S9 Re-issue a sign-in code | 4 |
| S10 Problem page | none — it reports the failure of the operation a screen called |

No operation is invented and no server route is added for the client. The client's sign-in memory is
the tab's JavaScript memory only (`docs/10` §3.4): a reload starts with no memory, and every refusal
corrects the memory rather than being stored as a state.

**How it is served, and what that cost the checks.** The client is delivered as static files outside
the checked server root; the edge looks them up in `web/client-assets.js` and the one terminal emitter
writes them, registered as **terminal middleware, not as a route**. Consequences, checked rather than
assumed:

- **`TST-37` still passes unchanged.** Its route equality is over Express route layers; a middleware
  layer is not a route, so the live stack still carries exactly the fourteen documented operations. A
  request to `/api/...` is never intercepted by the asset middleware, and an unknown `/api` path still
  reaches the edge's transport 404.
- **`TST-38` Check A still passes unchanged.** The client is outside `src/server/src`, so the checked
  root still classifies only the eight parts; the asset module is an edge module and writes nothing,
  so `web/emit-result.js` remains the single response-writing module.
- **`TST-38` Check B still passes unchanged.** It assembles its composition through
  `createApp`; the asset middleware exists in that application but answers no operation and calls no
  view, so the recording counts are unaffected. A fabricated refusal still becomes a fault.
- **No check was weakened and no document needed amending for the serving mechanism.** `docs/04` §2.6
  and `docs/07` §4 already give the edge static files for a later browser client. The recorded negative
  runs did not need regenerating because no check changed; the three checks are unchanged and pass.
  The only server-side additions are two modules (`web/client-assets.js`, `composition/version.js`) and
  the wiring in `create-app.js`, `create-system.js` and `main.js`.

**Honesty statements: where they appear.** The phone-not-verified sentence and the simulated-code
sentence are beside the phone step and the code field on S3; the no-sign-out sentence is on S3 and S4;
the countdown-is-a-display note is next to the countdown and the one-ballot note before the cast
control on S2; the no-receipt statement is the cast confirmation on S2; the footer carries the summary;
the masked phone is the only phone representation on any screen.

**Verification evidence.** A real-browser walkthrough (Microsoft Edge/Chromium, driven over the DevTools
protocol by a temporary harness in `_build/`, not committed) exercised all ten screens in both roles and
the reachable refusals, and measured the accessibility properties the browser exposes. Its report is at
`_build/client-evidence/report.json` and its screenshots are beside it (`s1-…` through `s10-…`,
`a11y-…`). The implementation log records the run. Results: all 31 walkthrough checks passed, including
`wrong_credentials`, `account_not_found`, `wrong_sign_in_code`, `already_voted`, `not_administrator`,
`form_has_ballots` and `phone_taken` with the design's exact words; keyboard-only sign-in; the skip
link; visible ≥3px focus rings; 200% text and text-spacing overrides without clipping; no images or
media; English page language; one `h1` per screen; labelled inputs; `role="alert"` refusals that take
focus and a polite announcement region; computed body/link/error contrast 16.91:1 / 6.57:1 / 6.32:1.

**What the client round does not fix (recorded, not worked around).** A16 (reflow) and A17 (multiple
ways to a page) are the design's own un-attempted checks and remain failures; the countdown has no
pause (A12, the essential-content exception is claimed, as the design records); screen-reader
announcement *behaviour* is not measured — the roles and live regions are, which is what the browser
exposes without a screen reader. `code_delivery_failed`, `options_frozen`, `form_closed` on a stale
manage page, and the four defensive cast refusals are not reachable in a correct browser session in
the simulated composition; their wording is implemented and the HTTP acceptance suite covers the
server side. The one deviation from the literal design: while a sign-in is remembered, the header
carries a link to the other sign-in (so the design's own replacement warning is reachable and a
person who holds both can switch without reloading); reported to the design owner.

---

## 14. The rebuild round (`v0.6.0-beta.1`): Vue 3 + Vite, public registration, canonical phone

**What changed and why.** The Customer accepted four change requests (`process/change-requests.md`,
Rulings): back navigation on every screen (§3.6 of the UX design), a country-code selector amending
`ADR-011` rather than `CR-12`, both a richer visual design **and** a framework, and public
self-registration (`CR-16`, M3 = 3). The browser client is rebuilt on **Vue 3 with Vite**; the server
gains the canonical phone form, its one-time legacy migration, and public account creation.

**The framework change and the one-command property.** The client is a single Vue 3 application under
`src/client/` (`index.html`, `src/main.js`, `src/App.vue`, one component per screen, `src/lib/`
helpers and the message register, `src/styles.css`). It is bundled by Vite into `src/client/dist/`.
`npm start` runs a **prestart build** (`src/server/scripts/build-client.mjs`, with the Vite config in
`src/server/scripts/vite.config.mjs` so Vite and the Vue plugin resolve from the server package's one
dependency tree). Vue, Vite and the Vue plugin are **dev dependencies**: the build output is static
files, the server imports none of them, and **Express remains the only runtime dependency**. A
server-only copy (the recorded negative runs copy `src/server` alone) has no client source; the
prestart step reports that and exits 0, and the server starts with no client assets. `README.md`'s
earlier "no build step" claim is corrected to "one command, which builds the client".

**The eleven screens and their hash routes.** S1 `#/`, S2 `#/form/<form_ref>`, S3 `#/voter-sign-in`,
S4 `#/administrator-sign-in`, S5 `#/create-form`, S6 `#/form/<form_ref>/manage`,
S7 `#/form/<form_ref>/delete`, S8 `#/reissue-sign-in-code`, S9 `#/register` (public self-registration),
S10 `#/problem/<case>`, S11 `#/delivery-settings` (administrator delivery settings, added by `CR-D15`).
**The administrator's `#/create-account` screen was removed by `CR-D34`** - registration is the public
screen only, and the numbering above is the delivered one, not a renumbering of the old list.
Each calls only the documented operations; the client's routing adds no server route, so the Express
route table stays exactly the documented operation list (**nineteen** after `CR-D30`).

**Back navigation.** `src/client/src/lib/back.js` implements the design's one rule: the control returns
to the screen the person came from when that screen is known and usable, otherwise to the screen's fixed
parent; its label names the destination (`Back to voting forms`, `Back to the voting form`,
`Back to managing this voting form`, `Back to sign in`, …). The router remembers the previous screen in
the tab; a reload starts with no previous screen and therefore uses the parent. The control is the first
thing in `<main>` on every non-home screen, is keyboard reachable, and shows the shared 3 px ring. S5
and S6 install a **back guard**: with unsaved edits, the control shows the inline confirmation
"You have unsaved changes. Leave without saving? Leave / Stay" instead of discarding the edits.

**Canonical phone storage.** `model/domain/phone-number.js` owns the one canonicalisation rule
(`ADR-011` Amendment 2): calling code 1–3 digits, national number 2–15 digits after removing ASCII
spaces, hyphens, parentheses and dots (leading zeros significant), total 4–15 digits, stored as
`+<calling-code><national-number>`; it also owns the legacy-conversion outcome function.
`model/domain/masked-phone.js` produces the amended mask `+************<last two national digits>`.
The HTTP edge validates the documented request shape (operations 2, 4 and 14 take `calling_code` and
`national_number`; free text is a transport input error); the identity part and the account service
canonicalise and look up/store the canonical value, and every refusal and the unique constraint use it.

**The legacy migration.** `model/persistence/migrate-phone-numbers.js` runs at store open, inside one
`BEGIN IMMEDIATE` transaction: it strips separators, keeps an international value's digits (checking
only the total rule), prefixes the operator's `ELECTION_LEGACY_CALLING_CODE` to a legacy national
number, rejects a value with no digits or a failing length, and detects values collapsing to one
canonical number. Any failure throws, the transaction rolls back, `createStore` refuses to return the
store, and `main.js` prints `election server cannot start: …` and exits non-zero — **no partial
change**. A canonical store is a no-op, so no schema-version marker is needed.

**Public account creation.** `services/accounts.js` no longer checks an entitlement condition:
operation 14's ordered refusal list is **`phone_taken` only**; a signed-in administrator uses the same
public operation (S8's third-person wording) and there is no privileged route. Creating an account
does not create a sign-in record.

**Test evidence for this round.** `tests/unit/` (the implementer's own): 76 tests pass, including new
`phone-number.test.js` and `migration.test.js`; the migration test proves a colliding/unconvertible/
unconfigurable legacy store refuses to open and is left byte-for-byte unchanged. A real-browser
walkthrough (Edge/Chromium over the DevTools protocol; harness and screenshots in
`_build/browser-walkthrough-v2.mjs` and `_build/client-evidence-v2/`, local run artefacts) completed
**20/20** steps: all eleven screens and their routes, the admin and public-registration paths, the
canonical phone and mask on screen, back controls and the unsaved-change confirmation, the honesty
statements at their points of use, the reachable refusal wording verified on screen
(`wrong_credentials`, `already_voted`, `account_not_found`, `phone_taken` with its sign-in next step,
and the transport input-error message), 200% text, 320 px reflow, text-spacing overrides, keyboard-only
sign-in, focused `role="alert"` refusals, the 3 px focus ring, and measured contrast (lowest text pair
5.98:1 — the delivered floor; link 6.57:1; primary 6.57:1; hover 9.12:1; danger 7.22:1; selected row
15.28:1; focus ring 16.91:1 at 3 px).

**Checks after the rebuild.** `TST-38` Check A passes unamended (39 files; the client build is outside
`src/server/src`, and `web/emit-result.js` remains the only response writer). `TST-37` and `TST-38`
Check B **do not pass as currently written**: both files hardcode the pre-amendment request bodies
(`phone_number`) and the pre-amendment operation-14 audience, so they fail with real transport errors
and a scenario count, not because the route table, manifest or emitter changed. The required fixture
amendments (verifier's files) and the negative-run regeneration are reported in the round reply; Check
A needs no amendment. The acceptance suite is likewise still written against the pre-amendment API
(168 tests: 112 pass, 56 fail), including its new browser-client test file which imports the removed
`src/client/messages.js` path and the old client DOM flow; those are the verification role's files to
update against `docs/08` v1.3 and `docs/10` v2.0.



### 14.1 Amendment v3.0 — the UX review round (`CR-D5` … `CR-D9`), client only

The Customer rejected the UX of `v0.6.0-beta.1`; the design amended it in `docs/10-ux-design.md` §13
(v3.0), and this increment changes **only the client** — no operation, response, refusal, route,
storage or server part changed.

- **Header (`CR-D5`, `CR-D18`).** The header carries one control while signed out — **Sign in**, to voter
  sign-in — and only state text while signed in (`Signed in as account ending …` / `Signed in as
  administrator`). The administrator entrance is a plain text link inside S3: "Administrator? Sign in
  as administrator." The home screen shows administrator shortcuts only once an administrator is
  signed in. S4 gained the "Back to sign in" relation when reached from S3.
- **Flags (`CR-D6`).** `lib/phone.js` carries a Unicode regional-indicator pair per calling code
  (no assets, no licence). `PhoneFields.vue` renders it beside the control with
  `aria-hidden="true"`; the `<option>` text is the code and the country name only (`+852 Hong Kong
  SAR`), so the accessible name contains no flag. The list stays short and in one place.
- **One primary action per screen (`CR-D7`).** Every screen states its purpose in one sentence under
  the `h1`; the screen has at most one filled control and it is the action §13.3 names (or none on
  S1). S6 now has one **Save changes** that saves whichever of the options/closing-time edits are
  dirty (the two former section buttons are gone); delete is a caution text link there and the danger
  fill exists only on S7's destructive control. Option add/move/remove are tertiary text controls.
  Five colour roles: primary fill `#0B5FA5` (hover `#084A80`), secondary outline `#6B7480`, danger
  fill `#A32A1E` (S7 only), caution text `#7A4F01` (text only), focus ring `#0B5FA5` at 3 px.
- **Notes audit (`CR-D8`).** The footer's three-statement summary is cut (the build version stays);
  the requirement statements stay at their points of use — phone not verified (S3 both steps, S11 in
  the form), simulated code (S3), no receipt (S2 confirmation), countdown is a display (S2),
  no "already voted" state (S2 above the cast control), open registration (S11 in the form), no
  sign-out (S3 once, S4 once). The two phone helpers are merged to one ("Spaces, hyphens and brackets
  are ignored."); the one-account restatements, instruction/defensive helpers on S5/S6/S7/S8/S9/S11,
  the S3 reload/separation helpers, the S4 separation helper and the S9 prototype note are cut; the
  counts, administrator-reset and third-person texts are shortened. The implemented inventory is
  recorded in the round log (before/after counts and every cut/kept text).
- **Evidence.** The three checks pass unamended (Check A 39 files; `TST-37` PASS; Check B PASS).
  Browser walkthrough `_build/browser-walkthrough-v3.mjs` (local run artefact,
  `_build/client-evidence-v3/`) **17/17** steps: header before/after, admin link inside S3, flag
  markup and accessible name, one primary per screen state, notes cut/kept, back controls, measured
  contrast (primary 6.57, hover 9.12, danger 7.22, caution 7.13, header 16.91, secondary 16.91,
  tertiary 9.56, link 6.57, focus ring 6.57 at 3 px), 200% text / 320 px / text-spacing reflow.
  The verification suite's interface tests that assert the superseded v2.0 wording or the old header
  are reported as expected failures for the verifier to update; no server-side test is affected.

### 14.2 Amendment v3.1 — the second UX review (`CR-D10` … `CR-D12`), client only, `v0.6.0-beta.3`

The Customer rejected the visual result again; the design amended it in `docs/10-ux-design.md` §14
(v3.1). Client only: no operation, response, refusal, route, storage or server part changed.

- **Flags inside the list (`CR-D10`).** The native `<select>` is replaced by a **custom listbox**
  (`components/PhoneFields.vue`): a button trigger (`aria-haspopup="listbox"`, `aria-expanded`,
  `aria-controls`) showing the selected flag `aria-hidden`, the code and the country; each row is
  `role="option"` with a visible `aria-hidden` flag span, the text `+852 Hong Kong SAR`, and an
  explicit `aria-label="+852 Hong Kong SAR"` so the flag never enters the accessible name. The
  keyboard is implemented deliberately: ArrowDown/ArrowUp move, Home/End jump, Enter/Space choose,
  Escape closes and returns focus to the trigger, digit typeahead (buffered) jumps to the code and
  opens the list while it is closed; the listbox takes focus with `aria-activedescendant` on the
  active option and scrolls it into view. `lib/phone.js` keeps the short fixed list, now with Unicode
  regional-indicator pairs.
- **One-clause honesty (`CR-D11`).** The long paragraph is gone from S11 and S3. The only statement
  is `M.CODE_NOT_OWNER` = **"The system checks the code, not who owns the phone."**, beside the code
  field on S3 step 2 and inside the S11 form. The open-registration consequence is cut from the
  interface and stays in `CR-16` in the requirement record (`FR-28` keeps the one clause so silence
  cannot read as assurance). The distinct guidance-text inventory drops from 13 to 12.
- **Colour at page scale (`CR-D12`).** Six colours, six jobs: `#0B3D66` structure (full-width header
  band, headings), `#0B5FA5` accent (primary action, links, selection, accent bars), `#12634A` open
  phase and recorded ballot, `#7A4F01` not-yet-open and caution, `#5A6474` closed and secondary
  text, `#A32A1E` delete only. The page is tinted `#F4F7FA`; cards are white; the card carrying the
  screen's primary action has a 4 px accent bar (S2 cast card, S3 both step cards, S4/S5/S8/S9/S11
  forms, S6 changes card, S7 confirmation card, S10 action card; S1 has none because it has no
  primary action). Primary/danger controls are larger (53 px vs 44 px secondary); count numbers are
  32 px in the accent with 14 px neutral labels; phase badges are green/amber/neutral with their
  words always beside them. Error/refusal messages use the caution colour, because red is reserved
  for the delete confirmation by the palette rule; the focus ring is accent on the page and white on
  the deep-blue band (accent cannot reach 3:1 there).
- **Measured pairings** (browser, `_build/browser-walkthrough-v4.mjs`): header white on `#0B3D66`
  **11.21:1**; body text on the tinted page **15.73:1**; links on cards **7.13:1**; primary fill
  **6.57:1**; its hover fill `#084A80` **9.12:1**; the disabled primary fill (neutral) **5.98:1**;
  danger fill **7.22:1**; caution text
  **7.13:1**; secondary text **16.91:1**; open badge **6.20:1**; not-open badge **6.36:1**; closed
  badge **5.98:1**; recorded-ballot green **6.20:1**; count number **6.57:1**; non-text: primary
  fill boundary **6.57:1** (disabled primary **5.98:1**), secondary border **5.98:1**, accent bar on
  card **6.57:1**, accent bar on
  page **6.11:1**. The white card on the tinted page is a decorative surface distinction measured at
  **1.08:1** (not a text or control boundary; the card's own border is 1.46:1 and the accent bar
  marks the actionable card at 6.11–6.57:1) — reported as measured, not asserted as a control floor.
- **Evidence.** 13/13 walkthrough steps (pass 12 = the one-second test on S1/S2/S11), and the three
  checks pass unamended. Version `v0.6.0-beta.3` in the package, lock, start banner and footer.

### 14.3 Amendment v3.2 — the flags were letters on Windows; SVG assets, `v0.6.0-beta.4`

A screenshot of the delivered `v0.6.0-beta.3` on Windows showed the calling-code list as `HK +852
Hong Kong SAR`, `CN +86 China`, …: Windows ships no flag-emoji font, so the regional-indicator pairs
rendered as the two-letter codes. The v3.0 verification had checked the code points, `textContent`
and `aria-label` — all correct — and could not see the platform rendering; the design records the
error in `docs/10` §14.5.

- **The seven flags are committed SVG assets** under `src/client/src/assets/flags/` (`hk.svg`,
  `cn.svg`, `gb.svg`, `us.svg`, `au.svg`, `sg.svg`, `jp.svg`), drawn for this project as simple
  geometry — recognisable approximations, not official artwork, no licence and no network fetch.
  `lib/phone.js` remains the one list; its `flag` field is now the imported asset URL. Vite inlines
  these small assets as data URLs in the built JavaScript (the default asset limit), so the edge
  needs no extra asset route or file extension and `npm start` still builds and serves from a clean
  clone with one command. (Emitting them as files would have required the terminal static middleware
  to serve `.svg` — a server change this correction did not need and did not make.)
- **Markup:** trigger and every row render `<img class="listbox-flag" :src="flag" alt=""
  aria-hidden="true" />`; the option keeps its explicit `aria-label="+852 Hong Kong SAR"`, so the
  flag is visible on every row and absent from every accessible name. The selected flag on the
  trigger switches with the choice; if an image ever fails, the row text still reads
  `+852 Hong Kong SAR`, so the control remains usable.
- **Screenshot evidence:** `process/review/screens-v0.6.0-beta.4/listbox-flags-open.png` shows the
  open listbox with all seven flags (HK, CN, GB, US, AU, SG, JP) in real headless Chromium on
  Windows, with the one-clause `FR-28` note and the single accent `Create my account` below.
  `…/s11-trigger-flag-uk.png` shows the trigger switching to the United Kingdom flag;
  `…/s3-voter-sign-in.png` and `…/s11-register-closed.png` are the closed-registration and sign-in
  captures used for the visual pass.
- **Screenshot-found fixes beside the flags:** the seven-row list initially clipped Japan behind a
  scrollbar at 1280 px, the calling-code field was narrow enough to wrap `Hong Kong SAR` and `United
  Kingdom`, and the footer sat above empty space on short pages. The list now shows all seven rows at
  desktop size (calling-code field widened to 18 rem, `United States & Canada` shortened, list
  max-height raised), the flag images carry a 1 px neutral ring so a white flag is visible, and
  `#app` is a viewport-height column so the footer sits at the bottom on short screens.
- **Version** `v0.6.0-beta.4` in package, lock, start banner and footer; the three checks were run
  unamended (server source unchanged) and the suite is green.

### 14.4 Amendment v3.2 — separation, colour roles, delivery settings (`v0.6.0-beta.5`)

The Customer's three observations (`CR-D13`…`CR-D15`; `docs/10` §15). Two are client, the third adds a
stored secret and **two operations, taking the catalogue to sixteen**.

- **The administrator entry leaves the voter's stack (`CR-D13`).** S3's administrator link is now a
  small neutral text link at the bottom right of the main content, outside the card, below the voter's
  own links and literally the last focusable element; its name is unchanged. `App.vue`/`back.js` are
  unaffected.
- **The colour roles split by hue (`CR-D14`).** Structure is deep navy `#0B3D66` (band, headings,
  count numbers, code box and note structure); the action is the filled accent `#0B5FA5`; **navigation
  is teal `#0F6E62`, underlined, and links are the only underlined text**; state stays green/amber/
  neutral with words; destruction red only on S7; focus is the accent ring (white on the band). The
  selected listbox row and the selected ballot row use the teal/navigation role rather than the action
  accent. **Measured:** the specified teal on a white card is **6.13:1**, but on the tinted page it is
  **5.70:1 — below the project 5.98 floor**, so text links on the tinted page use the darker same-hue
  `#0D6156` (**6.83:1**); links on white cards keep the specified `#0F6E62` (**6.13:1**). The two
  exceptions are reported to the design owner.
- **Delivery settings (operations 15/16; `CR-D15`).** New modules: `model/domain/delivery-settings.js`
  (provider-configured predicate, account-identifier mask, behaviour statement, `000000` constant),
  `services/delivery-settings.js` (the two administrator operations and the sign-in code policy),
  `adapters/delivery.js` `createSettingsDelivery` (reads the stored row per attempt), the
  `delivery_settings` table and repository, the catalogue and request parsers for 15/16, views
  (`createSettingsViews`), and composition wiring. The settings service and views are listed in the
  module map; the operations' ordered refusal list is `not_administrator` only, with an incomplete
  `release` provider a transport input error. The token is stored (accepted limitation T-19,
  `ADR-013`) and never returned; the identifier is masked.
- **The default code.** While no provider is configured the sign-in code is `000000`, shown on S3 with
  the one-clause disclosure, and recorded on the simulated audit route; when a provider is configured
  the code is random, sent, and absent from the response. The disclosure is the exact sentence in
  `messages.js` `DEFAULT_CODE_DISCLOSURE`, rendered at the code step and in S12's behaviour paragraph.
- **S12 Delivery settings (`#/delivery-settings`).** Administrator-only, reached from the
  administrator actions on S1 (not the header); reads the stored row, masks the identifier and shows
  the token as Set/Not set, lets the administrator write mode/identifier/token/sender, states the
  current behaviour in plain words, and has one primary action **Save delivery settings** in an
  accent-barred card. New client modules: `ScreenDeliverySettings.vue`, api operations 15/16, router
  route/title, the S1 link, the message register entries.
- **Records corrected by this round:** `README.md` (the "no secret is ever stored" promise replaced
  with the stored-token statement and T-19; delivery env-variable table removed), `docs/08` §1.2/§1.3/
  §3/§4.2/§4.15–4.16, `docs/04` (catalogue, refusal orders, T-19, ADR-013, amendment list),
  `docs/05` §3.9 + entity list, `docs/07-software-specification` (sixteen operations),
  `decisions/ADR-013.md` (new), and this section. Version `v0.6.0-beta.5` in package, lock, start banner
  and footer.
- **Evidence.** Browser walkthrough `_build/browser-walkthrough-v5.mjs` (local, screenshots
  `_build/client-evidence-v7/` and committed `process/review/screens-v0.6.0-beta.5/`): the S3
  bottom-right neutral link (last focusable, outside card, right-aligned), teal underlined links
  measured, the `000000` code box with the exact disclosure, S12 in the simulated and configured
  states (masked identifier, token Set, no secret shown), the colour roles, and the SVG-flag listbox.
  **The three checks:** Check A passes; `TST-37` and Check B fail in the verifier's own
  `tests/checks/api-reference.mjs`, which hard-codes `operations.length === 14` and whose TST-37 probe
  switch has no cases 15/16; Check B's recording composition also does not build the delivery-settings
  service. Those are verifier-owned and are reported with the exact required amendments; the manifest,
  catalogue and live Express route table themselves carry sixteen.

#### 14.4.1 Correction after the screenshot review (`docs/10` §15.4; same version)

A screenshot review of S12 found the interface stating something false about its own configuration:
with a provider stored and the mode simulated, the card showed the masked identifier, token “Set” and
a sender while the statement still said “No text-message provider is set”. That was a defect of the
honesty class, not a wording preference, and no assertion caught it because it tested the sentence's
presence.

- **Three stored states, three statements.** The read model carries `mode`, the masked identifier,
  `provider_auth_token_set` and the sender, so the client distinguishes: **no provider stored** —
  label “Simulated — no provider configured” and the no-provider disclosure; **provider stored, mode
  simulated** — label “Simulated — provider configured but not active” and “The text-message provider
  is stored but not active, so the code is 000000 — anyone who knows a phone number can sign in to
  it.”; **provider active (mode release)** — label “Text-message provider” and the random-code
  statement. Both simulated states warn because both issue `000000`; only the reason differs.
  Operation 2's response now carries `provider_stored` alongside a shown `000000` code so S3 gives
  the same three-state reason (absent for a configured provider, whose response has no code).
- **A provider is stored all-or-none.** The service refuses a write that would store only some of
  identifier/token/sender (in either mode) with the documented input error, and the table's CHECK
  enforces the same shape; this removes a fourth, partial state that would have no honest
  description.
- **The disclosure is a caution, not an informational note.** `.note--caution` uses amber `#7A4F01`
  on the amber surface for the S3 disclosure and for S12's statement in both simulated states (where
  it is a warning about what someone else can do); the informational notes and the configured-provider
  statement keep the neutral note. **Measured caution text 6.36:1 and caution border 6.36:1 against
  its surface.**
- **The start banner follows the same three states**, so the operator is not told “no provider” while
  settings are stored.
- **Screenshots (looked at, not only asserted):**
  `process/review/screens-v0.6.0-beta.5/s12-state-no-provider.png`,
  `s12-state-stored-inactive.png`, `s12-state-release.png`, `s3-disclosure-no-provider.png`,
  `s3-disclosure-stored-inactive.png`. The old `s12-delivery-settings*.png` and
  `s3-default-code-disclosure.png` captures were removed rather than left beside the correction.

### 14.5 Amendment v3.4 — the remembered choice and sign out (`v0.9.0-rc.1`; `CR-D23`, `CR-D24`)

**The remembered choice is client-only.** `src/client/src/lib/remembered-choice.js` writes the chosen
option label to `localStorage` under `election.remembered-choice.<form-ref>` after a successful cast and
reads it when S2 loads. No operation, table, column, audit entry or server file participates: the unit
test `tests/unit/remembered-choice.test.js` also scans `src/server/src` and fails if any server source
mentions `localStorage`, `sessionStorage`, `remembered-choice` or `rememberedChoice`. S2 shows the
neutral line **"In this browser, you chose: <label>."**; when a cast is refused `already_voted` and the
browser remembers nothing, it shows the honest limitation **"In this browser, no choice is remembered
for this form, so the chosen option cannot be shown."** (The design text §17.1 says the line is absent
in that case; the Customer's direct request asks for the cannot-be-shown line, so the screens implement
the request and this divergence is recorded here.) The line is per browser and per form; another device
shows nothing and clearing site data loses it.

**Sign out is operation 17, and the old statement is deleted.** The catalogue grows to **seventeen**
(`POST /api/sign-out`, request shape `signOut`, no refusals, idempotent). `sign_in.ended_at` (new
nullable column, added idempotently at open for existing stores) is set in one transaction; the cookie
is cleared with `Set-Cookie: election_session=; Max-Age=0; HttpOnly; SameSite=Lax; Path=/`. Session
resolution treats an ended row as **no requester**, so replaying the old cookie is anonymous — an
administrator read gets `not_administrator`, a cast gets `not_signed_in`. The App header shows the
signed-in state text and **Sign out**; only after a successful response does the client clear
`memory` and land on S1 with **Sign in**. A failed request leaves the state unchanged and shows a
header error. The message `NO_SIGN_OUT` and its two renderings were deleted, not softened; the text
"there is no sign-out" no longer exists in the interface. `docs/08` §4.17, `docs/04`'s catalogue and
§3.6, `docs/05` §3.7/§5.4 and `README.md` record the operation, the column/migration and the deletion.

**Evidence.** Browser walkthrough `_build/rc1-flow.mjs` (6/6) and the committed screenshots
`process/review/screens-v0.9.0-rc.1/`: `s2-after-cast-remembered.png`,
`s2-after-refresh-remembered.png`, `s2-already-voted-no-memory.png`,
`header-signed-in-sign-out.png`, `header-administrator-sign-out.png`, `header-after-signout.png`.
The screenshots were looked at: the line reads "In this browser, you chose: Candidate B." after the
cast and after a refresh; the no-memory line appears only after `already_voted`; the header shows
Sign out beside the signed-in text and Sign in after signing out. The CDP check confirmed no request
carried the remembered label during the refresh, and `Network.getAllCookies` found no session cookie
after sign out.

### 14.6 Amendment v3.5 — the session on load, results bars, and fewer repetitions (`v0.9.0-rc.2`; `CR-D25` … `CR-D29`)

**Operation 18 (`CR-D25`).** `GET /api/session` is in the catalogue (`read-session`, request shape
`readSession`) and in the identity part. It resolves the cookie through the same identity path and
answers `{signed_in:false}` for anonymous, a started voter sign-in and an ended session; for a completed
administrator `{signed_in:true,subject:'administrator'}`; for a completed voter
`{signed_in:true,subject:'account',masked_phone}` with **only the masked phone** — no full phone,
option, ballot or count. It sets no cookie, changes nothing and has **no refusals**, so the operation
count is **eighteen** while the refusal-code vocabulary stays **sixteen**; `docs/08` §1.4 and §4.18 say
so explicitly. The client entry (`main.js`) awaits this read **before mounting** and restores
`memory` and the header from the server's answer, so a refresh keeps the signed-in header, the
administrator actions and S2's ballot card; a failed read leaves the client signed out rather than
claiming a session. Measured after refresh: header "You are signed in to the account ending …" + Sign
out, no header Sign in, three ballot radios available.

**Remembered line (`CR-D26`).** It moved directly under the S2 heading, above the phase card, styled
as a quiet callout (left structure rule and note surface) so it is not missed; it survives a refresh
because it is `localStorage`, and it survives a closed form because its presence depends on the form
reference, not the phase. Wording unchanged: "In this browser, you chose: <label>.", plus the
no-memory limitation after `already_voted`.

**Results bars (`CR-D27`).** `src/client/src/lib/results.js` computes the rows from the **existing
final-count operation** (no new operation): whole percentages, rounded, with the whole rounding
remainder given to the largest count (first on a tie), so the displayed values sum to 100; zero total
is 0% and (0 votes). The unit test `tests/unit/results.test.js` pins the sum, the remainder rule, the
zero total and the integer range. The row markup is text in all the meaningful positions — label,
percentage, count — with the bar as `aria-hidden` decoration whose fill width is the percentage. The
leading row uses the accent; every other fill is neutral; green is never used. Only the closed-form
section renders rows; while open the live count remains administrator-only per `CR-11`. Browser check:
57% + 29% + 14% = 100 for 4/2/1 votes, leading row unique, bars aria-hidden, no green fill; a
zero-vote form showed 0% / (0 votes).

**Filled sign-out (`CR-D28`).** The header control is white-filled with navy text; measured navy
`rgb(11,61,102)` on white `rgb(255,255,255)` = **11.21:1**, above the 5.98 floor.

**Repetition cuts (`CR-D29`).** Removed: the phase sentence ("Voting on this form is open." — the badge
says it), the two time rows in favour of one line "Opens HH:mm · Closes HH:mm", and the separate
Options card whenever the ballot card (open, signed-in) or the final count (closed, signed-in) already
lists the options. The screenshot found one more repetition of the same kind: the S2 purpose sentence
"Cast your ballot while this voting form is open." was on closed and not-yet-open forms, where it was
false guidance; it is now rendered only while the form is open. No other label/value repetition was
found on S2; the guidance strip, countdown note, no-receipt statement, remembered line, phase badge
and final-count note are kept.

**Evidence.** `_build/rc2-flow.mjs` 7/7 and `process/review/screens-v0.9.0-rc.2/`:
`s2-refresh-keeps-session.png`, `s2-remembered-directly-under-heading.png`,
`s2-closed-results-bars.png`, `s2-zero-votes-results.png`, `header-signout-filled.png`,
`header-admin-restored-after-refresh.png`; each looked at. **Suite/checks:** recorded in the
implementation log; TST-37/Check B are the verifier's and still hard-code the old operation count.

### 14.7 Amendment v3.6 — registration proves the phone, the 000000 statement returns, the name, and a demo form (`v0.9.0-rc.3`; `CR-D30` … `CR-D33`)

**Two-step registration (operation 19 + changed operation 14).** S11 is now two steps mirroring S3:
details with the calling-code selector → **Send the code**; code field → **Create my account**. The
server stores a `pending_registration` row holding the **name, canonical phone and code digest only**,
using the same code policy and delivery adapter as voter sign-in (`000000` while no provider is active,
a texted random code otherwise). Operation 19 refuses `phone_taken` then `code_delivery_failed`; a
failed delivery stores no row. Operation 14 now takes `registration_ref` + `code`, refuses
`wrong_sign_in_code` then `phone_taken`, and creates the account **and deletes the pending row in one
transaction**, so the code is consumable once. There is **no time expiry**, the same rule as a started
sign-in (ADR-010): a newer start for the same canonical number supersedes the older pending row, a wrong
code leaves the row usable, and the account exists only after the code; creation does not sign in
(`CR-16` ordering). No new refusal codes; 19 operations, 16 codes.

**The 000000 statement and the red reminder (`CR-D31`).** On S3 step 2 and S11 step 2, when and only
when the code is `000000`, the screen states **“No text-message provider is set, so the code is
000000.”** (stored-but-inactive uses the honest **“…is active…”** variant) followed by
**“Administrator: set the text-message API in Delivery settings.”** in the dedicated attention colour
**`#9B1C31`** — not the destruction red. Measured **7.41:1** against its surface. The line is a plain
paragraph, not an error or refusal; the third-party warning stays removed (`CR-D22`). When a provider
is active the code is random, not shown, and neither line appears.

**The header name (`CR-D32`).** Operation 18's voter answer gained `name` (the account's own name) and
the header shows **“You are signed in as <name>.”** The full name remains in the DOM and the `title`;
CSS truncates the visible text with ellipsis up to `min(22rem, 42vw)`, so a long name cannot break the
header and assistive technology still receives the full name. After a sign-in the client reads
operation 18 to obtain the name (operation 3 returns no name); the masked-phone fallback remains for a
session without a name.

**First-start demo form (`CR-D33`).** On first open of an empty store, one transaction inserts
`Demo: Student Union Election (sample data)` with three sample options and a window around the store
clock, then writes the `demo-form-v1` `seed_marker` row. A store that already has forms gets the marker
only; deleting the demo leaves the marker, so it is never re-created. The demo is recorded as **demo
content, not election data** in `docs/05` §3.11 and `README.md`; the unit test `seed-demo.test.js`
proves fresh seed and no re-creation after deletion.

**Evidence looked at:** `_build/rc3-flow.mjs` 6/6 and `process/review/screens-v0.9.0-rc.3/`:
`s11-step1-details.png`, `s11-step2-code-and-reminder.png`, `s3-code-statement-and-reminder.png`,
`header-long-name-truncated.png`, `s1-first-start-demo-form.png`, `s2-results-bar-closed.png`. The S11
step strip advances 1→2; the code step shows `000000`, the statement and the red line; S3 shows the same;
the long name renders truncated with no horizontal overflow; the fresh home shows only the demo form;
the result bar shows 67/33/0 with a unique accent leader.

**Suite/checks:** recorded in the implementation log. New/updated unit tests: registration, seed,
session name, results leading-tie, schema table count, registration-based account helpers.
