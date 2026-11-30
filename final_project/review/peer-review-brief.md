# Review pack — third-party review of rounds 1–3

**Prepared for:** the group members taking the third-party review role (`TEAM.md:67-69`)
**Prepared by:** `peer-reviewer` (agent). This is **review preparation, not a review**: the
findings below are candidates, and the verdict is yours (`TEAM.md:68-69`).
**Date of preparation:** 30 November 2026, 15:20–15:55 (Asia/Shanghai)
**State reviewed:** local git `HEAD 3fe5e88` (2026-11-30 15:31 +08:00). Two warnings before you
rely on any pointer:
1. `HEAD` was `ea4cad8` when I started and `TEAM.md` was rewritten twice during preparation; the
   reviewer role was corrected while I worked. Re-run `git rev-parse --short HEAD` and re-read any
   line number.
2. **The working tree is being edited while this pack was written.** At 15:50 `git status` showed
   uncommitted changes to `app/server/scripts/ui-check.js` (the walkthrough now changes the window
   and throws if the value did not change, and scrolls 07/08 to the right section),
   `app/server/src/crypto.js` and `services/formService.js` (a CSPRNG temporary password and a
   masked user list), and several `app/web` views (accessibility, countdown/status, receipt
   persistence); the nine screenshots under `app/server/docs/screenshots/` were deleted pending
   regeneration; `app/docs/05-ux-design.md` and `app/server/scripts/sms-live-check.js` were new
   untracked files. Those edits appear to close C-04, C-06 and part of C-20 **if they pass**; they
   are not committed, not re-run, and the round report and shell were not updated. The findings
   below describe the committed HEAD. Re-run the checks in §3 before acting on a finding.
   The copies in `final_project/report/src/screenshots/` are still present and are the same files
   (same hashes) for as long as the report directory is untouched.
**Scope of evidence:** so far there is **no report PDF** — only the chapter sources under
`final_project/report/src/`, the round reports, `TEAM.md`, `communications.md`, the code under
`app/`, and the committed screenshots.

Each finding below carries a pointer, a proposed severity, and what would settle it. A finding
with no pointer is an opinion, and there are no opinions in this pack.

**Proposed severities (my judgement, not the verdict):** BLOCKING means "fix before the report is
submitted or before the round is accepted on the record"; ADVISORY means "should fix, does not
stop submission by itself".

**Short version.** The server is in better shape than the paperwork: 62/62 tests pass and the
single-ballot transaction is real (I proved the rollback). The risks are elsewhere: the report is
missing two of the five activities the course names and has no usable diagrams; four unresolved
placeholders remain in its chapters; the round-3 "demonstrable now" table cites screenshots that
do not show what it says; and the round reports were written after round 3, with round 2's report
quoting round 3's numbers.

---

## 1. What to look at first

Ranked by expected damage per minute of your time. Each item names the finding.

1. **The report's chapter set and missing activities — C-01.** `ls final_project/report/src/`
   shows `00-glossary` … `07-conclusion`: no implementation chapter, no validation/testing
   chapter, and no figure is referenced anywhere in the prose. `BRIEF.md:40-59` names the five
   activities the course expects; this is the graded artefact and the gap is large, not a typo.
2. **The four unresolved placeholders — C-02.** Two minutes with `Select-String` shows
   `[[TO BE SUPPLIED]]` / `[[CLIENT-EVIDENCE …]]` in three chapters, one of which still calls the
   delivered client "planned". The team's own glossary says never ship a placeholder
   (`00-glossary.md:42`). This is fatal if it reaches the PDF.
3. **The numbers — C-03.** One command (`cd app/server && node --test`) gives 62 passing tests;
   the report says 57 (twice) and `TEAM.md` says 31. If the PM's arithmetic is wrong in three
   places, check every other number in the chapters.
4. **Round-3's evidence table — C-04.** Two of its nine screenshots do not show what the table
   says. `07-admin-window-editor.png` is byte-identical to `06-admin-forms.png` (same SHA-256),
   and `08-admin-live-count.png` is the top of the admin page — the live counts are only visible
   in `09-admin-audit.png`. The script that produced them never performs the window edit the
   comms log says it performed. Compare the files yourself: it takes one `Get-FileHash`.
5. **Round-3's "with a browser … unaided" claim — C-05.** `grep -n "/users" app/web/src/api.js`
   returns nothing: account provisioning has no client UI, so item 9 of the "demonstrable now"
   table cannot be demonstrated in a browser (item 5's option editing is also API-only). This is
   the sentence that sets the acceptance bar for the whole round.
6. **The round records were written after the fact — C-07, C-08.** `git log` shows all three
   demo reports were added in the round-3 close commit, and round 2's report quotes round 3's
   test count and tests that did not exist at the round-2 commit. `legacy/` was likewise patched
   after round 1 (the refusal audit and the phone column were added in the round-2 commit). This
   decides whether you can accept rounds 1–2 on the record at all.
7. **Two report claims the code refutes — C-06, C-11.** "Phone numbers are masked before leaving
   the process" is false for `GET /api/admin/users`; "the administrator can … see the roll" has no
   endpoint behind it. Both are testable in one API call (`verification-probe.mjs` prints the
   first; the second is a grep).
8. **What a marker sees first if they open the repo — C-17.** `README.md` is in Chinese and
   instructs `cd server` / `cd ../web`; neither directory exists at HEAD (the prototype moved to
   `legacy/`), and there is no README or run instruction for `app/`. The built client is
   git-ignored, so a fresh clone serves no UI.
9. **The account lifecycle — C-20.** A locked account can never be unlocked, there is no password
   change or reset, and five unauthenticated `request-otp` calls with a wrong password lock any
   known username permanently. In an election system that is a disenfranchisement vector, and it
   is not in the limitations table.

If you only do one thing: run the commands in §3 and read C-01, C-02, C-04, C-07.

---

## 2. Candidate findings

The human reviewers decide whether each candidate stands. Pointers are to the state at
`HEAD 3fe5e88`; line numbers are 1-based.

### A. The submitted report (`final_project/report/src/`)

#### C-01 — The report does not yet demonstrate three of the five activities the course names, and the only drawings available are the prototype's
**Proposed severity: BLOCKING**
- **Where:** chapter set `final_project/report/src/` (files `00-glossary.md` … `07-conclusion.md`);
  `TEAM.md:186-187` (dev-impl is assigned `06-implementation.md` and `07-testing.md` — neither
  file exists); `BRIEF.md:40-59` and `BRIEF.md:87-88` (course activities a–e, sample arc includes
  system testing and defects); `report/src/04-design.md:15` ("the class model … shows"),
  `04-design.md:27` ("the sequence model of a cast follows this order"), `05-architecture.md:3`
  ("the layered view is drawn for this section") — no such figures exist for the rebuilt system;
  `report/src/00-glossary.md:46-52` says the eight PNGs in `report/src/figures/` are the
  prototype's and must not be cited; `report/src/figures/fig2_usecase.png` (viewed) shows actors
  "Presiding Officer"/"Auditor" and use case "UC1 Register voter", while
  `report/src/03-requirements.md:63` says those roles and registration were **not** carried
  forward.
- **What is wrong:** the report is requirements + design/architecture + evolution + conclusion.
  Implementation is described only inside the design chapters; validation/testing appears only as
  scattered test ids (`03-requirements.md:31`, `04-design.md:19`, `06-evolution.md:49-57`) — no
  strategy, no results, no defects found, no user testing.
  `Select-String -Path final_project/report/src/0[1-7]-*.md -Pattern 'Figure'` finds no figure
  reference at all. The prose promises drawings that do not exist, and the only
  figure set that exists describes the replaced prototype.
- **Why it matters:** this is the artefact worth 50% of the module. A reader cannot see the
  system's models or its test evidence, and three of the five named activities are absent or
  hidden. Two diagrams (a use case and a state or layered diagram) plus a one-page validation
  chapter would close most of it. Caveat for fairness: `BRIEF.md:42-43` says "some or all" of the
  activities — you may decide the design chapters count as (c) and that only (d) is missing.
  Also note `app/docs/01-specification.md`, `02-use-cases.md`, `03-modules.md`, `04-api.md` were
  committed at `3fe5e88` (after round 3, not reviewed here); if they are folded into the report,
  this finding changes.

#### C-02 — The report still ships unresolved placeholders and a row that calls the delivered client "planned"
**Proposed severity: BLOCKING**
- **Where:** `report/src/03-requirements.md:58`
  `[[CLIENT-EVIDENCE — PM to fill: countdown display, administrator window editor]]`;
  `06-evolution.md:36` "`web/src/views/AdminView.vue` … | Planned: client rebuild | … ([[TO BE SUPPLIED]])";
  `06-evolution.md:78` "The client's end-to-end evidence is [[TO BE SUPPLIED]].";
  `07-conclusion.md:11-12` "…passes its 57 automated tests; the client's evidence is [[TO BE SUPPLIED]].";
  `00-glossary.md:42` "`[[…]]` | An unresolved placeholder | never ship one".
- **What is wrong:** four placeholder occurrences remain in the chapter sources, and Table 6.1
  still presents the client rebuild as planned even though round 3 claims it delivered and
  screenshotted the client (`round-03-demo.md:33`, `communications.md:267-303`).
- **Why it matters:** a submitted report containing "[[TO BE SUPPLIED]]" is visibly unfinished,
  and §3's presentation evidence and §6's reuse inventory are simply not written. The intended
  replacement is already named in `communications.md:298-300`.
- **Settle it:** `Select-String -Path final_project/report/src/*.md -Pattern '\[\['`.

#### C-03 — The report's test count is wrong (57; actual 62), and the charter's is wrong too (31)
**Proposed severity: BLOCKING**
- **Where:** `report/src/03-requirements.md:39` ("the suite has 57 automated tests");
  `report/src/07-conclusion.md:11` ("passes its 57 automated tests"); `TEAM.md:212`
  ("Automated tests | 31"); `team/communications.md:290-291` admits "they say 57, `TEAM.md` says
  31, and the true figure is now 62".
- **What is wrong:** the committed suite has **62** tests, all passing. Counted from source
  (`^test(` per file): `api.test.js` 34, `domain.test.js` 17, `sms.contract.test.js` 11.
  The legacy suite is genuinely 31 — that number belongs to `legacy/`, not to the delivered system.
- **Why it matters:** `BRIEF.md:145-147` requires every factual claim to be true of the code, and
  a test count is the first number a marker checks. The PM already knows and has not fixed it.
- **Settle it:** `cd app/server && node --test` (see §3 and the appendix).

#### C-04 — Round-3's evidence table does not match the committed screenshots, and the walkthrough never performs the window edit it claims
**Proposed severity: BLOCKING** (the round-3 acceptance decision rests on this table)
- **Where:** `rounds/round-03-demo.md:19` (item 6: "edit the countdown window, including while the
  form is live — `07-admin-window-editor.png`; tests D2, F8") and `:20` (item 7: "read live
  per-option counts — `08-admin-live-count.png`; test E3");
  `app/server/scripts/ui-check.js:223-225` (waits for the text "Countdown window", then takes a
  screenshot — no edit, no save), `:227-230` (clicks "Read now", waits for "Total ballots", takes a
  screenshot of the current viewport without scrolling), `:232-236` (scrolls to the bottom for the
  audit shot); `communications.md:278-281` ("signs in, casts a ballot, signs in as the
  administrator, **edits the window** and reads live counts"); screenshots
  `app/server/docs/screenshots/06-admin-forms.png` and `07-admin-window-editor.png`.
- **What is wrong:** `06` and `07` are byte-identical (SHA-256
  `2CEAFD1505CD392D22F15A8FF4DB0E2A1BC3C8E134EFA3420F11D638A17BBADD`, 51,419 bytes each), and
  `07` was captured immediately after `06` with no intervening action. `08` differs from `06` only
  in a 10×33-pixel scrollbar strip (sampled pixel diff 14/66,568; bounding box x1242–1251,
  y326–358) — it shows the top of the admin page, not the live-count table; the counts are
  visible only in `09-admin-audit.png`, which is taken after scrolling to the bottom. The audit
  rows in `09` contain no `form.updated` entry, which the server writes on a window edit
  (`formService.js:139`), so the edit claimed in `communications.md:279` did not happen.
- **Why it matters:** the round report's §1 is the basis on which the Group Leader accepts the
  round (`TEAM.md:123-127`), and a duplicated screenshot is the first thing a suspicious reader
  will hash. The **server** window rule is tested (D2, F8); it is the **client** save path that is
  unverified. Fix: make `ui-check.js` actually change the window before shot 07, scroll to the
  live-count card before shot 08, and regenerate.
- **Settle it:** `Get-FileHash app/server/docs/screenshots/06-admin-forms.png, .../07-admin-window-editor.png`
  (same hash); read `ui-check.js:216-236`; view `08` and `09`.

#### C-05 — "With a browser … unaided" is false for account provisioning and partly false for option editing
**Proposed severity: BLOCKING** (for accepting round 3 as written)
- **Where:** `rounds/round-03-demo.md:10` ("Hand this round to the Group Leader with a browser and
  they can do all of the following unaided"); item 9 `:22` ("Create an account for a new voter …
  tests A7–A10"); item 5 `:18` ("create, edit and delete forms and options");
  `app/web/src/api.js:43-71` (the client API has no `/api/admin/users` call);
  `app/web/src/views/AdminView.vue` (no user-provisioning form anywhere; options can be added at
  `:130-148` and removed at `:150-162`, with the add/remove UI at `:347-357`, but there is no edit
  control); `app/web/src/api.js:65` defines `updateOption`, which no view calls (grep);
  `app/server/src/routes/admin.js:36-38` exposes `PATCH /api/admin/options/:id` but no test
  exercises it (no test calls `PATCH /api/admin/options/:id`; the tests only add options via POST).
- **What is wrong:** item 9 cannot be done in the browser at all, and item 5's "edit … options"
  cannot either. The capabilities exist in the API (`A7–A10`; `formService.updateOption`), but
  the report claims the browser. `rounds/DEMO-REPORT-TEMPLATE.md:27-28` defines §1 as "something
  the Group Leader could do right now if handed the machine".
- **Why it matters:** the accepting body will try the demo and fail on item 9; the underlying
  capability is real, so this is a wording/UI decision rather than a server defect. Either add a
  minimal users panel and option edit, or rewrite the sentence and drop item 9 from the browser
  list (it would still be justified by tests A7–A10).

#### C-06 — The report claims phone numbers are masked before leaving the process; the admin users endpoint returns them in full
**Proposed severity: BLOCKING**
- **Where:** `report/src/05-architecture.md:16` ("phone numbers are masked before leaving the
  process"); `app/server/src/services/formService.js:219-224` (`listUsers` returns `phone` raw);
  `app/server/src/routes/admin.js:59-61`; the same report chapter's security section (§5.2).
- **What is wrong:** as an administrator, `GET /api/admin/users` returns
  `["+85291230000","+85291230001","+85291230002","+85291230003"]` (probe P1). Masking does exist
  elsewhere — `crypto.js:80-84` `maskPhone`, used by sign-in (`authService.js:60,63,127`) and the
  audit detail.
- **Why it matters:** it is a security claim in the architecture chapter, refuted by one
  authenticated request. Fix the sentence ("masked in sign-in responses; administrators see the
  account list") or mask the endpoint — but then the administrator cannot read the numbers they
  are supposed to contact.
- **Settle it:** `node final_project/review/verification-probe.mjs` (P1).

### B. Round records and process

#### C-07 — Round 2's report describes the round-3 system, and all three round reports were written after round 3
**Proposed severity: BLOCKING** (for accepting rounds 1–2 on the record)
- **Where:** `rounds/round-02-demo.md:44` ("Automated tests in `app/server` | 62 passing");
  `round-02-demo.md:19` (item 7: "One-time codes are stored as a keyed digest, never in clear |
  tests A5, A6"); `round-02-demo.md:14` (item 2 cites test C6).
- **Evidence:** at the round-2 commit `29083ea` the suite was **53** tests (`api.test.js` 25 +
  `domain.test.js` 17 + `sms.contract.test.js` 11, counted from `git show 29083ea:app/server/test/*.js`);
  `hashOtp`, tests A5/A6/A7, F7 and `createUser` first appear in the round-3 commit `e24c800`
  (`git log -S`); at `29083ea` `authService.js` inserted the **clear** OTP code into the `otp`
  table; and all three demo reports first appear in commit `ea4cad8`
  ("Round 3 close: … per-round prototype reports",
  `git log --oneline -- final_project/rounds/round-0*-demo.md`) although each is dated 30 November
  and addressed to the Group Leader as that round's deliverable.
- **What is wrong:** round 2's §1 and §4 quote round 3's numbers and round 3's tests, so the
  record of what round 2 delivered is wrong; the reports are reconstructions, not contemporaneous
  records. (Round 2's §3 "not working" is consistent with round 2; it is §1/§4 that overstate.)
- **Why it matters:** `TEAM.md:123-127` makes these reports the Group Leader's decision documents.
  If you accept round 2 on a report that quotes work done later, the acceptance is not evidence
  of anything. Fix: correct round-02's numbers and tests, and add one sentence stating the reports
  were assembled at round-3 close.

#### C-08 — `legacy/` is not the round-1 prototype: it was patched after the round-1 review
**Proposed severity: ADVISORY** (damaging to the process story, not to the submitted report's wording)
- **Where:** `git log --oneline -- legacy/` shows `legacy/` first appears in the round-2 commit
  `29083ea`. Diffs against the round-1 tree (`be51e63`):
  - `git diff be51e63:server/src/services/votingService.js 29083ea:legacy/server/src/services/votingService.js`
    → 39 insertions, 4 deletions: the `recordRejection` / `vote.rejected` audit-after-rollback was
    **added** (`legacy/server/src/services/votingService.js:38-45,113-118`);
  - `git diff be51e63:server/src/db.js 29083ea:legacy/server/src/db.js` → 20/9: the `users.phone`
    column and its migration were **added** (`legacy/server/src/db.js:15,125-132`; the comment at
    `:125` literally says "CR-6 (Round 2)");
  - `git diff be51e63:server/src/services/resultService.js 29083ea:legacy/server/src/services/resultService.js`
    → 5/2: the closed-only results check was **added**
    (`legacy/server/src/services/resultService.js:22-28`, comment: "This used to let auditors and
    administrators bypass the check").
- **What is wrong:** the reports present `legacy/` as the first implementation and quote round-1
  findings against it — e.g. `rounds/round-01.md:51` "There is no phone field" and
  `rounds/round-01-demo.md:25` "no phone number anywhere" — but the preserved tree now contains
  the phone column and the fixes. `report/src/02-process.md:32` says "The first implementation is
  kept in `legacy/`", which is true only in the sense that most files are unchanged; the three
  that carry the review fixes are not.
- **Why it matters:** the evolution/reuse story is built on this artefact, and a reader who checks
  the round-1 claims against the tree gets a contradiction. Fix: add a one-paragraph
  `legacy/README` saying the tree is the round-1 implementation **with the round-1 review fixes
  applied**, and say so in `02-process.md` §2.4 / `06-evolution.md` §6.2.

#### C-09 — No Group Leader verdicts are recorded for rounds 1–2, and no customer-authored record exists for the round-1 decisions
**Proposed severity: ADVISORY** (high)
- **Where:** `rounds/round-01-demo.md:46-47`, `round-02-demo.md:62-63`, `round-03-demo.md:68-69`
  — every verdict checkbox is empty; `rounds/round-01.md:6` "**Status:** awaiting customer
  evaluation"; the only record of the customer withdrawing CR-7 and directing the rewrite is a
  PM-authored log entry (`team/communications.md:45-60`, especially `:47`), repeated as fact in
  `report/src/01-introduction.md:19` and `02-process.md:22`; a grep for `ACCEPTED`/`REJECTED`
  finds only the request wording (`round-01.md:91`) and the customer analyst's recommendations
  (`final_project/review/increment-01.md`).
- **What is wrong:** rounds 2 and 3 proceeded as if rounds 1–2 had been accepted, but no verdict
  from the Group Leader (who owns it, `TEAM.md:65`) and no answering verdict from the Customer
  (`TEAM.md:66`, "judges each round") is in the tree. `report/src/07-conclusion.md:20` even
  claims "an acceptance argument rested on a test, a recorded command or a screenshot".
- **Why it matters:** you are being asked to review round 3 after two rounds were treated as
  accepted without a recorded decision. You can legitimately record the verdicts now — that is
  your role — but the customer's round-1 decisions (withdraw CR-7, order the rewrite) should be
  confirmed in the customer's own words, because the customer is the source of the requirements
  in the report.

#### C-10 — The report calls the prototype "the first increment" and never uses the word "prototype"
**Proposed severity: ADVISORY** (high)
- **Where:** `report/src/02-process.md:5,7,22,26,32`, `03-requirements.md:5`,
  `05-architecture.md:28`, `07-conclusion.md:21`; `grep -n "prototype" final_project/report/src/*.md`
  finds nothing. Contrast `TEAM.md:100-121` (especially `:102` "conflating them is one of the
  easiest ways to lose marks" and `:119-121` "the report must say this plainly") and the round-1
  report (`rounds/round-01-demo.md:6,51-57`, "evolutionary prototype").
- **What is wrong / caveat:** the report consistently calls round 1's output "the first
  increment", which is exactly the conflation the charter warns against. But `TEAM.md:33` itself
  says "an increment was **replaced** by a rewrite", mirroring the report's wording, so the
  charter is inconsistent with its own §3. The finding is therefore a consistency issue the team
  must settle: if the §3 story is the intended one (round 1 = evolutionary prototype, rounds 2–3 =
  increments), the report's §2 must say so.

#### C-19 — The review templates still name the agent as the reviewer
**Proposed severity: ADVISORY** (small, but visible in the pack you are using)
- **Where:** `rounds/DEMO-REPORT-TEMPLATE.md:22` ("**Third-party review:** Other Group Leader
  (`peer-reviewer`)") and `:59-62`; `rounds/round-01-demo.md:4`, `round-02-demo.md:4`,
  `round-03-demo.md:4` (same header). `TEAM.md:68-69` now says the reviewers are group members
  and the agent only prepares; `TEAM.md:142` still says "third-party review by the Other Group
  Leader"; `TEAM.md:95` says "Seven agents: … three design" while its own table lists four design
  agents (`dev-req`, `dev-design`, `dev-evo`, `dev-ux`).
- **What is wrong:** the documents the PM will keep using assign your review to an agent. Replace
  the role/names in the templates and round headers; also fix the two internal inconsistencies in
  `TEAM.md`, since the reviewers are being asked to trust the charter.

### C. Code and client

#### C-11 — The report says the administrator can "see the roll"; no endpoint returns roll membership
**Proposed severity: ADVISORY**
- **Where:** `report/src/01-introduction.md:11` ("…open and close a form, **see the roll** and live
  turnout, and read the audit trail"); `app/server/src/services/formService.js:304-323`
  (`adminDetail` returns `votersOnRoll` / `votersVoted` counts only); no route returns roll rows
  (the only form-detail admin route is `routes/admin.js:15-17`); `formService.listUsers`
  (`:219-224`) lists accounts, not a form's roll.
- **What is wrong:** the administrator can see *how many* are on the roll and how many voted, not
  *who*. Probe P2 shows the roll has 4 members but nothing exposes their identity.
- **Why it matters:** another claim the code does not implement; a marker asking "show me the
  roll" cannot be satisfied. Either add the query (small) or change the sentence to "counts of the
  roll".

#### C-12 — The window-edit rule is narrower than the report says, and the code refuses more than the rule says
**Proposed severity: ADVISORY**
- **Where:** `report/src/03-requirements.md:30` ("an administrator may edit a draft form's window
  and **shorten** an open window only to a future time"), `03-requirements.md:33` and
  `rounds/round-03-demo.md:54-60` ("window editable while live but never so as to stop voting");
  `app/server/src/services/formService.js:124-130` (when status is `open`, the check is applied to
  **every** edit, using the resulting window).
- **What is wrong (measured):** (a) extending an open window is allowed (P5: 200), and moving
  `opens_at` earlier is allowed (P5: 200) — "shorten only" is not what the code does; (b) if an
  open form's window has already lapsed (status still `open`), a title-only or note-only PATCH is
  refused with `window_would_stop_voting` (P4: 409 for both `{title}` and `{note}`), with the
  misleading message "This change would stop voting on a live form". After closing, all edits are
  refused (`formService.js:108-110`), so a typo in a lapsed form's title can never be fixed.
- **Why it matters:** the chapter's rule is inaccurate in both directions, and the error message
  misdescribes a non-window edit. Restrict the check to changes that actually move the window past
  "live", and correct the wording; then the P4/P5 results become the evidence for the corrected
  rule.

#### C-13 — `liveCounts` re-implements the tally instead of using `domain/tally.js`, contradicting the layering claim
**Proposed severity: ADVISORY**
- **Where:** `app/server/src/services/formService.js:331-355` decrypts and counts inline;
  `app/server/src/domain/tally.js:11-31` is the counting rule that `reportService.js:31` uses;
  `report/src/05-architecture.md:8-9` says services "must not restate a rule the domain decides";
  `report/src/05-architecture.md:24` lists the residual rules in services but not this one;
  `report/src/06-evolution.md:59-61` claims the extraction "separates decisions from data access".
- **What is wrong:** there are now two counting implementations, with different shapes (live counts
  are unsorted, have no share, and handle failures on a separate path). They agree today; the
  chapter's claim that they cannot be restated is testable and false.
- **Why it matters:** the layering claim is one of the report's best arguments, and this is the
  counter-example a sharp reader will find. Calling `tally()` from `liveCounts` removes it.

#### C-14 — Window changes are audited by field name only, so the audit cannot reconstruct the window that applied to earlier ballots
**Proposed severity: ADVISORY**
- **Where:** `app/server/src/services/formService.js:135-139` writes
  `form.updated {id}: window` (changed field names only, no before/after values);
  `report/src/06-evolution.md:76` says "Voting may be extended or shortened while live; changes
  are audited, but earlier ballots were cast under a different window"; `report/src/04-design.md:15`
  makes the audit trail the record.
- **What is wrong:** the trail records *that* the window changed, not what it changed to or from.
  The limitation sentence leans on audit evidence that does not exist.
- **Why it matters:** for an election, the window is part of the question asked. Either store old
  and new `opens_at`/`closes_at` in the audit detail (small change) or soften the sentence.

#### C-15 — The single-vote transaction is tested serially only; test C6 is not a concurrency test
**Proposed severity: ADVISORY**
- **Where:** `app/server/test/api.test.js:259-294` (test C6, titled "two simultaneous vote requests
  produce exactly one ballot"); the test's own comment `:263-266` admits "both requests are issued
  in the same process, so the event loop serialises them … A true multi-process race remains
  untested"; `report/src/04-design.md:27` ("cannot interleave with another writer");
  `report/src/06-evolution.md:72` admits no test races two processes.
- **What is true and what is not:** the atomicity claim itself is true — I verified that when the
  in-transaction audit write fails, the ballot insert and the roll update both roll back
  (probe P6; `04-design.md:27` "Either both writes land or neither does"). What is untested is the
  cross-process contention that `BEGIN IMMEDIATE` exists for. A two-process harness (two Node
  processes on one DB file, racing) would turn the claim into evidence; the current test would
  pass even without the transaction.
- **Why it matters:** CR-6 is the customer's central requirement; when a marker asks "what happens
  with two servers?", the honest answer is currently "we don't know — no test".

#### C-16 — The delivered client has no automated tests; its only verification is a screenshot script outside `npm test`
**Proposed severity: ADVISORY**
- **Where:** `app/web/package.json` (scripts are `dev`, `build`, `preview` only — no `test`);
  `app/server/package.json:10` (`"test": "node --test"` runs the server suite only);
  `app/server/scripts/ui-check.js:25-29` (needs Windows Edge at a hard-coded path), `:97-105`
  (only waits for a few strings; not a behavioural assertion).
- **What is wrong:** the 62 tests are all server-side. The client is verified only by a manual
  screenshot script that no marker will run from `npm test` and that writes into the evidence
  directory. This is why C-04 and C-05 were not caught earlier.
- **Why it matters:** a broken template passes all 62 tests. If the client is the round-3
  deliverable, it needs at least a few scripted browser assertions (the ui-check script could exit
  non-zero on the behaviours it already waits for, and be wired as a separate `npm run e2e`).

#### C-17 — The repository's README documents the prototype, not the delivered system; there is no instruction for running `app/`, and the built client is not committed
**Proposed severity: ADVISORY** (high — first thing a marker who opens the repo sees)
- **Where:** `README.md:6-9` (Chinese), `README.md:27-35` (`cd server && npm install`,
  `cd ../web && npm install`, `cd ../server && npm start` — those paths do not exist;
  `Test-Path server` → False), `README.md:41-48` (V1001/O2001/A3001/U4001 demo accounts — the app
  seeds `admin`/`alice`/`ben`/`cathy`), `README.md:98-100` ("31 tests"),
  `README.md:120-139` (`/api/elections`, `/api/admin/elections`), `README.md:241`; the five
  prototype documents remain at `docs/01-requirements.md` … `05-evolution.md` (F/NF/D ids);
  `.gitignore:27,30` ignores `app/server/data/` and `app/web/dist/`, and `git ls-files` shows
  0 tracked files under each — so a fresh clone has no client bundle (`app/server/src/index.js:29`
  then serves no UI); no file under `final_project/` gives the app's run commands
  (`grep -n "npm run build\|npm start\|cd app/" final_project` finds only
  `round-03-demo.md:52` "vite build"); `BRIEF.md:103` shows the repository URL is a submitted
  field.
- **What is wrong:** the landing page of the repository describes and prescribes the replaced
  prototype. It is also the only repository documentation a marker will find for running anything.
- **Why it matters:** the report and rounds describe a system that a reader cannot easily run, on
  a repository whose front page describes a different system. Fix: a short root README for `app/`
  (install, `npm run build` in `app/web`, `npm start` in `app/server`, demo accounts, SMS mode),
  and move or label the prototype README/docs under `legacy/`. Note `app/docs/*` now documents the
  rebuilt system and should be linked.

#### C-18 — `TEAM.md` §7 "Facts that may be cited (all verified in this workspace)" is stale
**Proposed severity: ADVISORY**
- **Where:** `TEAM.md:212` ("Automated tests | 31" — the app has 62); `:216` ("Screenshots | 8,
  produced by `server/scripts/ui-check.js`" — the app has 9, produced by
  `app/server/scripts/ui-check.js`); `:217` ("Git commits | 3" — `git rev-list --count HEAD` is 9;
  the three listed hashes are the prototype's commits); `:214` ("Hand-written application code |
  3,469 lines (server/src 1,410 · web/src 1,317 · tests 742)" — measured at HEAD: 1,318 / 1,123 /
  642 = 3,083 line-counted lines; the method may differ by a few, not by 400); `:218`
  ("Requirements | F1–F14, NF1–NF6, D1–D5" — the delivered system uses CR-1…CR-6; the F/NF/D ids
  belong to `legacy/`, `00-glossary.md:5-10,36-39`).
- **What is wrong:** the charter says these were verified in this workspace; they describe the
  prototype. One of them (31) has already leaked into `communications.md:290-291` and another (57)
  into two report chapters (C-03).
- **Why it matters:** agents are told to cite these numbers (`TEAM.md:228`, working agreement 2).
  Either make §7 the delivered system's facts or label the table "prototype (round 1)".

#### C-20 — Account lifecycle is incomplete: permanent lockout with no recovery, no password change/reset, and a weak temporary-password generator
**Proposed severity: ADVISORY** (security/availability; not claimed by the report, not in the
limitations table)
- **Where:** `app/server/src/config.js:24` (`OTP_MAX_ATTEMPTS = 5`);
  `app/server/src/services/authService.js:30-38` — the lock check runs **before** the password
  check, and a wrong password increments `failed_attempts`; `:40` resets the counter only after a
  correct password; nothing resets it later; no route resets or unlocks
  (`grep -rn "failed_attempts" app/server/src` finds only the schema (`db.js:27`) and
  `authService.js`; no unlock or password route exists in `routes/*.js`); `app/server/src/services/formService.js:196` generates the provisioned
  account's password with `Math.random()`, not a CSPRNG; there is no password-change endpoint, so
  that temporary password is permanent.
- **What I measured:** five `POST /api/auth/request-otp` calls for `alice` with a wrong password
  returned 401 five times; the sixth call **with the correct password** returned
  `403 {"error":"account_locked", …}`; a different account still signed in. The account has no
  route back.
- **Why it matters:** (a) anyone who knows a username can lock any voter or administrator out of
  the election with five unauthenticated requests — a denial-of-service and disenfranchisement
  vector; (b) a locked user cannot be recovered by the administrator; (c) a provisioned account's
  password is generated by a non-cryptographic PRNG and can never be changed. The report's
  limitations table (`06-evolution.md:69-76`) does not mention any of this. Fix: reset the counter
  on a successful sign-in, expire the lock (or let an administrator unlock), use
  `crypto.randomBytes` for the temporary password, and add a password-change path — or add the
  limitation.

### D. Evidence summary for §2

**Proposed BLOCKING (7):** C-01, C-02, C-03, C-04, C-05, C-06, C-07.
**Proposed ADVISORY (13):** C-08, C-09, C-10, C-11, C-12, C-13, C-14, C-15, C-16, C-17, C-18,
C-19, C-20.

---

## 3. Claims worth challenging

How to read this table: the claim, where it is made, the command or file that settles it, and
what I found. "Confirmed" means I ran the check; "refuted" means the check contradicts the claim.
Everything was run on 2026-11-30 between 15:20 and 15:45, Node v24.20.0, on the working tree at
`HEAD 3fe5e88`.

| # | Claim | Where | How to settle it | What I found |
|---|---|---|---|---|
| 1 | "62 automated tests pass" / "the suite has 57 automated tests" (and `TEAM.md` says 31) | `round-03-demo.md:50`; `03-requirements.md:39`; `07-conclusion.md:11`; `round-02-demo.md:44`; `TEAM.md:212` | `cd app/server && node --test`; `cd legacy/server && node --test` | App: **62 tests, 62 pass, 0 fail**. Legacy: **31 tests, 31 pass**. So round-03's 62 is right; the report's 57 and the charter's 31 are wrong for the delivered system. |
| 2 | "the walkthrough … edits the window and reads live counts, capturing nine screenshots" | `communications.md:278-281` | Read `app/server/scripts/ui-check.js:216-236`; hash the screenshots; check `09-admin-audit.png` for a `form.updated` row | **Refuted** for the edit: the script waits for the heading and screenshots; it never saves a window. The audit image shows no `form.updated`. "Reads live counts" is true (the script clicks Read now), but its screenshot does not show the counts (C-04). |
| 3 | "9 screenshots produced by the walkthrough" | `round-03-demo.md:51` | `Get-FileHash` on the nine files | 9 files, but **7 distinct views**: `07` = `06` (identical SHA-256); `08` = `06` except a scrollbar strip. |
| 4 | "phone numbers are masked before leaving the process" | `05-architecture.md:16` | `node final_project/review/verification-probe.mjs` (P1) | **Refuted**: `GET /api/admin/users` returns full numbers for all four accounts. |
| 5 | "the administrator can … see the roll" | `01-introduction.md:11` | grep routes/services for roll rows; `verification-probe.mjs` P2 | **Unsupported**: only `votersOnRoll`/`votersVoted` counts exist (`formService.js:304-323`). |
| 6 | "one transaction per ballot … either both writes land or neither does; a refusal is audited after the rollback" | `04-design.md:27`; `05-architecture.md:22` | `verification-probe.mjs` P6; read `voteService.js:16-32,62-70` | **Confirmed for the decision path**: with the in-transaction audit write made to fail, the ballot insert and the roll update both rolled back (0 rows each; `castBallot` threw). The refusal audit is deliberately outside the transaction, exactly as the chapter says. |
| 7 | "the countdown is driven by the server's `remainingMs`" | `round-03-demo.md:15`; `04-design.md:23` | `formService.js:8-22`; `Countdown.vue:19-40` | **Confirmed**: `shape()` returns `timeRemaining(form, now).ms`; the client resynchronises to it and re-reads the form at zero. |
| 8 | "results for closed forms only, for every role" / "live counts administrator-only" | `round-03-demo.md:17,20`; `06-evolution.md:75` | `reportService.js:18-20`; `routes/admin.js:11-13`; tests E1/E2/E3 | **Confirmed** (E1 403, E2 403, E3 403 for voter and 200 for admin). |
| 9 | "one-time codes are stored as a keyed digest, never in clear" / tests A5, A6 | `round-02-demo.md:19`; `03-requirements.md:31` | `crypto.js:31-33`; `authService.js:45-46`; test A5 | **Confirmed at HEAD, but false for the round-2 commit** (`29083ea` stored the clear code). See C-07. |
| 10 | "the client was built with Vite, ~95 kB (34.85 kB gzip)" | `round-03-demo.md:52` | `Get-ChildItem app/web/dist/assets`; gzip the asset | Raw bundle **94,683 bytes ≈ 95 kB — confirmed**. The gzip figure (34.85 kB) I did **not** reproduce — treat as unverified. |
| 11 | "the customer withdrew CR-7 and directed a rewrite" | `02-process.md:22`; `01-introduction.md:19`; `06-evolution.md:11` | Search `final_project/` for a customer-authored verdict; `round-01.md:6` | **No customer-written record**: only the PM's decision log (`communications.md:45-60`) and a round-1 status that still reads "awaiting customer evaluation". See C-09. |
| 12 | "`datetime.js` was reused almost unchanged; only `phaseBadge` was realigned" | `communications.md:301-303`; `round-03-demo.md:33` | `git diff --no-index legacy/web/src/datetime.js app/web/src/datetime.js` | **Overstated**: 20 insertions / 3 deletions — the locale pin (`en-GB`) and a new `splitRemaining()` were also added. The reuse claim is directionally true but "only phaseBadge" is not. |
| 13 | Round-03 §5's two decisions: (1) the deterministic voter hash is linkable by the key holder; (2) countdown counts to opening then closing, and a live window can never be edited so as to stop voting | `round-03-demo.md:54-60` | `crypto.js:51-53`; `05-architecture.md:21`; `window.js:54-59`; `Countdown.vue:44-48`; `formService.js:124-130` | (1) **Accurate**: `voterHash` is a deterministic HMAC of form id + username under `APP_KEY`; key + DB links ballots to names. (2) The countdown default is **accurate**; the window rule is enforced but the check is **over-broad** (it refuses non-window edits on a lapsed open form — see C-12). Note that §5 itself makes no claim about the client; the client claims are in §1. |
| 14 | "turnout 75% of 4 on the roll" (as displayed) | `app/server/docs/screenshots/05-results.png` | `verification-probe.mjs` P2, P3; `db.js:173-175`; `formService.js:87-89` | **Numerically right, conceptually odd**: the roll contains the administrator account (4 members: 3 voters + admin); all 3 voter accounts voted, so turnout reads 75%. The administrator can also cast a ballot (P2: `admin canVote: true`). Decide whether "every account is on the roll" is intended (`06-evolution.md:74` says it is) and whether a turnout figure that counts administrators is what you want published. |
| 15 | The delivered sign-in sends "a one-time code … by SMS to the phone number on the account" | `01-introduction.md:11`; `03-requirements.md:30` | `config.js:40-41`; `authService.js:58-64` | **True as designed, not as delivered by default**: `SMS_MODE` defaults to `mock`, so nothing is sent and the code is returned in the response and shown on screen (`02-one-time-code.png`). `05-architecture.md:31` and `06-evolution.md:73` disclose mock-only. Ask the customer whether CR-6 is "met" on this basis; round 1 itself assessed CR-6 as only partly met for this reason. |
| 16 | "31 tests in the first implementation" | `round-01-demo.md:32` | `cd legacy/server && node --test` | **Confirmed**: 31/31 pass. (But `legacy/` is a patched copy — C-08.) |
| 17 | Lecture citations: Lecture 2 p.7 and p.9; Lecture 7 p.42 | `02-process.md:5,26`; `05-architecture.md:30`; `TEAM.md:14,31` | `_extract/Lecture_2_Software_Processes.txt:76`; `_extract/Lecture_7_Design_and_Implementation.txt:430-445` | **Quotes confirmed, page numbers not verified** (the PDF page numbering is not in the text extract; see §4). |
| 18 | "the first implementation … its 31 tests and 8 diagrams remain evidence in the report" | `TEAM.md:28`; `02-process.md:32` | `report/src/figures/`; `00-glossary.md:46-52` | **Contradicted by the team's own evidence rules**: the eight diagrams are the prototype's and the glossary forbids citing them; no chapter references any figure. See C-01. |

**What I checked and found sound (do not spend time re-checking):**
- Server suite: 62/62 passing (`node --test`), including 17 pure domain tests with real boundary
  assertions (`domain.test.js:32-43`: exactly `closes_at` is ended, exactly `opens_at` is open).
- The single-ballot transaction is real: probe P6 shows the ballot insert and the roll update roll
  back together when the in-transaction audit write fails; the unique index is at `db.js:66`;
  `voteService.js` casts inside one `BEGIN IMMEDIATE` (`db.js:119-129`).
- Refusals are audited after the rollback with a reason code (`voteService.js:24-31`; test C5).
- OTPs are stored as keyed HMAC-SHA-256 digests and compared in constant time (`crypto.js:31-33`,
  `authService.js:80`; test A5); passwords are salted scrypt (`crypto.js:7-18`).
- The window rule is single-sourced: `shape()` and `canAcceptVotes()` both call `timeRemaining()`
  (`formService.js:11`, `window.js:43`), and the client countdown does not decide anything
  (`Countdown.vue:1-9,24-40`).
- Results are closed-only for every role and live counts are admin-only (tests E1–E3;
  `reportService.js:18-20`; `routes/admin.js:11-13`).
- The receipt endpoint reveals only whether a ballot was recorded (`voteService.js:81-88`; test
  C4), and the phone is masked in sign-in responses (`crypto.js:80-84`; test A1).
- The part of `legacy/` reuse that can be checked is genuine: `crypto.js` is near-identical
  (scrypt format, HMAC voter hash, AES-256-GCM, receipt alphabet); the transaction order in
  `voteService.js` follows `legacy/.../votingService.js`; `window.js` differs only on the closing
  boundary (`legacy/server/src/services/window.js:27` uses `now > until`; `app/.../window.js:25`
  uses `now >= until`).
- The committed screenshots 01–06 and 09 are real browser captures of working screens (viewed):
  sign-in, the demo code notice, a ticking countdown, a recorded ballot, closed-form results, the
  admin window editor and the audit trail.

---

## 4. What I could not check (and why)

1. **No report PDF or assembly script.** There is no `final_project/report/out/*.pdf` and no build
   script for the chapters; I reviewed the Markdown sources only. I could not check pagination,
   figure placement, the cover page, or Turnitin similarity. `BRIEF.md:29-30` gives the submission
   date as 8 December 2026.
2. **Presentation and logbook are empty.** `git ls-files final_project/presentation` and
   `final_project/logbook` both return 0 tracked files. They are outside rounds 1–3, but they are
   submission deliverables (`BRIEF.md:113-120`) and currently do not exist.
3. **I did not run the browser walkthrough.** `ui-check.js` spawns Windows Edge and writes into
   `app/server/docs/screenshots/` — outside the review directory I was allowed to write to, and it
   would overwrite the evidence. I verified the screenshots by hashes and pixel comparison instead
   (see C-04). The flip side: I have not seen the client save a window in a browser; C-04 is
   partly a "not demonstrated", not a "proved broken".
4. **No live SMS check.** The Textbelt contract is verified only against the code's transcription
   of the provider's documentation; the contract tests are offline by design (`sms.contract.test.js`,
   `05-architecture.md:31`). I did not call textbelt.com or send a text.
5. **Lecture page numbers.** `Lecture_2` and `Lecture_7` are outside the repository and the text
   extract has no page markers; I confirmed the quoted sentences, not "p.7"/"p.42".
6. **The public GitHub repository.** I only have the local git history (`git rev-list --count HEAD`
   = 9 at `3fe5e88`); I did not clone or read the remote. The pushed state may differ from the
   working tree.
7. **The humans' actual decisions.** No customer-authored verdict and no Group Leader verdict for
   rounds 1–2 exists in the tree (C-09); only the PM's log entries. I cannot tell whether the
   customer said what the log says they said.
8. **Client behaviour beyond the screenshots.** No client test suite exists (C-16), so tab
   switching, error states, the save-window path, and reload behaviour are verified only by
   reading `app/web/src`. A browser run is the right next step and is cheap for you to do.
9. **Concurrency.** Everything ran in one Node process; I could not test two processes writing to
   one database file (C-15).
10. **The workspace moved during preparation.** `HEAD` went `ea4cad8` → `00b889a` → `3fe5e88`;
    `TEAM.md` was rewritten (the reviewer role was corrected while I worked) and `app/docs/*`
    (specification, use cases, module design, API) was committed at `3fe5e88`. Those are
    post-round-3 materials; I did not review them. If they are folded into the report, C-01 changes.
    Re-run `git rev-parse --short HEAD` before relying on a line number.
11. **`legacy/server/data/election.db*` is committed** (three tracked binary files) while the app's
    data directory is ignored; I did not inspect that binary. Whether a runtime database belongs in
    the repo is a hygiene question, not a defect.

---

## 5. Verdict — for the human reviewers to complete

*This section is deliberately blank. The decision belongs to the group members taking the review
role, not to the preparation agent (`TEAM.md:65-69`).*

**Reviewers completing this review:** [[REVIEWER 1 — name]] · [[REVIEWER 2 — name]]

**Date:**

| Round | Verdict | Reasons (finding ids) |
|---|---|---|
| Round 1 — evolutionary prototype (`legacy/`) | accept / accept with advisories / reject | |
| Round 2 — increment 1 (`app/server`) | accept / accept with advisories / reject | |
| Round 3 — increment 2 (`app/web` + account provisioning) | accept / accept with advisories / reject | |

**Is the artefact acceptable to continue to submission once the blocking items are fixed?**
- [ ] Yes
- [ ] No — reasons:

**Blocking items I require before submission:** (C-__ …)

**Advisory items accepted as recorded:** (C-__ …)

**Anything else the Group Leader should hear that is not a finding:**

Signature: ______________________________  Date: ____________________

---

## Appendix — commands used

All run from the repository root on 2026-11-30, Node v24.20.0 (Windows).

```powershell
# Test suites (the numbers quoted in C-03 / claims 1 and 16)
cd app/server ; node --test          # tests 62, pass 62, fail 0
cd ../../legacy/server ; node --test # tests 31, pass 31, fail 0

# API-level checks behind C-06, C-11, C-12, C-13, C-15, C-20 (in-memory DB; writes nothing)
node final_project/review/verification-probe.mjs

# Screenshot evidence behind C-04
Get-FileHash app/server/docs/screenshots/06-admin-forms.png,
             app/server/docs/screenshots/07-admin-window-editor.png,
             app/server/docs/screenshots/08-admin-live-count.png -Algorithm SHA256
# 06 and 07 share 2CEAFD1505CD392D22F15A8FF4DB0E2A1BC3C8E134EFA3420F11D638A17BBADD

# Round-report and legacy provenance behind C-07 / C-08
git log --oneline -12
git log --oneline -- final_project/rounds/round-0*-demo.md     # all three: ea4cad8
git log --oneline -- legacy/                                   # only: 29083ea
git log --oneline -S "hashOtp" -- app/server/src/crypto.js     # only: e24c800
git log --oneline -S "createUser" -- app/server/src/services/formService.js
git diff --stat be51e63:server/src/services/votingService.js 29083ea:legacy/server/src/services/votingService.js
git diff --stat be51e63:server/src/db.js 29083ea:legacy/server/src/db.js
git diff --stat be51e63:server/src/services/resultService.js 29083ea:legacy/server/src/services/resultService.js

# Report completeness behind C-01 / C-02
Select-String -Path final_project/report/src/*.md -Pattern '\[\['     # 4 placeholders
Select-String -Path final_project/report/src/*.md -Pattern 'Figure'   # no figure references
Get-ChildItem final_project/report/src                                # no implementation/testing chapter

# Repository run instructions behind C-17
Test-Path server ; Test-Path web                                      # both False
git check-ignore -v app/web/dist/index.html app/server/data/vote.db
```

The pixel comparison in C-04 was done with Pillow 12.3.0: both images are 1254×847; `06` vs `07`
differ in 0 of 66,568 sampled pixels; `06` vs `08` differ in 14 (bounding box x1242–1251,
y326–358, the scrollbar).

The account-lockout result in C-20 came from five `POST /api/auth/request-otp` calls for `alice`
with a wrong password (five 401 responses), then the same call with the correct password
(`403 account_locked`), against an in-memory database.
