# Election System — COMP 3500SEF group project

A web-based voting system, built with a **deliberate software-engineering process** by a team of
human group members and AI agents. The repository is also the **evidence base for a research
paper** on whether software-engineering discipline pays off in AI-collaborative development,
compared with handing the same requirements to a single agent in one request.

## Why the repository looks like this

The process artefacts are tracked alongside the code on purpose. A paper that claims "we followed
a process" has to be able to show the process: the prompts that were issued, the logs the agents
kept, the decisions recorded before the code was written, and the numbers taken while it was being
built rather than reconstructed afterwards.

```
process/     the process itself — charter, prompts, agent logs, journal, decisions, metrics
docs/        the engineering documents — specification, use cases, design, UX, interfaces
src/         the implementation
tests/       the automated tests
```

## The process in one paragraph

Requirements come from the customer (a member of the group) and are formalised by their own
technical assistant, who is independent of the delivery side. The design group turns each
requirement into a design and, for every decision that matters, records the **alternatives it
rejected and a checkable condition for revisiting it** — a single option, but never an unexamined one.
The development group implements against the accepted design and writes tests alongside. A quality gate closes each round: the project manager checks the artefacts,
the customer accepts or rejects, and the group's other members perform a third-party review. Every
round's inputs, outputs, defects and decisions are recorded as they happen.

## Not this repository's job

The paper's control condition — the same requirements handed to one agent in a single request —
is run **last**, on a separate branch, so that it cannot contaminate the process record of the main
build. See `process/04-control-experiment.md`.

## Status

See `process/01-journal.md` for the current round.
