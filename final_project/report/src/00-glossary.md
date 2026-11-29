# Glossary

Canonical vocabulary for the whole report. Use the left-hand term **only**; do not drift to a
synonym. The customer's requirements are called **CR-n**, because they were stated in the
customer's own words and are not the same thing as the team's derived requirements.

> Superseded: an earlier version of this file used *election* / *candidate* and `F/NF/D`
> identifiers. That was the vocabulary of the first implementation (`legacy/`). The rebuilt
> system (`app/`) uses **form** / **option** throughout, and the customer's requirements are
> **CR-1…CR-6**. Do not use the old words for the current system.

| Term (use this) | Meaning | Do **not** write |
|---|---|---|
| **form** | One ballot the customer asked for: a title, a set of options, and a voting window. | election, poll, ballot (as a synonym for the form) |
| **option** | One choice on a form. | candidate, item, entry |
| **voter** | A person entitled to vote on a form. | user (say "user" only when describing accounts/roles in general), elector |
| **ballot** | The single recorded choice of one voter on one form. | vote (as a noun for the record), slip |
| **vote** | The act of submitting a ballot. | — (verb only) |
| **roll** | The set of people entitled on a *specific* form, and whether each has used that right. | register, voter list |
| **voting window** | The opening and closing instants of a form. | period, timeframe, duration |
| **phase** | One of exactly three: `not_started`, `open`, `ended`. Derived from the window, not stored. | state (reserve "status") |
| **status** | The administrative session of a form: `draft`, `open`, `closed`. | phase (they are different things) |
| **receipt** | The short code a voter receives after a ballot is accepted. | ticket, reference |
| **audit entry** | One append-only row in the audit trail. | log line, record |
| **tally** | The per-option count produced by decrypting ballots. | count, result set |
| **administrator** | The role that manages forms and sees live counts. | admin (in prose), site owner |
| **incremental development** | The process model used (Lecture 2, p.7). | iterative model, agile |
| **functional project organisation** | The team structure: a project manager coordinating separate design and development groups. | matrix organisation |
| **component-level reuse** | Reusing parts of our own earlier implementation in `legacy/` (Lecture 7, p.42). | integration and configuration |
| **increment** | One design → implement → validate → evaluate cycle. | iteration |

## Identifiers

| Prefix | Meaning | Where it comes from |
|---|---|---|
| **CR-1 … CR-6** | The customer's stated requirements | `rounds/round-01.md`, verbatim |
| `P-xx` | A derived requirement created by the team from a CR-n | §3 of the report |
| `D1 … D17` | Pure domain-rule tests in `app/server/test/domain.test.js` | that file |
| `A1 …`, `B1 …`, `F1 …` | API tests in `app/server/test/api.test.js`, grouped | that file |
| `C1 … C11` | SMS contract tests in `app/server/test/sms.contract.test.js` | that file |
| `US-xx` | Draft user stories written by the customer analyst | `team/user-stories.md` — **superseded**, do not cite as requirements |
| `[[…]]` | An unresolved placeholder | never ship one |

## Figures

The eight diagrams currently in `report/src/figures/` were drawn for the **first implementation**
and still carry its vocabulary (`fig2_usecase` says "Cast vote"; `fig5_class` says "Election",
"Candidate"). They are being regenerated for the new system.

**Until that regeneration is announced in `team/communications.md`, do not cite a figure by
number.** Refer to the subject instead: "the use case model", "the state machine", "the layered
view".

## Words to avoid

- "the system" when you mean a specific part — say *server*, *client*, or *domain layer*.
- "we implemented X" when X is planned — say *planned* and mark the evidence.
- Any number that was not produced by a command the project manager has recorded.
