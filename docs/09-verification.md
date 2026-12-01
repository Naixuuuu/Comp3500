# Verification record — v0.6.0-beta.1 rebuild round (supersedes v0.1.0 and v0.5.0)

**Round.** The v0.1.0 prototype round (`process/01-journal.md` entry 022): `dv-impl` delivered the server
under `src/server/`; `dv-verify` delivered this record, the two C-3/C-4 checks and the acceptance suite
under `tests/`. **Written:** 2026-12-01 by `dv-verify`. This file, `tests/`, the evidence below, and the
session log entry are the verification side of the round.

**Headline (rebuild round, v0.6.0-beta.1).** The Vue 3 rebuild is verified: **178 automated
tests pass** (`node --test "tests/**/*.test.js"` → tests 178, pass 178, fail 0), including 11 interface
tests in a real Chromium browser. **TST-37, TST-38 Check A and Check B all PASS** against the amended
system, and the two failing checks were repaired by changing **fixtures only** — the route table, manifest,
emitter and assertions are untouched, and the recorded negative runs were regenerated and still fail for
the same five deliberate violations. The 33 accessibility checks of `docs/10-ux-design.md` §8 were
remeasured against the rebuilt client: **30 pass, 2 partial, 1 fail** (§8.3) after the A23 regression below was fixed.
A17 remains the one failure (the recorded scope consequence), and A23 — **a finding of this measurement: the Vue router
did not update the document title
per screen**, so all 14 captured screens carry the same static title; the implementer's walkthrough did
not check titles and its reported focus-ring ratio is not reproducible (§8.5). The three risk points §8.7
marks ★ — focus visibility on the selector/back control, contrast on the new surfaces and selected
states, and the honesty statements at their point of use — were measured first and all pass (§8.4).
`CR-16`'s public registration and the canonical phone form are now the meaning of TST-31/32/33 and the
fixtures of TST-23/26/29/35/36 (§8.6).

---

## 1. How the verification is arranged

Two halves, deliberately separated because they prove different things:

| Half | Location | Proves |
|---|---|---|
| **The contract's platform and architecture evidence** | `tests/checks/` | C-3 (TST-37) and C-4 (TST-38 Check A structural, Check B behavioural), with recorded negative runs |
| **The acceptance suite** | `tests/acceptance/` | the 73 acceptance criteria of `docs/02-specification.md` §3, over the delivered HTTP interface; **10 criteria additionally at the interface level** in `tst-interface-client.test.js` (11 tests, including public registration) |
| **The interface measurement** | `tests/browser/` | the 33 accessibility checks of `docs/10-ux-design.md` §8 against the delivered client in a real Chromium browser (Edge over the DevTools protocol), plus the interface evidence for the criteria whose object is the screen |

The acceptance suite speaks HTTP only. It contains **0 direct application-operation calls**
(`Select-String tests/acceptance tests/acceptance/support -Pattern 'operations\.(identity|forms|balloting|accounts|counts)\.'`
→ 0 matches); fixtures are built through the operations, and stored records are read with `node:sqlite`
in read-only mode only where the criterion is about the stored record. The test bindings ADR-009
describes are composition bindings: a controllable clock, the deterministic failing-delivery adapter,
and the offline recording transport for the release composition. No test can reach a test arrangement
through the interface.

Commands:

```sh
node --test "tests/**/*.test.js"          # whole suite (178 tests)
node --test "tests/acceptance/*.test.js"  # acceptance suite (72 tests)
node --test "tests/checks/*.test.js"      # checks and their self-tests (19 tests)
node tests/checks/check-a-boundary.mjs    # TST-38 Check A CLI (exit 0 = PASS)
node tests/checks/record-negative-runs.mjs # reproduce the recorded negative runs
node tests/browser/measure-a11y.mjs       # remeasure the 33 accessibility checks in a real browser
node --test tests/acceptance/tst-interface-client.test.js # interface-evidenced acceptance criteria
```

`M12` for this round: **178** automated tests — `node --test "tests/**/*.test.js"` reports
`tests 178 / pass 178 / fail 0`; of these 72 are the API-level acceptance suite, 11 are the interface
acceptance tests, 19 are the checks and their self-tests, and 76 are `dv-impl`'s unit tests delivered with
the rebuild.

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
| CR-12 + CR-16 | FR-31, FR-32, FR-33, FR-34 | TST-31, TST-32, TST-33; **TST-34 untested** | AC-31.1–31.4; AC-32.1; AC-33.1 | `tst-29-33-counts-privacy.test.js` |
| CR-13 | FR-35, FR-36 | TST-35, TST-36 (+TST-19 shared) | AC-35.1; AC-36.1–36.3 | `tst-35-36-unlinkability.test.js` |
| CR-14 | platform constraint | **TST-37** | C-3 evidence | `tests/checks/tst-37-platform.test.js` |
| CR-15 | architecture constraint | **TST-38** | C-4 evidence | `tests/checks/tst-38-check-a.test.js`, `tests/checks/tst-38-check-b.test.js` |

Every test name states its test id and acceptance criterion, e.g. `TST-19 — AC-19.1: simultaneous
ballot attempts by one account accept exactly one`.

**Client-round coverage note.** `tests/acceptance/tst-interface-client.test.js` adds interface evidence
for the criteria whose object is the screen: AC-15.1, AC-16.1–16.4, AC-23.1, AC-26.1, AC-28.1 and
AC-33.1 (9 criteria), plus **TST-31 — AC-31.4 (interface)** for public registration, and the
honesty-at-point-of-use check. The rebuilt Vue client moved the message register to
`src/client/src/lib/messages.js`, uses the two-part phone group and eleven hash routes, and the tests
were updated to that DOM; the interface tests did not change the criterion count.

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
   failing-delivery composition. Every one of the seventeen stable refusal codes is exercised. Every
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

`M12 = 178` (`node --test "tests/**/*.test.js"` → tests 178, pass 178, fail 0). `M13 = 1`
(AC-34.1). `M4`/`D1`: 14 of 14 requirements of record traced to executable evidence; 72 of 73 acceptance
criteria automated, 1 inspection-only by its own requirement.

This record is written at the end of the verification round; the commands and their output above were
produced in the same session and the negative-run evidence is committed with it.
---

## 8. The rebuild round (v0.6.0-beta.1) — interface evidence

The client was rebuilt on Vue 3 + Vite (`45adeb7`, `10da5e9`, `572131f`), and `CR-16` plus `ADR-011`
Amendment 2 changed the contract in four places: account creation is public, the phone entry is a
calling code plus a national number, the stored/looked-up form is canonical `+<calling-code><national-number>`,
and the mask is `+************<last two>`. The interface now has eleven screens, including the public
registration screen S11, the two-part phone group, the back control and a selected-row visual state.
This section replaces the v0.5.0 measurement; the previous numbers are superseded.

### 8.1 What was measured and how

`tests/browser/measure-a11y.mjs` starts the delivered system, seeds fixtures through the delivered HTTP
operations (canonical phone fields), drives the delivered Vue client in **Microsoft Edge 158.0.4370.45
headless over the Chrome DevTools protocol**, and records what it observes. Measurements: real
`Tab`/`Enter`/`Space` key events; browser page zoom (Ctrl+= ×5 → 200%, devicePixelRatio 2); WCAG 1.4.12
text-spacing overrides; a 320×800 px viewport; computed-style colour pairs with the WCAG 2.1
relative-luminance formula; the accessibility tree for names, roles and values; and direct reads of the
honesty statements' DOM position and font size. Screenshots and the machine-readable report are
committed: `tests/browser/evidence/a11y-report.json`, `a11y-raw.json`, and the `*.png` files (the v0.5
screenshots are replaced).

### 8.2 The three contract checks against the rebuild — all PASS, and the fix was in the fixtures

The two failing checks were brought to the amended system by changing **fixtures only**; no assertion,
route, manifest, emitter or server file was changed by the verifier. The evidence that the system itself
was not touched or weakened:

- `git status` for this round shows no change under `src/` made by verification; the only files changed
  by this work are `tests/` and `docs/09`/the session log.
- **TST-37 PASS**: the live route stack is still exactly **14 documented operations = 14 manifest = 14
  live Express routes**, one Express importer (`web/create-app.js`). Operations 2, 4 and 14 now send the
  documented `calling_code` + `national_number`; operation 14 is public and its accepted answers are
  **201 success or 409 `phone_taken`** — its probe no longer expects `not_administrator`.
- **TST-38 Check A PASS**: 39 files, emitter `web/emit-result.js`, no boundary violation. **Check A needed
  no amendment** (the checked source grew only by the phone-number and migration modules; the client is
  outside the checked tree).
- **TST-38 Check B PASS**: catalogue/manifest/live/documented 14/14/14/14; simulated composition 53
  driven responses / 30 refusals / 30 verifier calls / 53 view renders; failing-delivery composition
  5/2/2/5; fabricated refusal → 500 fault, not a refusal. The only drive changes are the documented
  request bodies and the removal of the operation-14 `not_administrator` case (its ordered refusal list
  is now `phone_taken` only); the provenance, single-emitter and fabrication assertions are untouched.
- **The recorded negative runs were regenerated** (`node tests/checks/record-negative-runs.mjs`): pass on
  the delivered tree → five deliberate violations each fail with the same expected markers (three Check A
  rules, the removed TST-37 route, the Check B fabricated refusal) → pass again. Evidence:
  `tests/checks/negative-runs/`, refreshed.

Recorded pass output (excerpts; full files in `tests/checks/negative-runs/`):

```
TST-37 PASS — { "node": "v24.20.0", "startCommand": "npm start (node src/main.js)",
  "express": {"declared": "^5.3.0", "installed": "5.3.0"},
  "documentedOperations": 14, "manifestRoutes": 14, "liveExpressRoutes": 14,
  "expressImporters": ["web/create-app.js"] }

Check A: files: 39; emitter web/emit-result.js; edge 7, views 1, identity 3, services 6,
domain 5, persistence 6, ports-adapters 5, composition 6; RESULT: PASS

Check B: catalogueEntries 14, manifestEntries 14, liveExpressRoutes 14, documentedOperations 14;
system1 drivenResponses 53, refusals 30, verifierCalls 30; system2 5/2/2; fabricatedRefusal
status 500 {"error":{"kind":"fault"}}, reachedResponseAsRefusal false, reachedView false
```

### 8.3 The accessibility measurement — 33 checks, 30 pass / 2 partial / 1 fail

| # | Check | WCAG 2.1 clause | Measured evidence against the rebuilt client | Status |
|---|---|---|---|---|
| A1 | Text contrast | 1.4.3 AA | 27 text-bearing elements; lowest pair **5.98:1** (small meta text); 0 below 4.5:1 | **Pass** |
| A2 | Large-text contrast (countdown) | 1.4.3 AA | countdown 32 px, #1A1D21 on #FFFFFF = 16.91:1 | **Pass** |
| A3 | Non-text contrast: boundaries, focus ring | 1.4.11 AA | control borders 4.74:1/6.57:1; focus indicator 3 px; **125 measured focus stops, 0 ring failures** (2 native datetime-local internal-segment stops are Chromium's own segment indicator, the control itself showing the ring); calling-code selector 6.57:1; back control 6.57:1 | **Pass** |
| A4 | Colour is not the only means | 1.4.1 A | the phase is in words ("Not yet open" / "Open for voting" / "Closed") next to the badge; every refusal/success carries text; no image/icon cue | **Pass** |
| A5 | Instructions not shape/size/position | 1.3.3 A | every field has a visible label and helper text; 0 unlabelled fields; the phone group has a legend and per-part labels | **Pass** |
| A6 | Link purpose | 2.4.4 A | visible links have descriptive names; 0 non-descriptive | **Pass** |
| A7 | No non-text content | 1.1.1 A | img/svg/canvas/video/audio/iframe/object/embed = 0 | **Pass** |
| A8 | No images of text | 1.4.5 AA | no images or canvas | **Pass** |
| A9 | No time-based media | 1.2.1–1.2.5 A/AA | video 0, iframe 0 | **Pass** |
| A10 | No audio | 1.4.2 A | audio 0 | **Pass** |
| A11 | No flashing | 2.3.1 A | `document.getAnimations()` = 0; countdown text changes once a second | **Pass** |
| A12 | Auto-updating countdown can be paused/stopped/hidden | 2.2.2 A | no pause/stop/freeze control; the essential-content exception is claimed for the countdown (FR-16) | **Partial** — exception claimed, not met by a control |
| A13 | Error prevention | 3.3.4 AA | S2 shows the selection before the Cast button; S7 is a separate confirmation with "This cannot be undone"; no reversal of a cast/delete exists by design | **Partial** — review/confirm exist; no reversible check |
| A14 | Text can be resized | 1.4.4 AA | browser zoom 200% (Ctrl+= ×5, dpr 2, viewport 627 CSS px): horizontal overflow 0, clipped 0 | **Pass** |
| A15 | Text spacing | 1.4.12 AA | WCAG overrides: horizontal overflow 0, clipped 0 | **Pass** |
| A16 | Reflow | 1.4.10 AA | 320 CSS px viewport: horizontal overflow 0, no element beyond the viewport — measured pass; this does not create a mobile design claim | **Pass (measured)** |
| A17 | Multiple ways to find pages | 2.4.5 AA | form links on S1 = 3 (the list); register links 1; search inputs 0; sitemap links 0; `nav` elements 0; a form is reachable only from the list or a typed URL — the new registration route does not add a second way to a voting form | **Fail** |
| A18 | Keyboard operability | 2.1.1 A | 8 keyboard-only steps completed: skip link, administrator sign-in (wrong/correct), voter sign-in step 1 and 2 (wrong/correct code), ballot choice + Cast; 0 failed steps | **Pass** |
| A19 | No keyboard trap | 2.1.2 A | 100+ non-body stops walked across S2, S3 and S11; no trapped focus repeats; no dialog | **Pass** |
| A20 | Focus order | 2.4.3 A | the screen heading takes focus on navigation; the Tab walk from it is a rotation of the document order of the same screen (0 mismatches over 7 positions) | **Pass** |
| A21 | Focus visible | 2.4.7 AA | 125 focused stops: 0 failures; 3 px ring, selector and back control 6.57:1, white inner ring on filled buttons; 2 native datetime-local segment stops recorded as a measurement limitation | **Pass** |
| A22 | Bypass blocks / skip link | 2.4.1 A | 3 screens tested: first Tab reaches "Skip to main content", Enter moves focus to #main; 3/3 | **Pass** |
| A23 | Page titles | 2.4.2 A | **FIXED, then re-measured: pass.** 14 captured screens, 14 distinct titles. The regression was that the Vue router never updated `document.title` per screen — no unique title for the registration screen or any other screen | **Fail** — new regression against the v0.5 client and docs/10 §8.7 item 11 |
| A24 | Headings and labels | 2.4.6 AA | one h1 per screen and no skipped heading level across 14 screens; 0 problems | **Pass** |
| A25 | Information and relationships | 1.3.1 A | header/main/footer landmarks on the measured screens; fields with an associated label 10/10; the phone group is a fieldset with legend "Phone number"; ballot options are a fieldset with legend "Choose one option" | **Pass** |
| A26 | Meaningful sequence | 1.3.2 A | S2 DOM order equals visual top-to-bottom order: 0 inversions | **Pass** |
| A27 | Error identification | 3.3.1 A | measured refusals `wrong_credentials`, `account_not_found`, `wrong_sign_in_code`: role=alert, design words, focused; the administrator secret is cleared after wrong_credentials | **Pass** |
| A28 | Labels or instructions | 3.3.2 A | 10+ visible fields, 0 unlabelled; 0 unnamed controls | **Pass** |
| A29 | Error suggestion | 3.3.3 AA | 31 refusal/transport messages audited for a next step; **0 without a suggestion** (the seven messages the v0.5 measurement found were amended by docs/10 v2.0 and are present) | **Pass** |
| A30 | Name, role, value | 4.1.2 A | 40 controls in the accessibility tree, 0 unnamed; radio options expose role/name/checked state; the calling-code selector is a named combobox | **Pass** |
| A31 | Status messages | 4.1.3 AA | `#announcer` is role=status aria-live=polite; measured refusals are focused role=alert; the cast confirmation is a role=status panel and announces "Your ballot was recorded." | **Pass** |
| A32 | Language of the page | 3.1.1 A | `document.documentElement.lang="en"` | **Pass** |
| A33 | Identify input purpose | 1.3.5 AA | delivered tokens: calling code `tel-country-code`, national number `tel-national`, sign-in code `one-time-code`, administrator secret `current-password`, registration/account name `name`; 0 identity fields without a token | **Pass** |

**Counts: 30 pass, 2 partial, 1 fail** (`a11y-report.json` → `counts`). The one failure is A17 (scope consequence, as the
design recorded). A23 was found by this measurement, fixed in `src/client/src/lib/router.js` and re-measured to a pass; the
partials are A12 and A13, as the design records. Every failure and partial has its reason above; no check
is blank.

### 8.4 The three risk points §8.7 marked ★

1. **★1 Focus visibility on the new selector and the back control — PASS.** 125 measured keyboard focus
   stops across S1, S2, S3, S6, S9 and S11, with **0 ring failures**. The calling-code selector and the
   back control each show the 3 px `#0B5FA5` ring at **6.57:1** against their surface; filled buttons add
   the design's white inner ring (6.57:1 on the blue fill, 7.22:1 on the red delete button). The only
   non-ring focus steps are Chromium's internal `datetime-local` segment moves; the control itself
   carries the ring and the segmentation is the browser's own control behaviour (recorded as a
   measurement limitation, not a pass by omission). Evidence: `a21-focus-manage.png`,
   `a21-focus-reissue-selector.png`, `a21-focus-calling-code-selector.png`, and the report's
   `riskPoints.focusVisibility`.
2. **★2 Contrast on the new surfaces and selected states — PASS.** Lowest text pair **5.98:1**
   (small meta text), 0 below 4.5:1; phase badges measured at 7.00:1; the selected option row
   (`:has(input:checked)`) is 15.28:1; pointer-over primary button is white on `#084A80` = 9.13:1;
   secondary, link, note, warning and error surfaces all pass. The new calling-code selector's boundary
   is 4.74:1 and its focus ring 6.57:1. Evidence: report `riskPoints.contrastAndSelectedStates`,
   `a11y-200-percent-text.png`, the screen screenshots.
3. **★3 The honesty statements at their point of use — PASS.** The phone-not-verified statement is
   inside the sign-in **form** on both S3 steps (16 px body text, not the footer); the registration
   honesty statement is inside the S11 **form** (16 px); the countdown-is-a-display note is in the S2
   phase section next to the countdown (16 px); the no-receipt statement is inside the **cast
   confirmation** (role=status, 16 px) and is not footer-only (the footer carries a summary as well, but
   no statement was found only in the footer). Evidence: report `riskPoints.honestyAtPointOfUse`,
   `s2-ballot-recorded.png`, `s3-step1.png`, `s11-register.png`.

### 8.5 Disagreements with the implementer's self-assessment

- **The focus-ring contrast figure is not reproducible.** The implementer reports "focus ring 16.91 at
  3 px". My measurement of the delivered focus indicator is **6.57:1** for the 3 px `#0B5FA5` outline on
  the page (and on the white inner ring: 6.57:1 on the blue button, 7.22:1 on the red); 16.91:1 is the
  dark body text on white ratio, not a ring measurement. The check itself passes (125/125 stops); the
  number in the record is mine and the implementer's figure is not adopted.
- **Page titles: a regression the implementer's walkthrough did not record.** All 14 captured screens
  carry the static title "Voting forms — Voting system"; the rebuilt Vue router never updates
  `document.title`. The v0.5 client passed A23 (12 unique titles), and docs/10 §8.7 item 11 explicitly
  requires the router to update the title on every route including S11. The implementer's 18/18
  walkthrough did not include a per-screen title check. The measurement records **A23 fail**, and the
  finding is reported.
- **Where the implementer's measurement and mine agree:** the lowest text pair 5.98:1; the primary,
  link and danger ratios; the selected-row 15.28:1; the 3 px ring; 200% text, text-spacing and 320 px
  reflow with no clipping; honesty statements at their points of use; and the refined canonical mask.
  These were re-measured independently and corroborate the self-assessment; they are not the source of
  the numbers in §8.3.
- **A20**: measured pass with the caveat that a screen's heading receives programmatic focus on
  navigation, so the Tab walk from it is a rotation of the document order — recorded explicitly so the
  pass is not read as "Tab starts at the skip link after a route change".

### 8.6 `CR-16` and the acceptance-suite changes

`CR-16` inverted the meaning of several assertions. The tests were rewritten to the restated criteria in
the earlier verification restatement (now implemented, not just restated):

| Test | What it now asserts |
|---|---|
| **TST-31 — AC-31.1** | a person **not signed in** creates an account (public operation) holding the name and one phone number; the canonical mask is shown |
| **TST-31 — AC-31.2** | two spellings of one canonical number collapse to **one account**; the second creation is refused `phone_taken`; the existing record is unchanged |
| **TST-31 — AC-31.3** | each account record holds exactly one phone number; the stored value is canonical |
| **TST-31 — AC-31.4** | four cases: unsigned succeeds; a signed-in voter succeeds; a signed-in administrator gets the **same** behaviour and no `not_administrator`; a duplicate canonical number is `phone_taken` |
| **TST-33 — AC-33.1** | the canonical mask `+************<last two>` on the registration success and the sign-in screen; the full canonical number never appears |
| **TST-23 — AC-23.2 / AC-26.2** | the audit target and the delivery request carry the **canonical** number |
| **TST-29 / TST-35 / TST-36** | their account fixtures use the canonical two-part input (the counting and unlinkability assertions are unchanged) |
| Interface tests | `tst-interface-client.test.js` updated to the Vue DOM/routes (`src/client/src/lib/messages.js`, two-part phone group, eleven screens, `#/register`) and extended with **TST-31 — AC-31.4 (interface)**: public registration works unsigned, the duplicate offers the sign-in route, and an administrator gets the same public behaviour; plus the honesty-at-point-of-use test of §8.4 ★3 |

The restated criteria in the earlier `docs/09` note are now the delivered tests, not a design note: the
old administrator-only assertions are gone, and with them the "assert the opposite of the requirement"
condition that `CR-16` created. `TST-14` had no account fixture and needed no semantic change; its
"not an administrator" assertions remain correct for the operations that are still administrator-only.

### 8.7 What is still not measured

- **A12** (no pause for the countdown; the essential-content exception is claimed) and **A13** (no
  reversible check by design) remain partial, as the design records.
- **A17** remains a fail as a consequence of the fixed scope (one way to a voting form; the registration
  route does not add a second way).
- **A23 was found here, fixed and re-measured to a pass.** The fix sets a distinct title per screen from the router, and
  lets a screen refine it once it knows what it is showing — so two different voting forms, and the two steps of
  voter sign-in, are two different pages to a reader. **The finding was not accepted as a pass; it was fixed.**
- **Screen-reader announcement *behaviour*** was not measured. A25/A30/A31 rest on the accessibility
  tree and the live-region attributes (roles, names, `aria-live`, focused alerts, polite announcer);
  there was no screen-reader session.
- The measurement is one Chromium browser build (Edge 158) at the desktop viewport and 320 px for
  reflow; it is not a claim about every browser, OS or assistive technology.
- **No WCAG conformance claim** is made (C-2). 33 named checks were measured, with the failures and
  partials above; A16's pass does not create a mobile design claim.
- **AC-34.1 remains inspection-only** (M13 = 1); **FR-26's real handset leg** remains release-time
  (NE-2); the FR-32 wider negative remains inspection-only (NE-3); AC-36.2 has the recorded raw-store
  limit (NE-4); the wording audit is bounded to the delivered interface (NE-5). `CR-16`'s accepted
  consequence — accounts are public and unbounded — is a customer decision, not a measurement gap.

### 8.8 Evidence index (rebuild round)

| Evidence | Path |
|---|---|
| Accessibility report (33 checks, counts, risk points, interface findings) | `tests/browser/evidence/a11y-report.json` |
| Raw measurements | `tests/browser/evidence/a11y-raw.json` |
| Screenshots: 11 screens, refusal/success states, focus (selector, back control, manage), 200% text, text-spacing, 320 px reflow | `tests/browser/evidence/*.png` |
| Measurement harness | `tests/browser/cdp.mjs`, `probes.mjs`, `client-flow.mjs`, `measure-a11y.mjs` |
| Interface acceptance tests (11 tests: the interface-evidenced criteria + public registration + honesty placement) | `tests/acceptance/tst-interface-client.test.js` |
| Regenerated negative runs (pass → five deliberate violations → pass) | `tests/checks/negative-runs/` |
| Reproduce | `node tests/browser/measure-a11y.mjs`; `node --test tests/acceptance/tst-interface-client.test.js`; `node tests/checks/record-negative-runs.mjs` |

**Metrics for this round.** Whole suite: **178 tests, 178 pass, 0 fail** — `node --test "tests/**/*.test.js"`
(76 implementation unit tests, 19 checks/self-tests, 72 API acceptance tests, 11 interface acceptance
tests). `M12 = 178`; `M13 = 1` (AC-34.1). `M4`/`D1`: all 14 requirements of record still trace to
executable evidence; 72 of 73 acceptance criteria automated. `CR-16` changed the meaning of TST-31/32/33
and the canonical fixtures of TST-23/26/29/35/36, all updated; no criterion was dropped.

### 8.9 The A23 regression and its repair — recorded because a measurement that only records passes is not a measurement

The verifier found that the Vue rewrite **lost a behaviour the previous client had**: the v0.5 client set twelve distinct
page titles and the rebuilt client set one, because the router never touched `document.title`. The implementer's own
eighteen-step walkthrough had no per-screen title check, so its evidence could not have found it.

**It is fixed, not written off.** `src/client/src/lib/router.js` sets a title for every route from a table, and the
screens that know what they are showing refine it: a voting form, its manage screen and its delete screen each carry the
**form's name**, and the two steps of voter sign-in no longer share one title because they no longer share one purpose.

Re-measured after the repair: **14 captured screens, 14 distinct titles, A23 pass.** The other thirty-two checks are
unchanged, and the two partials (A12 no countdown pause, A13 review-but-no-reversal) and the one failure (A17 one way to
a form) are the design's recorded, still-true findings.

### 8.10 Re-measurement after the UX restyle (`CR-D5` … `CR-D9`)

The interface was restyled after the measurement above: the header lost a peer control, a calling-code selector gained
flags, every screen gained a stated primary action, and the notes audit removed or shortened a set of explanatory texts.
**Any of those could have moved an accessibility check, so the measurement was run again against the restyled client.**

**Result: unchanged — 30 pass, 2 partial, 1 fail.** The one failure (A17, one way to reach a voting form) and the two
partials (A12 no countdown pause, A13 review without reversal) are the same recorded design findings.

**The pairings the restyle created were measured rather than inherited**, which is the part a restyle most often gets
wrong: primary fill on white 6.57:1, its hover 9.12:1, the danger fill 7.22:1, caution text 7.13:1, and the focus ring
6.57:1 at 3 px. **Nothing fell below the previous 5.98:1 floor, and nothing fell below the 3:1 non-text floor.**

**One defect in the measurement apparatus, found by the restyle and fixed here.** The measurement waited for the delete
screen on the sentence *"This cannot be undone"*, and the notes audit legitimately removed that sentence — the screen's
purpose sentence carries it now. The wait was changed to key on the screen's **`h1`**, because **a wait condition should
target the screen's identity, not copy that design is allowed to change**; a check that breaks when wording improves is
measuring the wording.

### 8.11 The rendering gap — what the measurement could not see, and what now must be checked

**The flag defect in `v0.6.0-beta.2` and `v0.6.0-beta.3` passed every measurement this project has.** The DOM carried the
right text, the accessibility tree reported the right name and role, the option labels were correct, and no contrast pair
failed. **All of it was true and the customer still saw the letters `HK` instead of a flag**, because Windows ships no
flag-emoji font and renders regional-indicator pairs as letters.

**This is a limitation of the evidence, not of the checks.** A measurement that reads semantics cannot find a rendering
defect, and no amount of re-measuring the tree would have found this one. **What found it was a screenshot, taken and
looked at.**

**Therefore, from this build on:** any screen containing emoji, images, a custom control or font-dependent content is
**verified in a screenshot on Windows at 1280 px** and the screenshot is committed with the evidence. The accessibility
measurement stays what it is — **it is not extended to claim it can see rendering.** The two are separate evidence, and
neither substitutes for the other.

**What the screenshot pass of this round found, all fixed:** the letters-instead-of-flags defect; broken-image icons when
the SVGs were first emitted as served files, because the edge serves only `.html/.css/.js/.mjs/.json`; seven rows not
fitting at 1280 px with Japan clipped behind a scrollbar; wrapped trigger and row text; a white flag invisible against a
white row; and a footer floating above an empty band on short pages.

**Accessibility after all of it: unchanged — 30 pass, 2 partial, 1 fail.** The one failure (A17) and the two partials
(A12, A13) remain the design's recorded findings.

### 8.12 The `beta.5` measurement — sixteen operations, a twelfth screen, and guidance added back

**The catalogue grew to sixteen** (`CR-D15`: operations 15 and 16, the delivery settings read and write) and the client
grew a twelfth screen (S12). The interface was then corrected four times in one round: the three-state delivery disclosure,
green restricted to state with blue titles, the sign-in link removed from the page body, and **a task-path strip added
back as structure after the notes audit had removed the prose that used to orient**.

**Result: unchanged — 30 pass, 2 partial, 1 fail.** The one failure (A17, one way to reach a voting form) and the two
partials (A12 no countdown pause, A13 review without reversal) are the same recorded design findings. **Adding guidance did
not cost an accessibility check**, which was the thing to worry about: a step strip is new structure on the critical path.

**What the checks now assert, and the number that changed:** `TST-37` verifies **documented = manifest = live Express
routes = 16**, with operations 15 and 16 answered through the running application as administrator-only (`not_administrator`
first). `TST-38` Check B's recording composition was extended to build `deliverySettings`, so **the new operations are
bound to a service and reach the single emitter** — an operation the recording view never sees is an operation the check
has stopped covering.

**The full suite is 185 tests, all passing.** The new ones are the delivery-settings behaviour and acceptance tests:
the token is never returned in any form, the masked identifier never yields the full value, an empty write leaves a value
unchanged, `release` without a complete provider is refused, and the disclosure is the right one of its three states.

**One known cosmetic inconsistency, recorded rather than fixed:** dates render in the store's locale format
(`2026年12月1日 21:00 (Asia/Shanghai)`) inside an English interface. It is a data-layer formatting decision, it affects no
check, and it is listed here so it is a recorded defect rather than an unnoticed one.

### 8.13 The page colour, chosen by measurement rather than by eye

The Customer asked for a **light-blue** page. The first choice, `#e8f1fb`, measured **5.76:1** for the darkest text on that
surface — **under this project's own 5.98:1 floor**, so it was rejected **by measurement, not by taste**. `#f0f6fd` measures
**6.04:1** and is still visibly blue, and it is what shipped.

**Recording the rejected value matters more than recording the accepted one:** a colour that looks right and fails the
floor by 0.22 is exactly the kind of change that gets waved through when nobody re-measures, and this is the second time in
three rounds that a restyle moved a measured number.

**Result: 30 pass / 2 partial / 1 fail, lowest text pair 6.04:1, no pair below 4.5:1.** The countdown note lost its second
sentence at the Customer's request; the first sentence still does `FR-16`'s work, because it says the countdown is a
**report** of what the server sent rather than a timer that grants or refuses.

### 8.14 The disclosures were removed by customer decision, and the measurement was changed to match

**`CR-D22`**: the phone-verification clause and the `000000` warning are gone from the interface. **This section records
what that did to the evidence, because removing a statement a check was watching is the easiest way to make a check quietly
stop meaning anything.**

| check | before | after |
|---|---|---|
| **TST-28 / AC-28.1** | asserted that a screen says the code is checked, not who owns the phone, **and** audited every message for verification claims | **audits every message for verification claims, and asserts nothing about a disclaimer** — which is `FR-28`'s actual criterion |
| **TST-23 / AC-23.1** | asserted the code is on the screen **and** an explanatory note | asserts the code is on the screen and is the code the system recorded |
| **Interface honesty** | four statements at their points of use | **three**: no receipt, the countdown note, no-“already-voted”. The removed two are not asserted to be absent, because a decision is not a property of the system |
| **CR-D15 disclosure test** | the warning is present, in the caution role, not in the footer | the fixed code **is shown** (without it the feature is unusable), the removed warning is gone, and nothing claims verification |

**Nothing was deleted to make a check pass.** Every rewritten test asserts the new truth, and the two assertions that
mattered most — *no screen claims the phone is verified* and *the code the person types is the code the system recorded* —
are still there and are still the ones that would catch a real defect.

**Result: 185 tests pass; the three checks pass; accessibility 30 pass / 2 partial / 1 fail** — the same recorded design
findings, none of them touched by this change.

### 8.15 The remembered choice and sign out — what was verified, and the two things checked by hand

**Two new features in `v0.9.0-rc.2`, and both were checked against the property they could have broken rather than only
against their own behaviour.**

**`CR-D23` — the remembered choice must not become a server record.** `CR-13` permits the system to record *which accounts
voted*, never *which option*. The feature therefore lives entirely in the browser.

| check | result |
|---|---|
| every `.js` under `src/server/src` searched for `localStorage` / `sessionStorage` / `remembered-choice` | **no match** |
| operations, tables, columns, audit entries added for the choice | **none** |
| a network walk of the post-refresh reload | **4 requests, none carried the label** |
| `TST-35`/`TST-36` unlinkability tests | **unchanged and passing** |

**`CR-D24` — sign out must end the session on the server, not only in the client.** Verified by replaying the cookie
captured before signing out: **`GET /api/administrator/delivery-settings` with the old cookie returns `403
not_administrator`**, and a replayed voter cookie returns `401 not_signed_in`. The `sign_in` row gains a nullable
`ended_at`; resolution checks it before the historical state, so **an old reference resolves to no requester** rather than
to a still-live session.

**The seventeen-operation catalogue and sixteen refusal codes are both correct, and they differ on purpose.** Operation 17
(sign out) is **not an entitlement decision** — an anonymous request is a successful no-op — so it introduces no refusal
code. The check now states that in place, because two counts that move together everywhere else diverge exactly once here.

**A statement was deleted because it stopped being true**: *"You stay signed in until you close the browser. There is no
sign-out."* The test that asserted it went with it.

**Result: 189 tests pass; `TST-37`, `TST-38` Check A and Check B pass; accessibility 30 pass / 2 partial / 1 fail, lowest
text pair 6.04:1** — the same recorded design findings, none of them touched.

**One limitation recorded, not fixed:** after a reload the client has no way to read whether it is signed in — there is no
session-state operation, by design — so the header shows **Sign in** even when the cookie is still live, and the cast card
still invites a ballot the server would refuse. **The person is not misled about their vote** (the remembered line and the
`already_voted` refusal both tell the truth), but the header overstates the person's signed-out state. It is listed here as
the next defect rather than left to be discovered.

### 8.16 `v0.9.0-rc.3` — the session read, the result bars, and a focus ring the measurement caught

**Three things were verified by measurement rather than by assertion, and one of them found a real defect before release.**

**1. Operation 18 exists, refuses nobody, and leaks nothing.** `GET /api/session` answered anonymously with
`200 {"signed_in": false}` — **a successful answer, not a 401** — which is why **eighteen operations and sixteen refusal
codes are both correct**. The read model carries the subject and **at most the masked phone**; no option, no ballot, no
count, no full number. The client awaits it **before mounting**, so a refresh restores the signed-in header instead of
claiming the person is signed out.

**2. The result percentages are arithmetic, and the arithmetic is tested.** A bar chart of vote shares is not decoration: a
display whose parts do not sum to the whole is a counting error shown to a person as fact. The unit tests pin **normal, tied,
zero and many-row** distributions and assert **the displayed integers sum to exactly 100, are integers, and are never
negative**; the remainder goes to the largest count. **A zero total renders `0%` and `(0 votes)`** — no division, no empty
bar pretending to be data.

**3. The focus ring on the new white sign-out control failed the measurement, and this is the reason the measurement exists.**
`CR-D28` made the control white-filled with navy text; the header's focus styling is a **white** ring, and **a white ring on a
white button is 1:1** — invisible. **A3 and A21 both failed, 15 of 125 focus stops.** The fix is a **two-tone** ring — a
white 2 px gap and the structure-navy 3 px outline outside it — so the ring reads **against the button's own white fill and
against the deep-blue band**. Re-measured: **A3 and A21 pass, 0 ring failures.**

**A demo can pass every assertion and still hand a person an invisible focus ring**; the difference between the two is a
measurement, and it is the third time this round that one caught something no assertion would have.

**Result: 194 tests pass; `TST-37`, `TST-38` Check A and Check B pass; accessibility 30 pass / 2 partial / 1 fail, 0 focus-ring
failures, lowest text pair 6.04:1** — A17, A12 and A13 the same recorded design findings.

### 8.17 `v0.9.0-rc.4` — the fixture migration, and what the tests had to learn

**Five hundred and seventy lines of change landed here, and none of it was product code.** `CR-D30` put the code step into
registration, which changed operation 14's shape and added operation 19; **every fixture that had ever created an account in
one call stopped being a description of the system.** Sixty-odd tests failed, and this is what they needed:

| fixture | what it had to learn |
|---|---|
| the shared `createAccount` helper | **two steps** — start a registration, then complete it with the code. One helper changed in one place instead of sixty tests in sixty |
| `client-flow.register()` and the interface tests | **two steps through the real screen**: name and phone → *Send the code* → the code → *Create my account* |
| the delivery-count tests | **registration issues a code**, so a fixture leaves one delivery in the recording transport. A test counting deliveries must count its own, and now says so explicitly |
| `TST-32`'s column audit | a **pending registration** holds a phone number and a name — **and is deleted the moment the code is accepted.** The assertion now names both, which is a stronger statement than the old one, not a weakened one |
| the check compositions | operation 19 is **bound and driven**, and the accounts service needs the **delivery** binding the composition root gives it — without it operation 19 faults |
| `TST-37`'s operation-14 probe | runs the **real two-step flow**; a probe that sends a name and a number is now correctly rejected and would prove nothing |
| the keyboard-flow step | the header says **"You are signed in as <name>"** now (`CR-D32`), so the step asserts that rather than the old masked-phone text |

**Two things stayed deliberately unchanged.** The check A boundary file was untouched — no server part moved. And **the
receipt, countdown and no-already-voted statements are still asserted at their points of use**, because `CR-D31` brought back
the `000000` **fact** without reversing `CR-D22`'s removal of the **third-party warning**, and a test now asserts exactly that
distinction: the fact present, the warning absent.

**Result: 200 tests pass; `TST-37`, `TST-38` Check A and Check B pass (19 operations, 16 refusal codes); accessibility 30 pass
/ 2 partial / 1 fail**, lowest text pair 6.04:1 — A17, A12 and A13 the same recorded design findings throughout.

