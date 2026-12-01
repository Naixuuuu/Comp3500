# 02 — Specification

| | |
|---|---|
| Document | A2 — the specification: functional requirements, non-functional requirements, constraints and traceability derived from the frozen requirements |
| Version | 2.0 — revision 2 after the round-1 rollback. Adds constraints C-3 and C-4 for `CR-14` and `CR-15` (journal entries 013 and 014), updates the header counts, and records the revision in the note after this table. None of the 36 functional requirements or their acceptance criteria is rewritten.
| Status | **For design, implementation and verification.** Revision 2; derives from `docs/01-requirements.md` **v4**, which is **FROZEN**. This document adds no customer-visible scope; a derived requirement that would add such scope needs the contract's change procedure (`contract/02-contract-terms.md` §5) before it is built. |
| Prepared by | `dg-req`, requirements engineer, design group |
| Prepared for | `dg-design` (design), `dg-ux` (interface), `dv-impl` (implementation), `dv-verify` (tests) |
| Input | `docs/01-requirements.md` v5 — the requirements of record (`M1 = 15`, `M2 = 15`, `M3 = 3`); `docs/00-glossary.md` v4 (not yet aligned to requirements v4 — see §7.3 X-6); `process/01-journal.md` entries 005–014; `contract/02-contract-terms.md` §3 and §4.2 (not yet realigned to requirements v4 — see §7.3 X-5); `process/03-metrics.md` M4 and D1 |
| Date | 30 November 2026 |
| Requirement counts | **M1 = 15 requirements of record** (`CR-1` … `CR-6`, `CR-8` … `CR-16`; `CR-7` is a withdrawal) and **M2 = 14 of 14** with a testable acceptance criterion, as recorded in `docs/01-requirements.md` v4. **M3 = 2**: `CR-14` and `CR-15` were added after the first specification existed, and `CR-15` was corrected the same day (journal entries 013 and 014). **36 functional requirements** (`FR-1` … `FR-36`), every one with at least one Given/When/Then acceptance criterion. **5 non-functional requirements** (`NFR-1` … `NFR-5`), each with a target and a named way it is evidenced. 35 of the 36 functional requirements carry a test id; `FR-34` is recorded `untested — see §7.2`. `CR-7` has no functional requirement, by design. `CR-14` and `CR-15` have **no functional requirement and no use case**: they constrain how the system is built and how its structure is checked, not what a user may do. They are carried by constraints C-3 and C-4 and evidenced by TST-37 and TST-38. All 14 requirements of record therefore have named evidence in this document. |
| Test identifiers | `TST-n` names the test that will demonstrate `FR-n` for `TST-1` … `TST-36`. `TST-37` and `TST-38` are the tests that evidence the two platform constraints: TST-37 for C-3 (`CR-14`) and TST-38 for C-4 (`CR-15`). The tests do not exist in this round: the ids are the verification group's specification, and the verification group implements them under `tests/`. See `process/prompts/dv-verify.md` and the traceability scheme in `process/00-charter.md` §5. |
| Vocabulary | `docs/00-glossary.md`. A product term used here and not defined there is a defect in this document. |

**Revision 2 (30 November 2026) — what changed, and what was deliberately left.** Round 1 was voided by the customer after the build was found not to be the system the customer asked for (journal entry 013). The requirements are now v4, with `CR-14` (Node.js with the Express framework) and `CR-15` (an architecture chosen, recorded and checkable — corrected from an MVC mandate by journal entry 014). `M3 = 2`. This revision brings the specification into line; it does not rewrite the behaviour.

- **Changed:** the requirement counts row above; §5 gains constraints **C-3** (`CR-14`) and **C-4** (`CR-15`); the former C-3 is renumbered **C-5** and corrected, because its first sentence ("the customer names no technology") was false under `CR-14` — reported as contradiction **F-1** in §7.3; §1.1, §1.4 and §1.5 said the specification names no technology, and were adjusted — reported as **F-2**; §4 said the requirements state no non-functional targets, and now distinguishes a measured target from `CR-15`'s structural rule — reported as **F-3**; §1.4 gains the choices `CR-14` and `CR-15` leave to design; §2 gains a note that the new requirements add no actor; §7.1 gains the two matrix rows and a corrected coverage statement; `FR-23`, `FR-34` and `FR-36` and §7.2 now record the journal-009 and journal-010 rulings on sign-in identification (G-1) and correlation strength (G-2); §7.3 records the rulings, the contradiction findings and the cross-document defects, including five new defects (X-4 … X-8).
- **Left deliberately:** all 36 functional requirements and all 73 acceptance criteria, except `FR-34`'s inspection reading, which is the journalled ruling and not a new requirement; all 5 non-functional requirements; the §6 out-of-scope list, unchanged in meaning; the refusal-code register; and the 13 use cases, which are revalidated in `docs/03-use-cases.md` §7. The two new requirements add **no functional requirement and no use case** — they constrain how the system is built and checked, not what a user may do — so none was invented for them.
- **Checked:** all 36 functional requirements, all 73 acceptance criteria and all 5 non-functional requirements were checked against C-3 and C-4; none assumes a single process with no framework, a particular layering, or an operation shape that Express would not produce. The contradictions found were in the document's own technology framing (F-1, F-2), not in the requirements. See §7.3.

---

## 1. Purpose and scope

### 1.1 What this document is

This document turns the 15 frozen requirements into requirements that can be **built against and verified**: each functional requirement states what must be true, the frozen requirement it derives from, acceptance criteria observable from outside the system, and the test that will demonstrate it. It also states the non-functional requirements that can be evidenced, the constraints imposed from outside the team, what is out of scope, and the traceability from every requirement of record to a test.

It is the document `dg-design` designs against, `dv-impl` implements against, and `dv-verify` tests against. The 36 functional requirements state *what* must be true, never *how* to make it true. The customer has also fixed two constraints on how the system is built — Node.js with Express (`CR-14`) and an architecture chosen, recorded and checkable (`CR-15`). Those are **constraints imposed from outside** (§5, C-3 and C-4), not functional requirements; this document records them there rather than turning them into behaviour. Where the customer left a choice open, §1.4 lists it as a design matter and this document does not decide it.

It does not replace the requirements. `docs/01-requirements.md` is the requirements of record and is frozen; if this specification and the requirements appear to disagree, the requirements govern and this document is the defect. The disagreements and gaps this specification found while being written are recorded in §7.3 — reported, not silently resolved.

### 1.2 Scope

The system specified here is the voting system the requirements describe: it holds several voting forms at once; an administrator signs in and creates, views, changes and deletes voting forms under the agreed protections; a voter signs in to an account with a sign-in code, sees a voting form's options and its countdown, and casts at most one ballot per voting form for exactly one option; ballots are recorded; a live count is visible only to the administrator and a final count to any signed-in account once voting has stopped; an account holds a name and one phone number; a recorded ballot cannot be tied to the account that cast it.

The requirements of record are the scope ceiling. Nothing in this specification adds a customer-visible capability, and nothing in it removes one.

### 1.3 How to read a functional requirement

Each functional requirement is laid out the same way:

1. **Derives from** — the requirement of record it realises.
2. **Statement** — what must be true, in one paragraph, with no technology and no measurement invented.
3. **Acceptance criteria** — numbered `AC-n.m`, each in Given/When/Then format, each observable from outside the system, each naming the test (`TST-n`) that demonstrates it, or marked `untested — see §7.2`.
4. **Test** — the test id that will demonstrate the requirement.
5. **Use cases** — the use case or use cases in `docs/03-use-cases.md` through which the requirement is used.
6. **Notes** — only where the requirements leave something to design, or where the interpretation of the requirement needs to be stated.

All functional requirements are must-have: the contract is fixed-scope and the requirements of record are the ceiling, so this document invents no priority levels. Where a behaviour depends on a condition stated by another requirement (for example, that a ballot needs a completed voter sign-in), the condition appears in the acceptance criterion's **Given** and the behaviour of the condition is specified under its own requirement, not duplicated here.

**Inspection criteria.** Where a requirement's own check is an inspection of the system's stored records (`CR-12` and `CR-13` say so explicitly), the acceptance criterion is observable to an inspector of those records. Every other criterion is observable through the system's interfaces.

### 1.4 Decisions the requirements leave to design

These are **not requirements**. The requirements state that the choice is the delivery team's; the design group records the choice as a design decision (`decisions/ADR-n.md`) or as a proposal and it is accepted or refused at a gate. Nothing in this list may be turned into an acceptance criterion for a requirement it does not serve.

- the shape of administrator sign-in (a separate administrator-only sign-in, or one sign-in that recognises administrators) — `docs/01-requirements.md` CR-4 (design matter);
- how the first administrator's identity is created, and whether there is one administrator or several — CR-4 (design matter);
- whether voter accounts are created through the interface the design provides, or by another route — CR-12 and `contract/01-specification-negotiation.md` §3 item 3;
- how a voting form's opening time is set and changed — CR-5 (design matter) and `contract/01-specification-negotiation.md` §3 item 4;
- how long a sign-in lasts and how long a sign-in code remains valid — `contract/01-specification-negotiation.md` §3 item 5;
- the mechanism of ballot unlinkability — CR-13 and `contract/01-specification-negotiation.md` §3 item 8;
- the text-message delivery service, within the conditions in constraint C-1 — CR-10;
- the Express major version and which middleware is used — `CR-14` (the platform itself, Node.js and Express, is a requirement and is not a design choice; see C-3);
- the architecture separation the design uses, the boundary it makes checkable, and any pattern name it adopts or rejects — `CR-15`; a pattern name is not required (journal entry 014; see C-4);
- the display format and refresh cadence of the countdown, and what the interface shows after a voting form's closing time beyond the limits fixed in `FR-16` — see §7.3, gaps G-3 and G-5;
- deployment and operational choices other than the platform the customer requires (C-3) — explicitly out of the delivered scope (`docs/01-requirements.md` §4.3).

**Settled, and not a design freedom:** how a voter identifies their account at the start of voter sign-in. The requirements do not state it. **Journal entry 009 rules that the voter types the phone number of their account**, and journal entry 010 accepts that as the reading of `FR-34`: the number identifies the account *within the sign-in step*, while `FR-34` constrains what the number may be used for elsewhere. It is recorded as a team proposal within the contract's proposal list and is the customer's to refuse at a gate. `FR-23`, `FR-24`, `FR-34` and UC-8 reflect the ruling; see §7.3 G-1.

### 1.5 What this document is not

It is not a design, a plan, a test plan, a UX design or a report. It contains no technology chosen by the team, no line or test counts, no measurements, and no claim about what the delivered code currently does. The only technology it names is the platform the customer has required (C-3), and the only structural requirement it records is the customer's (C-4). The test ids name tests that will exist; they are not evidence that any test has run.

---

## 2. Actors and entitlements

Two actors appear in the requirements; no other actor is stated and none may be invented (`docs/01-requirements.md` §3).

| Actor | Who they are | Entitled to | Not entitled to |
|---|---|---|---|
| **Administrator** | The person the customer calls 网站管理员 / 管理员. | Sign in as administrator (CR-4); create, view, change and delete voting forms within the protections of `FR-11`, `FR-12` and `FR-13` (CR-4); change a voting form's closing time while it has not closed (`FR-20`, CR-8); see a voting form's live count while it is open (`FR-29`, CR-11); see a final count after the voting form closes (`FR-30`, CR-11); create voter accounts with a name and one phone number (`FR-31`, CR-12); re-issue a sign-in code after a delivery failure (`FR-27`, CR-10). | Cast a ballot without a completed voter sign-in on an account (`FR-25`); see a live count through a route that treats a non-administrator as an administrator (`FR-29`). |
| **Voter** | The person the customer calls 用户: a person who casts, or attempts to cast, a ballot through an account. | Sign in to their account with the sign-in code (CR-10, CR-12); view a voting form's options, phase and countdown (`FR-2`, `FR-15`, `FR-16`); cast at most one ballot per voting form for exactly one option (`FR-3`, `FR-18`, CR-2, CR-6); see a voting form's final count after it has closed (`FR-30`, CR-11). | See a voting form's live count while it is open (`FR-29`, CR-11); create, change or delete a voting form (`FR-14`, CR-4); create an account (`FR-31`, CR-12). |

**Notes on the actor model.**

1. **No other actor.** There is no auditor, presiding officer, observer or audience for a live count. A capability that needs one of these is a scope addition and needs the contract's change procedure; it is not a requirement because the team finds it natural.
2. **The account, not the person, is the unit of the single-ballot rule.** The guarantees are one ballot per account per voting form (`FR-18`, `FR-19`) and one account per phone number (`FR-31`). The system does not guarantee that each person casts at most one ballot: a person who controls two phone numbers can hold two accounts and cast a ballot with each on the same voting form. See §6.3.
3. **The phone is not verified.** The sign-in code step confirms that the correct sign-in code was presented; it does not confirm that the phone number belongs to the person signing in, and no interface may describe the phone as verified (`FR-28`; `docs/01-requirements.md` §4.2).
4. **Unauthenticated requests are not a third actor.** A request that a voter or administrator would make while not signed in is handled by a refusal (the codes in §3.0), not by a new actor.
5. **Role overlap is not stated.** A ballot requires a completed voter sign-in on an account (`FR-25`). The requirements do not state whether an administrator may also hold a voter account and cast a ballot. This specification neither requires nor forbids it; see gap G-8 in §7.3.
6. **The platform and architecture requirements add no actor and no user-visible behaviour.** `CR-14` and `CR-15` constrain how the system is built and how its structure is checked; they are carried by constraints C-3 and C-4, not by a use case. No actor is invented for them.

---

## 3. Functional requirements

### 3.0 Refusal codes and how a refusal is stated

Every refusal named in this specification is a **stable error code** that the system returns to the requester, so that the acceptance criteria and the use cases in `docs/03-use-cases.md` can name the exact behaviour a test asserts. The wording shown to a person is the UX designer's (`docs/06-ux-design.md`); the code is fixed here. A code is an identifier carried in the refusal, not a technology choice.

Where a requirement says a request is **refused** with a code, it means: the request is rejected; nothing is recorded or changed; and the refusal carries exactly that code. Where the requirements say a refusal has no effect on the number of recorded ballots, the acceptance criterion checks the count before and after.

| Code | Meaning | Used by |
|---|---|---|
| `not_administrator` | The request requires a completed administrator sign-in and the requester does not have one (a signed-in voter and a person not signed in both receive this code for an administrator-only request). | `FR-14`, `FR-29`, `FR-31`; UC-1, UC-2, UC-4, UC-5, UC-6, UC-7, UC-11, UC-13 |
| `wrong_credentials` | The administrator sign-in attempt was not completed because the credentials presented were not valid. | `FR-8`; UC-1 |
| `not_signed_in` | The request requires a completed voter sign-in on an account and the requester does not have one. A sign-in code that has been requested but not yet presented does not count as a completed sign-in. | `FR-25`, `FR-30`; UC-10, UC-12 |
| `wrong_sign_in_code` | The sign-in code presented does not match the sign-in code generated for that sign-in. | `FR-24`; UC-8 |
| `code_delivery_failed` | The sign-in code could not be delivered; the failure is reported and recorded, and the code may be re-issued. | `FR-27`; UC-8, UC-13 |
| `account_not_found` | No account corresponds to the identification the voter presented to start sign-in. | `FR-23`; UC-8 |
| `form_not_found` | The voting form referenced by the request does not exist. | `FR-9`, `FR-13`, and the ballot, live-count and final-count requests; UC-3, UC-4, UC-5, UC-6, UC-9, UC-10, UC-11, UC-12 |
| `form_not_open` | The voting form's opening time has not arrived, so the form does not accept ballots. | `FR-17`; UC-10 |
| `form_closed` | The voting form's closing time has arrived or passed, so the form accepts no ballots and cannot be changed. | `FR-12`, `FR-21`, `FR-22`; UC-4, UC-5, UC-10 |
| `invalid_option` | The ballot names an option that is not an option of the voting form it is cast on (including no option and an option of another voting form). | `FR-4`; UC-10 |
| `multiple_options` | The ballot names more than one option. | `FR-4`; UC-10 |
| `already_voted` | The account has already cast an accepted ballot on that voting form, or lost a simultaneous attempt to the one accepted ballot. | `FR-18`, `FR-19`; UC-10 |
| `form_has_ballots` | The voting form holds at least one recorded ballot, so it cannot be deleted. | `FR-13`; UC-6 |
| `options_frozen` | The voting form has opened, so its options cannot be changed. | `FR-11`; UC-4 |
| `phone_taken` | The phone number already belongs to another account. | `FR-31`; UC-7 |
| `final_count_not_available` | The final count was requested before the voting form's closing time, while voting on it is still in progress. | `FR-30`; UC-12 |
| `closing_time_not_after_opening` | The new closing time is not after the voting form's stored opening time, which would produce a form that can never open. | `FR-11`; `CR-D41`; UC-4 |

**Precedence.** When more than one refusal condition holds for one request, the system returns the first applicable code in the list below. The order is part of the observable behaviour and the tests assert it; it adds no capability.

1. **Ballot:** `not_signed_in` → `form_not_found` → `form_not_open` → `form_closed` → `invalid_option` → `multiple_options` → `already_voted`.
2. **Administrator changes a voting form:** `not_administrator` → `form_not_found` → `form_closed` → `options_frozen`.
3. **Administrator deletes a voting form:** `not_administrator` → `form_not_found` → `form_has_ballots`. Deletion is not a change, and the requirements restrict it only through the protection on recorded ballots: a closed voting form that holds no recorded ballots is not protected from deletion by any stated rule.
4. **Voter sign-in:** `account_not_found` → `code_delivery_failed` → `wrong_sign_in_code`.
5. **Account creation:** `phone_taken` only. `CR-16` makes account creation public, so `not_administrator` no longer
   applies to it and has been removed from its ordered list (`ADR-012`, amendment).
6. **Final count:** `not_signed_in` → `form_not_found` → `final_count_not_available`.
7. **Live count:** `not_administrator` → `form_not_found`.

---

### 3.1 CR-1 — Several voting forms

#### FR-1 — Several voting forms coexist and remain independent
**Derives from:** CR-1.
**Statement.** The system holds more than one voting form at the same time. Each voting form has its own options, its own opening time, its own closing time and its own recorded ballots. Creating, viewing or using one voting form does not replace, hide or change another.
**Acceptance criteria.**
- **AC-1.1** Given an administrator has created two voting forms, when each voting form is viewed, then both voting forms exist at the same time and each is presented with its own options, its own opening time and its own closing time. → **TST-1**
- **AC-1.2** Given two voting forms exist, when a ballot is cast on the first voting form, then the second voting form's options, times and recorded ballots are unchanged, and the first voting form can still be viewed on its own. → **TST-1**
**Test.** TST-1. **Use cases.** UC-2, UC-3, UC-9.
**Notes.** The requirements state no maximum number of voting forms; this specification invents none. The requirements do not require two voting forms to accept ballots at the same moment, only that several exist at a time.

---

### 3.2 CR-2 — Options, and a ballot for exactly one option

#### FR-2 — A voting form presents its own options
**Derives from:** CR-2.
**Statement.** A voting form presents the options that belong to it. When a voter views a voting form, the options presented are that voting form's options.
**Acceptance criteria.**
- **AC-2.1** Given a voting form that is open for voting and has at least two options, when a voter views the voting form, then every option of that voting form is presented as a choice on it, and no option belonging to another voting form is presented as a choice on it. → **TST-2**
**Test.** TST-2. **Use cases.** UC-9.
**Notes.** The requirements set no minimum number of options and do not forbid a voting form with one option; this specification invents no minimum. Whether a voting form may be created with no options is not stated (see gap G-7 in §7.3 — reported, not decided here).

#### FR-3 — A ballot names exactly one option of the voting form and is recorded
**Derives from:** CR-2.
**Statement.** A ballot names exactly one option, and that option belongs to the voting form the ballot is cast on. When both hold and the ballot is accepted, the system records the ballot against that voting form and that option.
**Acceptance criteria.**
- **AC-3.1** Given a voter with a completed sign-in on an account, an open voting form with at least two options, and no earlier accepted ballot from that account on that voting form, when the voter casts a ballot naming one of the voting form's options, then the ballot is accepted, the number of recorded ballots on that voting form is one more than before, and the recorded ballots include a ballot naming that option on that voting form. → **TST-3**
**Test.** TST-3. **Use cases.** UC-10.

#### FR-4 — A ballot that does not name exactly one option of the voting form is refused
**Derives from:** CR-2.
**Statement.** A ballot naming an option that does not belong to the voting form it is cast on is refused. A ballot naming more than one option is refused. A refused ballot records nothing and changes no count.
**Acceptance criteria.**
- **AC-4.1** Given a voter with a completed sign-in on an account and an open voting form, when the voter casts a ballot naming an option that belongs to a different voting form, then the ballot is refused with `invalid_option` and the number of recorded ballots on either voting form is unchanged. → **TST-4**
- **AC-4.2** Given the same conditions, when the voter casts a ballot naming two options, then the ballot is refused with `multiple_options` and the number of recorded ballots is unchanged. → **TST-4**
- **AC-4.3** Given the same conditions, when the voter casts a ballot naming no option, then the ballot is refused with `invalid_option` and the number of recorded ballots is unchanged. → **TST-4**
**Test.** TST-4. **Use cases.** UC-10.

---

### 3.3 CR-3 — Ballots are recorded

#### FR-5 — Every accepted ballot is recorded on its voting form, and counts are made from recorded ballots
**Derives from:** CR-3.
**Statement.** Every ballot the system accepts is recorded on its voting form, with the option chosen and the voting form it belongs to. The recorded ballots are the system's record of the ballots cast, and the source of every count of the voting form; no count exists that is not made from the recorded ballots.
**Acceptance criteria.**
- **AC-5.1** Given an accepted ballot on a voting form, when the recorded ballots of that voting form are inspected, then the ballot is among them and it names the option chosen and the voting form it belongs to. → **TST-5**
- **AC-5.2** Given a voting form with recorded ballots, when the administrator views the live count while the voting form is open and the final count after it closes, then the count shown for each option equals the number of recorded ballots on that voting form naming that option. → **TST-5**
**Test.** TST-5. **Use cases.** UC-10, UC-11, UC-12.

#### FR-6 — Recorded ballots survive a stop and start and remain after closing
**Derives from:** CR-3.
**Statement.** A recorded ballot is not lost when the system is stopped and started again. It remains recorded after the voting form closes.
**Acceptance criteria.**
- **AC-6.1** Given an accepted ballot, when the system is stopped and started again and the voting form is viewed, then the ballot is still among the recorded ballots of the voting form and the count per option is unchanged. → **TST-6**
- **AC-6.2** Given an accepted ballot, when the voting form's closing time arrives and passes, then the ballot is still among the recorded ballots of the voting form. → **TST-6**
**Test.** TST-6. **Use cases.** UC-10.
**Notes.** This is persistence across one stop and start. It is not a claim of availability, multi-process operation or recovery from failure, which the requirements exclude (`docs/01-requirements.md` §4.3, no multi-process or high-availability guarantee).

#### FR-7 — An accepted ballot is never lost by a concurrent deletion of its voting form
**Derives from:** CR-3, with the protection in CR-4.
**Statement.** An accepted ballot is never removed by deleting its voting form. Deleting a voting form that holds recorded ballots is refused; and a ballot cast at the same moment as an attempted deletion is never accepted and then lost. When one ballot is cast and the same voting form is deleted at the same moment, the outcome is one of: the ballot is refused and the voting form is deleted with no recorded ballot, or the ballot is recorded and the deletion is refused.
**Acceptance criteria.**
- **AC-7.1** Given a voting form that holds at least one recorded ballot, when an administrator attempts to delete it, then the deletion is refused with `form_has_ballots`, the voting form still exists, and every recorded ballot is still recorded. → **TST-7**
- **AC-7.2** Given a voting form with no recorded ballots, when one ballot is cast on it and a deletion of the same voting form is attempted at the same moment, then either the ballot is recorded and the deletion is refused with `form_has_ballots`, or the ballot is refused with `form_not_found` and the voting form no longer exists; in neither outcome is a ballot accepted and then absent from the stored records. → **TST-7**
**Test.** TST-7. **Use cases.** UC-6, UC-10.
**Notes.** This is a derived condition, not a new customer-visible capability: CR-3 says every accepted ballot is recorded and protected, and CR-4 says a voting form holding recorded ballots is never deleted. The requirement does not name a mechanism; the design must make the two operations safe against each other.

---

### 3.4 CR-4 — Administrator sign-in and management of voting forms

#### FR-8 — An administrator can sign in as administrator
**Derives from:** CR-4.
**Statement.** A person can sign in as administrator, and a completed administrator sign-in is what entitles that person to the administrator-only operations specified in this document. The shape of administrator sign-in is a design matter (CR-4); the requirement is the ability and the entitlement.
**Acceptance criteria.**
- **AC-8.1** Given a person who holds valid administrator credentials as set up by the system, when they complete administrator sign-in and then attempt an administrator-only operation, then they are signed in as administrator and the operation is not refused with `not_administrator`. → **TST-8**
- **AC-8.2** Given a person presents invalid credentials to administrator sign-in, when the attempt is made, then the sign-in is not completed, no administrator entitlement is granted, and the attempt is refused with `wrong_credentials`. → **TST-8**
**Test.** TST-8. **Use cases.** UC-1.
**Notes.** The shape of administrator sign-in and the creation of the first administrator's identity are design matters (CR-4; `contract/01-specification-negotiation.md` §3 items 1 and 2). The refusal code `wrong_credentials` is fixed here so that the use case and the test can name the behaviour.

#### FR-9 — An administrator can create and view voting forms
**Derives from:** CR-4.
**Statement.** A signed-in administrator can create a voting form and can view a voting form.
**Acceptance criteria.**
- **AC-9.1** Given an administrator signed in as administrator, when the administrator creates a voting form, then the voting form exists and can be viewed, and creating it does not replace, hide or change any other voting form. → **TST-9**
- **AC-9.2** Given voting forms exist, when the administrator views one of them, then that voting form is presented with its own options, its own opening time and its own closing time. → **TST-9**
- **AC-9.3** Given no voting form corresponds to the reference used, when the administrator views it, then the request is refused with `form_not_found`. → **TST-9**
**Test.** TST-9. **Use cases.** UC-2, UC-3.
**Notes.** Which details the administrator supplies when creating a voting form (for example its name, its options, its opening time) is a design matter. The requirements require only that a voting form can be created and viewed.

#### FR-10 — An administrator can change a voting form's options before it opens
**Derives from:** CR-4.
**Statement.** Before a voting form has opened, a signed-in administrator can change the voting form's options, and the change is shown on the voting form.
**Acceptance criteria.**
- **AC-10.1** Given an administrator signed in as administrator and a voting form whose opening time has not arrived, when the administrator changes the voting form's options (adding, removing or replacing an option), then the voting form presents the changed options. → **TST-10**
**Test.** TST-10. **Use cases.** UC-4.
**Notes.** The requirements say the options are free to change before the voting form opens (CR-4); the shape of the change operation is a design matter.

#### FR-11 — The system refuses to change a voting form's options once it has opened
**Derives from:** CR-4.
**Statement.** Once a voting form has opened, its options cannot be changed. A request to change them is refused and the options stay as they are.
**Acceptance criteria.**
- **AC-11.1** Given a voting form that has opened, when an administrator attempts to change its options, then the request is refused with `options_frozen` and the voting form's options are unchanged. → **TST-11**
**Test.** TST-11. **Use cases.** UC-4.

#### FR-12 — The system refuses any change to a voting form after its closing time
**Derives from:** CR-4.
**Statement.** A voting form cannot be changed once it has closed. Every change operation the specification defines on a voting form is refused after the closing time, and the voting form does not change.
**Acceptance criteria.**
- **AC-12.1** Given a voting form whose closing time has passed, when an administrator attempts every change operation defined in this specification (a change of options and a change of closing time), then each is refused with `form_closed` and the voting form is unchanged. → **TST-12**
- **AC-12.2** Given a voting form whose closing time has passed, when a voter attempts to cast a ballot on it, then the ballot is refused with `form_closed` and no ballot is recorded. → **TST-12**
**Test.** TST-12. **Use cases.** UC-4, UC-5, UC-10.

#### FR-13 — An administrator can delete a voting form, and the system refuses deletion of one that holds recorded ballots
**Derives from:** CR-4, with the protection in CR-3.
**Statement.** A signed-in administrator can delete a voting form that holds no recorded ballots; the voting form no longer exists afterwards. A voting form that holds at least one recorded ballot is never deleted.
**Acceptance criteria.**
- **AC-13.1** Given a voting form that holds no recorded ballots, when an administrator deletes it, then the voting form no longer exists (a later view is refused with `form_not_found`), and no other voting form or recorded ballot changes. → **TST-13**
- **AC-13.2** Given a voting form that holds at least one recorded ballot, when an administrator attempts to delete it, then the deletion is refused with `form_has_ballots`, the voting form still exists, and every recorded ballot is still recorded. → **TST-13**
**Test.** TST-13. **Use cases.** UC-6.
**Notes.** Whether a voting form that is open but holds no recorded ballots may be deleted is not restricted by the requirements; deletion is refused only for a voting form that holds recorded ballots.

#### FR-14 — The system refuses create, change and delete to a person not signed in as administrator
**Derives from:** CR-4.
**Statement.** A person who is not signed in as administrator cannot create, change or delete a voting form. A request to do so is refused and no voting form changes.
**Acceptance criteria.**
- **AC-14.1** Given a person not signed in as administrator, when they attempt to create a voting form, then the request is refused with `not_administrator` and no voting form is created. → **TST-14**
- **AC-14.2** Given a person not signed in as administrator, when they attempt to change a voting form, then the request is refused with `not_administrator` and the voting form is unchanged. → **TST-14**
- **AC-14.3** Given a person not signed in as administrator, when they attempt to delete a voting form, then the request is refused with `not_administrator` and the voting form still exists. → **TST-14**
**Test.** TST-14. **Use cases.** UC-1, UC-2, UC-4, UC-5, UC-6.

---

### 3.5 CR-5 — A countdown on each voting form

#### FR-15 — Before the opening time the interface states the phase and shows no countdown
**Derives from:** CR-5.
**Statement.** Before a voting form's opening time, the interface states that the voting form is not yet open for voting, and shows no countdown value.
**Acceptance criteria.**
- **AC-15.1** Given a voting form whose opening time has not arrived, when a voter views it, then the interface states that the voting form is not yet open for voting and presents no countdown value. → **TST-15**
**Test.** TST-15. **Use cases.** UC-9.
**Notes.** Whether the opening time and closing time may be shown as fixed timestamps before the opening time is not stated by the requirements; the specification requires only that no countdown value is shown. See gap G-10 in §7.3.

#### FR-16 — While a voting form is open the interface shows a countdown to the closing time, reaching zero at the closing time
**Derives from:** CR-5.
**Statement.** While a voting form is open for voting, the interface shows the time remaining until its closing time, and the value shown is the remaining time at the moment it is shown. The value changes as time passes. At the closing time it reads zero.
**Acceptance criteria.**
- **AC-16.1** Given a voting form that is open and an observer who knows the current time and the closing time, when the interface is viewed, then the time remaining shown equals the closing time minus the current time at the moment shown. → **TST-16**
- **AC-16.2** Given two observations of the same open voting form separated by a known interval, when the later observation is made, then the time remaining shown is smaller than at the earlier observation by the length of the interval, or exactly zero if the closing time is at or before the later observation. → **TST-16**
- **AC-16.3** Given the current time is the closing time, when the interface is viewed, then the countdown reads zero. → **TST-16**
- **AC-16.4** Given the current time is after the closing time, when the interface is viewed, then no positive time remaining is shown. → **TST-16**
**Test.** TST-16. **Use cases.** UC-9.
**Notes.** The display format and refresh cadence are design matters (gap G-5). AC-16.4 states only that a closed voting form never shows a positive remaining time; what the interface otherwise shows after the closing time is not stated by the requirements (gap G-3). The tests use the observer's control of the system's notion of the current time where the delivered system provides it; without that control the tests observe real elapsed time (see §7.2, test arrangements).

#### FR-17 — The system accepts no ballot before the opening time
**Derives from:** CR-5.
**Statement.** Before a voting form's opening time, the voting form does not accept ballots: a ballot cast on it is refused and nothing is recorded.
**Acceptance criteria.**
- **AC-17.1** Given a voting form whose opening time has not arrived and a voter with a completed sign-in, when the voter casts a ballot naming one of its options, then the ballot is refused with `form_not_open` and no ballot is recorded. → **TST-17**
**Test.** TST-17. **Use cases.** UC-10.
**Notes.** The glossary defines the opening time as the moment at which a voting form starts accepting ballots (`docs/00-glossary.md`); the refusal follows from that definition and from CR-5's phase behaviour.

---

### 3.6 CR-6 — One ballot per account on a voting form

#### FR-18 — One account casts at most one ballot on a given voting form
**Derives from:** CR-6.
**Statement.** One account can cast at most one ballot on a given voting form. When an account that has already cast an accepted ballot on a voting form attempts another, the system refuses it and records no second ballot. The same account may still cast a ballot on each other voting form.
**Acceptance criteria.**
- **AC-18.1** Given an account with an accepted ballot on a voting form, when the account casts a second ballot on the same voting form, then it is refused with `already_voted` and the number of recorded ballots on that voting form is unchanged. → **TST-18**
- **AC-18.2** Given an account with an accepted ballot on one voting form, when the account casts a ballot on a different open voting form on which it has not cast a ballot, then the ballot is accepted and recorded on that different voting form. → **TST-18**
**Test.** TST-18. **Use cases.** UC-10.
**Notes.** The single-ballot rule is not a guarantee that each person casts at most one ballot: a person who controls two phone numbers can hold two accounts (`docs/01-requirements.md` §4.2). The tests must demonstrate exactly one ballot per account per voting form and no more.

#### FR-19 — Concurrent attempts from one account on one voting form produce at most one recorded ballot
**Derives from:** CR-6, with the cost recorded in CR-13.
**Statement.** The refusal in `FR-18` holds when the attempts are made at the same moment. Any number of attempts made at the same moment by one account on one voting form produces at most one accepted ballot and at most one recorded ballot; every other attempt is refused with `already_voted`.
**Acceptance criteria.**
- **AC-19.1** Given an account with no ballot on an open voting form, when at least two ballot attempts by that account on that voting form are made at the same moment, then exactly one attempt is accepted, the number of recorded ballots on the voting form is exactly one more than before, and every other attempt is refused with `already_voted`. → **TST-19**
- **AC-19.2** Given the same concurrent attempts have finished, when the account casts one further ballot on that voting form, then it is refused with `already_voted`. → **TST-19**
**Test.** TST-19. **Use cases.** UC-10.
**Notes.** CR-13 records that, because a recorded ballot cannot be tied to an account, the protection against a second ballot rests on the single step that records the ballot and marks the account as having cast a ballot; if that step is wrong, a second ballot could be accepted. This requirement is therefore separate from `FR-18`, and **TST-19 is mandatory**: it must issue the attempts simultaneously and assert that one ballot and only one is recorded. A sequence of consecutive attempts (TST-18) does not demonstrate this requirement. How the step is made indivisible is a design matter (CR-13; `contract/01-specification-negotiation.md` §3 item 8); what is required is the observable outcome in AC-19.1 and AC-19.2.

---

### 3.7 CR-7 — withdrawn

`CR-7` is the customer's withdrawal of the requirement that the interface be as simple as possible. It is **not a requirement of record**: it has no functional requirement, no acceptance criterion and no test, it is not built, and interface simplicity must not be used as an acceptance condition, a design constraint or a quality claim (`docs/01-requirements.md` §4.1). The gap is visible here and in the traceability matrix in §7.1 rather than being renumbered away.

---

### 3.8 CR-8 — The administrator can change a voting form's countdown

#### FR-20 — The administrator changes the closing time while the voting form has not closed, and the countdown and ballot acceptance follow the change
**Derives from:** CR-8.
**Statement.** While a voting form has not closed, a signed-in administrator can change its closing time. The change takes effect on that voting form: the countdown targets the changed closing time, and the system stops accepting ballots when the changed closing time arrives.
**Acceptance criteria.**
- **AC-20.1** Given an administrator signed in as administrator and an open voting form, when the administrator changes its closing time to a different future instant, then the interface shows the time remaining to the changed closing time, a ballot cast before the changed closing time is accepted, and a ballot cast at or after the changed closing time is refused with `form_closed`. → **TST-20**
- **AC-20.2** Given an administrator signed in as administrator and a voting form that has neither opened nor closed, when the administrator changes its closing time, then the changed closing time is the one the countdown targets and the one at which the voting form stops accepting ballots. → **TST-20**
**Test.** TST-20. **Use cases.** UC-4, UC-5.
**Notes.** The refusal of a change after the closing time is specified in `FR-12`, which the traceability matrix attributes to CR-8 as well as CR-4. The requirements do not state what closing time values are allowed (for example an instant in the past, or an instant before the opening time); see gap G-6 in §7.3.

---

### 3.9 CR-9 — No ballots once the countdown reaches zero, and no reopening

#### FR-21 — From the closing time no ballot is accepted, without the administrator doing anything
**Derives from:** CR-9.
**Statement.** From the moment a voting form's countdown reaches zero — its closing time — the system accepts no ballots on that voting form. An attempt at the closing instant or later is refused and nothing is recorded. The refusal does not depend on the administrator doing anything.
**Acceptance criteria.**
- **AC-21.1** Given an open voting form with recorded ballots and no administrator action between observations, when the current time reaches the closing time and a ballot is cast at that instant, then the ballot is refused with `form_closed` and no ballot is recorded. → **TST-21**
- **AC-21.2** Given a voting form whose closing time has passed, when a ballot is cast, then the ballot is refused with `form_closed` and no ballot is recorded. → **TST-21**
**Test.** TST-21. **Use cases.** UC-10.
**Notes.** How the system determines "the moment" is a design matter (CR-9 design matter).

#### FR-22 — A voting form that has closed cannot be reopened for voting
**Derives from:** CR-9.
**Statement.** Once a voting form has closed, no later action makes it accept ballots again. This includes a change to the voting form: no operation the specification defines reopens a closed voting form.
**Acceptance criteria.**
- **AC-22.1** Given a voting form whose closing time has passed, when an administrator attempts to change its closing time to a future instant — the operation that could reopen it — then the request is refused with `form_closed` and the voting form still accepts no ballots. → **TST-22**
- **AC-22.2** Given a closed voting form, when an administrator attempts every change operation defined in this specification, then each is refused with `form_closed`, and a ballot cast after those attempts is still refused with `form_closed`. → **TST-22**
**Test.** TST-22. **Use cases.** UC-4, UC-5, UC-10.
**Notes.** "By changing it or by any other action" (CR-9) is tested against every operation the specification defines; a capability the specification does not define cannot reopen a voting form because it does not exist.

---

### 3.10 CR-10 — The phone-number step at sign-in, with simulated delivery

#### FR-23 — Starting voter sign-in generates a sign-in code for the account's phone number, shown on screen until release
**Derives from:** CR-10.
**Statement.** When a voter starts sign-in for their account, the system generates a sign-in code for the phone number of that account and hands it to the delivery mechanism. Until release, delivery is simulated: the sign-in code is shown on the screen and recorded by the system in the audit trail, and no text message is sent to a phone.
**Acceptance criteria.**
- **AC-23.1** Given an account with a phone number, when a voter starts sign-in for it until release, then a sign-in code is generated for that sign-in, shown on the screen, and recorded in the audit trail, and no text message is sent. → **TST-23**
- **AC-23.2** Given the same sign-in, when the delivery attempt recorded for the sign-in is inspected, then the target of the attempt is the phone number of that account. → **TST-23**
- **AC-23.3** Given no account corresponds to the identification presented, when sign-in is started, then the request is refused with `account_not_found` and no sign-in code is generated. → **TST-23**
**Test.** TST-23. **Use cases.** UC-8.
**Notes.** Until release there is no real message: the requirements record this as a customer decision (journal entry 005, D-SMS) and the system must not claim otherwise (`FR-28`). **How the voter identifies the account is settled:** journal entry 009 rules that the voter types the phone number of their account, and journal entry 010 accepts that as the reading of `FR-34`; UC-8 records it. The number still must not be used for anything outside the sign-in step (`FR-34`). See §7.3 G-1.

#### FR-24 — Voter sign-in completes only when the correct sign-in code is presented
**Derives from:** CR-10.
**Statement.** A voter sign-in is completed only when the correct sign-in code for that sign-in is typed back in. A wrong sign-in code does not complete sign-in.
**Acceptance criteria.**
- **AC-24.1** Given a sign-in for an account with a generated sign-in code, when the correct sign-in code is presented, then the sign-in is completed and the account counts as signed in for the operations that require it. → **TST-24**
- **AC-24.2** Given the same sign-in, when a wrong sign-in code is presented, then the request is refused with `wrong_sign_in_code`, the sign-in is not completed, and a ballot attempted afterwards is refused with `not_signed_in`. → **TST-24**
**Test.** TST-24. **Use cases.** UC-8.
**Notes.** How long a sign-in code remains valid is a design matter (`contract/01-specification-negotiation.md` §3 item 5); no validity period is invented here.

#### FR-25 — A ballot can be cast only after voter sign-in is complete
**Derives from:** CR-10.
**Statement.** The system refuses any ballot from a person whose voter sign-in on an account is not complete, and records nothing.
**Acceptance criteria.**
- **AC-25.1** Given no voter sign-in started, when a ballot is attempted, then the request is refused with `not_signed_in` and no ballot is recorded. → **TST-25**
- **AC-25.2** Given a sign-in started but no correct sign-in code presented yet, when a ballot is attempted, then the request is refused with `not_signed_in` and no ballot is recorded. → **TST-25**
**Test.** TST-25. **Use cases.** UC-10.

#### FR-26 — At release, real text-message delivery is used and the sign-in code is not shown on the screen
**Derives from:** CR-10.
**Statement.** At release, the sign-in code is delivered to the account's phone number as a real text message by the paid text-message delivery service, following that service's documentation, and the sign-in code is not shown on the screen.
**Acceptance criteria.**
- **AC-26.1** Given the system configured for release, when a voter starts sign-in, then the sign-in code is handed to the real text-message delivery service and the sign-in code is not shown on the screen. → **TST-26**
- **AC-26.2** Given the delivery request handed to the chosen service, when the request is checked against that service's documentation, then the request conforms to the documented interface (offline contract test). → **TST-26**
**Test.** TST-26 (the arrival of the text message at a real handset is exercised only at release and is **not evidenced by a test in the delivered suite — see §7.2**). **Use cases.** UC-8.
**Notes.** The customer requires a test script that demonstrates delivery against the chosen service's documentation before release (constraint C-1); AC-26.2 is that demonstration. The paid service is used only at release and the project pays (constraint C-1).

#### FR-27 — A delivery failure is reported, recorded, and recoverable by re-issuing the sign-in code
**Derives from:** CR-10.
**Statement.** When delivery of a sign-in code fails, the system reports an error, records the event in the audit trail, and lets the administrator re-issue the sign-in code for that sign-in. The voter is not left silently blocked: the failure is visible, and a re-issued sign-in code can complete the sign-in.
**Acceptance criteria.**
- **AC-27.1** Given a sign-in whose sign-in code delivery fails, when the voter attempts to use that sign-in, then the system reports the failure with `code_delivery_failed` (the voter is not left in silence) and the event is recorded in the audit trail. → **TST-27**
- **AC-27.2** Given a recorded delivery failure, when an administrator re-issues the sign-in code for that sign-in, then a new sign-in code is generated and delivered, the re-issue is recorded in the audit trail, and the voter can complete sign-in by presenting the new sign-in code. → **TST-27**
**Test.** TST-27. **Use cases.** UC-8, UC-13.
**Notes.** The requirement does not say which of the voter or the administrator is shown the error text; this specification requires that the voter is not silently blocked and that the administrator can act (gap G-4 in §7.3). The test needs a way to make delivery fail deterministically (test arrangement; §7.2).

#### FR-28 — The system never presents the phone as verified
**Derives from:** CR-10, with the limitation recorded in `docs/01-requirements.md` §4.2.
**Statement.** The sign-in code step confirms that the correct sign-in code was presented; it does not verify that the phone number belongs to the person signing in. No interface and no response describes the phone number, or the phone, as verified, owned, confirmed or proven.
**Acceptance criteria.**
- **AC-28.1** Given every message the interface shows and every response of the voter sign-in, when the wording is audited, then no message or response claims that the phone number is verified, owned, confirmed or proven, and the step is described as a sign-in code check. → **TST-28**
**Test.** TST-28. **Use cases.** UC-8.
**Notes.** *Amended by `CR-D22` (1 December 2026): the interface no longer carries a disclosure that the phone is not verified. This requirement is unaffected, because it forbids claiming verification rather than requiring a disclaimer; AC-28.1 is unchanged and still asserts the prohibition. See `docs/10` §16.* This is an honesty requirement, not a security claim: the limitation is the customer's decision (journal entry 005, D-SMS) and the system must not dress it up.

---

### 3.11 CR-11 — Live counts administrator-only; final count for signed-in accounts

#### FR-29 — While a voting form is open, only the administrator sees its live count
**Derives from:** CR-11.
**Statement.** While a voting form is open for voting, the administrator can see its live count — the current number of recorded ballots per option — and no person other than the administrator can see it or obtain it.
**Acceptance criteria.**
- **AC-29.1** Given an open voting form with at least one recorded ballot, when the administrator views its live count, then the live count shown for each option equals the number of recorded ballots naming that option. → **TST-29**
- **AC-29.2** Given an open voting form with at least one recorded ballot, when a voter with a completed sign-in requests the live count, then the request is refused with `not_administrator` and the live count is not returned. → **TST-29**
- **AC-29.3** Given an open voting form, when a person not signed in requests the live count, then the request is refused with `not_administrator` and the live count is not returned. → **TST-29**
**Test.** TST-29. **Use cases.** UC-11.
**Notes.** The requirements read the live count as the per-option count of recorded ballots (CR-11 design matter); this specification follows that reading. The behaviour of a live-count request when the voting form is not open is not stated by the requirements; see gap G-9 in §7.3.

#### FR-30 — Once a voting form has closed, its final count is readable by anyone
**Derives from:** CR-11.
**Statement.** Once voting on a voting form has stopped — its closing time has passed — the final count is shown to any signed-in account: the number of recorded ballots per option. A person who is not signed in cannot see it, and it is not shown while voting is still in progress.
**Acceptance criteria.**
- **AC-30.1** Given a closed voting form with recorded ballots, when a voter with a completed sign-in views its final count, then the final count shown for each option equals the number of recorded ballots on that voting form naming that option. → **TST-30**
- **AC-30.2** Given a closed voting form with recorded ballots, when an administrator views its final count, then the final count is shown with the same per-option numbers. → **TST-30**
- **AC-30.3** Given a closed voting form, when a person not signed in requests the final count, then the request is refused with `not_signed_in` and the final count is not returned. → **TST-30**
- **AC-30.4** Given a voting form that is open, when a signed-in account requests the final count, then the request is refused with `final_count_not_available` and no final count is returned. → **TST-30**
**Test.** TST-30. **Use cases.** UC-12.

---

### 3.12 CR-12 — One phone number per account, and no other personal data beyond a name and the number

#### FR-31 — A person creates an account, each with a name and exactly one phone number that no other account holds
**Derives from:** CR-12.
**Statement.** Accounts are created by the person who wants one; self-registration is in scope (`CR-16`). Each account holds a name and exactly one phone number, and each phone number belongs to exactly one account. When a phone number is offered that already belongs to another account, the account is not created and no account changes.
**Acceptance criteria.**
- **AC-31.1** Given a person, signed in or not, when they create an account supplying a name and a phone number, then the account exists with that name and that one phone number, and that phone number belongs to it. → **TST-31**
- **AC-31.2** Given an account holding a phone number, when anyone attempts to create another account with the same phone number, then the request is refused with `phone_taken`, no account is created, and the existing account is unchanged. → **TST-31**
- **AC-31.3** Given accounts created through the system, when each account record is inspected, then each account holds exactly one phone number and no account holds more than one. → **TST-31**
- **AC-31.4** Given any person, signed in or not, when they attempt to create an account with a telephone number that already belongs to an account, then the system refuses with `phone_taken` and creates no account. REWRITTEN BY CR-16: the criterion previously asserted `not_administrator`, which no longer applies to account creation. eate an account, then the request is refused with `not_administrator` and no account is created. → **TST-31**
**Test.** TST-31. **Use cases.** UC-7.
**Notes.** The format of a phone number, and whether two accounts may share a name, are not stated by the requirements; this specification invents neither a format rule nor a name-uniqueness rule (see gap G-11 in §7.3). Accounts are created by an administrator; self-registration is an out-of-scope boundary (§6.2).

#### FR-32 — The only personal data the system holds about a voter is a name and one phone number
**Derives from:** CR-12.
**Statement.** The only personal data the system holds about a voter is a name and one phone number. No other personal data about a voter is held.
**Acceptance criteria.**
- **AC-32.1** Given accounts created through the system, when the stored records are inspected after account creation and sign-in use, then the personal data held about each voter is a name and one phone number and nothing else. → **TST-32** (the account record is asserted by the test; the wider claim that no other stored record holds personal data is evidenced by a recorded inspection — see §7.2).
**Test.** TST-32. **Use cases.** UC-7.
**Notes.** The phone number is recorded for the sign-in step (`FR-23`, `FR-27`); that is the same number, not additional personal data. The prohibition is on other personal data (an address, an email address, an identity document, and so on).

#### FR-33 — Every interface that shows a phone number shows a masked phone number
**Derives from:** CR-12.
**Statement.** Every interface that shows a phone number shows a masked phone number. No interface shows the full phone number.
**Acceptance criteria.**
- **AC-33.1** Given an account with a phone number, when every interface the specification defines that shows a phone number is exercised (including the account creation view and the voter sign-in view, and any refusal message that refers to an account), then each shows the phone number masked and none shows the full phone number. → **TST-33**
**Test.** TST-33. **Use cases.** UC-7, UC-8.
**Notes.** The shape of the mask is a design matter (`docs/00-glossary.md`, Masked phone number); the requirement is that the number does not reveal the full value.

#### FR-34 — The phone number is used only to deliver the sign-in code
**Derives from:** CR-12.
**Statement.** The phone number of an account is used only to deliver that account's sign-in code. It is used for no other purpose.
**Acceptance criteria.**
- **AC-34.1** A recorded inspection of every use the system makes of an account's phone number finds that every use is inside the sign-in step — identifying the account and delivering the sign-in code to it — and that the number is used for nothing else. The inspection is the evidence named by the requirement (CR-12 (f)); it is not an automated test. **untested — see §7.2.**
**Test.** untested — see §7.2 (inspection-only criterion). **Use cases.** UC-8.
**Notes.** The reading of this requirement is settled by journal entries 009 and 010: the voter identifies their account by typing the phone number **within the sign-in step**, and this requirement constrains what the number may be used for *elsewhere*. The inspection must therefore treat identification-for-sign-in and delivery of the sign-in code as one permitted use, and fail on any use outside the sign-in step. `FR-23`, UC-8 and §7.3 G-1 record the same reading.

---

### 3.13 CR-13 — A recorded ballot cannot be tied to the account that cast it

#### FR-35 — A recorded ballot carries nothing that identifies or can be turned into the account that cast it
**Derives from:** CR-13.
**Statement.** A recorded ballot records the option chosen and the voting form it belongs to. It carries nothing that identifies, or can be turned into, the account that cast it: no account identifier, no phone number, and no value computed from either.
**Acceptance criteria.**
- **AC-35.1** Given recorded ballots from at least two accounts on the same voting form, when the stored records of those ballots are inspected, then each recorded ballot records the option chosen and the voting form it belongs to, and no value in a recorded ballot is an account identifier, a phone number, or a value computed from either. → **TST-35**
**Test.** TST-35. **Use cases.** UC-10.

#### FR-36 — The record of which accounts have cast a ballot does not show which ballot an account cast, and the stored records cannot be correlated to pair them
**Derives from:** CR-13.
**Statement.** The system may keep a separate record of which accounts have cast a ballot on which voting forms — the single-ballot rule needs it — but that record must not show which ballot an account cast. A person inspecting the stored records of two accounts' ballots on the same voting form must not be able to work out which account cast which ballot, including by matching values or order between the record of which accounts cast a ballot and the recorded ballots.
**Acceptance criteria.**
- **AC-36.1** Given two accounts that each cast an accepted ballot on the same voting form, when the record of which accounts cast a ballot and the recorded ballots are inspected, then that record contains no value that refers to a recorded ballot, and no value in it matches or is derivable from a value carried by a recorded ballot. → **TST-36**
- **AC-36.2** Given the same stored records, when a correlation check is performed over the values that could pair a recorded ballot with an account (including any sequence value and any time value carried by either record), then the check finds no ballot-account pairing. → **TST-36**
- **AC-36.3** Given the same records, when the single-ballot refusal is exercised, then a second ballot from an account that has already cast an accepted ballot is still refused with `already_voted` (the unlinkability does not weaken the single-ballot rule). → **TST-19** (shared; see §7.1)
**Test.** TST-36, with TST-19 shared. **Use cases.** UC-10.
**Notes.** The requirements do not state how far the "cannot be worked out" part must go against correlation through storage order or time. This specification adopts the strict reading, and **journal entry 009 rules that reading accepted**: neither the stored values nor their order or timing may correlate the two records, and the CR-13 decision record must state how order and timing are kept from correlating and must carry a test. The design must record that in `decisions/ADR-n.md`, as CR-13 requires. The test performs the correlation check described; it cannot prove that no inference channel exists outside that check (§7.2).

---

## 4. Non-functional requirements

The frozen requirements state no separate **measured** non-functional targets: they specify behaviour, and the customer's confirmed boundaries exclude performance, availability, multi-process, mobile, localisation and security-hardening claims (`docs/01-requirements.md` §4.3). `CR-15` does impose a structural quality rule — an architecture chosen for a stated reason and enforceable as a checkable boundary — but the customer specified it as a structural rule with its own evidence, so it is carried as constraint C-4, not as a numbered NFR with a numeric target. This section therefore adopts only those quality targets that the frozen requirements force and that can be evidenced, and it does not invent a number, a percentage, a response time or an availability figure.

Each non-functional requirement states a **target** and **how it will be evidenced**. An NFR whose target could not be evidenced would be a wish; §4.2 lists the items that were rejected for exactly that reason.

### NFR-1 — Single-ballot integrity under concurrent attempts
- **Derives from:** CR-6, with the cost CR-13 records.
- **Target.** For any account and any voting form, any number of ballot attempts made at the same moment produces at most one recorded ballot; every other attempt is refused with `already_voted`.
- **Evidenced by:** TST-19 (the concurrency refusal test) and, for the sequential case, TST-18. The evidence is the assertion that exactly one ballot is recorded and every other simultaneous attempt is refused; a test that issues the attempts one after another does not evidence this target.
- **If it fails:** a second ballot from one account on one voting form was accepted, and CR-13's recorded reversal condition is triggered — the design decision must be revisited with a stored link between ballot and account.

### NFR-2 — Ballot–account unlinkability
- **Derives from:** CR-13.
- **Target.** No value in the stored records pairs a recorded ballot with the account that cast it; a person inspecting the stored records cannot establish which account cast which ballot by matching values or order between the record of which accounts cast a ballot and the recorded ballots.
- **Evidenced by:** TST-35 (recorded-ballot content inspection) and TST-36 (inspection of the record of which accounts cast a ballot plus the correlation check). The target is not met if the correlation check finds a pairing.
- **If it fails:** CR-13's reversal condition is triggered, as for NFR-1.

### NFR-3 — Durability of recorded ballots
- **Derives from:** CR-3.
- **Target.** A recorded ballot present before a system stop and start, or before a voting form's closing time, is present and counted after it. No accepted ballot is lost.
- **Evidenced by:** TST-6 (persistence across a stop and start, and survival of the closing time), with TST-7 for the concurrent deletion case.
- **Scope limit.** This is one ballot's persistence across a single stop and start. It is not a multi-process, failure-recovery or availability claim, which the requirements exclude (`docs/01-requirements.md` §4.3). No availability or uptime figure is claimed.

### NFR-4 — Personal-data minimality and masking
- **Derives from:** CR-12.
- **Target.** For each account the system holds exactly one name and one phone number as personal data; every interface that shows a phone number shows a masked phone number, and no interface shows the full phone number.
- **Evidenced by:** TST-32 (stored-record inspection) and TST-33 (interface masking check). The wider statement that no other stored record holds personal data is evidenced by the recorded inspection named in §7.2, not by a test.
- **Scope limit.** No claim is made about data the system does not hold.

### NFR-5 — Honest presentation of the phone-number step
- **Derives from:** CR-10 and the accepted limitation in `docs/01-requirements.md` §4.2.
- **Target.** No interface and no response claims that the phone number is verified, owned, confirmed or proven; the step is consistently described as a sign-in code check.
- **Evidenced by:** TST-28, a recorded audit of every message the interface shows and every response of the voter sign-in. The UX document's message table (`docs/06-ux-design.md`) must not introduce wording the audit would catch.
- **Scope limit.** This is honesty of presentation, not a security property; the phone is not verified and the system cannot make it so.

### 4.2 Items considered for a non-functional requirement and rejected

These were considered and are **not** non-functional requirements of this system. Each is recorded with the reason, so that a reader can see the absence is a result, not an omission.

| Item considered | Why it is not adopted as an NFR |
|---|---|
| Response time, latency, or throughput | The customer states no target, and inventing a number would fabricate a requirement. The confirmed out-of-scope list also excludes any load claim (`docs/01-requirements.md` §4.3). |
| Availability, uptime, or recovery | Explicitly excluded by the confirmed out-of-scope list (no multi-process or high-availability guarantee, no load or availability figure). Only `NFR-3`'s one-ballot durability is required, by CR-3. |
| Mobile-specific layout | Confirmed out of scope (`docs/01-requirements.md` §4.3); no claim of design for a particular screen size or device. |
| Localisation and multiple languages | Confirmed out of scope; the interface is English only. |
| Accessibility conformance (for example "meets WCAG") | The customer excludes the **claim**, not the measurement: no conformance claim may be made, and the design must measure and report what it does and does not meet (constraint C-2; `docs/01-requirements.md` §4.3). A conformance NFR would itself be the forbidden claim. |
| Interface simplicity and usability | CR-7 withdrew the interface-simplicity requirement; simplicity must not be used as an acceptance condition, a design constraint or a quality claim (`docs/01-requirements.md` §4.1). No usability target is stated. |
| Tamper-evident record of events | Confirmed out of scope (no tamper-evident record of events). The audit trail is a software-level record, not tamper-evident. |
| Cryptographic verifiability | Confirmed out of scope; trust is placed in the system's operator, and no voter can cryptographically verify a count. |
| Transport security, rate limiting, monitoring, backups | Confirmed out of scope: no operational hardening in the delivered code. |
| Multi-tenancy | Confirmed out of scope; one installation serves one voting context. |

---

## 5. Constraints

These are imposed from outside the team and are not design choices.

### C-1 — Text-message delivery: chosen service, documented use, test script before release, paid service only at release, project pays
**Source:** CR-10 conditions 1–5; journal entry 005 (D-SMS) and entry 006 (answer 2).
**Imposed on the delivery team.** The text-message delivery service is chosen by the delivery team and the delivery follows that service's own documentation. A test script that demonstrates delivery against that documentation is produced before release. The paid service is used at release and not before. The project pays for the paid delivery service at release.
**Evidence.** The test script is TST-26 (the offline contract check against the service's documented interface), with its recorded output in the round's evidence pack; the release exercise and the payment are recorded in the round report when release is reached.

### C-2 — Accessibility is measured and reported; no conformance claim may be made
**Source:** `docs/01-requirements.md` §4.3; journal entry 006, answer 6.
**Imposed on the design.** The design must measure the interface against named accessibility checks and report what it does and does not meet, including the failures. No document and no interface may claim conformance to an accessibility standard (for example "meets WCAG"). The exclusion is of a claim, not of a measurement.
**Evidence.** The UX artefact `docs/06-ux-design.md` carries the verification table: one row per check with the claim, the standard clause, the evidence and pass/partial/fail; a check that could not be verified is a fail, not a blank. This specification itself makes no accessibility claim.

### C-3 — The system is built on Node.js with the Express framework
**Source:** `CR-14`; journal entry 013.
**Imposed on the delivered system and its implementation.** The server is implemented on **Node.js** and uses **Express** as its HTTP framework. Express is a declared runtime dependency. The HTTP surface is served through Express, not through a hand-rolled framework beneath it. The system starts with a documented command and answers every documented operation. These are not implementation preferences to trade away: the customer requires them.
**Left to design, not to this constraint:** the Express major version and the middleware chosen are design matters and are answered in a decision record (`CR-14`, "Not decided here").
**Evidence.** TST-37, the platform conformance check: (a) starts the delivered system with the documented command and asserts it is running on Node.js; (b) asserts Express is declared as a runtime dependency; (c) asserts each documented operation is registered on an Express route and is answered through the Express application, and that no hand-rolled request-dispatch layer answers it instead; (d) exercises every operation documented in the interface reference (`docs/08-api.md`) and asserts each is answered. The check and its recorded output go in the round's evidence pack; the Express version and middleware are recorded in a design decision.

### C-4 — The architecture is chosen for a reason, recorded with a rejected alternative, and enforceable as a checkable boundary
**Source:** `CR-15`; journal entries 013 and 014.
**Imposed on the design and on the delivered system's structure.** The architecture is not left implicit. The delivered design record must:
1. **name the separation it uses;**
2. **state why that separation suits this problem;**
3. **record at least one rejected alternative and the reason it lost;**
4. **define at least one boundary that is a prohibition on a layer, expressed as a rule that can be checked.**

The pattern name is not mandated — MVC is **not** required (journal entry 014; the requirement was corrected from an MVC mandate the same day). What is required is that the boundary be *testable rather than described*: a boundary that cannot be checked does not meet `CR-15`.
**Evidence.** Both of the following, required together:
1. the architecture and decision records — `docs/04-architecture.md` and `decisions/ADR-n.md` (charter §4, A3) — containing (1), (2) and (3), and naming the boundary and the check that enforces (4);
2. TST-38, the boundary check: an executable check in the delivered tree that fails when the prohibited kind of work is performed at the boundary. It passes on the delivered build, and its checkability is demonstrated by a recorded negative run in which the prohibited condition is introduced and the check fails. If no such check can be produced, the boundary is a description, not an enforcement, and `CR-15` is not met.

### C-5 — No technology may be a requirement beyond the customer's platform constraint
**Source:** `docs/01-requirements.md` §1 (a requirement says what must be true), read with `CR-14`, `CR-15` and journal entries 013 and 014. *(This constraint was numbered C-3 in revision 1; it is renumbered here because the customer's `CR-14` now takes the C-3 slot. Its first revision-1 sentence, "the customer names no technology", is no longer true — reported as contradiction F-1 in §7.3.)*
**Imposed on this specification and the delivery team.** Outside C-3, technology is the delivery team's choice and is recorded as a design decision. No technology may appear in a functional requirement or an acceptance criterion, and no technology choice may be used as evidence that a behavioural requirement is met. The only technology the customer has made a requirement is the Node.js + Express platform (C-3); the only structural rule the customer has made a requirement is the architecture rule (C-4).
**Evidence.** A review of every functional and non-functional requirement and every acceptance criterion in this document finds no technology named outside C-3 and C-4; the design's technology choices appear in `decisions/ADR-n.md`, not in this document.

---

## 6. Out of scope

### 6.1 The one requirement the customer withdrew — CR-7, interface simplicity

The system is not required to have an interface that is as simple as possible. The requirement was withdrawn by the customer; it is not a requirement of record, it has no acceptance criterion, it is not built, and interface simplicity must not be used as an acceptance condition, a design constraint or a quality claim (`docs/01-requirements.md` §4.1). The withdrawal removes this requirement and nothing else.

### 6.2 The confirmed out-of-scope boundaries

Carried unchanged in meaning from `docs/01-requirements.md` §4.3, which the customer confirmed (journal entry 006, answer 6). The system is not required to provide:

| Boundary | What it means |
|---|---|
| ~~No self-registration~~ | **Withdrawn on 1 December 2026** by `CR-16`: a person creates their own account. The consequence is recorded under `CR-16`. |
| No identity proofing | The system cannot prove an account belongs to the person it names; one ballot is per account, not per person. |
| No mobile-specific layout | The system makes no claim that it is designed for a particular screen size or device. |
| No formal accessibility conformance claim | The system may not say it conforms to an accessibility standard. This excludes a claim, not a measurement: accessibility is measured and reported (constraint C-2). |
| No tamper-evident record of events | The record of events is not proof against someone with write access to the system changing it. |
| No cryptographic verifiability | No voter can cryptographically verify that a count is correct; trust is placed in the system's operator. |
| No paper-ballot path, presiding officer or auditor | The system is the only route to a ballot, and no independent auditor exists. |
| No account lifecycle | No password change, reset, unlock, deletion or permission change for accounts. |
| No multi-process or high-availability guarantee | No claim that the system keeps working across processes, failures or load; no load or availability figure may be claimed. |
| No multi-tenancy | One installation serves one voting context. |
| No localisation | The interface is in English only. |
| No operational hardening in the delivered code | No security deployment work (for example transport security, rate limiting, monitoring or backups) is part of the delivered system. |

**No other exclusion has been agreed.** Nothing outside this table and §6.1 is out of scope; a scope addition needs the contract's change procedure (`contract/02-contract-terms.md` §5).

### 6.3 Limitations the customer has accepted (these are not exclusions)

Recorded so that no requirement here is read as claiming more than the system gives (`docs/01-requirements.md` §4.2):

1. **The phone is not verified.** The sign-in code is shown on the screen until release; the system confirms that the correct sign-in code was typed back, not that the person owns the phone number. Anyone who can see the screen can complete the step, and a phone number that belongs to someone else, or to no working phone, can still be entered on an account.
2. **The system does not guarantee that each person casts at most one ballot.** It guarantees one ballot per account per voting form (CR-6) and one account per phone number (CR-12). A person who controls two phone numbers can hold two accounts and cast a ballot with each on the same voting form.
3. **Real delivery is not shown before release.** The test script demonstrates delivery against the chosen service's documentation; the demonstration itself uses simulated delivery. Real text-message delivery is exercised only at release (CR-10), where the project pays for it and a delivery failure is reported, recorded and can be re-issued.

### 6.4 Things the requirements do not require (not the same as out of scope)

The glossary distinguishes a thing that is **not required** from a thing that is **out of scope**: an out-of-scope item has a customer decision behind it, a not-required item needs none (`docs/00-glossary.md`). Two consequences for this specification:

- No operation that changes or removes an individual recorded ballot is required (CR-3 design matter). If the delivery team proposes one, it is a scope addition and a change under the contract, not a requirement.
- The requirements do not require the voter to receive proof that a ballot was recorded, and this specification does not invent one.

---

## 7. Traceability matrix

### 7.1 CR → FR → UC → TST

The chain is that of `process/00-charter.md` §5: `CR → FR → UC → ADR → TST`. The ADR column is not filled in this document because design decisions do not exist yet; `dg-design` fills it, and the traceability matrix in `docs/09-verification.md` records the tests as they are implemented. Every **behavioural** requirement row below names at least one use case and at least one test. `CR-14` and `CR-15` take the **constraint branch** — `CR → constraint → test` — because a platform or architecture requirement has no user-visible behaviour to model; their rows name the constraint and the evidence instead. Gaps are in §7.2, stated, not omitted.

| CR | Functional requirements | Use cases | Test ids | Gaps / notes |
|---|---|---|---|---|
| CR-1 | FR-1 | UC-2, UC-3, UC-9 | TST-1 | — |
| CR-2 | FR-2, FR-3, FR-4 | UC-9, UC-10 | TST-2, TST-3, TST-4 | — |
| CR-3 | FR-5, FR-6, FR-7 | UC-6, UC-10, UC-11, UC-12 | TST-5, TST-6, TST-7 | FR-7 is the concurrent cast/delete case; the design must make both operations safe against each other. |
| CR-4 | FR-8, FR-9, FR-10, FR-11, FR-12, FR-13, FR-14 | UC-1, UC-2, UC-3, UC-4, UC-5, UC-6 | TST-8, TST-9, TST-10, TST-11, TST-12, TST-13, TST-14 | — |
| CR-5 | FR-15, FR-16, FR-17 | UC-9, UC-10 | TST-15, TST-16, TST-17 | The tests need a way to give a voting form a known opening time and closing time, and control of the system's notion of the current time (§7.2). |
| CR-6 | FR-18, FR-19 | UC-10 | TST-18, TST-19 | **TST-19 is mandatory** (concurrency refusal): CR-13 records that the duplicate guard rests on one step and must be tested directly. |
| CR-7 | — (withdrawn) | — | — | **Gap by design:** the withdrawal has no FR, no UC and no test; it is not a requirement of record. |
| CR-8 | FR-20 (with FR-12 for the refusal after closing) | UC-4, UC-5 | TST-20 (with TST-12) | — |
| CR-9 | FR-21, FR-22 | UC-4, UC-5, UC-10 | TST-21, TST-22 | — |
| CR-10 | FR-23, FR-24, FR-25, FR-26, FR-27, FR-28 | UC-8, UC-10, UC-13 | TST-23, TST-24, TST-25, TST-26, TST-27, TST-28 | FR-26's real handset leg is not evidenced by a test in the delivered suite (§7.2); TST-27 needs a deterministic delivery-failure arrangement (§7.2). |
| CR-11 | FR-29, FR-30 | UC-11, UC-12 | TST-29, TST-30 | The live/final count is the per-option count of recorded ballots, per the reading recorded in CR-11. |
| CR-12 | FR-31, FR-32, FR-33, FR-34 | UC-7, UC-8 | TST-31, TST-32, TST-33; **FR-34 untested** | FR-34 is inspection-only (§7.2); FR-32's wider negative is inspection-evidenced (§7.2); the sign-in identification reading is settled (journal entries 009 and 010; §7.3 G-1). |
| CR-13 | FR-35, FR-36 | UC-10 | TST-35, TST-36, with TST-19 shared | The correlation test's limit is recorded (§7.2); the design decision required by CR-13 (`decisions/ADR-n.md`) must record the alternative and the reversal condition. |
| CR-14 | — `CR-14` is a platform constraint, not a functional requirement; it is carried by **C-3**. No FR is invented for it. | — No use case: the platform is not a user-visible behaviour. | TST-37 (platform conformance check) | Evidence is defined in C-3: Node.js runtime, Express declared as a runtime dependency and used for the HTTP surface, documented start command, every documented operation answered. |
| CR-15 | — `CR-15` is an architecture constraint, not a functional requirement; it is carried by **C-4**. No FR is invented for it. | — No use case: the architecture is not a user-visible behaviour. | TST-38 (boundary check), with the architecture and decision records as the other half of the evidence | Evidence is defined in C-4: the separation, the reason, at least one rejected alternative with its reason, and a boundary expressed as an executable check that fails when the boundary is broken. The pattern name is **not** mandated (journal entry 014). |

**Coverage prepared for M4 and D1.** All **14 of 14** requirements of record have named evidence in this document: 12 behavioural requirements through `FR → UC → TST` chains, and `CR-14` / `CR-15` through constraints C-3 / C-4 to TST-37 / TST-38. 35 of 36 functional requirements carry a test id, and 1 is recorded `untested` in §7.2. `M4` and `D1` become measurable when `dv-verify` implements the tests; this document supplies the chain, not the measurement.

### 7.2 Not evidenced by a test (the honest gap list)

The contract's evidence standard accepts a test, a screenshot that shows the claimed state, or a recorded command transcript, and requires a requirement with no test to be listed, not omitted (`contract/02-contract-terms.md` §4.2). This is that list for this specification.

| # | What is not evidenced by a test | Why | What evidence is used instead |
|---|---|---|---|
| NE-1 | **FR-34** — the phone number is used only inside the sign-in step (identification and delivery of the sign-in code) | A negative over every use the system makes of a value cannot be established by a test: a passing test shows the uses it checked, not that no other use exists. The requirement's own check is an inspection. | A recorded inspection of every use of the phone number (the CR-12 (f) check), performed as a recorded command or a documented code review and cited in the round's evidence pack. No test id is claimed. |
| NE-2 | **FR-26** — a real text message is received at a real handset at release | No real message may be sent before release (CR-10), and the delivered automated suite runs before release. The test can show the release configuration hands the sign-in code to the real delivery service and hides it on screen, and that the request matches the provider's documentation; it cannot show a handset receiving a message. | TST-26 for the release configuration and the documented request; the first real delivery is exercised at release and recorded in the round report. The limitation is the customer's accepted limitation (§6.3). |
| NE-3 | **FR-32** — no other stored record holds personal data beyond the name and one phone number | The automated test can assert the account record's fields; the global negative over every record type is an inspection. | TST-32 for the account record; a recorded inspection of the stored record types for the wider claim. |
| NE-4 | **FR-36 AC-36.2** — no inference channel pairs a ballot with an account | The correlation check tests the stored values the test can enumerate (shared values, derivations, sequence and time values). It cannot prove that no inference channel exists outside that check, for example from storage order or timing that the test cannot observe. | TST-36 performs the correlation check and fails on any pairing it finds. The strength required is ruled (journal entry 009: the strict reading, accepted), so the limit is a limit of the test, not an open question. |
| NE-5 | **FR-28** — no interface claims the phone is verified | The audit tests the text the system can produce; a claim in content the system does not generate is outside the test's reach. The system's interface text is bounded by the delivered interface, so the audit's reach covers every message the system defines. | TST-28 audits every message and response the interface defines. If the UX design later adds a message, it must be added to the audit. |

**Test arrangements the tests above need from the design.** These are dependencies, not gaps; if the design cannot provide one, the affected criteria become untested and must be reported as such.

- controlling the system's notion of the current time, for the countdown, opening-time and closing-time criteria (TST-15, TST-16, TST-17, TST-20, TST-21, TST-22);
- a way to give a voting form a known opening time and closing time in a test (TST-15, TST-16, TST-17, TST-20, TST-21);
- a way to make sign-in code delivery fail deterministically (TST-27);
- issuing ballot attempts at the same moment and a way to delete a voting form at the same moment as a cast (TST-7, TST-19);
- a stop and start of the system with its stored records preserved (TST-6).

These are escalated to `dg-design` (§7.3).

### 7.3 Gaps, rulings and defects

**Ambiguities in the frozen requirements — current status.** This specification reported its gaps instead of resolving them; their status after journal entries 009, 010, 013 and 014 is recorded here so that the design group does not re-escalate what is settled.

**Ruled.** G-1 and G-2 are settled and are reflected in `FR-23`, `FR-34`, `FR-36`, UC-8, §1.4 and §7.2 above.

- **G-1 — How a voter identifies their account at sign-in (RULED).** CR-10 requires a sign-in code generated "for the phone number of their account", and CR-12 limits the phone number to delivering the sign-in code, so the requirements did not say what the voter presents to start sign-in. **Journal entry 009 rules that the voter types the phone number of their account**; journal entry 010 accepts that as the reading of `FR-34` — the number identifies the account *within the sign-in step*, while `FR-34` constrains what the number may be used for elsewhere. It is recorded as a team proposal within the contract's proposal list, so the customer may refuse it at a gate. `FR-23`, `FR-24`, `FR-34` and UC-8 reflect the ruling.
- **G-2 — How strong is "cannot be worked out which account cast which ballot" (CR-13)? (RULED).** CR-13 forbids the ballot carrying account-identifying values and forbids the record of which accounts cast a ballot from showing which ballot; it does not state whether timing or storage order is covered. **Journal entry 009 rules the strict reading accepted:** neither the stored values nor their order or timing may correlate the two records, and the CR-13 decision record must state how that is achieved and must carry a test. `FR-36` and NFR-2 reflect the ruling.

**Design matters, not customer questions.** Journal entry 009 rules that the remaining gaps below are design matters for the design group, not questions for the customer. The round-1 design answers were withdrawn with round 1 (journal entry 013), so the new design decides each again and records it in a decision record. They are kept below unchanged so that the design does not miss one.
- **G-3 — What the interface shows after the closing time is not stated.** CR-5 says the countdown reads zero at the closing time. It does not say whether the interface then shows a closed phase, keeps a zero, or something else. This specification fixes only that no positive time remaining is shown after the closing time (`FR-16` AC-16.4) and leaves the rest to design.
- **G-4 — To whom is a delivery failure reported?** CR-10 says "an error the system reports", that the event is recorded, and that the administrator can re-issue. It does not say whether the voter sees the error, the administrator sees it, or both. This specification requires that the voter is not silently blocked (`FR-27` AC-27.1) and that the administrator can act; the interface detail is left to design and UX.
- **G-5 — Must the countdown update without the voter reloading the interface?** CR-5 says the countdown "changes as time passes rather than showing a fixed date or time". This specification requires the value shown to be the remaining time at the moment it is shown (`FR-16`) and leaves refresh cadence to design.
- **G-6 — What closing time values may the administrator set?** CR-8 allows a change while the voting form has not closed; it does not say whether a closing time in the past, or earlier than the opening time, is allowed or must be refused. This specification does not invent a rule; the acceptance criteria test granted changes only.
- **G-7 — May a voting form be created with no options?** The requirements state no minimum number of options and say a voting form with one option is not forbidden (CR-2 design matter). Whether zero options is permitted, and whether creation must accept options at all, is not stated. This specification invents no minimum and no requirement on creation input.
- **G-8 — May an administrator also hold a voter account and cast a ballot?** The requirements create two actors and require a completed voter sign-in on an account to cast a ballot, but do not say whether a person may be both an administrator and a voter. This specification neither requires nor forbids it; a ballot still requires a completed voter sign-in on an account (`FR-25`).
- **G-9 — Live count requested while the voting form is not open.** CR-11 defines the live count while voting is in progress. The behaviour of a live-count request before opening or after closing is not stated. This specification leaves it to design; the use case states it as an alternate, not a refusal.
- **G-10 — May opening and closing times be shown as fixed timestamps before the opening time?** CR-5 says the interface states the phase and shows no countdown before opening; it does not say whether a fixed time may be displayed. This specification requires only that no countdown value is shown (`FR-15`).
- **G-11 — Need account names be unique?** CR-12 requires one account per phone number; it states no uniqueness rule for names. This specification invents none; the design must not add one as if it were a requirement (it may be a proposal).

**To `dg-design` — requirements that shape the design or that the design must make testable.**

- **ES-1 — The duplicate guard is one step deep (CR-13's recorded cost).** The single-ballot rule must survive simultaneous attempts (`FR-19`, NFR-1), and the recorded ballot must carry no account-identifying value (`FR-35`). The design must record the decision, the alternative, the reason, the cost and the checkable reversal condition in `decisions/ADR-n.md`, as CR-13 requires, before the design is accepted.
- **ES-2 — Five test arrangements must exist in the design** (listed in §7.2). Without them the affected acceptance criteria cannot be evidenced; a criterion that cannot be evidenced at test time must be reported as untested, not hidden.
- **ES-3 — The deletion and ballot-cast operations must be safe against each other** (`FR-7`): an accepted ballot must never be lost to a concurrent deletion. This is a second integrity point, in addition to the duplicate guard, implied by CR-3 and CR-4.
- **ES-4 — The record of which accounts cast a ballot and the recorded ballots must not be correlatable** as required by FR-36; how is a design matter, but the correlation limit means the design cannot store the pairing and must not create a value that pairs them.
- **ES-5 — The phone number's uses must be enumerated** for the FR-34 inspection, because that requirement is evidenced only by inspection.
- **ES-6 — The design must not add customer-visible behaviour** to satisfy a test arrangement: a test-only hook or a configuration for release is a design decision, but a new customer-visible capability needs the contract's change procedure.
- **ES-7 — The two platform constraints must be built into the delivered evidence.** C-3 requires Express to be the HTTP surface (not a hand-rolled dispatch layer beneath it), so the design must not add a second routing layer and TST-37 must be able to show which surface answers every documented operation. C-4 requires the design to name the boundary and to provide an executable check that fails when the boundary is broken (TST-38); a boundary that exists only in prose does not meet `CR-15`. The three-iteration design floor in journal entry 014 is a process rule for the design phase, not a requirement of record; it is followed outside this document.

**Contradictions found between revision 2's constraints and revision 1 of this specification.** Reported as findings, not corrected silently: the corrections are visible in this revision (see the revision note after the header table), and none of them changes a behavioural requirement. Three were found: F-1 and F-2 in the technology framing, and F-3 in the non-functional section.

- **F-1 — the old C-3 contradicted `CR-14`.** Revision 1 carried `C-3 — No technology may be a requirement`, whose first sentence was "The customer names no technology." `CR-14` now requires Node.js and Express, so that sentence was false and the constraint, read literally, would have failed a compliant build. **Corrected:** the platform requirement is now C-3; the rule that no technology is a requirement beyond the customer's platform is renumbered C-5 and restated. No functional requirement was affected.
- **F-2 — the document's framing claimed it names no technology.** §1.1 ("it names no technology and chooses no mechanism"), §1.4 (whose deployment bullet made no exception for the required platform) and §1.5 ("It contains no technology") contradicted `CR-14` in the same way. **Corrected:** the functional requirements still name no technology, while the customer's platform and architecture requirements are recorded as constraints C-3 and C-4; §1.1, §1.4 and §1.5 now say so. No functional requirement, non-functional requirement or acceptance criterion was affected.
- **F-3 — the NFR section claimed the requirements state no non-functional targets.** `CR-15` is a non-functional requirement: it imposes a structural quality rule on the delivered architecture. §4's opening sentence said the frozen requirements state no separate non-functional targets, which is no longer accurate. **Corrected:** §4 now distinguishes a *measured* non-functional target from `CR-15`'s structural rule, and records why the rule is carried as constraint C-4 (the customer specified it as a structural requirement with its own evidence, not a numeric target). No NFR was added, removed or renumbered; NFR-1 … NFR-5 are unchanged.

**Checked against the new constraints.** All **36 functional requirements**, all **73 acceptance criteria** and all **5 non-functional requirements** were checked against C-3 and C-4. None assumes a single process with no framework, a particular layering, or an operation shape that Express would not produce: the requirements describe observable behaviour — sign-in, ballots, counts, refusals, stored records — and the two new constraints change how that behaviour is delivered and checked, not what it is. No requirement-level contradiction was found; the contradictions were F-1, F-2 and F-3 in the document's own framing.

**Cross-document defects.** Reported to the project manager and `ca`; none is edited here because none is this document's to change.

- **X-1 (FIXED, journal entry 009) — the charter's traceability scheme named the wrong file for use cases.** `process/00-charter.md` §5 said `docs/02-use-cases.md`; it now names `docs/03-use-cases.md`, and the artefact table names `docs/02-specification.md` and `docs/03-use-cases.md`.
- **X-2 (FIXED, journal entry 009) — the charter's artefact paths collided with the design group's paths.** Charter §4 now names `docs/04-architecture.md`, `docs/05-data-model.md`, `docs/06-ux-design.md` and the later files, matching the role prompts.
- **X-3 (PARTIALLY FIXED, journal entry 009) — the design prompt still carries two-option residue.** `process/prompts/dg-design.md` now has a "single-option rule" section, but still says "see the two-option rule below" (Must never), "the two-option rule and its three anti-theatre rules" (Read before starting, item 1) and asks in Report back "how many ADRs followed the two-option rule". Journal entry 009 says the stale instruction was removed; it was not removed in all places. Reported to the project manager.
- **X-4 (NEW, revision 2) — requirements v4 is internally inconsistent in seven places.** (a) §1 "What this document is not" still says it "names no technology", while `CR-14` names Node.js and Express; (b) §2 "Numbering" still says `CR-1` … `CR-13` and "Twelve are requirements of record (`M1 = 12`)"; (c) §2 "Decisions" still says "none of them is a change to a written specification (M3 = 0)"; (d) §5 still ends "M3 currently = 0"; (e) the closing paragraph still says the customer fixed "an MVC separation that can be checked", contradicting `CR-15` as corrected by journal entry 014; (f) the Source row still cites journal entries 005 and 006 only, and the count note cites ca log entry 004, which records v3 (M1 = 12, M2 = 12) and not v4 (M1 = 14, M2 = 14); (g) `CR-14` and `CR-15` do not follow the document's stated four-part layout — they use "**Acceptance criterion.**" instead of "**How we will check it works.**" — so the counting method used for earlier versions returns 12, not 14, unless both headings are counted (12 + 2 = 14). The frozen requirements are the customer's record and are not edited by this document; reported to `ca`.
- **X-5 (NEW, revision 2) — the contract record is not realigned to requirements v4.** `contract/02-contract-terms.md` still states requirements v3, `M1 = 12`, `M2 = 12`, `M3 = 0`, and its §3 scope table has no `CR-14` or `CR-15` row; `contract/01-specification-negotiation.md` is likewise. The contract's acceptance procedure therefore does not yet cover the two requirements the customer added, although the contract's own §5 change procedure is the route that recorded them. Reported to the project manager and `ca`.
- **X-6 (NEW, revision 2) — the glossary is not updated to requirements v4.** `docs/00-glossary.md` is v4, says it is aligned with requirements v3, and its rule 5 states "Requirements name no technology", which `CR-14` now contradicts. It has no term for the architecture requirement or for the platform requirement. The glossary is `ca`'s artefact; reported, not edited.
- **X-7 (NEW, revision 2) — the design prompt was not updated for the two new requirements.** `process/prompts/dg-design.md` says technology choices are the design group's "subject to the charter's constraint that the customer approves the consequences, not the product names", but `CR-14` fixes the product names (Node.js, Express); it nowhere states the `CR-15` obligations (a named separation, the reason it suits the problem, a recorded rejected alternative, and a checkable boundary), and it does not point at the three-iteration floor of journal entry 014. The design stage starts from that prompt, so the prompt is where the new requirements must appear first. Reported to the project manager.
- **X-8 (NEW, revision 2) — the charter's A1 gate conflicts with a customer requirement.** Charter §4's A1 gate reads "every requirement testable; no solution pre-defined", but `CR-14` deliberately pre-defines the platform as a customer requirement. The gate should distinguish "the team may not pre-define a solution" from "the customer may require a platform"; as written, a requirements record containing `CR-14` would be failed by the gate. Reported to the project manager. The requirements are the customer's and are frozen; the gate wording is what needs correcting.

---

**End of the specification.** The requirements it derives from are frozen in `docs/01-requirements.md`. The gaps, conflicts and cross-document defects in §7.3 are reported to the project manager and `ca`; they are not resolved here.
