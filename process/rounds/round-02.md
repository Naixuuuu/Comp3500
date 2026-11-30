# Round 2 — prototype `v0.5.0-beta.1`

**To:** the Group Leader · **From:** the delivery team · **Date:** 1 December 2026
**This version is the round-1 prototype:** tag `prototype-1`, which points at the same commit as `v0.5.0-beta.1`. It is
the first end-to-end deliverable of the current cycle and the baseline later increments build on — evolutionary, not
throwaway, and expected to change in response to the verdict.
**What this is:** the first round in which the system is **usable by a person** — a browser interface over the delivered
server, all seventy-three acceptance criteria observable, both contract checks satisfied with recorded failing runs.
It is **not** a finished product, and §5 says why in detail.

---

## 1. What works

A person opens one address, sees the voting forms, signs in as a voter with a code, casts one ballot, and is refused a
second. An administrator signs in, creates a form with options, creates a voter account, and sees the live count.

| | |
|---|---|
| **Start** | `cd src/server && npm install && npm start` |
| **Open** | **`http://127.0.0.1:3000/`** — the client and the API on one address, one command |
| **Version** | the server prints `v0.5.0-beta.1` at start-up; the client footer shows it |
| **Owner setup** | once per store: `ELECTION_ADMINISTRATOR_SECRET=… npm run provision-administrator` |
| **Ten screens** | voting forms · voting form · voter sign-in · administrator sign-in · create form · manage form · delete form · create account · re-issue a code · problem page |

---

## 2. Verified numbers

Everything below was run at the gate, not assembled from reports.

| Measurement | Value |
|---|---|
| Automated tests | **165, all passing, 0 failing** |
| — server unit and HTTP tests | 64 |
| — acceptance tests, one per criterion | 72 + **10 interface tests** |
| — contract checks and their self-tests | 19 |
| Acceptance criteria covered | **72 of 73** — the gap is §5 |
| Source | 2,969 lines server + 5 client files |
| Operations | **14**, each registered once through one binder |
| Tables | **8**, two `WITHOUT ROWID`, three append-only |
| Requirements traced to evidence | **14 of 14** |
| **`TST-37`** platform evidence (`C-3`) | **PASS** — 14 documented = 14 manifest = 14 live Express routes, exact two-way |
| **`TST-38` Check A** structural (`B-1a`, `B-2`) | **PASS** — 37 files classified, no boundary violation, one response writer |
| **`TST-38` Check B** behavioural (`B-1b`) | **PASS** — a hand-built refusal becomes a 500 fault, never a response |
| **Accessibility** | **33 checks measured in a real browser: 29 pass, 3 partial, 1 fail** |
| Recorded deliberate violations | **5**, each with its real failing output |
| **No check was weakened** | `git diff 436169f HEAD -- tests/checks` is **empty** |

### The evidence, quoted

`C-4` accepts the boundary check only once it has been **observed to fail**. Each violation below was injected into a
copy and caught:

```
Check A   [R-PART-EDGE] edge may not import persistence (docs/04 §2.3)
Check A   [R-EXPRESS] Express may be imported only by the edge (B-2), not by services
Check A   [R-EMITTER] more than one response-writing module exists; only the single emitter may write a response
TST-37    the route manifest and docs/08-api.md disagree: POST /api/accounts: manifest=0, documented=1
Check B   operation 6 answered with a fault (success): {"error":{"kind":"fault"}}
```

Reproduce: `node tests/checks/record-negative-runs.mjs`. The client adds no Express route and lives outside the checked
server tree, so route equality and the single-emitter rule stayed true — **the temptation when a subsystem lands is to
widen the check until the new thing fits, and that did not happen.**

---

## 3. What the interface has to say that a product would hide

These are not copywriting; they are requirements (`CR-13`, `FR-28`, and the customer's decisions), and they appear
where a person will need them:

| Where | What it says |
|---|---|
| Beside the phone step and the code field | the phone is **not verified**; the code proves the code was typed, not who owns the number |
| Beside the simulated code | the code is on screen because delivery is simulated until release |
| Beside the countdown | the countdown is a display; **the server decides** whether a ballot is accepted |
| The cast confirmation | **"There is no receipt and no confirmation number. The system keeps no record you can use to check this ballot later."** |
| The cast area, before casting | **"This page cannot show whether this account has already cast one; if it has, the system will refuse a second ballot."** |

The last two are the honest ones. There is no "you have already voted" state because no operation exposes one, so the
interface says it cannot tell you — and the `already_voted` refusal is the only truth.

---

## 4. What review found, and what building found

**Review caught the defect that would have shipped.** Design pass 1 placed the single-ballot guard at a unique
constraint but pre-read the record first, so on a serialised store the constraint could never be the deciding step. An
independent critic found it. **The delivered code has no such read**: the cast path maps the insert's uniqueness
rejection to `already_voted`, once, in one transaction. A regression here fails the round.

**Building caught what review missed.** `FR-27` requires a failed delivery to be recoverable, but the fourteen-operation
catalogue had **no way to address the failed sign-in** — no list operation, no exposed reference. Five rounds of design
review did not notice. The re-issue is now addressed by the account's phone number, which was **outside `ADR-011`'s
enumerated uses**, so `ADR-011` was **amended** rather than the code quietly exceeding it.

**The verifier caught what the implementer's own walkthrough missed.** The client round self-assessed 31/31. The
independent verifier, driving its own harness, found two defects: the phase was rendered as the raw token `not_open`
because a message table keyed in upper case was looked up with a lower-case value; and both voter sign-in fields sat
**outside** their `<form>`, so Enter did nothing — invisible to a walkthrough that only clicks. Both are fixed.

---

## 5. What does **not** work

| Limitation | Effect on a person using it | Status |
|---|---|---|
| **One way to find a form** | a form is reachable only from the list or by typing its URL; there is no search, no second route. Accessibility check **A17 fails** on this | measured, reported |
| **No pause for the countdown** | an auto-updating display cannot be paused; the essential-content exception is claimed, not met by a control | **A12 partial** |
| **Seven messages give no next step** | `wrong_credentials`, `form_not_found`, `form_not_open`, `form_closed_cast`, `multiple_options`, `already_voted`, `final_count_not_available` say what happened but not what to do | **A29 partial** |
| **`T-2` machine-level unlinkability** | the stored records cannot be joined, but raw database-file internals could still show same-transaction grouping | **accepted by the Customer** |
| **`T-17` `FR-22` is conditional** | a closed form cannot be reopened **only while the release clock is monotonic** | **accepted by the Customer** |
| **No sign-out, no session expiry** | reloading loses the remembered sign-in; there is no sign-out control and no administrator reset | by design, stated on screen |
| **Real text messages not exercised** | delivery is simulated until release; no real handset has received a code | release-time |
| **No mobile layout** | desktop-first by the customer's decision; reflow at 320 px was measured and passes, which is not a mobile design claim | out of scope |
| **No migration mechanism** | an existing store with a divergent schema opens unchanged and undetected | not done |
| **`AC-34.1` has no test** | that requirement's evidence is a **recorded inspection**, not a behavioural test | named in `docs/09` |

**The interface is not pretty.** It is a plain, high-contrast, keyboard-usable document. The design specified structure
and measured accessibility, not visual polish, and this report does not claim polish.

---

## 6. Decisions needed

**None.** Both requirement-level limitations were put to the Customer as named conditions and accepted on 30 November,
each with its reversal condition written before the acceptance.

The group is asked for a **verdict on the round**, not a decision.

---

## 7. Why this round is `-beta` and not `1.0.0`

`-beta` means **feature complete and frozen for review**: the ten screens exist, the acceptance criteria are
observable, and nothing below is a missing feature. `1.0.0` is a promise that the system is stable, and the project
makes it only when a round is **accepted**.

The version ladder is `VERSIONS.md`; the ladder exists so that a reviewer knows whether the thing in front of them will
move under them. A beta that gains a feature goes back to alpha.

---

## 8. Requested verdict

> **Do the requirements hold in a system a person can use?**
>
> The claim under test was never that a multi-agent build produces software. It is that a software-engineering process
> makes the result **checkable**. The evidence:
>
> - **165 tests pass, and all three contract checks have each been observed to fail** on a deliberately broken build.
>   **No check was weakened to accommodate the client** — the check files are byte-identical to before it existed.
> - **Twenty-nine of thirty-three accessibility checks pass, and the four that do not are written down** with their
>   evidence. `C-2` excluded a *claim* of conformance; it required a *measurement*, and the measurement includes the
>   failures.
> - **The defect that would have shipped is not in the code**, because an independent critic was asked to attack a
>   proposal its author had already signed off — and **the two defects in the interface were found by a reviewer who
>   drove the system herself**, not by the author's own walkthrough.
> - **Two limitations are on the record as named conditions the Customer accepted**, with reversal conditions written
>   before the acceptance.
>
> A round can pass every check the team set itself and still be the wrong build. This project has already voided one
> such round. This report is written so the group can tell which kind it is looking at.
