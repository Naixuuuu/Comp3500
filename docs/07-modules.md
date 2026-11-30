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
| Pending-code provider | `src/infrastructure/pending-code-simulated.js` | I | `application/ports.js` (port shape) |
| HTTP server | `src/web/server.js` | W | `node:http`, `node:fs/promises`, `node:path`, `web/wire.js` |
| Routes | `src/web/routes.js` | W | `web/wire.js`, `web/serialize.js`, `web/sign-in-state.js` |
| Wire formats | `src/web/wire.js` | W | — |
| Response shaping | `src/web/serialize.js` | W | `web/wire.js` |
| Sign-in-state shapes | `src/web/sign-in-state.js` | W | — |
| Configuration | `src/composition/config.js` | C | `node:url` |
| Composition root | `src/composition/create-system.js` | C | every layer |
| Release composition | `src/composition/release.js` | C | every layer |
| Release command | `src/main.js` | C | `composition/release.js` |
| Provisioning command | `src/provision-administrator.js` | C | `infrastructure/*`, `composition/config.js` |
| Client shell and router | `src/web/assets/app.js` | B | `api.js`, `countdown.js`, `dom.js`, `messages.js`, `pages-*.js`, `ui.js` |
| Client API wrapper | `src/web/assets/api.js` | B | — (the HTTP interface only) |
| Client message register | `src/web/assets/messages.js` | B | — |
| Client formatting | `src/web/assets/format.js` | B | — |
| Client countdown | `src/web/assets/countdown.js` | B | `format.js` |
| Client DOM helpers | `src/web/assets/dom.js` | B | — |
| Client shared UI | `src/web/assets/ui.js` | B | `dom.js`, `format.js`, `messages.js` |
| Client public screens | `src/web/assets/pages-public.js` | B | `api.js` via the context, `countdown.js`, `dom.js`, `format.js`, `messages.js`, `ui.js` |
| Client administrator screens | `src/web/assets/pages-admin.js` | B | `api.js` via the context, `dom.js`, `format.js`, `messages.js`, `ui.js` |
| Client shell and stylesheet | `src/web/index.html`, `src/web/assets/styles.css` | B | — |

`B` is the browser client. The client lives in `src/web/` (the deliverable the lead named), not under
`src/server/`; it is presentation code with its own module boundary: it may use the browser platform
and call the HTTP interface, and it imports **no** server module.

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
| `src/web/*` (browser client) | its own modules; the browser platform; the JSON interface over `fetch` | any server module (`src/server/**`), any `node:` module, any direct store or session access; it never decides a refusal or a phase |
| `composition/*`, `main.js`, `provision-administrator.js` | everything | nothing — this is the one place allowed to see every layer |

The command used to check that no forbidden edge exists is a search for import statements, run
from the repository root:
`Get-ChildItem src/server/src -Recurse -Filter *.js | Select-String -Pattern '^import'` and
`Get-ChildItem src/web -Recurse -Filter *.js | Select-String -Pattern '^import'`.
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
   sufficient for 16 API routes and the static client, and removes an install step, a lockfile and a
   supply-chain surface. The cost is that the router, the body/cookie handling and the static
   serving are ~350 lines of `web/` code instead of a framework import; that cost is visible in one
   module (`web/server.js`). The client follows the same rule: native ES modules, the DOM and `fetch`,
   no build step and no framework.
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
- cast: `not_signed_in → form_not_found — form_not_open — form_closed — invalid_option —  multiple_options — already_voted`; the option-ownership check precedes the multiple-options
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
case — the cast transaction must be able to undo the who-voted insert when the ballot insert fails — and is documented here rather than invented inside the balloting module.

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
start and completion, the recorded-failure list, the administrator's code re-issue, and the
sign-in-state read of ADR-13 (with ADR-14's simulated pending code).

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

**Interface.** `createIdentityOperations({unitOfWork, randomSource, delivery, pendingCodeProvider})`
returns: `signInAdministrator({secret})`, `startVoterSignIn({sessionRef, phoneNumber})`,
`completeVoterSignIn({sessionRef, code})`, `listFailedSignIns({sessionRef})`,
`reissueSignInCode({sessionRef, signInRef})` and `readSignInState({sessionRef})`. Each returns
`{ok: true, data, sessionRef?}` or `{ok: false, refusal}` (plus the `inputError` case above).

**The sign-in-state read (ADR-13, ADR-14).** It takes no subject argument — only the cookie reference
resolved by presentation — and returns the caller's own administrator/voter state, the masked phone
number of the account concerned, the delivery outcome of its own sign-in code and the delivery mode.
It reads `sign_in` and the caller's own `account` row only; it never reads a ballot, a who-voted
record or a count, and returns no sign-in reference or account reference (invariant I-16). The
pending simulated code is added only when the composition bound the simulated pending-code provider;
the provider is the simulated delivery adapter's transient memory (`pending-code-simulated.js`), so
the release composition has no provider and the read's release shape has no `pending_code` member
(invariant I-17). Completing a sign-in clears the pending code, and starting a replacement sign-in
clears the replaced one's code — the two places the transient memory could otherwise outlive its
browser.

**Depends on / must never do.** Depends on the domain's masked phone, policies and refusal
vocabulary, the ports, the session helper and (optionally) the pending-code provider port. Must never
name a provider, decide whether a code is displayed (that is the adapter's property), store a
plaintext code, apply a sign-in or code expiry (ADR-7), expose the sign-in reference or another
subject's state (ADR-13), or write an audit event for anything other than the three named kinds.

**Tests.** Planned: TST-8, TST-23, TST-24, TST-25, TST-26, TST-27, TST-28, TST-33; the new read is
covered by `tests/route/sign-in-state.test.js` (the verifier's suite) for the endpoint, its scoping,
the simulated/release shapes and the pending-code lifetime.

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

**Interface.** `createSystemClock()`; `createControllableClock(initialInstant?)` → `{kind, now(), set(instant), advance(ms), read()}`.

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

**Implementation.** `deliver({signInRef, code})` records the code in an in-memory map keyed by the
sign-in reference and resolves `{outcome: 'delivered', route: 'simulated', displayCode: code}`. The
identity operation puts the code in the voter's response only and the audit event records it with
route `simulated` (data model §3.8); the administrator-facing re-issue response deliberately drops
it. The map is ADR-14's pending-code memory: `pendingCode(signInRef)` and
`clearPendingCode(signInRef)` expose it to the pending-code provider, and it is never written to the
store (the sign-in record holds only a digest; the audit trail is the recorded copy). It is replaced
on a re-issue and cleared by the application on completion or replacement. The release adapter has
no such map and no such methods, which is what makes the release composition unable to expose a code.

**Interface.** `createSimulatedDelivery()` → `{kind, route: 'simulated', deliver(request),
pendingCode(signInRef), clearPendingCode(signInRef)}`.

**Depends on / must never do.** Depends on the delivery port's shape only. Must never send anything,
never be bound in the release composition when the release route is required, never persist the
pending code, and never be reachable through a request.

**Tests.** Planned: TST-23, TST-27, TST-28; the pending-code retention is covered by the verifier's
`tests/route/sign-in-state.test.js`.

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
`docs/06-ux-design.md`; the delivered template is the deployment's, not a literal in source.

**Implementation.** `deliver` builds a `POST` to
`{endpoint}/2010-04-01/Accounts/{accountSid}/Messages.json` with Basic authentication and a
`application/x-www-form-urlencoded` body of `To`, `From`, `Body`; a 2xx response is delivered, any
other status or a transport throw is a delivery failure (reported, recorded and recoverable by a
re-issue, FR-27). A failure carries a reason category (`transport_error` or `provider_rejected`) as
the port contract of ADR-4 declares; the application does not store it, because the data model keeps
only `delivered`/`failed` on the sign-in record. The adapter never returns the code, and it exposes
`route: 'release'` but **no pending-code memory**: the release composition therefore binds no
pending-code provider and the sign-in-state read has no `pending_code` member (ADR-14).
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
evidence the test reads. When the delegate is the simulated adapter, the adapter exposes the same
pending-code view (`pendingCode`/`clearPendingCode`) by delegation, so a test composition that
simulates delivery failures still supports ADR-14's read.

**Interface.** `createFailingDelivery({failAttempts?, delegate?, route?})` → `{kind, route, attempts,
deliver(request), pendingCode?, clearPendingCode?}`.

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
offers the duplicate pre-check (`exists`) and the guard insert (`insert`, unique rejection — `duplicate`). No update or delete statement exists, and the schema's triggers would refuse one.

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

### 6.16 `infrastructure/pending-code-simulated.js` — the pending-code provider port view

**Purpose.** Expose the simulated delivery adapter's transient pending-code memory as a port the
application can ask for the caller's own current code (ADR-14).

**Design rationale.** ADR-14 requires the pending simulated code to be supplied by the delivery
adapter that delivered it, not stored as a second copy, and requires the release composition to have
"no binding" that can return a plaintext code. A small provider module is that binding: it exists
only when the bound delivery adapter is the simulated one (directly, or as a failing test adapter's
delegate) and the route is `simulated`; the release adapter has no such memory, the factory returns
`undefined`, and the composition then binds nothing and selects the release sign-in-state shape. The
absence is therefore structural, not a conditional in the application or the serializer.

**Implementation.** `createSimulatedPendingCodeProvider(delivery)` returns `undefined` unless
`delivery.route === 'simulated'` and the adapter has `pendingCode`/`clearPendingCode`; otherwise it
returns a frozen object with `kind: 'simulated-pending-code'`, `route`, `pendingCode(signInRef)` and
`clearPendingCode(signInRef)` delegating to the adapter.

**Interface.** `createSimulatedPendingCodeProvider(delivery) — provider|undefined`.

**Depends on / must never do.** Depends on the delivery port's shape only. Must never persist a code,
never return a code for a sign-in other than the one whose reference it was asked about, and never be
bound by the release delivery route.

**Tests.** Planned: the verifier's `tests/route/sign-in-state.test.js` (simulated shape, scoping and
the release-absence check).

---

## 7. Presentation layer (`web`)

The presentation layer parses a request, resolves the session reference, calls one application
operation and renders the result or the refusal. It contains no business rule, no store access, no
clock, no delivery call and no refusal decision (ADR-5).

### 7.1 `web/server.js` — the HTTP server and the static client

**Purpose.** The Node HTTP server: route dispatch for the JSON API, static serving of the browser
client with a deep-link fallback, request-body reading, cookie parsing and setting, and the two
response envelopes.

**Design rationale.** The brief permits one runtime dependency (`express`); the routing surface is
16 API operations plus static files, so `node:http` is used and the deliverable has no install step.
Keeping the transport concerns here means the application never sees a request or a cookie. Two
envelopes are the whole contract: `{refusal: "<code>"}` for a refusal with the documented status, and
`{transport_error: "<kind>", message}` for a transport problem (C-4, C-5). Serving the client from
the same process is what keeps "one command runs the whole system" true, and serving the shell for an
extensionless path is what makes a deep link (`/forms/{ref}`) work on reload. Requests are handled
concurrently, which the concurrency arrangement (C-11) requires.

**Implementation.** `createWebServer({routes, host, port, clientDirectory, clientBoot})` returns
`{port, start, stop}`. Requests under `/api/` (or exactly `/api`) go through the route table exactly
as before (unknown route — `unknown_route` 404, wrong method — `method_not_allowed` 405). Every other
GET is resolved against the client directory: `/assets/boot.js` is generated from the composition's
client timer binding (`window.__ELECTION_BOOT__ = {"timer": …}`; release = real timer, test
composition may freeze it — C-13 item 5); a file path is served with its content type; an
extensionless path is a client route and gets `index.html` (the shell); a missing file is
`unknown_route` 404; a path escaping the client directory is refused. Everything is
`Cache-Control: no-store`. A `TransportError` is written with its own status and kind; any other error
is a 500 `system_fault` and is logged server-side. `stop` closes the listener and drops idle
keep-alive sockets.

**Interface.** `createWebServer({routes, host?, port?, clientDirectory?, clientBoot?}) → {port, start(), stop()}`.

**Depends on / must never do.** Depends on `node:http`, `node:fs/promises`, `node:path` and
`web/wire.js`. Must never call an application operation other than through the route table, never
decide a refusal, and never expose a seam (no route reads the clock, selects a delivery outcome,
pauses a transaction or reads the store).

**Tests.** Planned: every HTTP-level criterion exercises this module; C-4, C-5, C-15 and C-18 are
its own arrangements.

### 7.2 `web/routes.js` — the route table

**Purpose.** One route per delivered operation: parse the request into the operation's inputs, call
exactly one application operation, render the result.

**Design rationale.** The route table is the delivered surface, and C-14 requires a finite register.
Keeping the table in one file means `docs/08-api.md` can be checked against it route by route and
that no handler can reach a repository (it receives only the operations object). The refusal-to-
status mapping is documented here once; the code is carried through unchanged (C-4).

**Implementation.** Sixteen API routes for the operations of `docs/08-api.md`. `REFUSAL_STATUS` maps
each of the sixteen codes to its documented HTTP status; a code missing from the table is a defect and
is surfaced as a fault. Body validation is delegated to `web/wire.js`; the application's result is
rendered as a success body (status 200 or 201), a refusal body with its status, or a transport-level
input error (the one application result with no refusal code). Success bodies never contain a
refusal field; a refusal body never contains success fields. The sign-in-state response shape is not
chosen here: `createRoutes` receives the serializer selected by composition (release shape by
default, simulated shape when the pending-code provider is bound — ADR-14).

**Interface.** `REFUSAL_STATUS` → frozen record; `createRoutes(operations, {signInState?}) — route[]`, where each route is `{method, pattern, handle({body, params, sessionRef})}`.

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
together. "The interface wording" does not appear here: the server returns codes and facts, and the
client's message register (`src/web/assets/messages.js`) owns every sentence a person reads.

**Implementation.** `formView` renders a form view (instants as text, the phase, `remaining_ms` and
the options); `formList` renders the selection list (name, instants, phase — no countdown value);
`countRows` renders the per-option aggregate rows.

**Interface.** `formView(view) — object`; `formList(forms) → {forms}`; `countRows(rows) — object[]`.

**Depends on / must never do.** Depends on `web/wire.js`. Must never compute a phase, a count or a
mask; those values arrive already decided.

**Tests.** Planned: C-13's data items (`phase`, `remaining_ms`, counts) and TST-33 for the masked
phone value that passes through unchanged; the rendering itself is the client's.

### 7.5 `web/sign-in-state.js` — the sign-in-state read's two response shapes

**Purpose.** The two declared response shapes of the sign-in-state read (ADR-13, ADR-14): a release
shape with no `pending_code` member and a simulated shape with it.

**Design rationale.** ADR-14 requires the release composition to have no value, no member and no
binding that can expose a pending simulated code. One shared serializer with a conditional member
would make the absence something an implementer has to remember; two separate factories make it a
property of composition. The release shape contains no code path that could produce the member and
is the default when no serializer is supplied, so a caller that does not decide gets the safe shape.

**Implementation.** `createReleaseSignInStateSerializer()` returns a function rendering
`{administrator: {signed_in}, voter: {state, masked_phone, delivery_state}, delivery_mode}`.
`createSimulatedSignInStateSerializer()` returns the same shape plus `pending_code` (the string the
application obtained from the pending-code provider, else `null`). Neither shape contains the
sign-in reference or an account reference.

**Interface.** `createReleaseSignInStateSerializer() — (data) => object`;
`createSimulatedSignInStateSerializer() — (data) => object`.

**Depends on / must never do.** Depends on nothing. Must never add the sign-in reference, an account
reference, a ballot value or another subject's state; the release shape must never gain a
`pending_code` member.

**Tests.** Planned: the verifier's `tests/route/sign-in-state.test.js` (both shapes and the forbidden
members).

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
single store-path rule, shared with provisioning. `resolveClientDirectory` is the single client-path
rule: it defaults to `src/web/` resolved from this module's URL (so the command works from any
working directory) and `ELECTION_CLIENT_DIR` overrides it. The development defaults are
`data/election.sqlite`, `127.0.0.1`, port 3000, the simulated delivery route and the delivered
`src/web/` directory.

**Interface.** `loadConfig(environment?) — config`; `resolveStorePath(environment?) — string`;
`resolveClientDirectory(environment?) — string`.

**Depends on / must never do.** Depends on `node:url`. Must never contain a secret or a production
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
delivery adapter, observer and client timer (defaults: system clock, secure random, simulated
delivery, no-op observer, real client timer), and derives two bindings so a caller cannot forget
them: the pending-code provider from the delivery adapter (present only for the simulated route, and
then the simulated sign-in-state shape; otherwise the release shape — ADR-14) and the client
directory (`bindings.client.directory` or the `src/web/` default). It builds the five operation
groups, the route table with the selected serializer, and the web server with the client boot
binding, and returns `{bindings, handles, port, start, stop}`. `startSystem` composes and starts.
There is no argument that changes a business rule; only the adapters and the client timer binding are
substitutable.

**Interface.** `createSystem({store: {path}, http?, client?: {directory?, timer?: {mode: 'real'} |
{mode: 'frozen', nowMs}}, clock?, randomSource?, delivery?, observer?, mode?}) — system`;
`startSystem(bindings) — Promise<system>`. `system`:
`{bindings, handles: {clock, randomSource, delivery, observer, store, pendingCodeProvider}, port,
start(), stop()}`. The binding report includes `client: {directory, timer}` and
`pendingCode: 'simulated' | 'none'` (ADR-14's configuration check).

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
client: {directory, timer: 'real'}, clock: 'system', randomSource: 'secure', delivery: <route>,
observer: 'noop', pendingCode: <'none'|'simulated'>}`. The `pendingCode` field is the ADR-14
configuration check: `none` at the release route (no value, no member, no binding), `simulated` on
the pre-release simulated route. `createReleaseSystem(environment)` builds the delivery adapter and
the client directory from the route and configuration (simulated before release, the Twilio-shaped
release adapter at release) and calls `createSystem` with the release adapters only.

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
binding report, and stops cleanly on `SIGINT`/`SIGTERM`. The listener serves both the JSON API and the
browser client, so this one command runs the whole system; configuration comes from the environment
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
| **C-1** programmatic composition entry point | `composition/create-system.js`: `createSystem(bindings)` / `startSystem(bindings)`, returning `{bindings, handles, port, start, stop}`; the bindings include the store path, the client directory and the client timer (real or frozen) | `src/server/README.md`; this document §8.2 |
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
| **C-13** interface observation hooks, display granularity, freezable client timer | **Provided by the client.** Documented `data-observation` hooks on the rendered values: phase (`data-phase`), countdown (`data-served-remaining-ms`, `data-displayed-seconds`, `data-render-granularity-ms="1000"`, rendered text), counts (per option, `data-option-ref`/`data-count`), masked phone (rendered text), pending code (simulated only). Display granularity is one second and refresh cadence 1,000 ms (`docs/06-ux-design.md` §4.1). The client timer is a composition binding: the release composition serves the real `performance.now` timer, and `createSystem({client: {timer: {mode: 'frozen', nowMs}}})` serves a frozen timer in the test composition (no customer-reachable control). Hooks are on the same elements the interface renders — no hidden test elements | `docs/08-api.md` §5; `src/web/assets/countdown.js`, `../format.js`; `../pages-public.js` |
| **C-14** complete machine-checkable surface registers | **Provided.** `docs/08-api.md` lists all sixteen operations with request/success shapes and every refusal, both sign-in-state shapes, and the client observation hooks; `src/web/assets/messages.js` is the finite message register with a stable identifier per message (transcribed from `docs/06-ux-design.md` §4.2/§5). The verifier's TST-44 reads `docs/08-api.md`; the message audit reads the register module | `docs/08-api.md` §3, §4.16, §5, §8; §11.2 below |
| **C-15** form view without a completed sign-in | `GET /api/forms/{form_ref}` and `GET /api/forms` have no sign-in gate | `docs/08-api.md` |
| **C-16** zero rendering at the closing instant | The form view returns `phase: "closed"` and `remaining_ms: 0` at exactly the closing instant (ADR-3 makes that instant closed). The client renders `00:00:00` for at least one tick at the instant the countdown reaches zero, then performs the one documented re-request; the closed state itself carries no countdown value (`docs/06-ux-design.md` §4.1). This divergence between C-16 and UX §4.1 is recorded in §11.13 | `docs/08-api.md` §5; §11.13 |
| **C-17** opaque identifiers and unknown-reference behaviour | Identifiers are 32 lower-case hex characters from `node:crypto`; an unknown form reference returns `form_not_found`, an unknown option reference returns `invalid_option`, an unknown phone number returns `account_not_found`, and a well-formed unknown sign-in reference on re-issue returns a transport-level `input_error` (no refusal code is defined for it) | `docs/08-api.md` |
| **C-18** complete interface reference the tests can call | `docs/08-api.md`: addressing, cookie behaviour, request shapes, success fields, refusal sets, status mapping | `docs/08-api.md` |
| **C-19** release composition containing only release adapters | `composition/release.js`: no test binding can enter; `describeReleaseBindings` and `node src/main.js --check-bindings` report the bindings | §8.3, §8.4 |
| **C-20** no seam reachable through the delivered interface | No server route and no client screen reads or sets the clock, selects a delivery outcome, pauses or orders a transaction, reads the store, or reveals a sign-in code at release; the frozen client timer exists only in a test composition's served boot binding, never in the release one; the release composition has no such binding to reach | `docs/08-api.md` §5, §7 |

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
| `web/sign-in-state.js` | Covered by the verifier's `tests/route/sign-in-state.test.js` (both shapes and the forbidden members) |
| `infrastructure/pending-code-simulated.js` | Covered by the same route test (simulated shape, scoping, release absence) |
| `composition/create-system.js` | Not covered as a criterion; every integration test uses it (C-1) |
| `composition/config.js` | Covered indirectly by the release-binding check (C-19) and TST-26 |
| `web/wire.js`, `web/server.js`, `web/routes.js` | Covered by every endpoint-level criterion and by C-3, C-4, C-5, C-15, C-18, C-20 — there is no separate unit test planned |
| `infrastructure/credential-verifier.js` | Covered by TST-8 (administrator sign-in) and C-9 (provisioning) |
| `domain/refusals.js` | Covered indirectly by every refusal assertion |
| Client modules (`src/web/assets/*.js`) | The verifier's browser-evidence script (`process/build/ui-shots.mjs`) drives the delivered client in a headless browser and asserts each screen state before capturing it; the verifier's suite also has HTTP-level end-to-end journeys (`tests/e2e/`). There is no unit test for the client's DOM rendering |

### 10.1 The two interface gaps found last round are closed

Last round this document recorded two gaps (`docs/06-ux-design.md` D-15 and D-12): the client could
not read its own sign-in state, and it could not obtain a re-issued simulated code. Both were
escalated instead of invented, and both are now settled by decision record: **ADR-13** adds
`GET /api/sign-in-state` (operation 16), and **ADR-14** adds the simulated-only `pending_code`
member supplied by the delivery adapter's transient memory. The implementation follows both, and
`docs/08-api.md` §4.16 documents the two shapes. The remaining points where the UX design and the
architecture differ are recorded in §11.13 rather than hidden.

---

## 11. The browser client (`src/web/`)

The client is the deliverable the lead's round instruction names: native ES modules and the DOM,
served by the same server process, with **no build step, no bundler and no framework**. A framework
was not needed: the ten screens are fetch — render — native form events, and a dependency would add
an install step and a debugging surface nobody in the group owns. `src/web/index.html` is the shell
(skip link, banner, `main`); the router renders one page template at a time from the six JSON reads.

The client **contains no business rule and no refusal decision**: the sign-in state is a display
input, a refusal is the server's code carried through unchanged, and every screen action is an
operation the server still authorises (ADR-5; architecture §2.7). It renders only datums the client
design's §3.1 allows, and it never shows a full phone number, an account or ballot reference, a
who-voted state, a count cut other than per option, or a test control.

### 11.1 Module: the client shell and router — `src/web/assets/app.js`

**Purpose.** Boot the client from the served boot binding, build the layout (skip link, banner with
the session bar, `main`), route the ten documented URLs with the History API, fetch the caller's own
sign-in state before each page, and own `navigate`/`remount`/`refreshSession`/`onLeave`.

**Design rationale.** One router and one layout keep the P-1/P-2/P-3 patterns identical on every
screen and put the focus rule in one place (the h1 receives focus after navigation). Fetching the
sign-in state once per navigation is what makes the session bar truthful after a reload (ADR-13) and
keeps the page's signed-in/signed-out states in step with the server.

**Implementation.** Reads `window.__ELECTION_BOOT__` and builds the timer; routes to the public or
administrator page modules; on an unknown route renders S10 "Page not found"; on a render exception
renders the transport-failure page rather than a blank screen; intercepts internal link clicks and
handles `popstate`; stops the previous page's countdown through `onLeave`.

**Interface.** Exposes nothing to other modules; it imports the page modules, `api.js`,
`countdown.js`, `dom.js`, `messages.js` and `ui.js`. The documented observation configuration is
exposed as `window.__ELECTION_CLIENT_OBSERVATION__ = {timerMode, renderGranularityMs}`.

**Depends on / must never do.** May use the browser platform and the APIs in `api.js`; must never
decide a refusal or a phase, never read the store, never hold a session value that the server did not
return, and never import a server module.

**Tests.** The verifier's browser-evidence script (`process/build/ui-shots.mjs`) and HTTP-level
end-to-end tests (`tests/e2e/`); the observable hooks are listed in `docs/08-api.md` §5.

### 11.2 Module: the client message register — `src/web/assets/messages.js`

**Purpose.** Hold every user-visible string the client shows, with a stable message identifier, and
transcribe the UX design's wording exactly: the 19 refusal-message rows of §4.2, the phase statements
of P-4, the honesty copy of §5.2/§5.3, the session bar, loading/empty/transport copy, the status
template and the confirmation text.

**Design rationale.** AC-28.1 and AC-33.1 quantify over "every message the interface shows", so the
register must be finite and in one place (C-14). The refusal code is the mapping key and the wording
is the design's: keeping the table in a pure-data module means the message audit can import it in
Node, a message cannot drift in a render function, and the honesty wording has exactly one home.

**Implementation.** A frozen object per context: `REFUSAL_MESSAGES` keyed by code (with context keys
for `not_signed_in`, `code_delivery_failed`, `form_closed`), `PHASE_MESSAGES`, `HONESTY`,
`SESSION_BAR`, `LOADING`, `EMPTY`, `TRANSPORT`, `INPUT_ERRORS`, `STATUS_PAGE`, `CONFIRMATION`,
`CAST_REVIEW`. Each message carries `id` and `text`; the one template message (`form_not_open`) has
placeholders. The UX document names messages by code and does not carry identifiers; the register
adds them — a gap for `dg-ux` at the audit round (§11.13).

**Interface.** The named exports above; pure data, no imports.

**Depends on / must never do.** Depends on nothing (importable in Node). Must never paraphrase the
design's wording, never add a message the UX design does not define, and never put a raw refusal code
into text shown to a person.

**Tests.** The verifier's message audit (TST-28) reads this module and `docs/06-ux-design.md` §4.2;
the positive phone-verification claim patterns are asserted against these strings.

### 11.3 Module: the client API wrapper — `src/web/assets/api.js`

**Purpose.** One `fetch` wrapper over the JSON interface: send a request, parse the response, return
`{ok, body}` / `{ok: false, refusal}` / `{ok: false, transport}`.

**Design rationale.** Keeping HTTP and parsing in one module means the pages never see a raw response
and the refusal channel is handled the same way everywhere (C-4): the code is passed through
unchanged, a transport problem is distinguished from a refusal, and no page invents an outcome.

**Implementation.** `requestJson(method, path, body)` with a `fetch` catch as transport failure; one
named function per delivered operation. Cookies are the browser's job (`HttpOnly`, same origin).

**Interface.** `api.signInState`, `api.signInAdministrator`, `api.startVoterSignIn`,
`api.completeVoterSignIn`, `api.listForms`, `api.viewForm`, `api.createForm`, `api.changeOptions`,
`api.changeClosingTime`, `api.deleteForm`, `api.castBallot`, `api.liveCount`, `api.finalCount`,
`api.createAccount`, `api.failedSignIns`, `api.reissueCode`.

**Depends on / must never do.** Depends on the browser `fetch`; must never decide a refusal, retry
silently, or send an account identifier the interface does not accept.

**Tests.** Exercised by every browser-evidence step and by the HTTP-level end-to-end tests; no
separate unit test planned.

### 11.4 Module: the client formatting helpers — `src/web/assets/format.js`

**Purpose.** Pure formatting: the countdown clock (`HH:MM:SS`, `D days, HH:MM:SS`), the fixed-time
format `D MMM YYYY, HH:MM:SS (Zone)` with the viewer's zone, the `datetime-local` conversion, the
displayed-seconds rule and the masked value passthrough.

**Design rationale.** The countdown and date formats are the interface-evidenced criteria's object
(FR-16, C-13 item 4), so they are pure functions with one implementation, importable in Node, rather
than string building scattered through the screens. The display granularity (one second) and the
masked value rule are stated there once.

**Implementation.** `displayedSeconds` floors and clamps at zero; `formatCountdown` renders the two
documented formats; `formatInstant` renders the documented zone-labelled form; `toDateTimeLocalValue`
and `fromDateTimeLocalValue` convert between the viewer's zone and the wire's ISO UTC instant;
`displayMaskedPhone` passes the application's masked value through unchanged (presentation never
re-masks — ADR-5).

**Interface.** `RENDER_GRANULARITY_MS`, `displayedSeconds`, `formatCountdown`, `viewerZoneLabel`,
`formatInstant`, `formatInstantWithZone`, `toDateTimeLocalValue`, `fromDateTimeLocalValue`,
`displayMaskedPhone`, `maskedPhoneTail`. Pure; no imports; importable in Node.

**Depends on / must never do.** Depends on nothing. Must never format a zone-less time, never render
a raw ISO string, and never compute a mask.

**Tests.** The countdown/date format assertions of the browser-evidence script; no separate unit test
planned.

### 11.5 Module: the client countdown — `src/web/assets/countdown.js`

**Purpose.** Implement §4.1: anchor on the server's remaining interval and the timer source, recompute
once per second without accumulating error, clamp at zero, call `onZero` once.

**Design rationale.** C-13 item 5 requires an injectable timer so a browser script can observe the
countdown at the render instant without racing a running timer; making the timer a composition-
provided binding (served in `/assets/boot.js`) keeps the release composition real and prevents a
customer from controlling it. The controller is DOM-free so the arithmetic is testable in Node.

**Implementation.** `createRealTimer()` (`performance.now`), `createFrozenTimer(nowMs)` and
`timerFromBoot(boot)`; `createCountdown({servedRemainingMs, timer, onTick, onZero, granularityMs})`
returns `{read, start, stop, reanchor}`. The page exposes the served and displayed values through the
documented hooks and performs the §4.1 one-tick zero — one re-request behaviour.

**Interface.** `createRealTimer`, `createFrozenTimer`, `timerFromBoot`, `createCountdown`.

**Depends on / must never do.** Depends on `format.js`. Must never read the server clock, never claim
the countdown is the authority, never show a negative or a positive value after zero, and never use a
test timer in the release composition.

**Tests.** C-13's countdown criteria (TST-15, TST-16, TST-20, C-16) through the browser-evidence
hooks; the pure arithmetic is importable in Node.

### 11.6 Module: the client DOM helpers — `src/web/assets/dom.js`

**Purpose.** `el(tag, properties, children)`, `replace(container, — `, `text`, `setBusy`,
`focusElement` → create native elements and set text with `textContent`.

**Design rationale.** Building elements instead of `innerHTML` means a user-supplied value (a form
name, an account name, a masked number) can never be interpreted as markup. One small helper keeps
the render functions readable without a framework.

**Interface.** `el`, `replace`, `text`, `setBusy`, `focusElement`.

**Depends on / must never do.** Depends on the DOM only. Must never use `innerHTML`, never set an
attribute from unvalidated input, and never contain a message string.

**Tests.** Exercised by every browser-evidence step; no separate unit test.

### 11.7 Module: the client shared UI patterns — `src/web/assets/ui.js`

**Purpose.** The fixed patterns of §3.2: session bar (P-1), refusal region (P-5 with the §4.2 rules),
status region (P-6), note panel (P-7), phase block and badge (P-4), status page (S10),
administrator-required state (P-11), labelled fields, input errors, the honesty note.

**Design rationale.** The refusal rules are the round's recorded-failure answer: placement at the
point of action, focus movement, `role="alert"`, association with the causing control, the three-part
message, and value preservation. Making that one builder means a screen cannot accidentally place a
refusal somewhere a person has to scroll to find — the archived attempt's 352-pixel failure.

**Implementation.** `refusalRegion` builds `role="alert"` with `tabindex="-1"`, the exact message,
`data-refusal-code`/`data-message-id`, and for `not_administrator` the new-tab sign-in link; callers
keep valid values and clear only the two stated exceptions (the administrator secret and the account
phone number). `phaseBlock`/`phaseBadge` render the phase with text, never colour alone.
`maskedPhoneValue` renders the masked value as the documented hook element.

**Interface.** `refusalText`, `refusalMessageId`, `refusalRegion`, `focusRefusal`, `statusRegion`,
`notePanel`, `phaseBlock`, `phaseBadge`, `sessionBar`, `maskedPhoneValue`, `statusPage`, `breadcrumb`,
`backToForms`, `administratorRequired`, `labelledField`, `inputErrorRegion`, `honestyNote`.

**Depends on / must never do.** Depends on `dom.js`, `format.js`, `messages.js`. Must never invent a
message, never show a raw refusal code to a person, and never hide an action as a security measure.

**Tests.** The refusal-placement/focus assertions of the browser-evidence script; no separate unit
test.

### 11.8 Module: the public screens — `src/web/assets/pages-public.js`

**Purpose.** S1 (voting forms list), S2 (form view, ballot, live and final counts), S3 (voter
sign-in) and S10 (status page).

**Design rationale.** These screens carry the voter's task and the interface-evidenced criteria. They
are separate from the administrator screens because the public surface and the administrator
surface have different audiences and different refusals, and because S2 is the one screen that
combines the countdown, the ballot, the live count and the final count — keeping the order and the
phase-dependent regions in one render function is what prevents them disagreeing.

**Implementation.** S1 renders the sorted list (name + phase badge; no counts or timestamps) and the
administrator affordances only when the session says so. S2 renders the phase hook, the countdown
hook while open, static options outside the open phase, the ballot region (sign-in prompt for a
non-completed voter; radio fieldset + review + cast + confirmation for a completed one), the
live-count region for an administrator while open, the final-count region after closing, and the
administrator's manage link. Refusals are rendered in the region they came from with the exact
message; `already_voted`, `form_not_open` and `form_closed` are placed in the ballot region. S3
renders the start state or the code state from the sign-in-state read (masked phone, delivery mode,
delivery-failure message, simulated code panel from `pending_code`), the honesty note, the
replacement warning and the already-signed-in state. S10 renders the status template.

**Interface.** `renderList`, `renderForm`, `renderSignIn`, `renderStatusPage` → each
`async (ctx, — → {title, node}`.

**Depends on / must never do.** Depends on `countdown.js`, `dom.js`, `format.js`, `messages.js`,
`ui.js` and the API via the context. Must never show the live count to a non-administrator, never
show the final count before closing, never render a full phone number or a ballot/user reference,
never display a countdown value before opening, never claim the countdown closes the form, and never
decide a refusal locally.

**Tests.** The verifier's browser-evidence script (S1/S2/S3 states) and the HTTP-level end-to-end
tests; the hooks are documented in `docs/08-api.md` §5.

### 11.9 Module: the administrator screens — `src/web/assets/pages-admin.js`

**Purpose.** S4 (administrator sign-in), S5 (create a voting form), S6 (manage), S7 (delete), S8
(create a voter account) and S9 (recorded delivery failures), including the shared options editor.

**Design rationale.** The administrator task screens have their own refusals and protections, and the
options editor must be the same component at creation and in management (§3.8). Keeping them
together keeps the two stated exceptions to value preservation (the secret cleared after
`wrong_credentials`, the phone field cleared after `phone_taken`) and the region-scoped refusals in
one place.

**Implementation.** S4 renders the secret field, refusal with cleared field, already-signed-in state
and replacement warning. S5 validates name/times/labels as input errors, creates the form, then
saves the initial options through the change operation, and navigates to S6. S6 renders the phase and
times read-only, the options region (editor before opening, frozen/closed read-only with the reason),
the closing-time region (editable while not closed, read-only when closed) and the delete route, with
region-scoped refusals and success statuses. S7 renders the explanation/warning and the
`form_has_ballots` handling. S8 renders name/phone, the honesty note, the success panel with the
masked number only, and the `phone_taken` exception. S9 renders the list, the two-sentence absence
explanation, re-issue with the simulated/release success message and the re-issue-failure message.

**Interface.** `renderAdministratorSignIn`, `renderFormNew`, `renderFormManage`, `renderFormDelete`,
`renderAccountNew`, `renderDeliveryFailures` → each `async (ctx, — → {title, node}`; the options
editor is a private helper of this module.

**Depends on / must never do.** Depends on `dom.js`, `format.js`, `messages.js`, `ui.js` and the API
via the context. Must never offer an action the server would refuse as though it would work, never
show a count on the manage screen, never show the sign-in code to the administrator, and never show
a full phone number as a rendered value (the live input is the one exception).

**Tests.** The verifier's browser-evidence script (administrator states) and the HTTP-level
end-to-end tests.

### 11.10 Module: the client shell and stylesheet — `src/web/index.html`, `src/web/assets/styles.css`

**Purpose.** The shell document (`lang="en"`, viewport, module script, boot script) and the design
tokens and component rules of `docs/06-ux-design.md` §6 (colour, type scale, spacing, controls,
focus treatment, layout).

**Design rationale.** Native controls, one fluid column, no images, no animation, no breakpoints
(§6.10, §8). Every colour is a design token hex value; the design's contrast computation is the
design's measurement and this file does not claim conformance — the audit round measures the built
client.

**Implementation.** CSS custom properties for the palette, type scale and spacing; native
`button`/`input`/`fieldset`; the two-colour focus ring (`outline` + `inset box-shadow` on filled
buttons); `role`-less layout classes only; `prefers-color-scheme`, animation and transitions are
deliberately absent (§8).

**Interface.** Served at `/` (shell) and `/assets/styles.css`; the shell loads `/assets/boot.js` and
`/assets/app.js`.

**Depends on / must never do.** Depends on nothing. Must never add an image, icon, animation, custom
widget, `!important` token override (except the focus rules) or a layout breakpoint.

**Tests.** The audit round's stylesheet measurement (contrast, focus, text resize, reflow) is a later
round's; the browser-evidence script checks rendered states.

### 11.11 The refusal messages and the codes they map

Every refusal in `docs/06-ux-design.md` §4.2 is implemented with the design's exact wording; the
code is the mapping key and is never shown to a person. The context keys exist because one code has
different wording in different places.

| Code | Context | Message identifier (`messages.js`) | Screens |
|---|---|---|---|
| `not_administrator` | any administrator operation | `refusal.not_administrator` | S2 live count, S5, S6, S7, S8, S9 |
| `wrong_credentials` | administrator sign-in | `refusal.wrong_credentials` | S4 |
| `not_signed_in` | ballot | `refusal.not_signed_in.ballot` | S2 |
| `not_signed_in` | final count | `refusal.not_signed_in.final_count` | S2 |
| `wrong_sign_in_code` | voter sign-in code step | `refusal.wrong_sign_in_code` | S3 |
| `code_delivery_failed` | simulated composition | `refusal.code_delivery_failed.simulated` | S3 |
| `code_delivery_failed` | release composition | `refusal.code_delivery_failed.release` | S3 |
| `account_not_found` | voter sign-in start | `refusal.account_not_found` | S3 |
| `form_not_found` | status page / ballot | `refusal.form_not_found` (+ ballot suffix) | S10, S2 |
| `form_not_open` | ballot | `refusal.form_not_open` | S2 |
| `form_closed` | ballot | `refusal.form_closed.ballot` | S2 |
| `form_closed` | closing-time region | `refusal.form_closed.closing_time` | S6 |
| `form_closed` | options region | `refusal.form_closed.options` | S6 |
| `invalid_option` | ballot (defensive) | `refusal.invalid_option` | S2 |
| `multiple_options` | ballot (defensive) | `refusal.multiple_options` | S2 |
| `already_voted` | ballot | `refusal.already_voted` | S2 |
| `form_has_ballots` | delete | `refusal.form_has_ballots` | S7 |
| `options_frozen` | options region | `refusal.options_frozen` | S6 |
| `phone_taken` | account creation | `refusal.phone_taken` | S8 |
| `final_count_not_available` | final-count region (defensive) | `refusal.final_count_not_available` | S2 |

The eight refusal rules of §4.2 are implemented literally: (1) the region is rendered immediately
before the control/region that caused it; (2) no navigation and valid values are kept — the only
exceptions are the administrator secret after `wrong_credentials` and the phone field after
`phone_taken`, both stated by the design; (3) the region is focusable (`tabindex="-1"`) and receives
focus when it appears; (4) it carries `role="alert"` while successes use `role="status"`; (5) the
causing control gets `aria-describedby` (and `aria-invalid` for a field); (6) the region is adjacent
to the action, so it is in the viewport; (7) one message per code and context; (8) no claim the
client cannot verify.

### 11.12 Observation hooks and the display contract

The client exposes the machine-readable hooks the interface-evidenced criteria read — phase,
countdown served/displayed values and granularity, per-option counts, the rendered masked phone and
the simulated pending code — documented in `docs/08-api.md` §5 (C-13, C-16). The display granularity
is one second and the refresh cadence 1,000 ms; the frozen-timer binding is a test composition value
served in `/assets/boot.js`, never a customer control.

### 11.13 Where the UX design was silent, and what was chosen

1. **The mask glyph.** UX §4.6 renders the mask with the bullet `•`; the application's masked value
   uses `*` (documented in `docs/08-api.md`, and asserted by the verifier's mask tests). Presentation
   must not re-mask (ADR-5), so the client renders the value it receives. Recorded for `dg-ux` to
   align the glyph in the design or the API.
2. **Message identifiers.** UX §4.2 names messages by code but gives no stable identifier; the
   client register adds one per message (§11.11). C-14 expects `docs/06-ux-design.md` to carry them;
   recorded for `dg-ux` at the audit round.
3. **Server-rendered page statuses.** The UX design was written as if pages were server-rendered
   (S10 "served with HTTP 404", S5/S7 "HTTP 303", P-8 "the server renders the page"). ADR-13's
   alternative A3 rejected a server-rendered shell and the architecture is a JSON server plus a
   browser client, so the shell is served with 200 for every client route and the client renders S10
   in place; creation/deletion navigate client-side after the JSON success. Recorded for
   `ca`/`dg-ux`.
4. **The closed-state countdown.** UX §4.1 says the closed state keeps no countdown value; C-16
   requires the zero state at the closing instant not to be omitted. The client renders `00:00:00`
   for one tick when a running countdown reaches zero and then renders the closed state without a
   countdown (the UX reading); a fresh load at exactly the closing instant shows the closed state.
   Recorded for `dg-ux`/`dv-verify`.
5. **Copy not fixed by the design.** A few operational sentences (the "checking the voting form…
   status, the unknown-route status page text, the administrator-required prompt) are the smallest
   phrasing consistent with the design's register; they are in `messages.js` and are visible for the
   audit.
6. **The selection list's sort.** UX §3.3 says name order with the reference as tie-break; the client
   sorts by name and then by reference, and never displays the reference.

