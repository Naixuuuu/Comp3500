# Round report 01 — prototype for the Customer

**Round:** 1 (server increment)
**Date:** 30 November 2026
**Prepared by:** `pm` (project manager)
**For:** the Customer, then the Group Leader
**Artefact type:** **increment**, not a prototype in the lifecycle sense — it is a slice of the system
that will be delivered and will be kept. The *report* is called a prototype report because that is the
document the Group Leader receives (`process/00-charter.md` §7).
**Verdict requested:** accept / reject this round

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

This is the section that makes the report worth reading.

| Not working | Effect | Planned |
|---|---|---|
| **No browser client at all** | Everything above is HTTP only. You cannot click anything yet. | the client increment, in progress |
| **Two tests failing** | `TST-44` (the documented register still lists 15 operations, the new read makes 16) and the suite traceability check. Both are the verifier's in-progress artefacts from the new `sign-in-state` read | this round, before the gate |
| **No session bar / no client at all** | the two UX-driven interface gaps were settled by ADR-13/14; the client is being built against them | client increment |
| **Real text messages never sent** | delivery is simulated; the phone is **not verified**. Anyone who sees the screen can complete sign-in | by design, and stated in the requirements §4.2 |
| **No "you already voted" display** | the record exists but the boundary forbids exposing it, so a voter learns from a refusal after a wasted attempt | accepted limitation (ADR-13 refuses the extra read) |
| **Countdown can go stale** | after an administrator changes the closing time, a page that is already open re-checks only at the old zero. The server still decides every ballot, but the screen can show a wrong time | client increment; the UX design records it as its weakest decision |
| **No multi-process guarantee** | one process, one store file. Two server processes against one store are untested | out of scope, confirmed by the customer |

---

## 4. Numbers, verified

| Fact | Value | Command |
|---|---|---|
| Automated tests | **117 written, 115 pass, 2 fail** | `node --test` from the repository root |
| Server modules | 37 | `Get-ChildItem src/server/src -Recurse -Filter *.js` |
| HTTP endpoints | 16 after the new read | `docs/08-api.md` |
| Runtime dependencies | **0** | `src/server/package.json` |
| Walkthrough steps | 24, all real HTTP requests | `node process/build/walkthrough.mjs` |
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
