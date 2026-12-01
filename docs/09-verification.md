# Verification record — v0.1.0 round

**Round.** The v0.1.0 prototype round (`process/01-journal.md` entry 022): `dv-impl` delivered the server
under `src/server/`; `dv-verify` delivered this record, the two C-3/C-4 checks and the acceptance suite
under `tests/`. **Written:** 2026-12-01 by `dv-verify`. This file, `tests/`, the evidence below, and the
session log entry are the verification side of the round.

**Headline (client round, v0.5.0-alpha.1).** The delivered browser client `src/client/` is now
measured: **165 automated tests pass** (`node --test "tests/**/*.test.js"` → tests 165, pass 165,
fail 0), including **10 new interface tests** that assert what a person sees in a real Chromium browser.
The 33 accessibility checks of `docs/10-ux-design.md` §8 are remeasured against the delivered client:
**29 pass, 3 partial, 1 fail** — every failure and partial is listed with its reason in §8.3. The 20
checks recorded as failing when no client existed are now measured: 18 "not verified" checks become
**17 pass + 1 partial**, and of the 2 "not attempted" checks **A16 now passes at 320 CSS px** while A17
remains a fail. TST-37, TST-38 Check A and Check B were re-run **unmodified** against the client build:
all pass, with the recorded output quoted in §8.2; the negative runs were re-recorded and still fail
for the same deliberate violations. Two interface defects the implementation's own walkthrough did not
surface are recorded as findings (§8.4): the S2 not-yet-open phase renders the raw token `not_open`,
and the S3 sign-in inputs sit outside their form element.

---

## 1. How the verification is arranged

Two halves, deliberately separated because they prove different things:

| Half | Location | Proves |
|---|---|---|
| **The contract's platform and architecture evidence** | `tests/checks/` | C-3 (TST-37) and C-4 (TST-38 Check A structural, Check B behavioural), with recorded negative runs |
| **The acceptance suite** | `tests/acceptance/` | the 73 acceptance criteria of `docs/02-specification.md` §3, over the delivered HTTP interface; since the client round, **10 of them additionally at the interface level** (`tst-interface-client.test.js`) |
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
node --test "tests/**/*.test.js"          # whole suite (155 tests)
node --test "tests/acceptance/*.test.js"  # acceptance suite (72 tests)
node --test "tests/checks/*.test.js"      # checks and their self-tests (19 tests)
node tests/checks/check-a-boundary.mjs    # TST-38 Check A CLI (exit 0 = PASS)
node tests/checks/record-negative-runs.mjs # reproduce the recorded negative runs
node tests/browser/measure-a11y.mjs       # remeasure the 33 accessibility checks in a real browser
node --test tests/acceptance/tst-interface-client.test.js # interface-evidenced acceptance criteria
```

`M12` for this round: **165** automated tests — `node --test "tests/**/*.test.js"` reports
`tests 165 / pass 165 / fail 0`; of these 72 are the API-level acceptance suite (155-test figure of the
server round), 10 are the interface acceptance tests added with the client round, 19 are the checks and
their self-tests, and 64 are `dv-impl`'s unit tests delivered with the implementation (the server round's
counts are preserved in the log; this paragraph is the current count).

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
AC-33.1 (9 criteria, 9 TST-named tests). They do not change the criterion count: they replace API-level
evidence with evidence of what the person sees. The no-receipt confirmation of design §7.4 is also
tested, labelled interface evidence because no acceptance criterion names it.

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
---

## 8. The client round (v0.5.0-alpha.1) — interface evidence

The server round's evidence remains in §§1–7. This section is the additional verification of the delivered
browser client (`src/client/`, served by terminal static-file delivery in `src/server/src/web/`): the
three contract checks re-run against the client build, the 33 accessibility checks remeasured in a real
browser, the interface-evidenced acceptance criteria, and the findings the measurement produced.

### 8.1 What was measured and how

`tests/browser/measure-a11y.mjs` starts the delivered system through the delivered composition root
(test clock and simulated delivery), drives the delivered client in **Microsoft Edge 158.0.4370.45
headless over the Chrome DevTools protocol**, and records its observations. It is an independent harness
(`tests/browser/cdp.mjs`, `tests/browser/probes.mjs`); the implementer's walkthrough numbers were not
copied. Measurements used: real `Tab`/`Enter`/`Space` key events (not scripted clicks) for the keyboard
checks; browser page zoom (Ctrl+= five times → 200%, devicePixelRatio 2) for text resize; injected WCAG
1.4.12 text-spacing overrides; a 320×800 px viewport for reflow; computed-style colour pairs for contrast
(WCAG 2.1 relative-luminance formula); and the accessibility tree for names, roles and values.
Screenshots and the machine-readable report are committed: `tests/browser/evidence/a11y-report.json`,
`a11y-raw.json`, and the `*.png` files in the same directory.

### 8.2 The three contract checks against the client build — unmodified, all PASS

The client is served by **terminal static-file middleware in the edge**, and its bytes are written by the
one emitter (`web/emit-result.js`); the checks were not amended. Evidence that no check was weakened:

- `git diff --stat 436169f HEAD -- tests/checks` → **empty**: no check file changed between the server
  round and this client round.
- The recorded negative-run commands were re-run against this build and all five deliberate violations
  still fail exactly where they failed before (three Check A violations, the removed TST-37 route, the
  Check B fabricated refusal), with pass-before and pass-after; the refreshed evidence is in
  `tests/checks/negative-runs/`.

**TST-37 — PASS** (`node --test tests/checks/tst-37-platform.test.js`; recorded output
`tests/checks/negative-runs/tst-37-0-pass-on-delivered.txt`):

```
TST-37 PASS — {
  "node": "v24.20.0", "nodeEngineRange": ">=24.0.0",
  "startCommand": "npm start (node src/main.js)",
  "express": { "declared": "^5.3.0", "installed": "5.3.0" },
  "documentedOperations": 14, "manifestRoutes": 14, "liveExpressRoutes": 14,
  "expressImporters": [ "web/create-app.js" ]
}
```

**TST-38 Check A — PASS** (`node tests/checks/check-a-boundary.mjs`; recorded output
`check-a-0-pass-on-delivered.txt`): the client lives outside the server's checked source tree
(`src/client/`), so the eight-part classification is unchanged for `src/server/src`; the static-asset
module is an edge file and the app factory remains the only Express importer.

```
files: 37   (edge 7, views 1, identity 3, services 6, domain 4, persistence 5, ports-adapters 5, composition 6)
emitter: web/emit-result.js
RESULT: PASS — no boundary violation
```

**TST-38 Check B — PASS** (`node --test tests/checks/tst-38-check-b.test.js`; recorded output
`tst-38-check-b-0-pass-on-delivered.txt`): catalogue/manifest/live/documented = 14/14/14/14; simulated
composition 54 driven responses / 31 refusals / 31 verifier calls / 54 view renders; failing-delivery
composition 5/2/2/5; fabricated refusal → 500 `{"error":{"kind":"fault"}}`, not emitted as a refusal and
not shown to the view.

**No check needed amending for the client to be served.** The client adds no Express route (it is
middleware/terminal static delivery), so the fourteen-route equality and the single-emitter rule are
unchanged; the client directory sits outside `src/server/src`, so Check A's classification and the
single response writer remain true.

### 8.3 The accessibility measurement — 33 checks, 29 pass / 3 partial / 1 fail

Every check is listed. "Remeasured" marks the 20 checks recorded as failing before the client existed
(A14, A15, A18–A33; A16/A17 were "not attempted"). No check is blank; a check that cannot be measured is a
fail with its reason.

| # | Check | WCAG 2.1 clause | Measured evidence against the delivered client | Status |
|---|---|---|---|---|
| A1 | Text contrast | 1.4.3 AA | 25 text-bearing elements measured; lowest ratio **5.98:1** ("Voting system"); 0 below 4.5:1 | **Pass** |
| A2 | Large-text contrast (countdown) | 1.4.3 AA | countdown 32px, colour #1A1D21 on #FFFFFF = **16.91:1** | **Pass** |
| A3 | Non-text contrast: boundaries, focus ring | 1.4.11 AA | control borders 4.74:1 and 6.57:1; focus indicator 3px solid, blue ring 6.57:1 on light surfaces, white inner ring 6.57:1/7.22:1 on the blue/red buttons; 60 measured focus stops, 0 failures | **Pass** |
| A4 | Colour not the only means | 1.4.1 A | every phase, refusal and success carries text; no image/icon cue exists; the not-open *wording* defect is recorded separately as IF-1 and is not a colour-only cue | **Pass** |
| A5 | Instructions not shape/size/position | 1.3.3 A | every field's purpose stated in words by its visible label and helper text; unlabelled fields 0 | **Pass** |
| A6 | Link purpose | 2.4.4 A | 5 visible links on S2, all with descriptive names; 0 non-descriptive | **Pass** |
| A7 | No non-text content | 1.1.1 A | img/svg/canvas/video/audio/iframe/object/embed = 0/0/0/0/0/0/0/0 | **Pass** |
| A8 | No images of text | 1.4.5 AA | no images and no canvas exist | **Pass** |
| A9 | No time-based media | 1.2.1–1.2.5 A/AA | video 0, iframe 0 | **Pass** |
| A10 | No audio | 1.4.2 A | audio 0 | **Pass** |
| A11 | No flashing | 2.3.1 A | `document.getAnimations()` = 0; no keyframes/transitions; countdown text changes once a second | **Pass** |
| A12 | Auto-updating countdown can be paused/stopped/hidden | 2.2.2 A | **no pause/stop/freeze control exists** (0 buttons matching); the design claims the essential-content exception for FR-16; no way to freeze the display is designed or delivered | **Partial** — exception claimed, not met by a control |
| A13 | Error prevention | 3.3.4 AA | S2 shows the single visible selection before the Cast button; S7 is a separate confirmation screen with "This cannot be undone" and the ballot-protection statement; no reversal of a cast or a deletion exists by design | **Partial** — review/confirm exist; permanence means no reversible check |
| A14 | Text can be resized (remeasured) | 1.4.4 AA | browser zoom 200% (Ctrl+= ×5, devicePixelRatio 2, viewport 627 CSS px): horizontal overflow 0, clipped scroll areas 0 | **Pass** |
| A15 | Text spacing (remeasured) | 1.4.12 AA | WCAG overrides (line-height 1.5, letter-spacing .12em, word-spacing .16em, paragraph margin 2em): horizontal overflow 0, clipped 0 | **Pass** |
| A16 | Reflow (remeasured; design had "not attempted") | 1.4.10 AA | 320 CSS px viewport: `scrollWidth` 305 ≤ 320, horizontal overflow 0, no element beyond the viewport — the delivered client **does** reflow; this does not create a mobile design claim | **Pass (measured)** |
| A17 | Multiple ways to find pages | 2.4.5 AA | form links on S1 = 3 (the forms list); search inputs 0; sitemap links 0; `nav` elements 0; a form is reachable only from the list or by typing its URL | **Fail** — one way; no search, sitemap, table of contents or second path |
| A18 | Keyboard operability (remeasured) | 2.1.1 A | 8 keyboard-only steps recorded: skip link, administrator sign-in (wrong and correct), voter sign-in step 1 and 2 (wrong and correct code, using Tab to the buttons), ballot selection + Cast, all completed; 0 failed steps. The S3 fields-outside-form defect (IF-2) means Enter in the field does not submit; the controls remain keyboard-operable by Tab and Enter | **Pass** (with IF-2 recorded) |
| A19 | No keyboard trap (remeasured) | 2.1.2 A | 60 non-body keyboard stops walked across S2 and S3; focus cycles through the controls with no repeated trapped stop; no dialog exists | **Pass** |
| A20 | Focus order (remeasured) | 2.4.3 A | S2 keyboard order equals DOM order across the measured cycle (0 mismatches) | **Pass** |
| A21 | Focus visible (remeasured) | 2.4.7 AA | 60 focused stops: all matched `:focus-visible`, 3px visible ring, ring contrast ≥3:1 (including the design's white inner ring on coloured buttons); 0 failures | **Pass** |
| A22 | Bypass blocks / skip link (remeasured) | 2.4.1 A | 3 screens tested: first Tab reaches "Skip to main content", Enter moves focus to #main; 3/3 | **Pass** |
| A23 | Page titles (remeasured) | 2.4.2 A | 12 screens recorded; every title non-empty, unique and names the system (e.g. "Voting form: Accessibility open form — Voting system") | **Pass** |
| A24 | Headings and labels (remeasured) | 2.4.6 AA | one h1 per screen and no skipped heading level across 13 screens; 0 problems | **Pass** |
| A25 | Information and relationships (remeasured) | 1.3.1 A | header/main/footer landmarks on every measured screen; 10/10 fields have an associated label; ballot options are in a fieldset with legend "Choose one option"; times are a `dl` | **Pass** |
| A26 | Meaningful sequence (remeasured) | 1.3.2 A | S2 DOM order equals visual top-to-bottom order: 0 inversions over 16 blocks | **Pass** |
| A27 | Error identification (remeasured) | 3.3.1 A | four refusals measured (wrong_credentials, account_not_found, wrong_sign_in_code, already_voted): each is `role="alert"`, takes focus, is in the design's words, and says what happened/what did not; the administrator secret is cleared after wrong_credentials; inputs kept otherwise | **Pass** |
| A28 | Labels or instructions (remeasured) | 3.3.2 A | 10 visible fields across the screens, 0 without a visible label/accessible name; 0 unnamed controls | **Pass** |
| A29 | Error suggestion (remeasured) | 3.3.3 AA | 27 refusal/transport messages audited: **7 carry no next-step suggestion** — `wrong_credentials`, `form_not_found`, `form_not_open`, `form_closed_cast`, `multiple_options`, `already_voted`, `final_count_not_available` (the full list is in the report) | **Partial** — most messages suggest; 7 do not |
| A30 | Name, role, value (remeasured) | 4.1.2 A | accessibility tree: 20 controls with names (0 unnamed); radio group options expose role radio, name and checked state | **Pass** |
| A31 | Status messages (remeasured) | 4.1.3 AA | `#announcer` is role=status aria-live=polite and receives "Your ballot was recorded."; every measured refusal is a focused role=alert; success panels are role=status | **Pass** |
| A32 | Language of the page (remeasured) | 3.1.1 A | `document.documentElement.lang="en"`; the interface is English only | **Pass** |
| A33 | Identify input purpose (remeasured) | 1.3.5 AA | delivered tokens: administrator secret `current-password`; voter phone `tel`; sign-in code `one-time-code`; account name `name`; account phone `tel`; re-issue phone `tel`; 0 identity fields without a token | **Pass** |

**Counts: 29 pass, 3 partial, 1 fail** (`a11y-report.json` → `counts`). Of the 20 checks that failed when
no client existed: **17 become pass**, A29 becomes partial, and A16 (not attempted) becomes a measured pass;
A17 (not attempted) remains the only fail. Every partial and the one failure carries its reason above.

### 8.4 Interface findings and the comparison with the implementation's self-assessment

The measurement found two interface defects that the implementer's walkthrough (`_build/client-evidence`,
31/31 steps passed) does not record, and one design-document contradiction:

- **IF-1 — S2 renders the raw phase token for a not-yet-open form.** Measured on the delivered page:
  `Phase: not_open` (the raw machine token), where docs/10 §4.2/§7.3 require the phase in words ("not
  yet open"). Cause: `phaseWord()` looks up `M.PHASE[phase]`, but the message table's keys are
  `NOT_OPEN`/`OPEN`/`CLOSED`, so the lookup falls back to the raw value; only `not_open` reads as a
  token (`open`/`closed` coincide with words). Reported to `dv-impl`/the design owner; the interface
  evidence is `tests/browser/evidence/s2-not-open-form.png`.
- **IF-2 — S3's phone and code inputs sit outside their `<form>` element.** Measured: the form contains
  only the action buttons; `voter-phone.closest('form')` and `sign-in-code.closest('form')` are null, and
  pressing Enter in the phone field does not submit. A keyboard user can still Tab to the button (A18
  passes), but the field/form relationship is wrong. Reported, not worked around.
- **A29 partial is a disagreement with `docs/10` §8.4 itself.** §8.4 says "Every message states what to do
  next"; seven delivered messages do not, and the design's own message table (§7.7) contains the same gap.
  The measurement records the partial and the seven codes; this is a design-document finding, not only a
  client finding.
- **The client does reflow at 320 px (A16 pass), although the design recorded A16 as "not attempted".**
  This is a positive disagreement with the earlier design self-assessment and with `dv-impl`'s client
  round, which left A16 as a fail. The evidence is `a11y-reflow-320.png` and the measured viewport report
  (`scrollWidth` 305 at 320 CSS px); the pass does not create a mobile design claim (docs/10 §9).
- **Where the implementation's claims and my measurement agree:** 200% text and text-spacing overrides
  with no clipping (A14/A15), a visible focus indicator on every tab stop (A21), one h1 per screen (A24),
  labelled fields (A25/A28), `lang="en"` (A32), no images/media (A7–A10), focused refusals as
  `role="alert"` (A27/A31), the polite announcement region (A31), and the computed contrast values
  (A1–A3). Those agreement points are corroboration, not the source of the numbers above.

### 8.5 What this client evidence does not establish

- The measurement is of the delivered client **in one Chromium browser build (Edge 158)** at the default
  desktop viewport and 320 px for reflow; it is not a claim about every browser, every operating system or
  every assistive technology. There was no screen-reader session; A25/A30/A31 were measured from the
  accessibility tree and the live-region attributes, which is the strongest automated evidence available
  here but not a substitute for a screen-reader walkthrough.
- **No WCAG conformance claim is made.** The project's C-2 rule stands: 33 named checks were measured and
  reported, including the failure and partials; the client itself says it makes no conformance claim.
- **A16's measured pass does not turn the desktop-first design into a mobile design** (docs/10 §9).
  **A17 remains a fail** as a consequence of the fixed scope; **A12's exception is claimed, not met by a
  control**; **A13 has no reversible check by design**; **A29 is partial**.
- **AC-34.1 remains inspection-only** (M13 = 1); the interface tests do not change that. **FR-26's real
  handset leg** remains release-time evidence (NE-2): the release composition and the offline provider
  contract are tested, the handset is not.
- The interface tests assert rendered states (countdown values, shown/hidden code, masked phone, wording),
  not a visual rendering of every design token; the screenshots are evidence of what was seen in the
  measured run, not a pixel-diff baseline.

### 8.6 Evidence index additions (client round)

| Evidence | Path |
|---|---|
| Accessibility measurement report (33 checks, counts, evidence) | `tests/browser/evidence/a11y-report.json` |
| Full raw measurement data | `tests/browser/evidence/a11y-raw.json` |
| Screenshots: all ten screens, refusal and success states, 200% text, text spacing, 320px reflow, focus | `tests/browser/evidence/*.png` |
| Measurement harness (CDP client, probes, orchestration) | `tests/browser/cdp.mjs`, `tests/browser/probes.mjs`, `tests/browser/measure-a11y.mjs`, `tests/browser/client-flow.mjs` |
| Interface acceptance tests (real browser, rendered states) | `tests/acceptance/tst-interface-client.test.js` (10 tests) |
| Refreshed negative runs on the client build | `tests/checks/negative-runs/` (pass, five deliberate violations, restored pass) |
| Reproduce | `node tests/browser/measure-a11y.mjs`; `node --test tests/acceptance/tst-interface-client.test.js`; `node tests/checks/record-negative-runs.mjs` |

Interface test coverage added in this round: AC-15.1, AC-16.1, AC-16.2, AC-16.3, AC-16.4, AC-23.1,
AC-26.1, AC-28.1, AC-33.1 (9 criteria) — plus the no-receipt confirmation of docs/10 §7.4 as interface
evidence, which no acceptance criterion names. The API-level tests for those criteria remain; the
interface is now the object of evidence for what a person sees.

The client round does not change the requirement traceability: all 14 requirements of record still name
executable evidence, 72 of 73 acceptance criteria are automated, and AC-34.1 remains the one
inspection-only criterion. `M12 = 165` automated tests. The previous round's count of 155 is preserved in
the session log as the server-round measurement; this section records the current tree.

### TST-31 — restated for `CR-16` (self-registration)

`CR-16` makes account creation a **public** operation, so the previous TST-31 no longer describes the system: it asserted
that a person who is not an administrator is refused with `not_administrator`, and that refusal no longer applies to
account creation.

| Test | What it must now assert |
|---|---|
| **TST-31 — AC-31.1** | a person, **signed in or not**, creates an account and it holds the name and one phone number |
| **TST-31 — AC-31.2** | a second creation with the **same canonical phone number** is refused `phone_taken`, and the existing account is unchanged |
| **TST-31 — AC-31.3** | each account record holds exactly one phone number and no account holds more |
| **TST-31 — AC-31.4** | a caller **signed in as administrator** gets the same behaviour as anyone else — **no** `not_administrator` |

**The canonical form is part of the assertion, not a detail of it:** two different spellings of one number must collapse to
one account (`ADR-011`, amendment 2), so TST-31 must create with one spelling and attempt the second with another.

**Still owed by the verification role.** These are restatements of a design, not evidence: the tests in
`tests/acceptance/tst-29-33-counts-privacy.test.js` still assert the administrator-only behaviour and will fail against a
`CR-16` build. They must be rewritten with the rebuild, and the failure of the old ones is the correct first signal that
the requirement changed.
