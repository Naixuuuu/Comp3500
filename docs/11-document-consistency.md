# 11 — Document consistency audit, 2 December 2026

**Why this document exists.** The Customer accepted the system and asked for the documents to be verified before the paper
begins. **This is that verification, written down: what was checked, how, what was found, and what was changed.** It is A9
in the artefact list and it is the last document produced under the contract.

**What it is not.** It is not a claim that the documents are perfectly consistent. It is a record of **what was checked
mechanically and what was checked by reading**, and of the **one real defect the audit found in the delivered code**.

---

## 1. The invariant table — checked against the code, not against prose

Each row was measured by a command on the delivered tree, not quoted from another document.

| quantity | documented value | measured value | how |
|---|---|---|---|
| requirements of record (`M1`) | **15** | **15** (`### CR-` headings) | `Select-String '^### CR-\d+ —' docs/01-requirements.md` |
| requirements with a testable criterion (`M2`) | **15 of 15** | **15** | every `CR-` has an acceptance criterion in §2 |
| requirement-level changes after the specification (`M3`) | **3** | **3** (`CR-14`, `CR-15`, `CR-16`) | journal entries 013, 014, 030 |
| operations | **19** | **19** in `docs/08` §3, **19** in the catalogue, **19** on the live Express stack | `api-reference.mjs`, `TST-37` |
| refusal codes | **17** | **17** in `REFUSAL_CODES`, **17** in `docs/02` §3.0, **17** in `docs/08` §2.3 | `api-reference.mjs` |
| client screens | **11** | **11** `screens/*.vue`, **11** hash routes | `Get-ChildItem src/client/src/screens` |
| database tables | **11** | **11** `CREATE TABLE IF NOT EXISTS` | `schema.js` |
| automated tests | **200** | **200 pass / 0 fail** | `node --test` |
| contract checks | 3 PASS | `TST-37` PASS, `TST-38` Check A PASS, Check B PASS | the checks themselves |
| accessibility | 33 checks | **30 pass / 2 partial / 1 fail** | `measure-a11y.mjs` |
| accepted limitations | 3 (`T-2`, `T-17`, `T-19`) | 3, each with a reversal condition in its ADR | `docs/04`, `ADR-004/008/013` |

**One correction to the spoken record, made here because a verbal claim is not a document.** During the review cycle I said
**"`M3` becomes 5"** twice. **`M3` is 3.** The review-cycle items (`CR-D5` … `CR-D42`) are **change requests under
`contract/02-contract-terms.md` §5**, recorded in `process/change-requests.md`; **three of them changed the meaning of a
requirement rather than adding one** — `CR-D30` (registration verifies the phone), `CR-D36` (the final count is public), and
`CR-D24` (sign out, withdrawing an out-of-scope item) — and **those three are recorded as amendments, not as new
requirements of record.** The number in the document is the number the metric defines; the spoken number was wrong and this
is the correction.

---

## 2. The claims that were stale, and what they said

**Ten document claims were false when checked.** Each was corrected in place, in the document that held it.

| document | said | truth |
|---|---|---|
| `docs/02` §header | `M1 = 14`, `M2 = 14`, `M3 = 2`; input is requirements **v4** | `M1 = 15`, `M2 = 15`, `M3 = 3`; input is **v5** |
| `docs/02` §1.1 | "the 15 frozen requirements" | 15 counted requirements, three changed since — now stated |
| `docs/04` §3.6 | "the specification's **sixteen** stable codes" | **seventeen** |
| `docs/08` §5 | "the specification's closed **sixteen** codes" | **seventeen** |
| `docs/09` §5 | "Every one of the **sixteen** stable refusal codes is exercised" | **seventeen** |
| `docs/10` §1 | "The **seventeen** operations are the whole command set" | **nineteen** |
| `docs/07` §12 | "The **twelve** screens and their hash routes", list still containing `#/create-account`, "sixteen operations" | **eleven** screens, S8 removed, **nineteen** operations |
| `docs/00-glossary.md` | "All **fourteen** counted requirements… (`M3 = 0`)" | fifteen, and `M3 = 3` |
| `README.md` | "nineteen operations and **sixteen** refusal codes" | **seventeen** |
| `decisions/ADR-010.md` §4 | "**There is no sign-out**, no lockout…" | true when written, **superseded** by `CR-D24`; amended in place |

**What was deliberately NOT changed: the historical records.** `docs/04-architecture-pass1.md`,
`04-architecture-pass2.md`, `04-architecture-pass2-critique.md` and the revision notes inside `docs/02` still say
"fourteen requirements" and "sixteen codes" where they are **describing what was true when they were written**. **A
historical record that is edited to match the present is no longer a record**, and the paper depends on being able to show
what was believed at each point. This document is where the two kinds of statement are separated.

---

## 3. The real defect the audit found — and it was in the code, not the documents

**Adding a refusal code in `CR-D41` was a five-place change and I made three of them.** The code was minted in the service,
added to the status map and documented — **but not added to `REFUSAL_CODES`**, the closed vocabulary in
`model/domain/refusals.js`. That module **throws on an unknown code**, so the operation answered **`500 {"error":{"kind":"fault"}}`**
for a legitimate refusal.

**How it was found — and this is the part worth keeping.** The audit compared the counts: `docs/02` said sixteen codes,
`docs/08` said sixteen, `views.js` held sixteen, the vocabulary held sixteen, **and the service minted a seventeenth**. **The
disagreement was visible only by counting all five places at once**, which is exactly what a consistency audit is for. A
unit test then proved it directly: minting the new code threw.

**The fix, and the rule it establishes:**

> **A refusal code is a five-place change, and no fewer:** (1) `REFUSAL_CODES` in `refusals.js`; (2) `STATUS_BY_REFUSAL` in
> `views.js`; (3) `docs/02` §3.0; (4) `docs/08` §2.3; (5) every check and test that counts them.

**The rule is now written in `refusals.js` itself**, next to the array, precisely because the failure mode is silent: a
missing entry in (3) or (4) makes a document wrong, a missing entry in (1) makes a response a **fault**, and only the last
one is visible without counting.

**Verified after the fix:** changing a closing time to before the opening time returns **`409
{"refusal":"closing_time_not_after_opening"}`** through the running application.

---

## 4. What was checked by reading rather than by counting

| checked | result |
|---|---|
| **the contract's acceptance record** | `contract/02-contract-terms.md` §8 records the Customer's acceptance, the version, the date, and **what acceptance does not convert into a met requirement** |
| **each ADR still has its rejected alternative and reversal condition** | 13 records, all present |
| **the out-of-scope list is consistent with the code** | `docs/01` §4.3 withdraws two items (self-registration by `CR-16`; account lifecycle by `CR-D24`) and the code matches: registration is public, sign out exists |
| **the honesty statements that remain** | no receipt, countdown note, no-“already-voted” — all present at their points of use and still asserted |
| **the two removed disclosures carry their decision and reversal condition** | `CR-D22` in `process/change-requests.md`, `docs/10` §16, and `docs/02` FR-28's note |
| **`VERSIONS.md`** | the ladder still describes `1.0.0` as "accepted", and the tag now exists |
| **the demonstration data is labelled** | two demo forms, both named `Demo: … (sample data …)`, and `docs/05` says a store that seeds itself is a behaviour |

---

## 5. What is verified about the execution, not the prose

| | |
|---|---|
| `node --test` | **200 pass, 0 fail** |
| `TST-37` | **PASS** — documented = manifest = live routes = **19** |
| `TST-38` Check A | **PASS** — 41 source files, one emitter, no boundary violation |
| `TST-38` Check B | **PASS** — catalogue bound, single emission, fabricated refusal rejected as `500 fault` |
| recorded deliberate-violation runs | present and regenerated: pass → injected violation fails → restored pass |
| `measure-a11y.mjs` | **30 pass / 2 partial / 1 fail**, lowest text pair 6.04:1, 0 focus-ring failures |
| `git status` | **clean**; every artefact committed; tag `v1.0.0` on the delivery commit |

---

## 6. The one claim in this document that is not mechanically verified

**That the documents describe the delivered system is checked above. That they describe it *well* — that a reader can act on
them — is not.** No measurement in this project tests whether a document is understandable, and this one does not either.
The evidence for that is the only evidence there is: **a group of people read the round reports and the Customer read the
interface, and both asked for changes.** What they asked for is in `process/change-requests.md`, including the items that
were asked twice.
