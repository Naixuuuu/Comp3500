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

## 2. The organisation

The chart is `final_project/Org-Chart.pdf`. Solid boxes are people; dashed boxes are agents.

```
                         GROUP LEADER  (human)
                        ╱                      ╲
          CUSTOMER (human, you)          OTHER GROUP MEMBERS (humans)
            │        ⇄                     third-party review — a role,
            │  TECHNICAL ASSISTANT (agent) not a post
            │  specification · contract
            ▼
        PROJECT MANAGER (agent)  — reports to the Customer
            │
    ┌───────┴────────┐
 DESIGN GROUP   DEVELOPMENT GROUP
```

| Role | Who | Responsibility |
|---|---|---|
| **Group Leader** | human, the group's elected leader | Receives each round's report and gives the verdict. **Does not deal with the Project Manager.** |
| **Customer** | human, you | States the requirements (CR-1…CR-6), judges each round, and is the **single point of contact** between the group and the delivery team. |
| **Customer's Technical Assistant** | `customer` (agent) | On the customer's side, not the supplier's. Helps settle the **software specification and the contract**: checks the team's technical proposals, translates them into consequences the customer can judge, and argues for the customer. Never decides. |
| **Other Group Members** | humans, **the same people who form the group** | Take on the **third-party review role** — a hat, not a separate office. They read each round cold and report findings to the Group Leader. |
| *(review preparation)* | `peer-reviewer` (agent) | Not a reviewer. Prepares candidate findings with pointers and the commands that settle each one, so the human reviewers work fast and are not handed a tidy story. |
| **Project Manager** | `lead` (agent) | Plans the rounds, assigns work, assembles the submission, builds the PDF, owns the repository. **Reports to the Customer.** |

### Three rules the organisation exists to enforce

1. **The Group Leader and the Project Manager never communicate.** Everything passes through the
   Customer. This is deliberate: it keeps a single accountable interface, and it is what stops the
   delivery team from negotiating scope directly with the group.
2. **The reviewers are group members, not agents.** The authors of the work are the agents, so an
   agent reviewing them would not be independent. The review is a role that the group's own members
   take on — the *role* is third-party, not the person.
3. **The customer's technical assistant is on the customer's side.** If the same side both proposes
   a technology and approves it, the approval is worth nothing. The assistant's job is to make the
   team justify its choices, not to endorse them.

### The two groups

| Role | Agent | Responsibility | Does not |
|---|---|---|---|
| **Design group** | `dev-req` | §1–§3, plus the software specification and use case model | Touch implementation code |
| | `dev-design` | §4–§5, plus the module design and interface documentation | Touch requirements |
| | `dev-evo` | §6–§7 (evolution, conclusion) | Restate earlier chapters |
| | `dev-ux` | The UX design document and its compliance evidence | Change the visual style without a stated principle |
| **Development group** | `dev-impl` | §6 implementation, §7 validation and testing | Invent features; every claim cites a file or a test |
| | `dev-deck` | Presentation deck and the 15–25 minute speaker script | Write report prose |

Seven agents: one customer analyst, one third-party reviewer, three design, two development,
coordinated by the project manager.

---

## 3. Prototype or increment? — the distinction the report must keep

These are **not** the same thing, and conflating them is one of the easiest ways to lose marks.

| | **Prototype** | **Increment** |
|---|---|---|
| Purpose | to find out what the requirement actually is | to deliver a slice of the finished system |
| Fate | may be **thrown away**, and often is | is **kept** and extended |
| Course reference | requirements engineering — prototyping for elicitation | Lecture 2, p.7 — "specification, development and validation are interleaved" |
| Judge it by | did it teach us something? | does it satisfy its acceptance criteria? |

**What actually happened here**

| Round | Output | Correct name | Why |
|---|---|---|---|
| Round 1 | the first implementation (`legacy/`) | **evolutionary prototype** | built before the customer's requirements existed, in order to find out what the problem was; it was then **replaced**, and only its reusable parts survived |
| Round 2 | `app/server` | **increment 1** | implements CR-1…CR-6; kept and extended |
| Round 3 | `app/web` + account provisioning | **increment 2** | extends increment 1 with the client and the missing capability |

So: **only Round 1's output is a prototype.** Rounds 2 and 3 are increments. The report must say
this plainly, and it is a *stronger* story than claiming four prototypes, because it shows the team
knowing when to stop exploring and start delivering.

**But every round still needs a demonstration for the Group Leader.** That is a real requirement of
the group's process, and it is satisfied by a **prototype report**: a short document with the round's
working build, what changed, what it demonstrates, and what is not done. It is called a prototype
report because that is what the Group Leader receives — not because the artefact is a prototype.
Template: `rounds/DEMO-REPORT-TEMPLATE.md`.

---

## 4. How one round runs

```
   ①  customer  →  states requirements / judges the last round
                      │
   ②  design group  →  specification, use cases, models, UX, module design
                      │
   ③  development group  →  implements and validates; documents what was built
                      │
   ④  customer judges against the acceptance criteria
                      │
   ⑤  PROTOYPE REPORT to the Group Leader, and third-party review by the Other Group Leader
                      │
           ┌──────────┴──────────┐
        accepted              rejected
           │                      │
      next increment      back to ② with reasons
```

An increment is **not** "a chapter is finished". It is "a set of requirements is implemented and
can be demonstrated". The report chapters are the *record* of those increments.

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
