# 09 — Verification strategy and test design

| | |
|---|---|
| Document | A6 preparation — the verification strategy and the design of every test the acceptance criteria require |
| Version | 1.1 — §13 added after the suite was implemented; the design sections are unchanged |
| Status | **Design plus the round-2 implementation and evidence record (§13).** The design sections state the plan; §13 and the run command state what was measured. Where the two differ, §13 and the round log govern. |
| Prepared by | `dv-verify`, verification, development group |
| Prepared for | `dv-impl` (the arrangements, in `docs/09b-test-constraints.md`), `dg-design` (the design obligations ES-1 … ES-6), `dg-req` (the ambiguous acceptance criteria reported in §11), `pm` (the round gate) |
| Input | `docs/02-specification.md` (36 functional requirements, 73 acceptance criteria counted in §9.2, §3.0 refusal register and precedence, §7.2 not-evidenced list, §7.3 ES-1 … ES-6); `docs/03-use-cases.md` (the refusal codes are the assertions); `docs/01-requirements.md`; `docs/04-architecture.md`; `docs/05-data-model.md`; `decisions/ADR-1.md` … `decisions/ADR-12.md`; `process/03-metrics.md`; `process/01-journal.md` entries 005–009; `process/02-lessons-from-attempt-1.md` |
| Date | 30 November 2026 |
| Number discipline | Every count in this document is a count of rows in a file, taken by a command shown beside it (§9.2). No test count, pass count, duration or coverage percentage appears anywhere, because no test exists. |

---

## 1. Purpose, and the one rule about evidence

### 1.1 What this document is

It is the **test design**: for every acceptance criterion in `docs/02-specification.md`, what would demonstrate it, at which layer, and in what arrangement. It also records the boundary cases the criteria imply, the criteria that cannot be demonstrated by a test as written, the design obligations ES-1 … ES-6 stated as requirements on the implementation, and the honest list of what will not be tested.

It exists **before** the implementation so that it constrains the implementation. A test written after the code tends to test the code's behaviour; a test designed before it tests the specification's. The arrangements the design must expose are therefore listed separately and addressed to the implementer (`docs/09b-test-constraints.md`), so the implementer does not have to guess what the tests will need.

### 1.2 What this document is not

It is not a test plan for a suite that exists; it contains no test code. When this document was written the suite did not exist and no `tests/` directory was created in that round; the suite was implemented in the following round, and its record is §13. It does not claim any acceptance criterion is met. It does not weaken an acceptance criterion: where a criterion cannot be demonstrated as written, that is recorded as a finding (§11), never resolved by substituting an easier assertion.

### 1.3 The one rule about evidence

**A check that cannot fail is not a check.** Before any output is called evidence, the question is: *what would this output look like if the behaviour were wrong?* If there is no such output, the check proves nothing.

Three consequences govern the whole design, and every row of §3 names its falsifier rather than only what it tests:

1. **A passing assertion must be the one that the faulty behaviour would break.** "The page contains the word *closed*" is not evidence that a form is closed; the scheduled state is. "The request returned 200" is not evidence that a ballot was recorded; the stored ballot row is. Every test below reads the effect from the place the effect lives: the stored records, the exact refusal code, the count computed from the records, the rendered value compared with the served value.
2. **The arrangement must be able to produce the failing case.** A test observes the effect, not the run. If an arrangement cannot make the wrong outcome possible (a sequential test for a concurrency criterion, a real-time test for a boundary instant), the test is not evidence for that criterion and is recorded untested rather than accepted.
3. **An assertion of appearance is never evidence of an action.** This is the failure recorded in `process/02-lessons-from-attempt-1.md`: a browser script asserted that a string appeared, took a screenshot, and called it evidence of an edit that never happened. In this design, interface evidence is produced only by a script that performs the action and asserts the result changed (§8), and screenshots accompany that assertion; they never replace it.

### 1.4 Terms used in this document

| Term | Meaning here |
|---|---|
| **Designed test** | A test whose arrangement and assertion are fixed in this document. It does not exist yet. |
| **TST-n** | The test group named by the specification for `FR-n`. A group has one case per acceptance criterion it covers; a row of §3 names the case. |
| **Cross-cutting test** | A test not attached to one acceptance criterion: the refusal-precedence tests (TST-37 … TST-43), the delivered-surface closure test (TST-44) and the release-configuration and seam-isolation check (TST-45). §4.3 and §4.4 design them. |
| **Arrangement (A-n)** | A seam or setup the test needs from the implementation. The register is §2.5; the implementer's obligations are `docs/09b-test-constraints.md`. |
| **Inspection (INS-n)** | A recorded inspection procedure used where a test cannot be the evidence (§5). It is not a test and is never counted as one. |
| **Layer** | `U` unit, `I` integration, `C` contract, `E` interface evidence (scripted browser and surface audit). §2.1. |
| **Falsifier** | The observation that would prove the assertion wrong; every row of §3 states one. |

---

## 2. Strategy

### 2.1 The four evidence layers

| Layer | Purpose | Constraint | May assert | May not assert |
|---|---|---|---|---|
| **U — Unit** | The rules, in isolation: the phase function, ballot validation and its precedence, the option-set rules, count availability, the masked-phone value, remaining-time arithmetic | No database, no HTTP, no clock of its own. The time is a value passed in. A unit test that opens a store or starts a server is not a unit test. | The exact decision a rule returns for given inputs, including the boundary instants and the refusal code order | Anything about the delivered system's wiring, storage, session or rendering; anything that requires real elapsed time |
| **I — Integration** | The delivered operations against a real store: the transaction boundaries, the constraints, the refusal codes and their precedence, the stored records, the audit trail, concurrency and durability | One fresh store per test; every test independent. The default store is in memory; the single durability test (TST-6) uses a file store and a real stop/start (the documented exception). Seeding only through the delivered operations. | The stored records, the exact refusal code, the per-option count computed from the records, the audit events, the outcome of concurrent operations | Rendered wording or layout (that is E); a rule already asserted at U without also asserting that it is wired |
| **C — Contract** | The external interface the system does not own: the text-message delivery request against the chosen service's documented interface | Offline. The request is captured by the recording transport; the assertion compares it with the provider's documentation fixture. No network connection is made. | The request's method, address, headers, body field names and types, and encoding, against the documentation | That the message arrives at a handset (release-only, NE-2); any behaviour of the system beyond the request's shape |
| **E — Interface evidence** | The criteria that are about what the interface shows: the phase statement before opening, the countdown, the masked phone number, the displayed counts, the message audit | Scripted browser run against the served system; the script performs the action and asserts the resulting state change, reading documented observation hooks (§8.2). A screenshot is captured only after its assertion passes, and never alone. | The rendered value against the value the server supplied for that render, the state transition caused by the action, the absence of the full phone number in the rendered page and the response bodies | Stored records (that is I); a claim that an action happened merely because a string appeared |

**Why the split matters.** Most acceptance criteria have exactly one place where their truth is observable. Putting the assertion in the wrong layer either makes it circular (asserting a count by calling the count operation and comparing it with itself), or makes it weaker than the criterion (asserting that a page showed text instead of that the state changed). §2.2 states the assignment rule.

### 2.2 How an assertion is assigned to a layer

1. **A pure rule is asserted at U against its inputs, including the exact boundary values.** For example the phase function is asserted at the opening instant minus one unit, at the opening instant, at the closing instant minus one unit, at the closing instant, and after it; the ballot-validation order is asserted at U before the same requests are made at I.
2. **A criterion about a system decision (a refusal code, a recorded effect, a count, a stored value) is asserted at I against the stored records and the exact code.** The stored records are read directly (`docs/09b-test-constraints.md` C-8), never through the operation whose value is being asserted.
3. **A criterion whose words are about the interface ("shows", "presented", "presented as a choice") is asserted at E for the rendering, and at I for the state the rendering stands on.** AC-16.1, for example, is exact at I on the served remaining value and fidelity-at-render at E; the criterion is not evidenced by E alone.
4. **An external request is asserted at C.** No acceptance criterion is evidenced by the C layer alone except the documentation-conformance leg of AC-26.2.
5. **When two layers could both assert it, the lower layer is primary and the higher layer adds only the claim the lower cannot make.** The table in §3 names the primary layer first.
6. **No test is moved up a layer to make it easier to write.** A criterion that cannot be asserted at its proper layer is reported as a finding, not rewritten.

### 2.3 Test identity and naming

- The specification supplies `TST-1` … `TST-36` and maps each to `FR-n`; `TST-34` does not exist because `FR-34` is inspection-only (§5, NE-1). All 35 primary ids are kept unchanged — the traceability chain is the specification's, not this document's.
- A group with several criteria has one case per criterion, named `TST-n/AC-x.y`, so a failing case names the criterion it failed.
- Nine cross-cutting groups are added as `TST-37` … `TST-45` (§4.3, §4.4). They assert the refusal precedence and the delivered-surface closure, which are part of the specified observable behaviour but are not attached to one functional requirement. They are new because the specification says the precedence "is part of the observable behaviour and the tests assert it" and supplies no id for it.
- An inspection is named `INS-1` … `INS-4` and is never called a test.

### 2.4 The mandatory set

These test groups cannot be deferred, and a round that lacks any of them cannot claim the affected requirement:

| Test | Why mandatory | Source |
|---|---|---|
| TST-19 | The one-step duplicate guard has no independent runtime second line; the concurrency refusal is the only direct evidence, and a sequential test does not demonstrate it | CR-13's recorded cost; `docs/02-specification.md` FR-19 notes; ES-1 |
| TST-7 | An accepted ballot must never be lost to a concurrent deletion; both allowed orderings must be evidenced | FR-7; ES-3 |
| TST-36 | The unlinkability claim is an absence; it is evidenced only by inspecting the stored records, and a correlation check that finds a pairing triggers CR-13's reversal condition | FR-36; NFR-2 |
| TST-6 | A recorded ballot must survive a stop and start; a test that never restarts the system does not evidence it | FR-6; NFR-3 |
| TST-15, TST-16, TST-17, TST-20, TST-21, TST-22 | The opening and closing instants are where the requirements change behaviour; a system that refuses one unit early or accepts one unit late fails the requirements | FR-15 … FR-22; ADR-3 |
| TST-26 | The release configuration and the provider-documented request are the only pre-release evidence for the paid-delivery condition | C-1; FR-26 |

### 2.5 Arrangement register

The test design needs the following arrangements. A-1 … A-5 are the five `docs/02-specification.md` §7.2 arrangements, provided by ADR-12. A-6 … A-13 are additional arrangements derived by this design; the design's ES-2 answer does not cover them, and they are reported to `dg-design` as the verifier's requirement under ES-2 (`R-6` in §6). The implementer's obligations are `docs/09b-test-constraints.md`.

| # | Arrangement | Provided by | Tests that need it |
|---|---|---|---|
| **A-1** | A controllable clock: the test sets the instant the server will sample for the next operation | ADR-3, ADR-12; C-2 | TST-15, TST-16, TST-17, TST-20, TST-21, TST-22, TST-29, TST-30, TST-6 |
| **A-2** | Known opening and closing times set through the delivered operations, and returned in a machine-readable form | ADR-12 arrangement 2; C-3 | TST-9, TST-10, TST-15, TST-16, TST-20, TST-21 |
| **A-3** | Simulated, failing and release delivery adapters, the release adapter with a recording transport; the failing adapter scriptable per attempt | ADR-4, ADR-12 arrangement 3; C-6 | TST-23, TST-26, TST-27 |
| **A-4** | Genuinely concurrent requests plus a test-only transaction observer that can hold a cast and a delete after their pre-checks and release them together or in a chosen order | ADR-12 arrangement 4, extended with ordered release; C-11 | TST-7, TST-19 |
| **A-5** | A documented stop and start of the process against the same durable store | ADR-12 arrangement 5; C-12 | TST-6 |
| **A-6** | Direct read-only inspection of every stored record type, its columns, and its engine-surfaced key and ordering metadata, with an assertable absence of columns | New in this design; C-8 | TST-5, TST-7, TST-19, TST-31, TST-32, TST-33 (response side), TST-35, TST-36, INS-2, INS-3 |
| **A-7** | Direct inspection of the audit trail: events, fields, and the delivery target resolved to the account's phone number | New; C-7 | TST-23, TST-27, TST-36 |
| **A-8** | A test environment: documented provisioning of the one administrator identity, a fresh store per test, seeding only through delivered operations | New; C-1, C-9, C-10 | Every integration test; TST-8, TST-14, TST-29, TST-31, TST-38, TST-39, TST-41 |
| **A-9** | A launchable release composition with the recording transport fitted, so the release request is captured with no network | New; C-1, C-6, C-19 | TST-26, TST-45 |
| **A-10** | Interface observation hooks: phase, served remaining value, rendered countdown, per-option count displays, masked phone display; documented display unit and refresh cadence; a client timer that can be frozen in the test composition | New; C-13, C-16 | TST-15, TST-16, TST-20, TST-23, TST-26, TST-28, TST-29, TST-30, TST-33 |
| **A-11** | Complete surface registers: every operation with its refusal set in `docs/08-api.md`; every message with a stable identifier in `docs/06-ux-design.md`; the phone-number mask rule documented | New; C-14, C-18 | TST-28, TST-33, TST-44, and every test that constructs a request |
| **A-12** | The voting-form view without a completed sign-in (the requirements do not restrict viewing; UC-9 says so) | New; C-15 | TST-2, TST-15, TST-16, TST-17, TST-29, TST-30 |
| **A-13** | The input and refusal contract: the request shapes that reach the domain refusals (no option, two options, unknown reference), the exact code in a machine-readable field, transport input errors distinguishable from the sixteen codes | New; C-4, C-5, C-17 | TST-4, TST-9, TST-13, TST-23, TST-37 … TST-44 |

---

## 3. The test design

### 3.1 Coverage summary

Every one of the 73 acceptance criteria has a designed test except AC-34.1, which is inspection-only (§5). The gaps are named, not omitted.

| CR | Functional requirements | Acceptance criteria | Test groups | Primary layers | Gap |
|---|---|---|---|---|---|
| CR-1 | FR-1 | AC-1.1, AC-1.2 | TST-1 | I | — |
| CR-2 | FR-2, FR-3, FR-4 | AC-2.1, AC-3.1, AC-4.1 … AC-4.3 | TST-2, TST-3, TST-4, TST-37 | U, I, E | — |
| CR-3 | FR-5, FR-6, FR-7 | AC-5.1 … AC-7.2 | TST-5, TST-6, TST-7 | I | — |
| CR-4 | FR-8 … FR-14 | AC-8.1 … AC-14.3 | TST-8 … TST-14, TST-38, TST-39, TST-44 | I | — |
| CR-5 | FR-15, FR-16, FR-17 | AC-15.1 … AC-17.1 | TST-15, TST-16, TST-17 | U, I, E | — |
| CR-6 | FR-18, FR-19 | AC-18.1 … AC-19.2 | TST-18, TST-19 | I | — |
| CR-7 | — (withdrawn) | — | — | — | By design: no requirement, no criterion, no test. |
| CR-8 | FR-20 | AC-20.1, AC-20.2 | TST-20 | U, I, E | — |
| CR-9 | FR-21, FR-22 | AC-21.1 … AC-22.2 | TST-21, TST-22, TST-44 | U, I | — |
| CR-10 | FR-23 … FR-28 | AC-23.1 … AC-28.1 | TST-23 … TST-28 | I, C, E | AC-26.1 real-handset leg, NE-2; AC-26.2 blocked on provider documentation, V-4; AC-28.1 bounded, NE-5 |
| CR-11 | FR-29, FR-30 | AC-29.1 … AC-30.4 | TST-29, TST-30, TST-42, TST-43 | I, E | — |
| CR-12 | FR-31 … FR-34 | AC-31.1 … AC-34.1 | TST-31, TST-32, TST-33; INS-2 | I, E, inspection | AC-34.1 has no test, NE-1 |
| CR-13 | FR-35, FR-36 | AC-35.1 … AC-36.3 | TST-35, TST-36, TST-19 | I, inspection | AC-36.2 bounded, NE-4 |

### 3.2 The test design table

One row per acceptance criterion. Column meanings: **Test id** — the group and the case; **Arrangement** — the register entries (A-n) plus the concrete setup; **Assertion that fails** — the assertion and the observation that would prove it wrong; **Layer** — `U`, `I`, `C`, `E` as defined in §2.1 (primary first).

#### CR-1 — several voting forms

| AC | Criterion, in short | Test id | Arrangement | Assertion that fails if the behaviour is wrong | Layer |
|---|---|---|---|---|---|
| AC-1.1 | Two voting forms coexist, each with its own options and times | TST-1 | A-2, A-8: administrator creates form A (options a1, a2; instants t1 … t2) and form B (options b1, b2; instants t3 … t4); both are viewed through the delivered view operation | Assert each view returns its own form's name, option identities and both instants, and both records are present in the store. Fails if either view carries the other form's option or instant, if only one form exists, or if any returned value differs from the created one. | I |
| AC-1.2 | A ballot on the first form leaves the second unchanged | TST-1 | A-2, A-6, A-8: two open forms; one account signed in; snapshot form B's row, option rows and recorded ballots; cast on A; re-read | Assert B's snapshot is value-for-value identical before and after, A's per-option aggregate is one greater and A is still viewable. Fails if any B row differs, B's count changes, or A becomes absent. | I |

#### CR-2 — options, and a ballot for exactly one option

| AC | Criterion, in short | Test id | Arrangement | Assertion that fails if the behaviour is wrong | Layer |
|---|---|---|---|---|---|
| AC-2.1 | The form presents its own options, and no other form's | TST-2 | A-2, A-8, A-12: two open forms A and B with distinct option identities; view A anonymously | Assert the presented option identity set equals the stored option set of A exactly (both directions, same size), and the rendered form shows exactly those choices. Fails if any option of B appears, an option of A is missing, or a different form is presented. | I + E |
| AC-3.1 | An accepted ballot names one option and is recorded | TST-3 | A-2, A-6, A-8: signed-in voter, open form with two options, no earlier ballot; record the ballot count; cast naming option o | Assert the response carries no refusal code, the stored ballot rows for the form are one more than before, exactly one new row names form A and option o, and the per-option aggregate for o is one greater. Fails if the ballot is refused, the count is unchanged, or the recorded option or form differs. | I |
| AC-4.1 | An option of another form is refused | TST-4 | A-2, A-6, A-8, A-13: forms A and B open; cast on A naming an option identity of B | Assert the exact code `invalid_option`, the ballot counts of both forms unchanged, and no new ballot row. Fails if the ballot is accepted, the code differs, or any count changes. | I |
| AC-4.2 | Two options named is refused | TST-4 | Same, with a request naming two option identities of A | Assert the exact code `multiple_options`, the count unchanged, no new ballot row. Fails if the code is `invalid_option`, the ballot is accepted, or a row is recorded. | I |
| AC-4.3 | No option named is refused | TST-4 | Same, with a request naming no option | Assert the exact code `invalid_option`, the count unchanged, no new ballot row. Fails if a transport or schema error replaces the code (A-13 makes that a defect), the code differs, or a ballot is recorded. | I |

#### CR-3 — ballots are recorded

| AC | Criterion, in short | Test id | Arrangement | Assertion that fails if the behaviour is wrong | Layer |
|---|---|---|---|---|---|
| AC-5.1 | An accepted ballot is among the recorded ballots, naming its option and form | TST-5 | A-2, A-6, A-8: accept a ballot; read the stored ballots directly | Assert exactly one new row, naming the chosen option identity and the form. Fails if the row is absent, names another option or form, or more than one row appears. | I |
| AC-5.2 | The live and final counts equal the stored ballot aggregate | TST-5 | A-1, A-6, A-8: open form with ballots from two accounts; administrator reads the live count; clock advanced past the closing instant; final count read; test computes the per-option aggregate from the stored rows | Assert every option's displayed number equals the test-computed aggregate at both reads, including an option with zero ballots, and the final numbers equal the last live numbers. Fails if any option's number differs by one, an option is missing, or the final number is not the aggregate. | I |
| AC-6.1 | A recorded ballot survives a stop and start | TST-6 | A-1, A-5, A-6: accept a ballot; snapshot the ballot rows and per-option counts; stop the process and start it against the same store; view and count again | Assert the ballot rows and per-option counts are value-for-value unchanged after the restart. Fails if the restarted system has no ballot, a changed row, or a different count. | I |
| AC-6.2 | A recorded ballot remains after the closing time | TST-6 | A-1, A-6: accept a ballot; advance the clock to and past the closing instant; read the stored ballots | Assert the ballot row is present and remains in the per-option aggregate. Fails if the ballot disappears or is removed from the count at or after closing. | I |
| AC-7.1 | Deleting a form that holds a ballot is refused and the record stays | TST-7 | A-2, A-6, A-8: form with at least one ballot; administrator attempts deletion; read the stored rows | Assert the exact code `form_has_ballots`, the form and its options still present, every ballot row identical. Fails if the deletion succeeds, the code differs, or any record changes. | I |
| AC-7.2 | A simultaneous cast and delete never loses an accepted ballot | TST-7 | A-4, A-6, A-8: form with no ballots; observer holds one cast after its pre-checks and one delete after its count; three runs — release together, release the cast first, release the delete first | Assert, for the simultaneous run, one of the two allowed outcomes and no third: (ballot recorded and deletion refused `form_has_ballots` and form present) or (cast refused `form_not_found` and form absent and no ballot row for it). Assert for the cast-first run: ballot recorded, deletion refused `form_has_ballots`. Assert for the delete-first run: deletion succeeded, cast refused `form_not_found`, no ballot row. Fails on any other code or state, or if a ballot row references an absent form. | I |

#### CR-4 — administrator sign-in and management of voting forms

| AC | Criterion, in short | Test id | Arrangement | Assertion that fails if the behaviour is wrong | Layer |
|---|---|---|---|---|---|
| AC-8.1 | A valid administrator sign-in entitles the administrator operations | TST-8 | A-8, C-9: provision the administrator identity; sign in with the valid secret; create a voting form | Assert the sign-in completes and the creation has no refusal code and a new form row exists with the returned reference. Fails if the sign-in is refused, the creation is refused (with `not_administrator` or any other code), or no form is created. | I |
| AC-8.2 | Wrong credentials are refused and grant nothing | TST-8 | A-8: sign in with a wrong secret; then attempt an administrator-only operation | Assert the exact code `wrong_credentials`, the follow-up operation refused `not_administrator`, and the store unchanged. Fails if the sign-in completes, the code differs, or the follow-up operation is allowed. | I |
| AC-9.1 | An administrator creates a form; it exists, is viewable, and replaces nothing | TST-9 | A-2, A-8: administrator creates a form; views it; reads the other forms' snapshots | Assert the form row exists with the returned reference, the view returns it, and every other form's snapshot is unchanged. Fails if the form is absent, not viewable, or another form changes. | I |
| AC-9.2 | The viewed form presents its own options and times | TST-9 | A-2, A-8: several forms exist; view one | Assert the returned name, option identity set, opening instant and closing instant equal the stored values of that form exactly. Fails if another form's value appears or any value differs. | I |
| AC-9.3 | An unknown form reference is refused | TST-9 | A-2, A-13: view a well-formed reference that exists on no form | Assert the exact code `form_not_found` and no state change. Fails if another code, a transport fault, or a success response appears. | I |
| AC-10.1 | Options can be changed before opening, and the change shows | TST-10 | A-1, A-2, A-8: form not yet open; three cases — add an option, remove an option, replace the option set; view after each | Assert after each case the presented option identity set equals the expected changed set and the stored option rows match it. Fails if a change is refused or the view still shows the old set. | I |
| AC-11.1 | Changing options after opening is refused and changes nothing | TST-11 | A-1, A-2, A-8: form open (opening not after now, now before closing); administrator changes the options | Assert the exact code `options_frozen`, the stored option rows and the view unchanged. Fails if the change is applied, the code is `form_closed` or another code, or the option set changes. | I + U |
| AC-12.1 | Every change is refused after closing | TST-12 | A-1, A-8, A-13, TST-44: closed form; attempt the options change, the closing-time change, and every change operation in the delivered register | Assert each attempt's exact code is `form_closed` and the stored form and option rows are unchanged. Fails if any other code appears or any change is applied. | I |
| AC-12.2 | A ballot on a closed form is refused | TST-12 | A-1, A-6, A-8: closed form; signed-in voter casts a valid option | Assert the exact code `form_closed`, no new ballot row, the aggregate unchanged. Fails if the ballot is accepted or the code differs. | I |
| AC-13.1 | A form with no ballots can be deleted, and nothing else changes | TST-13 | A-2, A-6, A-8: form with no ballots; administrator deletes it; views it; reads the other records | Assert the deletion succeeds, the later view returns `form_not_found`, the form and option rows are gone, and every other form's, account's and ballot row is unchanged. Fails if the form remains, the code differs, or another record changes. | I |
| AC-13.2 | A form with a ballot cannot be deleted | TST-13 | A-2, A-6, A-8: form with at least one ballot; administrator attempts deletion | Assert the exact code `form_has_ballots`, the form present, every ballot row identical. Fails if the deletion succeeds or the code differs. | I |
| AC-14.1 | Creating a form without administrator entitlement is refused | TST-14 | A-8: an anonymous requester and a signed-in voter each attempt creation; read the form rows | Assert both attempts return the exact code `not_administrator` and no form row is added. Fails if a form is created, the code differs, or only one of the two requester kinds is covered by the arrangement. | I |
| AC-14.2 | Changing a form without administrator entitlement is refused | TST-14 | A-8: an anonymous requester and a signed-in voter each attempt the options change and the closing-time change on an existing form | Assert each returns `not_administrator` and the form row is unchanged. Fails if a change is applied or the code differs. | I |
| AC-14.3 | Deleting a form without administrator entitlement is refused | TST-14 | A-8: an anonymous requester and a signed-in voter each attempt deletion | Assert each returns `not_administrator` and the form is still present. Fails if the form is deleted or the code differs. | I |

#### CR-5 — a countdown on each voting form

| AC | Criterion, in short | Test id | Arrangement | Assertion that fails if the behaviour is wrong | Layer |
|---|---|---|---|---|---|
| AC-15.1 | Before opening: phase stated, no countdown value | TST-15 | A-1, A-2, A-10, A-12: form with opening instant in the future; anonymous view | Assert the served phase is `not_open`, no remaining interval value is served, the rendered phase is the documented not-open state, and no countdown value is rendered. Fails if the phase is open or closed, or any countdown value appears (fixed opening and closing times may appear). | U + I + E |
| AC-16.1 | The remaining time equals closing time minus now | TST-16 | A-1, A-2, A-10: open form; clock set to instant T; view; client timer frozen at the render in the test composition | Assert the served remaining interval equals closing instant minus T exactly in the documented unit, and the rendered value equals the documented rendering of the served value. Fails if the value is off by one unit in either place or the rendering differs from the served value. | U + I + E |
| AC-16.2 | The remaining time decreases by the elapsed interval | TST-16 | A-1, A-2, A-10: two views at T and T + Δ, where Δ is an exact multiple of the documented display unit; both while open; one case with closing at or before T + Δ | Assert the served remaining values differ by exactly Δ and the rendered values differ by exactly Δ; in the closing case assert the remaining value is zero and no positive value is shown. Fails if the difference is wrong in either place or a positive value appears at or after closing. | U + I + E |
| AC-16.3 | At the closing instant the countdown reads zero | TST-16 | A-1, A-2, A-10: clock set exactly to the closing instant; view | Assert the served remaining value is zero and the rendered countdown is the documented zero state (C-16). Fails if a positive value, an absent countdown, or a non-zero rendering appears. | U + I + E |
| AC-16.4 | After closing, no positive remaining time | TST-16 | A-1, A-2, A-10: clock set after the closing instant; view | Assert no positive remaining value is served and the rendered countdown is not positive. Fails if any positive value is shown. | I + E |
| AC-17.1 | A ballot before opening is refused and records nothing | TST-17 | A-1, A-2, A-6, A-8: form opening in the future; signed-in voter casts a valid option | Assert the exact code `form_not_open`, no new ballot row, the aggregate unchanged. Fails if the ballot is accepted or the code differs. | U + I |

#### CR-6 — one ballot per account on a voting form

| AC | Criterion, in short | Test id | Arrangement | Assertion that fails if the behaviour is wrong | Layer |
|---|---|---|---|---|---|
| AC-18.1 | A second ballot from the same account is refused | TST-18 | A-2, A-6, A-8: account with an accepted ballot on a form; second cast on the same form | Assert the exact code `already_voted`, the ballot count unchanged, and no second ballot row. Fails if the ballot is accepted or the count rises. | I + U |
| AC-18.2 | The same account may vote on another form | TST-18 | A-2, A-6, A-8: account with a ballot on form A; cast on a different open form B | Assert success, one new ballot row on B, B's aggregate one greater, A's rows unchanged. Fails if refused, or if the ballot is recorded on A. | I |
| AC-19.1 | Simultaneous attempts produce exactly one ballot | TST-19 | A-4, A-6, A-8: account with no ballot on an open form; at least two attempts held after the duplicate pre-check; released together; observer records the hold | Assert exactly one success and every other attempt's exact code `already_voted`; exactly one new ballot row; the aggregate exactly one greater; exactly one who-voted row for the pair. Fails if two ballots are recorded, any loser's code differs, the count is not one greater, or the observer record does not show every attempt held before any commit. | I |
| AC-19.2 | A further attempt after the simultaneous ones is refused | TST-19 | A-4, A-8: after the concurrent set, one further cast | Assert the exact code `already_voted` and the count unchanged. Fails if the further ballot is accepted. | I |

#### CR-8 — administrator changes the countdown

| AC | Criterion, in short | Test id | Arrangement | Assertion that fails if the behaviour is wrong | Layer |
|---|---|---|---|---|---|
| AC-20.1 | The change moves the countdown and the acceptance boundary | TST-20 | A-1, A-2, A-8: open form with closing c1; administrator changes it to c2 in the future; view; cast at T1 before c2; cast at T2 equal to c2 (second account) | Assert the served remaining targets c2, the T1 ballot is accepted and stored, and the T2 ballot returns `form_closed` with no row. Fails if the countdown still targets c1, or the c2 ballot is accepted. | U + I + E |
| AC-20.2 | A change before opening sets the countdown target and the stopping instant | TST-20 | A-1, A-2, A-8: form not yet open; administrator changes the closing time to c2; clock advanced into the window; view; cast at c2 | Assert the stored closing value is c2, the served remaining targets c2, and the ballot at c2 returns `form_closed`. Fails if the stored value is unchanged, the countdown targets another instant, or the c2 ballot is accepted. | U + I + E |

#### CR-9 — no ballots once the countdown reaches zero, and no reopening

| AC | Criterion, in short | Test id | Arrangement | Assertion that fails if the behaviour is wrong | Layer |
|---|---|---|---|---|---|
| AC-21.1 | At the closing instant a ballot is refused without administrator action | TST-21 | A-1, A-2, A-6, A-8: open form with ballots, no administrator action between observations; clock set exactly to the closing instant; cast a valid option from a new account | Assert the exact code `form_closed`, no new ballot row, the aggregate unchanged. Fails if the ballot is accepted. | U + I |
| AC-21.2 | After the closing instant a ballot is refused | TST-21 | A-1, A-8: clock after closing; cast | Assert `form_closed`, no ballot row. Fails if accepted. | I |
| AC-22.1 | A closed form cannot be reopened by changing its closing time | TST-22 | A-1, A-2, A-8: closed form; administrator changes the closing time to a future instant; cast afterwards | Assert the exact code `form_closed`, the stored closing value unchanged, and the later ballot still `form_closed`. Fails if the change is applied, the form later accepts a ballot, or the code differs. | U + I |
| AC-22.2 | Every change is refused on a closed form and the form stays closed | TST-22 | A-1, A-8, TST-44: closed form; attempt every change operation in the delivered register; then cast | Assert each change returns `form_closed`, the stored rows are unchanged, and the ballot returns `form_closed`. Fails if any change is accepted or the form accepts a ballot. | I |

#### CR-10 — the phone-number step at sign-in, with simulated delivery

| AC | Criterion, in short | Test id | Arrangement | Assertion that fails if the behaviour is wrong | Layer |
|---|---|---|---|---|---|
| AC-23.1 | Starting sign-in generates, shows and records a code, and sends no message | TST-23 | A-3, A-7, A-8, E: simulated composition; account; start voter sign-in with the account's number | Assert the voter-visible path carries a sign-in code, the audit trail holds a generated event with that code for that sign-in, and the recording release transport received zero requests. Fails if no code is shown, the audit lacks the event, or any delivery send is recorded. | I + E |
| AC-23.2 | The recorded delivery target is the account's phone number | TST-23 | A-7, A-8: inspect the delivery-attempt record for the sign-in | Assert the record's sign-in and account references resolve to the account whose stored phone number equals the number used. Fails if the target is another account, absent, or unresolvable. | I |
| AC-23.3 | An unknown identification is refused and generates no code | TST-23 | A-8, A-13: start sign-in with a number stored on no account | Assert the exact code `account_not_found` and no generated-code event and no sign-in row for it. Fails if a code is generated or the code differs. | I |
| AC-24.1 | The correct code completes sign-in | TST-24 | A-3, A-8: start sign-in; read the code from the voter-visible path; present it; then cast on an open form | Assert the sign-in completes and the consequent cast is accepted and recorded (the completion is evidenced by what it enables). Fails if the sign-in is not completed or the later cast returns `not_signed_in`. | I |
| AC-24.2 | A wrong code is refused, does not complete sign-in, and leaves the account un-signed-in | TST-24 | A-3, A-6, A-8: start sign-in; present a wrong code; then cast | Assert the exact code `wrong_sign_in_code`, the later cast returns `not_signed_in`, and no ballot row exists. Fails if the sign-in completes or the ballot is accepted. | I |
| AC-25.1 | No ballot without any voter sign-in | TST-25 | A-6, A-8: no sign-in; cast on an open form | Assert the exact code `not_signed_in` and no ballot row. Fails if accepted or the code differs. | I |
| AC-25.2 | No ballot after a started but incomplete sign-in | TST-25 | A-3, A-8: start sign-in (code generated, not presented); cast | Assert `not_signed_in` and no ballot row. Fails if accepted. | I |
| AC-26.1 | In the release configuration the code goes to the real delivery service and is not shown | TST-26 | A-3, A-9, A-8, E: release composition with the recording transport; start sign-in | Assert the recording transport received exactly one request, addressed to the account's number in the documented shape; the code string appears in no response body and no rendered page; no code value is recorded in the audit trail. Fails if the code is displayed or recorded as a value, no request is captured, or the target differs. | I + C + E |
| AC-26.2 | The delivery request conforms to the chosen service's documentation | TST-26 | A-3, A-9, C: captured request compared with the provider's documentation fixture by a recorded mapping table | Assert every documented element matches: method, address, headers, body field names and types, encoding. Fails on any mismatch, and the test cannot exist until the provider and its documentation are recorded (V-4). | C |
| AC-27.1 | A delivery failure is reported and recorded | TST-27 | A-3, A-7, A-8: failing adapter scripted to fail the first attempt; start sign-in | Assert the voter-visible path returns the exact code `code_delivery_failed` at the documented carrier and the audit trail holds a delivery-failed event for the sign-in. Fails if the voter sees nothing, the code differs, or the event is not recorded. | I |
| AC-27.2 | An administrator re-issues and the voter can complete with the new code | TST-27 | A-3, A-7, A-8: after the recorded failure, administrator re-issues; the scripted second attempt succeeds; the voter presents the new code | Assert a new code is generated and delivered (second attempt recorded), the audit holds a re-issued event, the voter completes sign-in with the new code, and the previous code no longer completes it. Fails if no new code or record appears, or completion fails. | I |
| AC-28.1 | No message claims the phone is verified | TST-28 | A-10, A-11, E: audit the registered message catalogue and every voter-sign-in response against the documented claim list | Assert no registered message or sign-in response contains a claim that the phone number is verified, owned, confirmed or proven, and each sign-in-step message uses the documented sign-in-code description. Fails if such a claim appears or a sign-in-step message omits the required description. Limit: only messages the system defines (NE-5). | E |

#### CR-11 — live count administrator-only; final count for signed-in accounts

| AC | Criterion, in short | Test id | Arrangement | Assertion that fails if the behaviour is wrong | Layer |
|---|---|---|---|---|---|
| AC-29.1 | The administrator's live count equals the recorded ballots per option | TST-29 | A-2, A-6, A-8: open form with ballots from two accounts on distinct options; administrator views the live count | Assert every option's displayed number equals the test-computed stored aggregate, including an option with zero ballots. Fails if any number differs or an option is missing (ADR-11: zero is a number). | I + E |
| AC-29.2 | A signed-in voter cannot see the live count | TST-29 | A-2, A-8: voter signed in; requests the live count while the form is open | Assert the exact code `not_administrator` and no per-option number in the response. Fails if a count is returned or the code differs. | I |
| AC-29.3 | An anonymous requester cannot see the live count | TST-29 | A-8, A-12: no sign-in; requests the live count | Assert `not_administrator` and no per-option number. Fails if a count is returned or the code differs. | I |
| AC-30.1 | A signed-in account sees the final count after closing | TST-30 | A-1, A-2, A-6, A-8: closed form with ballots; signed-in voter reads the final count | Assert every option's displayed number equals the test-computed stored aggregate. Fails if any number differs or an option is missing. | I |
| AC-30.2 | The administrator sees the same final numbers | TST-30 | A-1, A-8: administrator reads the final count on the same form | Assert the administrator's numbers equal the test-computed aggregate and equal the numbers the voter read in TST-30/AC-30.1. Fails if either comparison differs. | I |
| AC-30.3 | An anonymous requester cannot see the final count | TST-30 | A-1, A-8: no sign-in; requests the final count of a closed form | Assert `not_signed_in` and no per-option number. Fails if a count is returned or the code differs. | I |
| AC-30.4 | The final count is not available while the form is open | TST-30 | A-1, A-8: open form; signed-in account requests the final count | Assert the exact code `final_count_not_available` and no per-option number. Fails if a count is returned or the code differs. | I |

#### CR-12 — one phone number per account, and no other personal data

| AC | Criterion, in short | Test id | Arrangement | Assertion that fails if the behaviour is wrong | Layer |
|---|---|---|---|---|---|
| AC-31.1 | An administrator creates an account with a name and one phone number | TST-31 | A-6, A-8: administrator creates an account with a known name and number; read the account rows; start sign-in with that number | Assert the account row's name equals the supplied name, exactly one phone column equals the supplied text, and the sign-in lookup resolves that number to that account. Fails if a field is missing or differs, if a second account holds the number, or if the lookup resolves to another account. | I |
| AC-31.2 | A duplicate phone number is refused and the existing account unchanged | TST-31 | A-6, A-8: create a second account with an existing number | Assert the exact code `phone_taken`, the account row count unchanged, and the existing account row identical. Fails if the account is created or the existing row changes. | I |
| AC-31.3 | Each account holds exactly one phone number and never more | TST-31 | A-6: inspect every account row after several creations | Assert each row has one name and one phone value, and no second phone column or phone-bearing record linked to an account exists. Fails if any account has zero or two numbers, or a second phone structure exists. | I |
| AC-31.4 | Account creation without administrator entitlement is refused | TST-31 | A-6, A-8: an anonymous requester and a signed-in voter each attempt creation | Assert both return `not_administrator` and the account rows are unchanged. Fails if an account is created or the code differs. | I |
| AC-32.1 | The only personal data held about a voter is a name and one phone number | TST-32; INS-2 | A-6: create accounts and use sign-in; inspect the account rows; the wider negative over all record types is INS-2 | Assert each account row's personal fields are exactly one name and one phone number and no other personal field. Fails if an account row holds any other personal field; the wider claim is not asserted by this test (NE-3). | I + inspection |
| AC-33.1 | Every interface that shows a phone number shows it masked | TST-33 | A-10, A-11, E, I: create an account with a known full number; exercise every registered interface that shows a number (creation view, sign-in view, refusal messages that refer to an account) | Assert every rendered page and response body contains a masked representation conforming to the documented mask rule and zero occurrences of the full number string. Fails if the full number appears anywhere, or a display shows it unmasked. | E + I |
| AC-34.1 | The phone number is used only to deliver the sign-in code | — (INS-1) | No test. INS-1 enumerates every use of the phone number against the closed list of `docs/04-architecture.md` §6; the inspection fails on any use outside it | No automated assertion exists; the inspection fails on any use of the number not in the enumerated list (for example a fragment search, an export, a full display, a value on a ballot or on the who-voted record). The literal "exactly one use" is not satisfiable while the journal entry 009 ruling makes the number the sign-in identifier (V-17, NE-1). | inspection |

#### CR-13 — a recorded ballot cannot be tied to the account that cast it

| AC | Criterion, in short | Test id | Arrangement | Assertion that fails if the behaviour is wrong | Layer |
|---|---|---|---|---|---|
| AC-35.1 | A recorded ballot carries no account-identifying value | TST-35 | A-6, A-8: two accounts cast on the same form; inspect every recorded-ballot row and the account rows | Assert each ballot row's fields are exactly the documented three (form, option, nonce); each names a form and an option of that form; no field value equals an account reference or an account's phone number, or a documented derivation of either. Fails if an account-identifying or derived value appears, or an extra field exists. | I + inspection |
| AC-36.1 | The who-voted record does not show which ballot an account cast | TST-36 | A-6, A-8: same arrangement; inspect the who-voted rows and the ballot rows | Assert each who-voted row holds exactly (form, account); no value in it equals a ballot's nonce, option or a value derived from them; no ballot row references a who-voted row. Fails on any match or reference. | I + inspection |
| AC-36.2 | A correlation check finds no ballot–account pairing | TST-36; INS-3 | A-6, A-8: same records; run the correlation procedure of INS-3 over every value, derived value, engine-surfaced ordering or sequence value, and time value | Assert the procedure finds no pairing of a ballot with an account, and the audit trail holds no ballot-cast event. Fails if any pairing, ordering sequence or time value exists in either record. Limit: unenumerated inference channels are outside the check (NE-4). | I + inspection |
| AC-36.3 | The unlinkability does not weaken the single-ballot refusal | TST-19 | A-4, A-6, A-8: after the unlinkability arrangement, the account that already voted casts again | Assert the exact code `already_voted` and the count unchanged. Fails if the second ballot is accepted. | I |

---

## 4. Boundary analysis

The requirements change behaviour at instants and at states. Each boundary below has a test; a boundary with no test would be a criterion covered only on the happy path, which this document may not claim.

### 4.1 Instant boundaries

One display unit is the documented display granularity (A-10, C-13), not a number invented here.

| # | Instant or event | Behaviour that changes | Test | Assertion |
|---|---|---|---|---|
| B-1 | Opening instant minus one unit | Phase is not open; a ballot is refused; options may change; no countdown value | TST-15, TST-17, TST-10 | Assert `not_open`, `form_not_open`, option change applied, no countdown value |
| B-2 | **Opening instant exactly** | Phase becomes open; a ballot is accepted from this instant (opening time is the moment the form starts accepting ballots); options are frozen from this instant; the countdown is available | TST-16, TST-17 boundary case, TST-11 boundary case | Assert the ballot is accepted at the opening instant, the options change is refused `options_frozen` at the opening instant, and the served remaining equals closing minus opening |
| B-3 | Just after opening | Open | TST-16 | Assert served remaining equals closing minus the sampled instant |
| B-4 | Closing instant minus one unit | Open; a ballot is accepted; a change is allowed; remaining is positive | TST-20, TST-21 control case | Assert the ballot is accepted, the change applied, the remaining positive |
| B-5 | **Closing instant exactly** | Phase becomes closed; a ballot is refused; every change is refused; the countdown reads zero; the final count becomes available | TST-21/AC-21.1, TST-12, TST-22, TST-16/AC-16.3, TST-30 boundary case | Assert `form_closed` for the ballot and for every change, the rendered countdown is zero, no positive remaining time, and the final count is readable |
| B-6 | Just after closing | Closed; no ballot; no positive remaining time | TST-21/AC-21.2, TST-16/AC-16.4 | Assert `form_closed` and no positive remaining value |
| B-7 | Closing time changed while open | The countdown target and the acceptance boundary move to the new instant | TST-20/AC-20.1 | Assert the countdown targets the new instant and the ballot at it is refused |
| B-8 | Closing time changed while not yet open | The countdown target and the closing boundary are the new instant | TST-20/AC-20.2 | Assert the stored and served closing instant are the new one and the ballot at it is refused |
| B-9 | Closing time at or before the opening time (G-6, unconstrained) | The form never opens; a ballot before opening is refused `form_not_open` (the earlier condition in the precedence), and at or after the opening instant it is `form_closed` | Not an acceptance test (§4.5) | The requirements fix no rule; a design-conformance check may be recorded, but it cannot be a criterion |
| B-10 | Sign-in code replaced by a re-issue, and code consumed | The old code stops matching; a consumed code cannot complete a second sign-in | TST-24, TST-27 (design conformance; the requirements fix only that a wrong code does not complete) | Assert the old code returns `wrong_sign_in_code` and cannot complete |
| B-11 | Process stop and start | Records remain; the phase is recomputed from the stored instants and the new clock sample | TST-6 | Assert the ballots and counts are value-identical after the restart |
| B-12 | Clock set backwards between operations (test arrangement) | Each operation's phase is decided from its own single sample; no stored phase exists to drift | TST-15, TST-21 (control case) | Assert the phase follows the injected instant even after it moves backwards; fails if a stored flag or cached phase exists |

### 4.2 State boundaries

| # | State boundary | Behaviour that changes | Test |
|---|---|---|---|
| S-1 | No recorded ballots versus at least one | Deletion allowed versus refused `form_has_ballots` | TST-13, TST-7 |
| S-2 | No voter sign-in versus sign-in started versus completed | `not_signed_in` versus the operation being allowed; a started sign-in is not complete | TST-25, TST-24 |
| S-3 | Voter subject versus administrator subject versus no subject | `not_administrator` for every administrator-only operation, and for the live count | TST-14, TST-29, TST-31 |
| S-4 | First accepted ballot versus a second attempt (sequential and simultaneous) | `already_voted`; exactly one recorded ballot | TST-18, TST-19 |
| S-5 | Form exists versus form absent | `form_not_found` in every operation that names a form | TST-9, TST-12, TST-13, TST-37 … TST-43 |
| S-6 | Option belongs to the form versus not; zero, one, two options named | `invalid_option` versus `multiple_options` versus acceptance | TST-4, TST-37 |
| S-7 | Phone number free versus held by an account | Account creation succeeds versus `phone_taken` | TST-31, TST-41 |
| S-8 | Delivery delivered versus failed; re-issued | `code_delivery_failed`; the re-issue makes a new code valid and the old one invalid | TST-27 |
| S-9 | Same account, another form | The single-ballot rule is per form | TST-18/AC-18.2 |
| S-10 | Signed in versus not, for the final count | `not_signed_in` versus the count | TST-30 |
| S-11 | Form open versus closed, for the final count | `final_count_not_available` versus the count | TST-30 |
| S-12 | The delivered surface as a whole | Every delivered change operation on a closed form is refused; every delivered display of a phone number is masked; every rendered message is registered | TST-44 |

### 4.3 Refusal-precedence tests (cross-cutting)

`docs/02-specification.md` §3.0 fixes seven precedence orders and says the order is part of the observable behaviour. No functional requirement owns that statement, so these are new groups. They are asserted at U on the domain policy and at I on the delivered operations.

| Test | Operation | Combined conditions | Expected code | Layer |
|---|---|---|---|---|
| **TST-37** | Cast a ballot | No sign-in and a form reference that exists on no form | `not_signed_in` | U + I |
| TST-37 | Cast a ballot | Signed in, form absent | `form_not_found` | U + I |
| TST-37 | Cast a ballot | Signed in, form not yet open, ballot names an option of another form | `form_not_open` | U + I |
| TST-37 | Cast a ballot | Signed in, form closed, ballot names an option of another form | `form_closed` | U + I |
| TST-37 | Cast a ballot | Signed in, open form, ballot names a foreign option and a second option | `invalid_option` (ownership is decided before the count of options) | U + I |
| TST-37 | Cast a ballot | Signed in, open form, ballot names two options of that form | `multiple_options` | U + I |
| TST-37 | Cast a ballot | Signed in, open form, one valid option, account has already voted | `already_voted` | U + I |
| **TST-38** | Administrator changes a form | No administrator sign-in and the form reference is absent | `not_administrator` | U + I |
| TST-38 | Administrator changes a form | Administrator signed in, form absent | `form_not_found` | U + I |
| TST-38 | Administrator changes a form | Administrator, closed form, options change | `form_closed` (not `options_frozen`; the closed condition comes first) | U + I |
| TST-38 | Administrator changes a form | Administrator, open and not closed, options change | `options_frozen` | U + I |
| **TST-39** | Administrator deletes a form | No administrator sign-in and the form reference is absent | `not_administrator` | U + I |
| TST-39 | Administrator deletes a form | Administrator, form absent | `form_not_found` | U + I |
| TST-39 | Administrator deletes a form | Administrator, form holds a ballot | `form_has_ballots` | U + I |
| TST-39 | Administrator deletes a form | Administrator, form holds no ballots but is open or closed | Deletion succeeds; no `form_closed` step exists in the delete precedence | U + I |
| **TST-40** | Voter sign-in | A number stored on no account, with a wrong code supplied | `account_not_found` | I |
| TST-40 | Voter sign-in | A sign-in whose delivery failed, with a wrong code supplied | `code_delivery_failed` | I |
| TST-40 | Voter sign-in | A started sign-in with a wrong code | `wrong_sign_in_code` | I |
| **TST-41** | Account creation | No administrator sign-in and the phone number already held | `not_administrator` | U + I |
| TST-41 | Account creation | Administrator and the phone number already held | `phone_taken` | U + I |
| **TST-42** | Final count | No sign-in and the form reference is absent | `not_signed_in` | I |
| TST-42 | Final count | Signed in and form absent | `form_not_found` | I |
| TST-42 | Final count | Signed in and form open | `final_count_not_available` | I |
| **TST-43** | Live count | Voter subject or no sign-in and the form reference is absent | `not_administrator` | I |
| TST-43 | Live count | Administrator and form absent | `form_not_found` | I |
| TST-43 | Live count | Administrator and form open | The per-option count (precedence satisfied; this is the positive case) | I |
| TST-43 | Live count | Administrator and form not open | No count and no new refusal code; the interface shows the phase (G-9; a refusal here would be a new code the requirements do not define) | I |

### 4.4 Delivered-surface closure tests (cross-cutting)

| Test | What it closes | Arrangement | Assertion that fails if the behaviour is wrong |
|---|---|---|---|
| **TST-44** | The delivered surface is closed: no change operation escapes the closed-form rule; no response leaks a full phone number; no rendered message is unregistered; no operation returns an undeclared refusal code | A-11, A-13: read the operation register in `docs/08-api.md` and the message register in `docs/06-ux-design.md`; exercise every delivered change operation on a closed form; collect every response body of the exercised surface and every rendered page; for each operation, compare the observed refusal codes with its registered set | Assert every delivered change operation on a closed form returns `form_closed`; the full phone number string occurs in no response body and no rendered page; every rendered message carries a registered identifier; every observed refusal code is in the operation's registered set. Fails if any of these is violated, including for an operation the specification's two named changes do not mention (V-11). |
| **TST-45** | The release configuration contains none of the test seams, and no seam is reachable through the delivered interface | A-9, A-11: launch the release composition; read the binding configuration through the documented check; attempt every registered operation with control-shaped parameters (a time value, a delivery mode, a pause request) | Assert the system clock and release delivery adapter are bound, the simulated and failing adapters and the transaction observer are not present, and no operation's behaviour changes when a control-shaped parameter is supplied. Fails if any test binding is present in the release configuration, or any seam is reachable through an operation (ES-6). |

### 4.5 Boundaries the requirements do not constrain — not tested as criteria

These are places where a test that asserted a refusal or a display would **invent a requirement**. They are recorded so that their absence is a decision, not an oversight:

| Gap | What a test must not assert | What is done instead |
|---|---|---|
| G-3 | What the interface shows after closing beyond "no positive remaining time" | Only AC-16.4's negative is asserted |
| G-4 | Which of voter or administrator is shown the delivery-failure text, and in which request | AC-27.1 asserts that the voter is not silently blocked and that the carrier is documented; the interface choice is the UX design's |
| G-5 | The refresh cadence and the display format of the countdown | The documented display unit is read from the design; the assertions use it (A-10) |
| G-6 | Any refusal for a closing time in the past or before the opening time | No acceptance test; a design-conformance check may be recorded but is not a criterion |
| G-7 | Whether a form may be created with zero options | No acceptance test; every ballot on such a form is refused `invalid_option`, which AC-4.3 already covers |
| G-8 | Whether an administrator may hold a voter account | Not asserted in either direction; the tests use separate subjects |
| G-9 | A refusal code for a live count requested outside the open phase | No acceptance test; the administrator sees the phase and no count, and a voter or anonymous requester still gets `not_administrator` (TST-43) |
| G-10 | Whether fixed opening and closing times may be shown before opening | Only the absence of a countdown value is asserted (AC-15.1) |
| G-11 | Phone-number format, normalisation, account-name uniqueness | No format or uniqueness rule is asserted; exact text is used as the design fixes (ADR-6) |
| CR-7 | Interface simplicity as a quality claim | Nothing; the requirement is withdrawn |

---

## 5. The five requirements that are not testable as stated

`docs/02-specification.md` §7.2 records five items that a test cannot evidence as written. They are not weakened here. For each: what can be tested, what can only be inspected (or is release-only), and how the gap is recorded so it cannot be hidden.

**The recording rules that apply to all five.**

1. The item appears in §7 (below and the "not evidenced" list of this document) with the requirement and criterion it affects.
2. It appears in M13 as an acceptance criterion with no test (AC-34.1 is the one criterion in that state; the other four are bounded legs of criteria whose testable part is tested).
3. Its inspection or release evidence is in the evidence index (§10) with the command or record that produced it.
4. The round report repeats it in its "not evidenced" section, and the gate must read that section — an evidence gap that is only in a design document is not visible to the gate.

| NE | Requirement and criterion | What can be tested (TST) | What can only be inspected or done at release | How the gap is recorded |
|---|---|---|---|---|
| **NE-1** | FR-34 / AC-34.1 — the phone number is used only to deliver the sign-in code | Nothing tests the negative; the parts that are consequences are covered: TST-31 (uniqueness comparison use), TST-23 and TST-27 (delivery target use), TST-33 (masked display use), TST-35 and TST-36 (no ballot or who-voted value carries the number) | **INS-1**: a recorded inspection enumerating every use of the phone number against the closed list of `docs/04-architecture.md` §6, plus the store showing the number's single home | `AC-34.1` listed as inspection-only in §7; M13; INS-1 output in the evidence index; gate checklist item. Note V-17: the literal "exactly one use" is not satisfiable under the journal entry 009 ruling, so INS-1 checks "every use is in the enumerated set", not "there is one use". |
| **NE-2** | FR-26 / AC-26.1 — a real text message reaches a real handset at release | TST-26: the release composition binds the release adapter, no code is shown, and the request is captured and checked against the provider's documentation (AC-26.1's pre-release part and AC-26.2) | **INS-4**: the first real delivery is exercised at release, with the paid service, and recorded; the handset leg exists only there | AC-26.1's handset leg recorded in §7; INS-4 in the evidence index; release round report. The delivered suite never claims it. |
| **NE-3** | FR-32 / AC-32.1 — no other stored record holds personal data | TST-32: the account record's personal fields are exactly a name and one phone number, asserted directly from the store | **INS-2**: a recorded inspection enumerating every stored record type and its columns and finding personal data only in the account record | The wider negative recorded in §7; TST-32 claims only the account record; INS-2 output in the evidence index; M13 note. |
| **NE-4** | FR-36 / AC-36.2 — no inference channel pairs a ballot with an account | TST-36: the correlation check over every value, derived value, engine-surfaced ordering or sequence value, and time value in the two records and the audit trail | **INS-3**: the check's procedure and scope, recorded; the unenumerated inference channels (for example raw storage artefacts) are outside its reach and are stated so | The limit is stated in §7 and in TST-36's row; INS-3 in the evidence index; the gate sees a bounded claim, not an unbounded one. |
| **NE-5** | FR-28 / AC-28.1 — no interface claims the phone is verified | TST-28: the audit over every registered message and every voter-sign-in response | **INS-2's message-register check** plus the register's completeness: content the system does not generate (browser chrome, a person's own text) is outside the reach | The bound is stated in TST-28's row and §7; the message register is a required artefact (A-11) so the audit's object is finite and checkable. |

### 5.1 The inspection procedures

An inspection is evidence only if it names its object, its command or record, and its falsifier. A "looked at it and it seemed fine" inspection is not evidence (§1.3).

| INS | Object | Procedure | Falsifier (what fails it) | Where the output goes |
|---|---|---|---|---|
| **INS-1** | Every use of an account's phone number | Enumerate every code reference to the phone field, the account column and the masked-phone value type, with recorded search commands; classify each hit into the five enumerated uses; inspect the store to show the number's single home; inspect the delivery event and resolve its account reference | A use that is not in the enumerated list — a fragment or prefix search, an export, a full display, a value on a ballot, the who-voted record or the audit trail, a count key | Evidence index with the command and its output; round report "not evidenced" |
| **INS-2** | Every stored record type | List every record type from `docs/05-data-model.md` §3; list every column of each from the live schema; classify each column as personal data or not; assert only the account record holds a name and a phone number | A column or record type holding personal data outside the account record's name and phone number (a second phone, an address, an email, a name on the audit record, a timestamp attached to a person's action) | Evidence index; the FR-32 report |
| **INS-3** | The correlation procedure for AC-36.2 | Enumerate the values of both records and the audit trail; attempt every equality join; attempt the documented derivations of every value; enumerate the engine-surfaced key and ordering metadata of both records (including any implicit row identifier); enumerate every time value; check for a ballot-cast event | Any pairing of a ballot with an account found by any step; **any engine-surfaced cast-order sequence on either record** (for example an implicit row identifier ordered by insertion); any time value on either record; any ballot-cast event | Evidence index; TST-36's output |
| **INS-4** | The real delivery at release | Exercise the first real delivery against the paid service at release; record the delivery, the provider response, the cost record and any failure and re-issue | A message not delivered, a silent failure, or the code not delivered to the account's number | Release round report; final acceptance pack |

---

## 6. ES-1 … ES-6 stated as requirements on the implementation

The specification escalates six obligations to the design (`docs/02-specification.md` §7.3). Each is restated here as a concrete requirement on the implementation without which the named tests cannot be written. The arrangements are `docs/09b-test-constraints.md`; this section says what the tests need to be able to see.

### ES-1 — The duplicate guard is one step deep

| # | Requirement on the implementation | Test that depends on it |
|---|---|---|
| R-1 | The who-voted row and the recorded ballot are inserted in one transaction, through one write path, and the store's uniqueness constraint on the who-voted pair decides every simultaneous attempt (ADR-2). A second write path to either record is a defect, not a supported operation. | TST-19, TST-18 |
| R-2 | The pausable transaction boundary exists after the duplicate pre-check and before the first write, so the test can hold attempts that have all passed the pre-check (A-4, C-11). | TST-19 |
| R-3 | A uniqueness rejection is mapped to the exact code `already_voted`; an unmapped constraint error would look like a system fault. | TST-19 |
| R-4 | `docs/07-modules.md` states, in the balloting module's section, that the constraint — not the pre-check — is the guard, so a future maintainer cannot mistake the read for the guarantee. | Inspection of the module documentation; the reference exists so the test evidence can be found |

### ES-2 — The five test arrangements must exist

| # | Requirement on the implementation | Test that depends on it |
|---|---|---|
| R-5 | A-1 … A-5 are provided as ADR-12 specifies, and are shown in the documented composition to be absent from the release configuration (C-2, C-3, C-6, C-11, C-12, C-19). | TST-6, TST-7, TST-15 … TST-22, TST-19, TST-27 |
| R-6 | A-6 … A-13 are provided as `docs/09b-test-constraints.md` specifies. **Finding:** the specification's five arrangements are necessary but not sufficient for the 73 criteria; the inspection, audit, contract, interface-evidence and surface-register arrangements are additional verifier requirements, and the design's ES-2 answer does not claim them. | TST-5, TST-23, TST-26, TST-28, TST-31 … TST-36, TST-44, TST-45 |

### ES-3 — The deletion and the cast must be safe against each other

| # | Requirement on the implementation | Test that depends on it |
|---|---|---|
| R-7 | The delete operation counts the ballots and deletes in one transaction; the store's restrict rule on the ballot's form reference is enforced, not merely declared (ADR-9's required configuration; ADR-10). | TST-7, TST-13 |
| R-8 | The delete operation has the same pausable boundary after its count and before its delete, and the test can release a cast and a delete in either order (A-4, C-11). | TST-7 |
| R-9 | A referential restriction is mapped to `form_has_ballots` in the delete and to `form_not_found` in the cast; the mapping is documented in `docs/08-api.md`. | TST-7 |

### ES-4 — The who-voted record and the ballots must not be correlatable

| # | Requirement on the implementation | Test that depends on it |
|---|---|---|
| R-10 | The stored data definitions are exactly `docs/05-data-model.md` §3.3 and §3.4: a ballot is (form, option, nonce) and a who-voted row is (form, account); neither carries a time, a sequence, a share value, an account- or ballot-derived value. | TST-35, TST-36 |
| R-11 | The implementation can show that the engine exposes no cast-order sequence on either record. If the engine's physical table carries an implicit row identifier, that is a sequence value carried by the record and fails AC-36.2; the schema must be created so it does not (for example keyed without an implicit row identifier), and the inspection must be able to verify it (A-6, C-8). | TST-36 / INS-3 |
| R-12 | The audit trail records no ballot-cast event, and no event carries a timestamp or a sequence beyond its opaque identifier. | TST-36 |
| R-13 | Every count is a per-voting-form, per-option aggregate computed from the recorded ballots; no per-account, per-time or per-ballot count is exposed (ADR-11). | TST-5, TST-29, TST-30 |

### ES-5 — The phone number's uses must be enumerated

| # | Requirement on the implementation | Test that depends on it |
|---|---|---|
| R-14 | The closed enumeration of `docs/04-architecture.md` §6 is reproduced in the implementation documentation with the identifiers the code uses, so INS-1 can enumerate every reference and classify it; the account record has exactly one phone column and no other identifier, and the masked-phone value is the only phone representation presentation can obtain. | INS-1 |

### ES-6 — The design must not add customer-visible behaviour to satisfy a test arrangement

| # | Requirement on the implementation | Test that depends on it |
|---|---|---|
| R-15 | Every seam is selected at composition and is unreachable through the delivered interface; no operation, request field, screen or administrator action sets the clock, selects a delivery outcome, pauses or orders a transaction, reads the stored records, or reveals a sign-in code at release. | TST-45 |
| R-16 | The release configuration can be inspected and shown to bind only release adapters, the system clock and the no-op observer; the configuration check's output is an artefact (C-19). | TST-26, TST-45 |
| R-17 | The test-only hooks are documented as test hooks in `docs/07-modules.md`, not presented as capabilities; an interface-evidenced criterion never depends on a hook that the customer's interface does not show. | TST-28, TST-33, and the ES-6 review |

---

## 7. What will not be tested, and why

This is the honest list. An item here is not an omission to be tidied later; it is a boundary of the delivered evidence.

| # | Not tested | Why | Evidence instead | Recorded in |
|---|---|---|---|---|
| 1 | AC-34.1 — the phone number's single use (FR-34) | A negative over every use cannot be established by a test; the requirement's own check is an inspection | INS-1, a recorded inspection | M13; §5; gate checklist |
| 2 | The real handset leg of AC-26.1 (FR-26) | No real message may be sent before release; the delivered suite runs before release | TST-26 for the release configuration and the documented request; INS-4 at release | §5; release report |
| 3 | The global negative of AC-32.1 (no other stored record holds personal data) | The account record is testable; the universal negative over every record type is an inspection | TST-32 for the account record; INS-2 for the wider claim | §5; M13 note |
| 4 | The unenumerated inference channels of AC-36.2 | The correlation check tests the values and order metadata the test can enumerate; it cannot prove no inference channel exists outside the stored records | TST-36 and INS-3 perform the check; the limit is stated | §5 NE-4 |
| 5 | A claim in content the system does not generate (NE-5) | AC-28.1 can audit only the messages the system defines | TST-28 over the complete message register | §5 NE-5 |
| 6 | Real-time elapsed-time behaviour of the countdown without an injected clock | A test that depends on real elapsed time is flaky and cannot assert the boundary; the requirements' "at the moment shown" is asserted with the injected clock | TST-15, TST-16 with A-1 | §4.1 |
| 7 | Crash recovery, machine restart, multi-process operation, availability, load, throughput, response time | The requirements explicitly exclude these (`docs/01-requirements.md` §4.3; `docs/02-specification.md` §4.2) and state no target | NFR-3's single clean stop/start is the only durability claim, TST-6 | Not a gap: out of scope |
| 8 | Accessibility conformance | The customer excludes the claim, not the measurement; the UX design measures and reports | The UX artefact's measurement table, constraint C-2 | Not a gap: out of scope as a claim |
| 9 | Transport security, rate limiting, backups, monitoring, audit tamper-evidence | Confirmed out of scope (`docs/01-requirements.md` §4.3) | None claimed | Not a gap: out of scope |
| 10 | Mobile-specific layout and localisation | Confirmed out of scope | None claimed | Not a gap: out of scope |
| 11 | Cryptographic verifiability, a voter-verifiable receipt, dispute resolution on a specific ballot | Confirmed out of scope; no receipt is required | None claimed | Not a gap: out of scope |
| 12 | One person, one vote | Not guaranteed: the unit is the account, and one person with two phone numbers can hold two accounts (`docs/01-requirements.md` §4.2) | The tests demonstrate one ballot per account per form and no more (TST-18, TST-19) | §3; the limitation is the customer's |
| 13 | That the phone number belongs to the person signing in | The phone is not verified; the step confirms the code, not ownership | TST-24 covers the code check; TST-28 covers the honest wording | §3; accepted limitation |
| 14 | Whichever of G-3 … G-11 the design leaves open | The requirements fix no behaviour there; a test would invent a requirement | §4.5 lists what must not be asserted | §4.5 |
| 15 | Interface simplicity | CR-7 is withdrawn; it is not a requirement, a design constraint or a quality claim | Nothing | §4.5 |
| 16 | The paid provider's real network call in the delivered suite | The paid service is used only at release (C-1); the suite runs offline | TST-26 with the recording transport | §5; C-1 |
| 17 | Sign-in and sign-in-code lifetimes as requirements | The requirements state none; ADR-7 defines the behaviour as events, and a time-limit test would assert an invented rule | The design-conformance cases of TST-24 and TST-27 may record the behaviour, but no acceptance criterion depends on it | §4.5 B-10 |
| 18 | The administrator identity's creation through the interface | No interface operation exists and none is required (ADR-8); the tests provision it out of band | A-8, C-9 | Not a gap |

---

## 8. The evidence rule in practice

### 8.1 What every test in the suite must contain

1. **A pre-state read.** The test reads the state it will assert on before the action — the ballot rows, the who-voted rows, the account rows, the form rows, the audit events — from the store directly, not from an operation. A test that only reads the post-state cannot distinguish "the action changed it" from "it was already so".
2. **One action or one concurrent set.** The delivered operation is called; for concurrency tests, the observer holds and releases the set.
3. **A post-state assertion on the effect.** The assertion is about what the action produced: a new row, a changed count computed from the rows, a refusal code, a stored value, an audit event.
4. **The exact refusal code** where the criterion names one, read from the documented machine-readable field (A-13). A test that accepts "not success" in place of the exact code is not asserting the criterion.
5. **A named falsifier.** The test's description names what would make it fail. A test whose falsifier cannot be stated is rejected in review — that is the one rule applied to the tests themselves.
6. **Independence.** No test depends on another's state or order; each integration test seeds its own fresh store.
7. **No string-only assertion.** A criterion is never evidenced by asserting that a word appeared in a page. Where the criterion is about the interface, E layer asserts the state and the transition (§8.2).

### 8.2 The browser-evidence script contract

Browser evidence is produced by a script, not by a person taking pictures. The script must do all of the following, or its output is not evidence:

1. **Launch the delivered system in a documented composition** (A-8, C-1) and load pages through the delivered interface; never a test-only route.
2. **Perform the action** and **assert that the state changed** — not that a label appeared. The action and the assertion are bound in the same script step: for example, advance the injected clock by Δ and reload, then assert the documented countdown observation hook equals the expected remaining value; cast a ballot through the interface, then assert the live-count display for the option increased by one and the count computed directly from the store agrees.
3. **Record the inputs that make the assertion reproducible**: the injected instant, the form's instants, the account and form references, the expected value, the observed value, and the assertion's outcome.
4. **Capture a screenshot only after the assertions on that state pass**, and label it with the test id and the assertion it accompanies. A screenshot is never cited for an action the script did not also assert at the state layer.
5. **Fail loudly.** A failed assertion makes the script exit non-zero and records the failing assertion; the evidence pack contains the failing output, not a picture of the page.
6. **Produce a hash manifest.** Every screenshot artefact is listed with its SHA-256. Two artefacts that claim to show different states must not share a hash — the archive's false screenshots were byte-identical to an earlier image, and a hash manifest is the cheap check that would have caught it (`process/02-lessons-from-attempt-1.md`).
7. **Be read against the store.** For every displayed number (a count, a remaining value, a masked phone number), the script also records the value it read from the store or from the served response, so the rendered claim is tied to a state claim.

**What the script must check for each interface-evidenced criterion:**

| Criterion | The script performs | The script asserts |
|---|---|---|
| `AC-2.1` | Loads the anonymous form view for form A while form B exists with different options | The rendered choice list equals A's stored option set; no option identity of B is present |
| `AC-15.1` | Loads the view with the injected clock before the opening instant | The phase hook reads `not_open`; no countdown observation value is present; a numeric countdown element is absent |
| `AC-16.1` | Loads the view with the injected clock at T and the client timer frozen | The served remaining value equals closing minus T; the rendered value equals the documented rendering of that value |
| `AC-16.2` | Loads at T, then at T + Δ | Both the served and the rendered remaining values decrease by exactly Δ |
| `AC-16.3` | Loads with the injected clock exactly at the closing instant | The rendered countdown reads the documented zero state |
| `AC-16.4` | Loads with the injected clock after the closing instant | No positive remaining value is rendered |
| `AC-20.1` | Changes the closing time through the administrator view, then loads the voter view | The rendered countdown targets the changed instant; a ballot cast at the changed instant is refused `form_closed` |
| `AC-23.1` | Starts voter sign-in in the simulated composition | The code is shown through the voter-visible path; the audit holds the generated event; the recording transport received nothing |
| `AC-26.1` | Starts voter sign-in in the release composition | The code string is absent from the page and from every response body; the recording transport received the request |
| `AC-28.1` | Loads every registered message and collects every sign-in response | No message or response contains a phone-verified claim; the sign-in steps use the documented sign-in-code description |
| `AC-29.1` | Casts ballots through the interface, then loads the administrator live-count view | Each displayed number equals the aggregate the script computed from the stored ballot rows |
| `AC-30.1, AC-30.2` | Closes the form (clock), then loads the final count as the voter and as the administrator | Each displayed number equals the stored aggregate, and the two views agree |
| `AC-33.1` | Creates an account with a known number, then loads every registered phone-displaying interface | The masked representation conforms to the mask rule; the full number occurs in no rendered page and no response body |

### 8.3 Falsifiability demonstration for the mandatory guards

The mandatory guard tests (TST-19, TST-7, TST-36, TST-6, the boundary groups of TST-15 … TST-22) must be shown to be able to fail. In a later round, on a scratch branch that is **never delivered**, the named guard is removed or bypassed — the uniqueness constraint dropped, the phase comparison moved by one unit, the restrict rule disabled, the count computed from a stored counter — and the test is run and must fail. The failing run's output is the evidence. This is a fault-injection check on the test, not on the delivered system, and it is recorded in the evidence index. A guard test that still passes with its guard removed is not evidence and is rewritten.

---

## 9. Coverage record, metrics and counts

### 9.1 CR → FR → test

This is the traceability chain the charter fixes (`CR → FR → UC → ADR → TST`, `process/00-charter.md` §5), with the test id per functional requirement. The `ADR` column is `dg-design`'s (`docs/04-architecture.md` §13); it is not repeated here.

| CR | Functional requirements | Test ids | Acceptance criteria designed | Gap |
|---|---|---|---|---|
| CR-1 | FR-1 | TST-1 | 2 | — |
| CR-2 | FR-2, FR-3, FR-4 | TST-2, TST-3, TST-4 (with TST-37) | 5 | — |
| CR-3 | FR-5, FR-6, FR-7 | TST-5, TST-6, TST-7 | 6 | — |
| CR-4 | FR-8 … FR-14 | TST-8 … TST-14 (with TST-38, TST-39, TST-44) | 14 | — |
| CR-5 | FR-15, FR-16, FR-17 | TST-15, TST-16, TST-17 | 6 | — |
| CR-6 | FR-18, FR-19 | TST-18, TST-19 | 4 | — |
| CR-7 | — (withdrawn) | — | 0 | By design: no FR, no criterion, no test |
| CR-8 | FR-20 | TST-20 (with TST-12) | 2 | — |
| CR-9 | FR-21, FR-22 | TST-21, TST-22 (with TST-44) | 4 | — |
| CR-10 | FR-23 … FR-28 | TST-23 … TST-28 | 12 | NE-2 handset leg; NE-5 bound; V-4 provider documentation |
| CR-11 | FR-29, FR-30 | TST-29, TST-30 (with TST-42, TST-43) | 7 | — |
| CR-12 | FR-31 … FR-34 | TST-31, TST-32, TST-33; INS-1, INS-2 | 7 | AC-34.1 inspection-only (NE-1); AC-32.1 bounded (NE-3) |
| CR-13 | FR-35, FR-36 | TST-35, TST-36 (with TST-19) | 4 | AC-36.2 bounded (NE-4) |

**Requirements of record traced to at least one designed test:** 12 of 12 (command 12 in §9.2). `CR-7` is the withdrawal and is not counted; it has no functional requirement, no acceptance criterion and no test, and the gap stays visible rather than being renumbered away.

### 9.2 Counts taken from the files, with the commands that produced them

This block was run in the project root (`E:\HKMU\comp3500sef\project_election`) in this session. The result of each numbered command is in the table beneath it; a number whose command is not here is not a measurement.

```powershell
# 1  acceptance criteria in the specification
(Select-String -Path docs/02-specification.md -Pattern '^- \*\*AC-\d+\.\d+\*\*').Count
# 2  acceptance-criterion rows in this document
(Get-Content docs/09-verification.md | Where-Object { $_ -match '^\| AC-\d+\.\d+ \|' }).Count
# 3  rows with a designed test
(Get-Content docs/09-verification.md | Where-Object { $_ -match '^\| AC-\d+\.\d+ \|' -and $_ -match 'TST-\d+' }).Count
# 4  rows with no designed test (inspection-only)
(Get-Content docs/09-verification.md | Where-Object { $_ -match '^\| AC-\d+\.\d+ \|' -and $_ -notmatch 'TST-\d+' }).Count
# 5  functional requirements carrying a test id in the specification
(Select-String -Path docs/02-specification.md -Pattern '^\*\*Test\.\*\* TST-').Count
# 6  cross-cutting test groups designed in 4.3 and 4.4
(Select-String -Path docs/09-verification.md -Pattern '^\| \*\*TST-(3[7-9]|4[0-5])\*\* \|').Count
# 7  findings in 11
(Select-String -Path docs/09-verification.md -Pattern '^\| \*\*V-\d+\*\* \|').Count
# 8  arrangements in 2.5
(Select-String -Path docs/09-verification.md -Pattern '^\| \*\*A-\d+\*\* \|').Count
# 9  inspection procedures in 5.1
(Select-String -Path docs/09-verification.md -Pattern '^\| \*\*INS-\d+\*\* \|').Count
# 10 tests delivered under tests/
Test-Path tests
# 11 implementation files under src/  [STALE AT WRITING — was 0 when this table was produced;
# the server increment has since delivered 37 modules. Re-measure at the gate, do not quote this line.]
(Get-ChildItem -Recurse -File src).Count
# 12 requirements of record traced to a designed test (rows of 9.1 with a test id)
(Select-String -Path docs/09-verification.md -Pattern '^\| CR-\d+ \| FR-[^|]*\| TST-').Count
```

| # | Count | Result |
|---|---|---|
| 1 | Acceptance criteria in the specification | 73 |
| 2 | Acceptance-criterion rows in this document | 73 |
| 3 | Rows with a designed test (test id present) | 72 |
| 4 | Rows with no designed test (inspection-only) | 1 |
| 5 | Functional requirements carrying a test id in the specification | 35 |
| 6 | Cross-cutting test groups designed in 4.3 and 4.4 | 9 |
| 7 | Findings in 11 | 22 |
| 8 | Arrangements in 2.5 | 13 |
| 9 | Inspection procedures in 5.1 | 4 |
| 10 | Tests delivered under `tests/` | False — the directory does not exist in this round |
| 11 | Implementation files under `src/` | 0 |
| 12 | Requirements of record traced to a designed test | 12 |

**What rows 2–4 and 12 mean.** 73 acceptance criteria have a row; 72 of those rows carry a designed test; 1 row (AC-34.1) is inspection-only, and that is the only criterion in that state (§5, NE-1). The four bounded legs (NE-2 … NE-5) are parts of otherwise designed criteria and are listed with their limits in §5 and §7; they are not extra rows in this count. Row 12 is the design-time chain, not the gate measurement of M4.

### 9.3 Metrics this document drives

| Metric | Definition (`process/03-metrics.md`) | This round's record | What the gate must use |
|---|---|---|---|
| **M4** | Requirements traced to a test | Design-time: 12 of 12 requirements of record carry a designed test group (§9.2 command 12); the gate value counts implemented tests, not designs | At the gate, M4 is counted against the delivered suite only |
| **M6** | Defects found, by phase found | 22 findings recorded this round, found in the **verification-design phase** against the specification and the design (§11); each is attributed to the phase in which the ambiguity or conflict lives and is escalated to `dg-req` or `dg-design` | The gate records them; a finding is not a defect in code |
| **M7** | Defects found, by the agent that found it | All 22 are attributed to `dv-verify` | Aggregate with the other agents' findings |
| **M12** | Automated tests, cumulative | **0**. `tests/` does not exist; the delivered suite is not started this round | Counted from `tests/` and the suite command in the round the tests are written |
| **M13** | Acceptance criteria with no test | Design-time: **1** (AC-34.1, inspection-only, §9.2 row 4); four further criteria have a bounded leg recorded (§5) and must be listed with their limit, not hidden | At the gate, M13 is the count of criteria without a delivered test; the list is explicit, never a percentage |
| **D1** | M4 / M1 | M1 = 12 (frozen requirements); at design time every requirement has a designed test, so the chain is complete. This is not a delivered-suite measurement | D1 is computed at the gate from M4 as measured on the delivered suite |

### 9.4 What this round cannot measure

No test exists, so no test count, pass count, failure count, duration or coverage percentage can be measured. The only measurements this round can make are counts of rows in files, and those are in §9.2. A number not in that table is not a measurement.

---

## 10. Evidence index

### 10.1 This round

No test has run. The evidence this round produced is the design itself and its counts; the commands are in §9.2. The commands are re-run in a future round only against the delivered suite, and the failing outputs are kept, not discarded.

| Artefact | What it is | Where |
|---|---|---|
| `docs/09-verification.md` | The strategy and the test design: 73 acceptance-criterion rows, 9 cross-cutting groups, boundary analysis, NE/INS record, ES requirements, not-tested list | This file |
| `docs/09b-test-constraints.md` | The arrangements the implementation must provide, addressed to `dv-impl` | `docs/09b-test-constraints.md` |
| `process/logs/dv-verify/log.md` | The session record with the row counts and the escalation list | `process/logs/dv-verify/log.md` |

### 10.2 What a future round's evidence index must contain

For each test id: the command that ran it, its output (including a failing run where the test failed), and the artefacts it produced. For each browser-evidenced criterion: the script, its assertion log, the screenshot list with SHA-256 hashes, and the store values read beside the rendered values. For each inspection: the command or recorded procedure, its output, and the falsifier the inspection checks against. The evidence index is the round report's annex; a criterion claimed without an entry here is not claimed.

---

## 11. Findings: ambiguous acceptance criteria, blocked dependencies and arrangement conflicts

These are defects in the specification or conflicts between criteria that the test design exposed. They are **reported, not resolved**: the criterion is not weakened, and where the test must adopt a reading to be writable, the reading is stated and escalated. The specification's own gaps G-1 … G-11 and defects X-1 … X-3 are not repeated; these are new, found by designing the tests.

| # | Kind | Finding | Where it bites | How the test design handles it | Escalated to |
|---|---|---|---|---|---|
| **V-1** | CON | **AC-11.1 and AC-12.1 cannot both be satisfied by one request on one form.** A closed form has also opened; read literally, changing the options of a closed form must return `options_frozen` (AC-11.1) and `form_closed` (AC-12.1) at once. | AC-11.1, AC-12.1, TST-11, TST-12, TST-38 | The precedence in §3.0 fixes the order (`form_closed` first); AC-11.1 is read as "has opened and has not closed". TST-11 uses an open, not closed form; TST-38 asserts the closed case returns `form_closed`. | `dg-req` |
| **V-2** | WEAK | **AC-8.1 is satisfiable by a wrongly refused request.** "The operation is not refused with `not_administrator`" passes if the operation is refused with another code or fails for another reason. | AC-8.1, TST-8 | TST-8 asserts the operation's effect (a form is created) and that no refusal code is returned, not merely the absence of one code. | `dg-req` (strengthen the wording) |
| **V-3** | CON | **AC-23.1 and AC-26.1 require opposite delivery configurations.** AC-23.1 requires the simulated mode (code shown, no message); AC-26.1 requires the release configuration (code not shown, real service). No single arrangement can satisfy both. | AC-23.1, AC-26.1, TST-23, TST-26 | Two compositions: TST-23 runs simulated; TST-26 runs release with the recording transport. The two outcomes are separate evidence, never merged. | `dg-req` (record the split explicitly), `dg-design` |
| **V-4** | DEP | **AC-26.2 has no object until the text-message delivery service is chosen and documented.** The design deliberately does not name the service (ADR-4); the implementer must choose it and record its documentation and the request shape. Until then the contract test cannot be written. | AC-26.2, TST-26 | The contract test is designed but blocked; the implementer records the service and the documentation fixture before TST-26 is written. Until then AC-26.2 is listed as untested. | `dg-design`, `dv-impl`, `ca` |
| **V-5** | AMB | **AC-16.1 and AC-16.2 require an exact display equality that a running display cannot offer**, because the display format and refresh cadence are design matters (G-5) and the design samples the value at the response and then ticks locally (XD-2). "Equals the closing time minus the current time at the moment shown" has no tolerance stated. | AC-16.1, AC-16.2, TST-16 | The exact equality is asserted at U on the remaining-time arithmetic and at I on the served value; at E the rendered value is asserted equal to the documented rendering of the served value with the client timer frozen (C-13). The three-layer evidence is recorded as such, and the display-tolerance limit is stated. | `ca`, `dg-req` (confirm the reading in XD-2) |
| **V-6** | CON | **AC-16.3 requires the countdown to read zero at the closing instant, while the phase rule makes that instant already closed** (ADR-3) and gap G-3 leaves what the closed view shows to design. If the closed view drops the countdown, AC-16.3 cannot be evidenced. | AC-16.3, AC-16.4, TST-16 | The design must render the zero state at the closing instant (C-16); TST-16 asserts the documented zero rendering. If the UX design cannot show a zero at that instant, AC-16.3 becomes untested and this finding stands. | `dg-ux`, `dg-design` |
| **V-7** | CON | **AC-7.2 is a disjunction, so one simultaneous run evidences only one branch.** The other allowed outcome, and the "never accepted and then absent" claim, are not evidenced by one run. | AC-7.2, TST-7 | Three runs: simultaneous release (allowed outcome, no third); cast-first release (ballot recorded, deletion refused); delete-first release (deletion wins, cast `form_not_found`). The ordered release is a required extension of ADR-12's observer (C-11). | `dg-design`, `dv-impl` |
| **V-8** | AMB | **AC-27.1 does not say which request carries `code_delivery_failed`** — the start of sign-in, the code presentation, or a status read — and G-4 leaves the reporter and the interface to design. | AC-27.1, TST-27 | The implementer documents the voter-visible carrier in `docs/08-api.md`; TST-27 asserts the code at that carrier and the audit event. If no voter-visible carrier exists, AC-27.1 is untested and reported. | `dg-req`, `dg-ux` |
| **V-9** | AMB | **AC-28.1 and AC-33.1 quantify over "every message" and "every interface", which are open sets.** A test can only audit a finite register; a message or screen added later escapes a test that scans only what it opened. | AC-28.1, AC-33.1, TST-28, TST-33, TST-44 | The message register and the operation register (A-11, C-14, C-18) are the finite objects; TST-44 fails on an unregistered rendered message. The residual "content the system does not generate" is NE-5. | `dg-ux`, `dv-impl` |
| **V-10** | DEP | **AC-31.1's "exists with that name" is not observable through any required interface.** No view-account capability is required; only the phone's belongingness is observable through sign-in. | AC-31.1, TST-31 | The account row is inspected directly (A-6); the test claims only what the store shows and what the sign-in lookup resolves. The criterion is therefore partly inspection-evidenced and is listed as such. | `dg-req` |
| **V-11** | AMB | **AC-12.1 and AC-22.2 are bounded to "every change operation defined in this specification" (two operations), while a design may add another change operation as a design matter and CR-4 forbids any change to a closed form.** If a name change were delivered, the criteria would not cover it. | AC-12.1, AC-22.2, TST-12, TST-22 | The architecture fixes exactly two change operations and no other; TST-44 enumerates the *delivered* change surface from `docs/08-api.md` and applies the closed-form rule to all of it, so a later added change operation cannot escape. Also recorded for `dg-req`: the criterion's wording should say "every delivered change operation". | `dg-req` |
| **V-12** | AMB | **AC-4.3's "no option" must reach the rule and return `invalid_option`;** a request schema that rejects a ballot with no option before the operation would return a transport error and fail the criterion. The criterion does not say which layer produces the code. | AC-4.3, TST-4 | A-13/C-5 makes the request shape part of the required arrangement; the test asserts the code, not merely "rejected". | `dv-impl`, `dg-design` |
| **V-13** | AMB | **AC-19.1's "at the same moment" is not measurable.** Two requests can be issued together and still be processed consecutively; a passing sequential run proves nothing. | AC-19.1, TST-19 | The observer holds both attempts after their duplicate pre-checks and releases them together; the test records the hold as evidence that they overlapped. The operational reading is stated here and reported, not assumed silently. | `dg-req`, `dg-design` |
| **V-14** | AMB | **AC-6.1's "the system is stopped and started again" does not define the system**: a process, a host, or an in-process reconstruction. | AC-6.1, TST-6 | TST-6 uses a documented process stop and start against the same store; an in-process reconstruction may be added but is not a substitute. | `dg-req`, `dv-impl` |
| **V-15** | AMB | **AC-2.1's "option belonging to another voting form" is an identity claim, not a text claim.** Two forms may carry the same option label (no uniqueness rule exists), so a text-based assertion would misfire. | AC-2.1, AC-4.1, TST-2 | The assertion compares option identities (references), never labels; the arrangement gives the two forms distinct identities and may reuse labels to prove the assertion is not text-based. | `dg-req` |
| **V-16** | AMB | **AC-30.2's "the same per-option numbers" does not say same as what** — the voter's final count, or the recorded ballots. | AC-30.2, TST-30 | The test asserts both: equality with the test-computed ballot aggregate and equality with the voter's numbers from AC-30.1. | `dg-req` |
| **V-17** | CON | **AC-34.1 requires that the phone number have "exactly one use: the delivery of the sign-in code", but the journal entry 009 ruling makes the phone number the sign-in identifier, and the design enumerates five uses.** The literal criterion cannot pass under the ruling, and no test could evidence it. | AC-34.1, INS-1, NE-1 | The inspection checks that every use is in the enumerated set (store, identification at sign-in, uniqueness comparison, delivery and re-issue target, masked display) and finds no unlisted use; it does not claim "exactly one use". This is the strongest honest form of the requirement under the ruling. | `ca` (the ruling and the criterion disagree), `dg-req` |
| **V-18** | AMB | **AC-33.1's set of "any refusal message that refers to an account" is not enumerated.** Which refusals display a phone number, and whether every account-referring refusal must, is not stated. | AC-33.1, TST-33 | The test derives the set from the delivered refusal register and the message register (A-11) and checks every message that shows a phone number; it does not invent a requirement that every refusal show one. | `dg-ux`, `dg-req` |
| **V-19** | DEP | **AC-28.1's positive part — "the step is described as a sign-in code check" — has no fixed wording**, so the audit needs the UX message table as its object. The UX design is not yet delivered. | AC-28.1, TST-28 | The audit is written against the UX message register when it exists; the register is a required arrangement (A-11). Until it exists, TST-28 has no object and is blocked. | `dg-ux` |
| **V-20** | AMB | **AC-5.2 and AC-29.1 compare a displayed count with the recorded ballots, but a ballot cast concurrently with the read could make the comparison race.** The criteria do not say the read must be at a quiescent instant. | AC-5.2, AC-29.1, TST-5, TST-29 | The tests read counts at a quiescent instant (no concurrent cast in flight; the arrangement does not start one) and compare with the store read in the same step. Stated as an arrangement, not as a weakening. | `dg-req` (minor) |
| **V-21** | AMB | **AC-35.1's "no value computed from either [an account identifier or a phone number]" is an unbounded negative.** No test can enumerate every value that could be computed from either. | AC-35.1, TST-35 | The test checks equality against every stored account value and against a documented set of derivations (the encodings and hashes named in the procedure), and the residual limit is recorded beside the NE-4 limit; the criterion is not weakened, its reach is stated. | `dg-req`, `ca` |
| **V-22** | AMB | **AC-8.1's "valid administrator credentials as set up by the system" does not fit the out-of-band provisioning the design chose.** The system has no interface operation that creates an administrator identity (ADR-8), so "set up by the system" can only mean the delivered provisioning step. | AC-8.1, TST-8 | The test provisions the identity through the documented command (A-8, C-9) and then signs in; the reading is stated rather than assumed. | `dg-req`, `dg-design` |

**Arrangement conflicts (the subset where one arrangement cannot serve both criteria):** V-1 (two codes for one request), V-3 (simulated and release configurations), V-7 (the two allowed race outcomes). These are not defects in either criterion alone; they are constraints on how the tests must be arranged, and they are why the arrangement register distinguishes configurations and ordered releases.

### 11.1 What is escalated where

| To | Finding | Why it cannot be decided here |
|---|---|---|
| `dg-req` | V-1, V-2, V-5, V-8, V-10, V-11, V-13, V-14, V-15, V-16, V-17, V-18, V-20, V-21, V-22 | An acceptance criterion is the requirements group's artefact; the verifier reports and does not edit it |
| `dg-design` / `dv-impl` | V-3, V-4, V-7, V-12, V-19, V-22 | These are arrangement and interface dependencies the implementation and design must provide or declare |
| `ca` | V-5 (the XD-2 reading), V-17 (the journal 009 ruling against AC-34.1), V-21 (the reach of the AC-35.1 negative) | Customer-side interpretation of a frozen requirement and a recorded ruling |
| `dg-ux` | V-6, V-9, V-18, V-19 | Message wording, the message register and the zero rendering belong to the UX design |

---

## 12. Definition of done for the test suite

When the tests are written in a later round, the suite is done only when all of the following hold. This is the standard the verifier will apply to its own work; it is what makes the design above either satisfied or honestly reported as not satisfied.

1. Every one of the 72 criteria with a designed test has a test that asserts the row's assertion, and the test's description names its falsifier.
2. AC-34.1 is recorded as inspection-only with INS-1 produced, not quietly omitted; the four bounded legs (NE-2 … NE-5) are stated with their limits wherever they are claimed.
3. The mandatory set of §2.4 is present; TST-19 and TST-7 use the observer and record the hold; TST-36 runs the correlation procedure including the engine-ordering step.
4. Every browser-evidenced criterion is produced by the script contract of §8.2, with hashes and store-value records; no screenshot is cited as evidence of an action its script did not assert.
5. Every inspection names its object, its procedure and its falsifier, and its output is in the evidence index.
6. The suite command, its output and its failures are in the evidence index, and the counts in the round report are quoted from that command.
7. Any criterion whose test cannot be written because an arrangement in `docs/09b-test-constraints.md` was not provided is listed in M13 with the missing arrangement named — never dropped, never replaced by a weaker test.

---

## 13. Implementation and evidence record (round 2)

The design above was implemented as the suite under `tests/` after the server increment. This section
records what exists, what was measured, and what remains deferred — it is an evidence record, not a
change to the design.

**The suite.** 138 test cases in 32 test files, all run by one command from the repository root:

```powershell
node --test "tests/**/*.test.js"
```

Measured result at the time of writing: **138 tests, 138 pass, 0 fail**. The directory breakdown,
taken by counting `^test(` in each test file:

| Directory | Cases | What it is |
|---|---|---|
| `tests/unit/` | 36 | The pure rules: phase and remaining time, the per-operation refusal policies, masking. No store, no HTTP, no clock of their own (§2.1). |
| `tests/integration/` | 72 | One group per acceptance criterion, driving the delivered HTTP interface and reading the store directly for the inspection criteria; plus TST-37 … TST-45. |
| `tests/route/` | 20 | One route-level test per delivered operation (16 operations) and the ADR-13/ADR-14 sign-in-state contract. |
| `tests/contract/` | 2 | TST-26: the release delivery request against the documented interface, offline. |
| `tests/inspection/` | 4 | INS-1, INS-2, INS-3 as executable recorded inspections. INS-4 is the release procedure document. |
| `tests/e2e/` | 1 | The end-to-end journey over the real process: the check that the system is usable at all. |
| `tests/meta/` | 2 | Suite traceability: every designed criterion has a test (AC-34.1 excepted); every requirement of record traces to a suite test. |
| `tests/` (smoke) | 1 | Harness smoke: composition, provisioning, session, direct store read. |

**Zero tests call an application operation directly.** All 95 tests that exercise system behaviour do
so through HTTP requests (`tests/helpers/http.js`); the only `sessionRef` values in the suite are read
from the response cookie, never supplied to an operation. The 43 tests that make no HTTP request are
by design: the 36 unit tests, the two meta checks, and the static inspection/register/configuration
checks in INS-1, TST-44 and TST-45.

**Route-level coverage and the end-to-end journey were added after a live-walkthrough defect.** The
voter sign-in start operation returned 500 (`ReferenceError: sessionRef is not defined`) in the
uncommitted working tree after the operation's signature changed to take the caller's session
reference and the route did not pass it. The suite's route-driven tests caught it in the same session
(the failing run is quoted in `process/logs/dv-verify/log.md`), and the two additions make both
questions explicit: every operation is reachable through its documented route (`tests/route/`), and
the whole journey works over the real process (`tests/e2e/journey.test.js`, adapted from the
prototype walkthrough so that the walkthrough is evidence under `tests/` rather than a file outside
the repository).

**Register reconciliation (open).** The sixteenth delivered operation, `GET /api/sign-in-state`, is
decided by ADR-13/ADR-14 and is documented by that decision record, but `docs/08-api.md` does not yet
list it (C-14 requires the register to be updated in the same change). The suite tracks it as
`PENDING_REGISTER_OPERATIONS` in `tests/helpers/register.js`: the route is exercised and its contract
tested, and the test fails if the operation appears in `docs/08-api.md` without being promoted into
the documented register. This is recorded as a documentation finding, not hidden.

**Still deferred, and recorded as such.** The client-rendered halves of the interface-evidenced
criteria (TST-15, TST-16, TST-23, TST-26, TST-28, TST-29, TST-30, TST-33) remain deferred because no
built client exists in this round; their server-side values and response surfaces are asserted, and
the round log states the deferral. INS-4 (the real handset at release) is release-only. AC-34.1
remains inspection-only (M13 = 1).

**Metric record for this round, with commands.** M4 = 12 of 12 requirements traced (the meta test
prints `M4 traceability: crTraced=12/12`). M12 = 138 (the suite count above, from the run in this
session). M13 = 1 (AC-34.1; the design table has 72 rows with a test id and 1 without). The measured
pass count is the one produced by the command, never a figure copied from a report.

---

**End of the verification strategy and test design.** The criteria it designs against are in `docs/02-specification.md`; the arrangements it requires are in `docs/09b-test-constraints.md`; the session record is `process/logs/dv-verify/log.md`.
