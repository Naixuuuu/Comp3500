# Prompts — how they work

Every agent is started with a prompt from this directory. The prompt is the agent's **job
description**: what it owns, what it must not do, what it delivers, and how its work is judged.

## Rules

1. **One file per role.** The file is the canonical prompt; the project manager issues it and does
   not ad-lib a variant.
2. **Versioned by commit, not by editing.** If a prompt must change mid-project, copy it to
   `<role>-v2.md`, commit it, and record the reason in `../01-journal.md`. A prompt that changes
   silently makes the process unreproducible, which is the failure the paper is studying.
3. **Every prompt states three things explicitly:** what the agent may decide, what it must escalate,
   and what it must never assume. An agent with no stated boundary will invent one.
4. **Every prompt names the log** the agent keeps (`../logs/<agent>/log.md`) and the exact format of
   its completion report.
5. **No prompt may contain the answer.** Prompts describe responsibility, not design. If a prompt
   says "use a transaction here", the design was done by the prompt, not by the design group.

## Why this directory is in the repository

Because the paper's central claim is about a *process*. A process that cannot be reproduced cannot be
criticised, and a prompt that is not recorded cannot be reproduced. These files are the difference
between "we used a multi-agent setup" and "here is the multi-agent setup we used".

## Prompt anatomy

Every prompt follows the same shape, so that the roles are comparable:

| Section | Purpose |
|---|---|
| Role | one sentence; who you are in the team |
| Owns | the artefacts this role is accountable for |
| May decide | the decisions that fall to this role |
| Must escalate | decisions that belong to someone else |
| Must never | the failure modes this role is being guarded against |
| Read before starting | the context files, in order |
| Deliverables | files, with the fixed heading shape |
| Log | what to append to the agent log, and when |
| Report back | the exact structure of the completion message |
| Hard rules | constraints that override everything above |
