# 03 — Measurement plan

**Fixed before the work starts.** This is the paper's data-collection instrument; changing it after
seeing results would invalidate the comparison, so changes are recorded in `01-journal.md` with the
reason and the date.

---

## 1. What is being compared

| | Experimental condition | Control condition |
|---|---|---|
| Name | **process build** | **single-agent build** |
| Method | the charter: customer → specification → design (one option, alternatives recorded) → implementation → validation → review, gated per round | one request to one agent containing the same requirements, no process |
| Input | the customer's requirements, verbatim | the same text, verbatim |
| Run | now | **last**, separate branch |

The two conditions must see the **same requirement text**. Any difference in the input invalidates
the comparison, so the input is frozen and its hash recorded in `04-control-experiment.md`.

## 2. Primitive measurements (recorded per round, as they happen)

Recorded by whoever observes them, in their own log, and aggregated here at the gate. Not derived
afterwards.

| ID | Measure | Unit | Recorded by | Why it matters |
|---|---|---|---|---|
| M1 | Requirements stated by the customer | count | `ca` | denominator for traceability |
| M2 | Requirements with at least one acceptance criterion | count | `ca` | testability of the input |
| M3 | Requirements changed after first specification | count + which | `pm` | how much the input moved |
| M4 | Requirements traced to a test | count | `dv-verify` | traceability, the central SE claim |
| M5 | Design decisions recorded with a rejected alternative and a checkable reversal condition | count | `dg-design` | whether the amended single-option rule (charter §8) was actually applied |
| M6 | Defects found, by **phase found** | count per phase | whoever finds it | the shift-left claim |
| M7 | Defects found, by **agent that found it** | count per agent | whoever finds it | division of labour |
| M8 | Rework events (an artefact returned to an earlier phase) | count + cause | `pm` | cost of getting it wrong |
| M9 | Contradictions between documents and code | count at gate | `pm` | drift, attempt 1's failure mode |
| M10 | Unresolved placeholders at gate | count | `pm` | attempt 1 shipped four |
| M11 | Human interventions (a person changed a decision or a deliverable) | count | `pm` | how much humans actually did |
| M12 | Automated tests, cumulative | count | `dv-verify` | growth of the safety net |
| M13 | Acceptance criteria with no test | count | `dv-verify` | honest coverage, not a percentage |

## 3. Derived measures

Only computed from the primitives above. No derived measure may be introduced after the fact.

| ID | Measure | Formula | Claim it supports |
|---|---|---|---|
| D1 | Traceability rate | M4 / M1 | requirements survive into verification |
| D2 | Design-alternative completeness | (M5 with a recorded rejected alternative) / M5 | whether the discipline was actually applied |
| D3 | Documentation drift rate | M9 / (artefacts gated) | attempt 1's failure, measured |
| D4 | Placeholder leakage | M10 at final gate | shipping discipline |
| D5 | Rework per requirement | M8 / M1 | cost of late decisions |
| D6 | Defect shift-left ratio | defects found in design+review / total | whether the process catches defects early |

## 4. Falsifiability

The paper's claim will be that SE discipline improves the outcome. The measurement plan must be able
to refute that. Conditions under which the claim **would** be rejected:

- the process build needs **more** rework per requirement than the single-agent build;
- the process build produces **more** defects found late, not fewer;
- traceability (D1) is no better in the process build than in the single-agent build;
- the human effort (M11) is so much larger that the quality difference is unaffordable.

These are recorded now so that the conclusion cannot be chosen after the numbers are in.

## 5. What is explicitly not measured

- **Wall-clock speed.** The two conditions were not run under comparable conditions, and the agents
  are not the same model instances.
- **Token cost.** Not instrumented by the harness in a way that is comparable across the two
  conditions.
- **"Quality" as a single number.** There is no defensible way to collapse traceability, defect
  phase, rework and test coverage into one figure, and inventing one would hide exactly the trade-off
  the paper is about.

## 6. Aggregation

`pm` writes the aggregated table at the end of every round into `logs/pm/round-NN.md`, quoting the
commands and file paths that produced each number. The final paper table is assembled from those
files only, never from memory.
