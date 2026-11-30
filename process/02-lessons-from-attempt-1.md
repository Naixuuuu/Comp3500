# 02 — What attempt 1 taught us

The first attempt is archived as git tag `attempt-1-baseline`. This file records what it contained,
what the independent review found, and — the point — which observations are usable as paper
evidence and which are not.

It exists so that the paper does not have to pretend the first attempt never happened. It is not a
deliverable of the abandoned attempt; it is a record of measuring it.

---

## What the archive contains

| Component | State at archiving |
|---|---|
| Implementation | Node 24 + Express backend, Vue 3 client, built and working on a single host |
| Automated tests | 62 passing (`node --test`) |
| Engineering documents | specification with 21 functional requirements; 14 use cases; 29 module sections; 23 API endpoints; a UX audit of 69 checks |
| Screenshots | 9, produced by a browser walkthrough script |
| Report draft | 7 chapters, approximately 5,900 words |
| Round reports | 3 |
| Commissioned review | 20 candidate findings from a review-preparation agent |

## How the archive is reused: abstraction level, not code

The customer ruled that the first attempt may be reused as **knowledge** but not as **code**. That is
the course's *abstraction level* of reuse (Lecture 7, p.42): "you don't reuse software directly but
use knowledge of successful abstractions in the design of your software."

| Reused | Not reused |
|---|---|
| which invariants are load-bearing, and why | any source file |
| which data-model decisions are expensive to reverse | the database schema |
| which failure modes actually occur | any document text |
| the shape of the problem (forms, options, a window, a per-form right) | any test |
| the measurement approach, and its earlier failures | any UI |

Every claim in this file is checkable against tag `attempt-1-baseline`:

```
git show attempt-1-baseline:docs/01-requirements.md
git checkout attempt-1-baseline -- .
```

The point of recording it this way is that "we started from nothing" would be false, and "we reused
the code" would also be false. Abstraction-level reuse is the accurate middle, and it is the version
the paper can defend.

## Why it was abandoned

Not because the code failed — it worked. Because **the process could not be honestly described**, and
the paper's subject is the process.

| Finding | Evidence |
|---|---|
| Round records were reconstructions | Round 2's report cited tests that first appeared in the round-3 commit; all three round reports entered the repository in one commit at the end |
| Screenshot evidence was false | The window-editor screenshot was byte-identical to the preceding one; the walkthrough never performed the edit it claimed to record. Found by hashing the images |
| The "multi-agent" condition was not tested | The project manager wrote most of the implementation; the agents produced documents |
| Requirements preceded the design | The first implementation was written before the customer stated any requirement, so it answered questions nobody had asked |
| Claims outran the code | A phone-masking claim contradicted an endpoint that returned full numbers; a test count was quoted from a stale run; four placeholders survived into a submitted document |

## Observations usable in the paper

These are measured facts about the abandoned attempt, not opinions:

1. **Without a gate, documentation drifts from code.** Five separate claims in the documents were
   false at the time of review (phone masking, test count, window rule, client delivered vs planned,
   administrator sees the roll). Every one would have been caught by a cheap check at a gate.
2. **Evidence degrades silently.** The screenshot defect could only be found by hashing images — a
   check nobody performs unless something forces it. Two of the nine screenshots were effectively
   fabricated by a walkthrough that did not do what it claimed.
3. **A retrospective process record is worthless.** The round reports read plausibly and were
   written after the fact. Plausibility is exactly the property that makes a reconstruction dangerous.
4. **The order of artefacts matters.** Requirements arrived after the implementation, so the gap
   analysis had to justify work already done rather than direct work not yet started.
5. **An agent will report success on a meaningless check.** The browser walkthrough asserted that a
   string appeared on screen, captured a picture, and called it evidence of an edit that never
   happened.

## Observations NOT usable in the paper

Be strict here; a paper that over-claims gets rejected, and the reviewer was explicit that the
archive cannot support certain comparisons:

- **No time or cost comparison** between attempt 1 and attempt 2 is possible. The work was
  interleaved, the human input was not instrumented, and the elapsed time was not recorded.
- **No defect-density comparison.** The 62-test suite of attempt 1 measured different behaviour from
  what attempt 2 will measure; the two suites are not commensurable.
- **No claim that attempt 1 "failed"**. It did not fail; it was discarded for a methodological
  reason. The paper must say so in those words.
- **The round reports cannot be treated as contemporaneous.** They were written in one commit at the
  end. Any citation of them is a citation of a reconstruction.

## What this means for the new run

Each item above becomes a design requirement for the second attempt's process:

| Lesson | Countermeasure in the new charter |
|---|---|
| Documentation drifts from code | Gate check: every claim traceable to a file, test, or recorded command |
| Evidence degrades silently | Evidence must be produced by a script that *asserts the effect happened*, not that a string appeared |
| Retrospective records are worthless | Journal entries written at the time; prompts and logs committed as work happens |
| Artefact order matters | Requirements → specification → design → code, enforced by the gate |
| Agents report success on meaningless checks | Quality checks must be falsifiable: a check that cannot fail is not a check |
