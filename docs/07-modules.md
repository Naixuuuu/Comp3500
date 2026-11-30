# 07 — Modules

| | |
|---|---|
| Document | A7 — the modules of `src/server/`: the map, what each module does and why it is separate, how it works, its interface, its boundary and the tests that are planned to cover it |
| Version | 1.0 |
| Status | **Delivered with the server and client increments.** The browser client (`src/web/`) is built against `docs/06-ux-design.md` and served by the same process as the JSON API. This document covers both deliverables and the two interface additions of ADR-13/ADR-14. |
| Prepared by | `dv-impl`, implementer, development group |
| Prepared for | `dv-verify` (test arrangements and the interfaces to call), `dg-design` (the design this implements), `pm` and the reviewers (the module review of `docs/04-architecture.md` §2.3), `dg-ux` (the interface boundary of the later client) |
| Input | `docs/04-architecture.md` (layers, dependency rule, invariants, refusal table); `docs/05-data-model.md`; `docs/02-specification.md`; `docs/03-use-cases.md`; `decisions/ADR-1.md` … `ADR-12.md`; `docs/09b-test-constraints.md` (the test arrangements); `process/00-charter.md` §4 artefact A7 and §6 |
| Date | 30 November 2026 |

**No test exists yet.** `tests/` is owned by `dv-verify` and is written in a later round; the
`TST-n` ids named below are the specification's planned coverage (`docs/02-specification.md` §7.1),
not evidence that a test has run. A module whose coverage line names no test id is stated as not
covered.

---

## 1. How to read this document

`docs/04-architecture.md` fixes four layers and a composition root:
**presentation → application → domain**, with **infrastructure** implementing the application's
ports and only the **composition root** seeing every adapter. The unit of this document is the
implementation module: one section per file under `src/server/src/`, in the fixed shape the
charter's artefact A7 requires (purpose; design rationale; implementation; interface; depends on /
must never do; tests).

Two conventions:

- **"The design"** means `docs/04-architecture.md`, `docs/05-data-model.md` and the twelve decision
  records. Where this document says a decision came from the design, the ADR number is given.
- **"Must never do"** is the boundary statement the module review checks: it names the imports and
  the behaviours that would break the design if they appeared in that module.

The module map is §2. The dependency rule and how this implementation enforces it are §3. The test
arrangements of `docs/09b-test-constraints.md` are answered item by item in §9. Run instructions are
in `src/server/README.md`.

### 1.1 The delivered surface at a glance

- 39 implementation modules under `src/server/src/` (including the two commands `src/main.js` and
  `src/provision-administrator.js`), plus `package.json` and the README.
- The browser client under `src/web/`: 9 ES modules, a shell (`index.html`) and a stylesheet, served
  by the same process. No build step and no framework: the client is native ES modules and the DOM.
- One HTTP interface: 16 operations, documented in `docs/08-api.md`, plus the served client surface
  and its machine-readable observation hooks.
- Zero runtime dependencies (the brief permits at most one, `express`; it was not needed).
- One store file, one server process, one administrator identity provisioned out of band, one
  command runs the whole system.

---

## 2. Module map

Layer names are the architecture's: **D** = domain, **A** = application, **I** = infrastructure,
**W** = presentation (`web`), **C** = composition root.

| Module | Path | Layer | Depends on |
|---|---|---|---|
| Refusal codes | `src/domain/refusals.js` | D | — |
| Value types | `src/domain/values.js` | D | — |
| Masked phone | `src/domain/masked-phone.js` | D | — |
| Phase rule | `src/domain/phase.js` | D | — |
| Decision policies | `src/domain/policies.js` | D | `domain/phase.js`, `domain/refusals.js` |
| Ports | `src/application/ports.js` | A | — |
| Session subject | `src/application/session.js` | A | — |
| Transaction retry | `src/application/retry-transaction.js` | A | `application/ports.js` |
| `app-identity` | `src/application/app-identity.js` | A | domain (`masked-phone`, `policies`, `refusals`), `application/ports.js`, `session.js` |
| `app-accounts` | `src/application/app-accounts.js` | A | domain (`masked-phone`, `policies`, `refusals`), `ports.js`, `retry-transaction.js`, `session.js` |
| `app-forms` | `src/application/app-forms.js` | A | domain (`phase`, `policies`, `refusals`), `retry-transaction.js`, `session.js` |
| `app-balloting` | `src/application/app-balloting.js` | A | domain (`phase`, `policies`, `refusals`), `ports.js`, `retry-transaction.js`, `session.js` |
| `app-counts` | `src/application/app-counts.js` | A | domain (`phase`, `policies`), `session.js` |
| Credential verifier | `src/infrastructure/credential-verifier.js` | I | `node:crypto` |
| Clock adapters | `src/infrastructure/clock.js` | I | `domain/values.js` |
| Random source | `src/infrastructure/random.js` | I | `domain/values.js`, `node:crypto` |
| Simulated delivery | `src/infrastructure/delivery-simulated.js` | I | `application/ports.js` (port shape) |
| Release delivery | `src/infrastructure/delivery-release.js` | I | `application/ports.js` (port shape) |
| Failing delivery | `src/infrastructure/delivery-failing.js` | I | `application/ports.js` (port shape) |
| Transaction observer | `src/infrastructure/observer.js` | I | `application/ports.js` (port shape) |
| Schema | `src/infrastructure/store/schema.js` | I | — |
| Store error classification | `src/infrastructure/store/store-errors.js` | I | `application/ports.js` |
| Database adapter | `src/infrastructure/store/database.js` | I | `node:sqlite`, `node:fs`, `node:path`, `application/ports.js`, the store repositories, the schema |
| Form store | `src/infrastructure/store/form-store.js` | I | `store-errors.js` |
| Ballot store | `src/infrastructure/store/ballot-store.js` | I | `store-errors.js` |
| Account store | `src/infrastructure/store/account-store.js` | I | `store-errors.js` |
| Sign-in store | `src/infrastructure/store/sign-in-store.js` | I | `node:crypto`, `credential-verifier.js` |
| Audit store | `src/infrastructure/store/audit-store.js` | I | — |
| HTTP server | `src/web/server.js` | W | `node:http`, `web/wire.js` |
| Routes | `src/web/routes.js` | W | `web/wire.js`, `web/serialize.js` |
| Wire formats | `src/web/wire.js` | W | — |
| Response shaping | `src/web/serialize.js` | W | `web/wire.js` |
| Configuration | `src/composition/config.js` | C | — |
| Composition root | `src/composition/create-system.js` | C | every layer |
| Release composition | `src/composition/release.js` | C | every layer |
| Release command | `src/main.js` | C | `composition/release.js` |
| Provisioning command | `src/provision-administrator.js` | C | `infrastructure/*`, `composition/config.js` |

---

## 3. The dependency rule, and how this implementation keeps it

`docs/04-architecture.md` §2.3 states the rule as a rule about imports. The implementation keeps it
literally, and the review can check it with one search:

| Module group | May import | Must not import |
|---|---|---|
| `domain/*` | other `domain/*` modules, language value types only | anything from `application/`, `infrastructure/`, `web/`, `composition/`, and any `node:` module |
| `application/*` | `domain/*`, `application/*` (its ports and its own helpers) | `infrastructure/`, `web/`, `composition/`, any `node:` module |
| `infrastructure/*` | the domain, the application's port definitions, its own files, `node:` built-ins | `web/`, `composition/`, and any application operation module |
| `web/*` | its own files; it receives the application operations as values | `domain/`, `infrastructure/`, `composition/`, any store, clock, delivery or refusal decision |
| `composition/*`, `main.js`, `provision-administrator.js` | everything | nothing — this is the one place allowed to see every layer |

The command used to check that no forbidden edge exists is a search for import statements, run
from the repository root:
`Get-ChildItem src/server/src -Recurse -Filter *.js | Select-String -Pattern '^import'`.
The module review of
`docs/04-architecture.md` §2.3 additionally checks:

- that each refusal code is produced by an application operation through a domain decision;
- that no business rule exists in `web/` or `infrastructure/`;
- that no account identifier is passed to a recorded-ballot repository (`ballot-store.js` has no
  parameter that could carry one);
- that no test-only binding is reachable from a route (there is no route that reads the clock,
  selects a delivery outcome, pauses a transaction or reads the store).

Two structural decisions of the implementation are worth stating here because they are not in the
design documents:

1. **Zero runtime dependencies.** The brief allows at most one (`express`); `node:http` is
   sufficient for 15 routes and removes an install step, a lockfile and a supply-chain surface. The
   cost is that the router and the body/cookie handling are ~200 lines of `web/` code instead of a
   framework import; that cost is visible in one module (`web/server.js`).
2. **One connection per operation, WAL journaling.** `node:sqlite` is synchronous, and one
   connection can hold one transaction. The pausable-transaction arrangement (C-11) needs two
   transactions open at the same time, so the store opens a connection per operation and closes it
   after; WAL means a reader does not block the first-released writer, which is what makes the
   chosen release order in TST-7 produce the outcome the test expects. The design fixes the
   required properties (ADR-9) and leaves the engine and connection handling to the implementation;
   this is recorded in `store/database.js`.

---

## 4. Domain layer

The domain is pure rules and value types. It imports nothing except other domain modules, reads no
clock, generates no randomness, touches no store, knows no transport and produces no interface
text (ADR-5, `docs/04-architecture.md` §2.1). Every refusal code is returned from here as a value.

### 4.1 `domain/refusals.js` — the refusal-code vocabulary

**Purpose.** Hold the sixteen stable refusal codes of `docs/02-specification.md` §3.0 as the one
vocabulary the system may use.

**Design rationale.** The codes are observable behaviour and the tests assert them exactly. If a
code were written as a string literal at its use site, a rename in one place would produce an
undocumented code that no test knows and no interface documents; the review could not tell an
invented code from a typo. The alternative — checking codes against a list in the presentation
layer — would put a domain decision in presentation. One frozen set in the domain is the cheapest
place that both the policies and the presentation can be checked against.

**Implementation.** A frozen object `REFUSAL_CODE` with one named member per code, a frozen array
`REFUSAL_CODES` in the specification's order, and `isRefusalCode`. The array order is not used for
precedence — precedence is the order of the checks inside each policy function.

**Interface.**
- `REFUSAL_CODE` — frozen record, e.g. `REFUSAL_CODE.FORM_CLOSED === 'form_closed'`.
- `REFUSAL_CODES` — frozen `string[]`, the sixteen codes.
- `isRefusalCode(value) → boolean`.

**Depends on / must never do.** Depends on nothing. Must never contain a precedence order, an
operation name, or interface text; those belong to `domain/policies.js`.

**Tests.** Covered indirectly by every refusal assertion: TST-4, TST-8, TST-9, TST-11, TST-12,
TST-13, TST-14, TST-17, TST-18, TST-19, TST-21, TST-22, TST-23, TST-24, TST-25, TST-27, TST-29,
TST-30, TST-31.

### 4.2 `domain/values.js` — the instant and identifier value types

**Purpose.** Define the two values every rule and store operation is built from: an instant as an
integer number of milliseconds since the Unix epoch in UTC, and an opaque identifier as 32 lower-case
hexadecimal characters (16 random bytes).

**Design rationale.** ADR-3 needs a time value that compares correctly and is passed in, never
read; ADR-1 and the data model §8 need identifiers that are unguessable, not sequences and not
derived from personal data. Giving both a documented shape in the domain means the random adapter
can assert its own output, the transport documentation has one shape to state, and a future change
of shape is a change here plus the documents rather than a hunt through the code.

**Implementation.** `OPAQUE_IDENTIFIER_PATTERN` is the anchored regular expression;
`isOpaqueIdentifier` and `isInstantValue` are the predicates. No conversion to or from text happens
in the domain — the ISO-8601 wire form is the presentation layer's job (C-3), so the domain has no
date handling at all.

**Interface.**
- `OPAQUE_IDENTIFIER_PATTERN` — `RegExp` for `[0-9a-f]{32}`.
- `isOpaqueIdentifier(value) → boolean`.
- `isInstantValue(value) → boolean` (a safe integer).

**Depends on / must never do.** Depends on nothing. Must never parse or format date text, read a
clock, or generate a value — those are the adapters' and the presentation layer's jobs.

**Tests.** Planned: TST-9, TST-13, TST-23 and the unknown-reference forms of C-17 rely on the
documented identifier shape; TST-15 … TST-22 rely on the injected instant. Not asserted directly by
an acceptance test.

### 4.3 `domain/masked-phone.js` — the masked-phone value type

**Purpose.** The only phone representation the presentation layer can obtain: a masked string that
does not reveal the stored value.

**Design rationale.** FR-33 requires every interface that shows a phone number to show a masked
one, and FR-32 limits personal data to a name and one phone number. If masking were left to the
client, a future screen could render the full number by mistake; making it a domain function the
application must call before returning means the full number never crosses the layer boundary
(ADR-5, invariant I-10). The shape of the mask is a design matter the specification leaves open
(FR-33 note), so it is decided once, here.

**Implementation.** Keep the last two characters visible and replace every other character with
`*` when the stored text is at least six characters; a stored text shorter than six characters is
fully masked — otherwise the "mask" would reveal a short value entirely. (The shape of the mask is a
design matter the specification leaves open, FR-33 note; `docs/06-ux-design.md` §4.6, delivered
during this increment, fixes it, and this module follows it.) The rule works on arbitrary text,
because the specification invents no phone-number format (gap G-11, ADR-6), so the mask cannot
assume digits or a length.

**Interface.**
- `maskPhoneNumber(phoneNumber) → string`.

**Depends on / must never do.** Depends on nothing. Must never validate or normalise a phone
number (that would be a format rule the requirements do not state) and must never be given a stored
value to return.

**Tests.** Planned: TST-33 (masking), TST-32 (personal-data minimality, indirectly).

### 4.4 `domain/phase.js` — the phase function

**Purpose.** The single definition of `not_open`, `open` and `closed`, and the remaining interval
to the closing time.

**Design rationale.** ADR-3 makes the phase a pure function of the two stored instants and the
one instant the server sampled. A stored flag or a scheduled job would be a second authority that
could disagree (the rejected designs C2 and C3 of ADR-3). Keeping the function alone and pure is
what lets the controlled-clock tests (TST-15 … TST-22) be deterministic: there is no other place a
phase decision can come from.

**Implementation.** `phaseOf` checks `now < opensAt` first and `now >= closesAt` second. The order
matters for a voting form whose closing time is at or before its opening time (gap G-6): before the
opening instant the phase is `not_open` even when the instant is also at or after the closing
instant, because ADR-3 places the earlier condition first. `remainingMilliseconds` clamps at zero.
The `PHASE` record names the three values; no interface text is produced.

**Interface.**
- `PHASE` — frozen `{NOT_OPEN: 'not_open', OPEN: 'open', CLOSED: 'closed'}`.
- `phaseOf(opensAt, closesAt, now) → 'not_open'|'open'|'closed'`.
- `remainingMilliseconds(closesAt, now) → number` (≥ 0).

**Depends on / must never do.** Depends on nothing. Must never read a clock, accept a client time,
or decide whether a countdown is displayed — the display rule belongs to the application's form
view (FR-15, AC-16.x).

**Tests.** Planned: TST-12, TST-15, TST-16, TST-17, TST-20, TST-21, TST-22, TST-29, TST-30.

### 4.5 `domain/policies.js` — the per-operation ordered decisions

**Purpose.** One pure policy per operation, each returning the ordered decision the specification's
precedence table fixes (`docs/02-specification.md` §3.0; `docs/04-architecture.md` §8).

**Design rationale.** The precedence is part of the observable behaviour: a ballot on a
non-existent closed form must be `form_not_found`, not `form_closed`, and the tests assert the
first applicable code. If each application operation wrote its own `if` chain, the precedence would
be repeated five times and could drift between the ballot path, the counting paths and the
administrative paths; the review would have to compare each chain with the table. One function per
operation is the single place the table exists, and it is pure, so a unit test can drive every
precedence permutation without a store, a clock or a request.

**Implementation.** Each function takes the facts the caller gathered and returns the first
refusal code, `null`, or a decision object (the cast returns the accepted option reference; the live
count returns availability). The checks run in the specification's order:
- cast: `not_signed_in → form_not_found → form_not_open → form_closed → invalid_option →
  multiple_options → already_voted`; the option-ownership check precedes the multiple-options
  check, and "more than one option" counts distinct option references.
- changes: `not_administrator → form_not_found → form_closed → options_frozen` (the options-frozen
  condition applies only to the options change; the closing-time change is allowed while open).
- delete: `not_administrator → form_not_found → form_has_ballots`.
- sign-in start: `account_not_found`; sign-in completion: `code_delivery_failed` before
  `wrong_sign_in_code`; administrator sign-in: `wrong_credentials`.
- account creation: `not_administrator → phone_taken`.
- live count: `not_administrator → form_not_found`, then availability by phase (the design's
  answer to gap G-9); final count: `not_signed_in → form_not_found → final_count_not_available`.

`positionedOptionSet` is the option-set rule: the position is the order the administrator supplied
and there is no label-uniqueness or minimum rule (gaps G-7, G-11).

**Interface.** One exported function per operation:
`administratorOnlyDecision`, `castBallotDecision`, `changeVotingFormDecision`,
`deleteVotingFormDecision`, `createAccountDecision`, `startVoterSignInDecision`,
`completeVoterSignInDecision`, `administratorSignInDecision`, `reissueSignInCodeDecision`,
`liveCountDecision`, `finalCountDecision`, `positionedOptionSet`. The complete argument and result
shapes are in the module's JSDoc.

**Depends on / must never do.** Depends on `domain/phase.js` and `domain/refusals.js` only. Must
never read a store, a clock, a delivery outcome or a request; must never return interface text; must
never introduce a code the refusal vocabulary does not contain.

**Tests.** Planned: the refusal and precedence criteria — TST-4, TST-8, TST-9, TST-11, TST-12,
TST-13, TST-14, TST-17, TST-18, TST-19, TST-21, TST-22, TST-23, TST-24, TST-25, TST-27, TST-29,
TST-30, TST-31.

---

## 5. Application layer

One operation per use-case step. The application authorises the requester, runs the transaction,
samples the clock through the port, asks the domain for decisions, calls the repositories, maps
store outcomes to refusal codes and returns a value. It contains no SQL, no provider call and no
rendering (`docs/04-architecture.md` §2.1).

### 5.1 `application/ports.js` — the port definitions and the store-outcome vocabulary

**Purpose.** Define the contracts the application owns and the infrastructure implements: the clock,
the random source, the delivery port, the transaction observer, the unit of work and the repository
bundle; and the vocabulary in which a repository reports a store rejection.

**Design rationale.** The ports are what make the test arrangements bindings rather than edits
(ADR-12). They also carry the rule the repository review needs: a constraint rejection is a *fact*
(`STORE_CONFLICT`), which the application maps to the specified refusal code, and a store contention
is an *exception* (`StoreContentionError`), which the retry rule handles and which must never be
turned into a refusal. Putting both shapes in one module means every adapter and every operation
agrees on them, and the store never chooses a code. `rolledBack(outcome)` exists for exactly one
case — the cast transaction must be able to undo the who-voted insert when the ballot insert fails —
and is documented here rather than invented inside the balloting module.

**Implementation.** Exports the frozen `STORE_CONFLICT` record (`duplicate`, `reference`,
`has_ballots`), the `StoreContentionError` class, and the rollback request helpers. Everything else
in this module is the documented port contract in comments: the application never imports a concrete
adapter, so the contract is the only thing that can be shared.

**Interface.**
- `STORE_CONFLICT` — frozen `{DUPLICATE: 'duplicate', REFERENCE: 'reference', HAS_BALLOTS: 'has_ballots'}`.
- `StoreContentionError` — `class extends Error`, thrown by the transaction runner.
- `rolledBack(outcome) → object` — the transaction callback's "produce this outcome, commit nothing".
- `rollbackOutcome(value) → object|undefined` — used only by the store adapter.

**Depends on / must never do.** Depends on nothing. Must never import an adapter, and must never
name a refusal code — the fact codes are not refusal codes and the mapping belongs to the
operations.

**Tests.** Not covered by an acceptance test directly; every operation and adapter test depends on
this contract.

### 5.2 `application/session.js` — the sign-in subject convention

**Purpose.** Resolve a sign-in row into the three facts every operation needs: is the sign-in
completed, is it an administrator subject, is it a voter-account subject (and which account).

**Design rationale.** Ten operations ask "who is asking", and the rule is the same for all of them:
only a *completed* sign-in grants anything, the subject kind is read from the sign-in record and
never from a request field (ADR-8), and a started voter sign-in does not count as signed in
(FR-25, invariant I-11). Repeating that rule in five modules would let one copy drift into accepting
a started sign-in; one helper keeps the boundary in one place.

**Implementation.** A pure function over the row `{subject_kind, subject_ref, state}` (or
`undefined` when the cookie named no known sign-in). It returns `completed`, `isAdministrator`,
`isVoterAccount` and `accountRef` (only for a completed account subject).

**Interface.**
- `sessionSubject(signInRow) → {completed, isAdministrator, isVoterAccount, accountRef}`.

**Depends on / must never do.** Depends on nothing. Must never accept a subject kind or an account
reference from a request, and must never treat a started sign-in as completed.

**Tests.** Planned: TST-14, TST-24, TST-25, TST-29, TST-30, TST-31 (all of which observe the
consequence of the subject rule).

### 5.3 `application/retry-transaction.js` — the transaction retry rule

**Purpose.** Run one writing operation as one transaction, restarting the whole transaction from the
beginning when the store reports contention.

**Design rationale.** ADR-2 step 7 fixes the rule for the cast — "restart the whole transaction from
step 1; never resume from a pre-check made in the failed attempt" — and ADR-10 relies on the same
behaviour when a cast and a deletion race. The two racing operations must not implement the rule
differently: if one resumed from a stale pre-check, its check and its write would no longer be in
one transaction, which is exactly the gap the design's second line of defence exists to close. One
helper also makes the attempt number available to the observer, so a test's pause predicate can
pause the first attempt only and the retry can run without a second hold (C-11).

**Implementation.** Loops up to `MAX_ATTEMPTS` (8) calling `unitOfWork.write(fn)`; catches only
`StoreContentionError`; yields for `RETRY_DELAY_MILLISECONDS` (2) before the restart so the
operation that holds the lock can commit. Any other error, and every refusal returned by the
callback, is not retried. If the attempts are exhausted the last contention is rethrown and reaches
the transport as a system fault, not as a refusal. The constants are implementation parameters, not
requirement numbers.

**Interface.**
- `withTransactionRetry({unitOfWork, attempt, maxAttempts?, delay?}) → Promise<outcome>`; `attempt`
  is `(transaction, attemptNumber) => Promise<outcome>`.

**Depends on / must never do.** Depends on `application/ports.js` only. Must never decide a
refusal, never retry a refusal, and never hold the transaction open across an await other than the
observer's declared pause.

**Tests.** Planned: TST-7, TST-19 (the two criteria that need the retry to turn a contended first
attempt into the specified outcome).

### 5.4 `application/app-identity.js` — administrator sign-in, voter sign-in, re-issue

**Purpose.** The identity operations of FR-8 and FR-23 … FR-28: administrator sign-in, voter sign-in
start and completion, the recorded-failure list, and the administrator's code re-issue.

**Design rationale.** Sign-in state, the audit events the requirements name and the delivery call
have to be written together or not at all, and the delivery adapter must not be chosen here (ADR-4:
the identity module never names a provider). Keeping the operations together means the
`account_not_found → code_delivery_failed → wrong_sign_in_code` precedence is split across the two
steps of one flow rather than across unrelated modules, and the audit trail's content — exactly the
three events the requirements name and no ballot event — is written in one place (ADR-1, data model
§3.8).

**Implementation.** Delivery happens before the sign-in state is written, so no store write lock is
held across network I/O; the state and its audit event are then written in one transaction. If the
process died between a successful delivery and the write, a code exists that matches nothing and the
voter starts again — the cheaper failure, and not a requirement violation. The sign-in code is
hashed by the sign-in store; the plaintext exists only in the delivered message and the response to
the voter. A failed delivery is reported with `code_delivery_failed` but the started sign-in is
still recorded and its session reference still returned, so the administrator can re-issue (FR-27,
UC-13). The re-issue replaces the code and records the re-issue; a completed or unknown reference is
reported as a transport-level input error, because the specification defines no refusal for it. The
response to the administrator never contains the code (data model §3.7).

**Interface.** `createIdentityOperations({unitOfWork, randomSource, delivery})` returns:
`signInAdministrator({secret})`, `startVoterSignIn({phoneNumber})`,
`completeVoterSignIn({sessionRef, code})`, `listFailedSignIns({sessionRef})`,
`reissueSignInCode({sessionRef, signInRef})`. Each returns `{ok: true, data, sessionRef?}` or
`{ok: false, refusal}` (plus the `inputError` case above).

**Depends on / must never do.** Depends on the domain's masked phone, policies and refusal
vocabulary, the ports and the session helper. Must never name a provider, decide whether a code is
displayed (that is the adapter's property), store a plaintext code, apply a sign-in or code expiry
(ADR-7), or write an audit event for anything other than the three named kinds.

**Tests.** Planned: TST-8, TST-23, TST-24, TST-25, TST-26, TST-27, TST-28, TST-33.

### 5.5 `application/app-accounts.js` — account creation

**Purpose.** The administrator-only creation of a voter account with a name and one phone number
(FR-31, FR-32, FR-33).

**Design rationale.** The one-account-per-number rule has two lines of defence (the pre-check and
the store's unique index) and must produce the same refusal from both (ADR-6, ADR-9). Keeping the
operation separate from the identity module keeps the personal-data handling in one place: the full
phone number is used only for the lookup and the insert, and only the masked value leaves the
module.

**Implementation.** The administrator check runs first (policy order); the exact-text lookup
produces `phone_taken` on the readable path, and the unique-index rejection from the insert is
mapped to the same code. The generated account reference is stored and never returned — no delivered
operation takes an account reference, and the ballot path must never accept one (ADR-1).

**Interface.** `createAccountsOperations({unitOfWork, randomSource})` returns
`createAccount({sessionRef, name, phoneNumber})`.

**Depends on / must never do.** Depends on the domain's masked phone, policy and refusal
vocabulary, the ports, the retry rule and the session helper. Must never normalise or validate the
phone-number format (gap G-11), never add a name-uniqueness rule, never return the full number or
the account reference, and never write an account outside this operation.

**Tests.** Planned: TST-31, TST-32, TST-33.

### 5.6 `application/app-forms.js` — creating, viewing, changing and deleting voting forms

**Purpose.** The administrative operations of FR-1, FR-9 … FR-13, FR-15, FR-16, FR-20, FR-22 and the
selection list the use cases assume.

**Design rationale.** This is the only write path for a voting form and its options
(`docs/04-architecture.md` §2.3). Every change is decided by the domain policy for its operation and
written in the same transaction, because a check separated from the write it justifies is exactly
the gap the option-freeze and closing-time rules could slip through (ADR-3, ADR-9). Deletion has no
phase rule — the only protection the requirements state is the recorded ballots (ADR-10) — and its
count and delete are in one transaction with the declarer restrict rule as the second line. The
form view is the one place the countdown value is built, so the FR-15/FR-16 asymmetry cannot drift
between the view and the list.

**Implementation.** Read operations sample the clock once before the transaction and use that single
instant for every form in the response. Write operations sample it once at the start of the
operation; the policy decides the refusal from that instant and the response's phase is computed
from the same value. `remaining_ms` is `null` before opening, the positive interval while open, and
`0` from the closing instant (FR-15 forbids a value before opening; C-16 forbids omitting the zero
state at and after closing). The delete operation's observer pause is after the ballot count and
before the delete (C-11); a restrict-rule rejection is mapped to `form_has_ballots`, a zero-change
delete to `form_not_found`. The option set is replaced as a whole, positions assigned from the
supplied order.

**Interface.** `createFormOperations({unitOfWork, clock, randomSource, observer})` returns
`listVotingForms()`, `viewVotingForm({formRef})`, `createVotingForm({sessionRef, name, opensAt,
closesAt})`, `changeOptions({sessionRef, formRef, labels})`,
`changeClosingTime({sessionRef, formRef, closesAt})`, `deleteVotingForm({sessionRef, formRef})`.

**Depends on / must never do.** Depends on the domain's phase rule, policies and refusal
vocabulary, the retry rule and the session helper. Must never write a form outside these operations,
never add a phase rule to deletion, never refuse a closing-time value (gap G-6), never add an
option-count limit (gap G-7), and never reach the store except through the unit of work.

**Tests.** Planned: TST-1, TST-2, TST-9, TST-10, TST-11, TST-12, TST-13, TST-15, TST-16, TST-20,
TST-22.

### 5.7 `application/app-balloting.js` — the one cast operation

**Purpose.** The single write path for a recorded ballot and a who-voted record (FR-3 … FR-7,
FR-17, FR-18, FR-19, FR-21, FR-25, FR-35, FR-36).

**Design rationale.** **This module is the single-ballot guard, and it has no independent runtime
second line.** The who-voted row — whose primary key is (voting form, account) — and the recorded
ballot are inserted in one transaction; the store's unique constraint decides every simultaneous
attempt, and the duplicate pre-check exists only so a polite sequence gets a readable
`already_voted`. If this transaction is ever split, if the who-voted insert is moved after the
ballot insert, or if a second write path to either record appears, the one-ballot rule is gone and
the unlinkable records cannot prove it afterwards (ADR-1, ADR-2, CR-13, invariant I-4). The module
is separate from `app-forms` and `app-counts` because the write surface must have exactly one home:
that separation is what the review checks.

**Implementation.** The instant is sampled *inside* each attempt, because a contention retry must
re-run every pre-check against the current time and the current store state (ADR-2 step 7). The
flow is: resolve the sign-in subject; read the form, its options and the who-voted record; call the
pure cast policy; then the observer's declared pause (after all pre-checks, before the first write);
then insert the who-voted row and map a duplicate rejection to `already_voted`; then insert the
recorded ballot with a fresh random nonce and map a foreign-key rejection to `form_not_found`, in
which case the who-voted insert is rolled back with the ballot. The request never carries an account
identifier — the account comes only from the sign-in — and the response carries the fact that the
ballot was recorded, with no ballot reference, nonce or receipt (ADR-1, FR-3).

**Interface.** `createBallotingOperations({unitOfWork, clock, randomSource, observer})` returns
`castBallot({sessionRef, formRef, optionRefs})`.

**Depends on / must never do.** Depends on the domain's phase rule, policies and refusal
vocabulary, the ports, the retry rule, the session helper and the observer port. Must never accept
an account reference in a parameter, never expose a "write ballot" or "write who-voted" operation
separately, never write a time, sequence or account-derived value, and never bypass the policy order.

**Tests.** Planned: TST-3, TST-4, TST-5, TST-6, TST-7, TST-12, TST-17, TST-18, TST-19, TST-21,
TST-25, TST-35, TST-36; TST-19 is mandatory.

### 5.8 `application/app-counts.js` — the live count and the final count

**Purpose.** The one count computation, presented twice: administrator-only while the form is open
(FR-29) and any signed-in subject from the closing instant (FR-30).

**Design rationale.** ADR-11 makes every count a per-option aggregate computed at read time from the
recorded ballots, so a count cannot disagree with the ballots and there is no second source of truth.
Both presentations are in one module so the numbers are structurally the same and only the audience
and phase rules differ. The read is a `read` transaction so a multi-option aggregate sees one
snapshot, and it writes nothing, so reading a count leaves no record.

**Implementation.** The live count authorises the administrator subject first, then the form, then
the phase: while open it returns the aggregate; before opening and after closing it succeeds and
reports `count_available: false` (the design's answer to gap G-9 — no refusal is invented). The
final count requires any completed sign-in and only from the closing instant; otherwise
`final_count_not_available`. Zero is a number: every option of the form is returned.

**Interface.** `createCountOperations({unitOfWork, clock})` returns `liveCount({sessionRef,
formRef})` and `finalCount({sessionRef, formRef})`.

**Depends on / must never do.** Depends on the domain's phase rule and policies, and the session
helper. Must never store a count, never expose a cut other than per voting form and per option
(ADR-11), and never write.

**Tests.** Planned: TST-5, TST-29, TST-30.

---

## 6. Infrastructure layer

The infrastructure implements the application's ports and reports facts. It contains no business
rule, no refusal decision, no phase decision and no interface text (`docs/04-architecture.md` §2.1).

### 6.1 `infrastructure/credential-verifier.js` — the administrator secret verifier

**Purpose.** Build and verify the salted, deliberately slow verifier of the administrator's secret
(ADR-8, data model §3.6).

**Design rationale.** ADR-8 requires that the plaintext secret is never stored and that the verifier
is salted and slow. The construction is the implementation's choice; scrypt is memory-hard, slow and
in the standard library. Keeping it a separate module means the provisioning command (which writes)
and the sign-in path (which reads) use exactly the same construction, so the two cannot drift.

**Implementation.** scrypt with a random 16-byte salt and a 64-byte key, stored as
`scrypt$<salt hex>$<hash hex>`. Verification parses the stored string, recomputes with the stored
salt and compares with `timingSafeEqual`; a malformed stored string matches nothing. No secret or
default secret appears in source.

**Interface.** `createCredentialVerifier(secret) → string`;
`verifyCredential(secret, storedVerifier) → boolean`.

**Depends on / must never do.** Depends on `node:crypto`. Must never log, return or store the
plaintext, and must never introduce a default credential.

**Tests.** Planned: TST-8 (administrator sign-in); the provisioning act itself is C-9.

### 6.2 `infrastructure/clock.js` — the clock adapters

**Purpose.** The release binding (the system clock) and the test binding (a controllable clock) for
the application's clock port.

**Design rationale.** ADR-3 and ADR-12 make the clock a composition binding so that boundary tests
are deterministic and so that a phase decision cannot read ambient time. The controllable clock is
not a capability: no route reads or sets it (C-2, ES-6), and the release composition does not
contain it.

**Implementation.** `createSystemClock()` returns a frozen `{kind: 'system', now}`. The controllable
clock stores one integer instant and offers `now` (what operations sample), `set`, `advance` and
`read` (for the test to assert what the server will observe). Invalid instants are refused by the
adapter on creation and on set.

**Interface.** `createSystemClock()`; `createControllableClock(initialInstant?)` →
`{kind, now(), set(instant), advance(ms), read()}`.

**Depends on / must never do.** Depends on `domain/values.js` for the instant check. Must never be
used by the domain, never consult a store or network time, and never be reachable through the
interface.

**Tests.** Planned: TST-15, TST-16, TST-17, TST-20, TST-21, TST-22 and the closing-time edges of
TST-6, TST-29, TST-30.

### 6.3 `infrastructure/random.js` — the random source

**Purpose.** Opaque identifiers, ballot nonces and sign-in codes from a cryptographically secure
generator.

**Design rationale.** ADR-1 requires the ballot nonce to be random and unrelated to the voter, the
ballot or the time; the data model §8 requires every identifier to be random, unguessable and not a
sequence. A port keeps the domain deterministic and keeps the randomness an explicit composition
property rather than an accident. The adapter asserts its own output against the documented
identifier shape so a broken source fails loudly instead of writing a malformed reference.

**Implementation.** 16 random bytes as 32 lower-case hex characters for identifiers and nonces; six
decimal digits from `randomInt` for the sign-in code (an implementation choice — no requirement
fixes a length or alphabet).

**Interface.** `createSecureRandom()` → frozen `{kind, opaqueRef(), ballotNonce(), signInCode()}`.

**Depends on / must never do.** Depends on `node:crypto` and `domain/values.js`. Must never derive a
value from personal data, a counter or a time, and must never return a sequence.

**Tests.** Planned: TST-23 (code generation), TST-35 and TST-36 (nonce unrelated to the account).

### 6.4 `infrastructure/delivery-simulated.js` — the simulated delivery adapter

**Purpose.** The default delivery adapter until release: the code is returned to the sign-in
operation for the voter's screen and recorded in the audit trail; nothing is sent anywhere.

**Design rationale.** FR-23 and journal entry 005 require simulated delivery until release, and
ADR-4 requires the showing of the code to be a property of the adapter rather than a conditional in
the identity module. This adapter has no transport at all, so "no text message is sent" is
structural. It exposes `displayCode`; the release adapter has no such value, which is what keeps the
release path unable to display a code (FR-26).

**Implementation.** `deliver({code})` resolves `{outcome: 'delivered', route: 'simulated',
displayCode: code}`. The identity operation puts the code in the voter's response only and the audit
event records it with route `simulated` (data model §3.8); the administrator-facing re-issue response
deliberately drops it.

**Interface.** `createSimulatedDelivery()` → `{kind, deliver(request)}`.

**Depends on / must never do.** Depends on the delivery port's shape only. Must never send anything,
never be bound in the release composition when the release route is required, and never be reachable
through a request.

**Tests.** Planned: TST-23, TST-28.

### 6.5 `infrastructure/delivery-release.js` — the release delivery adapter and the recording transport

**Purpose.** The real text-message delivery of FR-26 through the chosen service (Twilio's documented
Messages API), with an injectable transport so the offline contract check can capture the exact
request without network access.

**Design rationale.** ADR-4 confines the provider's request shape and the network call to one
adapter: the identity module never names a provider, and the release path contains no code that
displays a code. C-6 adds the recording transport — the contract test must assert the delivered
request against the provider's documentation, so the request must be constructible and capturable
offline; mocking the provider transport without checking the request would prove the mock, not the
request. The message wording is configuration (a `{code}` template), because wording belongs to
`docs/06-ux-design.md`, which does not exist in this increment.

**Implementation.** `deliver` builds a `POST` to
`{endpoint}/2010-04-01/Accounts/{accountSid}/Messages.json` with Basic authentication and a
`application/x-www-form-urlencoded` body of `To`, `From`, `Body`; a 2xx response is delivered, any
other status or a transport throw is a delivery failure (reported, recorded and recoverable by a
re-issue, FR-27). A failure carries a reason category (`transport_error` or `provider_rejected`) as
the port contract of ADR-4 declares; the application does not store it, because the data model keeps
only `delivered`/`failed` on the sign-in record. The adapter never returns the code.
`createRecordingTransport` records requests and returns a configured status, opening no connection;
`createHttpTransport` is the real fetch-based transport for the release composition.

**Interface.** `createReleaseDelivery({transport, accountSid, authToken, fromNumber,
messageTemplate, endpoint?}) → adapter`; `createHttpTransport({fetchImplementation?}) → transport`;
`createRecordingTransport({status?}) → {kind, requests, send(request)}`.

**Depends on / must never do.** Depends on no project module (the transport is injected). Must never
be bound with the recording transport in the release composition, never display the code, never
hard-code message wording, and never let the provider's shape leak outside this module.

**Tests.** Planned: TST-26.

### 6.6 `infrastructure/delivery-failing.js` — the failing delivery adapter

**Purpose.** A test-composition-only adapter that fails chosen delivery attempts deterministically
and records every attempt so the test can count them (FR-27, ADR-4, C-6).

**Design rationale.** TST-27 needs "fail the first attempt" and, after the re-issue, "succeed the
second". A deterministic adapter that counts attempts and delegates the rest to another adapter makes
that arrangement possible without editing the code under test, which is what ADR-4's rejected option
D1 would have required. It is not part of the release composition and no request can select it.

**Implementation.** `createFailingDelivery({failAttempts, delegate, route})`: attempts are numbered
from 1; an attempt in `failAttempts` (or any attempt when no delegate is bound) returns a failure
with the configured route and the reason category `configured_failure`; every other attempt is
delegated (normally to the simulated adapter) and its outcome is recorded. `attempts` is the recorded
evidence the test reads.

**Interface.** `createFailingDelivery({failAttempts?, delegate?, route?})` → `{kind, attempts,
deliver(request)}`.

**Depends on / must never do.** Depends on the delivery port's shape only. Must never be bound in
the release composition and never be reachable through a route (ES-6).

**Tests.** Planned: TST-27 (the only test that uses it).

### 6.7 `infrastructure/observer.js` — the transaction observer adapters

**Purpose.** The release binding (a no-op that cannot block) and the test binding (a pausable
observer) for the transaction observer port (ADR-12 arrangement 4, C-11).

**Design rationale.** "At the same moment" must be reproducible, not hoped for: without a pause
point a passing TST-19 might only prove that two requests did not overlap (ADR-12). The observer is
an application-level seam passed through the transaction, not part of the domain; the release
composition binds the no-op and the test composition binds the pausable one. The pause event carries
the zero-based attempt number, because a contended transaction is retried and would otherwise pause
again — a test's predicate normally pauses attempt 0 only.

**Implementation.** The no-op resolves immediately. The pausable observer records holds
(`operation`, `formRef`, `accountRef`, `attempt`, `released`, `releasedAt`), lets a test wait for a
number of holds, release one by index or all, and reset the record for a second race. The release
composition can never receive it through `createReleaseSystem`.

**Interface.** `createNoopObserver()` → `{kind, afterPreChecks()}`;
`createPausableObserver({pauseOn?}) → {kind, holds, waitForHold(count), release(index), releaseAll(),
reset(), afterPreChecks(event)}`.

**Depends on / must never do.** Depends on the observer port's shape only. Must never be reachable
through the interface, and the no-op must never block.

**Tests.** Planned: TST-7, TST-19 (C-11).

### 6.8 `infrastructure/store/schema.js` — the stored schema

**Purpose.** The relational form of `docs/05-data-model.md` §3: the eight record types, their
columns, constraints, indexes and the insert-only triggers.

**Design rationale.** The schema is the design's second line of defence (ADR-9, ADR-10): uniqueness
on the phone number and the who-voted pair; the composite (form, option) reference that makes a
cross-form ballot unrepresentable; the restrict rules that make a ballot-bearing form immortal; the
singleton key on the administrator identity. Two implementation choices are load-bearing:
**every record type is `WITHOUT ROWID`**, because an ordinary SQLite table carries an implicit
monotonically increasing row identifier and on `recorded_ballot`/`ballot_right` that value would be
exactly the cast-order sequence AC-36.2 forbids (C-8 requires the inspection to prove its absence);
and the **insert-only records are enforced by `BEFORE UPDATE`/`BEFORE DELETE` triggers** that abort,
rather than left as a convention. A store clock is never used for any decision (ADR-3).

**Implementation.** `SCHEMA_STATEMENTS` is an ordered list of idempotent statements (`IF NOT
EXISTS`), executed by the database adapter on every start so a restart preserves and never resets the
store. The data-model absences are visible in the DDL: no account, time or sequence column on a
ballot; no ballot, time or sequence on a who-voted record; no count, phase, expiry or timestamp
column anywhere; the audit trail's delivery route is a closed set and a code value may only be
recorded on the simulated route.

**Interface.** `SCHEMA_STATEMENTS` — frozen `string[]`.

**Depends on / must never do.** Depends on nothing. Must never add a column the data model forbids,
never use the store's clock, and never drop or weaken a constraint the design relies on.

**Tests.** Planned: TST-5, TST-7, TST-13, TST-19, TST-31, TST-32, TST-35, TST-36 (the inspection
criteria inspect this schema's result).

### 6.9 `infrastructure/store/store-errors.js` — store outcome classification

**Purpose.** Turn the engine's errors into the three facts the application may act on: contention,
a constraint rejection, or a system fault.

**Design rationale.** The design draws a hard line: contention is not a refusal (the transaction
retries, ADR-2 step 7), a constraint rejection is a fact mapped to the specified code (architecture
§8 note 2), and everything else must stay a system fault rather than be disguised as a refusal. The
classification exists once, so no repository and no operation re-implements the engine's error-code
arithmetic and gets it subtly different.

**Implementation.** SQLite reports extended result codes; the primary code is the low byte. Primary
`SQLITE_BUSY`/`SQLITE_LOCKED`, and the extended codes for unique/primary-key and foreign-key
constraints, are recognised; contention becomes `StoreContentionError` (wrapped so the retry rule
can catch it), an unmapped constraint stays an error (a defect, not a refusal), anything else is
re-thrown untouched.

**Interface.** `isStoreContention(error)`, `isUniqueConstraint(error)`,
`isForeignKeyConstraint(error)`, `classifyStoreError(error)`.

**Depends on / must never do.** Depends on `application/ports.js` for the error class. Must never
choose a refusal code and never swallow an error it cannot classify.

**Tests.** Planned: TST-7, TST-19, TST-31 exercise the mappings indirectly.

### 6.10 `infrastructure/store/database.js` — the store adapter and transaction runner

**Purpose.** Open the store, create the schema when missing, and run each operation as one
transaction on its own connection.

**Design rationale.** ADR-9 fixes the required properties — durable commit, real transactions,
enforced uniqueness and foreign keys, no store clock — and leaves the engine to the implementation.
`node:sqlite` provides them. One connection per operation is the implementation choice that makes
the pausable transaction arrangement possible (C-11 needs two transactions open at once) and keeps
operations independent; WAL journaling means a reader does not block the commit of the first-released
writer, which is what makes the chosen release order of TST-7 produce the expected outcome. The
transaction runner decides nothing: it begins, calls the callback with the repository bundle, commits,
or rolls back on any thrown error or on the callback's explicit rollback request.

**Implementation.** `createStore({path})` creates the parent directory, opens one connection to set
WAL and `synchronous = FULL`, executes the schema, closes it, and returns
`{path, read(fn), write(fn), close()}`. Each call opens a `DatabaseSync` connection with
`foreign_keys = ON` and `busy_timeout = 0` (the engine must report contention immediately rather than
block the single JavaScript thread), runs `BEGIN`, the callback, then `COMMIT` or `ROLLBACK`, and
closes the connection. `read` and `write` share the runner; the distinction is documentary (a read
callback must not write). `close()` is a documented no-op because connections are per operation. The
durable file is what makes a stop and start preserve every record (FR-6, C-12).

**Interface.** `createStore({path}) → {path, read(fn), write(fn), close()}`; the callback receives
the repository bundle `{forms, ballots, ballotRights, accounts, signIns, audit,
administratorIdentity}`.

**Depends on / must never do.** Depends on `node:sqlite`, `node:fs`, `node:path`, the application's
rollback helper, the schema and the store repositories. Must never decide a refusal, never interpret
a row, never use the store's clock and never hold a connection beyond one operation.

**Tests.** Planned: TST-6 (durability), TST-7 and TST-19 (transactions and contention), and every
inspection criterion through the file (C-8).

### 6.11 `infrastructure/store/form-store.js` — the voting-form and option statements

**Purpose.** The only statements that touch `voting_form` and `option`.

**Design rationale.** Confining the form write surface to one module is what lets the review say
that only `app-forms` can create, change or delete a voting form (`docs/04-architecture.md` §2.3).
The deletion outcome is reported as a fact (`deleted`/`has_ballots`/`not_found`) because the
restrict rule is the ADR-10 second line and its rejection must be mapped to `form_has_ballots`, not
surface as a fault.

**Implementation.** Prepared statements for list, get, insert, closing-time update, option listing,
whole-set replacement (delete then insert in the caller's transaction), ballot count and delete.
The delete catches a foreign-key rejection and reports `has_ballots`; a zero-change delete reports
`not_found`. No phase logic and no clock appear here.

**Interface.** `createFormStore(connection) → {list, get, insert, updateClosingTime, optionsOf,
replaceOptions, countBallots, delete}`.

**Depends on / must never do.** Depends on `store-errors.js`. Must never decide a phase, a refusal or
a form's deletability; must never write a ballot or a who-voted record.

**Tests.** Planned: TST-1, TST-2, TST-9, TST-10, TST-11, TST-12, TST-13, TST-15, TST-16, TST-20,
TST-22, TST-29, TST-30.

### 6.12 `infrastructure/store/ballot-store.js` — the recorded-ballot and who-voted statements

**Purpose.** The only statements that touch `recorded_ballot` and `ballot_right`.

**Design rationale.** This is where the design's unlinkability becomes code shape: the recorded
ballot repository takes no account identifier in any parameter, so there is no call through which a
pairing could be written (ADR-1, invariant I-5). The only read of recorded ballots is the per-option
aggregate counts are made from (ADR-11) — there is no statement that returns an individual ballot.
The who-voted insert is the single-ballot guard; its rejection is reported as `duplicate` and mapped
to `already_voted` (ADR-2 step 6).

**Implementation.** `insert` maps a foreign-key rejection to `{conflict: 'reference'}`;
`countByOption` is a `LEFT JOIN` from the form's options to the ballots, so an option with no ballots
is returned with a zero count and the order is the presentation order. The who-voted repository
offers the duplicate pre-check (`exists`) and the guard insert (`insert`, unique rejection →
`duplicate`). No update or delete statement exists, and the schema's triggers would refuse one.

**Interface.** `createBallotStore(connection) → {insert, countByOption}`;
`createBallotRightStore(connection) → {exists, insert}`.

**Depends on / must never do.** Depends on `store-errors.js`. Must never accept an account
identifier in a recorded-ballot parameter, never store or return a time or sequence, never expose a
list of who voted, and never update or delete either record.

**Tests.** Planned: TST-3, TST-4, TST-5, TST-7, TST-18, TST-19, TST-29, TST-30, TST-35, TST-36.

### 6.13 `infrastructure/store/account-store.js` — the account statements

**Purpose.** Create an account and look one up by its exact stored phone number or its reference.

**Design rationale.** ADR-6 makes the phone number the sign-in identifier, matched as exact text
with no format rule; the unique index is the store's line for FR-31 and its rejection must be
mapped to `phone_taken`. Two statements only — there is no account lifecycle and no account view
(confirmed out of scope), so a list, update or delete statement would be surface without a use.

**Implementation.** Lookups are `WHERE phone_number = ? COLLATE BINARY`, so comparison is exact text
and case-sensitive as the data model requires. The insert maps a unique rejection to
`{conflict: 'duplicate'}`.

**Interface.** `createAccountStore(connection) → {findByPhone, findById, insert}`.

**Depends on / must never do.** Depends on `store-errors.js`. Must never normalise text, never list
or update accounts, and never store a second personal value.

**Tests.** Planned: TST-31, TST-32.

### 6.14 `infrastructure/store/sign-in-store.js` — the sign-in state and the administrator identity

**Purpose.** Store and read the sign-in rows the cookie refers to, the code digests, the delivery
outcomes and the one administrator verifier.

**Design rationale.** ADR-7 makes the sign-in state the only thing that grants a subject, and the
data model forbids storing the plaintext code or any time value on it. Hashing here keeps the
plaintext out of the store and keeps the digest comparison out of the application layer.
The delivery outcome is a fact the administrator's failure list is built from (FR-27, data model
§3.7). The administrator identity is read here and written only by the provisioning command, so no
application operation can create or change it (ADR-8).

**Implementation.** Create hashes the code (SHA-256) and stores `delivery_state`; `matchesCode`
hashes the presented text and compares with `timingSafeEqual`; `complete` consumes the code (sets
`completed`, nulls the digest and delivery state); `setCode` replaces the current code on re-issue;
`listFailedVoterSignIns` joins started voter sign-ins with a failed delivery to the account for the
name and number (the application masks it); the administrator sub-object verifies the secret against
the provisioned verifier and exposes `provision(verifier)` for the out-of-band command only. There is
no statement that updates a completed sign-in back to started.

**Interface.** `createSignInStore(connection) → {create, get, matchesCode, complete, setCode,
listFailedVoterSignIns, administratorIdentity: {verifySecret, provision}}`.

**Depends on / must never do.** Depends on `node:crypto` and `credential-verifier.js`. Must never
store a plaintext code, a time or a validity end, never expose a code digest to the application, and
must never write the administrator identity except through `provision`.

**Tests.** Planned: TST-8, TST-23, TST-24, TST-25, TST-27 (and TST-32 through the absence of
personal data on the record).

### 6.15 `infrastructure/store/audit-store.js` — the audit trail

**Purpose.** Append the three events the requirements name.

**Design rationale.** ADR-1 and the data model make the audit trail's content a requirement: no
ballot-cast event, no time, no sequence beyond the opaque event reference, and the delivery target
recorded by account reference rather than a copy of the number (FR-32). The schema's triggers make
it append-only in software; it is not tamper-evident and the design does not claim that.

**Implementation.** One insert statement; the columns are exactly `event_ref`, `event_kind`,
`sign_in_ref`, `account_ref`, `delivery_route`, `code_value`.

**Interface.** `createAuditStore(connection) → {insert}`.

**Depends on / must never do.** Depends on nothing. Must never update or delete, never write a cast
event, and never copy personal data.

**Tests.** Planned: TST-23, TST-27, TST-36.

---

## 7. Presentation layer (`web`)

The presentation layer parses a request, resolves the session reference, calls one application
operation and renders the result or the refusal. It contains no business rule, no store access, no
clock, no delivery call and no refusal decision (ADR-5).

### 7.1 `web/server.js` — the HTTP server

**Purpose.** The Node HTTP server: route dispatch, request-body reading, cookie parsing and setting,
and the two response envelopes.

**Design rationale.** The brief permits one runtime dependency (`express`); the routing surface is
15 routes, so `node:http` is used and the deliverable has no install step. Keeping the transport
concerns here means the application never sees a request or a cookie. Two envelopes are the whole
contract: `{refusal: "<code>"}` for a refusal with the documented status, and
`{transport_error: "<kind>", message}` for a transport problem (C-4, C-5). Requests are handled
concurrently, which the concurrency arrangement (C-11) requires.

**Implementation.** `createWebServer({routes, host, port})` returns `{port, start, stop}`. The
listener finds the route by method and path (a path match with the wrong method returns 405 with the
allowed methods), reads a JSON body for body methods, parses the session cookie, calls the handler,
and writes JSON with `Cache-Control: no-store`; a refusal sets the session cookie only when the
operation established one (the delivery-failure path). A `TransportError` is written with its own
status and kind; any other error is a 500 `system_fault` and is logged server-side. `stop` closes
the listener and drops idle keep-alive sockets.

**Interface.** `createWebServer({routes, host?, port?}) → {port, start(), stop()}`.

**Depends on / must never do.** Depends on `node:http` and `web/wire.js`. Must never call an
application operation other than through the route table, never decide a refusal, and never expose
a seam (no route reads the clock, selects a delivery outcome, pauses a transaction or reads the
store).

**Tests.** Planned: every HTTP-level criterion exercises this module; C-4, C-5, C-15 and C-18 are
its own arrangements.

### 7.2 `web/routes.js` — the route table

**Purpose.** One route per delivered operation: parse the request into the operation's inputs, call
exactly one application operation, render the result.

**Design rationale.** The route table is the delivered surface, and C-14 requires a finite register.
Keeping the table in one file means `docs/08-api.md` can be checked against it route by route and
that no handler can reach a repository (it receives only the operations object). The refusal-to-
status mapping is documented here once; the code is carried through unchanged (C-4).

**Implementation.** Fifteen routes for the operations of `docs/08-api.md`. `REFUSAL_STATUS` maps each
of the sixteen codes to its documented HTTP status; a code missing from the table is a defect and is
surfaced as a fault. Body validation is delegated to `web/wire.js`; the application's result is
rendered as a success body (status 200 or 201), a refusal body with its status, or a transport-level
input error (the one application result with no refusal code). Success bodies never contain a
refusal field; a refusal body never contains success fields.

**Interface.** `REFUSAL_STATUS` — frozen record; `createRoutes(operations) → route[]`, where each
route is `{method, pattern, handle({body, params, sessionRef})}`.

**Depends on / must never do.** Depends on `web/wire.js` and `web/serialize.js`. Must never reach a
store, clock, delivery adapter or domain module, and must never change a refusal code or invent a
capability.

**Tests.** Planned: every endpoint-level criterion; this module is the object of C-14, C-18 and
C-20.

### 7.3 `web/wire.js` — request parsing, cookies and transport errors

**Purpose.** Parse the wire formats and raise the transport-level error type.

**Design rationale.** The design fixes the transport-level error as *not* a refusal
(architecture §5.3): a malformed body or a missing field must be distinguishable from all sixteen
codes (C-5), and the instants must be machine-readable and parseable (C-3). One module for the wire
formats means the conversion between ISO-8601 UTC text and the domain's epoch milliseconds exists in
one place, and the refusal channel cannot be confused with a parse error.

**Implementation.** A JSON body reader with an empty-body default and a 1 MiB limit;
`TransportError` with a status and a kind (`malformed_request`, `body_too_large`, `unknown_route`,
`method_not_allowed`); strict ISO-8601 UTC parsing (a literal `Z`, converted to epoch milliseconds);
a required-string validator; an optional string-array reader for `option_refs` (absent means "no
option named", so AC-4.3 reaches the operation); an option-label reader; a cookie reader for
`election_session`; the session `Set-Cookie` value (Path, HttpOnly, SameSite=Lax, no expiry per
ADR-7); and `formatInstant` for responses.

**Interface.** `TransportError`; `malformedRequest(message)`; `readCookie(request, name?)`;
`sessionCookie(signInRef)`; `readJsonBody(request)`; `requireString(body, field)`;
`requireInstant(body, field)`; `optionalStringArray(body, field)`; `requireOptionLabels(body, field)`;
`formatInstant(epochMilliseconds)`.

**Depends on / must never do.** Depends on nothing. Must never validate a business rule, never invent
a refusal code, and never decide anything about the session beyond reading the cookie value.

**Tests.** Planned: C-3, C-4, C-5 and C-17; every request-construction test uses the documented
formats.

### 7.4 `web/serialize.js` — response shaping

**Purpose.** Render the application's values on the wire.

**Design rationale.** The application returns instants as epoch milliseconds (the domain value type);
the wire uses ISO-8601 UTC text (C-3). Keeping the conversion in one module means a response field is
renamed or dropped in one place only, and the count and form shapes the tests read are visible
together. The phrase "the interface wording" does not appear here: the server returns codes and
facts, and the UX design owns every sentence the client shows (the UX document does not exist in this
increment).

**Implementation.** `formView` renders a form view (instants as text, the phase, `remaining_ms` and
the options); `formList` renders the selection list (name, instants, phase — no countdown value);
`countRows` renders the per-option aggregate rows.

**Interface.** `formView(view) → object`; `formList(forms) → {forms}`; `countRows(rows) → object[]`.

**Depends on / must never do.** Depends on `web/wire.js`. Must never compute a phase, a count or a
mask; those values arrive already decided.

**Tests.** Planned: C-13's data items (`phase`, `remaining_ms`, counts) and TST-33 for the masked
phone value that passes through unchanged; the rendering itself is the client's.

---

## 8. Composition root

### 8.1 `composition/config.js` — configuration from the environment

**Purpose.** Read the deployment configuration and refuse an incomplete one.

**Design rationale.** The brief requires configuration from the environment with development
defaults that are obviously not production. Keeping it in one module means `main.js`,
`provision-administrator.js` and the release binding report agree on the same variables. No secret has a
default in source; the variables required only at release are required only when the release route is
selected, so a development run needs no credentials and a release route without them fails at
startup rather than at the first sign-in.

**Implementation.** `loadConfig(environment)` returns the store path, host, port, delivery route and
(depending on the route) the SMS account/token/from/template/endpoint. `resolveStorePath` is the
single store-path rule, shared with provisioning. The development defaults are
`data/election.sqlite`, `127.0.0.1`, port 3000 and the simulated delivery route.

**Interface.** `loadConfig(environment?) → config`; `resolveStorePath(environment?) → string`.

**Depends on / must never do.** Depends on nothing. Must never contain a secret or a production
credential default, and must never be readable through the interface.

**Tests.** Planned: C-19 (the binding report) and TST-26 (the release route).

### 8.2 `composition/create-system.js` — the programmatic entry point

**Purpose.** Compose the system from a binding configuration (C-1) and return the running system,
handles to the bound adapters, the binding report and `start`/`stop`.

**Design rationale.** C-1 requires the composition root to be constructible from the test harness:
the tests must bind a clock, a delivery adapter or a transaction observer as values, without editing
source, patching globals or using a test-only route (ADR-12). One entry point serves the release
composition and the test composition, which is what stops the tests from exercising a system shape
the customer does not get. The binding report is the release-configuration read of C-19.

**Implementation.** `createSystem(bindings)` creates the store, binds the clock, random source,
delivery adapter and observer (defaults: system clock, secure random, simulated delivery, no-op
observer), builds the five operation groups, builds the route table and the HTTP server, and returns
`{bindings, handles, port, start, stop}`. `startSystem` composes and starts. There is no argument
that changes a business rule; only the adapters are substitutable.

**Interface.** `createSystem({store: {path}, http?, clock?, randomSource?, delivery?, observer?,
mode?}) → system`; `startSystem(bindings) → Promise<system>`. `system`:
`{bindings, handles: {clock, randomSource, delivery, observer, store}, port, start(), stop()}`.

**Depends on / must never do.** Depends on every layer by design. Must never contain a business rule,
and must never be reachable through the delivered interface.

**Tests.** Not a criterion of its own; every integration test uses it (C-1, C-8 … C-12, C-15 … C-20).

### 8.3 `composition/release.js` — the release composition

**Purpose.** Bind only the release adapters, from configuration, and report what would be bound.

**Design rationale.** C-19 and ADR-12 require the release composition to be showable as containing
only release adapters. A separate factory that accepts no bindings is that guarantee in code: there
is no parameter through which a controllable clock, a failing delivery adapter or a pausing observer
can enter, and the delivery route is the only choice configuration makes. `describeReleaseBindings`
is the documented configuration read; `node src/main.js --check-bindings` prints it without opening
a store or a socket.

**Implementation.** `describeReleaseBindings(environment)` returns `{mode: 'release', store, http,
clock: 'system', randomSource: 'secure', delivery: <route>, observer: 'noop'}`.
`createReleaseSystem(environment)` builds the delivery adapter from the route (simulated before
release, the Twilio-shaped release adapter at release) and calls `createSystem` with the release
adapters only.

**Interface.** `describeReleaseBindings(environment?) → object`; `createReleaseSystem(environment?)
→ system`.

**Depends on / must never do.** Depends on the composition root and the release adapters. Must never
accept a test binding, and the release route must never contain a simulated or failing delivery
adapter.

**Tests.** Planned: TST-26, C-19, and the TST-45 seam-isolation check.

### 8.4 `main.js` — the runnable release command

**Purpose.** Start the release composition and print the binding report; `--check-bindings` prints
the report and exits.

**Design rationale.** The brief requires a runnable command, and C-19 requires a documented
configuration read. The command is also the process model the delivery assumes: one process over one
store, stopped and started again against the same path for the durability arrangement (C-12).

**Implementation.** Top-level-await ESM. `--check-bindings` prints the release binding report and
exits. Otherwise it composes and starts the release system, prints the listening address and the
binding report, and stops cleanly on `SIGINT`/`SIGTERM`. Configuration comes from the environment
(see `src/server/README.md`).

**Interface.** A command: `node src/main.js [--check-bindings]`.

**Depends on / must never do.** Depends on `composition/release.js`. Must never contain a business
rule, never accept a test binding and never expose an interface operation.

**Tests.** Planned: C-12 (stop and start), C-19 (the printed report), TST-6.

### 8.5 `provision-administrator.js` — the out-of-band provisioning command

**Purpose.** Create or re-provision the one administrator identity from an operator-supplied secret
(ADR-8, C-9).

**Design rationale.** ADR-8 requires the identity to be created out of band, not through the
interface: a route that could create an administrator would be a customer-visible capability the
requirements do not define. A documented command is the setup act; without it every
administrator-only criterion is blocked (C-9).

**Implementation.** Reads `ELECTION_ADMINISTRATOR_SECRET` (required, no default), resolves the store
path, creates the store schema if missing, hashes the secret with a fresh salt and writes the
singleton row through the repository's provisioning method. Running it again re-provisions, which is
the only recovery route because account lifecycle is out of scope.

**Interface.** A command: `ELECTION_ADMINISTRATOR_SECRET=... node src/provision-administrator.js`.

**Depends on / must never do.** Depends on the store adapter, the credential verifier and the
configuration. Must never be reachable as a route, and must never ship a default secret.

**Tests.** Planned: C-9; used by every administrator-only criterion (TST-8, TST-14, TST-29, TST-31
and the others).

---

## 9. The test arrangements of `docs/09b-test-constraints.md`

`docs/09b-test-constraints.md` §1 asks the implementer to record, before the tests are written, how
each constraint is provided or that it cannot be. This section is that record. Every seam below is a
composition binding or a process operation; none is a route, a request field or a screen (ES-6,
C-20).

| Item | Provided by | Where it is documented |
|---|---|---|
| **C-1** programmatic composition entry point | `composition/create-system.js`: `createSystem(bindings)` / `startSystem(bindings)`, returning `{bindings, handles, port, start, stop}` | `src/server/README.md`; this document §8.2 |
| **C-2** injectable clock | `infrastructure/clock.js`: `createControllableClock()` with `set`, `advance`, `read`; bound through `createSystem({clock})`. Every operation samples once at its start; the domain cannot read a clock | §6.2 |
| **C-3** machine-readable instants through the delivered operations | Creation and closing-time operations accept ISO-8601 UTC text; the form view returns `opens_at`, `closes_at` and `remaining_ms` in the same representation | `docs/08-api.md` |
| **C-4** refusal channel with the exact code | `web/routes.js` `REFUSAL_STATUS` and the `{refusal: "<code>"}` envelope; no layer transforms a code | `docs/08-api.md` §2 |
| **C-5** request shapes that reach the domain decisions | `option_refs` optional and defaulting to `[]` so AC-4.3 reaches the operation; `<option_refs>` elements are only checked for being strings, so unknown-but-well-formed references reach the policy; malformed bodies use `transport_error` | `docs/08-api.md` §2, §3 |
| **C-6** delivery port with three adapters and a recording transport | `delivery-simulated.js`, `delivery-release.js` (`createRecordingTransport`), `delivery-failing.js`; the release adapter returns no code | §6.4, §6.5, §6.6 |
| **C-7** inspectable audit trail | `audit_event` with `event_ref`, `event_kind`, `sign_in_ref`, `account_ref`, `delivery_route`, `code_value` (simulated only); no cast event; no time column | §6.15, §6.8 |
| **C-8** direct read-only inspection of the stored records | A SQLite file; open read-only with `node:sqlite` `new DatabaseSync(path, {readOnly: true})`. All eight record types and every column are plain values; `recorded_ballot` and `ballot_right` are `WITHOUT ROWID`, so the engine exposes no implicit ordinal (`SELECT rowid` fails) and the inspection can prove it. No application-level encryption or encoding except the code digest the data model requires | `src/server/README.md`; §6.8 |
| **C-9** documented provisioning step | `src/provision-administrator.js`, requiring `ELECTION_ADMINISTRATOR_SECRET`; writes the singleton row; no route can create or change it | §8.5 |
| **C-10** per-test isolation | Each test creates its own store file under a temporary directory and passes `store.path` to `startSystem`; no test depends on another. **Limit:** the store is always a file — SQLite's `:memory:` database is private to one connection, which would make C-8 (inspect the same file) and C-11 (two concurrent paused transactions) impossible. C-10 explicitly allows a temporary file; this deviation from "in memory as the default" is reported | §9.1 |
| **C-11** concurrent requests with a pausable transaction boundary | Concurrent HTTP handlers + `infrastructure/observer.js` `createPausableObserver({pauseOn})`; pause points: cast = after every refusal pre-check, before the first write; delete = after the ballot count, before the delete. The observer records holds and release times, and the event carries the attempt number so retries do not pause | §6.7, §5.5, §5.7; `docs/04-architecture.md` §7 ES-2; ADR-12 |
| **C-12** stop and start with records preserved | `system.stop()` then a new `startSystem` against the same file path; WAL + `synchronous = FULL`; schema creation is idempotent and never resets | §6.10; `src/server/README.md` |
| **C-13** interface observation hooks, display granularity, freezable client timer | **Partially provided.** The server provides the machine-readable values the hooks observe: `phase`, `remaining_ms` (null before opening, positive while open, `0` from the closing instant), counts, and the masked phone in JSON. The rendered countdown, the display hook and the freezable client timer are client-side and belong to the later client increment. `docs/06-ux-design.md` (delivered during this increment) now fixes the display granularity at one second (§4.1) and the rendered values the client must expose; **the client half is not provided in this round** | `docs/08-api.md`; `docs/06-ux-design.md` §4.1; reported in §10 |
| **C-14** complete machine-checkable surface registers | **Provided for the server.** `docs/08-api.md` lists every operation, its request and success shape and every refusal it can return; the route table and status map are the implementation's register. The UX message register is `docs/06-ux-design.md` §4.2 (delivered during this increment); the audit that checks the two registers against a built client is a later round's | `docs/08-api.md` §7; `docs/06-ux-design.md` §4.2 |
| **C-15** form view without a completed sign-in | `GET /api/forms/{form_ref}` and `GET /api/forms` have no sign-in gate | `docs/08-api.md` |
| **C-16** zero rendering at the closing instant | The form view returns `phase: "closed"` and `remaining_ms: 0` at exactly the closing instant (ADR-3 makes that instant closed); the client's obligation not to omit the zero state is a UX item | `docs/08-api.md` |
| **C-17** opaque identifiers and unknown-reference behaviour | Identifiers are 32 lower-case hex characters from `node:crypto`; an unknown form reference returns `form_not_found`, an unknown option reference returns `invalid_option`, an unknown phone number returns `account_not_found`, and a well-formed unknown sign-in reference on re-issue returns a transport-level `input_error` (no refusal code is defined for it) | `docs/08-api.md` |
| **C-18** complete interface reference the tests can call | `docs/08-api.md`: addressing, cookie behaviour, request shapes, success fields, refusal sets, status mapping | `docs/08-api.md` |
| **C-19** release composition containing only release adapters | `composition/release.js`: no test binding can enter; `describeReleaseBindings` and `node src/main.js --check-bindings` report the bindings | §8.3, §8.4 |
| **C-20** no seam reachable through the delivered interface | No route reads or sets the clock, selects a delivery outcome, pauses or orders a transaction, reads the store or reveals a sign-in code at release; the release composition has no such binding to reach | `docs/08-api.md` §6 |

### 9.1 The one arrangement that is provided differently than the constraint describes

**C-10's "the default integration store is in memory".** The delivered store is always a file, and
the per-test isolation C-10 requires is provided by a unique temporary file per test. This is the
implementation limit of the chosen engine, not a decision to weaken the arrangement: `node:sqlite`'s
in-memory database is private to the connection that created it, so an in-memory store could not be
inspected by the direct read-only path C-8 requires (`the same engine and file the delivered system
uses`) and could not hold two concurrent transactions, which C-11 requires. C-10 itself allows "an
in-memory store **or a temporary file**". The verifier should treat `store.path` as a required
binding per test.

### 9.2 The five arrangements of the specification (`docs/02-specification.md` §7.2, ES-2)

| Arrangement | Provided by |
|---|---|
| 1. Control of the system's notion of the current time | C-2: the controllable clock binding |
| 2. Known opening and closing times for a voting form | C-3: the ordinary creation and closing-time operations |
| 3. Deterministic sign-in-code delivery failure | C-6: the failing adapter with its attempt plan and delegate |
| 4. Simultaneous ballot attempts and a delete at the same moment as a cast | C-11: genuine concurrent requests plus the pausable transaction observer |
| 5. A stop and start with the stored records preserved | C-12: the durable file store and the composition's `stop`/`start` |

---

## 10. What has no automated test coverage

Two honest categories.

**Not covered by an acceptance criterion at all (by the specification's own design):**

- `docs/02-specification.md` §7.2 NE-1: FR-34 (the phone number's only use) is evidenced by a
  recorded inspection, not a test. The server gives that inspection its objects: the phone number
  has one stored home (`account.phone_number`), the sign-in lookup is one exact-text statement, the
  delivery record references the account, and no other statement touches the number.
- `docs/02-specification.md` §7.2 NE-2: the real-handset leg of FR-26 is exercised only at release.
  The offline request-shape check is TST-26, and the request shape is documented in
  `docs/08-api.md`.
- `docs/02-specification.md` §7.2 NE-3: the wider claim that no other stored record holds personal
  data is inspected, not tested. The schema's column sets are the inspection's object.
- `docs/02-specification.md` §7.2 NE-4: the limit of the ballot–account correlation check is stated
  in the specification; the server's contribution is the absence of any pairing, time or sequence
  column and the `WITHOUT ROWID` keys.

**Modules with no acceptance test of their own (covered indirectly or not at all):**

| Module | Coverage |
|---|---|
| `domain/values.js` | Not covered directly; its shapes are exercised by the unknown-reference and identifier assertions (C-17) |
| `application/ports.js` | Not covered directly; it is the contract every operation and adapter test depends on |
| `web/serialize.js` | Not covered directly; its output is what the interface-evidence criteria read |
| `composition/create-system.js` | Not covered as a criterion; every integration test uses it (C-1) |
| `composition/config.js` | Covered indirectly by the release-binding check (C-19) and TST-26 |
| `web/wire.js`, `web/server.js`, `web/routes.js` | Covered by every endpoint-level criterion and by C-3, C-4, C-5, C-15, C-18, C-20 — there is no separate unit test planned |
| `infrastructure/credential-verifier.js` | Covered by TST-8 (administrator sign-in) and C-9 (provisioning) |
| `domain/refusals.js` | Covered indirectly by every refusal assertion |

### 10.1 Interface gaps found when `docs/06-ux-design.md` arrived during this increment

`docs/06-ux-design.md` was written by `dg-ux` while this increment was being implemented. It is a
client design, so it does not change the server's delivered behaviour, but it depends on two things
the delivered surface does not provide. Both are **interface questions, not implementation
decisions**, so they are escalated to `dg-design` rather than invented here:

1. **Reading the requester's own sign-in state (D-15, the session bar on every screen).** The
   design assumes the interface can render whether the browser is signed in, and as which kind of
   subject. The server's cookie is an opaque reference and no delivered operation reports the
   subject it resolves to; the sign-in operations are the only place the subject is established.
   The UX design records this itself as a boundary question (E-4, ES-1) and a session model is
   escalated there; a session-state read would be a new capability, which `docs/04-architecture.md`
   §5.1 does not list.
2. **Re-fetching the pending simulated sign-in code (D-12, S3 after a re-issue).** The UX copy for
   `code_delivery_failed` tells the voter that when the code is re-issued they can reload the page
   to see the new code. The only operation that returns a code in the simulated composition is the
   sign-in start, which creates a new sign-in and a new code; there is no operation that reports the
   current pending code for an existing sign-in. Providing one would be a new capability (and in the
   release composition it must not exist at all), so it needs a design decision before the client
   increment can implement that screen state.

Neither gap blocks the server deliverable or its own acceptance criteria. They are recorded so the
client increment starts from a decided interface rather than a guess, and so the gate sees them as
findings rather than as omissions.
