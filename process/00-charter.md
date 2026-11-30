# 00 — Project charter

**Version 1.0 · adopted 30 November 2026**
This document is the agreement about *how* the work is done. It is written before any code exists,
and it is what the paper's methodology section describes. Changes to it are recorded in
`01-journal.md`, never silently edited.

---

## 1. The question the project also has to answer

The system is the deliverable for COMP 3500SEF. But the way it is built is itself the subject of a
paper: **does applying software-engineering discipline to AI-collaborative development produce a
measurably different result from handing the same requirements to a single agent in one request?**

That question constrains the process. If the answer is to mean anything, the process has to be
(a) planned before it is run, (b) observable while it runs, and (c) recorded independently of the
final claims. Three consequences:

- the measurement plan (`03-metrics.md`) is fixed **now**, not after the results are known;
- every prompt given to an agent is stored verbatim (`prompts/`), because a process that cannot be
  reproduced is an anecdote;
- defect and rework data are recorded **when they happen**, in the log of whoever found them, so
  they cannot be quietly tidied at the end.

## 2. Process model

**Incremental development** (Sommerville, Ch. 2, "Software processes", p.7):

> "Specification, development and validation are interleaved. May be plan-driven or agile."

Chosen because the requirements are fixed early — the customer stated them in one sitting — so the
plan-driven variant applies: specification is settled once, then design, implementation and
validation repeat as increments. This is **not** a waterfall: validation feeds back into design, and
a rejected increment returns to design rather than to code.

Why not the other two models the course names:

| Model | Why not |
|---|---|
| Waterfall | phases are separate and distinct; there is no route from validation back to design. Rejected increments do return to design. |
| Integration and configuration | requires **system-level** reuse — the delivered system *would be* an assembled off-the-shelf application. Reuse here is at the library level only. (Reuse levels: Ch. 7, p.42.) |

**Organisation: functional project organisation.** A project manager coordinates two groups with
different responsibilities (design, development), rather than one self-organising team. Roles are
fixed; the deliverable of each role is defined in §3.

## 3. Roles

The team is two-tiered: **people** own requirements and judgement, **agents** do the engineering
work. The split is the whole design — an agent cannot be a third-party reviewer of work that agents
produced, and a customer who cannot read code needs an advocate who can.

### Human tier

| Role | Holds | Decides |
|---|---|---|
| **Group Leader** | the group's elected leader | accepts or rejects each round on the evidence presented; **does not deal with the project manager directly** |
| **Customer** | a member of the group | what the system must do (the requirements); the verdict on every round; the single point of contact between group and delivery team |
| **Other group members** | the remaining members, wearing a **review hat** | the third-party review: does the artefact stand up to someone who was not in the room? |

### Agent tier

| Role | Agent | Delivers |
|---|---|---|
| **Customer's technical assistant** | `ca` | translates the customer's plain-language needs into a formal specification; challenges the delivery team's technical proposals; drafts the contract. Sits on the **customer's** side. |
| **Project manager** | `pm` | plans rounds, assigns work, runs the quality gate, assembles the submission. Reports to the customer. |
| **Design group** | `dg-req`, `dg-design`, `dg-ux` | specification, use cases, design (with alternatives), UX |
| **Development group** | `dv-impl`, `dv-verify` | implementation, automated tests, interface documentation |
| **Presentation** | `dv-deck` | slides and the 15–25 minute script |

Every agent is given a prompt from `prompts/`, and keeps a log in `logs/<agent>/log.md`.

## 4. Artefacts and the gate

Each round produces these, in this order. An artefact that does not exist is not assumed to exist.

| # | Artefact | Owner | Gate check |
|---|---|---|---|
| A1 | Requirements (`docs/01-requirements.md`) | customer, formalised by `ca` | every requirement testable; no solution pre-defined |
| A2 | Specification + use cases (`docs/02-…`) | `dg-req` | every requirement traces to a use case and an acceptance criterion |
| A3 | Design + alternatives (`docs/03-…`, `decisions/`) | `dg-design` | at least one decision recorded with **two** options and a named trade-off |
| A4 | UX design (`docs/04-ux.md`) | `dg-ux` | states conformance against a named standard, with computed evidence |
| A5 | Implementation (`src/`) | `dv-impl` | builds; no untested entry point added |
| A6 | Tests (`tests/`) | `dv-verify` | every acceptance criterion has a test, or is recorded as untested |
| A7 | Module and interface docs (`docs/05-…`) | `dv-impl` | every module has purpose, rationale, implementation, interface |
| A8 | Round report to the Group Leader | `pm` | demonstrates, does not assert |

**The gate is pass/fail per artefact, not an overall impression.** A round cannot close with a
failing artefact; it either gets fixed or is recorded as an accepted limitation with the customer's
agreement.

## 5. Traceability scheme

Every requirement carries an id from the moment it is stated, and the id is reused everywhere:

```
CR-n     requirement as the customer stated it        docs/01-requirements.md
FR-n     functional requirement derived from a CR-n    docs/02-specification.md
UC-n     use case that realises a FR-n                 docs/02-use-cases.md
ADR-n    design decision that satisfies a UC-n         decisions/ADR-n.md
TST-n    test that demonstrates a FR-n                 tests/
```

A requirement with no test is a finding, not a blank: it is listed in the round report under
"not evidenced".

## 6. Definition of Done

An artefact is done only when all eight hold:

1. written in English;
2. every claim traceable to a file, a test, or a recorded command;
3. every figure and table referenced by number in the prose;
4. terminology matches `docs/00-glossary.md`;
5. no sentence copied from the lecture slides, the textbook, or a sample report;
6. length within the agreed target;
7. internal links and image paths resolve;
8. **cold-read test** — someone who has not seen the code can follow it.

Numbers are only ever quoted from a command that was run, and the command is recorded beside them.

## 7. Prototype or increment?

Not the same thing, and mixing them up is one of the easiest ways to lose marks.

| | Prototype | Increment |
|---|---|---|
| purpose | find out what the requirement is | deliver a slice of the finished system |
| fate | may be thrown away | is kept and extended |
| judged by | did it teach us something? | does it meet its acceptance criteria? |

**Attempt 1 — the one archived as `attempt-1-baseline` — was a prototype.** It was built before the
requirements existed, and it was thrown away. What the current process builds are **increments**.

Each round still produces a **round report** for the Group Leader, because that is the artefact the
Group Leader receives — not because the build is a prototype.

## 8. Two-option design rule

For any decision that constrains the architecture, the design group must produce **two options** that
differ on a **named quality attribute**, plus a decision matrix with weighted criteria.

Three anti-theatre rules:

1. both options must be described at the same level of detail — no half-page option against a
   three-page one;
2. the matrix must show at least one criterion the **rejected** option wins;
3. the record must state **what would make us choose the other one** — a condition, not a vague
   regret.

The rule applies to architecturally significant decisions only. Applying it to every module would
double the design cost for no benefit, and would invite straw men.

## 9. What is not negotiable

- **No invented evidence.** A number in a document comes from a command in the same round.
- **No unresolved placeholders** in anything submitted. `[[…]]` blocks are tracked and must be
  resolved at the gate.
- **Reviewers are people.** The review role belongs to the group's members; agents prepare material
  for them and do not issue the verdict.
