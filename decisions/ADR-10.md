# ADR-10 — How are deleting a voting form and casting a ballot made safe against each other?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** CR-3, CR-4; FR-7, FR-13; ES-3; UC-6, UC-10
**Affects:** the form-administration module, the balloting module, the store's foreign keys, the deletion transaction, and TST-7

## Context

CR-3 says every accepted ballot is recorded and protected; CR-4 says a voting form that holds recorded ballots is never deleted. Together they imply the case the specification makes explicit as FR-7 and escalates as ES-3: a ballot cast at the same moment as a deletion must never be accepted and then lost. The requirement fixes the allowed outcomes: either the ballot is recorded and the deletion is refused `form_has_ballots`, or the ballot is refused `form_not_found` and the deletion succeeds — never a recorded ballot that disappears with its form.

The deletion rule is also asymmetric in a way the design must respect: deletion is refused **only** for a voting form that holds recorded ballots (FR-13 notes; `docs/02-specification.md` §3.0 precedence item 3). A voting form that is open, closed, has opened or has not opened, but holds no recorded ballots, is not protected from deletion by any stated rule. The design must therefore not add a "cannot delete an open form" rule that the requirements do not state.

The test needs a way to make the two operations happen at the same moment (test arrangement 4 of `docs/02-specification.md` §7.2). The design must make that possible without adding behaviour.

## Options

### Chosen option — the deletion transaction counts in the same transaction, and a referential restrict rule is the backstop

1. **The delete operation is one transaction.** It reads the voting form (refusing `form_not_found` if absent), counts the recorded ballots for that form inside the transaction, and refuses `form_has_ballots` if the count is not zero. Otherwise it deletes the voting form; the deletion of its options is a cascade within the same transaction.
2. **A referential restrict rule backs the count.** Every recorded ballot's voting-form reference is declared as restricting deletion: the store refuses to delete a voting form that any recorded ballot references. The application's count check produces the readable `form_has_ballots`; the constraint produces the same refusal if the count and the write ever race.
3. **The cast operation is one transaction too** (ADR-2) and inserts a recorded ballot referencing the voting form. If the deletion has committed first, the cast's insert fails its referential reference and the cast is refused `form_not_found` (the voting form no longer exists); if the cast has committed first, the deletion's restrict rule fails and the deletion is refused `form_has_ballots`. Either way the state is one of FR-7's two allowed outcomes, and neither outcome loses an accepted ballot.
4. **Constraint failure mapping.** The application maps the referential failure in the delete transaction to `form_has_ballots` (the delete lost the race) and the referential failure in the cast transaction to `form_not_found` (the form it references no longer exists). These are the same observable outcomes the pre-checks would have produced, so the race does not need a special refusal.
5. **No additional protection is added.** An open or closed voting form with no recorded ballots can be deleted, because the requirements protect only recorded ballots. The design does not invent a `form_closed` refusal for deletion: the deletion precedence in `docs/02-specification.md` §3.0 item 3 is `not_administrator` → `form_not_found` → `form_has_ballots`, and there is no `form_closed` step.
6. **Append-only records.** A recorded ballot is never deleted or updated (ADR-1, ADR-9). The restrict rule is therefore permanent for a form that has any ballot: the form can never be deleted afterwards. That is the requirement, not a limitation to be worked around.

**What enforces it.** The enforcement point for the deletion rule is the delete transaction; the second line is the store's restrict rule, which holds no matter how the application's count is written. The cast's `form_not_found` outcome after a deletion is enforced by the same referential reference from the other side. The append-only rule is enforced by the absence of update/delete code paths and stated in the data model; the store's permissions are not relied on as tamper evidence (no tamper-evident record is in scope).

**What it costs.** The store must really enforce foreign keys (ADR-9 makes that a required property) and the application must map referential failures to the right refusal codes. The deletion transaction is one more place where the check and the write must stay inside the same transaction. In exchange, the race has two independent mechanisms instead of one.

### Alternatives considered

**J1 — count the ballots, then delete, with no constraint.** The delete operation checks the count and deletes if zero; the cast inserts. *Rejected:* a cast that commits between the count and the delete is then deleted with its ballot, which is exactly the "accepted and then lost" outcome FR-7 forbids; TST-7's simultaneous case would fail. The reason does not apply to the chosen option, whose restrict rule cannot be raced past. J1 does better on schema simplicity: no foreign key and no failure mapping.

**J2 — soft-delete the voting form.** A deleted form is marked hidden rather than removed; its ballots stay. *Rejected:* FR-13 requires the voting form to no longer exist after a successful deletion (a later view is refused `form_not_found`), so a soft-deleted form is still a stored form and every query would need a filter; the requirement is satisfied by removal. The reason does not apply to the chosen option, which deletes for real. J2 does better on data preservation: no record is ever physically removed, and an accidental deletion could in principle be undone.

**J3 — a lock across both operations.** A single application-level lock taken by the delete and the cast serialises them. *Rejected:* the protection would live in process memory and would depend on both operations remembering the lock; the store would still permit deleting a form with ballots if a future path forgot it, and the guarantee would not survive any move to more than one process. The reason does not apply to the chosen option, whose constraint holds regardless of code paths. J3 does better on simplicity: no schema constraint, no failure mapping, and it protects any pair of operations that take the lock.

## Named trade-off

**Race safety versus schema and mapping complexity.** The decision buys a protection that holds for every code path and both orderings, with the requirement's exact refusal codes. It sells some schema simplicity and adds a failure-mapping responsibility: a referential failure must become the refusal the requirement names, not a system fault.

## Decision matrix

Weights are stated before the scores and sum to 100; the basis of each score follows the table.

| Criterion | Weight | Chosen | J1 count only | J2 soft delete | J3 application lock | Why this weight |
|---|---|---|---|---|---|---|
| No accepted ballot lost in the race (FR-7) | 40 | 5 | 2 | 4 | 3 | This is the requirement; a lost ballot is the failure the invariant exists to prevent |
| Protection independent of application code paths | 25 | 5 | 1 | 3 | 2 | The second line of defence is the point of the constraint |
| Testability (TST-7, TST-19) | 20 | 4 | 3 | 3 | 3 | The simultaneous case must be demonstrable |
| Schema simplicity | 15 | 3 | 5 | 2 | 4 | Foreign keys and mapping are real work, but the schedule can carry it |

**Weighted totals:** chosen 4.50; J1 2.40; J2 3.25; J3 2.90.

**Basis of the scores.** *Race safety:* chosen 5 because both orderings end in an allowed outcome; J1 2 because the count/write gap loses a ballot; J2 4 because a hidden form still exists and the ballot is not lost, but the deletion has not happened as required; J3 3 because a lock is correct if both paths take it. *Independence:* chosen 5 because the store decides; J1 1 because the count is the only check; J2 3 because the state change is a flag that code must respect everywhere; J3 2 because process memory is not a data guarantee. *Testability:* chosen 4 because TST-7 can be arranged with the test seam of ADR-12; J1 3 because the test can pass or fail depending on timing; J2 3; J3 3. *Simplicity:* chosen 3 because the constraint and its mapping are work; J1 5; J2 2 because filters and hidden rows affect every query; J3 4.

## Decision

**Deletion runs in one transaction that counts the voting form's recorded ballots and refuses with `form_has_ballots` if any exist, and a declarative restrict rule from recorded ballots to their voting form refuses the deletion in the store if a cast commits in the interval; the cast in the same race is refused `form_not_found` when the deletion wins, so no accepted ballot is ever deleted with its form.**

## What the rejected alternatives do better

- **J1 is simpler.** No foreign key, no failure mapping, and the code reads in the obvious order; the chosen option pays for the race guarantee with schema work.
- **J2 preserves data.** A soft-deleted voting form could be inspected or restored; the chosen option physically removes it, which the requirement demands but which is irreversible.
- **J3 protects more than deletion and casting.** One lock could guard any pair of operations, and it needs no schema. The chosen option gives that up for a guarantee that lives in the data.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **TST-7's simultaneous cast and delete produces an accepted ballot that is absent from the stored records after both operations complete,** or produces a state that is neither of FR-7's two allowed outcomes.
2. **The store's referential restrict rule is not enforced or is disabled in a delivered configuration** (the constraint check of ADR-9 fails for this rule).
3. **A voting form that holds recorded ballots can be deleted** through any delivered path, including a path that does not use the delete operation (found by inspection or by TST-13).

On 1 or 2, the constraint or its configuration is the defect; the fallback to keep the guarantee without working foreign keys is J3's lock plus J1's count, which narrows the guarantee to one process and is recorded as a new ADR. On 3, the extra path is closed and TST-7 and TST-13 are re-run.

## Consequences

### What becomes easier

- The race has two mechanisms, so a defect in the application's count does not by itself lose a ballot; the store refuses.
- The refusal codes for both orderings are the ones the specification already fixes, so the tests assert exactly FR-7's wording.
- A recorded ballot is protected by the same rule that protects its voting form from deletion, without a special "protected" flag to maintain.

### What becomes harder

- Referential failures must be mapped to `form_has_ballots` and `form_not_found`; an unmapped failure looks like a system error.
- The delete transaction and the cast transaction must both stay single transactions; a refactor that splits one re-opens the race.
- The store's foreign-key enforcement becomes a required configuration, not an assumption.

### Accepted risks

- **A constraint failure could surface to the requester as a fault rather than a refusal** if the mapping is wrong. Plain consequence: instead of `form_has_ballots` or `form_not_found`, a person sees an error; TST-7 and TST-13 exercise the mapping, and the review checks it. Reported to `ca` as a review item.
- **Irreversible deletion.** Plain consequence: a voting form with no recorded ballots is permanently removed; the administrator has no undo, and the requirements ask for no undo. Reported to `ca` as an accepted limitation of the deletion capability.
- **The restrict rule makes a ballot-bearing voting form immortal,** which is the requirement but also means an erroneous voting form can never be cleaned up. Plain consequence: the only correction route is operational (the delivered system offers none), and no requirement asks for one. Reported to `ca`.
