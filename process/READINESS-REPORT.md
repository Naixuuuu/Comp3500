# Readiness report

**Generated:** 30 November 2026 · commit `a8bf0e9` · 13 commits · working tree clean
**Question this answers:** is the project genuinely reset and ready to start, or does something from
the first attempt still linger?

Every claim below was checked by a command, not remembered. The commands are quoted so the check can
be repeated.

---

## 1. The old implementation is gone from the working tree

| Path | Expected | Verified |
|---|---|---|
| `app/` (the rebuilt system) | absent | `Test-Path app` → False |
| `legacy/` (the first implementation) | absent | `Test-Path legacy` → False |
| `final_project/` (report, rounds, agent records) | absent | `Test-Path final_project` → False |
| `docs/01-requirements.md` (old specification) | absent | False |
| source files under `src/` | **0** | `git ls-files` filtered to `^src/` → 0 |

Empty directories exist under `src/` (created as scaffolding). Git does not track them, and they
contain no files, so `src/` contributes nothing yet.

## 2. Nothing was destroyed; the archive is one command away

```
$ git tag -l
attempt-1-baseline
$ git rev-list -n 1 attempt-1-baseline
b78e5b4
```

The tag is pushed to GitHub, so it survives losing this machine. To restore any part of the first
attempt:

```
git show attempt-1-baseline:docs/01-requirements.md
git checkout attempt-1-baseline -- <path>
```

**But**: restoring it is a retreat from the documented decision. The archive is there to be *cited*
and, if necessary, inspected — not to be merged back. The decision to discard it is recorded in
`01-journal.md` entry 000 with its reasons.

## 3. What exists now

| Area | Contents | Tracked |
|---|---|---|
| `process/` | charter, journal, lessons, metrics plan, control design, 10 prompt files, log convention, ADR template | 12 documents + 9 prompts |
| `process/build/` | the two generators that produce the PDFs and the chart | 2 scripts |
| `process/*.pdf`, `*.png` | the process note and the organisation chart | 3 artefacts |
| `docs/` | the customer's frozen statement only | 1 |
| `contract/` | specification negotiation and contract terms (supplementary, not gate artefacts) | 2 |
| `src/`, `tests/`, `review/`, `presentation/` | **empty** | 0 |

28 tracked files in total. Repository root contains `contract docs presentation process review src`
plus `.gitignore` and `README.md`.

## 4. Agents

| Agent | Status | Disposition |
|---|---|---|
| `customer` | inactive | **retired** — its role was replaced by `ca` in the new charter |
| `dev-req`, `dev-design`, `dev-evo`, `dev-ux` | inactive | **retired** — the old design group |
| `peer-reviewer` | inactive | **retired** — the new charter gives review preparation to the `reviewer` role |
| `ca-req` | **running** | active — writing `docs/01-requirements.md` and `docs/00-glossary.md` |
| two `Astra …` agents | inactive | unrelated to this project; ignored |

Note on naming: the charter names the roles `ca`, `dg-req`, `dg-design`, `dg-ux`, `dv-impl`,
`dv-verify`, `dv-deck`, `reviewer`. The running agent is called `ca-req` because the name `ca` was
already taken by a retired agent; it performs the `ca` role and writes to `process/logs/ca/log.md`.
The prompt is `process/prompts/ca.md` — the file, not the agent name, defines the role.

**Retired agents wrote real files before being retired.** Their output is on disk and committed:
- `contract/01-specification-negotiation.md` and `02-contract-terms.md` — a customer-side analysis
  that identifies **16 open points**, of which **5 the customer decided** and **11 remain team defaults**;
  and ten terms the customer should not sign without understanding.
- `process/logs/ca/log.md` — session entries from both the retired and the current session. The
  current agent appends rather than overwrites.

These are kept, not deleted: they are evidence of the process, and the 11 defaults are a real
unresolved item that the customer must answer.

## 5. What is deliberately **not** done

This is the point of the reset. In order:

| Not done | Because |
|---|---|
| `docs/01-requirements.md` | being written now; the gate cannot pass without it |
| `docs/00-glossary.md` | same |
| specification, use cases, design, ADRs | the design group is not started — requirements are not frozen |
| any implementation code | comes after the design |
| the report, the deck, the logbook | come after the system |
| the control experiment | runs **last**, on a separate branch, by design |

## 6. Live problems, by severity

| # | Problem | Consequence | Owner |
|---|---|---|---|
| 1 | **11 design decisions are running on team defaults** that the customer never agreed | the report will describe requirements the customer did not actually make; the design group will build on assumptions | customer |
| 2 | **Deadline 8 December 2026, 23:59**; one file, no resubmission; report + 15–25 min video + logbook all still outstanding | roughly 8 days for requirements, design, build, test, documents, report, deck, video | everyone |
| 3 | The contract record cannot be signed until item 1 is resolved | no formal acceptance of scope | customer |
| 4 | Two agents existed before the process was defined and wrote files | minor: recorded, and the files are marked supplementary rather than gate artefacts | project manager — handled |

## 7. Ready state

| Check | Result |
|---|---|
| First attempt removed from the working tree | **yes**, verified path by path |
| Recoverable | **yes**, tag `attempt-1-baseline` = `b78e5b4`, pushed |
| Working tree clean | **yes** |
| Local and GitHub in sync | **yes**, both at `a8bf0e9` |
| Process defined before any code | **yes** — charter, prompts, metrics and control design all precede line one |
| Every agent has a prompt | **yes**, 9 role prompts in `process/prompts/` |
| Every agent has a log location | **yes**, `process/logs/<agent>/log.md`, convention in `process/logs/README.md` |
| Generators committed so artefacts are reproducible | **yes**, `process/build/` |
| Implementation code | **none — correct for this stage** |
| Blocked on | the customer's answers to the 11 defaults |

**Verdict: the reset is complete and verified; the project is ready to start, and is blocked only on
the customer, not on the team.**
