# ADR-000 — template

Copy this to `decisions/ADR-nnn-<short-slug>.md` at the repository root — **not** into this directory.
The template lives under `process/` because the process owns it; the decision records live under
`decisions/` because they are artefacts of the design.

One decision per file.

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

### Chosen option — <name>

How it works. What enforces the invariant. What it costs.

### Alternatives considered

At least one. For each: what it was, and the specific reason it was rejected. A rejection reason that
would also apply to the chosen option is not a reason.

## Decision matrix

Weights are stated **before** the scores, and must sum to 100.

| Criterion | Weight | Chosen | Best alternative | Why this weight |
|---|---|---|---|---|
| | | | | |

**Scores:** each score states what it rests on ("3 — because a database constraint enforces it"),
never a bare number.

## Decision

Which option, and the one sentence that settles it.

## What the rejected alternative does better

At least one thing the rejected alternative wins on. If there is nothing, the alternatives section is
decorative and should say so.

## Reversal condition

The condition under which the other option would have been right. A condition, not a regret —
something checkable, e.g. "if the vote count exceeded 10⁵, Option B's single-writer model would fail
and A would be required."

## Consequences

### What becomes easier

### What becomes harder

### Accepted risks

Risks this decision accepts, with the consequence in plain language and who was told about it.
