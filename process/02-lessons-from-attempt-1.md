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

## How the archive is reused: abstractions, not code

The customer ruled that the first attempt may be reused as **knowledge** but not as **code**. That is
the course's *abstraction level* of reuse (Lecture 7, p.42): "you don't reuse software directly but use
knowledge of successful abstractions in the design of your software."

Concretely, **five ideas** carry forward. Every one of them was implemented as working code in the
archive; none of that code is copied. They are re-derived in the new design from the specification,
and the design documents must arrive at them on their own merits.

| # | Reused idea | What the archive established | What it changes in the new design |
|---|---|---|---|
| **1** | **Several ballot forms coexist** | A single-election system is the wrong shape; the customer asked for multiple forms from the start, and the data model had to admit that on day one | a form is a first-class entity; the right to vote is keyed **per form**, never a flag on the user |
| **2** | **An administrator operates on forms** | Creating, editing and deleting forms — and their options — is a separate activity from voting, with a separate role and its own screens | an administrator role, with create/read/update/delete over forms **and** their options, is a requirement rather than an afterthought |
| **3** | **A window with a start and an end governs voting** | "Open" is not a sufficient condition; the clock decides as well, and the two can disagree | the voting window is a property of the form, and the **server** decides at the instant, not the client |
| **4** | **A ballot is recorded without identifying its voter** | Storing the voter on the ballot makes the receipt a proof of how someone voted | the ballot carries no user id; the link to the voter is a one-way, per-form derived value |
| **5** | **One vote per voter per form** | The rule has to survive two requests arriving together, not just a polite sequence | a single atomic step consumes the right, with a second guard at the data layer |

### What is explicitly not reused

| Not reused | Why |
|---|---|
| any source file | the customer's instruction, and the point of the restart |
| the database schema | a schema is a design decision; the new design must reach its own |
| any test | the tests were tied to the old interfaces and would launder the old design back in |
| any document text | the documents described the old system, and drift is what got the first attempt discarded |
| any UI | the client is designed from the interaction, not from an earlier layout |

### The claim the paper can make

Not "we started from nothing", which would be false: we started from **five abstractions that had
already been proven to matter**. Not "we reused the code", which would also be false: nothing was
copied.

The accurate claim is that the archive functioned as **domain knowledge**, and that the second build
spent its design effort on *how* to satisfy the abstractions rather than on *discovering* them. That
is precisely what reuse at the abstraction level means, and it is why the archive is cited as evidence
rather than deleted.

Every claim above is checkable:

```
git show attempt-1-baseline:docs/01-requirements.md      # forms, options, admin CRUD
git show attempt-1-baseline:docs/05-data-model.md        # per-form right, anonymous ballot
git grep -n "voter_roll" attempt-1-baseline               # the per-form right
```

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
