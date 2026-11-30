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
