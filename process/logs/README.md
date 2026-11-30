# Agent logs

Every agent keeps a log at `logs/<agent>/log.md`. Append-only. One entry per working session.

## Why these are in the repository

The paper's claim is not that the agents were good; it is that the *process* made their output
checkable. That claim needs primary data: what each agent was asked, what it produced, what it
escalated, what it got wrong. A log written at the end of the project is a reconstruction, and the
previous attempt already demonstrated how plausible a reconstruction can look.

## Format

```
## YYYY-MM-DD — <session summary>

**Delivered:** files produced, with word or line counts taken from a command
**Measured:** any number recorded, with the command that produced it (M-ids from 03-metrics.md)
**Escalated:** what was pushed to another role and why
**Found:** defects, ambiguities, contradictions — with the phase they were found in (M6)
**Not done / blocked:** anything left, and the exact reason
```

## Rules

- **Append, never edit.** A correction is a new entry that supersedes the old one.
- **Record the bad news.** A log with no "found" or "blocked" section is a log that is not being kept
  honestly, and the reviewer will treat it as evidence of that.
- **Numbers carry their command.** `62 tests` without `node --test` beside it is a claim, not a
  measurement. This was a repeated failure in the previous attempt.
- **Dates are real.** If an entry is written after the fact, say so in the entry.

## Directory convention

```
logs/
├── ca/log.md
├── pm/log.md
├── dg-req/log.md
├── dg-design/log.md
├── dg-ux/log.md
├── dv-impl/log.md
├── dv-verify/log.md
├── dv-deck/log.md
└── reviewer/log.md
```
