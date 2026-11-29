# 6 Software evolution

The project has had three states: a first implementation in `legacy/`, written before the
customer stated any requirement; the customer's seven requirements, measured against it; and a
rewrite in `app/`, written from the six surviving requirements (CR-1…CR-6), not by editing the
old code. This section records the changes, reuse, refactoring and gaps.

## 6.1 What changed, and why

The gap analysis (§2.1) found four requirements met, CR-5 (a live countdown) absent, CR-6 (one
ballot per voter, by phone) half met, and CR-7 withdrawn before specification. The customer then
directed a rewrite and supplied four rules: a countdown set on the form and editable by the
administrator; no ballot accepted at zero; phone verification through a real SMS provider with a
test mode until release; and live counting administrator-only. Those rules touch a decision the
first implementation spread through its services, so they could not be patched in. The rewrite
re-derives CR-1…CR-6 from the customer's words: `form` and `option`, a phase derived from the
window, results published only when a form closes.

## 6.2 What survived, and what was discarded

§2.4 and §5.4 argue component-level reuse, not integration and configuration; Table 6.1 gives
the inventory.

**Table 6.1 — Reuse inventory from `legacy/` to `app/`**

| Part of `legacy/` | Survives in `app/`? | Reason |
|---|---|---|
| `server/src/crypto.js` — scrypt, AES-256-GCM, keyed voter hash, receipt alphabet | Yes: `app/server/src/crypto.js` | Correct primitives; ballot secrecy and the duplicate check rest on them. |
| `server/src/db.js` — roll keyed by form and voter, anonymous ballots, unique index, append-only audit, `BEGIN IMMEDIATE` | Yes: `app/server/src/db.js` | The invariants behind CR-6; `has_voted` became `voted_at`, so fact and time cannot disagree. |
| `server/src/services/window.js` — phase from an injected clock | Partly: `app/server/src/domain/window.js` | Injected clock kept; the boundary now ends exactly at `closes_at`. |
| `server/src/services/votingService.js` — cast transaction order | Yes: `app/server/src/services/voteService.js` | The ordering makes CR-6 true; decisions moved to pure functions. |
| `server/src/services/authService.js` — password, code, session, lockout | Yes: `app/server/src/services/authService.js` | CR-6's two-step flow; the code now leaves by SMS and only mock mode returns it. |
| `server/src/services/resultService.js` — decrypt, count, failures | Yes: `app/server/src/domain/tally.js`, `app/server/src/services/reportService.js` | Encryption forces it; only visibility changed. |
| `server/src/services/electionService.js` — CRUD, transitions, delete rule | Yes: `app/server/src/services/formService.js` | CR-4 was already met; the duplicate-title guard was dropped. |
| `server/src/services/auditService.js` — append-only | Yes: `app/server/src/services/audit.js` | Structural guarantee; refusals and window edits reuse it. |
| `web/src/views/AdminView.vue` — CRUD and session control; `web/src/datetime.js` — ISO to `datetime-local` conversion | Planned: client rebuild | Workflow and time conversion were right; the five-tab shell was not ([[TO BE SUPPLIED]]). |
| `officer`/`auditor` roles, `markVotedOnPaper` | No | The six requirements name voters and administrators only. |
| Old REST names, `migrate()`/`ensureColumn` | No | Renamed API and fresh schema make aliases and migration helpers dead code; the old suite's checks were rewritten against the new API. |

## 6.3 The refactoring the rewrite forced

The clearest change is the window rule. The first implementation read the clock through a
helper's default and kept the window open at `now <= closes_at`. The rewrite makes it pure:
`phaseOf` and `canAcceptVotes` in `domain/window.js` take time as a parameter, and one `now` is
passed through the cast and stamped on the ballot and the roll (`castBallot(..., now)`). A
boundary became a unit test: `app/server/test/domain.test.js` asserts the phase one millisecond
before and exactly at each boundary.

The design review of the rewrite surfaced more of the same weakness, and each was fixed with a
test.
One-time codes were stored in clear, and a six-digit code has a million possibilities, so the
table was enumerable; codes are now a keyed HMAC digest (`hashOtp`). The
countdown was computed twice, in `formService.shape` and in the domain; `timeRemaining` is now
the single rule behind both the value a client renders and the decision the server makes, which
makes them agree at zero. A phone number now belongs to one account, and a live form's
window cannot be edited so as to stop voting (`window_would_stop_voting`); ending a session is a
status transition, not a clock edit.

The same extraction separates decisions from data access: `domain/` imports no SQL or Express;
services fetch, call a rule and write. Old checks sat beside their queries, so a rule needed a
database to test; the SMS transport follows the same boundary, with three modes behind one port.

## 6.4 What `app/` still does not do

Table 6.2 states the limitations as consequences.

**Table 6.2 — Limitations of the rebuilt system**

| Limitation | Consequence |
|---|---|
| Ballot secrecy rests on one application key | Whoever holds the key and the database can decrypt ballots and recompute voter hashes, linking a ballot to a voter. |
| Single-node SQLite, one writer | The unique index and one transaction enforce CR-6, but no test races two processes. |
| Phone verification only in mock and test mode | The validated build never sends a real message; phone numbers are seeded, never confirmed. |
| No registration, identity proofing or roll management | Accounts are provisioned and every account is enrolled on every form; no individual can be added or removed. |
| No migration, spoil-and-reissue or verifiable tally | Old ballots cannot be read, a spoilt ballot cannot be replaced, and a receipt proves recording, not counting. |
| An open form's window can be altered | Voting may be extended or shortened while live; changes are audited, but earlier ballots were cast under a different window. |

The client's end-to-end evidence is [[TO BE SUPPLIED]].

## 6.5 The next increment

The next increment is voter management: self-service registration with phone confirmation and an
administrator-curated roll for each form. CR-6 currently stops at "the account has a phone
number", and the roll is implicit; this closes the largest gap. After it: a concurrency harness,
a migration path and a server database.
