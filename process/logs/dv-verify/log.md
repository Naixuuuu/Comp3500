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
