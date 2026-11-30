# Log — `dg-ux`, UX designer, design group

Append-only. One entry per working session, in the format of `../README.md`.

---

## 2026-11-30 — the client interface designed; no client exists to audit

**Delivered.**

- `docs/06-ux-design.md` — the design the client is built from: the two actors and their task moments; what each must not be able to do; ten page templates (S1 voting-form list, S2 voting-form view/ballot/live count/final count, S3 voter sign-in, S4 administrator sign-in, S5 create a voting form, S6 manage a voting form, S7 delete confirmation, S8 create a voter account, S9 sign-in-code delivery failures, S10 shared status page); the data contract from every rendered datum to the entity and field in `docs/05-data-model.md`; every screen's elements, actions and states (default, empty, loading, transport failure, refusals with the exact code, success); the countdown decisions at zero, without a reload and before opening (gaps G-3, G-5, G-10, and the display granularity for XD-2); the refusal-placement rule that answers the archived attempt's 352-pixel failure; the phone-not-verified copy; the colour palette with every contrast ratio computed from the hex values and the arithmetic shown; the WCAG 2.1 A/AA verification table; Nielsen's ten heuristics and the seven ISO 9241-110 principles with their partial points; the deliberate non-goals; the dated audit note; the weakest decisions; and the escalations.

**Measured (every number with the command that produced it).**

- Word count: **27,167** — `$t=[System.Text.Encoding]::UTF8.GetString([System.IO.File]::ReadAllBytes('docs/06-ux-design.md')); ([regex]::Matches($t,'\S+')).Count` → 27167. `Get-Content`/`Measure-Object -Word` was not used: this shell is Windows PowerShell 5.1 and reads UTF-8 files as ANSI; see F-9.
- Screens: **10** page templates (9 task + 1 status) — `([regex]::Matches($t,'(?m)^### 3\.\d+ S\d+ —')).Count` → 10.
- Use-case coverage: **13 of 13** distinct use-case ids — `(([regex]::Matches($t,'UC-\d+') | ForEach-Object { $_.Value } | Sort-Object -Unique)).Count` → 13.
- Refusal messages: **20 rows, 16 distinct codes, 0 codes missing** — rows matched with `(?m)^\| `(code)` \|` over the exact 16-code list from `docs/02-specification.md` §3.0 → 20 rows; the list check reported 0 missing.
- Data contract: **18** rendered-datum rows, each traced to `docs/05-data-model.md` — `([regex]::Matches($t,'(?m)^\| D-\d+ \|')).Count` → 18.
- Data the model does not store: **14** rows — `([regex]::Matches($t,'(?m)^\| E-\d+ \|')).Count` → 14. Escalations: **8** — `(?m)^\| ES-\d+ \|` → 8. Weakest decisions: **9** — `(?m)^\| WK-\d+ \|` → 9.
- Contrast: **30 pairs computed** (`(?m)^\| P\d+ \|` → 30), of which **28 pass and 2 fail** (P29 disabled text 2.70:1; P30 decorative hairline 1.63:1); **3 failing computations in total**, because the discarded single-ring focus draft (1.10:1) is recorded as F-3 — `(?m)^\| F-\d+ \|` → 3.
- WCAG table: **41 rows** (`(?m)^\| W\d+ \|` → 41) — status counts from the rows themselves: Pass (computed) **2** (W10, W28); Designed — pending audit **26**; Partial **3** (W14, W20, W38); Fail (not attempted) **2** (W13 reflow, W26 multiple ways); N/A **8**.
- Screenshots cited: **0** — `([regex]::Matches($t,'!\[|\.png')).Count` → 0.
- The contrast computation was run with the WCAG formula (`L = 0.2126·R + 0.7152·G + 0.0722·B`, channel linearisation `c/12.92` or `((c+0.055)/1.055)^2.4`, ratio `(L_light+0.05)/(L_dark+0.05)`) over the 22 palette colours; the luminance table and the pair table are in §6.2 of the document, and every pair shows its two luminance values and the resulting ratio.

**Checks run (this round is design, not audit: these are the checks the design phase can run).**

- Every datum on every screen traced to a stored entity/field or to a listed derived value (`docs/05-data-model.md` §3, §5.2; ADR-3, ADR-11): pass — 18 rows, no invented datum; 14 wanted values recorded as absent or unauthorised.
- Every refusal code in `docs/02-specification.md` §3.0 has one message per context: pass — 16/16 codes, 20 rows.
- Every use case served by at least one screen: pass — 13/13.
- Every use of colour for information has a text counterpart: designed — pass at the token level; the audit measures the client.
- Every text-carrying colour pair meets 4.5:1: pass (computed) — P01–P23; the disabled and decorative pairs are recorded as the two failures.
- Focus visibility: pass (computed) — the two-colour ring's components are 6.57:1–7.22:1; the single-ring draft failed at 1.10:1 and is recorded as F-3.
- Countdown at zero, no reload, before opening, and after closing: decided — §4.1; the display granularity is fixed at one second and the audit will measure the difference.
- Refusal placement and value preservation: decided — §4.2's eight rules and the two stated exceptions; the audit will measure the message's bounding box and the preserved values.
- No conformance claim, no screenshot, no client file cited: pass — the document states the measurement position and cites none of these.

**Escalated.**

- **To `dg-design`:** (ES-1) the session model — one completed sign-in per browser or two; the copy depends on it. (ES-3) whether the delete screen may know a voting form holds recorded ballots before the attempt. (ES-6) the selection list (`docs/04-architecture.md` §5.3, XD-9) — the information architecture's hub depends on it and `ca` must confirm it is plumbing, not a new capability.
- **To `dg-design` and `ca`:** (ES-2) the final count's audience — FR-30/AC-30.2 vs ADR-8's subject kinds; the screen follows `docs/04-architecture.md` §5.1's "any completed sign-in". (ES-4) whether a full phone number may remain in the live account-creation input after `phone_taken` (FR-33). (ES-5) a per-account "already cast a ballot" state for the signed-in account — the who-voted record exists but the interface boundary exposes no per-account state.
- **To `ca` (via the project manager):** (ES-7) the §5 honesty copy must be in the TST-28 message-audit set (NE-5); every §4.2 message must be added if the verifier's list lacks it.
- **To `dv-impl`:** (ES-8) implement the interaction rules, not just the layouts: refusal placement/focus/preservation, the countdown re-check at zero, the two preservation exceptions, and no auto-refresh for the live count.

**Found.**

- **F-1 — the archived attempt's refusal failure is the design's counter-example.** The first attempt's own audit recorded finding V37: a refused administrator save left the error banner 352 px above the viewport (top at viewport y = −352) and silently discarded the typed values (page 2,082 px, viewport 847 px, scrollY 452). This design's §4.2 replaces that pattern with eight rules and an auditable measurement (message adjacent to the control, focus moved to it, no navigation, values preserved, `role="alert"`). Cited from `attempt-1-baseline:app/docs/05-ux-design.md`; no screenshot is cited.
- **F-2 — the final count's audience is a cross-document tension.** FR-30 and AC-30.2 require an administrator to see the final count; ADR-8 makes the administrator's completed sign-in a different subject kind from an account's; UC-12 A1 calls the administrator a signed-in account; `docs/04-architecture.md` §5.1 says "any completed sign-in". The design follows §5.1; the tension is escalated, not settled. If the implementation authorises only an account subject, the administrator is refused `not_signed_in` (WK-9).
- **F-3 — the selection route is assumed but not stated.** UC-3 step 1 and UC-9 step 1 assume selection; no requirement states a list. The design uses the selection route that `docs/04-architecture.md` §5.3 adds (XD-9) and states the dependency; if `ca` refuses the list as a new capability, the information architecture's hub disappears.
- **F-4 — the interface boundary does not name the requester's own sign-in state.** `docs/04-architecture.md` §2.7's may-cross list names the cookie reference but not the display of "signed in / not signed in". The design renders the requester's own resolved state (and the masked phone for a voter); this is requested for confirmation rather than assumed silently.
- **F-5 — four wanted data are not in the model.** A voting-form description, a delivery-failure reason, a delivery-failure time, and a per-form creation time are not stored; a form-level "holds ballots" fact and a form-level total are derivable but not authorised reads. The design shows none of them and states what it shows instead (§11.1, E-1, E-2, E-3, E-6, E-7, E-14).
- **F-6 — the two-sign-ins session model is not pinned.** `docs/04-architecture.md` §2.7's singular session cookie and the one-`subject_kind` sign-in record suggest one completed sign-in per browser; the design assumes that and states the replacement warning. If both can be held, the warnings must go (WK-3, E-4).
- **F-7 — FR-33 versus the account-creation input.** The administrator must type a full phone number to create an account, but FR-33 says no interface shows the full number. The design reads the requirement as applying to rendered values, not the live input, clears the field on `phone_taken`, and shows only the masked value after creation; the reading is escalated (WK-4, E-8).
- **F-8 — no persistent "already voted" state is permitted.** The who-voted record exists, but the interface boundary exposes no per-account state; after a reload only the `already_voted` refusal tells the voter. The design does not invent a crossing; it names the consequence (WK-2, E-9).
- **F-9 — a tooling defect corrupted the document during an edit and was repaired.** This shell is Windows PowerShell 5.1, and a `Get-Content -Raw`/`Set-Content -Encoding UTF8` round-trip decoded the document's UTF-8 bytes as ANSI (codepage 936) and re-encoded the mojibake, corrupting every non-ASCII character (em dashes and arrows were lossy). The file was rewritten with the correct content and verified clean: the final bytes have no BOM (`23 20 30`), the corrupted-character count is **0**, and the proper characters count § 323, — 136, • 51, → 8. The delivered file is the verified one; all further edits were made with a UTF-8-safe editor.
- **F-10 — the role prompt was overridden by the round instruction, and it is recorded.** `process/prompts/dg-ux.md` says not to design against a client that does not exist; this round is design by instruction, and the document says so. The audit round will apply the prompt's rules (measured evidence, file/line citations, a check that cannot be verified is a fail).

**The three most serious failures found (the prompt's log requirement).**

1. **WK-1 — the countdown can be stale after the administrator changes the closing time.** The page re-checks only at the old zero; between the change and that moment a voter can see a wrong remaining time. The server still decides correctly; the screen can lie, and the person cannot tell.
2. **WK-2 — no persistent "this account has already cast a ballot" state.** A reload loses the confirmation; only the `already_voted` refusal tells the voter, after a wasted attempt and a worry that the ballot was lost. The record exists; the boundary does not expose it.
3. **WK-3 — the two-sign-in session model is an unresolved assumption.** The header's two independent facts survive either model, but the replacement warnings do not; a person who is both administrator and voter needs a decision before the client is built.

**Not done / blocked.**

- **The audit against the built client is not done and is not claimed.** No client stylesheet, screen, line or screenshot is cited; the client began to appear under `src/` during this round (the implementer runs in parallel) and no client file was opened, because this round is the design that implementation builds from, not the audit of it. The audit is a later round (§9 of the document; `process/05-parallelism.md` wave 4).
- **Not designed, and stated:** mobile layout, dark mode, localisation, animation, a no-scripting fallback, print styles, forced-colours/high-contrast mode, RTL, settings/personalisation, search/filter/pagination, a help centre, and any test-only control (§8 of the document). WCAG 1.4.10 Reflow and 2.4.5 Multiple Ways are not attempted and are recorded as failures, not blanks.
- **No conformance claim is made.** The only measurement in this round is the token-level contrast arithmetic; every clause that depends on the built client is marked "designed — pending audit", and the audit will convert those to pass/partial/fail with evidence. If the audit cannot verify one, it is a fail.
- **The prompt's client-reading requirement could not be met and is not pretended to be met:** no `.vue` file and no stylesheet exists to read at the time of this design.

---

## 2026-12-01 — the browser interface designed against the delivered API; no client exists

**Context.** Journal entry 013 voided round 1; the UX design from that round was withdrawn with it, and `docs/06` is now the system specification. The delivered server (`v0.1.0`, `src/server/`) answers the fourteen operations in `docs/08-api.md`; no browser client exists. This entry records a **new design**, written against the delivered documents, not a revision of the withdrawn one; it does not use the earlier screens.

**Delivered.**

- `docs/10-ux-design.md` — the A4 UX design: the ten screens (S1 Voting forms; S2 Voting form; S3 Voter sign-in; S4 Administrator sign-in; S5 Create a voting form; S6 Manage a voting form; S7 Delete a voting form; S8 Create a voter account; S9 Re-issue a sign-in code; S10 Problem page); the two end-to-end flows with their refusal branches; the four honesty requirements with exact words; the complete message table; the accessibility measurement against WCAG 2.1 AA; the deliberate non-goals; and the findings and limits. The client round builds exactly these screens and uses exactly this wording.

**Measured (every number with the command that produced it).** The shell is Windows PowerShell 5.1, so UTF-8 files are read with .NET, not with `Get-Content` (which decodes as ANSI here). `$t=[System.Text.Encoding]::UTF8.GetString([System.IO.File]::ReadAllBytes('docs/10-ux-design.md'))`.

- Words: **17,912** — `([regex]::Matches($t,'\S+')).Count`.
- Screens: **10** — `([regex]::Matches($t,'(?m)^### S\d+ —')).Count`; nine task screens and one shared problem screen.
- Use cases: **13 of 13** distinct ids — `(([regex]::Matches($t,'UC-\d+') | ForEach-Object { $_.Value } | Sort-Object -Unique)).Count`.
- Refusal codes mapped to interface words: **16 of 16** — `(Select-String ... '^\| `code` \|')` over the exact 16-code list from `docs/02-specification.md` §3.0; none missing.
- Accessibility rows: **33** — 11 pass (3 computed + 8 design-level), 2 partial, 20 fail (18 fail because the built interface does not exist in this round; 2 fail because not attempted: 1.4.10 Reflow and 2.4.5 Multiple ways). The count is taken from the A-row table's status text.
- Contrast: **20 pairs computed** from the design palette with the WCAG 2.1 relative-luminance formula; every text pair used is at least **4.5:1** (the lowest is 5.57:1), and every control boundary and focus ring is at least **3:1** (the lowest used is the 4.74:1 control border). The full luminance table and the ratio table are in §8.3 of the document.
- Screenshots cited: **0** — `([regex]::Matches($t,'!\[|\.png')).Count` → 0. The interface does not exist, so no screenshot of it can be cited.
- No conformance claim is made; the measurement is of the design specification and says so.

**Escalated / reported, not worked around.**

- **The re-issued code in the simulated composition is not observable to the voter.** Operation 4 returns `{reissued, delivery_state}` with no code field (`docs/08-api.md` §4.4), and no operation exposes the audit trail; TST-27 reads the audit trail to complete the test (`tests/acceptance/tst-23-28-sign-in.test.js`). The interface routes the voter to start the sign-in again, which produces a new code on screen; at release the re-issued code arrives as a text message. The owner of `docs/08`/ADR-011 should confirm whether the simulated re-issue is meant to expose the code to the voter, or whether "start again" is the accepted simulated recovery. This is the strongest finding of the round.
- **No operation reads the requester's sign-in state** (`docs/08-api.md` §5). The client must remember what it was told; a new tab or a full reload shows the sign-in links, and signing in replaces the previous sign-in. The design handles it, but the cost a person sees belongs in the round report.
- **The re-issue target is the exact phone text, there is no account list and no failed-sign-in list, and two failures for one account are refused as ambiguous.** The interface can only report the ambiguity; the administrator must know the exact number.
- **Other consequences of the delivered catalogue, recorded in §10.3 of the design:** the list operation returns form-key (random) order (the client sorts for display); `wrong_sign_in_code` covers both a wrong code and "no started sign-in in this browser"; the live count outside the open phase is a success with `count: null`, not a refusal; one cookie means administrator and voter sign-ins replace each other; a cast response lost in transit cannot be checked by the voter (the safe retry is stated).

**Found (the design phase's findings).**

1. **The simulated re-issue is not user-reachable** — the finding above; it affects the honesty of FR-27's recovery in the simulated composition and the AC-27.2 evidence path.
2. **Four refusal codes are unreachable through a correct interface in normal operation**, and the design maps them defensively: `invalid_option` and `multiple_options` (the cast control sends exactly one option from the form's own list); `form_not_open` (the cast control is shown only when the last read said open; only a backwards clock — the `T-17` condition — can return the phase to not-open); `final_count_not_available` (the final count is requested only after a fresh read says closed; only a backwards clock or a client bug can produce it). The `not_administrator` and `not_signed_in` codes are reachable through stale client memory and are not on this list.
3. **The accessibility measurement's failures are the honest state of the artefact:** 18 checks cannot be verified because the interface does not exist, and 2 checks are not attempted (Reflow and Multiple Ways, both consequences of the fixed scope). The client round must measure all 20 and record what it finds.
4. **The three most serious failures found** (the prompt's log requirement): (a) the simulated re-issue code is not visible to the voter; (b) the sign-in-state memory limitation (no read operation; a new tab loses the remembered state and signing in again replaces it); (c) the re-issue's exact-text, no-list, two-failure ambiguity makes the administrator's recovery depend on knowing the number and on there being one failed sign-in.
5. **The interface carries no overclaim about `T-2` or `T-17`:** the design forbids absolute unlinkability wording and "cannot ever be reopened" wording, and it records the exact allowed statements (§2.3, §7.5 of the design). The no-receipt, no-already-voted and countdown-is-a-display rules are in the design's words, not only in this log.

**Not done / blocked.**

- **The browser interface itself does not exist** (the next artefact). No client file, screen, stylesheet, line or screenshot is cited; the design is written against the delivered server and the delivered documents. The 18 "fail (not verified)" accessibility rows are exactly the checks the client round must measure.
- **The A4 gate evidence for accessibility is design-level only.** The only part fully measured is the contrast (computed from the design palette). The design reports its failures, makes no conformance claim, and dates the client-round measurement (§11 of the design).
- **No implementation code** was written, per the round instruction.
- **Deliberately not designed:** a mobile layout, dark mode, localisation, animation, a no-scripting fallback, print styles, forced-colours/high-contrast mode, RTL, settings, search/filter/pagination, a help centre, any test-only control, sign-out, account lifecycle and a failed-sign-in list. Each is stated in the design (§9), not left implicit.
- **The earlier UX document was withdrawn with round 1** (journal entry 013) and is not referred to; this design does not reproduce it.

