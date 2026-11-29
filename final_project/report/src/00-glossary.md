# Glossary

Canonical terms for the whole report. Use the left-hand term **only** — do not drift to a
synonym. If a new term is needed, add it here first and tell the team.

| Term (use this) | Meaning in this report | Do **not** write |
|---|---|---|
| election | One contest with a title, a set of candidates, and a voting window | ballot (as a synonym), poll, vote (as a noun for the contest) |
| voter | A person entitled to vote in an election | user, elector, member of the public |
| ballot | The single recorded choice of one voter in one election | vote (as a noun for the record), slip |
| vote | The act of submitting a ballot | — (verb only) |
| voter roll | The set of people entitled to vote in a *specific* election, and whether each has used that right | electoral register, voter list, roll (alone) |
| voting window | The opening and closing date-times of an election | period, timeframe, duration |
| session | The administrative state of an election: `draft`, `open`, `closed` | voting period (that is the window) |
| receipt code | The short code returned to a voter after a ballot is accepted | receipt, ticket, reference (alone) |
| audit entry | One append-only row in the audit log | log line, record |
| tally | The per-candidate count produced by decrypting ballots | count, result set |
| incremental development | The process model used, per Lecture 2 p.7 | iterative model, agile |
| functional project organisation | The team structure used: a project manager coordinating separate design and development groups | matrix organisation, flat team |
| user story | A capability statement written by the customer with acceptance criteria | requirement (use the F/NF/D ids for those) |
| increment | One design → implement → validate → evaluate cycle | iteration (reserve "iteration" for the inner design loop) |
| acceptance criteria | The observable conditions that make a user story accepted | definition of done (that is for artefacts) |

## Identifiers

| Prefix | Meaning | Example |
|---|---|---|
| `F` | Functional requirement | F7 — atomic ballot write |
| `NF` | Non-functional requirement | NF2 — ciphertext at rest |
| `D` | Domain requirement | D2 — ballots ≤ voters marked as voted |
| `UC` | Use case | UC5 Cast vote |
| `T` | Automated test | T7b — unique index |
| `US` | User story | US-04 Cast a ballot |
| `AC` | Acceptance criterion | AC-04.2 |

## Figure numbering

Figures keep the numbers used in `project_election/docs/` so the repository and the report do
not disagree:

| File | Caption to use |
|---|---|
| `figures/fig1_context.png` | Figure 1 — Context model |
| `figures/fig2_usecase.png` | Figure 2 — Use case diagram |
| `figures/fig3_seq_cast_vote.png` | Figure 3 — Sequence diagram: cast vote |
| `figures/fig4_seq_authenticate.png` | Figure 4 — Sequence diagram: authenticate |
| `figures/fig5_class.png` | Figure 5 — Class diagram |
| `figures/fig6_state.png` | Figure 6 — State machine models |
| `figures/fig7_activity.png` | Figure 7 — Activity model: voting process |
| `figures/fig8_architecture.png` | Figure 8 — Layered architecture |
| `screenshots/01-login.png` … `08-new-election-vote.png` | Figure 9 … Figure 16, in filename order |

Screenshots are Figures 9–16: 9 login, 10 one-time password, 11 ballot, 12 receipt,
13 results, 14 audit log, 15 administration, 16 vote in a new election.

**Cover page placeholders** — leave them visibly unresolved:
`[[GROUP NUMBER]]`, `[[MEMBER NUMBER]]`, `[[MEMBER NAMES]]`, `[[LEADER?]]`, `[[VIDEO URL]]`
