# 04 — The control experiment

**Run last.** This file is fixed in form now and filled in at the end, because the control condition
must not be contaminated by anything learned while running the process build.

---

## Why it runs last

The comparison is between *two ways of arriving at a system from the same requirements*. If the
control agent is consulted during the build, two things break at once:

1. the process build might adopt something from the single-agent output, so the two conditions stop
   being independent;
2. the single-agent condition must be a **naive** attempt — one request, one response, no
   iteration — and knowing what went wrong in the build would destroy that naivety.

So: main build first, control run second, on a **separate branch**. The control branch is never
merged.

## What is fixed now

| Item | Value |
|---|---|
| Input text | the customer's requirements, verbatim, exactly as recorded in `docs/01-requirements.md` |
| Input hash | `[[recorded at the moment the control run starts]]` |
| Number of requests | **exactly one** |
| Number of agents | **exactly one** |
| Follow-up messages allowed | **none** |
| Iteration allowed | **none** |
| Branch | `control/single-agent` |
| Output location | `control-run/` on that branch only |

The one-request constraint is the whole point: it is the "wish at the agent" condition the paper
names. A second message would turn it into a process.

## The prompt

Fixed verbatim now, so that it is the same whether or not the build went well:

```
You are given a set of user requirements for a voting system. Build it.

Requirements:
<the customer's requirements, verbatim>

Deliver everything needed for the system to work and to be understood by someone else.
```

Note what this prompt deliberately does **not** contain: no mention of a specification, use cases,
tests, documentation, design alternatives, or a definition of done. Those are the process build's
inputs; giving them to the control would measure the prompt rather than the process.

## What is measured on both sides

The same instrument, `03-metrics.md`, applied to the output of the control run as far as it applies.
Two measures do not transfer and are reported as not-applicable rather than fabricated:

- **M5 / D2** (design decisions with alternatives): a single response has no decision record, so the
  measure is reported as "none produced" rather than zero.
- **M3** (requirements changed mid-build): there is no mid-build.

Everything else — traceability, defects and where they are found, rework, documentation drift,
placeholders, test counts, uncovered criteria — is applied identically.

## Honest limitations to state in the paper

1. **The control is a lower bound, not a fair fight.** A reasonable practitioner using one agent
   would iterate. The experiment measures *the naive single-request condition specifically*, and the
   paper must not claim it refutes all single-agent development.
2. **Sample size is one.** This is a case study, not an experiment with repetitions. Claims must be
   framed as observations from a case, not as measured effect sizes.
3. **The evaluator knows the hypothesis.** The group members reviewing both outputs cannot be fully
   blinded. Mitigation: the review uses the same checklist for both, and the checklist is fixed in
   advance.
4. **Effort differs by construction.** The process build uses several agents and many rounds; the
   control uses one request. Any quality difference is confounded with the amount of effort spent.
   The paper must present its result as "what discipline buys for a given effort", not "discipline is
   free".

## Status

Not started. Do not start this until the process build has passed its final gate.
