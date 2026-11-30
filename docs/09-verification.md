# Verification record — v0.1.0 round

**Round.** The v0.1.0 prototype round (`process/01-journal.md` entry 022): `dv-impl` delivered the server
under `src/server/`; `dv-verify` delivered this record, the two C-3/C-4 checks and the acceptance suite
under `tests/`. **Written:** 2026-12-01 by `dv-verify`. This file, `tests/`, the evidence below, and the
session log entry are the verification side of the round.

**Headline.** 155 automated tests pass (`node --test "tests/**/*.test.js"` → tests 155, pass 155,
fail 0). 72 of the 73 acceptance criteria have an executable test; the one that does not is
inspection-only by its own requirement (AC-34.1). TST-37 passes on the delivered tree. TST-38 Check A
and Check B pass on the delivered tree, and both have been **observed to fail** with recorded output
when a deliberate violation is injected into a copy of the build.

---

## 1. How the verification is arranged

Two halves, deliberately separated because they prove different things:

| Half | Location | Proves |
|---|---|---|
| **The contract's platform and architecture evidence** | `tests/checks/` | C-3 (TST-37) and C-4 (TST-38 Check A structural, Check B behavioural), with recorded negative runs |
| **The acceptance suite** | `tests/acceptance/` | the 73 acceptance criteria of `docs/02-specification.md` §3, over the delivered HTTP interface |

The acceptance suite speaks HTTP only. It contains **0 direct application-operation calls**
(`Select-String tests/acceptance tests/acceptance/support -Pattern 'operations\.(identity|forms|balloting|accounts|counts)\.'`
→ 0 matches); fixtures are built through the operations, and stored records are read with `node:sqlite`
in read-only mode only where the criterion is about the stored record. The test bindings ADR-009
describes are composition bindings: a controllable clock, the deterministic failing-delivery adapter,
and the offline recording transport for the release composition. No test can reach a test arrangement
through the interface.

Commands:

```sh
node --test "tests/**/*.test.js"          # whole suite (155 tests)
node --test "tests/acceptance/*.test.js"  # acceptance suite (72 tests)
node --test "tests/checks/*.test.js"      # checks and their self-tests (19 tests)
node tests/checks/check-a-boundary.mjs    # TST-38 Check A CLI (exit 0 = PASS)
node tests/checks/record-negative-runs.mjs # reproduce the recorded negative runs
```

`M12` for this round: **155** automated tests — `node --test "tests/**/*.test.js"` reports
`tests 155 / pass 155 / fail 0`; of these 72 are the acceptance suite, 19 are the checks and their
self-tests, and 64 are `dv-impl`'s unit tests delivered with the implementation.

---

## 2. Traceability: requirements of record → tests

All **14 of 14** requirements of record carry a test (`D1` = 14/14 = 100%): the 12 behavioural
requirements through a CR → FR → TST chain, and CR-14/CR-15 through C-3/C-4 to TST-37/TST-38. The
acceptance criteria are the AC bullets in §3.1–§3.13; 73 exist, 72 are automated here.

| CR | FR | TST ids | Acceptance criteria automated | Test file |
|---|---|---|---|---|
| CR-1 | FR-1 | TST-1 | AC-1.1, AC-1.2 | `tst-01-07-voting-forms.test.js` |
| CR-2 | FR-2, FR-3, FR-4 | TST-2, TST-3, TST-4 | AC-2.1; AC-3.1; AC-4.1–4.3 | `tst-01-07-voting-forms.test.js` |
| CR-3 | FR-5, FR-6, FR-7 | TST-5, TST-6, TST-7 | AC-5.1–5.2; AC-6.1–6.2; AC-7.1–7.2 | `tst-01-07-voting-forms.test.js` |
| CR-4 | FR-8 … FR-14 | TST-8 … TST-14 | AC-8.1–8.2; AC-9.1–9.3; AC-10.1; AC-11.1; AC-12.1–12.2; AC-13.1–13.2; AC-14.1–14.3 | `tst-08-14-administration.test.js` |
| CR-5 | FR-15, FR-16, FR-17 | TST-15, TST-16, TST-17 | AC-15.1; AC-16.1–16.4; AC-17.1 | `tst-15-22-time.test.js` |
| CR-6 | FR-18, FR-19 | TST-18, TST-19 | AC-18.1–18.2; AC-19.1–19.2 | `tst-15-22-time.test.js` |
| CR-7 | withdrawn | — | — | not a requirement of record |
| CR-8 | FR-20 | TST-20 | AC-20.1–20.2 | `tst-15-22-time.test.js` |
| CR-9 | FR-21, FR-22 | TST-21, TST-22 | AC-21.1–21.2; AC-22.1–22.2 | `tst-15-22-time.test.js` |
| CR-10 | FR-23 … FR-28 | TST-23 … TST-28 | AC-23.1–23.3; AC-24.1–24.2; AC-25.1–25.2; AC-26.1–26.2; AC-27.1–27.2; AC-28.1 | `tst-23-28-sign-in.test.js` |
| CR-11 | FR-29, FR-30 | TST-29, TST-30 | AC-29.1–29.3; AC-30.1–30.4 | `tst-29-33-counts-privacy.test.js` |
| CR-12 | FR-31, FR-32, FR-33, FR-34 | TST-31, TST-32, TST-33; **TST-34 untested** | AC-31.1–31.4; AC-32.1; AC-33.1 | `tst-29-33-counts-privacy.test.js` |
| CR-13 | FR-35, FR-36 | TST-35, TST-36 (+TST-19 shared) | AC-35.1; AC-36.1–36.3 | `tst-35-36-unlinkability.test.js` |
| CR-14 | platform constraint | **TST-37** | C-3 evidence | `tests/checks/tst-37-platform.test.js` |
| CR-15 | architecture constraint | **TST-38** | C-4 evidence | `tests/checks/tst-38-check-a.test.js`, `tests/checks/tst-38-check-b.test.js` |

Every test name states its test id and acceptance criterion, e.g. `TST-19 — AC-19.1: simultaneous
ballot attempts by one account accept exactly one`.

**Coverage counts.** 73 acceptance criteria exist
(`(Select-String docs/02-specification.md -Pattern '^\- \*\*AC-').Count` → 73). 72 are automated
(72 `test(` cases in `tests/acceptance/*.test.js`). The one not automated is AC-34.1, which is
inspection-only by its own requirement. `M13` = **1**.

---

## 3. C-3 platform evidence — TST-37

`tests/checks/tst-37-platform.test.js` reads the operation list from `docs/08-api.md` §3 and asserts,
against the delivered tree and the running system:

1. the documented start command runs as an operator runs it (`cmd.exe /d /s /c npm start` from
   `src/server/`, ephemeral port, fresh store) and answers a real HTTP request; the runtime is read from
   the process;
2. Express is declared in `src/server/package.json` and resolvable from the installed tree, at a
   version satisfying the declaration;
3. **exact set equality in both directions** between the documentation register, the binder's route
   manifest and the live Express 5 router (`app.router.stack`): a documented operation with no route
   fails; a route with no documented operation fails; a route registered twice fails;
4. no hand-rolled dispatcher: exactly one module in the edge imports Express, routes are registered
   through the one binder, no other module matches request paths, no module creates a second HTTP
   server.

**Result: PASS.** Recorded output: `tests/checks/negative-runs/tst-37-0-pass-on-delivered.txt`.
The report it prints records: Node `v24.20.0`, engine range `>=24.0.0`, start command
`npm start (node src/main.js)`, Express declared `5.3.0` / installed `5.3.0`, 14 documented operations,
14 manifest entries, 14 live Express routes, Express importers `["web/create-app.js"]`, and one
answered status per operation (all 14 answered: `200` successes or the documented refusal, e.g.
`POST /api/administrator/sign-in` → `401 wrong_credentials`; `GET /api/voting-forms` → `200`).

**Falsifiability, recorded.** One documented operation's route registration was removed from a *copy*
of the catalogue, and the check failed on the disagreement:

```
POST /api/accounts: manifest=0, documented=1
AssertionError: the route manifest and docs/08-api.md disagree
```

Command and full output: `tests/checks/negative-runs/tst-37-1-removed-route.txt`. On the delivered tree
the check passes again (`tst-37-2-restored-pass.txt`).

---

## 4. C-4 architecture evidence — TST-38

### 4.1 Check A (structural)

`tests/checks/check-a-boundary.mjs`, wrapped by `tests/checks/tst-38-check-a.test.js`. It classifies
every `.js` file under `src/server/src` into exactly one of the eight parts, parses and resolves every
import statically (unresolved imports and non-literal dynamic imports **fail closed**), enforces the
permitted-edge table of `docs/04-architecture.md` §2.3, the Express-only-in-the-edge rule, the
storage-driver confinement, the ports/adapters rules, and the single-response-writer rule.

**Result: PASS** — 35 files, all eight parts non-empty, emitter `web/emit-result.js`.

The checker's own self-tests (`tests/checks/check-a-self-test.test.js`, 15 tests) prove it reports a
failure for each violation class before the delivered tree is relied on: edge imports persistence,
service imports Express, second response writer, missing emitter, unclassified file, unresolved import,
non-literal dynamic import, views importing another part, domain importing a Node built-in, storage
driver outside persistence, composition importing Express, service importing an adapter, views
importing a port, and a string/comment that looks like an import.

**Falsifiability, recorded** (each against a copy of the delivered tree; the delivered `src/` is never
edited):

| Deliberate violation | Recorded failing output |
|---|---|
| edge imports the persistence module (B-1a) | `[R-PART-EDGE] web/illegal-persistence-probe.js:2 — edge may not import persistence (docs/04 §2.3)` |
| an application service imports Express (B-2) | `[R-EXPRESS] services/illegal-express-probe.js:2 — Express may be imported only by the edge (B-2), not by services` |
| a handler contains a response-writing call | `[R-EMITTER] web/illegal-handler-probe.js:2 — more than one response-writing module exists; only the single emitter may write a response (found 2)` |

Files: `tests/checks/negative-runs/check-a-1-…`, `check-a-2-…`, `check-a-3-…`; the pass output before
and after is `check-a-0-pass-on-delivered.txt` and `check-a-4-restored-pass.txt`.

### 4.2 Check B (behavioural)

`tests/checks/tst-38-check-b.test.js`. It builds the delivered parts, calls the delivered
`createApp({operations, views, verifyRefusal})` with a **recording view** and a **recording verifier**
(the exact call ADR-006 describes), serves the delivered Express application, and:

1. asserts the catalogue equals `docs/08-api.md` §3 exactly, the binder manifest equals the catalogue,
   and the live Express route stack equals the manifest — each operation exactly once, both
   directions;
2. drives **every operation through a success and through every refusal condition the interface
   reference names for it** — 54 driven responses on the simulated composition and 5 on the
   failing-delivery composition. Every one of the sixteen stable refusal codes is exercised. Every
   emitted refusal must have been accepted by the recording verifier, in response order, with the code
   the response carried; every driven response must have been rendered by the recording view (single
   emission path); a 500 fault where a documented answer is expected fails the check;
3. a fabricated-refusal probe: a handler returns a hand-built `{kind:"refusal"}` with no provenance →
   `500 {"error":{"kind":"fault"}}`, the fabricated code does not reach the response, and the view is
   not called.

**Result: PASS.** Recorded output: `tests/checks/negative-runs/tst-38-check-b-0-pass-on-delivered.txt`.
The report it prints: catalogue 14, manifest 14, live Express routes 14, documented operations 14;
main composition 54 driven responses / 31 refusals / 31 verifier calls / 54 view renders, all
provenance acceptances true; failing-delivery composition 5 driven / 2 refusals / 2 verifier calls /
5 view renders; fabricated refusal `status 500`, `body {"error":{"kind":"fault"}}`,
`reachedResponseAsRefusal false`, `reachedView false`.

**Falsifiability, recorded.** A delivered handler (`viewVotingForm`) was patched in a *copy* to return a
hand-built refusal. The check failed with the fault classification visible in its output:

```
main: operation 6 answered with a fault (success): {"error":{"kind":"fault"}}
```

Command and full output: `tests/checks/negative-runs/tst-38-check-b-1-fabricated-refusal.txt`; the
delivered tree passes again afterwards (`…-2-restored-pass.txt`).

### 4.3 What the checks do not prove

Recorded so the claim is not read wider than the evidence (`docs/04-architecture.md` §4.7):

- **Check A proves import direction, not behaviour.** A module could import only what it is allowed to
  and still contain a rule it should not. The behavioural half is Check B, and Check B only covers the
  operations and refusals it drives.
- **Check B proves the delivered refusals were minted and verified; it does not prove an
  unexercised path cannot fabricate one.** The fabrication probe is the counter-example that shows the
  emitter refuses a fabricated value; it does not enumerate every future code path.
- **Neither check proves the engine's raw-file ordering or timing**; the residual limitation of the
  unlinkability evidence (`docs/05-data-model.md` §6, NE-4) is recorded, not claimed away.
- The negative runs are runs against a patched **copy**; the delivered tree is untouched, and the
  restored pass is recorded to show it.

---

## 5. Acceptance suite — coverage and honest gaps

72 of 73 acceptance criteria are automated (§2). The gaps, and the ones the requirements themselves
record as not test-evidenced (`docs/02-specification.md` §7.2), are:

| # | Criterion | Status | Why / what is used instead |
|---|---|---|---|
| NE-1 / TST-34 | AC-34.1 — every use of the phone number is inside the sign-in step | **not automated** | A negative over every use cannot be established by a test; the requirement's own evidence is a recorded inspection (CR-12 (f)). No test id is claimed. |
| NE-2 | FR-26 — a real text message at a real handset | **not automatable before release** | No message may be sent before release. AC-26.1 (release composition hands the code to the delivery service and shows it nowhere) and AC-26.2 (the request conforms to the documented provider interface, offline recording transport) are automated; the handset leg is release-time evidence. |
| NE-3 | FR-32 — no other stored record holds personal data | test + inspection | AC-32.1 asserts the account record's fields and scans every stored table for the account's name and phone values: each occurs exactly once, in `account`. The wider global negative is inspection evidence, as the requirement records. |
| NE-4 | AC-36.2 — no inference channel pairs a ballot with an account | test, with recorded limit | AC-36.2 enumerates every stored value and column that could pair a recorded ballot with an account, checks `WITHOUT ROWID` and the absence of sequence/time values, and fails on any pairing it finds. Raw-store-page ordering and timing are outside the record surface and outside the test, as recorded in `docs/05-data-model.md` §6. |
| NE-5 | FR-28 — no interface claims the phone is verified | test, bounded | AC-28.1 audits every response the delivered interface defines for the claim; content the system does not generate is outside its reach, as recorded. |

Other honest limits of the automated suite:

- **Concurrency criteria are safety disjunctions, not deterministic orderings.** AC-7.2 accepts either
  documented outcome of the simultaneous cast/delete; AC-19.1 requires exactly one acceptance among
  simultaneous attempts. Both are driven with `Promise.all` over real HTTP and passed in this round;
  neither claims which request the store sees first.
- **The release composition's real HTTP transport is not exercised** — the contract test uses the
  offline recording transport (AC-26.2). That is the interface-conformance evidence the criterion
  names; real delivery remains NE-2.
- **The browser/client half of the interface-evidenced criteria** has no delivered client in this
  round: the suite asserts the server-side values and response surfaces (phase, `remaining_ms`,
  masked phone, code visibility by composition). No rendered-client claim is made.

---

## 6. Where the documents and the build disagreed

Found during this verification; reported rather than edited outside my scope:

1. **The behavioural check's injection seam is not exposed by `createSystem`.** ADR-006 and
   `docs/04-architecture.md` §4.4 describe building a test composition with a recording verifier and
   recording view. The delivered `composition/create-system.js` wires the views and the verify-only
   capability itself and accepts no injection for them. **Resolution used:** Check B assembles the
   documented `createApp({operations, views, verifyRefusal})` call from the delivered part factories
   (the delivered parts, the delivered factory), which is the seam ADR-006 actually specifies at the
   edge. This is a document/build seam gap, reported to `dv-impl`/lead; it is not a behavioural defect
   (the delivered factory verifies provenance, proved by the fabrication probe).
2. **`docs/07-modules.md` §12's delivered-status text is stale.** It records TST-37 and Check B as
   files that "were not present when this increment was reported". Both exist in this round and pass
   with recorded negative runs; the section should be updated by its owner.
3. **`docs/08-api.md` §1.1 documents `npm test` as running the repository test tree** through the
   package script `node --test "../../tests/**/*.test.js"`. This was not exercised in this round (the
   suite is run from the repository root, as the commands in §1 show); flagged so the two entry points
   are checked by their owner.
4. No disagreement was found between the fourteen documented operations and the delivered routes: TST-37
   compares them in both directions and passes.
5. No behavioural defect was found in the delivered build during this round: no operation answered with
   an undocumented refusal code or status, no fault appeared on the driven paths, and the counts
   computed from the stored rows equal the counts the interface reports.

---

## 7. Evidence index

| Evidence | Path |
|---|---|
| TST-37 pass on the delivered tree | `tests/checks/negative-runs/tst-37-0-pass-on-delivered.txt` |
| TST-37 failure with one route removed | `tests/checks/negative-runs/tst-37-1-removed-route.txt` |
| TST-37 pass after restore | `tests/checks/negative-runs/tst-37-2-restored-pass.txt` |
| Check A pass on the delivered tree | `tests/checks/negative-runs/check-a-0-pass-on-delivered.txt` |
| Check A three deliberate violations (failures) | `check-a-1-edge-imports-persistence.txt`, `check-a-2-service-imports-express.txt`, `check-a-3-handler-writes-response.txt` |
| Check A pass after restore | `tests/checks/negative-runs/check-a-4-restored-pass.txt` |
| Check B pass on the delivered tree | `tests/checks/negative-runs/tst-38-check-b-0-pass-on-delivered.txt` |
| Check B failure with a fabricated refusal | `tests/checks/negative-runs/tst-38-check-b-1-fabricated-refusal.txt` |
| Check B pass after restore | `tests/checks/negative-runs/tst-38-check-b-2-restored-pass.txt` |
| The run summary (commands, exit codes, expected markers) | `tests/checks/negative-runs/summary.json` |
| Reproduction | `node tests/checks/record-negative-runs.mjs` |
| Acceptance suite | `tests/acceptance/*.test.js` (6 files, 72 cases) |
| Check self-tests (falsifiability of the checks themselves) | `tests/checks/check-a-self-test.test.js` (15), `tests/checks/negative-runs-self-test.test.js` (1) |

`M12 = 155` (`node --test "tests/**/*.test.js"` → tests 155, pass 155, fail 0). `M13 = 1`
(AC-34.1). `M4`/`D1`: 14 of 14 requirements of record traced to executable evidence; 72 of 73 acceptance
criteria automated, 1 inspection-only by its own requirement.

This record is written at the end of the verification round; the commands and their output above were
produced in the same session and the negative-run evidence is committed with it.
