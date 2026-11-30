# Log — `pm` (project manager)

Append-only. See `../README.md` for the format.

## 2026-11-30 — round 0: process established

**Delivered:** `process/00-charter.md` (with §8 amended), `01-journal.md`, `02-lessons-from-attempt-1.md`,
`03-metrics.md`, `04-control-experiment.md`, nine role prompts, the ADR template, the log convention,
`docs/00-customer-statement.md`, and `process/How-We-Build-It.pdf`.

**Measured:**
- Customer statement frozen. SHA-256 of `docs/00-customer-statement.md`:
  `14E8999AB834D2415B41A58553E9B91DF2498755B4456D72DD8453040F67B99B`
  Command: `Get-FileHash docs/00-customer-statement.md -Algorithm SHA256`
- Requirements stated by the customer (M1): **6** in batch 1, plus **5** amendments in batch 2, of
  which **1** withdraws an earlier one. So 10 requirements of record, effective 10.
- Implementation code in the repository: **0 lines**. This is the state the process is supposed to
  start from, and it is recorded because the previous attempt started the other way round.

**Escalated:** nothing. The two open decisions (single design option, control condition last) were
settled by the customer before the process started and are recorded as journal entry 004.

**Found:** nothing yet. Round 0 produces no system.

**Not done / blocked:** the requirements have not been formalised. That is `ca`'s first deliverable.

**Reuse position.** The archived attempt is reused at the *abstraction level* only: knowledge, not
code. Cross-references to `attempt-1-baseline` are recorded in `02-lessons-from-attempt-1.md`.
## 2026-11-30 — contract review before signature

**Delivered:** process/contract-review.md (the delivering party's review) and BRIEF.md restored.

**Measured:** contract 44 KB, 544 lines; zero placeholders in contract/ and docs/;
BRIEF.md was cited 8 times and did not exist — now restored.

**Found:**
- F1 BLOCKING, fixed: BRIEF.md was cited 8 times across the contract, including the final-acceptance
  clause that fixes the 8 December deadline, and had been deleted with inal_project/ in the restart.
  A dependency invisible until someone read the contract.
- F2 advisory: charter A1–A8 and contract §4.2 list the same artefacts with different numbering.
- F3 advisory: §6.1 item 5 (browser evidence produced by a script that asserts the effect) is a real
  work commitment, not a formality.

**Escalated:** three conditions of signing — the schedule must be reviewed at every gate (C1); the
customer's four group facts are needed before report assembly, not at the deadline (C2); the signature
block must show two distinct parties (C3).

**Not done / blocked:** signature is the customer's act, not mine. The design group does not start until
the contract is signed.