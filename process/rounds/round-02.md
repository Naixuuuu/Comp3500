# Round 2 — prototype `v0.1.0`

**To:** the Group Leader · **From:** the delivery team · **Date:** 1 December 2026
**What this is:** the first prototype of the current cycle, built against a design that was settled, reviewed four
times, and gated. It is **not** a finished system. It is the first round in which the project's claims could be
**produced** rather than specified, and this report separates the two throughout.

---

## 1. What works

A Node.js server on Express that answers all fourteen documented operations over real HTTP, against a SQLite store,
with the eight-part separation the architecture specifies.

| | |
|---|---|
| **Start command** | from `src/server`: `npm install`, then `ELECTION_ADMINISTRATOR_SECRET='…' npm run provision-administrator` once per store, then `npm start` |
| **Default address** | `http://127.0.0.1:3000`; `ELECTION_PORT` changes it, `0` selects an ephemeral port |
| **What it answers** | 14 operations: administrator sign-in, voter sign-in start/complete, re-issue, list/view forms, live count, final count, create/change/delete forms, change closing time, cast a ballot, create an account |
| **What it stores** | 8 tables, two of them `WITHOUT ROWID`, three append-only |

I verified the server as an operator starts it, not as a test calls it: real process, ephemeral port, real requests.

```
GET  /api/voting-forms                      → 200 {"forms":[]}
POST /api/administrator/sign-in  (wrong)    → 401 {"refusal":"wrong_credentials"}
POST /api/administrator/sign-in  (right)    → 200 {"signed_in":true,"subject":"administrator"}
GET  /api/voting-forms/nope                 → 404 {"error":{"kind":"not_found"}}
```

---

## 2. How to run it

```sh
cd src/server
npm install
ELECTION_ADMINISTRATOR_SECRET='choose-a-secret' npm run provision-administrator
npm start
```

Then open `http://127.0.0.1:3000/` — there is **no browser client yet**, so the server answers JSON only. The
operations are documented with request and response shapes and refusal codes in `docs/08-api.md`.

To run the tests, from the repository root:

```sh
node --test
```

---

## 3. Verified numbers

Every figure below was run at the gate, not quoted from an earlier report.

| Measurement | Value |
|---|---|
| Automated tests | **155, all passing, 0 failing** |
| — acceptance tests | 72, one per acceptance criterion |
| — boundary checks and their self-tests | 19 |
| — implementation unit tests | 64 |
| Acceptance criteria covered | **72 of 73** — the gap is named in §5 |
| Source files / lines | 35 files / **2,969 lines** |
| Test lines | **5,529 lines** |
| Operations | **14**, each registered once through one binder |
| Tables | **8**, two `WITHOUT ROWID`, three append-only |
| Requirements traced to evidence | **14 of 14** |
| **`TST-37`** (platform evidence for `C-3`) | **PASS** — Node 24.20.0 on the documented command; Express 5.3.0 declared and resolved; **exact two-way equality** between the documented operations, the route manifest and the live Express route stack |
| **`TST-38` Check A** (structural boundary) | **PASS** — 35 files classified into eight parts, no boundary violation, one response-writing module |
| **`TST-38` Check B** (behavioural boundary) | **PASS** — 54 driven responses, every emitted refusal verified, a hand-built refusal becomes `500 {"error":{"kind":"fault"}}` and reaches neither the view nor the response |
| Deliberate violations recorded | **5**, each with its real failing output |

### The evidence, quoted

The contract accepts `C-4` only when the boundary check has been **observed to fail**. Five violations were injected
into a copy of the build and each was caught:

```
Check A   [R-PART-EDGE] edge may not import persistence (docs/04 §2.3)
Check A   [R-EXPRESS] Express may be imported only by the edge (B-2), not by services
Check A   [R-EMITTER] more than one response-writing module exists; only the single emitter may write a response
TST-37    the route manifest and docs/08-api.md disagree: POST /api/accounts: manifest=0, documented=1
Check B   operation 6 answered with a fault (success): {"error":{"kind":"fault"}}
```

Each run is pass → injected violation fails with the output above → restored pass. The twelve files and their
`summary.json` are in `tests/checks/negative-runs/`, and `node tests/checks/record-negative-runs.mjs` reproduces them.

---

## 4. What the design review was worth

The design phase had three passes plus a fourth on its descriptions, and found 63 defects in the documents. Two
things are worth putting in front of the group.

**One defect was caught that would have shipped.** Pass 1 placed the single-ballot guard at a unique constraint, but
its cast path pre-read the record and returned `already_voted` first — so on a serialised store the constraint could
never be the deciding step, and the test arrangement manufactured the only interleaving in which it could act. An
independent critic found it and said it would stake its credibility on it. **The delivered code has no such read
anywhere**; the cast path maps the insert's uniqueness rejection to `already_voted`, exactly once, in one transaction.

**One defect was NOT caught, and implementation found it.** `FR-27` requires a failed delivery to be recoverable, but
the fourteen-operation catalogue had **no way to address the failed sign-in** — no list operation, and no operation
that reveals a sign-in reference. Five rounds of design review did not notice, because a review reads the documents
against each other while an implementation reads them against the world. The re-issue is now addressed by the
account's phone number; that use was outside `ADR-011`'s enumerated uses, so **`ADR-011` was amended** rather than the
code quietly exceeding it.

---

## 5. What does **not** work

This section is why the report is worth reading.

| Limitation | Effect on a person using it | Status |
|---|---|---|
| **No browser client** | the server answers JSON. A human cannot vote in a browser yet | this prototype's scope; the client is a later artefact |
| **`AC-34.1` has no test** | the requirement defines its own evidence as a **recorded inspection** of every use of the phone number, not a test of behaviour | named, not skipped — `docs/09-verification.md` |
| **`T-2` — machine-level unlinkability** | the stored records cannot be joined, but **raw database-file internals** (page allocation, journal, file metadata) could still show that a ballot row and a who-voted row were written together | **accepted by the Customer**; `ADR-004` |
| **`T-17` — `FR-22` is conditional** | a closed form cannot be reopened **only while the release clock is monotonic**; a backwards clock adjustment can make it accept ballots again | **accepted by the Customer**; `ADR-008` |
| **No migration mechanism** | an existing store with a divergent schema is opened unchanged and the divergence **goes undetected** | not done; `docs/07` §7 delegates it |
| **The phone is not verified** | the sign-in code proves the code was typed correctly, not that the number belongs to the voter | by design, `CR-10` |
| **Real text-message delivery not exercised** | the release composition and the provider request contract are tested offline; no real handset has received a code | release-time |
| **Two failed sign-ins for one account** | the re-issue cannot tell them apart and refuses with a transport-level input error | an accepted ambiguity, `ADR-011` amendment |

**A note on how these were found.** Every item above was produced by a test, a review or an implementation, and each
names its source. None of them is a plan.

---

## 6. Decisions needed

**None.** The two requirement-level limitations were put to the Customer and accepted on 30 November. There is nothing
in this round waiting on an answer.

What the group is asked for is a **verdict on the round**, not a decision.

---

## 7. What the next round should be

In order of what the evidence argues for:

1. **A browser client**, because the system cannot be used by a human without one, and because the UX design has
   never been measured against a delivered screen.
2. **The accessibility audit of the delivered client**, which `docs/06-ux-design.md` §9 dates to a later round and
   which the project has never done.
3. **The module and API documents are written** (`docs/07`, `docs/08`), so the documentation debt is current.

---

## 8. Requested verdict

> **Does this prototype demonstrate that the process works?**
>
> The claim the project is testing is not that a multi-agent build produces working software — it is that a
> software-engineering process makes the result **checkable**. The evidence for that claim is in this report:
>
> - **155 tests, all passing, and the two boundary checks have each been observed to fail** on a deliberately broken
>   build. A check never observed to fail is a sentence with a filename; these are not that.
> - **The defect that would have shipped is not in the code**, because an independent critic was asked to attack a
>   proposal its author had already signed off.
> - **The defect the process missed was found by building**, and the record was amended rather than the code quietly
>   exceeding it.
> - **Two limitations were put to the Customer as named conditions** and accepted with the conditions visible. They
>   are in the record with reversal conditions written **before** the acceptance.
>
> A round can pass every check the team set itself and still be the wrong build — that happened to this project once
> already, and the whole round was voided. This report is written so that the group can tell which of the two it is
> looking at.
