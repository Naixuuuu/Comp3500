# Log — `dv-verify`, verification, development group

Append-only. One entry per working session, in the format of `../README.md`.

---

## 2026-11-30 — test design delivered; no test code this round

**Delivered.**

- `docs/09-verification.md` — the verification strategy and the test design. Fixed shape: the one rule about evidence and the four evidence layers with the layer-assignment rule; the test-identity and mandatory-set rules; the arrangement register (`A-1` … `A-13`); the test design table (one row per acceptance criterion, each naming its arrangement, the assertion, the falsifier and the layer); the boundary analysis (the instant boundaries `B-1` … `B-12`, the state boundaries `S-1` … `S-12`, the refusal-precedence groups `TST-37` … `TST-43`, the delivered-surface groups `TST-44`, `TST-45`, and the gap behaviours that must not be tested as refusals); the not-testable items `NE-1` … `NE-5` with the recorded inspection procedures `INS-1` … `INS-4`; `ES-1` … `ES-6` restated as the implementation requirements `R-1` … `R-17`; the honest not-tested list; the evidence rule in practice, including the browser-script contract and the guard-removal falsifiability demonstration; the `CR → FR → TST` coverage matrix; the metrics record; the evidence index; the findings `V-1` … `V-22`; and the suite definition of done. Lines and words are counted below.
- `docs/09b-test-constraints.md` — the constraints `C-1` … `C-20` addressed to `dv-impl`, with their release-safety position and the tests each serves: composition entry point, injectable clock, machine-readable instants and form times, the exact-code refusal channel, the request shapes that reach the domain refusals, the three delivery adapters with a recording transport, the audit trail, direct store inspection (including the engine-surfaced ordering metadata), provisioning, per-test isolation, the pausable transaction boundary with ordered release, stop and start, interface observation hooks with a freezable client timer, complete surface registers, the anonymous form view, the zero rendering at the closing instant, opaque references, the complete interface reference, the release-composition check and the no-reachable-seam rule; it also lists the refused shortcuts and the mapping from arrangement to constraint to test.
- This log.

Line and word counts taken in this session:

```powershell
(Get-Content docs/09-verification.md).Count
((Get-Content docs/09-verification.md -Raw) -split '\s+' | Where-Object { $_ -ne '' }).Count
(Get-Content docs/09b-test-constraints.md).Count
((Get-Content docs/09b-test-constraints.md -Raw) -split '\s+' | Where-Object { $_ -ne '' }).Count
```

- `docs/09-verification.md`: **700 lines, 18,126 words**.
- `docs/09b-test-constraints.md`: **256 lines, 4,178 words**.

**Measured (commands in this session; the full block is `docs/09-verification.md` §9.2).**

- Acceptance criteria in the specification: **73** — `(Select-String -Path docs/02-specification.md -Pattern '^- \*\*AC-\d+\.\d+\*\*').Count`.
- Acceptance-criterion rows in `docs/09-verification.md`: **73** — `(Get-Content docs/09-verification.md | Where-Object { $_ -match '^\| AC-\d+\.\d+ \|' }).Count`.
- Rows with a designed test: **72** — the same filter plus `-and $_ -match 'TST-\d+'`.
- Rows with no designed test (inspection-only): **1** (AC-34.1) — the same filter plus `-and $_ -notmatch 'TST-\d+'`.
- Functional requirements carrying a test id in the specification: **35** — `(Select-String -Path docs/02-specification.md -Pattern '^\*\*Test\.\*\* TST-').Count`.
- Cross-cutting test groups designed: **9** (`TST-37` … `TST-45`) — `(Select-String -Path docs/09-verification.md -Pattern '^\| \*\*TST-(3[7-9]|4[0-5])\*\* \|').Count`.
- Findings recorded: **22** (`V-1` … `V-22`) — `(Select-String -Path docs/09-verification.md -Pattern '^\| \*\*V-\d+\*\* \|').Count`.
- Arrangements in the register: **13** — `(Select-String -Path docs/09-verification.md -Pattern '^\| \*\*A-\d+\*\* \|').Count`.
- Inspection procedures: **4** — `(Select-String -Path docs/09-verification.md -Pattern '^\| \*\*INS-\d+\*\* \|').Count`.
- Instant boundaries: **12** — `(Select-String -Path docs/09-verification.md -Pattern '^\| B-\d+ \|').Count`.
- State boundaries: **12** — `(Select-String -Path docs/09-verification.md -Pattern '^\| S-\d+ \|').Count`.
- Implementation requirements (`R-1` … `R-17`): **17** — `(Select-String -Path docs/09-verification.md -Pattern '^\| R-\d+ \|').Count`.
- Not-testable items (`NE-1` … `NE-5`): **5** — `(Select-String -Path docs/09-verification.md -Pattern '^\| \*\*NE-\d+\*\* \|').Count`.
- Refusal-precedence groups: **7** — `(Select-String -Path docs/09-verification.md -Pattern '^\| \*\*TST-(3[7-9]|4[0-3])\*\* \|').Count`; delivered-surface groups: **2** — `(Select-String -Path docs/09-verification.md -Pattern '^\| \*\*TST-4[45]\*\* \|').Count`.
- Constraints in `docs/09b-test-constraints.md`: **20** — `(Select-String -Path docs/09b-test-constraints.md -Pattern '^### C-\d+ —').Count`.
- Requirements of record traced to a designed test: **12** — `(Select-String -Path docs/09-verification.md -Pattern '^\| CR-\d+ \| FR-[^|]*\| TST-').Count`.
- Tests delivered under `tests/`: **0**; `Test-Path tests` returns `False` (the directory does not exist in this round).
- Implementation files under `src/`: **0** — `(Get-ChildItem -Recurse -File src).Count`.

Metrics this round (from `process/03-metrics.md`):

- **M4** (requirements traced to a test): design-time chain **12 of 12**; the gate value must count implemented tests, not designs.
- **M6** (defects by phase found): **22** findings, all found in the **verification-design phase** against the specification and the design; they are recorded in `docs/09-verification.md` §11 and escalated, not resolved here.
- **M7** (defects by agent): all **22** attributed to `dv-verify`.
- **M12** (automated tests, cumulative): **0** — no test code exists this round. This is the round's instruction, not a slip.
- **M13** (acceptance criteria with no test): design-time **1** (AC-34.1, inspection-only), plus four bounded legs (`NE-2` … `NE-5`) recorded with their limits; no percentage is used.
- **D1** (M4 / M1): the design-time traceability chain is complete (**12 of 12**); this is not a delivered-suite measurement, and D1 is not claimed as measured.

**Escalated.**

- **To `dg-req` — ambiguous or under-specified acceptance criteria** (`docs/09-verification.md` §11): V-1, V-2, V-5, V-8, V-10, V-11, V-13, V-14, V-15, V-16, V-17, V-18, V-20, V-21, V-22. The three that matter most for the gate:
  1. **V-1** — AC-11.1 and AC-12.1 cannot both be satisfied by one request on one form: read literally, changing the options of a closed form must return `options_frozen` and `form_closed` at once. The precedence order in §3.0 resolves the test; the criterion wording does not.
  2. **V-17** — AC-34.1 requires the phone number to have "exactly one use: the delivery of the sign-in code", while the journal entry 009 ruling makes the phone number the sign-in identifier and the design enumerates five uses. The criterion cannot pass literally under the ruling; the inspection records the enumerated uses and the disagreement is escalated to `ca` as well.
  3. **V-7** — AC-7.2 is a disjunction; one simultaneous run evidences one branch only. The test design requires three runs (simultaneous, cast-first, delete-first), which needs an ordered release in the transaction observer.
- **To `dg-design` and `dv-impl` — arrangement and interface dependencies:** V-3 (AC-23.1 and AC-26.1 require opposite delivery configurations), V-4 (AC-26.2 has no object until the text-message delivery service and its documentation are recorded), V-7 (ordered release), V-12 (a ballot with no option must reach the rule and return `invalid_option`, not a transport error), V-19 (AC-28.1 needs the UX message register), V-22 (AC-8.1's "as set up by the system" versus out-of-band provisioning). Also **R-11**: the data model's no-sequence claim must hold at the physical schema, because an implicit engine row identifier on the ballot or the who-voted record is a cast-order sequence and fails AC-36.2; the inspection will assert it.
- **To `ca`:** V-5 (the countdown-equality reading the design records as XD-2), V-17 (the journal entry 009 ruling against AC-34.1), V-21 (the reach of the AC-35.1 negative).
- **To `dg-ux`:** V-6 (the zero rendering at the closing instant that AC-16.3 requires while the phase is already closed), V-9 and V-18 (the finite message and surface registers the universal criteria need), V-19 (the message register AC-28.1 audits).
- **To `dg-design` — ES-2 scope:** the specification's five arrangements are necessary but not sufficient. Seven further arrangements (`A-6` … `A-13`: store inspection, audit inspection, test environment, release composition with a recording transport, interface observation hooks, surface registers, the anonymous form view and the input/refusal contract) are required by the 73 criteria and are not covered by the design's ES-2 answer; they are stated as `R-6` in `docs/09-verification.md` §6 and in `docs/09b-test-constraints.md`.

**Found.**

- **22 findings** (`V-1` … `V-22`) in `docs/09-verification.md` §11, classified as CON (two criteria or arrangements conflict), AMB (ambiguous wording), DEP (blocked dependency) and WEAK (an assertion weaker than the behaviour it claims). The three arrangement conflicts are V-1, V-3 and V-7: each is a place where **one arrangement cannot satisfy two criteria**, and the test design had to split the evidence.
- **The three criteria hardest to evidence honestly:**
  1. **AC-19.1** (simultaneous attempts produce exactly one ballot): a passing test can pass for the wrong reason — the requests may not have overlapped. The design requires the pausable transaction boundary, the observer's hold record as evidence of overlap, and a guard-removal demonstration.
  2. **AC-36.2** (the correlation check finds no pairing): the claim is a negative over values, order and time. The test can only assert the absence it can enumerate, including the engine-surfaced ordering metadata; the limit is recorded as `NE-4`.
  3. **AC-16.1 and AC-16.3** (the countdown equals the remaining time, and reads zero at the closing instant): exact equality against a sampled, locally ticking display is only assertable with a frozen client timer and a documented display unit, and the zero state at the closing instant sits on the closed side of the phase boundary. The evidence is split across U, I and E, and the limit is stated.
- **A tooling incident, corrected in the same session.** An intermediate edit used Windows PowerShell 5.1's default ANSI encoding and corrupted the non-ASCII characters of `docs/09-verification.md`. The file was rewritten from the intended content with the UTF-8 write tool, validated with a strict UTF-8 decoder (no replacement errors), and every count in §9.2 and in this log was re-taken after the rewrite. The final counts supersede any earlier read of the file; no count in this log was taken from the corrupted intermediate version.
- The design group's commit `a19eaa5` includes `docs/09b-test-constraints.md` (the working tree at that moment); it does not include `docs/09-verification.md`, which was untracked at the time of writing this entry. The project manager should commit `docs/09-verification.md` and this log.

**Not done / blocked.**

- **No test code and no `tests/` directory**: this round is the test design only, by instruction. The suite is implemented in a later round against `docs/09-verification.md` and the constraints in `docs/09b-test-constraints.md`; the standard it will be judged by is `docs/09-verification.md` §12.
- **Blocked until the implementation exists:** `INS-1`, `INS-2` and `INS-3` (they need the delivered code and store), and the guard-removal falsifiability demonstration (§8.3).
- **Blocked until the text-message delivery service is chosen:** `TST-26` / AC-26.2 (V-4). The implementer must record the chosen service, its documentation and the request shape before the contract test can be written; until then AC-26.2 is reported untested.
- **Blocked until `docs/06-ux-design.md` exists:** `TST-28` / AC-28.1 (V-19) has no message register to audit, and the zero-rendering decision for AC-16.3 (V-6) is not yet made.
- **AC-34.1 will remain inspection-only**: no test is claimed for it, and the inspection cannot satisfy the literal "exactly one use" while the journal entry 009 ruling stands (V-17).
- The paid provider's real network call, the real handset leg and the release exercise (`INS-4`) remain release-time evidence and are not part of the delivered suite (`NE-2`).

---

## 2026-11-30 — route-level coverage, the end-to-end journey, and the sign-in wiring defect

**Delivered.**

- `tests/route/operation-routes.test.js` — **16 route-level tests, one per delivered operation**: the request constructed as a browser would (method, path, body, session cookie), asserting the documented success shape (field sets, no refusal field) and the documented refusal envelope / transport-error envelope. This makes the *wiring* of each operation an explicit assertion, not an incidental one.
- `tests/route/sign-in-state.test.js` — **4 contract tests** for the ADR-13/ADR-14 read: own-state scope (two sessions cannot see each other), pending simulated code on start / replaced on re-issue / cleared on completion, the release shape has no `pending_code` member and no code path that could produce one, and a forged/absent cookie reads `none`.
- `tests/e2e/journey.test.js` — **1 end-to-end test over the real `src/main.js` process**, adapted from `_build/walkthrough.mjs` (which lived outside the repository and was therefore not evidence): provision out of band, admin sign-in, wrong credential, create form, set options, create account, duplicate phone, wait for the real opening instant, voter sign-in start (the step the defect broke), sign-in-state, complete, view, cast, second ballot refused, live count, final-count refusals, close by moving the closing time into the past, ballot refused, final count, deletion refused, store inspection, and **no 5xx in any response of the whole journey**.
- `tests/helpers/register.js` — `PENDING_REGISTER_OPERATIONS` for `GET /api/sign-in-state`: documented by ADR-13, not yet in `docs/08-api.md`. `TST-44` now asserts delivered routes equal the documented register plus the pending operation, that each pending operation is cited by its decision record, and that it cannot silently remain pending once `docs/08-api.md` lists it.
- `tests/meta/traceability.test.js` — the M4 check now reads the §9.1 CR → FR → test matrix only; before, the §3.1 summary rows double-counted the matrix.
- `docs/09-verification.md` — §13, the implementation and evidence record (suite, counts, route/e2e additions, register reconciliation, deferred client half, metric record). The design section is unchanged; this is the record of what was implemented.

**Measured (commands in this session, from the repository root).**

- Full suite: **138 tests, 138 pass, 0 fail** — `node --test "tests/**/*.test.js"`.
- Test cases and files: **32 test files, 138 cases** — `(Get-ChildItem -Recurse -File tests -Filter '*.test.js').Count`; cases by counting `^test(` in each file.
- Directory breakdown (same counting method): unit 36, integration 72, route 20, contract 2, inspection 4, e2e 1, meta 2, harness smoke 1.
- **Direct application-operation calls in the suite: 0** — `(Select-String -Path "tests/**/*.js" -Pattern 'operations\.(identity|forms|balloting|accounts|counts)\.').Count` → 0. The suite reaches the system through HTTP: **128 `/api` call sites** — `(Select-String -Path "tests/**/*.js" -Pattern "\.(post|get|put|delete)\('/api|\.call\('(GET|POST|PUT|DELETE)', '/api").Count` → 128.
- Every `sessionRef` occurrence in the tests is cookie handling, not an operation argument: the only pattern is `sessionRefOf(client)`, which reads the `election_session` Set-Cookie value so the test can address a re-issue. No test passes a `sessionRef` to an operation.
- Route coverage: **16 of 16 delivered operations** exercised at the route level (the fifteen of `docs/08-api.md` plus ADR-13's sign-in-state read); no operation's wiring was found unreachable.
- **M12 = 138** (the suite count above). **M13 = 1** (AC-34.1 inspection-only; 72 designed rows carry a test id, 1 does not). **M4 = 12 of 12** requirements of record traced (the meta test prints `M4 traceability: crTraced=12/12`).
- `docs/09-verification.md` after the §13 record was added: **763 lines, 18,849 words** — `(Get-Content docs/09-verification.md).Count`; `((Get-Content docs/09-verification.md -Raw) -split '\s+' | Where-Object { $_ -ne '' }).Count`. This supersedes the line and word count of the earlier entry for that file; the earlier count was correct for the file at that time (append-only log).

**Escalated.**

- **To `dv-impl` and `pm` — documentation register drift (M9).** `GET /api/sign-in-state` is delivered and tested, and `docs/08-api.md` (mtime 17:16) does not list it while the route landed at 17:33. C-14 requires the register in the same change; `docs/07-modules.md` §9 is likewise stale for the new operation and its two composition shapes. The suite records the operation as pending documentation and fails when the documentation lists it without the register being updated — the drift is visible rather than silently tolerated.
- **To `dv-impl` and `pm` — tree freeze.** Verification ran against a moving tree this round: the working tree was edited by `dv-impl` while the suite was running (see the defect below). A verification round should begin only against a committed, frozen tree; this is a rework cause (M8) and a documentation-drift source.

**Found.**

- **Defect: voter sign-in start returned 500 (`ReferenceError: sessionRef is not defined`).** Smallest reproducing case: provision the administrator, create an account, `POST /api/voter/sign-in/start` with the account's phone number → HTTP 500 `{"transport_error":"system_fault"}`; server stderr `ReferenceError: sessionRef is not defined at Object.startVoterSignIn (app-identity.js:179:34)`.
  - **Timeline and honest attribution.** The committed increment (`aa9fee9`) was green: the suite ran 116/116 pass at 17:29 against it. The defect was introduced by the **uncommitted in-flight edit** at 17:31–17:32 that changed `startVoterSignIn` to take the caller's `sessionRef` (ADR-13/ADR-14) before the route was updated; it was fixed at 17:33:22 (the route now passes `sessionRef`; a live probe and the full suite are green afterwards).
  - **The suite caught it.** The route-driven run at 17:33 failed with `expected status 200, got 500` from `TST-26/AC-26.1` and many other route tests, and the server emitted the `ReferenceError` above. The suite's tests do not call the application operation directly (0 occurrences, command above), so they could not have supplied `sessionRef` themselves.
  - **The structural gap that was real, and is now closed.** The suite had no single test whose purpose was "the system is usable at all" over the real process, and no explicit per-operation route-wiring test (TST-44 exercised operations incidentally). The route tests and the journey test are that coverage; the journey test fails on any step that is not its documented outcome, including the sign-in start.
- **No other operation's wiring is unreachable.** All sixteen route tests pass: every documented operation answers its route with the documented success or refusal envelope, `GET /api/sign-in-state` included; the ADR-13 scoping check finds no other cookie's state and no forbidden member.
- **Assumption corrections.** (a) The delivered interface is **not** 15 operations: ADR-13/ADR-14 add a sixteenth, `GET /api/sign-in-state`; the register tracking above handles it. (b) The lead's diagnosis that "your tests call the application operation directly and supply `sessionRef` themselves" does not describe this suite (0 direct calls; evidence above); the correct statement is that the suite was run before the in-flight change and then caught it when it appeared. (c) No `web/` client directory exists and no rendered client was delivered in this round, so the client-rendered halves of the interface-evidenced criteria remain deferred as recorded below.
- The prototype walkthrough `_build/walkthrough.mjs` remains outside `tests/`; the adapted journey test is the evidence now in the suite, and the walkthrough file is a prototype demonstration only.

**Not done / blocked.**

- The client-rendered halves of `TST-15`, `TST-16`, `TST-23`, `TST-26`, `TST-28`, `TST-29`, `TST-30` and `TST-33` remain deferred: their server-side values and response surfaces are asserted, but no built client exists to render or inspect. The deferral is recorded, not stubbed.
- `INS-4` (the real text message at release) remains release-time evidence (`NE-2`); `AC-34.1` remains inspection-only (M13 = 1).
- The documentation register (`docs/08-api.md`, and `docs/07-modules.md` §9) needs the sixteenth operation and its two composition shapes; the suite will fail until the pending operation is promoted into the documented register (the test states exactly what to do).


---

## 2026-12-01 — v0.1.0 verification round: C-3/C-4 checks, recorded negative runs, acceptance suite

**Delivered.**

- `tests/checks/tst-37-platform.test.js` — TST-37, the platform evidence for C-3: documented start command spawned and answered over real HTTP, Express declared and installed from the tree, exact set equality in both directions between `docs/08-api.md` §3, the binder manifest and the live Express 5 route stack, and the static anti-hand-rolled-dispatcher checks (one Express importer, routes through the one binder, no second HTTP server, no path matching outside the edge).
- `tests/checks/check-a-boundary.mjs` + `tests/checks/tst-38-check-a.test.js` — TST-38 Check A: 35 files classified into the eight parts, every import parsed and resolved (fail closed), permitted-edge table of `docs/04` §2.3, Express-only-in-the-edge, storage-driver confinement, ports/adapters rules, single response-writing emitter (`web/emit-result.js`).
- `tests/checks/tst-38-check-b.test.js` — TST-38 Check B: recording verifier and recording view injected at the documented `createApp` seam; catalogue = manifest = live route stack = 14 documented operations; all 14 operations driven through a success and every documented refusal (54 responses on the simulated composition, 5 on the failing-delivery composition; all sixteen refusal codes exercised); every emitted refusal verified, every response rendered by the single view; a fabricated refusal → `500 {"error":{"kind":"fault"}}`, not a refusal.
- `tests/checks/record-negative-runs.mjs` + `tests/checks/negative-runs/` — the recorded negative runs for both checks: pass on the delivered tree, one deliberate violation on a copy, fail with real output, violation removed, pass again. Copied tree only; delivered `src/` never edited.
- `tests/checks/check-a-self-test.test.js` (15 cases) and `tests/checks/negative-runs-self-test.test.js` (1 case) — falsifiability of the checks and of the recorder before the delivered build is relied on.
- `tests/acceptance/` — 6 files, 72 tests, one per acceptance criterion of `docs/02-specification.md` §3, named `TST-<n> — AC-<n>.<m>`: forms and ballots (TST-1..7), administrator operations (TST-8..14), phases/countdown (TST-15..22), voter sign-in incl. release and delivery failure (TST-23..28), counts and personal data/masking (TST-29..33), unlinkability (TST-35..36). HTTP only; 0 direct operation calls.
- `docs/09-verification.md` — this round's verification record: arrangement, traceability, TST-37/38 evidence, honest gaps, document/build findings, evidence index.

**Measured (commands in this session, from the repository root).**

- Whole suite: **155 tests, 155 pass, 0 fail** — `node --test "tests/**/*.test.js"`.
- Acceptance suite: **72 tests, 72 pass** — `node --test "tests/acceptance/*.test.js"`.
- Checks and their self-tests: **19 tests, 19 pass** — `node --test "tests/checks/*.test.js"`.
- Acceptance criteria: **73 bullets, 72 automated** — `(Select-String -Path docs/02-specification.md -Pattern '^- \*\*AC-').Count` → 73; `(Select-String -Path "tests/acceptance/*.test.js" -Pattern '^test\(').Count` → 72. **M13 = 1** (AC-34.1, inspection-only by its own requirement).
- **M12 = 155** (command above). **M4 = 14 of 14** requirements of record named to executable evidence (12 behavioural via TST-1..TST-36; CR-14/CR-15 via TST-37/TST-38). **D1 = 100%**.
- Test files: **18** = 6 acceptance + 5 checks + 7 implementation (64 `dv-impl` unit tests, included in the 155).
- Direct application-operation calls in the acceptance suite: **0** — `(Select-String -Path "tests/acceptance/*.js","tests/acceptance/support/*.js" -Pattern 'operations\.(identity|forms|balloting|accounts|counts)\.' | Measure-Object).Count` → 0.
- TST-37 report (recorded): Node `v24.20.0` (engines `>=24.0.0`), start command `npm start (node src/main.js)`, Express declared `5.3.0` / installed `5.3.0`, **14 documented operations = 14 manifest entries = 14 live Express routes**, Express importer exactly `web/create-app.js`, all 14 operations answered.
- Check A (recorded): **35 files**, all eight parts non-empty, emitter `web/emit-result.js`, no violation.
- Check B report (recorded): catalogue/manifest/live/documented **14/14/14/14**; simulated composition **54 driven responses, 31 refusals, 31 verifier calls (all accepted), 54 view renders**; failing-delivery composition **5 / 2 / 2 / 5**; fabricated refusal → `status 500`, `{"error":{"kind":"fault"}}`, `reachedResponseAsRefusal false`, `reachedView false`.
- Recorded negative runs: **5 of 5 observable failures** (3 Check A violations, 1 removed TST-37 route, 1 Check B fabricated refusal), each with exit code 1 and the expected marker in the committed output; pass before and after in the same run — `node tests/checks/record-negative-runs.mjs`.
- Evidence files: `tests/checks/negative-runs/*.txt` (12 files) + `summary.json`; pass files quoted in `docs/09-verification.md` §7.

**Escalated.**

- **To `dv-impl` / lead — the test composition injection seam is missing.** ADR-006 and `docs/04` §4.4 describe injecting a recording verifier and recording view into the test composition; the delivered `createSystem` wires views and the verify capability itself and accepts no injection. Check B therefore assembles the documented `createApp({operations, views, verifyRefusal})` call from the delivered part factories (delivered parts and factory, test wrappers). Reported, not patched: I own `tests/` only.
- **To `docs/07-modules.md` owner — stale delivered-status text.** §12 still says the verifier's TST-37 and Check B files "were not present when this increment was reported". They now exist and pass with recorded negative runs; the section should be updated.
- **To `docs/08-api.md` owner — the `npm test` entry point is unverified.** §1.1 documents `npm test` as `node --test "../../tests/**/*.test.js"` from `src/server/`; this round ran the suite from the repository root. The two entry points should be reconciled by the owner.

**Found.**

- **No behavioural defect in the delivered build.** No operation answered with an undocumented refusal code or status; no driven request produced a 500 fault; counts computed from stored rows equal the counts reported by the live/final count operations; every refusal was minted by the domain capability and accepted by the verifier.
- **Document/build seam (1):** `createSystem` injection gap above (escalated).
- **Documentation drift (1):** stale `docs/07-modules.md` §12 status (escalated).
- **Untestable-by-design (recorded, not silent):** AC-34.1 (TST-34) is inspection-only by its requirement (NE-1); FR-26's real-handset leg is release-time (NE-2); the wider FR-32 negative is inspection-only (NE-3); AC-36.2 has the recorded raw-store-page/timing limit (NE-4); the FR-28 wording audit is bounded to the interface the system defines (NE-5).
- **No conflict between the interface register and the delivered routes**: TST-37's both-direction equality and Check B's catalogue/mount/route equality pass.

**Not done / blocked.**

- **AC-34.1 not automated** — the requirement defines its evidence as a recorded inspection of every use of the phone number; no test id is claimed. This is the single acceptance criterion without an executable test (M13 = 1).
- **The real text message at a real handset** remains release-time evidence (NE-2); the release composition and the offline provider-interface contract test (AC-26.1/AC-26.2) are automated.
- **The browser/client-rendered half of the interface** has no delivered client in this round; server-side values and response surfaces are asserted, no rendered-client claim is made.


---

## 2026-12-01 — client-round verification: the delivered browser client measured, interface evidence added

**Delivered.**

- `tests/browser/` — an independent browser harness and measurement of the delivered client: `cdp.mjs` (Chrome DevTools Protocol client over Node's global WebSocket; real keyboard events, viewport emulation, accessibility tree, screenshots), `probes.mjs` (page-side probes), `client-flow.mjs` (drives the rendered screens), `measure-a11y.mjs` (orchestration + judgement), and `evidence/` (a11y-report.json, a11y-raw.json, 27 screenshots). The harness starts the delivered system, seeds fixtures through the delivered HTTP operations, and uses no implementation-internal shortcut.
- `tests/acceptance/tst-interface-client.test.js` — **10 interface acceptance tests** in a real browser: AC-15.1, AC-16.1–16.4, AC-23.1, AC-26.1, AC-28.1, AC-33.1, plus the no-receipt confirmation of `docs/10` §7.4 (labelled interface evidence; no acceptance criterion names it). Each asserts a rendered state (countdown values, shown/hidden code, masked phone, wording), not a bare DOM-string presence.
- `docs/09-verification.md` §8 — the client-round record: checks against the client build, the 33-check accessibility table (29 pass / 3 partial / 1 fail) with every failure and partial reasoned, interface findings, the comparison with the implementation's self-assessment, and the limits of the evidence. Headline/commands/coverage sections updated to the client build.
- `tests/checks/negative-runs/` — refreshed recorded runs on the client build: pass on the tree, five deliberate violations each failing with the expected marker, pass again.
- `tests/README.md` — current suite counts and the browser evidence path.

**Measured (commands in this session, from the repository root).**

- Whole suite: **165 tests, 165 pass, 0 fail** — `node --test "tests/**/*.test.js"`.
- Interface acceptance: **10 tests, 10 pass** — `node --test tests/acceptance/tst-interface-client.test.js`.
- TST-37 against the client build: **PASS** — Node v24.20.0, start command `npm start (node src/main.js)`, Express declared `^5.3.0` installed `5.3.0`, **14 documented operations = 14 manifest = 14 live Express routes**, Express importer `web/create-app.js`.
- TST-38 Check A against the client build: **PASS** — 37 files (edge 7 — the new static-asset module is edge; views 1; identity 3; services 6; domain 4; persistence 5; ports-adapters 5; composition 6), emitter `web/emit-result.js`.
- TST-38 Check B against the client build: **PASS** — catalogue/manifest/live/documented 14/14/14/14; simulated composition 54 driven / 31 refusals / 31 verifier calls / 54 view renders; failing-delivery 5/2/2/5; fabricated refusal → 500 fault, reached neither response-as-refusal nor view.
- **No check was weakened for the client to be served:** `git diff --stat 436169f HEAD -- tests/checks` → empty; the re-recorded negative runs still fail for the same five deliberate violations.
- Accessibility measurement: **33 checks → 29 pass / 3 partial / 1 fail** — `node tests/browser/measure-a11y.mjs`, report `tests/browser/evidence/a11y-report.json`. Of the 20 checks that failed when no client existed: 17 pass, A29 partial, A16 (not attempted) now passes at 320 CSS px, A17 (not attempted) remains the only fail. Real browser: Microsoft Edge 158.0.4370.45 headless over CDP; 200% browser zoom; WCAG text-spacing overrides; real Tab/Enter/Space walks; AX tree.
- **M12 = 165** (whole suite). **M13 = 1** (AC-34.1 inspection-only; unchanged). **M4/D1 = 14/14 requirements of record traced** (unchanged; the new interface tests strengthen 9 criteria's evidence without changing the count).
- Contrast recomputed from delivered colours: lowest text ratio 5.98:1; countdown 16.91:1 at 32px; 60 measured focus stops with 3px visible rings and ≥3:1 indicator contrast; 0 images/media/animations; `lang="en"`; every identity field carries an appropriate autocomplete token.

**Escalated.**

- **To `dv-impl` / design owner — IF-1, a delivered interface defect:** the S2 not-yet-open phase renders the raw token `Phase: not_open` (the `M.PHASE` table keys are uppercase, so `phaseWord()` falls back to the raw value). The design requires the phase in words. Evidence `tests/browser/evidence/s2-not-open-form.png`.
- **To `dv-impl` / design owner — IF-2, a delivered interface defect:** the S3 phone and code inputs are outside their `<form>` element; pressing Enter in the field does not submit (the buttons still work by Tab/Enter, so A18 passes, but the field/form relationship is wrong).
- **To the `docs/10` owner — A29 design contradiction:** §8.4 says "Every message states what to do next", but §7.7's own messages for seven codes carry no next-step suggestion; the delivered client reproduces that. Measured A29 = partial, with the seven codes listed in the report.
- **To the owners of `docs/07-modules.md` §12 / `docs/08-api.md`:** the earlier staleness findings stand; the client round adds no new route, so the operation register and the API document remain consistent with the build (TST-37 equality passes).

**Found.**

- **Accessibility (20 formerly failing checks remeasured):** 18 "not verified" become 17 pass + A29 partial; A16 becomes a measured pass; A17 remains fail. **Final 33: 29 pass / 3 partial / 1 fail (A17).** Every partial and the failure reasoned in `docs/09` §8.3.
- **Two delivered interface defects not recorded by the implementation's walkthrough** (IF-1, IF-2 above). The implementation's self-assessment claimed 31/31 browser checks passed; those did not include the phase wording, form association, or the A29 message audit.
- **One positive disagreement with the implementation's self-assessment:** it left A16 (reflow) as a design failure; my measurement at 320 CSS px finds no horizontal overflow and no content beyond the viewport, so A16 is a measured pass (without creating a mobile design claim).
- **Agreement where checked:** 200% zoom and text-spacing with no clipping, one h1 per screen, labelled fields, `lang="en"`, no images/media, focused `role="alert"` refusals, polite announcement region, and the computed contrast values match the implementation's claims; they were re-measured independently here.
- **No behavioural regression in the server**: the full 155-test server-round suite still passes inside the 165-test tree; the three contract checks pass unmodified.

**Not done / blocked.**

- **AC-34.1 remains inspection-only** (NE-1, M13 = 1); no test id is claimed. The FR-34 phone-number-use inspection is still an inspection to be recorded by the round, not an automated test.
- **FR-26's real handset leg (NE-2)** remains release-time evidence; the release composition and the offline provider request are automated, the handset is not.
- **No screen-reader session** was run; A25/A30/A31 rest on the accessibility tree and live-region attributes. The measurement is one Chromium build (Edge 158), desktop viewport plus 320 px reflow; it does not claim every browser or assistive technology.
- **No WCAG conformance claim** is made and none may be: 33 named checks measured, failure and partials included. A12's exception is claimed, A13 has no reversal by design, A17 fails as a scope consequence, A29 is partial.


---

## 2026-12-01 — rebuild-round verification: fixture-only repair, CR-16 acceptance changes, Vue accessibility re-measurement

**Delivered.**

- `tests/checks/tst-37-platform.test.js` and `tests/checks/tst-38-check-b.test.js` — fixtures brought to the amended contract **without changing a single assertion**: operations 2, 4 and 14 send `calling_code` + `national_number`; operation 14 is public with accepted answers 201 success / 409 `phone_taken`; Check B's operation-14 `not_administrator` drive removed (its ordered refusal list is `phone_taken` only). The route/manifest/emitter assertions are untouched.
- `tests/acceptance/support/harness.mjs` — canonical phone helper and documented request shapes for account creation, sign-in start and re-issue; `tests/acceptance/tst-23-28-sign-in.test.js` and `tst-29-33-counts-privacy.test.js` updated to canonical input, the new mask, and the CR-16 restatement: TST-31 AC-31.4 rewritten as four cases (unsigned/signed-in-voter/administrator/no `not_administrator`; duplicate canonical `phone_taken`), TST-31 AC-31.2 gains the two-spellings-collapse assertion, TST-31 AC-31.3/TST-32/TST-33 store canonical values and the `+************<last two>` mask.
- `tests/browser/client-flow.mjs`, `tests/browser/probes.mjs`, `tests/browser/measure-a11y.mjs` — adapted to the Vue client (eleven routes incl `#/register`, two-part phone group, `#main` DOM, `.countdown__digits`, `.phase-badge`, back control, new message register path) and re-measured all 33 checks plus the three §8.7 risk points and honesty placement.
- `tests/acceptance/tst-interface-client.test.js` — 11 interface tests for the Vue client: the interface-evidenced criteria, **TST-31 — AC-31.4 (interface)** for public registration, and the honesty-at-point-of-use test.
- `tests/browser/evidence/` — new `a11y-report.json`, `a11y-raw.json` and screenshots for v0.6.0-beta.1 (old v0.5 evidence superseded).
- `tests/checks/negative-runs/` — **regenerated** recorded runs on the amended build.
- `docs/09-verification.md` §8 — replaced with the v0.6.0 measurement, the fixture-only proof, the CR-16 acceptance changes, the three risk points, the disagreements, and what remains unmeasured. Headline, commands, counts and traceability note updated.

**Measured (commands in this session, from the repository root).**

- Whole suite: **178 tests, 178 pass, 0 fail** — `node --test "tests/**/*.test.js"` (76 implementation unit, 19 checks/self-tests, 72 API acceptance, 11 interface acceptance).
- **TST-37 PASS** — Node v24.20.0, start `npm start (node src/main.js)`, Express declared `^5.3.0` installed `5.3.0`, **14 documented operations = 14 manifest = 14 live Express routes**, one Express importer `web/create-app.js`.
- **TST-38 Check A PASS** — 39 files, emitter `web/emit-result.js`, no boundary violation; **no amendment needed**.
- **TST-38 Check B PASS** — catalogue/manifest/live/documented 14/14/14/14; simulated composition 53 driven / 30 refusals / 30 verifier calls / 53 view renders; failing-delivery 5/2/2/5; fabricated refusal 500 fault, reachedResponseAsRefusal false, reachedView false.
- **Fixture-only proof:** the diff to `tests/checks` is confined to the documented probe/scenario bodies (request fields for operations 2/4/14 and the removed operation-14 `not_administrator` drive); `git status` shows no `src/` change by verification; and the route/manifest evidence (14/14/14, one Express importer, unchanged emitter) is exactly what it was before the fixture change. The system was not moved to the fixtures.
- **Negative runs regenerated:** pass on the tree → five deliberate violations (3 Check A rules, removed TST-37 route, Check B fabricated refusal) fail with the expected markers → pass again; committed under `tests/checks/negative-runs/`.
- **Accessibility:** **29 pass / 2 partial / 2 fail** of 33 — `node tests/browser/measure-a11y.mjs`, report `tests/browser/evidence/a11y-report.json`. Failures: **A17** (one way to a voting form; scope consequence, expected) and **A23 (new)** — the Vue router does not update `document.title`, so all 14 captured screens show "Voting forms — Voting system". Partials: A12 (no pause control; exception claimed), A13 (no reversible check by design).
- **Three risk points §8.7:** ★1 focus — 125 focus stops, 0 ring failures; calling-code selector and back control 3 px at **6.57:1** (white inner ring on filled buttons); ★2 contrast — lowest text pair **5.98:1**, phase badges 7.00:1, selected row 15.28:1, pointer-over primary 9.13:1, no failures; ★3 honesty — phone-not-verified note inside the S3 form on both steps (16 px), registration honesty inside the S11 form (16 px), countdown note beside the countdown (16 px), no-receipt statement inside the cast confirmation (16 px, not footer-only). All three risk points pass.
- **CR-16 acceptance changes:** TST-31.4. Four cases implemented; canonical collapse proved by TST-31 AC-31.2; TST-33 canonical mask; TST-23.2/TST-26.2 canonical audit/delivery target; TST-29/35/36 canonical fixtures. No criterion dropped; M13 still 1 (AC-34.1 inspection-only). **M12 = 178.**

**Escalated.**

- **To `dv-impl` / client owner — A23 page-title regression.** The rebuilt Vue client never updates `document.title` on navigation: every screen reports "Voting forms — Voting system". The v0.5 client passed A23 with 12 unique titles; docs/10 §8.7 item 11 requires the router to update the title on every route including S11. Measurement: `a11y-report.json` A23, 14 captured screens. Reported, not worked around.
- **To `dv-impl` — focus-ring contrast figure not reproducible.** The self-assessment reports "focus ring 16.91 at 3 px"; my measurement of the delivered indicator is 6.57:1 for the 3 px `#0B5FA5` outline (white inner ring 6.57:1 on blue, 7.22:1 on red). 16.91:1 is the body-text-on-white ratio. The check passes (125/125 stops); the record uses my number and the difference is a finding.
- **To `docs/10` owner — §8.4's measurement table is the v0.5 result** and is superseded by `docs/09` §8.3 for the rebuilt client; the design document should point at the new measurement rather than retain its own old table.
- **To the owners of `docs/01` actor table / `VERSIONS.md`** — the staleness the implementer reported (administrator-account entitlement row; v0.5 current-interface version) is unchanged; the requirements' CR-16 text governs.

**Found.**

- **A23 title regression** (above) — a new interface defect the implementer's 18/18 walkthrough did not cover.
- **The two failing checks were stale fixtures, not structural breakage:** repaired with fixture-only edits; all three checks pass; route table unchanged at 14 and the single emitter unchanged.
- **No document/route disagreement:** docs/08 §3 lists fourteen operations and the live stack matches exactly.
- **The three restyle-risk points the design flagged all pass**, with the focus-ring number corrected; no contrast regression on the new surfaces or selected states; the honesty statements stayed at their points of use and at body size.
- **A16 re-measured pass at 320 px** (no horizontal overflow); recorded as a measured pass without a mobile design claim.
- **A29 now passes:** the seven messages the v0.5 measurement found without a next step were amended in docs/10 v2.0 and all 31 audited messages now carry one.

**Not done / blocked.**

- **A17 remains a fail** and **A12/A13 remain partial**, as the design records; no attempt was made to dress them up.
- **Screen-reader announcement behaviour** is not measured: A25/A30/A31 rest on the accessibility tree and live-region attributes, not a screen-reader session.
- The measurement is one Chromium build (Edge 158), desktop viewport plus 320 px reflow; no browser/AT-wide claim, and **no WCAG conformance claim**.
- **AC-34.1 remains inspection-only** (M13 = 1); **FR-26's real handset leg** remains release-time (NE-2); FR-32's wider negative inspection-only (NE-3); AC-36.2 raw-store limit (NE-4); wording audit bounded to the delivered interface (NE-5). CR-16's public/unbounded accounts are a customer-accepted consequence, not a measurement gap.
