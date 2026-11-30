# Review brief 01 — preparation for the group's own reviewers

**Prepared by:** `pm` (project manager)
**For:** the **other members of the group**, who perform the third-party review of round 1
**Status:** this is **preparation, not a review.** The findings below are **candidates**. You decide
which ones stand, and the verdict is yours.

The rule this brief exists to serve: a reviewer who can be reassigned by the person they are reviewing
is not a reviewer. So this document gives you the cheap way to check the expensive claims, and stops
there. Where a claim is marked **check this**, run the command — do not take my word for it.

---

## 1. What to look at first, in order

| Rank | Look at | Why it is high-yield |
|---|---|---|
| **1** | Run the system and try to break the ballot rule | The single most important claim is "one ballot per account per form". A demo that cannot show a refusal shows nothing. |
| **2** | Read `process/rounds/round-01.md` §3 ("What does not work") and check each line | If any of those eight is actually hidden rather than stated, that is the finding that matters. |
| **3** | Open the delivered store read-only and look at the two privacy tables | The privacy claim is the one that cannot be checked by clicking. |
| **4** | Check the numbers, every one | Numbers are the cheapest thing to fake and the easiest to verify. |
| **5** | Read the journal and look for decisions that were made without the customer | The process claim is "the customer decided". |

---

## 2. Candidate findings

Each carries a pointer. **Check it before you believe it.** A wrong finding wastes the group's time.

| ID | Candidate finding | Pointer | Severity | How to settle it |
|---|---|---|---|---|
| **C-01** | **No accessibility measurement has been done on the delivered client.** The UX design specifies conformance targets and computed contrasts, but nothing measures the built screens. | `docs/06-ux-design.md` §9 dates the audit to a later round; no audit document exists in `docs/` | **ADVISORY** — the design says so explicitly and claims no conformance | `Get-ChildItem docs -Filter '*ux*'` and check §9 |
| **C-02** | **The countdown can display a stale value.** If an administrator moves the closing time while a voter's page is open, the page re-checks only at the old zero, so it can show a wrong remaining time for hours. The server still decides every ballot. | `docs/06-ux-design.md` names this its weakest interaction decision; `src/web/assets/countdown.js` | **ADVISORY** — recorded by the designer, not discovered by you | Read the countdown module and confirm it anchors once |
| **C-03** | **A voter has no persistent "you have already voted" state.** After a reload the voter learns only by being refused. | ADR-13 refuses the extra read deliberately; `process/rounds/round-01.md` §3 | **ADVISORY** — a deliberate refusal, but a person may reasonably want it changed | Ask: is being refused *after* trying acceptable? |
| **C-04** | **The phone is not verified.** The code is shown on screen; anyone who can see the screen can sign in as that account. | `docs/01-requirements.md` §4.2; the honesty box on the sign-in screen | **ADVISORY** — customer decision, stated in the requirements | Read §4.2 of the requirements |
| **C-05** | **The two design contradictions were closed by the project manager, not by the design group.** Two documented conflicts (mask glyph, zero countdown) were ruled by `pm`. | `process/01-journal.md` entry 012 | **ADVISORY** — but decide whether a PM ruling on a design question is acceptable process | Read entry 012 and say whether you would have accepted the ruling |
| **C-06** | **`docs/08-api.md` and `docs/07-modules.md` were edited after the tests that check them were written.** If the documents were changed to match the code without re-running the register check, the drift would be invisible. | `tests/route/operation-routes.test.js`, `TST-44`; the last commit | **CHECK THIS** — run the suite | `node --test` and confirm `TST-44` passes |
| **C-07** | **The walkthrough screenshots are produced by a script that drives a real browser, but the script could be asserting the wrong thing.** | `process/build/ui-shots.mjs` — it throws unless the expected text is on screen before each capture | **CHECK THIS** | Read the script's `shot()` function and confirm it fails rather than captures |
| **C-08** | **The delivered store was inspected, but only one ballot was in it.** The privacy claim is about what is stored per ballot; one row is thin evidence. | Walkthrough step 22; `process/build/walkthrough.mjs` | **ADVISORY** | Cast two ballots from two accounts and re-inspect |
| **C-09** | **The system is a single process against a single store.** Two processes against one store are untested, and the documentation says so. | `src/server/README.md` "Operating model" | **ADVISORY** — recorded | Read the section |
| **C-10** | **The initial-attempt archive is reused as knowledge, and the report says so — but nothing prevents a reader from assuming more was carried over.** | `process/02-lessons-from-attempt-1.md` | **ADVISORY** | Read the "not reused" table |

---

## 3. Claims worth challenging

Run these. Each names what would refute the claim.

| Claim | Where | What would refute it | Command |
|---|---|---|---|
| **138 automated tests, all passing** | `process/rounds/round-01.md` §4 | a failing test, or a different count | `node --test` from the repository root |
| **16 HTTP operations** | `docs/08-api.md` | a route in `src/server/src/web/routes.js` that is not documented | count the `pattern:` lines |
| **zero runtime dependencies** | `src/server/package.json` | a `dependencies` entry | read the file |
| **the client has no framework and no build step** | `src/web/` | a `node_modules`, a bundler config, or a `<script src>` pointing at a package | list `src/web` |
| **a ballot cannot be tied to its account** | `docs/05-data-model.md`; walkthrough step 22 | a column in `recorded_ballot` that identifies or derives the account | inspect the store read-only |
| **the two privacy tables carry no implicit ordinal** | walkthrough step 24 | `pragma wr = 0` for either table | `SELECT name, wr FROM pragma_table_list` |
| **no full phone number leaves the process** | `docs/04-architecture.md` §2.7 | any response containing a full number | search `src/` for the masked-phone type and check every route that returns one |
| **one ballot per account per form** | requirement CR-6 | a second ballot accepted | **run it**: cast, then cast again |

---

## 4. What I could not check, and therefore what you should not assume

| Not checked | Why |
|---|---|
| A real text message | delivery is simulated until release; the provider API is never called |
| Behaviour on a phone | no mobile layout is delivered or claimed |
| Behaviour with a screen reader | no assistive-technology session was run |
| Two processes against one store | out of scope, and stated as a risk |
| The permanent-record behaviour after a database file is copied | not tested |
| Whether the customer's intent matches every one of the 12 requirements | that is the customer's judgement, not a review finding |

---

## 5. The verdict — for you to complete

**Reviewers' names:** `[[REVIEWER NAMES]]`

For each candidate finding, mark whether you accept it, reject it, or could not check it:

| ID | Accepted / Rejected / Not checked | Reason |
|---|---|---|
| C-01 | | |
| C-02 | | |
| C-03 | | |
| C-04 | | |
| C-05 | | |
| C-06 | | |
| C-07 | | |
| C-08 | | |
| C-09 | | |
| C-10 | | |

**Round 1 verdict** (the Group Leader's, informed by this review):

- [ ] **ACCEPTED** — the round enters the delivered baseline
- [ ] **ACCEPTED WITH RECORDED DEFECTS** — accepted, with the findings above carried forward
- [ ] **REJECTED** — return to the design group; state which findings block acceptance

**One thing the Group Leader should be told plainly:** this round delivers a working system that a
person can use in a browser, with 138 passing tests and nine captured screens. It does **not** deliver an
accessibility audit, a real text message, or any evidence about a phone. Those are in §3 of the round
report, in the same words, and they are the reason "accepted with recorded defects" may be the honest
verdict rather than "accepted".
