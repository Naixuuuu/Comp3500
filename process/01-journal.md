# 01 — Process journal

Append-only. One entry per decision or event worth citing in the paper. Never edited after the fact;
corrections are new entries.

**Entry format**

```
## NNN — <date> — <what happened>
Context / Decision / Evidence / Consequence
```

---

## 000 — 30 November 2026 — clean-slate restart

**Context.** The first attempt produced a working system with a client, 62 passing tests, four
engineering documents and nine screenshots. It was archived as tag `attempt-1-baseline` and then
deleted from the working tree, deliberately, along with all of its documentation.

**Decision.** Restart from an empty repository, keeping only the course materials, and run the
process properly from the requirements up. Reasons, in order of weight:

1. **The process was not real, and the paper depends on it being real.** An independent review
   established that the round records had been written after the fact: round 2's report cited tests
   that only appeared in round 3, and all three round reports were committed in one commit
   (`ea4cad8`) at the end. A paper comparing "SE discipline" with "wishing at an agent" cannot rest
   on a process that was reconstructed retroactively.
2. **The evidence was partly false.** Two screenshots cited as proof of the window editor and of
   live counting were byte-identical to an earlier screenshot; the walkthrough had never performed
   the actions it claimed to record. Found only because a UX review hashed the images.
3. **The project manager wrote most of the code himself.** The agents produced documents, not the
   system, so the "multi-agent" condition was not actually being tested.

**Evidence.** `process/02-lessons-from-attempt-1.md` records what the archive still contains and what
it can and cannot support.

**Consequence.** This charter is written before any code. The measurement plan is fixed before the
results exist. Every prompt and every agent log is committed as the work happens.

---

## 001 — 30 November 2026 — charter adopted

**Context.** A restart is only a process if the process is specified in advance.

**Decision.** Adopt `00-charter.md` v1.0: incremental development with a functional project
organisation, an artefact-based gate, a five-part traceability scheme, and the two-option rule for
architecturally significant decisions.

**Reason the two-option rule is in the charter rather than left to judgement.** Producing two
designs doubles the design cost, so it is only defensible where the decision is expensive to
reverse. Putting it in the charter also forces the decision to be made **before** seeing the two
options, which is the only way to avoid writing the second option as a straw man.

**Consequence.** The design group's first deliverable after the specification is a decision record
with two competing designs, not one design.

---

## 002 — 30 November 2026 — requirements received from the customer

**Context.** The customer stated the requirements for the voting system in their own words.

**Decision.** Take the customer's wording as the requirements of record. Do not "improve" it into a
design; the formulation stage belongs to the customer's technical assistant, and the customer
approves the result.

**Consequence.** `CR-1 … CR-n` are fixed from this entry onward. Any later change is a change
request recorded here, not a silent edit.

---

## 003 — 30 November 2026 — working agreement on the control condition

**Context.** The paper needs a comparison. Running the single-agent condition now would contaminate
the process record of the main build (the same agents would have seen the same requirements twice,
and the whole point is that the single-agent run has no process).

**Decision.** The control condition runs **last**, on a separate branch, from the same requirements,
with one agent and one request. Its prompt, its single response, and the result are recorded in
`04-control-experiment.md`.

**Consequence.** The main build must not consult any single-agent output, and the control run must
not be influenced by anything learned about how the build went.

---

## 004 — 30 November 2026 — charter amended: one design option, and the archive treated as reused knowledge

**Context.** Two changes to how the project runs, both requested by the customer before any code
exists.

**Decision 1 — one design option instead of two.** Charter v1.0 required two competing options for each
architecturally significant decision. The customer asked for a single option with an evaluation.

*What this costs.* Producing two options forced each to be justified against the other. With one, the
first idea can become the design by default. This is a real loss of rigour, accepted knowingly.

*What replaces it.* The alternatives section of every ADR becomes mandatory, and so does a **checkable
reversal condition**. The cost removed from writing a second design is spent on recording why the
others were rejected. Recorded in `00-charter.md` §8.

**Decision 2 — the archived first attempt is reused at the abstraction level.** The customer ruled
that the original code is not to be reused as code, but that the **knowledge** gained from it is
reused. In the course's own terms (Lecture 7, reuse levels, p.42):

> "The abstraction level — at this level, you don't reuse software directly but use knowledge of
> successful abstractions in the design of your software."

So the archive contributes design knowledge — what the data model must not do, which invariants are
load-bearing, which failure modes are real — and contributes **no** source code, no schema, and no
document text. `02-lessons-from-attempt-1.md` is the record of that reuse, and every claim in it is
cross-referenced to the archive tag `attempt-1-baseline` so it can be checked.

*Why this distinction matters for the paper.* It is the difference between "we started from scratch"
(which is false — we started from what we learned) and "we reused the code" (also false — nothing was
carried over). Abstraction-level reuse is exactly the middle position, and the course has a name for
it.

**Decision 3 — the customer's requirements are frozen as one input.** Both the process build and the
later single-agent control must receive byte-identical text. `docs/00-customer-statement.md` records
both batches verbatim and is never edited.

**Consequence.** No implementation code exists yet. The requirements are now allowed to come before
the design, and the design before the code.
