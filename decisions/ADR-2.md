# ADR-2 — Where is the single-ballot rule enforced, and what backs it up once a ballot carries no account?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** CR-6; FR-18, FR-19; NFR-1; ES-1; UC-10
**Affects:** the balloting module (the one write path for recorded ballots and who-voted records), the store's constraint set, the error mapping from the store to `already_voted`, and TST-19

## Context

CR-6 makes the account the unit of the single-ballot rule. FR-18 tests the polite sequence; FR-19 requires the same outcome when the attempts are simultaneous, and its notes call TST-19 mandatory. CR-13 records why the requirement is separate: because a recorded ballot is unlinkable (ADR-1), the stored records cannot refuse a second ballot on their own, so the protection rests on the single step that records the ballot and marks the account. The specification escalates this as ES-1 and asks the design to say how that step is made correct and how it is tested.

There are two ways to be wrong here. The first is to check "has this account voted?" and then insert, without a second guard: two requests arriving together both read "no" and both insert. The second is to enforce the rule in process memory (a lock) rather than in the stored data: then the guarantee depends on every future code path remembering the lock, and it is lost the moment a second entry point or a second process appears. The design also has to keep the two writes (ballot, who-voted) atomic in the other direction: a ballot must not exist without its who-voted record, and a who-voted record must not exist without its ballot.

**What is being enforced, exactly.** At most one row may ever exist for the pair (voting form, account) in the who-voted record, and a recorded ballot may only be committed in the same transaction that creates that row. Given ADR-1, nothing on the ballot can be used to check the rule, so the who-voted record is both the only evidence and the only guard.

## Options

### Chosen option — one transaction, one declarative uniqueness constraint

The application's `cast a ballot` operation is the only code path that writes either record. It runs as one transaction:

1. **Sample the server instant once** through the clock port (ADR-3) and pass it down as a value.
2. **Read the voting form** and let the pure domain decide the refusal precedence: sign-in completion, form existence, opening and closing times, one valid option, then the duplicate check.
3. **Duplicate pre-check (convenience only):** read the who-voted record for (voting form, account). If a row exists, the operation returns `already_voted` without writing. This is the readable path; it is not the guard.
4. **Insert the who-voted row** for (voting form, account). The record's primary key is that pair. A second row for the same pair is rejected by the store itself, whatever the application believes.
5. **Insert the recorded ballot** — voting form, option, fresh random nonce (ADR-1) — only after step 4 has succeeded.
6. **Commit.** If any step fails, the transaction rolls back and neither row exists. A commit that fails means neither row exists. A unique-key rejection at step 4 is translated to `already_voted` — it is the outcome for an attempt that lost a simultaneous race.
7. **Retry rule:** if the store reports contention at the write step, the operation restarts the *whole* transaction from step 1; it never resumes from a pre-check made in the failed attempt. A retry after another attempt has committed therefore re-runs the pre-check and returns `already_voted`; a retry that reaches the insert loses to the constraint in the same way.

**What enforces it.** The enforcement point is the unique constraint on (voting form, account) in the who-voted record, inside the transaction that also inserts the ballot. It is not application logic: the constraint is declarative, it is checked at commit, and no application code path can store a second who-voted row. The transaction boundary is what makes the constraint sufficient — because the ballot and the marker commit together, a race cannot produce "recorded twice" or "marked without a ballot".

**What backs it up, given ADR-1.** This must be said plainly, because ADR-1 removed every other source of evidence:

- **The declarative constraint** is the guard, and it is independent of whether the pre-check ran, whether the request came through the expected interface, and whether a future code path thinks it has checked.
- **The transaction rollback** means a losing attempt cannot leave a partial state: no ballot without a marker, no marker without a ballot. The only way to have a ballot is to have won the marker.
- **A single writer process (ADR-9)** serialises commits, so the constraint is never evaluated against unstable concurrent state inside one database; the constraint would hold even if that changed, which is why the design does not depend on the serialisation for this rule.
- **The one write path is an architectural rule** (`docs/04-architecture.md` §3, invariant I-4): only the balloting module touches these two data definitions, and it exposes no "insert ballot" or "insert who-voted record" operation separately. A code path that writes one without the other is a design defect, not a supported operation; the review of the module checks it.
- **TST-19 is the evidence.** The test arrangement in ADR-12 lets the test hold two ballot attempts from one account and one voting form after both have passed the duplicate pre-check, release them together, and assert: exactly one attempt accepted, the number of recorded ballots exactly one greater than before, every other attempt refused with `already_voted`, and a further attempt afterwards also refused with `already_voted`. Without the arrangement, two requests might not overlap and the test would be the sequential TST-18 again, which does not demonstrate FR-19.

**What it costs.** The duplicate guard has one enforcement point and no independent runtime second line: the pre-check is not a second line because both attempts can pass it. That is the price CR-13 names, and it is why TST-19 is mandatory rather than an optional test.

### Alternatives considered

**B1 — pre-check only, with no uniqueness constraint.** Read the who-voted record, and insert if absent. *Rejected:* two simultaneous attempts both read "absent" and both insert; TST-19 would fail. The reason does not apply to the chosen option: the chosen option does not rely on the read; the constraint decides. B1 does better where the chosen option is awkward: it needs no store-specific error mapping and no dedicated transaction.

**B2 — an application-level lock around the cast operation.** A single in-process mutual exclusion around the pre-check and the insert makes the sequence serial. *Rejected:* the guarantee would live in process memory, so any new code path that forgets the lock, or any change to run more than one process, silently weakens it; the stored data would permit two rows and nothing would notice. The customer has not agreed to multi-process operation, but a guarantee that depends on an unstated deployment property is not what FR-19 asks for. The reason does not apply to the chosen option: the store constraint holds regardless of how many code paths or processes exist. B2 does better on simplicity: no store exception mapping, no transaction retry logic, and it is easier to reason about locally.

**B3 — store the account on the ballot and enforce uniqueness there.** A unique constraint on (voting form, account) on the recorded ballot itself. *Rejected:* it is A1 of ADR-1 — it pairs every ballot with its account and fails TST-35/TST-36. The reason does not apply to the chosen option. B3 does better on verification: an inspector could see from the ballots alone that the rule is met, and a bug in the pre-check could not pass unnoticed.

## Named trade-off

**Integrity versus simplicity and independent verification.** The design buys a single, declarative lock with no second runtime guard and no way to re-derive the rule from the ballots. It sells the simplicity of a pre-check and the auditability of an account column. TST-19 is what replaces the missing second guard, and it is the most expensive single test in the specification to arrange.

## Decision matrix

Weights are stated before the scores and sum to 100. Scores are 1–5, and the basis of every score is stated under the table.

| Criterion | Weight | Chosen | B1 pre-check only | B2 process lock | B3 account on ballot | Why this weight |
|---|---|---|---|---|---|---|
| Correct under simultaneous attempts (FR-19, NFR-1) | 40 | 5 | 1 | 3 | 5 | This is the requirement; a failure here triggers CR-13's reversal condition |
| Independent of any one code path or process | 25 | 5 | 1 | 2 | 4 | A guarantee that one forgotten call site can break is not the guarantee CR-6 states |
| Compatible with unlinkability (ADR-1) | 20 | 5 | 5 | 5 | 1 | A guard that violates CR-13 is not available at all |
| Testability (TST-18, TST-19) | 15 | 4 | 2 | 3 | 5 | The specification makes the concurrency test mandatory; B3 makes it trivial, the chosen option needs the seam of ADR-12 |

**Weighted totals:** chosen 4.85; B1 1.95; B2 3.15; B3 3.95.

**Basis of the scores.** *Simultaneous correctness:* chosen 5 because the constraint aborts the loser whatever the interleaving; B1 1 because both attempts pass the check; B2 3 because a lock does work inside one process if it is never missed; B3 5 because the unique key on the ballot decides directly. *Independence:* chosen 5 because the store decides; B1 1 because everything depends on the single read; B2 2 because it depends on every writer taking the lock; B3 4 because a value on the ballot makes the check inspectable but the guard would be the same store constraint. *Unlinkability:* chosen 5, B1 5, B2 5 because none touch the ballot; B3 1 because it is ADR-1's A1. *Testability:* chosen 4 because TST-19 needs the test seam but then asserts the real outcome; B1 2 because a passing sequential test would not demonstrate FR-19; B2 3 because the lock can be tested but only in one process; B3 5 because the invariant is directly inspectable.

## Decision

**The single-ballot rule is enforced by one transaction that inserts the who-voted row — whose primary key is (voting form, account) — and then the recorded ballot, so that the store's unique constraint decides every simultaneous attempt and a losing attempt commits nothing.** The duplicate pre-check exists for a readable refusal, not for the guarantee, and TST-19 with the test seam of ADR-12 is the evidence.

## What the rejected alternatives do better

- **B1 is simpler.** It has no store error mapping, no transaction retry and no reasoning about constraint names; for a polite sequence it would work. It is rejected only because polite sequences are not the requirement.
- **B2 is local.** A lock needs no schema and no exception translation, and it can be understood without knowing the store's constraint semantics. It is rejected because the guarantee would be held in memory, where a code change can lose it.
- **B3 is verifiable.** It makes the rule visible in the ballots themselves and gives an inspector direct evidence. It is rejected because it destroys CR-13, which outranks the convenience.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **Two recorded ballots exist for one account on one voting form after TST-19, TST-18 or any acceptance run** — this is ADR-1's reversal condition 1 and CR-13's own condition.
2. **Any code path other than the single cast transaction can insert a who-voted row or a recorded ballot** (found by inspection of the write surface in `docs/04-architecture.md` §3 and in the module review).
3. **The store's uniqueness constraint is dropped, disabled or bypassed by configuration** in a released configuration (found in the round's configuration check).

On 1, the fallback is ADR-1's A1. On 2, the fallback is to close the extra path and re-run TST-19; if it cannot be closed, the design has failed. On 3, the configuration is a defect to fix, not a design change.

## Consequences

### What becomes easier

- The duplicate rule has one place to review and one place to test; there is no second runtime mechanism to keep in agreement.
- A losing attempt gets a clean `already_voted` with no partial record, so the observable behaviour matches FR-19 exactly.
- The who-voted record and the ballot cannot drift apart, because neither can commit without the other.

### What becomes harder

- The cast operation needs careful transaction and retry code, and the store must really enforce unique constraints (ADR-9 makes that a required property, not an assumption).
- TST-19 needs the test seam of ADR-12; without it, the test's "same moment" claim would be unverifiable.
- Any future operation that wants to consume the single-ballot right outside a cast (there is none in scope) would have to go through the same transaction.

### Accepted risks

- **One step deep.** A defect in the transaction or the constraint lets a second ballot through, and the records cannot prove it afterwards. Plain consequence: the single-ballot rule is protected by one lock, not two, and the mandatory concurrent test is the only direct evidence. Reported to `ca`; CR-13 already puts this cost to the customer.
- **Contention behaviour is implementation-dependent.** If the chosen store serialises writes through a single queue, the constraint may rarely be reached; the test seam of ADR-12 forces the pre-check overlap, so the constraint's behaviour is still exercised. Plain consequence: a passing TST-19 depends on the test arrangement being right, not only on the code. Reported to `ca` as a test-evidence limit, not a requirement gap.
- **The pre-check can be mistaken for the guard by a future maintainer.** The module review must state in the module documentation that the constraint is the guard; the design records it here so the mistake is a documented defect rather than an interpretation.
