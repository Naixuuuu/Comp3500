# 09b — Test constraints for the implementation

| | |
|---|---|
| Document | Companion to `docs/09-verification.md`: the arrangements the test design requires from the implementation |
| Version | 1.0 |
| Status | **Binding on `src/` and on `docs/07-modules.md` / `docs/08-api.md`.** These are not features and not requirements; they are the seams and the documentation that make the acceptance criteria in `docs/02-specification.md` evidencable. |
| Prepared by | `dv-verify`, verification, development group |
| Prepared for | `dv-impl` (implementation), `dg-design` (owner of the design the seams belong to) |
| Input | `docs/02-specification.md` (acceptance criteria, §7.2 arrangements, ES-1 … ES-6); `docs/03-use-cases.md`; `docs/04-architecture.md`; `docs/05-data-model.md`; `decisions/ADR-1.md` … `decisions/ADR-12.md`; `docs/09-verification.md` |
| Date | 30 November 2026 |

---

## 1. Purpose, and the rule these constraints carry

`docs/02-specification.md` §7.2 names five arrangements the design must provide. ADR-12 provides those five as composition bindings. That is necessary but not sufficient: every acceptance criterion also needs arrangements to *read the stored records directly*, to *capture the release delivery request offline*, to *observe the interface's values without a running timer racing the observation*, and to *know the complete delivered surface*. Those needs are listed here so the implementer does not have to guess them.

Two rules govern this file.

1. **A constraint here is an arrangement, never a capability.** Every seam is selected at composition, is absent from the release configuration, and is unreachable through the delivered interface (ES-6; ADR-12). A seam a customer could use is a scope addition and must not be built.
2. **If a constraint cannot be provided, it is reported, not worked around.** The affected acceptance criteria then become untested and are recorded in M13 and in the "not evidenced" list of `docs/09-verification.md`. A test is never weakened to fit a missing arrangement. A missing arrangement that the design promised is a design or implementation defect and goes to `dg-design` and the project manager; it is not resolved by the verifier.

**How to answer this file.** Before the tests are written, `dv-impl` records in `docs/07-modules.md` (a) how each C-item below is provided, or (b) that it cannot be provided and why. The verifier checks that record against the running system. "It is internal, trust me" is not an answer: the tests must call, bind, read, or launch the thing.

---

## 2. The constraints

Each item states the required arrangement, the acceptance criteria that depend on it, and the release-safety position. `A-n` is the arrangement identifier used in `docs/09-verification.md` §2.5; `TST-n` are the tests that use it.

### C-1 — A programmatic composition entry point (A-8, A-9)

**Required.** The composition root is constructible from the test harness: a documented entry point takes a binding configuration (store location, port number, clock binding, delivery binding, transaction-observer binding) and returns the running system together with handles to the bound adapters and a documented start/stop operation. The same entry point, with the release configuration, starts the delivered system. The tests that need the controlled clock, the failing delivery adapter, the recording transport or the transaction observer hold those handles; they do not edit source, patch globals, or use a test-only route.

**Why.** ADR-12 makes every seam a composition binding. Tests can only bind a seam if the composition is callable and its bindings are returnable. The alternative — a process launched with a control channel — is an interface-reachable control and is refused by ES-6.

**Release safety.** The release configuration binds only release adapters; no test binding is present (see C-19).

**Serves.** TST-6, TST-7, TST-15 … TST-22, TST-19, TST-26, TST-27, TST-45; every test that needs an injected clock or a captured delivery.

### C-2 — An injectable clock for the system's notion of the current time (A-1)

**Required.** Every operation samples the current instant once, from the application clock port, at the start of the operation; the domain receives that instant as a value and never reads a clock. The test composition binds a controllable clock with (a) set-instant, (b) advance-by-interval, and (c) read-back operations. The release composition binds the system clock. No delivered interface operation reads or sets the clock.

**Why.** TST-15, TST-16, TST-17, TST-20, TST-21 and TST-22 are boundary tests; without the injection they become timing-dependent and untestable as stated. ADR-3 and ADR-12 fix the seam; this item makes it callable.

**Serves.** TST-15, TST-16, TST-17, TST-20, TST-21, TST-22; also TST-29, TST-30, TST-6 (closing-time boundaries).

### C-3 — Machine-readable instants and form times driven through the delivered operations (A-2)

**Required.** The creation operation and the closing-time change operation accept a test-chosen instant in a documented machine-readable format (UTC); the form-view operation returns `opens_at` and `closes_at` (or an equivalent documented pair of instants) in that format. Tests set and read times only through the delivered operations, never by writing the store.

**Why.** The boundary tests know both the window and the injected instant; comparing them requires both to be readable in the same representation. ADR-12 arrangement 2 requires the ordinary operations to be the route.

**Serves.** TST-9, TST-10, TST-15, TST-16, TST-20, TST-21.

### C-4 — A machine-readable refusal channel carrying the exact code (A-13)

**Required.** Every refusal returns `docs/02-specification.md` §3.0's code verbatim in a documented machine-readable field, with a documented mapping to the transport response; a refusal is never indistinguishable from a success, and no layer renames, abbreviates, upper-cases or composes a code. A success response carries no refusal code.

**Why.** The acceptance criteria are assertions about exact codes; a code that appears only inside prose, or that is transformed by the transport, cannot be asserted. `not_administrator` and `form_not_found` must be distinguishable from each other and from a transport error.

**Serves.** TST-4, TST-8, TST-9, TST-11, TST-12, TST-13, TST-14, TST-17, TST-18, TST-21, TST-22, TST-23, TST-24, TST-25, TST-27, TST-29, TST-30, TST-31; TST-37 … TST-43.

### C-5 — Request shapes that reach the domain decisions (A-13)

**Required.** The cast operation accepts the request shapes needed to exercise the specified refusals: a ballot naming no option must reach the operation and return `invalid_option` (AC-4.3), and a ballot naming two options must reach it and return `multiple_options` (AC-4.2). A reference to a form, account or option that does not exist must be representable by the test and must return the specified code (`form_not_found`, `account_not_found`, `invalid_option`), not a parse fault or a generic transport error. Malformed creation input (for example an unparseable instant) may be a transport input error as the architecture decides (§5.3), but a transport input error must be distinguishable from all sixteen stable codes.

**Why.** AC-4.3 and AC-4.2 fix a code for an input a framework could reject before the rule sees it; AC-9.3, AC-13.1 and AC-23.3 need a reference that is valid in shape and unknown in value. If the framework swallows these, the criteria cannot be evidenced at all, and that is a finding, not a test problem.

**Serves.** TST-4, TST-9, TST-13, TST-23, TST-37.

### C-6 — The delivery port with its three adapters and a recording transport (A-3, A-9)

**Required.**
1. The simulated adapter: records the generated sign-in code in the audit trail and makes it available **only through the voter-visible sign-in path** (the path a voter would see); it sends nothing anywhere.
2. The failing adapter: fails a chosen delivery attempt deterministically — the test must be able to say "fail the first attempt" and, after a re-issue, "succeed the second attempt" — and records each attempt so the test can count them.
3. The release adapter: produces the request the chosen text-message delivery service documents, and can be constructed at composition with a **recording transport** so the test captures the exact request offline. The test composition never opens a network connection; the test asserts that the recording transport received the request and that no network egress occurred.
4. No adapter returns the plaintext sign-in code to the interface on the release path.

**Why.** AC-23.1 needs "shown on screen and recorded, and no text message sent"; AC-26.1 and AC-26.2 need the release configuration's request captured and checked against the service's documentation; AC-27.1/27.2 need a deterministic failure followed by a successful re-issue. ADR-4 and ADR-12 fix the adapters; the recording transport is the addition the contract test needs.

**Serves.** TST-23, TST-26, TST-27.

### C-7 — An inspectable audit trail with the fields the criteria name (A-7)

**Required.** The audit trail is append-only in software and directly readable by the test (C-8). Its documented events are exactly the requirement's events (sign-in-code generated, delivery failed, re-issued) with, at minimum, the sign-in reference, the account reference, the delivery route, and the code value only for the simulated route. The account reference resolves to the account's one stored phone number, so AC-23.2's inspector can state the delivery target. **No ballot-cast event exists** (ADR-1), and no event carries a timestamp or a sequence beyond its opaque identifier.

**Why.** TST-23 asserts the generated code is recorded; TST-27 asserts the failure and the re-issue are recorded; AC-36.2's correlation check inspects the audit trail for a cast event or a time value. The fields are the inspection's object; if a field is undocumented, the assertion is guesswork.

**Serves.** TST-23, TST-27, TST-36.

### C-8 — Direct read-only inspection of the stored records (A-6)

**Required.** The test opens the store directly, with a documented read-only path (the same engine and file the delivered system uses), and can enumerate:
1. every record type of `docs/05-data-model.md` §3 — `voting_form`, `option`, `recorded_ballot`, `ballot_right`, `account`, `administrator_identity`, `sign_in`, `audit_event`;
2. every column of each record type, with its value, so that an **absence** of a column is assertable (AC-35.1, AC-36.1, AC-32.1);
3. the engine-surfaced key and ordering metadata of `recorded_ballot` and `ballot_right`, including any implicit row identifier or clustered-key order the engine exposes. **A cast-order sequence exposed by the engine on either record is a sequence value carried by the record and fails AC-36.2;** the implementation must be able to show either that no such value exists (for example the table is keyed without an implicit row identifier) or that the inspection can prove its absence.
4. All values stored as plain, directly comparable values: no application-level encryption, hashing or encoding of the columns of §3 of the data model is present; if the implementation adds one, it must provide a documented inspection decoding path that does not go through the application's own read operations (a decoding path that calls the application would make the assertion circular).

The test never reads a count through the application's count operation when the assertion is about the stored ballots; the count used in an assertion is computed by the test from the stored records.

**Why.** TST-5, TST-7, TST-19, TST-31, TST-32, TST-35 and TST-36 are inspection-based criteria; their assertions are about what is stored, not what an operation says is stored. AC-35.1 requires proving the *absence* of an account-identifying value on a ballot; absence is only assertable against an enumerable record definition.

**Serves.** TST-5, TST-7, TST-19, TST-31, TST-32, TST-35, TST-36; INS-1 … INS-3.

### C-9 — A documented provisioning step for the one administrator identity (A-8)

**Required.** A documented command or programmatic step provisions the one administrator identity from a test-supplied secret into a fresh store; it is not an interface operation and no interface route can create or change the identity. Tests use this step; they do not write the identity record directly.

**Why.** AC-8.1 and AC-8.2 need a valid administrator credential "as set up by the system"; ADR-8 defers the creation of the first identity to an out-of-band setup act. Without a scriptable provisioning step, every administrator-only test is blocked.

**Serves.** TST-8, TST-14, TST-29, TST-31, TST-38, TST-39, TST-41, TST-45.

### C-10 — Per-test isolation and seeding through the delivered operations (A-8)

**Required.** The harness can create a fresh store per test (an in-memory store or a temporary file) and seed it only through the delivered operations (provisioning excepted). No test depends on another test's state or on execution order. The default integration store is in memory; the one test that is about durability (TST-6) uses a file store and a real stop/start.

**Why.** "Every test independent" is a constraint of the integration layer; a shared store makes a failure depend on the order of tests and makes a passing test meaningless.

**Serves.** Every integration test; TST-6 is the documented exception.

### C-11 — Concurrent requests with a pausable transaction boundary (A-4)

**Required.** The server processes requests concurrently. The cast operation and the delete operation accept a transaction-observer port, bound at composition. The test composition binds an observer with declared pause points: for the cast, **after the refusal pre-checks and before the first write**; for the delete, **after the ballot count and before the delete**. The test can (a) pause two operations, (b) release them together, and (c) release them in a chosen order (cast first, delete first). The observer records which operations were held and when each was released, so the test can present evidence that the two attempts really overlapped rather than hoping they did. The release composition binds a no-op observer that cannot block.

**Why.** AC-19.1 requires "at the same moment" and AC-7.2 requires both allowed orderings to be evidenced. Without the pause point, a passing test proves only that two requests did not overlap (ADR-12's own warning). This is the mandatory arrangement for the two concurrency criteria.

**Serves.** TST-7, TST-19.

### C-12 — A stop and start with the stored records preserved (A-5)

**Required.** A documented way to stop the system and start it again against the same store file, with all records preserved. A real process stop and start is required for TST-6's evidence; an in-process re-construction of the application over the same store may be used in addition, but it is not a substitute for the process stop/start.

**Why.** AC-6.1 says "the system is stopped and started again". A test that only creates a second application object has not demonstrated durability of the process's store.

**Serves.** TST-6.

### C-13 — Interface observation hooks, display granularity and a freezable client timer (A-10)

**Required.**
1. The rendered countdown exposes a documented, machine-readable observation value: the remaining interval the server supplied for that render (the base value) and the currently displayed value. The phase (`not_open`, `open`, `closed`) is exposed in a documented machine-readable form on the form view.
2. The live count and final count displays expose each option and its number in a documented machine-readable form.
3. The phone-number display is observable as the rendered text, and the mask rule is documented.
4. The display granularity (the unit in which the countdown is rendered) and the refresh cadence are documented. The verifier cannot choose an exact interval assertion until both are known.
5. The client's timer source is injectable in the test composition (the test can freeze it at a chosen elapsed value), so the browser script can observe the countdown at the render instant without racing a running timer. The release composition uses the real timer. The injection is not a customer-visible control.

**Why.** AC-16.1 requires the value shown to equal `closing time − current time` at the moment shown, and AC-16.2 an exact decrease over a known interval. Against a running display timer, exact equality cannot be asserted; against a frozen timer with a documented granularity it can. AC-15.1's "presents no countdown value", AC-16.3's zero at the closing instant on a page that was already open (ruling, journal entry 012: a page loaded at or after closing shows the closed state and no countdown), AC-16.4's no positive value after it, and AC-33.1's masking all need a machine-readable observation point, not a screenshot of arbitrary text.

**Serves.** TST-15, TST-16, TST-20, TST-23, TST-26, TST-28, TST-29, TST-30, TST-33.

### C-14 — Complete, machine-checkable surface registers (A-11)

**Required.** `docs/08-api.md` lists every operation with its request shape, its success shape, and **every refusal code it can return**; `docs/06-ux-design.md` lists every message the interface shows, each with a stable message identifier; the form-phase messages, the refusal messages and the phone-number mask rule are part of that list. A rendered message whose identifier is not in the table, or an operation whose refusal code is not in its list, is a defect: the audit test fails on it. A route, screen or message added later must be added to the register in the same change.

**Why.** AC-28.1 and AC-33.1 quantify over "every message" and "every interface". A universal claim is only testable against a finite, complete register; a test that scans only the pages it happens to open is the string-appearance check this project has forbidden. The register is also what TST-44 uses to prove the delivered surface is closed.

**Serves.** TST-28, TST-33, TST-44; TST-12 and TST-22 (the delivered change-operation surface).

### C-15 — The form view without a completed sign-in (A-12)

**Required.** The operation that shows a voting form's options, phase and countdown is reachable without a completed sign-in. No route may add a sign-in gate that the requirements do not state (UC-9; architecture §5.1).

**Why.** AC-2.1, AC-15.1 and AC-16.x are observed "when a voter views" a form; the use case's own notes say signing in is not a precondition of viewing. Adding a gate would be customer-visible behaviour outside the requirements, and it would make the anonymous observations in AC-29.3 and AC-30.3 unrepresentable.

**Serves.** TST-2, TST-15, TST-16, TST-17, TST-29 (AC-29.3), TST-30 (AC-30.3).

### C-16 — The zero rendering at the closing instant (A-10)

**Required.** At exactly the closing instant, the countdown reads zero in the interface (AC-16.3), and the documented zero rendering is observable through the C-13 hook. The phase at that instant is `closed` (ADR-3's phase rule); the interface must not, therefore, omit the countdown's zero state. What else the closed view shows is the UX design's choice (gap G-3).

**Why.** AC-16.3 requires a zero display at the closing instant, while the phase rule makes that instant already closed. If the closed view drops the countdown element entirely, AC-16.3 is not evidenced and becomes a finding against the interface.

**Serves.** TST-16.

### C-17 — Opaque identifiers and unknown-reference behaviour (A-2, A-13)

**Required.** Every reference (form, option, account, sign-in) is an opaque random value of a documented shape; no reference is a sequence and none encodes a creation order (ADR-1, data model §8). The test can present a well-formed reference that does not exist to an operation that names it, and the operation returns the specified code rather than a fault.

**Why.** AC-9.3, AC-13.1, AC-23.3 and every refusal-precedence test need an unknown reference; a sequence identifier would make the reference guessable and would also be an ordering channel.

**Serves.** TST-9, TST-13, TST-23, TST-37 … TST-43.

### C-18 — A complete interface reference the tests can call (A-11)

**Required.** `docs/08-api.md` documents, for every delivered operation: how it is addressed, the session/cookie behaviour, the request shape (well enough to construct every request the acceptance criteria describe), the success response shape (with the fields the assertions read: instants, phase, remaining interval, counts, option identities, masked phone number), and the exact refusal response. The test design in `docs/09-verification.md` is written without fixing an interface; this document is the point at which the concrete shapes are fixed, and the tests are written from it.

**Why.** The test design deliberately presumes no interface. The criteria cannot be exercised until the delivered interface is documented precisely enough to construct the requests and read the values. An operation without a documented refusal set is an untestable operation.

**Serves.** Every integration and interface-evidence test.

### C-19 — A release composition that can be shown to contain only release adapters (A-9)

**Required.** The release configuration is inspectable: a documented configuration read, or a documented check, shows which clock, delivery and observer bindings are in force. In the release configuration: the system clock is bound, the release delivery adapter is bound, the simulated and failing adapters are not present, no transaction observer can pause, and no interface route can change any of these. The test composition can be launched on a test-chosen port with a fresh store; the release composition can be launched the same way without any test binding.

**Why.** TST-26's release leg, TST-45 and ES-6's evidence need "the release configuration contains none of the seams" to be checkable, not asserted. ADR-12's reversal condition 3 is exactly this check.

**Serves.** TST-26, TST-45.

### C-20 — No seam reachable through the delivered interface (A-9, A-13)

**Required.** No delivered operation, request field, screen or administrator action sets the clock, selects a delivery outcome, pauses or orders a transaction, reads stored records, or reveals a sign-in code at release. A test that finds such a capability reports it as a defect (ES-6) and does not use it.

**Why.** ES-6 and ADR-12: a seam that is reachable is a customer-visible capability and a scope change project. The verifier will attempt the delivered surface with control-shaped requests as TST-45.

**Serves.** TST-45; the ES-6 finding in `docs/09-verification.md` §6.

---

## 3. Mapping: arrangement → constraint → tests

| Arrangement (docs/09 §2.5) | Provided by | Tests served | If absent |
|---|---|---|---|
| A-1 controllable clock | C-2 | TST-15, TST-16, TST-17, TST-20, TST-21, TST-22 | those six criteria cannot be evidenced; boundary tests become timing-dependent |
| A-2 known form times | C-3 | TST-9, TST-10, TST-15, TST-16, TST-20, TST-21 | no form can be placed at a known phase |
| A-3 delivery outcomes | C-6 | TST-23, TST-26, TST-27 | the simulated/release/failure criteria cannot be distinguished |
| A-4 concurrency barrier | C-11 | TST-7, TST-19 | the two mandatory concurrency criteria cannot be evidenced as stated |
| A-5 stop and start | C-12 | TST-6 | durability criterion untested |
| A-6 store inspection | C-8 | TST-5, TST-7, TST-19, TST-31, TST-32, TST-35, TST-36 | every inspection criterion untested |
| A-7 audit inspection | C-7 | TST-23, TST-27, TST-36 | the recorded events cannot be asserted |
| A-8 test environment | C-1, C-9, C-10 | every integration test | no test can start |
| A-9 release composition and recording transport | C-1, C-6, C-19 | TST-26, TST-45 | the release-configured criteria and the seam-isolation check untested |
| A-10 interface observation hooks | C-13, C-16 | TST-15, TST-16, TST-20, TST-23, TST-26, TST-28, TST-29, TST-30, TST-33 | interface criteria can only be asserted as strings, which is forbidden |
| A-11 surface registers | C-14, C-18 | TST-28, TST-33, TST-44, every test | universal claims have no finite object; requests cannot be constructed |
| A-12 anonymous form view | C-15 | TST-2, TST-15, TST-16, TST-17, TST-29, TST-30 | the anonymous observations cannot be made |
| A-13 input and refusal contract | C-4, C-5, C-17, C-20 | TST-4, TST-37 … TST-43, and every refusal assertion | exact-code assertions become guesswork |

---

## 4. What the implementer must not do to provide these

These are the shortcuts that would make the tests pass while proving nothing, and each is refused:

| Shortcut | Why it is refused |
|---|---|
| Add a test-only route, query parameter or screen that sets the clock or forces a delivery failure | Customer-visible capability; ES-6 and ADR-12 L2 refuse it. A seam is a composition binding (C-19). |
| Let the test write the store directly to set up times, ballots or accounts | It bypasses the operation under test; ADR-12 L3 refuses it. Seed through the delivered operations. |
| Read a count through the application's own count operation, then compare it with the same operation | Circular; the assertion must be computed from the stored ballot rows (C-8). |
| Mock the provider transport without checking the request against the provider's documentation | The contract test would prove the mock, not the request (ADR-4 D3). The recording transport captures the real shaping; the assertion compares it with the documented interface. |
| Render a hidden test element that only the test reads, while the visible interface shows something else | The observation is then not of the interface the customer sees. The hooks observe the same values the interface renders (C-13). |
| Keep the simulated sign-in code available to the administrator at release "for testing" | FR-26 and FR-28: at release the code is not shown; C-6 item 4 and C-19. |
| Leave the plaintext sign-in code in the store or in a response at release | The release path returns no code to the interface; the audit records no code value at release. |
| Return a refusal code in a debug field only when a special header is present | The code must be on every refusal, unconditionally (C-4). |

---

## 5. Where this file comes from, and what it is not

- The five arrangements of `docs/02-specification.md` §7.2 and ADR-12 map to A-1 … A-5 and C-2, C-3, C-6, C-11, C-12.
- The remaining arrangements (A-6 … A-13) are derived by the verification design from the inspection criteria, the audit criteria, the contract test, the interface-evidenced criteria and the exact-code assertions. The design's own §7 ES-2 table answers the specification's five; it does not claim to answer these. That is not a defect in the design; it is the point of the verifier writing the test design before the tests exist.
- This file is **not** a requirement, a design decision or a customer-visible feature. It is not evidence that any test exists or has run. The tests are implemented under `tests/` in a later round; this round only fixes what the implementation must provide so that they can be.

---

**End of the test constraints.** The acceptance criteria they serve are in `docs/02-specification.md`; the strategy and the test design are in `docs/09-verification.md`.
