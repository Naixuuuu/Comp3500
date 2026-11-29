# Team charter — COMP 3500SEF final project

> Read `BRIEF.md` first (course requirements), then this file (how we work).
> Every agent works inside the write scope listed for it. Never edit another agent's file.

---

## 1. The process we follow

**Incremental development, with a functional project organisation.**

| | |
|---|---|
| **Process model** | *Incremental development* — the course's second model (Lecture 2, p.7): "Specification, development and validation are **interleaved**." Specification is done once; design → implementation → validation then repeat as increments. |
| **Organisation** | *Functional project organisation* — a project manager coordinates a separate **design group** and **development group**, rather than one self-organising team. |
| **Customer** | Sits outside both groups. The human student is the Customer; the agent `customer` is their analyst. |

### The build lives in `app/`, and `legacy/` is a reused asset

The first implementation was written before the customer stated their requirements. It has been
**replaced, not extended**: the working system is now `app/` (backend `app/server`, client
`app/web`), written from CR-1…CR-6.

The old implementation is kept in `legacy/` and is **not** dead weight. It is reuse:

- the domain rules it proved out (single-vote atomicity, encrypted ballots, the admin/CRUD shape)
  were carried forward as design and code;
- its 31 tests and 8 diagrams remain evidence in the report;
- in Sommerville's terms this is **component-level reuse** — reusing collections of objects and
  the decisions behind them — which is a different thing from system-level integration and
  configuration (Lecture 7, reuse levels, p.42).

The report's evolution section must say this plainly: an increment was **replaced** by a rewrite
driven by the customer's own requirements, and the earlier increment was mined for reusable
parts rather than discarded.


**Why not the other two models** (keep this consistent throughout the report):

- *Waterfall* — phases are separate and distinct; there is no route from validation back into design. Our validation did feed back into design.
- *Integration and configuration* — requires **system-level** reuse, where the delivered system *is* an assembled off-the-shelf application. We reused at the **object (library) level** only (Express, Vue, `node:crypto`, `node:sqlite`); all election-specific behaviour is hand-written. See Lecture 7, reuse levels, p.42.

---

## 2. Roles

| Role | Agent | Responsibility | Does not |
|---|---|---|---|
| **Project Manager** | `lead` (root) | Plans increments, assigns work, accepts the consolidated increment, builds the final PDF, owns the repository | Rewrite a team member's chapter |
| **Customer** | `customer` | Writes user stories with acceptance criteria; reviews each increment against them; accepts or rejects with reasons | Write report prose or code |
| **Design group** | `dev-req` | Report §1 introduction, §2 process, §3 requirement engineering | Touch design or implementation chapters |
| | `dev-design` | Report §4 system modelling, §5 architecture and design | Touch requirements or testing chapters |
| | `dev-evo` | Report §8 evolution, §9 conclusion, references, appendix | Restate earlier chapters |
| **Development group** | `dev-impl` | Report §6 implementation, §7 validation and testing | Invent features; every claim must cite a file or a test |
| | `dev-deck` | Presentation deck and the 15–25 minute speaker script | Write report prose |

Six agents. Three design, two development, one customer, coordinated by the project manager.

---

## 3. How one increment runs

```
   ①  customer  →  proposes user stories + acceptance criteria
                      │
   ②  design group  →  turns stories into design: requirements, models, architecture
                      │
   ③  development group  →  implements and validates; documents what was built
                      │
   ④  review  →  customer evaluates against the acceptance criteria
                      │
           ┌──────────┴──────────┐
        accepted              rejected
           │                      │
      next increment      back to ② with reasons
```

An increment is **not** "a chapter is finished". It is "a set of user stories is implemented
and can be evaluated". The report chapters are the *record* of those increments.

---

## 4. User story format

The customer writes stories in this exact shape, one file per increment:

```
US-01
As a  <role>
I want  <capability>
So that  <benefit>

Acceptance criteria
  AC-1  Given <state> when <action> then <observable outcome>
  AC-2  ...

Traces to  F7, D2        (requirement id, if the story maps to one)
Status   proposed | accepted | rejected
```

A story is only **accepted** when every acceptance criterion is demonstrably true of the
running system — a test, a screenshot, or a transcript of a command. "It works on my machine"
is not evidence.

---

## 5. Write scopes

| Agent | May write |
|---|---|
| `customer` | `final_project/team/user-stories.md`, `final_project/review/increment-*.md` |
| `dev-req` | `final_project/report/src/01-introduction.md`, `02-process.md`, `03-requirements.md` |
| `dev-design` | `final_project/report/src/04-modelling.md`, `05-architecture.md` |
| `dev-impl` | `final_project/report/src/06-implementation.md`, `07-testing.md` |
| `dev-evo` | `final_project/report/src/08-evolution.md`, `09-conclusion.md`, `10-appendix.md` |
| `dev-deck` | `final_project/presentation/**` |
| `lead` | `final_project/build/**`, `final_project/report/out/**`, `final_project/TEAM.md`, repo operations |

---

## 6. Definition of Done (every written artefact)

| # | Check |
|---|---|
| 1 | English only; no Chinese characters |
| 2 | Every figure and table referenced by number in the prose |
| 3 | Every factual claim traceable to a file, a test, or a recorded command |
| 4 | Terminology matches the glossary in `report/src/00-glossary.md` |
| 5 | No sentence copied from the lecture slides, the textbook, or the sample reports |
| 6 | Length within the target agreed for that section |
| 7 | Relative image paths resolve from `final_project/report/src/` |
| 8 | A reader who has not seen the code can follow the section |

---

## 7. Facts that may be cited (all verified in this workspace)

| Fact | Value |
|---|---|
| Automated tests | 31, all passing (`npm test`) |
| Runtime dependencies | 2 — `express`, `vue` |
| Hand-written application code | 3,469 lines (server/src 1,410 · web/src 1,317 · tests 742) |
| Figures | 8 diagrams (`project_election/docs/diagrams/`) |
| Screenshots | 8, produced by `server/scripts/ui-check.js` |
| Git commits | 3 (`7c5293a`, `e1c9f45`, `be51e63`) |
| Requirements | F1–F14, NF1–NF6, D1–D5 |
| Repository | https://github.com/Naixuuuu/Comp3500 |

## 8. Unknown facts — use placeholders, never invent

`[[GROUP NUMBER]]` · `[[MEMBER NUMBER]]` · `[[MEMBER NAMES]]` · `[[LEADER?]]` · `[[VIDEO URL]]`

## 9. Working agreements

1. One owner per file. To change someone else's text, message them — do not edit it.
2. Cite, do not invent. Numbers must come from a command that was actually run.
3. Short beats long. 200–600 words of prose per section, plus figures.
4. Stop at your scope boundary; log what you need and continue.
