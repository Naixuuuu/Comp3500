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
