# ADR-1 — How is a recorded ballot kept impossible to tie to the account that cast it?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** CR-13; FR-35, FR-36; NFR-2; UC-10
**Affects:** the balloting module, the data model (`recorded_ballot`, `ballot_right`), the audit trail, every count query, and every response shape that touches a ballot

## Context

CR-13 is the one requirement the Customer delegated. It says two things at once: a recorded ballot must carry the option chosen and the voting form it belongs to and nothing that identifies, or can be turned into, the account that cast it; and the separate record of which accounts have cast a ballot must not show which ballot an account cast. The reason is in the requirement: a voter's choice should not be recoverable from the system's records by whoever runs the system. The Customer accepted the cost in the same place: without a link, the duplicate guard rests on one step, and the delivery team must demonstrate that step directly (ES-1).

The specification adopts the strict reading of CR-13 (gap G-2 in `docs/02-specification.md` §7.3), and the journal rules on 30 November 2026 (entry 009) accept it: **neither the stored values nor their order or timing may correlate the who-voted record with the recorded ballots.** The requirement's own correlation check (TST-36, AC-36.2) includes "any sequence value and any time value carried by either record". Timing and storage order are therefore not a refinement of this decision; they are part of the decision.

Two records must coexist. The recorded ballots are the source of every count (FR-5). The who-voted record is the only thing that can refuse a second ballot from one account on one voting form without reading a ballot (FR-18). The question is how to keep them apart while both remain correct and inspectable.

The threat model is deliberately modest and must not be overstated. The requirements place trust in the system's operator (no cryptographic verifiability, out of scope, `docs/01-requirements.md` §4.3). CR-13 is about the *stored records*: a person inspecting them must not be able to pair a ballot with an account. It is not a claim that no observer of the running system can ever infer a voter's choice — an administrator watching the live count while a voter enters a polling place can correlate by observation, and if only one ballot exists on a voting form, elimination pairs it with its unique voter. Both are inherent to a live count and a small electorate; both are recorded below as accepted risks rather than hidden.

## Options

### Chosen option — no pairing value, no temporal value, no ordering value

The design removes every channel through which the two records could be joined, instead of trying to make a shared value hard to reverse:

1. **A recorded ballot is a data definition of three values:** the voting form reference, the option reference, and a random nonce. The nonce is produced by a cryptographically secure random source at the moment of recording; it is not derived from the account, the sign-in, the option, the voting form, the time, or a counter. It exists so that two ballots can be distinct records without a store-generated ordinal.
2. **The who-voted record is a data definition of two values:** the voting form reference and the account reference. It holds nothing else: no ballot reference, no ballot nonce, no option, no time, no ordinal.
3. **Neither record carries a time or a sequence.** There is no recorded-at column, no cast-at column, no "voted at" on the account, no auto-increment identifier and no store-generated row order that is a cast order. The recorded ballot is keyed by the random nonce, so the store's own order within a voting form follows the nonce values, which are unrelated to the order in which ballots were cast; the who-voted record is keyed by the pair (voting form, account), so its order follows account references, not cast order. The schema deliberately uses a key that carries no sequence for exactly this reason (see `docs/05-data-model.md`).
4. **No third record of the cast exists.** The audit trail records sign-in-code generation, delivery failure and re-issue — the events the requirements name — and it records no ballot cast. No event carries a timestamp attached to an account, because a voting timeline would be a timing channel and because the only personal data the system may hold is a name and one phone number (FR-32). No receipt and no ballot reference are returned to the voter; the confirmation says that the ballot was recorded and carries nothing that could later be matched.
5. **The two records are written in one transaction** (ADR-2). The transaction gives them a common commit instant. That instant is stored nowhere: it exists in the store's internal state while the transaction commits, not in a column that any record of either type carries. The residual of that coincidence is recorded below.
6. **The read side cannot join them.** Every read of recorded ballots is a per-voting-form, per-option aggregate: "how many ballots named this option on this voting form". No interface returns an individual recorded ballot, and no query that returns ballots also returns an account. The join is not merely forbidden by policy; there is no key to join on, so it cannot be written by accident.
7. **The inspection surface is the two data definitions.** TST-35 and TST-36 inspect the stored records directly: the recorded ballots (form, option, nonce) and the who-voted records (form, account). The correlation check enumerates values, derived values, sequence values and time values in both; there is nothing that can match, because of items 1–3, and nothing to derive, because of item 4. `docs/05-data-model.md` states the deliberate absences as part of the design, so the check has a target it can confirm rather than a hope it cannot.

**What enforces the invariant.** First, the schema: the columns that could pair the records do not exist, and the application's repository for recorded ballots accepts no account identifier at all, so the pairing cannot be expressed through the delivered code path. Second, the inspection tests TST-35 and TST-36, with the correlation check in AC-36.2, plus the rule recorded in `docs/05-data-model.md` §5 that no future column may add a time, sequence or account-derived value to either record. Third, the duplicate guard that depends on this design is itself tested directly (ADR-2): TST-19 is mandatory in the specification and is not optional evidence.

**What it costs.** The cost is exactly what CR-13 records, and it is real:
- The stored records cannot refuse a second ballot on their own. The single-ballot rule survives only because one atomic step — the transaction of ADR-2 — records the ballot and marks the account in one commit. A defect there lets a second ballot through, and the records cannot afterwards prove it happened, because ballots cannot be tied to accounts. TST-19 must therefore issue genuinely simultaneous attempts.
- No record ties a ballot to an account, so the system cannot produce evidence about how a named account voted, cannot resolve a dispute about a ballot, and cannot offer a voter a proof of how their ballot was recorded. No receipt is offered; the requirements do not ask for one (`docs/00-glossary.md` §4; contract document 1 §5.5).
- No voting timeline can be reconstructed: not which ballot was cast when, not late voting, not throughput per period. Nothing in the requirements needs one.
- Correlation by the operator's own observation of the live count remains possible, and with very few ballots elimination can pair the only ballot with the only voter. The stored records do not create these channels, and this design does not claim to close them.
- The engine's internal artefacts — write-ahead log, rollback journal, page images, backup files, file metadata — are outside the stored records the requirement and its test inspect. A person with raw access to those artefacts, and the expertise to read transaction grouping, may be able to see *that* a who-voted write and a ballot write committed together. This is the NE-4 limit in `docs/02-specification.md` §7.2, stated rather than papered over. No operational hardening (encryption, external key management, journal suppression) is in the delivered scope (`docs/01-requirements.md` §4.3); a cryptographic design would be needed to address raw storage access, and cryptographic verifiability is expressly out of scope.

### Alternatives considered

**A1 — store an account reference on the ballot.** The ballot carries the account identifier (or phone number) and a unique constraint on (voting form, account) enforces the duplicate rule directly. *Rejected:* CR-13 forbids it in one sentence — the stored records then pair every ballot with its account, and TST-35/TST-36 fail by inspection on the first ballot. The reason does not apply to the chosen option: the chosen option has no such value to find. This alternative is the fallback named in the reversal condition, because it does the duplicate guard correctly.

**A2 — store a deterministic per-voting-form token on both records.** Both records carry the same one-way value derived from the account and the voting form (for example a keyed hash), so the who-voted record can be matched to the ballot without storing a raw account identifier. *Rejected:* the one-wayness protects the account identifier, but not the pairing: the equal value in the two records is precisely the "value that matches or is derivable from a value carried by a recorded ballot" that AC-36.1 and AC-36.2 test for. A hash is reversible for the purpose that matters here — matching, not reading. The reason does not apply to the chosen option: the chosen option has no shared value at all.

**A3 — cryptographic anonymous credentials (blind signatures or a mix network) with a published verification.** *Rejected:* the customer confirmed that cryptographic verifiability is out of scope and that trust is placed in the system's operator (`docs/01-requirements.md` §4.3; contract document 1 §5.5). It would also need an independent key holder and an auditor, and the requirements state no third actor. It is rejected on scope and on cost against the 8 December 2026 submission date, not on quality: it does something the chosen option does not do.

A decision with no alternative would have been made somewhere else. The alternative that no design can have is "keep no who-voted record at all": then CR-6 cannot be enforced at all, so that is not an option, it is a different requirements set.

## Named trade-off

**Ballot linkability versus auditability and the depth of the duplicate guard.** The decision buys unlinkability of the stored records with auditability (no per-account evidence, no voting timeline, no dispute resolution) and with a duplicate guard that has one enforcement point instead of two. CR-13 is the customer's decision that this is the right trade; this record states what was bought and what was sold.

## Decision matrix

Weights are stated before the scores and sum to 100. Scores are 1–5. Each score's basis is stated under the table; a bare score is not evidence.

| Criterion | Weight | Chosen | A1 account on ballot | A2 per-form token | A3 cryptographic | Why this weight |
|---|---|---|---|---|---|---|
| Unlinkability of the stored records (CR-13) | 40 | 5 | 1 | 2 | 4 | It is the requirement this decision exists for; a failure here fails acceptance |
| Single-ballot integrity support (CR-6, FR-19) | 20 | 3 | 5 | 4 | 4 | The requirement must still be met; the chosen option makes it one step deep, A1 makes it easy |
| Testability and evidence (TST-35, TST-36, TST-19) | 15 | 4 | 5 | 4 | 2 | The specification requires the correlation check; A3 cannot be demonstrated in the delivered suite |
| Personal-data minimality (CR-12) | 10 | 4 | 1 | 1 | 4 | The account reference is personal data on the ballot; the chosen option stores none |
| Cost inside this delivery round | 15 | 3 | 5 | 4 | 1 | The schedule is fixed; A3 needs expertise and an actor the requirements do not have |

**Weighted totals:** chosen 4.05; A1 3.00; A2 2.90; A3 3.25.

**Basis of the scores.** *Unlinkability:* chosen 5 because no pairing, time or sequence value exists in either record (items 1–4); A1 1 because every ballot carries its account; A2 2 because the equal token pairs the records even though it does not reveal the account; A3 4 because raw storage access by the operator still exists, and the customer excluded the verifiability that would change that. *Single-ballot:* chosen 3 because the guard is one transaction with no independent runtime second line (ADR-2); A1 5 and A2 4 because a value on the ballot can be checked directly; A3 4 because credentials are still needed for the duplicate rule. *Testability:* chosen 4 because TST-35 and TST-36 inspect defined records; A1 5 and A2 4 because a pairing is easy to see; A3 2 because cryptographic verification is out of scope and cannot be evidenced. *Minimality:* chosen 4 because no account value is stored; A1 1 and A2 1 because the ballot carries account-derived data; A3 4 because credentials are pseudonymous but still carried. *Cost:* chosen 3 because it needs the atomic step and two inspection tests; A1 5 because it is the cheapest to build; A2 4 because the keyed derivation is small; A3 1 because it is far beyond the round.

## Decision

**A recorded ballot carries the voting form, the option and a random nonce and nothing else; the who-voted record carries the voting form and the account and nothing else; neither record carries a time, a sequence or a shared value, and the two are written in one transaction.** That is the whole mechanism. CR-13's strict reading is met at the stored records, and the cost CR-13 names is accepted and tested through ADR-2 and TST-19.

## What the rejected alternatives do better

- **A1 does the duplicate guard better.** With the account on the ballot, the single-ballot rule can be enforced and verified from the ballots themselves; the refusal could not be lost by a bug in one transaction, and an inspector could show that exactly one ballot exists per account. The chosen design gives that up.
- **A2 keeps the raw account out of the ballot while still allowing a match.** Its one-way token is a smaller disclosure than A1's account reference; the chosen design still wins because the property CR-13 tests is matching, not reading.
- **A3 does better against the operator.** It is the only option that addresses raw storage access and a malicious operator with database access; the chosen design explicitly does not (NE-4). It is out of scope, and this record says so rather than pretending the chosen option is stronger than it is.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **A second ballot from the same account is accepted on one voting form in TST-19, TST-18, or any acceptance run.** This is the condition CR-13 itself names, and it means ADR-2's one step is not holding.
2. **TST-36's correlation check finds a value, a derived value, a sequence value or a time value that pairs a recorded ballot with a who-voted record or with an account.**
3. **Any accepted design change makes a recorded ballot or a who-voted record carry a time, a sequence, an account reference or an account-derived value.**

On any of these, the fallback is A1 — a per-voting-form account reference on the ballot — restored with the customer's agreement, because it restores the duplicate protection at the cost CR-13 accepted. A regret ("we wish this had been simpler") is not a reversal condition; a failed TST-19 or TST-36 is.

## Consequences

### What becomes easier

- The system's stored records are honest under inspection: the requirement can be demonstrated by looking at the records rather than by trusting a claim.
- Counts have exactly one source (recorded ballots), so FR-5's "no count that is not made from the recorded ballots" is structurally true.
- No future screen or report can accidentally show how a named account voted, because no data path can join the two records.

### What becomes harder

- The duplicate guard has one enforcement point and no independent runtime second line; every review of the balloting module must check it (ADR-2, ES-1).
- No dispute, audit or voter-support question can be answered about a specific account's ballot; support answers must say the system cannot know.
- No voting timeline exists; administrative reporting on voting progress is limited to the live count.

### Accepted risks

- **The duplicate guard is one step deep.** If that step is wrong, a second ballot can be accepted and the records cannot prove it afterwards. Plain consequence: the single-ballot rule rests on one transactional commit, and TST-19 is the evidence that it holds. Reported to `ca` for the customer; CR-13 already records the cost.
- **The operator with raw storage access may still infer timing.** The stored records do not pair; the storage engine's journals and file artefacts are outside the record and are not controlled by the delivered code. Plain consequence: the guarantee is about the system's stored records, which is what the requirement and its test can inspect (NE-4). Reported to `ca`.
- **Small-electorate inference.** If only one ballot exists on a voting form, its pairing with the one voting account is visible by elimination, and an administrator watching the live count can correlate an entry with a voter. Plain consequence: the system cannot promise that no one who is watching can guess; it promises that the stored records do not pair. Reported to `ca`.
- **No receipt, no dispute evidence, no correction of a wrong ballot.** Nothing in the requirements asks for them, and the accepted risk is that a voter who mis-selects has no route to change the record (no operation on an individual recorded ballot exists; `docs/02-specification.md` §6.4). Reported to `ca`.
