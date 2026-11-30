# ADR-12 — How are the five required test arrangements provided without adding customer-visible behaviour?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** ES-2; FR-7, FR-19, FR-21, FR-27; NFR-1; the arrangement list in `docs/02-specification.md` §7.2; TST-6, TST-7, TST-15, TST-16, TST-17, TST-19, TST-20, TST-21, TST-22, TST-27
**Affects:** the composition root, the clock port, the delivery adapters (ADR-4), the transaction observer, the run instructions, and the round's evidence pack

## Context

`docs/02-specification.md` §7.2 lists the arrangements the tests need from the design, and §7.3 escalates them as ES-2. If the design cannot provide one, the affected acceptance criteria become untested and must be reported as such; a design that makes a required test impossible has failed even if the system works. The five arrangements are:

1. controlling the system's notion of the current time, for the countdown, opening-time and closing-time criteria (TST-15, TST-16, TST-17, TST-20, TST-21, TST-22);
2. a way to give a voting form a known opening time and closing time in a test (TST-15, TST-16, TST-17, TST-20, TST-21);
3. a way to make sign-in code delivery fail deterministically (TST-27);
4. issuing ballot attempts at the same moment, and a way to delete a voting form at the same moment as a cast (TST-7, TST-19);
5. a stop and start of the system with its stored records preserved (TST-6).

The constraint in ES-6 is as important as the arrangements: the design must not add customer-visible behaviour to satisfy a test arrangement. A test-only hook or a configuration for release is allowed as a design decision, but a new route, screen or capability that a customer could use is not. That rules out the easy answer — test-only endpoints that set the clock or force a delivery failure — and it shapes this decision: the seams must be **bindings at composition**, invisible through the delivered interface, and they must not be reachable in the release configuration.

The arrangements are also where the design proves that its layering (ADR-5) was worth its cost: if every effect is a port, a test binding is a substitution, not an edit to the rules.

## Options

### Chosen option — ports bound at composition, plus a test-only transaction observer; nothing reachable through the interface

1. **Clock (arrangement 1).** The application samples the current instant from a clock port at the start of each operation (ADR-3). The release composition binds the system clock. The test composition binds a controllable clock, so a test can set the instant the server will observe for the next request. There is no interface route that reads or sets the clock; the only way to change it is to assemble the server with the test binding, which is a test-harness act. The domain never reads a clock, so a rule cannot escape the binding (ADR-5).
2. **Known opening and closing times (arrangement 2).** No special arrangement is needed beyond the ordinary operations: a test creates a voting form with chosen opening and closing times and can change the closing time through the administrator's change operation (FR-9, FR-20). Combined with the clock binding, the test knows both the window and the instant the server will use. There is no test-only create route and no direct write to the stored times; the tests go through the delivered operations, which is stronger evidence than setting the columns.
3. **Deterministic delivery failure (arrangement 3).** The delivery port (ADR-4) has a test-only failing adapter that fails the next delivery attempt (or a configured attempt) deterministically. It is bound at composition; no interface request can select it. The failing delivery exercises the delivered failure path, the audit record and the administrator's re-issue operation (TST-27).
4. **Simultaneity (arrangement 4).** Two mechanisms working together:
   - **Real concurrency.** The server processes requests concurrently, so the test can issue two ballot attempts from one account, or a cast and a delete of one voting form, as concurrent requests. The transactional guarantees of ADR-2 and ADR-10 are what make either outcome correct.
   - **A transaction observer, test composition only.** So that "at the same moment" is reproducible rather than hoped for, the cast and delete transactions accept an observer port. The release binding is a no-op. The test binding can pause an operation at a declared point — after the pre-checks, before the first write — and release two paused operations together. TST-19 can therefore hold two ballot attempts after both have passed the duplicate pre-check and release them into the constraint; TST-7 can hold a cast and a delete after both have passed their checks and release them into the restrict rule. Without this, a passing TST-19 might only prove that two requests did not overlap.
   - The observer is not part of the domain: it is an application-level seam passed through the transaction runner, and the release composition does not bind it to anything that can block.
5. **Stop and start (arrangement 5).** The server is one process over a durable store (ADR-9). The test stops the process and starts it again against the same store, then observes the same recorded ballots and counts. No in-memory ballot state needs preserving; sign-in state may be lost and a test can sign in again, which no requirement forbids (ADR-7).

**What enforces the no-customer-visible-rule (ES-6).** Every seam is a binding in the composition root, selected by deployment configuration; none is a route, a request field, a screen or an administrator operation. The release configuration contains only the release adapters. The round's release check (TST-26 and the configuration review) confirms that the release composition does not contain the failing delivery adapter, does not pause transactions, and uses the system clock. A test that needed a new interface capability would fail this ADR rather than extend it.

**What it costs.** Some evidence is produced from a test composition rather than the release wiring: the clock and the delivery adapter and the observer are substituted in the runs that evidence the boundary and concurrency criteria. That is the price of determinism, and it is stated rather than hidden. The release composition is exercised by the tests that do not need a seam (and by TST-26's configuration check), which is the mitigation.

### Alternatives considered

**L1 — no seams: tests use real time, the real delivery adapter and hope for overlap.** *Rejected:* the countdown, opening-time and closing-time criteria would be flaky or take real time to run; TST-27 could not make delivery fail deterministically; and TST-19 might pass because the requests did not overlap, which would be a test that cannot fail for the reason it exists. The reason does not apply to the chosen option, which controls the same quantities. L1 does better on fidelity: every test would exercise the release wiring, so a composition mistake could not hide behind a substituting binding.

**L2 — test-only interface endpoints (set the clock, fail the next delivery, close a form).** *Rejected:* they are customer-visible capability — a route that changes the server's notion of time is a security and scope addition — and ES-6 forbids exactly this; they would also need a change request before they could be built. The reason does not apply to the chosen option, whose seams are not reachable through the interface. L2 does better on test-harness simplicity: any test runner can drive the state without special composition, and the tests would not depend on bindings.

**L3 — tests manipulate the stored records directly (write the times, insert ballots, delete rows).** *Rejected:* it would bypass the very operations whose behaviour is under test — a test that sets the closing time by writing the column does not demonstrate FR-20's change operation — and it could create states the system cannot reach, so the criteria would be evidenced by a system the customer does not get. The reason does not apply to the chosen option, which drives the real operations. L3 does better on setup speed: no arrangement is needed for known times or for a closed form.

## Named trade-off

**Determinism and testability versus fidelity to the release wiring.** The decision buys reproducible boundary tests, a deterministic delivery failure, and a concurrency test that actually exercises its reason for existing. It sells the guarantee that every test ran the release composition: three of the five arrangements run substituted bindings, and the release composition's correctness rests on the configuration check and on the tests that need no seam.

## Decision matrix

Weights are stated before the scores and sum to 100; the basis of each score follows the table.

| Criterion | Weight | Chosen | L1 no seams | L2 test-only endpoints | L3 direct record manipulation | Why this weight |
|---|---|---|---|---|---|---|
| Testability of the required criteria (ES-2) | 35 | 5 | 1 | 5 | 3 | A criterion with no deterministic arrangement becomes untested |
| No customer-visible capability added (ES-6) | 30 | 5 | 5 | 1 | 4 | The design may not add scope to satisfy a test |
| Determinism of the test result | 20 | 5 | 1 | 5 | 3 | A test that cannot fail for its stated reason is not evidence |
| Fidelity to the release wiring | 15 | 2 | 5 | 3 | 2 | The substituted bindings are the cost of the chosen option |

**Weighted totals:** chosen 4.55; L1 2.80; L2 3.50; L3 3.10.

**Basis of the scores.** *Testability:* chosen 5 because the arrangements exist and are systematic; L1 1 because time and delivery cannot be controlled and overlap is hoped for; L2 5 because the harness can drive anything; L3 3 because it can create states but not demonstrate the operations. *No customer-visible capability:* chosen 5 because all seams are composition bindings; L1 5 because there are none to add; L2 1 because routes are visible; L3 4 because test-side writes do not add capabilities but do bypass the interface. *Determinism:* chosen 5; L1 1; L2 5; L3 3 because direct writes still depend on when they happen relative to requests. *Fidelity:* chosen 2 because three arrangements substitute bindings; L1 5; L2 3; L3 2.

## Decision

**The five test arrangements are provided as composition bindings and a test-only transaction observer — a controllable clock, ordinary operations for known times, a failing delivery adapter, concurrent requests with a pausable transaction boundary, and a durable store that survives a process stop and start — none reachable through the delivered interface; the release composition contains none of them.**

## What the rejected alternatives do better

- **L1 is honest about fidelity.** Every test would exercise exactly the system the customer gets, and no binding could mask a composition error. The chosen option gives that up for three of the arrangements.
- **L2 is the simplest possible test harness** and needs no special composition for any test. The chosen option pays for scope discipline with harness machinery.
- **L3 is fast to set up** and can create any state for a criterion, including a closed voting form. The chosen option gives up that setup speed so that the operations under test are actually exercised.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **Any of the five arrangements is provided by something reachable through the delivered interface** — a route, a request field, a screen or an administrator operation that a customer could use — which would be a customer-visible capability and an ES-6 violation.
2. **A required acceptance criterion cannot be exercised deterministically with these arrangements** — for example TST-16 cannot be made to observe the countdown at a known instant, or TST-27 cannot make delivery fail — so the criterion would be reported untested.
3. **The release composition cannot be shown to contain only release adapters** (the configuration check or TST-26 fails), or a test binding is present in the delivered release configuration.

On 1, the interface-reachable control is removed and the arrangement is moved to composition. On 2, the design adds a binding inside the existing ports; if that is not possible without changing a rule, the affected criteria become untested and are reported — the design does not add capability to make them testable. On 3, the composition or the delivered configuration is the defect and is fixed before the round gate.

## Consequences

### What becomes easier

- The boundary criteria (TST-15, TST-16, TST-17, TST-20, TST-21, TST-22) are deterministic and fast: set the form's times through the ordinary operations, set the server's instant, observe.
- TST-19 becomes a test that can fail for the right reason: both attempts can be held after their pre-checks and released into the constraint.
- The same bindings make the design's tests independent of the host clock, so a round's evidence is reproducible on another machine.

### What becomes harder

- The composition root carries test bindings that must be kept out of the release configuration; the configuration check is mandatory, not optional.
- Test code depends on the seam contract (where the observer may pause); the module documentation must state it so the tests and the implementation do not disagree.
- Three arrangements produce evidence from a substituted wiring; the round report must say so when those criteria are claimed.

### Accepted risks

- **Evidence from a test composition.** Plain consequence: some criteria are evidenced with a substituted clock, delivery adapter or observer, so a defect in the release composition would not be caught by those runs; TST-26's configuration check and the no-seam tests are the mitigation. Reported to `ca`; the round evidence pack states it.
- **The observer changes timing.** Plain consequence: the pause point is a test-only seam, so a race that only occurs without the pause might not be represented; the seam is placed after the pre-checks and before the first write, which is the window ADR-2 and ADR-10 are designed for, and the test also issues genuinely concurrent requests. Reported to `ca` as a test-evidence limit.
- **The seam contract can drift from the implementation.** Plain consequence: if the implementation changes the transaction steps, the observer's declared pause point may no longer be where the test thinks it is; the module documentation must state the pause points and TST-19's assertion is about observable outcomes (one ballot, the others `already_voted`), not about internal calls. Reported as a review item.
