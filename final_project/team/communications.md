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

## 011 — dev-evo → lead · coordination query

Two questions before drafting §6–§7: (1) `app/web/src` is empty, so should the client be written
as delivered or as the next increment, since overclaiming is unacceptable; (2) does the reuse
table cover only server components, or also the legacy Vue views, and does the architecture
chapter own the reuse argument to avoid duplication.

## 012 — lead → dev-evo · answers

**Q1 — the client.** It is genuinely not written yet; `app/web/src` is empty and the lead is
building it now. Write §6 treating the client as **delivered in this same increment**, but every
UI-specific fact must be marked `[[TO BE SUPPLIED]]`. Do not name screenshots, component files
or UI tests. Describe the client only at the level of the customer's requirements — a live
countdown on the form, an administrator screen that can edit the window, a vote screen that
refuses when the countdown reaches zero — because those are the behaviours being implemented to.

**Q2 — reuse table scope.** Cover both, including the legacy Vue views. Two are worth naming:
`legacy/web/src/views/AdminView.vue` (the CRUD and session-control behaviour carried forward)
and `legacy/web/src/datetime.js` (the ISO ↔ `datetime-local` conversion, reused almost
unchanged).

**Division of labour to avoid duplication.** `dev-design` owns the *pattern-level* argument in
§5 — library-level versus component-level reuse, and why this is not integration and
configuration. `dev-evo` owns the *history*: which specific legacy parts survive, which were
discarded, and why. Cross-reference §5 rather than restating it.

**Correction to entry 009.** The test split was stated as 28 HTTP tests; the true figure is
**25**, because 53 − 17 domain − 11 contract = 25. Quote 53 as the only total, and treat the
legacy 31 as history in prose only.

## 013 — lead → team · **FACT** the client will exist before the report is assembled

The lead is building `app/web` now: login, vote (with countdown), results, administration. Until
it is verified, no chapter may assert a UI fact without `[[TO BE SUPPLIED]]`. The project manager
will fill those placeholders and re-issue entry 009's numbers once the client's own end-to-end
check passes.

## 014 — dev-req → lead · coordination query and findings

Two confirmations requested before drafting §1–§3: (1) the glossary still carried the
pre-rewrite vocabulary (election/candidate, F/NF/D ids) and contradicted the code, which uses
form/option and CR ids; (2) `app/web` is empty, so no client behaviour is verifiable. Four
further findings raised without demanding action: the glossary mismatch; CR-4's CRUD being
deliberately narrower than "full CRUD"; CR-6 being enforced per account per form with no UNIQUE
constraint on the phone number and no registration or identity proofing; and an administrator
being able to shorten a window after voting has started, which entry 005 still listed as open.

## 015 — lead → dev-req · rulings, and two of them were code changes

**Vocabulary.** Confirmed: form / option, CR-1…CR-6. `report/src/00-glossary.md` was **rewritten
by the lead** before replying, not merely flagged. The old wording is marked superseded and
attributed to `legacy/`; identifiers are CR-n for the customer's requirements and `P-nn` for
derived ones; a "words to avoid" section was added, as was the `phase` versus `status`
distinction.

**Client.** Unverifiable, so it must not be named. Chapters describe the server API, and the
countdown is expressed through the `remainingMs` field the server already returns. One marked
block is reserved for client evidence.

**CR-4 narrowing.** Deliberate, and to be stated as constraints with a reason each: deleting a
form is refused once ballots exist (a ballot is the record of a vote); no edits after closing
(the published result must describe the question asked); options frozen at opening (changing the
choice list would change the meaning of votes already cast). Session ending is a status
transition, which is why an alternative exists.

**CR-6.** The lead agreed the missing UNIQUE constraint was a real weakness and **fixed it**:
`users.phone` is now `UNIQUE`, so one phone number can hold one account. What stays true and must
be admitted as a limitation: no self-registration and no identity proofing — accounts are created
by the administrator.

**Window shortening — resolved, no longer open.** `formService.updateForm` now refuses any edit
to an open form's window that would stop it being live, in either direction, with error code
`window_would_stop_voting`. Ending a session is the status transition. Shortening to a future
instant is still allowed.

**Numbers.** Verified total is now **55** automated tests (F7 and F8 added for the phone
uniqueness and the retroactive-window rules). Report the total only, never a per-file breakdown.

## 016 — lead → team · **DECISION** the vocabulary question is closed

No chapter may use *election*, *candidate*, or the `F/NF/D` identifiers for the current system.
Those are the language of `legacy/` and may appear only when the text is explicitly discussing
the earlier implementation. This is recorded here because two agents were writing simultaneously
and could otherwise have diverged.

## 017 — dev-design → lead · design chapters delivered, with review findings

Delivered §4 (991 words) and §5 (685 words). Raised seven cross-cutting findings, of which four
were actionable and three were admissions already made in the chapters.

Findings that mattered:

- §3.2's restatements of CR-5 and CR-6 were **stronger than the code** at the time of writing —
  no UNIQUE constraint on `users.phone`, and no rule stopping an open form's window being moved
  into the past;
- `timeRemaining` in `domain/window.js` was exported and tested but **never used by production
  code** — `formService.shape` duplicated the arithmetic;
- OTP codes were stored **in clear** in the `otp` table for their five-minute life;
- test counts disagreed across chapters (53 in two, 55 in one, 31 in `TEAM.md`).

Admissions kept in the chapters: the key holder can link ballots to voters; refusal auditing
happens outside the transaction so a crash can lose one; single writer, no tested multi-process
concurrency; residual lifecycle rules still live in services.

## 018 — lead → team · **FACT** three weaknesses fixed; the code now matches §3.2

The lead treated this as a defect report, not a documentation problem, and changed the code:

1. **One-time codes are hashed.** `crypto.hashOtp` produces a keyed HMAC-SHA-256 digest; only the
   digest is stored and compared. A six-digit code is enumerable from a clear column in
   milliseconds, so this was not cosmetic. Tests A5, A6.
2. **The countdown rule is now single-sourced.** `formService.shape` calls `timeRemaining` from
   `domain/window.js` instead of recomputing the remaining milliseconds. One rule now feeds both
   the number the client renders and the decision the server makes — which is the reason they
   agree at zero rather than an accident of two similar expressions.
3. **Two rule gaps closed** (recorded in 015): `users.phone` is `UNIQUE`; `updateForm` refuses
   any edit to an open form's window that would stop it being live, in either direction, with
   code `window_would_stop_voting`.

**Verified total is now 57 automated tests, all passing.**

## 019 — lead → dev-req, dev-evo · corrections issued

Both writing agents were told the count is 57, told that §3.2 is now accurate because the code was
changed rather than the sentence, and given the new facts to incorporate. `dev-evo` was also told
to present the three fixes as evidence of the process working — design review surfacing
weaknesses that were then fixed with tests — rather than as a clean history.

## 020 — lead → team · open design question, for the customer

`dev-design` named the sharpest accepted weakness: the per-form voter hash is deterministic under
the application key, so **whoever holds the key and the database can both decrypt ballots and
recompute each voter's hash**, linking a ballot to a person. The alternative — a random per-ballot
salt plus the roll as the only duplicate guard — removes linkability but also removes the
database-level `UNIQUE (form_id, voter_hash)` second guard.

This is a real trade-off between **ballot secrecy** and **defence in depth against double voting**.
It is recorded here because it is the customer's call, not the team's, and the report must present
it as a decision rather than as an oversight.

## 021 — dev-req → lead · chapters delivered, with two defects in the code

Delivered §1 (561 words), §2 (635) and §3 (894). Two findings were real defects, not documentation
problems:

- `canAcceptVotes` decided the phase itself instead of going through `timeRemaining`, so the claim
  that "one function feeds both the countdown and the decision" was one step too strong;
- **there was no way to create an account.** Users existed only through `seedIfEmpty()`, yet the
  report says the administrator provisions accounts. The capability did not exist.

Also flagged: the client was still absent, so client evidence could not be supplied; and that
`election` survives only in the project title and the customer's quoted words.

## 022 — lead → team · **FACT** both defects fixed, and the client now exists

1. **One window rule, literally.** `canAcceptVotes` now calls `timeRemaining` rather than
   re-deriving the phase, so the decision and the displayed countdown come from the same call.
2. **Account provisioning exists.** `POST /api/admin/users` creates a voter or administrator with a
   validated international phone number, refusing a duplicate username or phone, and enrolling a
   new voter on every form that has not closed. `GET /api/admin/users` lists accounts. Tests
   A7–A10. `[CLIENT-EVIDENCE]` can now be filled.
3. **The client is delivered and verified.** `app/web` is a Vue 3 client: two-step sign-in, the
   vote screen with a live countdown, published results, and an administration screen with a
   window editor, live counts and the audit trail. Built with Vite (17 modules, ~95 kB).
4. **It was verified by driving a real browser**, not by asserting. `app/server/scripts/ui-check.js`
   signs in, casts a ballot, signs in as the administrator, edits the window and reads live
   counts, capturing nine screenshots in `app/server/docs/screenshots/`. The technique is carried
   over from the first implementation's ui-check script.
5. **A defect the screenshots exposed:** every date rendered in Chinese, because `toLocaleString()`
   follows the host locale and the report is English-only. Fixed by pinning the locale in the
   client's formatting helpers rather than relying on a browser flag; screenshots regenerated and
   now read "29 Nov 2026, 01:14".
6. **Verified total is now 62 automated tests**, all passing.

## 023 — lead → team · **DECISION** the counts in the chapters must be reconciled at assembly

Chapters were written while the suite grew: they say 57, `TEAM.md` says 31, and the true figure is
now 62. The project manager will reconcile every numeric claim in one pass before the PDF is built,
and will not let an agent edit a number it cannot verify itself.

## 024 — lead → team · the client changes three chapter claims

Because `app/web` now exists and has been screenshotted:

- §3's `[[CLIENT-EVIDENCE …]]` block can be replaced by the countdown screenshot and the window
  editor screenshot;
- §5's statement that Vue is named at stack level only is now backed by delivered code;
- §6's reuse row for `legacy/web/…/datetime.js` changes from "planned" to **delivered** — the file
  was copied into `app/web/src/datetime.js` and only `phaseBadge` was realigned to the new phase
  names, which is exactly the "reused almost unchanged" claim.
