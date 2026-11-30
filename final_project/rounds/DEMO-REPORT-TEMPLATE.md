# Template — prototype report to the Group Leader

Every round ends with one of these, handed to the **Group Leader**. One page. It is the document
the Group Leader uses to decide whether the round is accepted.

A prototype report is **not** a status update and **not** a chapter of the report. It answers three
questions in this order: *what can I see working? what did not work? what do you want me to do next?*

> Naming, so the report does not contradict itself: only Round 1's output was a **prototype**
> (an evolutionary one, later replaced). Rounds 2 onward produced **increments**. The document is
> still called a prototype report because that is the name of the artefact the Group Leader
> receives. See `TEAM.md` §3.

---

# Round NN — prototype report

**Round:** NN
**Date:**
**Prepared by:** Project Manager
**For:** Group Leader
**Third-party review:** Other Group Leader (`peer-reviewer`)
**Verdict requested:** accept / reject this round

## 1. What is working

A numbered list. Each item is something the Group Leader could do right now if handed the machine.
No adjectives, no roadmap. If it cannot be demonstrated, it does not belong in this section.

| # | Demonstrable now | Evidence |
|---|---|---|
| 1 | *e.g. sign in with a phone one-time code* | screenshot / test id / command |

## 2. What changed since the last round

| Area | Change | Why |
|---|---|---|

## 3. What is **not** working

This section is the reason the document is worth reading. A prototype report with nothing in it
here is either wrong or useless.

| Not working | Effect on the round | Planned for |
|---|---|---|

## 4. Numbers, verified

Only numbers produced by a command that was actually run. Give the command.

| Fact | Value | How verified |
|---|---|---|
| Automated tests | | `node --test` |

## 5. Decisions the Group Leader must make

Anything the project manager cannot settle inside the group.

## 6. Third-party review findings

Filled in by the Other Group Leader, not by the project manager. Numbered findings, each marked
**blocking** or **advisory**.

## 7. Requested verdict

- [ ] Accept — the round may close and the next one start
- [ ] Reject — return to the design group with the reasons in §3 and §6
