# Increment 01 — customer review of the Election Management and Voting System

Prepared by the **customer analyst / proxy**. The human customer owns acceptance; every
verdict below is a **recommendation**, and the evidence column is purely factual.

- System reviewed: `project_election/` (current working tree), 2026-11-30.
- Stories reviewed: `final_project/team/user-stories.md` (DRAFT — if the human customer
  rewrites an acceptance criterion, the recommendation for that story must be re-derived).
- Automated suite: **31/31 pass** — `node --test test/api.test.js test/admin.test.js
  test/migration.test.js` (the `npm test` script is `node --test`; this shell blocks
  `npm.ps1` by execution policy, so `node` was invoked directly).
- Additional transcript checks were run against an in-memory database through the real
  service layer and a listening app instance; they are labelled **E1** and **E2** below.
- Screenshots: `project_election/docs/screenshots/01-login.png` … `08-new-election-vote.png`.

Evidence is cited as a test id (`T…`), a screenshot path, `file:line`, or a transcript. The
word **None** means no test, screenshot, UI state or transcript demonstrates that criterion.

## Evidence transcripts (recorded 2026-11-30)

**E1 — authentication, ballot immutability, and what a refused ballot leaves behind**

```
5 wrong-password attempts -> [401 invalid_credentials x5]
6th attempt with the CORRECT password -> 403 account_locked
GET /api/elections with no token -> 401 not_authenticated
DELETE /api/elections/1/vote -> 404 not_found
second ballot -> 409 already_voted
audit actions after the refused ballot -> ["vote.accepted","login.locked","login.bad_password","seed"]
```

**E2 — schema, roll population, session-change audit, and results on an OPEN election**

```
ballots columns -> id, election_id, voter_hash, payload, iv, tag, receipt_code, created_at
users vs roll for a new election -> 6 users / 6 on roll
session-change audit actions -> election.closed, election.open, election.candidate_added, election.created
auditor reads results of an OPEN election -> status "open", totalBallots 0
voter reads results of an OPEN election -> 403 {"error":"results_not_published"}
```

---

## US-01 — Cast exactly one ballot per election — Recommendation: ACCEPT

| AC | Evidence |
|---|---|
| AC-01.1 | **T6** `project_election/server/test/api.test.js:117` — 201, receipt matches `^[A-Z2-9]{5}-[A-Z2-9]{5}$`, `hasVoted` flips to true and `canVote` to false. |
| AC-01.2 | **T7a** `api.test.js:134` — second submission 409 `already_voted` and the election's ballot count stays 1; the ballot's `hasVoted`/`canVote` flip is asserted by **T6** `api.test.js:117`. |
| AC-01.3 | **T7b** `api.test.js:150` — direct duplicate insert refused by the unique index `ux_ballot_election_voter` (`server/src/db.js:61`); transaction wrapper `inTransaction` with `BEGIN IMMEDIATE` (`server/src/services/votingService.js:88`, `server/src/db.js:145`). |
| AC-01.4 | **T13** `api.test.js:233` — 400 `candidate_not_in_election`. |

Note: no two-process race test exists; `docs/04-testing.md:85` states this limit itself.
The criteria above are met by T7a (service check) and T7b (schema guard).

## US-02 — Keep the ballot secret — Recommendation: ACCEPT

| AC | Evidence |
|---|---|
| AC-02.1 | **T8** `api.test.js:164` — payload holds no candidate name, `iv`/`tag` present; AES-256-GCM in `server/src/crypto.js:55` (`encryptChoice`). |
| AC-02.2 | **E2** — `ballots` columns are `id, election_id, voter_hash, payload, iv, tag, receipt_code, created_at` (no `user_id`); keyed hash `voterHash` at `crypto.js:47`; schema `db.js:47–57`. |
| AC-02.3 | **T9** `api.test.js:177` — `recorded:true` and no `candidateId`/`candidateName`; `checkReceipt` `votingService.js:152`. |
| AC-02.4 | **E1** — `DELETE /api/elections/1/vote` → 404 `not_found`; no ballot-mutating route exists (`server/src/routes/elections.js:9–44`, routers in `server/src/index.js:17–22`); a delete of an election holding ballots is refused (`T24`, `admin.test.js:270`). |

## US-03 — Publish the tally of a closed election — Recommendation: ACCEPT

| AC | Evidence |
|---|---|
| AC-03.1 | **T12b** `api.test.js:217` — 200, per-candidate votes sum to `totalVotesCounted`, turnout fields returned; `project_election/docs/screenshots/05-results.png` shows 2 + 1 = 3 counted with turnout 50% of 6. |
| AC-03.2 | **T12** `api.test.js:208` — voter on an open election gets 403 `results_not_published`. |
| AC-03.3 | **T12b** asserts `invariantHolds:true` and `decryptFailures:0`; `invariantHolds` is computed from `ballots.length`/`voter_roll` in `server/src/services/resultService.js:85`. |
| AC-03.4 | `05-results.png` is followed by `06-audit.png` row 8: `results.viewed`, actor `U4001`, detail `election 2`; written at `resultService.js:65`. |

Caveat (not an AC failure, but a requirement question): privileged users can read the count
while an election is still **open** — see the D4 note below and the open question list.

## US-04 — Sign in with a password and a one-time password — Recommendation: ACCEPT

| AC | Evidence |
|---|---|
| AC-04.1 | **T2** `api.test.js:66` — 401 `invalid_credentials` for both a wrong password and an unknown voter ID. |
| AC-04.2 | **T3** `api.test.js:77` — 401 `invalid_otp`, then replay → 401 `challenge_used`; challenge burn at `server/src/services/authService.js:62`. |
| AC-04.3 | Sign-in helper used by every authenticated test (`api.test.js:47–56`) proves token issuance; **E1** proves an unauthenticated call gets 401 `not_authenticated` (`server/src/middleware/auth.js:5`). |
| AC-04.4 | **E1** — five failed attempts, then the correct password → 403 `account_locked`; check at `authService.js:30–33`, threshold `OTP_MAX_ATTEMPTS = 5` (`server/src/config.js:29`). No unit test covers this; the transcript is the evidence. |

Open question: the one-time password is returned in the response (`authService.js:49–53`) and
displayed on screen (`web/src/views/LoginView.vue:90–93`, `02-otp.png`), so F2's "sent to a
registered channel" is simulated for the demo.

## US-05 — See the ballot with candidates — Recommendation: ACCEPT

| AC | Evidence |
|---|---|
| AC-05.1 | **T5** `api.test.js:105` — 200, three candidates, `canVote:true`, `hasVoted:false`; name/party returned by `getBallot` (`votingService.js:48–76`); `03-ballot.png` shows Chan Ka-yan / Unity Slate etc. |
| AC-05.2 | `03-ballot.png` shows the Cast button rendered disabled with no radio selected; radio inputs and the disabled binding in `web/src/views/BallotView.vue:120–140`. |

## US-06 — Vote only inside the published window — Recommendation: ACCEPT

| AC | Evidence |
|---|---|
| AC-06.1 | **T26** `server/test/admin.test.js:329` — `blockedBy:"voting_not_started"`, submit → 409 `voting_not_started`. |
| AC-06.2 | **T26** same test, second half — `blockedBy:"voting_closed"`, submit → 409 `voting_closed`. |
| AC-06.3 | **T4** `api.test.js:93` (closed session) and **T18** `admin.test.js:109` (draft session) — 409 `election_not_open`. |
| AC-06.4 | **T28** `admin.test.js:389` — `opensAt`, `closesAt`, `windowPhase` exposed; `03-ballot.png` shows "Voting opens / Voting closes"; phase logic `server/src/services/window.js:23–36`. |

## US-07 — Set up and edit an election — Recommendation: ACCEPT

| AC | Evidence |
|---|---|
| AC-07.1 | **T16** `admin.test.js:70` — 201, `draft`, window echoed, `votersOnRoll >= 6`; **T17** `admin.test.js:90` — voter and officer get 403 `forbidden_role`; `07-admin.png` shows the create form, the draft election and "6 voters on roll". |
| AC-07.2 | **T25** `admin.test.js:297` — add/rename applied, duplicate rename 409 `duplicate_candidate`. |
| AC-07.3 | **T19** `admin.test.js:130` — add/edit/remove after opening all 409 `election_locked`. |
| AC-07.4 | **T23** `admin.test.js:235` — edit allowed in draft and open, untouched field preserved, closed edit 409 `election_closed_immutable`; **T24** `admin.test.js:270` — delete with ballots 409 `election_has_ballots`, ballot-free delete succeeds. |

## US-08 — Open and close the voting session — Recommendation: ACCEPT

| AC | Evidence |
|---|---|
| AC-08.1 | **T21** `admin.test.js:192` — 409 `no_candidates` on open with an empty ballot; guard in `server/src/services/electionService.js:286–292`. |
| AC-08.2 | **T20** `admin.test.js:158` — create → 2 candidates → open → vote accepted → close → result counts it (`totalBallots:1`). |
| AC-08.3 | **T21** same test — close a non-open election and reopen a closed one both 409 `invalid_transition`; transition table `electionService.js:5–9`. |
| AC-08.4 | **E2** — `election.open` and `election.closed` appear in the audit log; written at `electionService.js:295`. |

Evidence note: `docs/04-testing.md:64` says T22 asserts `election.open`, but T22
(`admin.test.js:213–232`) asserts only `election.created`, `candidate_added`, `updated`,
`candidate_removed`, `deleted`. E2 supplies the missing evidence.

## US-09 — Register a voter and control the roll — Recommendation: REJECT

| AC | Evidence |
|---|---|
| AC-09.1 | **None.** No registration endpoint or screen exists: the routers registered in `server/src/index.js:17–22` contain no user route; users are only created by the demo seed `seedIfEmpty` (`server/src/db.js:162–250`). The F1 traceability row points at election creation (`docs/01-requirements.md:117`), which enrols existing users but registers none. |
| AC-09.2 | **None.** No route in `server/src/routes/` touches `voter_roll` (zero matches for `voter_roll` under `routes/`); `createElection` enrols every user automatically (`electionService.js:90–94`, **E2** 6/6). The `not_on_roll` guard exists (`votingService.js:45–46`, `111–112`) but no operation can create that state. `docs/05-evolution.md:77` itself lists "No roll editing" as limitation 1. |

**Missing:** voter registration (UC1 / F1) and per-election voter-roll curation.
**Goes to:** **development group** to implement registration (the requirement and use case UC1
already exist); **design group** first for roll curation — no use case or design models
"add/remove a voter from one election's roll", so that needs design before development.

## US-10 — Mark a paper vote (presiding officer) — Recommendation: REJECT

| AC | Evidence |
|---|---|
| AC-10.1 | **None.** The officer's signed-in tabs are Ballot, Receipt and Audit log only (`web/src/App.vue:21–28`); there is no officer view in `web/src/views/`. The client method `api.markVoted` (`web/src/api.js:49`) is not called by any component. |
| AC-10.2 | **T14** `api.test.js:250` — 200 `{ok:true}`, second attempt 409 `already_voted`, the voter then reports `hasVoted:true`/`canVote:false`; service `markVotedOnPaper` (`votingService.js:168`). |
| AC-10.3 | **T15** `api.test.js:272` — voter gets 403; role guard `server/src/routes/elections.js:28`. |

**Missing:** a presiding-officer screen (and its tab for the `officer` role) so the capability
is usable by the actor the story names. The API, service and tests exist.
**Goes to:** **development group** — add an officer view in `web/src/views/` and wire the
already-tested `POST /api/elections/:id/mark-voted`; no design change needed.

## US-11 — Check the receipt — Recommendation: ACCEPT

| AC | Evidence |
|---|---|
| AC-11.1 | **T9** `api.test.js:177` — 200 `recorded:true`; receipt issuance **T6**; `checkReceipt` `votingService.js:152`; `04-receipt.png` shows "Ballot accepted. Your receipt code is CPCLT-K7V8W". |
| AC-11.2 | **T9** same test — unissued code returns `recorded:false`. |
| AC-11.3 | **T9** calls the receipt endpoint with no token and asserts no `candidateId`/`candidateName`; `server/src/routes/elections.js:41–44` registers the receipt router without `requireAuth`. |

## US-12 — Read the audit log — Recommendation: ACCEPT

| AC | Evidence |
|---|---|
| AC-12.1 | **T10** `api.test.js:191` — log contains `login.success` and a `vote.*` action; `06-audit.png` shows `login.success`, `vote.accepted` and `results.viewed` with actor/time; `results.viewed` written at `resultService.js:65`. |
| AC-12.2 | **T11** `api.test.js:200` — voter gets 403 `forbidden_role`; guard `server/src/routes/results.js:17`. |
| AC-12.3 | **T22** `admin.test.js:213` — `election.created`, `election.candidate_added`, `election.updated`, `election.candidate_removed`, `election.deleted` all present. |
| AC-12.4 | `server/src/services/auditService.js:1–20` exports only `record` (insert) and `list` (read); no update/delete statement exists; `06-audit.png` states the same. |

## US-13 — Log every refused ballot with a reason code — Recommendation: REJECT

| AC | Evidence |
|---|---|
| AC-13.1 | **None.** After a refused second ballot the audit log gained only `vote.accepted`, `login.*` and `seed` entries (**E1**). `castBallot` throws at `votingService.js:113–115` before the only `audit.record` call at `votingService.js:140`. |
| AC-13.2 | **None.** The closed-session and window refusals (`votingService.js:99–106`) return 409 without any audit write; the audit log has no refusal action and no reason-code field (`db.js:64–70`: `actor, action, detail, created_at`). |

**Missing:** audit entries on the voting refusal paths (`already_voted`, `election_not_open`,
`voting_not_started`, `voting_closed`, `candidate_not_in_election`, `not_on_roll`) carrying
the reason code, plus a retention rule for them (NF6 names a statutory period the customer
must define). **Goes to:** **development group** (logging on refusal paths in
`votingService.js`, including the paper path `markVotedOnPaper`); **design group** for the
retention policy and whether a refused-ballot record should store the attempted voter ID.

## US-14 — Fast, available, usable on the day — Recommendation: REJECT

| AC | Evidence |
|---|---|
| AC-14.1 | **None.** No load test or timing measurement exists in the repository; `docs/04-testing.md:85–87` explicitly says there is no concurrency test, and `docs/05-evolution.md:80` (limitation 4) repeats it. |
| AC-14.2 | **None.** All eight screenshots are captured at 1180 px CSS width (`server/scripts/ui-check.js:157–161`); there is no 360 px screenshot and no keyboard-only test; `web/src/style.css` contains no media query or keyboard test. |
| AC-14.3 | **None.** No deployment, monitoring or availability measurement exists in the repository. |

**Missing:** a load harness with recorded p95 at 200 concurrent voters, a 360 px / keyboard-only
verification (screenshot or automated check), and availability evidence or a documented
measurement plan. **Goes to:** **development group** (validation evidence — dev-impl owns
validation); **design group** if the 360 px layout needs designing first.

---

## Summary

| | Count | Stories |
|---|---|---|
| Stories reviewed | **14** | US-01 … US-14 |
| Recommended **ACCEPT** | **10** | US-01, US-02, US-03, US-04, US-05, US-06, US-07, US-08, US-11, US-12 |
| Recommended **REJECT** | **4** | US-09, US-10, US-13, US-14 |

Rejected story ids and the one-line reason:

- **US-09** — no voter registration and no voter-roll curation: accounts exist only in demo
  seed data, and every registered user is automatically on every election's roll.
- **US-10** — the presiding officer has no screen in the web client; the paper-vote path
  exists and passes T14/T15 but only as an API endpoint.
- **US-13** — refused ballots are not audited at all, and the audit table has no reason-code
  or retention rule (NF6 unmet).
- **US-14** — no evidence for NF1 (no load test), NF4 (no availability measurement) or NF5
  (no 360 px or keyboard check).

Rejected stories go back to stage 2 of the increment loop (`TEAM.md` §3), i.e. to the
**design group** where a model is missing (US-09 roll curation, US-13 retention), and to the
**development group** for the rest.

## What the human customer must decide

1. **OTP delivery (US-04).** F2 says the one-time password is sent to a registered channel, but
   the demo returns it in the sign-in response and prints it on screen. Is simulated delivery
   acceptable for this submission, or is a real SMS/email channel required?
2. **Registration scope (US-09).** F1 says the system registers voters; the system model
   (`02-system-modeling.md` §2.1) says the identity registry is external and the election
   system "must not become a second source of identity". Which is intended, and who curates
   one election's roll?
3. **Officer screen (US-10).** Is the tested API endpoint enough for F12, or must the
   presiding officer be able to record a paper vote in the web client?
4. **Live count (US-03, D4).** The built system lets auditors and administrators read a
   running count while an election is open; D4 and the UC13 model say the count is refused
   until the session is closed. Which rule is required?
5. **Receipt strength (US-11).** Is "recorded true/false" enough for F14, or is a
   cryptographically verifiable receipt needed?
6. **Audit-log readers (US-12).** The administrator can read the audit log as well as the
   auditor. Should the separately described, independent auditor be the only reader?
7. **Rejected-ballot retention (US-13).** What exactly is "the statutory period" in NF6, and
   may a refused-ballot record store the attempted voter ID?
8. **Window changes (US-07).** Is extending or moving the voting window while voting is in
   progress acceptable, or must it be frozen once the session opens?
9. **Load/availability evidence (US-14).** What is the "reference hardware" and load profile
   for NF1, and does the submission need measured evidence or a documented test plan?

## What the system does NOT do

1. **It does not register voters.** There is no registration endpoint or screen; accounts
   exist only in the demo seed (`server/src/db.js:162–250`). F1 is therefore not implemented,
   although the requirement and use case UC1 exist.
2. **It does not manage who is on an election's voter roll.** Every registered user is
   enrolled on every election automatically (`electionService.js:90–94`; E2 shows 6/6). It
   cannot add an outside elector or remove one voter from one election. The `not_on_roll`
   guard (`votingService.js:45–46`) can never be reached through the API.
3. **It does not give the presiding officer a screen.** The officer's tabs are Ballot,
   Receipt and Audit log (`web/src/App.vue:21–28`); the paper-vote API (`T14`) is the only
   implementation.
4. **It does not audit refused ballots.** NF6 is unmet: a second ballot, a closed election or
   an out-of-window attempt returns the correct 409 but leaves no audit entry and no reason
   code (E1; `votingService.js:99–115` versus `:140`). There is also no retention rule.
5. **It does not deliver the one-time password to a channel.** The code is returned in the
   sign-in response (`authService.js:49–53`) and displayed on the login screen
   (`LoginView.vue:90–93`); no SMS/email delivery exists.
6. **It does not stop privileged users seeing a running count.** D4 and the UC13 model say an
   open session's count is refused; `resultService.js:22–25` exempts auditors and
   administrators, so `05-results.png` offers the OPEN "Student Union President 2026" in the
   auditor's Results tab (E2). Voters are correctly refused (T12).
7. **It does not evidence performance or availability.** No load test at 200 concurrent
   voters, no p95 measurement, no deployment/availability data (NF1, NF4); the testing
   chapter says so itself (`docs/04-testing.md:85–87`, `docs/05-evolution.md:80`).
8. **It does not evidence small-screen or keyboard-only use.** Every screenshot is 1180 px
   wide (`ui-check.js:157–161`); there is no 360 px screenshot and no keyboard test (NF5).
9. **It does not enforce audit retention.** The audit log is append-only in code
   (`auditService.js:1–20`), but nothing archives, ages out or protects it for a statutory
   period, and there is no test for such behaviour.
10. **It does not pin the client language.** Dates are formatted with the browser locale
    (`web/src/datetime.js:36–42`), so the screenshots render the date-times with Chinese
    year/month/day characters instead of English month names (visible in `03-ballot.png` and
    `07-admin.png`). The report's figures will not be English-only unless the locale is fixed
    before the screenshots are taken.
11. **It does not implement the features the evolution chapter itself lists as future work:**
    spoilt-ballot re-issue, session refresh / CSRF protection, threshold cryptography,
    a verifiable bulletin board, and a multi-process concurrency test
    (`docs/05-evolution.md:71–83`).
