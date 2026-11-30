# 05 — Parallelism: what may run at once, what may not, and why

**This document is written for the paper.** It records the dependency reasoning that governs how many
agents work at the same time, and it accumulates the observed record as the build proceeds. It is not a
plan produced after the fact: the rules below were stated before the first parallel round was started.

---

## 1. Why parallelism is a process question and not a speed dial

Running every agent at once is the obvious way to use a multi-agent setup, and it is the fastest way to
reproduce the failure that got the first attempt discarded. In the archived attempt, documents were
written against a system that had already been built and never re-read; the drift was invisible because
each artefact was produced in isolation and nothing forced them to agree.

**Parallelism is safe only where the outputs cannot contradict each other.** That is a stronger condition
than "the tasks look independent", and it is why the rules below are stated as constraints rather than as
a schedule.

## 2. The three conditions for safe parallel work

Two agents may work at the same time only if **all three** hold.

| # | Condition | What it rules out |
|---|---|---|
| **P1** | **No shared write scope.** Each agent writes only files the other does not touch. | Two agents rewriting one document, and the second silently winning |
| **P2** | **Neither is guessing.** Every input an agent needs already exists and is frozen, or is explicitly marked as a proposal the agent may question. | An agent inventing the interface it is coding against |
| **P3** | **A disagreement would be detectable.** There is a gate check that would fail if the two outputs were inconsistent. | Two artefacts that quietly mean different things |

P2 is the one that is usually violated. An agent asked to "design the screens" and one asked to "design
the data model" look parallel. They are not: the screens can only show what the model stores, so the
second is guessing at the first's output. That is why the UX design waits for the data model rather than
running beside it.

## 3. The dependency graph

```
                customer statement (frozen)
                          │
                    requirements  ──────────────┐
                          │                     │
                    specification  ◄────────────┘
                     │        │
          use cases  ┘        └──────────►  test design
               │                              │  (needs criteria, not code)
               ▼                              │
          architecture ─────────────┐         │
               │                    │         │
          data model                │         │
               │                    │         │
        ┌──────┴───────┐            │         │
        ▼              ▼            ▼         ▼
    UX design      implementation  ◄──────────┘
        │              │
        └──────► client ◄
                   │
              UX audit + test execution
                   │
              report · deck · logbook
```

Read the arrows as "must exist before". They are not a schedule; parallel agents may run in different
branches of the tree at the same time.

## 4. The waves actually used

| Wave | Agents in parallel | Why it is safe | Gate before the next wave |
|---|---|---|---|
| **0** | customer + `ca` | single author | requirements frozen |
| **1** | `dg-req` | depends on the frozen requirements | specification and use cases exist, traceability complete |
| **2** | `dg-design` ‖ `dv-verify` (test design) | **P1**: architecture and ADRs versus a verification strategy — disjoint files. **P2**: the verifier designs *from acceptance criteria*, which are frozen, and writes no code that would presume an interface. **P3**: the gate checks that every acceptance criterion has a test design | design exists, data model exists, test design covers the criteria |
| **3** | `dg-ux` (screen design) ‖ `dv-impl` (implementation) | **P1**: `docs/06-ux-design.md` versus `src/`. **P2**: both read the same frozen data model; the UX designer may not invent a datum the model does not hold, and must escalate instead. **P3**: the gate checks that every datum rendered on a screen exists in the model | the client implements the UX design; the implementation matches the data model |
| **4** | `dg-ux` (audit) ‖ `dv-verify` (execution) | **P1**: the UX document versus `tests/`. **P2**: both read the built client, which now exists. **P3**: the gate requires the evidence to assert the effect, not a string | round accepted |
| **5** | `dv-deck` | needs the finished system | report and deck agree |

**Wave 3 is the one worth arguing about.** UX design and implementation run together, which appears to
violate P2: the implementer is implementing screens that do not exist yet as a document. The mitigation is
that the **data model, not the UX document, is the shared frozen input**, and the UX designer's authority
is over presentation rather than content. If the designer needs a datum the model does not have, that is
an escalation to the design group, not a quiet addition to the screen.

## 5. The failure modes of over-parallelism

Each of these was a live risk in this build, not a theoretical one.

| Failure | How it shows up | What prevents it |
|---|---|---|
| **Two documents, two vocabularies** | the glossary has to be re-read by every agent, or synonyms creep in | the glossary is mandatory reading in every prompt, and the gate checks terminology |
| **An agent inventing an upstream output** | a UI screen showing a count the schema does not store | P2, and the escalation rule: ask, do not invent |
| **Late documents contradicting early ones** | the contract still lists decided points as open; the charter still names files that do not exist | the gate's drift check (**M9**), and this has already fired three times |
| **The illusion of progress** | six agents busy, five producing artefacts nobody can accept | every wave ends at a gate; an unaccepted artefact does not count |
| **Parallel edits to one file** | the second writer silently wins | P1, enforced by disjoint write scopes stated in the charter |

## 6. What the paper can measure here

Parallelism gives the paper a measurable axis that the single-agent condition cannot have.

| Measure | How it is taken | What it would show |
|---|---|---|
| **Concurrent agents** | from the timestamps of artefact writes and the spawn times recorded in the journal | how much of the work was genuinely simultaneous |
| **Artefacts per wave** | count per gate | whether parallelism increased output or just activity |
| **Drift found at gates (M9)** | count per wave | the cost of parallelism: more concurrency, more inconsistency to catch |
| **Rework caused by a P2 violation** | any artefact returned because it presumed an upstream output | whether the parallelism rules were followed |
| **Contradictions between parallel agents' outputs** | the cross-document findings each agent reports | whether independence produced genuine checking or genuine divergence |

**The honest hypothesis.** Parallelism should raise throughput and should also raise the drift rate; the
process is worth it only if the gate catches the drift cheaply. The single-agent condition has no drift
to speak of, because there is one author — which is exactly why it also cannot check itself. That
trade-off is the interesting result, and it is only visible if both sides are measured.

## 7. The observed record

Updated as the build proceeds. Times are local, taken from file modification times and the journal.

| Time | Wave | Running concurrently | Produced |
|---|---|---|---|
| 15:46–16:21 | 0 | customer, then `ca` | requirements 40 KB, contract 44 KB |
| 16:21–16:36 | 1 | `dg-req` alone | specification 85 KB, use cases 45 KB |
| 16:37–16:53 | **2** | **`dg-design` ‖ `dv-verify`** | 12 ADRs, architecture 65 KB, data model 39 KB, plus the test design |

**What wave 2 already shows.** The two agents produced 12 decision records and a test design without
either touching the other's files, and the verifier's design was written against acceptance criteria that
existed before it started — P2 held. The first drift report came from the design group's own reading, not
from the gate; that is counted as a finding but not as a gate catch.

**What is not yet demonstrated.** No wave has yet produced a *contradiction between two parallel agents'
outputs* that the gate had to catch. That is the case the paper needs, and it is the case this build has
not yet had.
