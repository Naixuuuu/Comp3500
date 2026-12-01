# Document index — what every document is for

**For the Group Leader.** This is the whole repository's paperwork, one line each: **what the document is for**, **who it is
for**, and **what state it is in**. Every file listed here is committed to the repository and pushed; the list was taken
from `git ls-files`, not from memory.

**Version `v1.0.0`**, accepted by the Customer on 2 December 2026.

Three labels are used throughout:

- **DELIVERABLE** — part of what was contracted; the Customer's acceptance covers it.
- **RECORD** — what happened and when. **Never edited to match later understanding**; a record that is updated stops being one.
- **EVIDENCE** — produced by running something: tests, measurements, screenshots. Reproducible from the repository.

---

## 1. Start here — four files

| file | what it is for | reader |
|---|---|---|
| **`README.md`** | **the front door**: what the system is, how to install and run it in four commands, what is in the repository, the known limitations with their effect on a person | anyone who opens the repository, including the Group Leader |
| **`BRIEF.md`** | the course's submission rules, restated: deadline, one file, no resubmission, the video, the report areas — **the thing everything else is measured against** | the group |
| **`VERSIONS.md`** | the version policy: SemVer, what `-alpha` / `-beta` / `-rc` mean here, and **why `1.0.0` only appears when a round is accepted** | the group and the Group Leader |
| **`docs/11-document-consistency.md`** | **the audit of all other documents**: every number checked against the code by command, ten stale claims found and corrected, one real defect found in the code by counting | the Group Leader, before reading anything else |

---

## 2. The contract and the requirements (`DELIVERABLE`)

| file | what it is for |
|---|---|
| **`contract/01-specification-negotiation.md`** | how the requirements were negotiated: what was asked, what was clarified, what was refused, in what order |
| **`contract/02-contract-terms.md`** | **the terms**: scope, the change procedure (§5), the acceptance procedure (§4), **the acceptance record itself (§8, 2 December 2026)** |
| **`docs/00-customer-statement.md`** | the Customer's own words, **verbatim and frozen** — the origin of every requirement |
| **`docs/01-requirements.md`** | **the requirements of record**: 15 counted requirements (`M1 = 15`), each with a testable criterion, each naming the journal entry that settled it; `M3 = 3` requirement-level changes; the out-of-scope list with two items withdrawn |
| **`docs/00-glossary.md`** | every product and process term defined once; a term used elsewhere and undefined here is a defect in this document |

**Why two requirement documents.** `00` is what the Customer said; `01` is what the Customer decided. They are kept apart so
that a later change can be told from the original wish.

---

## 3. The design documents (`DELIVERABLE`)

These are what the delivery team builds against. **Each decision records the alternative it rejected and a checkable
condition for revisiting it** — a single option, but never an unexamined one.

| file | what it is for |
|---|---|
| **`docs/02-specification.md`** | the specification: **36 functional requirements**, 73 acceptance criteria, 5 non-functional requirements, 5 constraints, **and the 17 refusal codes** the system may answer with |
| **`docs/03-use-cases.md`** | **13 use cases** with actors, preconditions, main and alternate flows, and exception flows — the behavioural view |
| **`docs/04-architecture.md`** | **the settled architecture**: eight parts, the permitted import edges between them, the operation catalogue, the ordered refusal lists, the accepted limitations `T-2` / `T-17` / `T-19` |
| **`docs/05-data-model.md`** | **11 tables**, what each holds, and — more importantly — **what is deliberately not stored** (no ballot-to-account link) |
| **`docs/06-system-specification.md`** | the system as contracted, at the level the Customer signs: scope, counts, interfaces, and what acceptance covers |
| **`docs/07-software-specification.md`** | the software as built, for a reader who will maintain it: operations, the seventeen refusal codes, configuration |
| **`docs/07-modules.md`** | module by module: what each part owns, what it may import, and the delivered-status table |
| **`docs/08-api.md`** | **the interface contract**: 19 operations, their requests, responses, statuses, ordered refusals, and the client's 11 routes |
| **`docs/10-ux-design.md`** | **the interface design**: 11 screens, the flows, the visual design (type scale, spacing, colour roles), the honesty statements, and **the 33-check accessibility measurement** |

### The three design iterations — `RECORD`

| file | what it is for |
|---|---|
| **`docs/04-architecture-pass1.md`** | the first architecture, **kept as it was written** |
| **`docs/04-architecture-pass2-critique.md`** | **the criticism of pass 1** — what was wrong, and why |
| **`docs/04-architecture-pass2.md`** | the second architecture, written after that criticism |
| **`docs/04-architecture.md`** | the third and settled one |

**These three are the evidence that the design phase iterated rather than being typed once.** They are deliberately
**not** updated when the settled design changes: they say "fourteen requirements" where that is what was true at the time.

### The figures

| file | what it is for |
|---|---|
| **`docs/diagrams/fig1` … `fig9`** | nine diagrams: context, use case, two sequence diagrams (cast, sign-in), class, state, activity, the layered architecture, the entity relationship |
| **`docs/diagrams/All-Figures.pdf`** | all nine in one file for printing or a slide |

Generated by `process/build/build_diagrams.py`, not drawn by hand — so they cannot drift from the documents silently.

---

## 4. The decision records (`DELIVERABLE`)

**`decisions/ADR-001.md` … `ADR-013.md`** — thirteen architecture decision records. Each one holds: the decision, **the
alternative that was rejected and why**, the consequences, and **a reversal condition that can be checked** — the thing that
would make the decision wrong.

The ones a reviewer is most likely to want:

| ADR | decision |
|---|---|
| **`ADR-003`** | the single-ballot rule is decided by the **insert's unique rejection**, not by a pre-read |
| **`ADR-004`** | **a recorded ballot is not linkable to the account** — and the accepted limitation `T-2` |
| **`ADR-006`** | refusals are **values, not exceptions**, minted by one capability and verified at the edge |
| **`ADR-010`** | sign-in state: no timer, one session per browser — **amended in place when sign-out was added** |
| **`ADR-011`** | the phone number: canonical form, and **Amendment 2** for the country-code selector |
| **`ADR-013`** | **the text-message provider token is stored** — the accepted limitation `T-19`, with its reversal condition |

---

## 5. The verification record (`EVIDENCE`)

| file | what it is for |
|---|---|
| **`docs/09-verification.md`** | **what was verified, how, and with what evidence**: the traceability chain, the check results, the **33-check accessibility measurement**, the findings that were fixed, and **what is explicitly not measured** |
| **`tests/`** | **200 automated tests**: unit, acceptance (72 criteria), boundary checks, browser measurements |
| **`tests/checks/negative-runs/`** | **the recorded proof that the checks can fail**: five deliberate violations injected, each caught, each restored — *a check never observed to fail is not evidence* |
| **`tests/browser/evidence/a11y-report.json`** | the accessibility measurement's raw output, including the three findings that remain |
| **`process/review/screens-*/`** | **screenshots of every delivered version**, including the ones that show a defect (`screens-v0.6.0-beta.3/` shows flags rendering as the letters `HK`) |
| **`process/review/test-points-*.pdf`** | the simple test guides handed to the reviewers for each round |

---

## 6. The process record (`RECORD`)

**This is what the paper is written from.** None of it is edited afterwards.

| file | what it is for |
|---|---|
| **`process/00-charter.md`** | the organisation, the roles, the artefacts each role hands over, the gate, and **the single-option design rule (§8)** |
| **`process/03-metrics.md`** | **the fixed measures**: M1–M13 and D1–D6, defined before the work so they could not be chosen afterwards |
| **`process/01-journal.md`** | **the running record**, append-only: 49 entries covering every decision, every customer exchange, every defect found and by whom, **including the mistakes** |
| **`process/change-requests.md`** | **43 customer change requests** (`CR-D1` … `CR-D42`), each with the Customer's own words, the size, what it touches, and the ruling |
| **`process/05-parallelism.md`** | **when several agents could work at once, and the three conditions that made it safe** (disjoint write scopes, no guessing upstream, disagreements detectable at a gate) |
| **`process/02-lessons-from-attempt-1.md`** | what the archived first attempt supports as evidence and what it does not |
| **`process/READINESS-REPORT.md`** | the pre-delivery readiness assessment |
| **`process/contract-review.md`** | the review of the contract terms against the requirements |
| **`process/rounds/round-02.md`** | **the round report** handed to the Group Leader: what works, the numbers, what review found, what does not work, and the requested verdict |
| **`process/design-phase/`** | the design phase's output **in Chinese and English side by side** (`01-architecture`, `02-data-model`, `03-decisions`), plus its record |
| **`process/prompts/`** | **the brief given to each agent role** — so a reader can see what each agent was actually asked to do |
| **`process/logs/`** | each agent role's own log: what it did, what it found, what it could not do |
| **`process/04-control-experiment.md`** | **the frozen input for the comparison condition** — the same requirements, one agent, one request — used by the paper, not by this delivery |

### The organisation and the process, drawn

| file | what it is for |
|---|---|
| **`process/Organisation-Chart.pdf`** (and `.png`) | **who decides what**: the two tiers, the eight roles, the artefacts handed between them, and the one channel that is deliberately cut |
| **`process/How-We-Build-It.pdf`** | four pages: the round, who does what, what a round must produce, and why the design phase iterates three times |

---

## 7. How to read this in ten minutes

1. **`README.md`** — what the thing is, and that it runs.
2. **`docs/11-document-consistency.md`** — what has been checked, and what was wrong before it was checked.
3. **`docs/01-requirements.md` §1** — the counts, and what "frozen" means here.
4. **`contract/02-contract-terms.md` §8** — the acceptance, and **what acceptance does not do**.
5. **`docs/09-verification.md` §8** — the accessibility measurement, including the three findings that remain.
6. **`process/01-journal.md`, entries 013–049** — the rounds, the customer's decisions, and the defects found by whom.
7. **`process/Organisation-Chart.pdf`** — one page, and it explains why the work is arranged the way it is.

---

## 8. What is *not* in this list, on purpose

- **`src/` and `tests/`** are code, not paperwork; `README.md` says where they are and how to run them.
- **`_build/`** is untracked local output (generated PDFs, screenshots from a run). Nothing in a delivered document depends
  on it.
- **`evidence/`** at the repository root holds three stray probe screenshots from a debugging session; they are not cited by
  any document, and they are listed here rather than quietly deleted so the Group Leader knows they exist.
- **`presentation/`** is empty until the 15–25 minute deck is built.
