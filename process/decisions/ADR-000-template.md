# ADR-000 — template

Copy this to `ADR-nnn-<short-slug>.md`. One decision per file.

An ADR is **immutable once accepted**. To change a decision, write a new ADR that supersedes it and
say so in both files. Editing an accepted ADR destroys the record of what was believed at the time,
which is the only thing that makes the log useful later.

---

# ADR-nnn — <the decision, as a question>

**Status:** proposed | accepted | superseded by ADR-mmm
**Date:**
**Decision owner:** `dg-design`
**Traces to:** UC-n, FR-n
**Affects:** the modules or layers this decision constrains

## Context

What makes this a decision rather than an obvious choice. What would go wrong under each option.

## Options

> The two-option rule applies whenever reversal is expensive. Both options get the **same depth** —
> a half-page option against a three-page one is not a comparison.

### Option A — <name>

How it works. What enforces the invariant. What it costs.

### Option B — <name>

How it works. What enforces the invariant. What it costs.

## Decision matrix

Weights are stated **before** the scores, and must sum to 100.

| Criterion | Weight | A | B | Why this weight |
|---|---|---|---|---|
| | | | | |

**Scores:** each score states what it rests on ("3 — because a database constraint enforces it"),
never a bare number.

## Decision

Which option, and the one sentence that settles it.

## The losing option's advantage

At least one criterion on which the **rejected** option wins. If there is none, this was not a
decision and the ADR should be deleted rather than dressed up.

## Reversal condition

The condition under which the other option would have been right. A condition, not a regret —
something checkable, e.g. "if the vote count exceeded 10⁵, Option B's single-writer model would fail
and A would be required."

## Consequences

### What becomes easier

### What becomes harder

### Accepted risks

Risks this decision accepts, with the consequence in plain language and who was told about it.
