# Communication record

Append-only transcript of every directive sent to a team member and every reply. It exists so
the collaboration itself can be audited, and so the report can quote what was actually agreed
rather than reconstruct it afterwards.

**Rules**

- One numbered entry per exchange. Never edit an earlier entry; add a new one.
- A directive is recorded when it is sent. A reply is recorded when it arrives, in summary form.
- Decisions that change scope are marked **DECISION** and reference the round in `rounds/`.

---

## 001 — lead → customer · initial brief

Asked the customer agent to write user stories with Given/When/Then acceptance criteria and to
evaluate the existing implementation against them, with evidence per criterion.

**Reply (customer):** 14 stories (US-01…US-14), 47 acceptance criteria, 14 evidence-backed
verdicts — 10 recommended accept, 4 recommended reject (US-09 registration, US-10 officer
screen, US-13 refused ballots not audited, US-14 unmeasured non-functional requirements).
Nine open questions returned. Also surfaced two discrepancies: `04-testing.md` claimed a test
asserted `election.open` when it does not, and the screenshots render browser-locale Chinese
dates in an English-only report.

**Lead's verification:** independently confirmed the two defects that mattered —
`castBallot` wrote its only audit entry after every refusal path (NF6 unmet), and
`resultService` let auditors bypass the closed-session check (D4 contradicted). Both were real.

## 002 — lead → customer · **DECISION** scope change

The human student is the Customer. The agent is a customer analyst: it drafts, gathers evidence
and recommends; it does not decide. Statuses must stay `proposed`, verdicts must read
`Recommendation:`.

**Reply (customer):** accepted; both files updated to match.

## 003 — lead → team · **DECISION** the customer defines the requirements (round 1)

The human customer stated seven requirements in their own words (CR-1…CR-7). These supersede the
analyst's invented stories. Recorded in `rounds/round-01.md` with a gap analysis: CR-1…CR-4
already met, CR-5 (countdown) absent, CR-6 (phone identity) half met, CR-7 to be judged.

## 004 — lead → team · **DECISION** rewrite, and what happens to the old code

The customer withdrew CR-7 (interface simplicity) and directed a rewrite: the existing
implementation is not to be extended further. Decisions recorded for the team:

- A new implementation is written in `app/` **from the customer's requirements**, not by
  editing the old one.
- The old implementation moves to `legacy/` and is **not** deleted. It is described in the
  report as **reusable assets**: components and design decisions taken forward into the
  rewrite, which is component-level reuse in Sommerville's terms (Lecture 7, reuse levels).
- Live counting is administrator-only. Published results are closed-form only, for every role.
- The countdown is editable by the administrator on the form itself; when it reaches zero the
  server refuses ballots.
- Phone verification uses Textbelt, whose documented `_test` key suffix validates a request
  without spending credit. Development uses `SMS_MODE=textbelt_test` or `mock`; the paid call is
  release-only. A contract test asserts our request against the provider's documentation.

## 005 — lead → team · still open

The five design questions D-1…D-5 in `rounds/round-01.md` are only partly answered by entry
004. Outstanding: the exact wording of the countdown's two phases, and whether the
administrator may shorten a window after voting starts.

## 006 — lead → dev-req · sprint directive (report §1–§3)

Sent the requirements dev to write the introduction, the process chapter and the requirements
chapter, from CR-1…CR-6 and the code in `app/server`. Explicitly told not to quote test counts
or line counts, because those must be verified by the project manager first.

**Scope given:** `report/src/01-introduction.md`, `02-process.md`, `03-requirements.md`.

## 007 — lead → dev-design · sprint directive (report §4–§5)

Sent the design dev to write the design and architecture chapters, including the reuse argument
for `legacy/` (component-level reuse, not system-level integration and configuration).

**Scope given:** `report/src/04-design.md`, `05-architecture.md`.

## 008 — lead → dev-evo · sprint directive (report §6–§7)

Sent the evolution dev the three-state story: first implementation → customer's requirements
arrive → rewrite. Told to build a reuse table (legacy part → survives in `app/`? → reason) and a
candid limitations table.

**Scope given:** `report/src/06-evolution.md`, `07-conclusion.md`.

## 009 — lead → all · **FACT** verified numbers available

The rebuilt backend in `app/server` now passes its own suite. Verified by command, not claimed:

| Fact | Value |
|---|---|
| Automated tests in `app/server` | **53, all passing** (`node --test`) |
| Test files | `domain.test.js` (17, pure rules, no database), `api.test.js` (28, HTTP), `sms.contract.test.js` (11, provider contract) |
| Runtime dependencies | `express` only |
| SMS transports | `mock` (default), `textbelt_test` (no credit spent), `textbelt` (release) |

The old suite in `legacy/server` also still passes (31 tests) but that code is no longer the
system under test. The report should quote the `app/` figure and mention `legacy/` as history.

## 010 — lead → team · still open

Two questions from round 1 remain unanswered by the customer and are being built on the stated
defaults, which the customer may overturn at the next evaluation:

- the countdown counts to **opening** before the window opens and to **closing** while open;
- an administrator may **extend or shorten** a window on an open form, and every change is
  audited.
