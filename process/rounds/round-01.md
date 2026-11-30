# Round report 01 — prototype for the Customer

**Round:** 1 (server increment)
**Date:** 30 November 2026
**Prepared by:** `pm` (project manager)
**For:** the Customer, then the Group Leader
**Artefact type:** **increment**, not a prototype in the lifecycle sense — it is a slice of the system
that will be delivered and will be kept. The *report* is called a prototype report because that is the
document the Group Leader receives (`process/00-charter.md` §7).
**Verdict requested:** accept / reject this round
**Review material:** `review/review-brief-01.md` — prepared for the group's own members, who perform
the third-party review. The findings in it are candidates; the verdict is theirs.

---

## 1. What you can actually do right now

Every line below was executed as a real HTTP request against the real server, on a clean store. The
script is committed at `process/build/walkthrough.mjs` and can be re-run.

| # | What happens | Real result |
|---|---|---|
| 1 | Administrator is provisioned out of band | identity written to the store |
| 2 | Server starts; the form list is empty | `{"forms":[]}` |
| 3 | Administrator signs in with the secret | `200 {signed_in:true, subject:"administrator"}` |
| 4 | A wrong secret is refused | `401 wrong_credentials` |
| 5 | A voting form is created, opening in 4 seconds | `201`, `phase:"not_open"`, `remaining_ms:null` |
| 6 | Three options are set **before** opening | `200`, three option references |
| 7 | A voter account is created | `201`, `masked_phone:"**********01"` — **no account identifier returned** |
| 8 | The same phone number is offered again | `409 phone_taken` |
| 9 | Voter starts sign-in; the simulated route shows the code | `200`, `sign_in_code:"602513"` |
| 10 | Voter types the code back | `200 {signed_in:true, subject:"account"}` |
| 11 | Voter views the form | `200`, 3 options |
| 12 | Voter casts a ballot | `201 {recorded:true}` |
| 13 | Voter tries again | `409 already_voted` |
| 14 | Unsigned requester asks for the final count | `401 not_signed_in` |
| 15 | Administrator reads the live count | `200`, Chan Ka-yan 1, others 0 |
| 16 | Voter asks for the final count while open | `409 final_count_not_available` |
| 17 | Administrator moves the closing time into the past | `200`, `phase:"closed"`, `remaining_ms:0` |
| 18 | A ballot after the closing time | `409 form_closed` |
| 19 | Any signed-in account asks for the final count | `200`, the count is published |
| 20 | Administrator tries to delete the form with a ballot in it | `409 form_has_ballots` |

**Store inspection** (the delivered SQLite file, opened read-only):

```
recorded_ballot:  {form_ref, ballot_nonce, option_ref}      ← no account, no voter
ballot_right:     {form_ref, account_ref}                    ← no ballot, no option
both:             WITHOUT ROWID (pragma wr = 1)              ← no implicit engine ordinal
```

That last line is the one that matters: without it the database engine would add a row identifier
which is a **cast-order sequence**, and a cast order is enough to pair a ballot with a voter. The
privacy claim is true at the physical layer, not only the logical one.

## 1b. What you can do in a browser

The client is delivered and was driven in a real headless browser, not asserted. The capture script is
`process/build/ui-shots.mjs`; it refuses to take a picture unless the screen shows the expected state,
because the archived attempt produced two byte-identical screenshots and called them evidence.

| Screenshot | What it shows | What is notable |
|---|---|---|
| `01-public-form-list.png` | session bar, form list, phase badge | the session bar reads the caller's own state (ADR-13); before opening the form shows "Not yet open for voting" and **no timer** |
| `02-voter-sign-in.png` | step 1 of 2, phone number | **the honesty box**: "What this sign-in step does and does not prove" — it states plainly that the phone is not verified and anyone who sees the screen can complete it |
| `03-sign-in-code-shown.png` | the simulated code on screen | only present when the simulated delivery route is bound |
| `04-signed-in-voter.png` | the voter signed in | the bar shows the masked number, never the full number |
| `05-ballot.png` | the form, the countdown, the options | the countdown states that it is a display and the system decides |
| `06-ballot-selected.png` | one option chosen | |
| `07-ballot-review.png` | the review step | the voter sees the choice again before committing |
| `08-ballot-recorded.png` | confirmation | it says there is **no confirmation code to save**, which is true: the design refuses a receipt |
| `09-second-ballot-refused.png` | a second attempt | `422 invalid_option` — the precedence is the specification's, and the refusal precedes `already_voted` |

**What the screenshots caught that the tests could not.** The screen text is where a design either tells
the truth or does not. Three places do: the unverified-phone box, the countdown disclaimer, and the
statement that no code exists to save. None of those is testable as a behaviour; all three are the
difference between a system that is honest about its limits and one that is not.

## 1c. How to run it

One command, from `src/server/`, with no install step — there are no dependencies to install.

```sh
# 1. create the one administrator identity (the secret is not shipped; choose any for a local run)
ELECTION_ADMINISTRATOR_SECRET='choose-a-secret' node src/provision-administrator.js

# 2. start the system — the API and the browser client on the same port
ELECTION_STORE_PATH='data/election.sqlite' ELECTION_HTTP_PORT=3000 node src/main.js
```

Then open `http://127.0.0.1:3000/`. The administrator signs in with the secret from step 1; a voter
account has to be created by the administrator before a voter can sign in.

**Verified from a clean store:** `/` returns the client, `/assets/app.js` and `/assets/styles.css` are
served, `/api/forms` returns `{"forms":[]}`. One process serves both.

**If you would rather watch it prove itself**, run the two evidence scripts instead of clicking:

```sh
node process/build/walkthrough.mjs     # 24 real HTTP steps, printed as they happen
node process/build/ui-shots.mjs        # drives a real browser, writes 9 screenshots
```

Both create their own temporary store and clean up after themselves.

---

## 2. What changed since the last round

| Area | Change |
|---|---|
| Requirements | Frozen at 12 requirements, 12 with testable acceptance criteria, zero open questions |
| Contract | Final: 544 lines, zero placeholders, fixed-scope model, change procedure, audited by the delivering party |
| Specification | 36 functional requirements, 13 use cases, 73 acceptance criteria |
| Design | 14 decision records, architecture (66 KB), data model (39 KB) |
| Verification design | 73-row test design; 72 criteria with a designed test |
| UX design | 10 screens covering 13 of 13 use cases; 41-row accessibility table with no conformance claim |
| Implementation | **Server: 37 modules, 15 endpoints, zero runtime dependencies** |
| Tests | 117 written, 115 passing |

---

## 3. What does **not** work

This is the section that makes the report worth reading. Every line is a limitation of the delivered
system, not a plan.

| Not working | Effect on a person using it | Status |
|---|---|---|
| **The phone is not verified** | the sign-in code is shown on screen until release, so anyone who can see the screen can sign in as that account. The sign-in screen says so in a box of its own | by design, required by the customer (`docs/01-requirements.md` §4.2) |
| **No accessibility audit of the delivered client** | the design specifies targets and computed contrasts, but nothing has measured the built screens. No conformance is claimed | later round; `docs/06-ux-design.md` §9 dates it |
| **The countdown can go stale** | if an administrator changes the closing time while a voter's page is open, that page re-checks only at the old zero and can show a wrong remaining time for hours. The server still decides every ballot correctly | the UX designer records this as its weakest decision |
| **No "you have already voted" state** | a voter who reloads learns they cannot vote only by being refused, after a wasted attempt | deliberate: ADR-13 refuses the extra read that would show it |
| **No receipt** | after voting, the confirmation says plainly that there is no code to save. A voter has no artefact to keep | deliberate: the design refuses a receipt, and saying so is more honest than issuing one that proves nothing |
| **No multi-process guarantee** | one process against one store file. Two processes against one store are untested | out of scope, confirmed by the customer |
| **No mobile layout** | the interface is designed for a desktop width and does not reflow to a phone | out of scope, confirmed by the customer |

### What was broken during this round and is now fixed

Recorded because a report that shows only the finished state is not evidence.

| Was broken | How it was found | Now |
|---|---|---|
| **Voter sign-in returned HTTP 500** while the suite was green | the live walkthrough, not the tests | fixed, and all sixteen routes audited statically and over real HTTP; the verifier added an end-to-end test that fails if the system cannot be used at all |
| **Two tests failing** — the register still listed fifteen operations | the suite itself, by design | register reconciled, 138 green |
| **Two specifications contradicted each other** — the mask glyph, and the zero countdown | the implementer, which refused to invent an answer | ruled in journal entry 012 and both documents corrected |


## 4. Numbers, verified

| Fact | Value | Command |
|---|---|---|
| Automated tests | **138, all passing** | `node --test` from the repository root |
| Server modules | 37 | `Get-ChildItem src/server/src -Recurse -Filter *.js` |
| HTTP endpoints | 16 after the new read | `docs/08-api.md` |
| Runtime dependencies | **0** | `src/server/package.json` |
| Walkthrough steps | 24, all real HTTP requests | `node process/build/walkthrough.mjs` |
| Client screens captured | 9, by driving the real client | `node process/build/ui-shots.mjs` |
| Client modules | 11 files, no framework, no build step | `src/web/` |
| Decision records | 14 | `decisions/ADR-*.md` |

---

## 5. Decisions needed from you

| # | Decision | Why it is yours |
|---|---|---|
| 1 | Accept the three contract conditions of signing (C1 schedule reviewed at every gate, C2 group facts supplied before report assembly, C3 signature block two parties) | the contract is not in force until accepted |
| 2 | The group facts: group number, your member number, member names, whether you are the leader | the report cover, the logbook and the submission form all need them, and none may be invented |
| 3 | Whether the "no `already_voted` display" limitation is acceptable | it is a visible behaviour you might reasonably want changed, and changing it is a change request |

---

## 6. The defect this round existed to find

A live walkthrough found that **voter sign-in returned HTTP 500** while **115 tests passed**:

```
POST /api/voter/sign-in/start → 500
ReferenceError: sessionRef is not defined
    at startVoterSignIn (src/application/app-identity.js:179:34)
```

The tests called the application operation directly and supplied the parameter themselves; the HTTP
route did not. **The operation was tested and its wiring was not**, and the consequence was that a
voter could not sign in at all.

This is recorded rather than quietly fixed because it is the round's most useful result: a green suite
proved less than it appeared to. Two actions followed — the route wiring was fixed and all sixteen
routes were audited, and the verifier is adding route-level coverage plus an end-to-end test so this
class of defect cannot survive again.

---

## 7. Requested verdict

- [ ] **ACCEPTED** — the round enters the delivered baseline and the client increment proceeds
- [ ] **ACCEPTED WITH RECORDED DEFECTS** — accepted, with the defects in §3 carried forward
- [ ] **REJECTED** — return to the design group with the reasons
