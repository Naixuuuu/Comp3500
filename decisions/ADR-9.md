# ADR-9 — What kind of store keeps the records, and where does a transaction begin and end?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** CR-3, CR-4, CR-6; FR-5, FR-6, FR-7, FR-18, FR-19; NFR-3; UC-10; contract document 1 §3 item 10
**Affects:** every repository, the composition root, the cast and delete transactions, the retry behaviour of ADR-2, and the stop/start test TST-6

## Context

Three of the requirements make the store a safety-critical component rather than a convenience. A recorded ballot must survive a stop and start and remain after closing (FR-6, NFR-3). The duplicate guard is one transaction that inserts a who-voted row and a ballot (ADR-2); that transaction is only meaningful if the store's constraints are real and its commits are durable. An accepted ballot must never be lost to a concurrent deletion of its voting form (FR-7); ADR-10 uses referential constraints for the backstop. None of these can be built on an in-memory structure or on files the application rewrites itself without re-inventing transactions.

The requirements exclude multi-process operation and any availability, load or recovery claim (`docs/01-requirements.md` §4.3). The system therefore does not have to be concurrent-server-safe; it has to be correct in one process, durable across a restart, and testable with a stop and start (test arrangement 5 of `docs/02-specification.md` §7.2). Deployment and operational choices — process model, backups, monitoring — are out of the delivered scope (contract document 1 §3 item 10).

The design must also keep the store from becoming a second authority: ADR-1 forbids time and sequence values on ballots and on the who-voted record, ADR-3 forbids the store's clock from deciding the phase, and ADR-6 forbids the phone number from being stored anywhere but on the account and the delivery target reference. The store's feature set therefore matters primarily for transactions and constraints, not for convenience features.

## Options

### Chosen option — one embedded relational database, one server process, one transaction per use case

1. **Kind of store.** A relational database embedded in the server process, held in a file on the server's disk, accessed by the one process. The concrete engine is an implementation choice; the design fixes the **required properties**, and the implementation group records the chosen engine and how each property is met in the module documentation:
   - transactions that can atomically commit a set of inserts and roll back the whole set on failure;
   - durable commit: after the commit returns, the records survive a process stop and a machine stop under the delivered run instructions;
   - declarative uniqueness constraints, enforced rather than advisory;
   - declarative foreign keys with restrict semantics, enforced rather than advisory (if the engine has them disabled by default, enforcing them is part of the required configuration — a disabled constraint is not a constraint);
   - no reliance on the store's wall clock for any decision the system makes.
2. **One process, one store.** The server is a single process that opens the store at start and closes it at stop. No second process opens the store; the delivered run instructions say so. This is not an availability claim; it is the operating model the design's guarantees assume.
3. **Transaction boundary.** One application operation is one transaction where it writes, and one read view where it reads. The cast operation (ADR-2) and the delete operation (ADR-10) each run in one transaction that contains both their check and their write, so no check is separated from the write it justifies. No application operation leaves a transaction open across a request boundary. A write that meets store contention restarts the whole transaction from the beginning — a fresh read, and a fresh instant where the operation uses time — and never resumes from a stale check.
4. **Constraints are the second line of defence.** The store's uniqueness and referential constraints implement `docs/05-data-model.md` §4: one account per phone number, one who-voted row per (voting form, account), every recorded ballot's option belonging to its voting form, and no deletion of a voting form that holds recorded ballots. The application checks first for readable refusals; the store refuses regardless when the check would be wrong or is bypassed.
5. **Append-only by construction.** Recorded ballots and who-voted records are inserted, never updated and never deleted; the store's permissions and the absence of update/delete code paths are the enforcement, with the data model stating the rule (ADR-1, ADR-10). The audit trail is also append-only in software only — it is not tamper-evident, by the customer's confirmed boundary.
6. **The store is not asked for time, sequence or personal-data conveniences.** No `created_at` defaults, no auto-increment keys on the privacy-sensitive records, no full-text search over phone numbers, no stored counts (ADR-11). The store holds exactly the data definitions of `docs/05-data-model.md` and nothing else.
7. **Restart behaviour.** Ballots, who-voted records, voting forms, options, accounts, administrator identity and audit events are all in the store, so stopping and starting the process preserves them. In-memory state is limited to what may be lost without violating a requirement (for example the rendering of a page in flight); sign-in state is in the store if it is needed across a restart, and losing it would at most require a voter to sign in again, which no requirement forbids.

**What enforces it.** The transaction boundary is application code and is reviewed against the operation list; the store's constraints are declarative and enforced; the stop/start test TST-6 exercises durability; the read-only nature of count queries (ADR-11) means no counter exists to be lost. The required-properties list is a gate check on the implementation group's engine choice: an engine that cannot enforce foreign keys or durable commit is not a valid implementation of this design.

**What it costs.** A single process and a single store is a hard ceiling: no availability, no redundancy and no concurrent second process (all out of scope, but the customer should see the shape). The engine choice is committed early and changing it later touches every repository and the constraint set. Read-time counts (ADR-11) and the relational shape impose work the implementation group has to do carefully, and a constraint failure has to be mapped to the right refusal code by the application.

### Alternatives considered

**I1 — an in-memory store with a periodic snapshot to disk.** *Rejected:* FR-6 requires a recorded ballot to survive a stop and start, and a snapshot can lose the most recent ballots (the ones a voter was just told were recorded); the duplicate guard's transaction would be lost on a crash, so a second ballot could be accepted after a restart; and the constraints would be application code. The reason does not apply to the chosen option, whose commit is durable. I1 does better on speed and simplicity: no file locking, no transactions, and the whole state can be reset for a test in one statement.

**I2 — application-written files.** Each record type is a file the application rewrites, with file locks or rename-based atomicity. *Rejected:* the application would be re-implementing transactions, durability and constraints — the three properties the design's integrity invariants depend on — and the duplicate guard would rest on a hand-made atomic step with no declarative backstop. The reason does not apply to the chosen option, which takes those properties from the engine. I2 does better on inspectability: the stored records would be plain files a person can read without tools.

**I3 — a document or key-value store without relational constraints.** Records are stored as documents, and uniqueness and referential integrity are checked in application code. *Rejected:* the second line of defence in ADR-2, ADR-10 and the phone-number uniqueness rule (FR-31) would become application checks, so the guarantees would rest entirely on code paths the review must find; the design deliberately uses declarative constraints so that one forgotten check is still refused. The reason does not apply to the chosen option, which has the constraints in the store. I3 does better on schema flexibility: a later field would not need a migration, and the stored shape could follow the design more directly.

## Named trade-off

**Durability and declarative integrity versus operational simplicity and portability.** The decision buys the transaction and constraint properties that ADR-2, ADR-10 and ADR-11 are built on; it sells any claim of availability, redundancy or multi-process operation, and it commits to one engine early.

## Decision matrix

Weights are stated before the scores and sum to 100; the basis of each score follows the table.

| Criterion | Weight | Chosen | I1 in-memory + snapshot | I2 app-written files | I3 document store | Why this weight |
|---|---|---|---|---|---|---|
| Durability across stop and start (FR-6, NFR-3) | 30 | 5 | 2 | 3 | 5 | A recorded ballot that disappears fails the requirement outright |
| Constraint enforcement as the second line of defence (ADR-2, ADR-10, FR-31) | 25 | 5 | 2 | 1 | 2 | The integrity design is written against declarative constraints |
| Transactional atomicity for the cast and delete steps | 25 | 5 | 2 | 1 | 4 | The one-step guard and the delete protection both need it |
| Operational simplicity and portability | 20 | 3 | 5 | 4 | 4 | The system is small and the schedule is close; a heavy store is a real cost |

**Weighted totals:** chosen 4.60; I1 2.60; I2 2.20; I3 3.80.

**Basis of the scores.** *Durability:* chosen 5 because the engine's commit is durable; I1 2 because a snapshot can lag; I2 3 because a correct rename-based write can be durable but the application must get it right; I3 5 because document stores persist. *Constraints:* chosen 5 because uniqueness and foreign keys are declarative; I1 2 and I3 2 because constraints are application code; I2 1 because there are none. *Atomicity:* chosen 5 because one transaction covers check and write; I1 2 because a crash loses the pending step; I2 1 because the application must build it; I3 4 because document stores have multi-document transactions in some engines, but not uniformly. *Simplicity:* chosen 3 because an embedded engine still needs schema management and constraint mapping; I1 5; I2 4; I3 4.

## Decision

**The records live in one durable relational database embedded in the single server process, with declarative uniqueness and referential constraints that are enforced, and every writing use case runs as one transaction that contains both its check and its write; the concrete engine is an implementation choice that must meet the stated properties.**

## What the rejected alternatives do better

- **I1 is far simpler and faster,** and it makes a test reset trivial; the chosen option pays for durability and real transactions with an engine and a file.
- **I2 needs no dependency and no schema migration,** and the records are inspectable as plain files; the chosen option gives up that directness for constraints and atomicity.
- **I3 would let the stored shape follow the design without relational ceremony** and is durable; the chosen option gives up that flexibility because it wants the constraints in the store rather than in code.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **A recorded ballot present before a stop and start is absent after it** (TST-6 fails), or a commit returns success and the record does not survive a clean stop.
2. **A constraint the integrity design depends on is not enforced by the selected engine or is disabled in the delivered configuration** — phone-number uniqueness, (voting form, account) uniqueness, the ballot's (voting form, option) reference, or the restrict rule on deleting a voting form with ballots (found by the round's constraint check).
3. **The delivered system is required to run as more than one process or on more than one host** (a customer change request), because the single-process model would no longer hold.

On 1 or 2, the engine selection or configuration is the defect; if the engine cannot meet the properties, the fallback is another engine with the same properties, not a different kind of store. On 3, the design needs a new ADR: multi-process operation is a different requirement set, and the duplicate guard and the store choice would both be revisited.

## Consequences

### What becomes easier

- The transaction and constraint properties exist for free, so ADR-2 and ADR-10 are short rules rather than elaborate application protocols.
- One file holds the system's records, so a stop and start test is a process stop and start against the same file, and the round's evidence is reproducible.
- The stored records are exactly the data definitions, which makes the inspection tests TST-35 and TST-36 have a defined target.

### What becomes harder

- The engine is a committed dependency; changing it later touches every repository, the constraint set and the data model document.
- A constraint failure has to be mapped to the refusal code the application's check would have produced (for example a uniqueness failure to `already_voted` or `phone_taken`); that mapping is code the review must check.
- The single process is the operating model; the run instructions and the round's evidence must state it.

### Accepted risks

- **One process, one store, no availability claim.** Plain consequence: if the process or the machine stops, the system is unavailable; nothing in the delivered code provides redundancy, failover or recovery beyond the store's durability. The customer confirmed this boundary (`docs/01-requirements.md` §4.3). Reported to `ca`.
- **One copy of the records.** Plain consequence: no backup is part of the delivered system; a lost disk is lost voting records. Backups are an operational choice, out of scope; the risk is stated so it is not mistaken for a guarantee. Reported to `ca`.
- **Engine choice is delegated but constrained.** Plain consequence: the implementation group must demonstrate the required properties, and a wrong choice is a gate failure against this ADR rather than a design change. Reported to `ca` as a delivery dependency.
- **Constraint failures surface as refusals only if mapped.** Plain consequence: an unmapped constraint error would look like a system fault rather than `already_voted` or `phone_taken`; the review checks the mapping and TST-19 and TST-31 exercise it. Reported as a review item.
