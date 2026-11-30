# ADR-11 — Are counts stored, or made from the recorded ballots when they are read?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** CR-11; FR-5, FR-29, FR-30; UC-11, UC-12
**Affects:** the counting module, the read side of the balloting data definition, the live-count and final-count operations, and TST-5, TST-29, TST-30

## Context

FR-5 is explicit: the recorded ballots are "the source of every count of the voting form; no count exists that is not made from the recorded ballots". CR-11 reads the live count and the final count as the per-option count of recorded ballots; the specification follows that reading (`docs/02-specification.md` FR-29 note, FR-30). The live count is visible only to the administrator while the form is open; the final count is visible to any signed-in account once the closing time has passed (FR-29, FR-30).

The design question is whether to maintain a stored count as ballots are recorded, or to compute the count from the recorded ballots each time it is read. A stored count is a second copy of the same information: it can disagree with the ballots (a crash between the ballot insert and the counter update, a bug, a manual repair), and the requirement's "no count exists that is not made from the recorded ballots" makes that disagreement a requirement failure rather than a performance trade-off. A computed count cannot disagree, by construction.

There is no performance requirement. The requirements state no throughput, latency or scale target, and the confirmed out-of-scope list excludes load and availability claims (`docs/02-specification.md` §4.2; `docs/01-requirements.md` §4.3). The design must not invent one in either direction, but it also must not add a second source of truth for a property the requirement makes absolute.

Unlinkability also constrains what a count may be. A per-option total is an aggregate over recorded ballots; it contains no account and no pairing (ADR-1). A count by account, by sign-in, by voting form and time, or any other cut that could be joined to the who-voted record would create exactly the correlation channel CR-13 forbids. The counting module must therefore expose only the per-option aggregate the requirements describe.

## Options

### Chosen option — every count is a per-option aggregate computed from the recorded ballots at read time

1. **One computation, two presentations.** The counting module has one operation: given a voting form reference, return the number of recorded ballots naming each option, for every option of the form (including zero). The live count and the final count are two presentations of that same result; the difference between them is only the phase and the audience rule (ADR-3, and the authorisation rules in `docs/04-architecture.md` §3), never the numbers.
2. **Computed at read time.** The count is a grouped query over the recorded ballots, run inside the read of the live-count or final-count operation; no count value is written to the store at any point. There is no counter, no count table, no cached total and no "count is up to date" flag.
3. **The same query for both counts.** Because the number is made from the ballots on every read, the live count visible while the form is open and the final count visible after it closes agree at the instant between them: the final count is the live count frozen at the closing time plus nothing, because ballots stop at the closing instant (ADR-3).
4. **No other cut is exposed.** No count by account, by option and account, by time, by ballot nonce, or by any other value exists. A count over recorded ballots is per voting form and per option only; this is both what the requirement describes and what keeps the counting module from becoming a correlation channel.
5. **Zero is a number.** An option with no ballots is shown with a zero count, so the count covers every option of the form. (An option set is frozen once the form opens — FR-11 — so the set of options cannot change while ballots exist, which makes the aggregate stable in meaning.)
6. **Reads do not write.** The counting operations are read-only; they open no transaction that writes and they leave no record. Reading a live count cannot be observed in the stored records, and no count history exists.

**What enforces it.** The counting module is the only producer of counts, and its only source is the recorded-ballot data definition; there is no stored count to be wrong. FR-5's "no count that is not made from the recorded ballots" is therefore structurally true rather than a rule to remember. The data model states in `docs/05-data-model.md` §5 that no count column, count table or cached total exists, so an implementation that adds one is changing the design, not optimising it.

**What it costs.** Every read of a live or final count is a grouped scan over that voting form's recorded ballots. At the scale of a course project that is trivial, and no performance target exists to fail; at a large scale it would be the reason to revisit this ADR. Nothing else is paid: the counting module is small, and there is no invalidation logic to get wrong.

### Alternatives considered

**K1 — a running total updated in the same transaction as the cast.** Each recorded ballot increments a per-option counter in the same transaction. *Rejected:* it is a second copy of the same information, and FR-5 makes any disagreement a requirement failure; the increment is one more write in the transaction that holds the duplicate guard (ADR-2), so a defect there could either corrupt the count or, if it failed the whole transaction, refuse a valid ballot. The reason does not apply to the chosen option, which has no second copy. K1 does better on read cost: a live count would be a small read of the counters rather than a grouped scan, which matters if ballots per form ever become large.

**K2 — a cached count with invalidation.** The count is computed and cached, and the cache is invalidated when a ballot is recorded. *Rejected:* the cache is still a second copy, and its correctness now depends on the invalidation being complete on every write path; a missed invalidation shows a wrong count, which FR-5 forbids, and the extra state has to be reasoned about under the same transaction rules. The reason does not apply to the chosen option, which has no cache to invalidate. K2 does better on repeated reads: a live count refreshed often would not re-scan the ballots.

## Named trade-off

**Exactness with one source of truth versus read cost.** The decision buys a count that cannot disagree with the ballots and a counting module with no state to repair; it sells the read cost of a grouped scan every time a count is shown. The requirements state no performance target, so the trade costs nothing that can be measured against a requirement.

## Decision matrix

Weights are stated before the scores and sum to 100; the basis of each score follows the table.

| Criterion | Weight | Chosen | K1 running totals | K2 cached count | Why this weight |
|---|---|---|---|---|---|
| Count exactness against the recorded ballots (FR-5) | 40 | 5 | 2 | 3 | The requirement makes the ballots the only source; a disagreeing count is a failure |
| No extra state to repair or invalidate | 25 | 5 | 2 | 2 | Extra state is a second source of truth and more failure modes |
| Testability (TST-5, TST-29, TST-30) | 20 | 5 | 4 | 3 | The tests compare counts with ballots; a derived count is trivially consistent |
| Read cost | 15 | 2 | 5 | 5 | No requirement sets a read target; this is the criterion the chosen option pays with |

**Weighted totals:** chosen 4.55; K1 2.85; K2 3.50.

**Basis of the scores.** *Exactness:* chosen 5 because the count is the ballots; K1 2 because the counter and the ballots can diverge; K2 3 because the cache can be stale. *No extra state:* chosen 5 because there is none; K1 2 and K2 2 because both add state that must stay in agreement. *Testability:* chosen 5 because the test's assertion is the same query; K1 4 because the test can compare, but a divergence is a defect to find; K2 3 because the invalidation paths need their own tests. *Read cost:* chosen 2 because every read scans; K1 5 because it reads a small row; K2 5 because the cache is warm.

## Decision

**Every live count and final count is a per-option aggregate computed from the recorded ballots at read time; no count value, running total, cache or count table is ever stored, and no cut other than per voting form and per option is exposed.**

## What the rejected alternatives do better

- **K1 is cheaper to read.** A running total makes the live count a small lookup, and if the system ever had to show counts over a large number of ballots it would be faster. The chosen option gives that up.
- **K2 also reduces repeated read cost** and would keep a frequently refreshed count cheap. The chosen option gives that up to avoid invalidation logic and a second source of truth.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **A live count or final count differs from the number of recorded ballots naming each option** in TST-5, TST-29 or TST-30, or in any acceptance run.
2. **A count is exposed for any cut other than per voting form and per option** (found in the count operation's surface or in an interface response).
3. **The number of recorded ballots on one voting form makes a count read slow enough that a round's demonstration cannot complete** — a condition that would be measured when it happens, against a scale the requirements do not set; if it happens, the design revisits K1 with the same-source rule kept by rebuilding the counter from the ballots on every start.

On 1 or 2, the defect is repaired; the design does not change. On 3, the fallback is K1 with a start-up rebuild of the counters from the recorded ballots and a repair rule that counts are always rebuildable — a new ADR would record that change.

## Consequences

### What becomes easier

- The count and the ballots cannot disagree; there is no repair procedure and no invalidation rule.
- The live count and the final count share one computation, so the specification's "same per-option numbers" between them is structural.
- The counting module is read-only, which keeps it out of the transaction and out of the unlinkability questions entirely.

### What becomes harder

- Every count display costs a grouped read; the interface must not refresh the live count more often than it needs to.
- If the system ever needed counts at a much larger scale, this ADR would be the first to be revisited; the design's single-source rule would then have to be preserved by a rebuildable counter, not a hand-maintained one.
- The final count is not a frozen artefact; it is recomputed from ballots that are, by then, fixed. That is indistinguishable from a frozen value while the records are immutable (ADR-1, ADR-9), but a reader may expect a "published" count and a recomputed count to be stored differently.

### Accepted risks

- **Read cost.** Plain consequence: showing a count scans the form's ballots; at this scale it is small, and no requirement sets a target. Reported to `ca` so the absence of a performance claim is explicit.
- **No stored count means no separate count audit.** Plain consequence: there is no count record to compare with a stored count, because the ballots are the record; the reconciliation is the ballots themselves. Consistent with FR-5 and with the archive's rejected design (stored counters drift). Reported to `ca`.
- **Per-option aggregates are the only cut.** Plain consequence: no per-account, per-time or per-sign-in counts can be produced, which limits administrative reporting but prevents a correlation channel. This is the CR-13 trade stated from the counting side. Reported to `ca`.
