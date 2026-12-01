# 03 — Use cases

| | |
|---|---|
| Document | A2 — the use case model, companion to `docs/02-specification.md` |
| Version | 2.0 — revision 2: revalidated against requirements v4 (`CR-14`, `CR-15`; journal entries 013 and 014). The 13 use cases are unchanged in number and in flow; UC-8 now records the journal-009 ruling on how the voter identifies the account. The revalidation is in §7. |
| Status | **For design, implementation and verification.** Revision 2; derived from `docs/01-requirements.md` **v4** (frozen) through the functional requirements in `docs/02-specification.md` v2. This document adds no customer-visible scope. |
| Prepared by | `dg-req`, requirements engineer, design group |
| Prepared for | `dg-design` (design), `dg-ux` (interface flows), `dv-impl` (implementation), `dv-verify` (exception paths and their refusal codes) |
| Input | `docs/02-specification.md` v2 (§3 functional requirements, §3.0 refusal codes, §5 constraints C-3 and C-4, §7.1 traceability); `docs/01-requirements.md` v4 (frozen, `M1 = 14`, `M2 = 14`, `M3 = 2`); `docs/00-glossary.md` v4; `process/01-journal.md` entries 005–014 |
| Date | 30 November 2026 |
| Counts | **13 use cases** (`UC-1` … `UC-13`), unchanged in number and flow by revision 2. Every use case states its primary actor, trigger, preconditions, a numbered main success scenario, alternate and exception flows carrying the exact refusal codes where the system refuses, and postconditions. **4 include/extend relationships**, each with the reason it exists. `CR-14` and `CR-15` add **no use case and no actor**: they constrain how the system is built and checked, not what a user does (§7). §6 is the figure brief for the use case diagram; the diagram itself is not drawn here. |
| Refusal codes | The exact codes are defined once, in `docs/02-specification.md` §3.0, and used here unchanged. A refusal flow names its code verbatim; an alternate flow that refuses nothing says so. |
| Vocabulary | `docs/00-glossary.md`. A product term used here and not defined there is a defect in this document. |

**Revision 2 (30 November 2026) — revalidation, not a rewrite.** The customer voided round 1 and added `CR-14` (Node.js with the Express framework) and `CR-15` (an architecture chosen, recorded and checkable) to the requirements (journal entries 013 and 014). `docs/02-specification.md` carries them as constraints C-3 and C-4. This document was revalidated against those requirements: **all 13 use cases still hold**, none is added, removed or renumbered, and the only text changed is UC-8's identification step, which records the journal-009 ruling that predates and is independent of the two new requirements. §7 records the judgement and the basis for it.

---

## 1. Purpose and scope

This document shows how the functional requirements in `docs/02-specification.md` are **used**: by whom, on what trigger, in what order of steps, and what happens when the use is refused or goes another way. It is the model `dg-ux` designs the interface flows from and `dv-verify` reads for the exception paths and their exact refusal codes (the codes are the ones the tests assert).

Each use case names the functional requirements it realises, so the chain is `CR → FR → UC → TST` as `docs/02-specification.md` §7.1 records it. This document does not decide screens, layout, wording or technology; those belong to `dg-ux` and `dg-design`. Where the requirements leave a choice to design, or where a gap in the requirements was found, the use case names it and points to `docs/02-specification.md` §7.3; it does not quietly settle it.

**Two actors only.** The requirements state two actors and allow no others (`docs/01-requirements.md` §3; `docs/02-specification.md` §2). There is no auditor, presiding officer, observer or audience for a live count. A request that a voter or administrator makes while not signed in is a refusal in the flow that guards it, not a third actor. `CR-14` and `CR-15` add no actor and no use case; they are platform and architecture constraints on how the system is built and checked (§7).

---

## 2. Actors and goals

| Actor | Goals they pursue | Use cases |
|---|---|---|
| **Administrator** | Become entitled to administrator operations; create, view, change and delete voting forms within the agreed protections; change a voting form's closing time while it has not closed; see a voting form's live count while it is open; create voter accounts with a name and one phone number; re-issue a sign-in code after a delivery failure; see a final count after a voting form closes (as any signed-in account). | UC-1, UC-2, UC-3, UC-4, UC-5, UC-6, UC-7, UC-11, UC-12, UC-13 |
| **Voter** | Sign in to their account with the sign-in code; view a voting form's options, phase and countdown; cast at most one ballot per voting form for exactly one option; see a final count after a voting form closes. | UC-8, UC-9, UC-10, UC-12 |

**Notes on the actor table.**

1. **The account is the unit of the single-ballot rule.** The guarantees are one ballot per account per voting form (`FR-18`, `FR-19`) and one account per phone number (`FR-31`). The system does not guarantee that each person casts at most one ballot (`docs/01-requirements.md` §4.2).
2. **UC-12 has two associations.** "Any signed-in account" means a Voter or an Administrator; either may view the final count after a voting form closes (`FR-30`, CR-11).
3. **The phone is not verified.** The voter sign-in flow (UC-8) confirms the sign-in code, not ownership of the phone number, and no interface may claim otherwise (`FR-28`).
4. **Role overlap is not stated by the requirements.** A ballot requires a completed voter sign-in on an account (`FR-25`); the requirements do not say whether an administrator may also hold a voter account (gap G-8 in `docs/02-specification.md` §7.3). This document neither requires nor forbids it.

---

## 3. Use case catalogue

| Use case | Name | Primary actor | Functional requirements realised |
|---|---|---|---|
| UC-1 | Administrator signs in as administrator | Administrator | FR-8 (and the entitlement behind FR-14) |
| UC-2 | Administrator creates a voting form | Administrator | FR-1, FR-9 (refusal: FR-14) |
| UC-3 | Administrator views voting forms | Administrator | FR-1, FR-9 |
| UC-4 | Administrator changes a voting form | Administrator | FR-10 (refusals: FR-11, FR-12, FR-14; extended by UC-5) |
| UC-5 | Administrator changes the countdown (extends UC-4) | Administrator | FR-20 (refusals: FR-12, FR-14, FR-22) |
| UC-6 | Administrator deletes a voting form | Administrator | FR-13, FR-7 (refusal: FR-14) |
| UC-7 | A voter creates their own account | Voter | FR-31, FR-32, FR-33 |
| UC-8 | Voter signs in | Voter | FR-23, FR-24, FR-26, FR-27, FR-28, FR-33, FR-34 (extended by UC-13) |
| UC-9 | View a voting form's options, phase and countdown | Voter | FR-2, FR-15, FR-16 |
| UC-10 | Cast a ballot | Voter | FR-3, FR-4, FR-5, FR-6, FR-7, FR-17, FR-18, FR-19, FR-21, FR-25, FR-35, FR-36 (includes UC-9) |
| UC-11 | View the live count (extends UC-3) | Administrator | FR-5, FR-29 |
| UC-12 | View the final count | Voter or Administrator | FR-5, FR-30 |
| UC-13 | Administrator re-issues a sign-in code after a delivery failure (extends UC-8) | Administrator | FR-27 |

---

## 4. Use cases

### UC-1 — Administrator signs in as administrator

| Field | Value |
|---|---|
| Primary actor | Administrator |
| Supporting actor | None |
| Trigger | The person needs an administrator-only operation and is not yet signed in as administrator. |
| Preconditions | An administrator identity exists (how it is created is a design matter, CR-4). |
| Requirements realised | FR-8; the entitlement that FR-14 refuses to anyone without it. |
| Related use cases | None. |
| Postconditions | **Success:** the person is signed in as administrator and administrator-only operations are available to them. **Failure:** no administrator entitlement is granted; no system state changes. |

**Main success scenario.**

1. The person starts administrator sign-in.
2. The person presents their administrator credentials. The shape of this step — a separate administrator-only sign-in or one sign-in that recognises administrators — is a design matter (CR-4).
3. The system accepts the credentials and completes the sign-in.
4. The person is signed in as administrator; the administrator-only operations in this document are available to them.

**Alternate flows.**

- **A1 — already signed in.** The person is already signed in as administrator. The use case ends without a new sign-in; no refusal code is returned. *(FR-8)*

**Exception flows.**

- **E1 — the credentials are not valid.** The system does not complete the sign-in, grants no administrator entitlement, and returns exactly **`wrong_credentials`**. The use case ends in failure. *(FR-8)*
- **E2 — an administrator-only operation is attempted without a completed administrator sign-in.** The system refuses that later request with exactly **`not_administrator`**; see the use cases that guard the operation (UC-2, UC-4, UC-5, UC-6, UC-7, UC-11, UC-13). *(FR-14)*

**Notes.** How the first administrator's identity is created, and whether there is one administrator or several, are design matters (CR-4; `contract/01-specification-negotiation.md` §3 items 1 and 2). `wrong_credentials` is fixed in `docs/02-specification.md` §3.0 so that this flow and its test can name the refusal.

---

### UC-2 — Administrator creates a voting form

| Field | Value |
|---|---|
| Primary actor | Administrator |
| Supporting actor | None |
| Trigger | A new decision to be taken needs its own voting form. |
| Preconditions | The person is signed in as administrator (UC-1). |
| Requirements realised | FR-1, FR-9; refusal: FR-14. |
| Related use cases | None. |
| Postconditions | **Success:** the voting form exists and can be viewed; no other voting form is replaced, hidden or changed. **Failure:** no voting form is created; nothing changes. |

**Main success scenario.**

1. The administrator selects the action that creates a voting form.
2. The system presents the creation action. Which details are supplied here (for example a name, options, an opening time) is a design matter (FR-9).
3. The administrator supplies the creation details the design defines.
4. The system creates the voting form.
5. The voting form exists and can be viewed, and no other voting form has been replaced, hidden or changed.

**Alternate flows.**

- **A1 — a second voting form is created.** The administrator repeats the scenario. Both voting forms now exist at the same time, each viewable on its own; no refusal code is returned. *(FR-1)*

**Exception flows.**

- **E1 — the person is not signed in as administrator.** The system refuses the request with exactly **`not_administrator`** and creates no voting form. *(FR-14)*

**Notes.** The requirements set no maximum number of voting forms and no minimum number of options; this document invents neither (gap G-7 in `docs/02-specification.md` §7.3 for the zero-option question).

---

### UC-3 — Administrator views voting forms

| Field | Value |
|---|---|
| Primary actor | Administrator |
| Supporting actor | None |
| Trigger | The administrator needs to see a voting form's configuration and state. |
| Preconditions | The person is signed in as administrator (UC-1). |
| Requirements realised | FR-1, FR-9. |
| Related use cases | **Extended by UC-11** (the live count). |
| Postconditions | **Success:** the selected voting form is presented with its own options, opening time and closing time. **Failure:** nothing is changed; a missing reference is refused. |

**Main success scenario.**

1. The administrator selects one of the voting forms.
2. The system presents that voting form with its own options, its own opening time and its own closing time.
3. The administrator may view another voting form on its own; the first is neither replaced nor hidden.

**Alternate flows.**

- **A1 — several voting forms exist.** Viewing one voting form does not replace, hide or change another; no refusal code is returned. *(FR-1)*
- **A2 — the viewed voting form is open.** UC-11 is inserted as an extension: the system also presents the live count. See UC-11 for its own flows and refusals.

**Exception flows.**

- **E1 — the voting form does not exist.** The system refuses the request with exactly **`form_not_found`**. *(FR-9)*

**Notes.** Viewing a voting form is not restricted to the administrator by the requirements; UC-9 is the voter's own view. Whether a voter may view a voting form that is not open is not stated, and the specification's FR-2 acceptance criterion uses an open voting form (see `docs/02-specification.md` §7.3).

---

### UC-4 — Administrator changes a voting form

| Field | Value |
|---|---|
| Primary actor | Administrator |
| Supporting actor | None |
| Trigger | A voting form needs changing: its options before it opens, or its closing time while it has not closed (the latter through UC-5). |
| Preconditions | The person is signed in as administrator (UC-1); the voting form exists and has not closed. |
| Requirements realised | FR-10; refusals: FR-11, FR-12, FR-14; FR-20 arrives through the extending use case UC-5; FR-22 is evidenced by the refusal of every change on a closed voting form. |
| Related use cases | **Extended by UC-5** (change of the closing time). |
| Postconditions | **Success:** the change is shown on the voting form. **Failure:** the voting form is unchanged. |

**Main success scenario.**

1. The administrator selects a voting form that has not closed.
2. The administrator selects the change to make. The change operations the specification defines are a change of options and a change of closing time; which interface actions expose them is a design matter.
3. The system checks the protection that applies: if the change is to options, the voting form must not have opened; if the change is to the closing time, UC-5 is inserted here as an extension.
4. The system applies the change.
5. The voting form presents the changed details.

**Alternate flows.**

- **A1 — change of options before opening.** The change is applied and the voting form presents the changed options; no refusal code is returned. *(FR-10)*
- **A2 — change of the closing time.** UC-5 is inserted at step 3; see UC-5 for its flows and refusals. *(FR-20)*

**Exception flows.**

- **E1 — the voting form has closed.** The system refuses the change with exactly **`form_closed`**, the voting form is unchanged, and it still accepts no ballots (a closed voting form cannot be reopened; FR-22). *(FR-12, FR-22)*
- **E2 — the voting form has opened and the change is to its options.** The system refuses the change with exactly **`options_frozen`**; the options are unchanged. *(FR-11)*
- **E3 — the person is not signed in as administrator.** The system refuses the request with exactly **`not_administrator`**; the voting form is unchanged. *(FR-14)*
- **E4 — the voting form does not exist.** The system refuses the request with exactly **`form_not_found`**; nothing changes. *(FR-9 reference; FR-14 guard)*

**Notes.** Which other details of a voting form the design lets the administrator change (for example its name) is a design matter; the requirements fix only that options are free to change before opening (FR-10) and that the closing time can change while the voting form has not closed (FR-20). A closed voting form cannot be reopened for voting: every change attempt is refused with `form_closed` (FR-22).

---

### UC-5 — Administrator changes the countdown (extends UC-4)

| Field | Value |
|---|---|
| Primary actor | Administrator |
| Supporting actor | None |
| Trigger | The closing time of a voting form needs to change while the voting form has not closed. |
| Preconditions | The person is signed in as administrator (UC-1); the voting form exists and has not closed. |
| Requirements realised | FR-20; refusals: FR-12, FR-14; FR-22 (a closed voting form cannot be reopened this way). |
| Related use cases | **Extends UC-4**, extension point: UC-4 step 3, condition: the change is a change of the closing time. |
| Postconditions | **Success:** the countdown targets the changed closing time, and the system stops accepting ballots when the changed closing time arrives. **Failure:** the closing time is unchanged. |

**Main success scenario.**

1. The administrator selects the change of closing time.
2. The administrator supplies the new closing time.
3. The system checks that the voting form has not closed.
4. The system applies the new closing time.
5. The interface shows the time remaining to the changed closing time; a ballot cast before it is accepted, and a ballot cast at or after it is refused with `form_closed` (UC-10 E4).

**Alternate flows.**

- **A1 — the change is accepted.** The countdown and the moment at which the voting form stops accepting ballots both follow the changed closing time; no refusal code is returned. *(FR-20)*
- **A2 — the new closing time is a value the requirements do not constrain** (for example an instant that has already passed, or one earlier than the opening time). The requirements state no rule and no refusal for this, so no refusal code is defined; the consequences are reported as gap G-6 in `docs/02-specification.md` §7.3 and are not settled here.

**Exception flows.**

- **E1 — the voting form has already closed.** The system refuses the change with exactly **`form_closed`**; the closing time is unchanged and the voting form still accepts no ballots (it cannot be reopened; FR-22). *(FR-12, FR-22)*
- **E2 — the person is not signed in as administrator.** The system refuses the request with exactly **`not_administrator`**; the closing time is unchanged. *(FR-14)*
- **E3 — the voting form does not exist.** The system refuses the request with exactly **`form_not_found`**. *(FR-9 reference; FR-14 guard)*

**Notes.** How the opening time is set and changed is a design matter (CR-5; `contract/01-specification-negotiation.md` §3 item 4). The countdown has a single target, the closing time; before the opening time there is no countdown (FR-15, FR-16).

---

### UC-6 — Administrator deletes a voting form

| Field | Value |
|---|---|
| Primary actor | Administrator |
| Supporting actor | None |
| Trigger | A voting form is no longer needed and holds no recorded ballots. |
| Preconditions | The person is signed in as administrator (UC-1); the voting form exists. |
| Requirements realised | FR-13, FR-7; refusal: FR-14. |
| Related use cases | None. |
| Postconditions | **Success:** the voting form no longer exists; no other voting form or recorded ballot changes. **Failure:** the voting form and every recorded ballot it holds remain. |

**Main success scenario.**

1. The administrator selects a voting form known to hold no recorded ballots.
2. The administrator requests its deletion.
3. The system checks that the voting form holds no recorded ballots.
4. The system deletes the voting form.
5. The voting form no longer exists (a later view is refused with `form_not_found`), and no other voting form or recorded ballot has changed.

**Alternate flows.**

- **A1 — a ballot is cast at the same moment as the deletion.** The requirement is that an accepted ballot is never lost (FR-7). The outcome is one of: the ballot is recorded and the deletion is refused with exactly **`form_has_ballots`**, or the deletion succeeds and the ballot is refused with exactly **`form_not_found`**. In neither outcome is a ballot accepted and then absent. *(FR-7)*

**Exception flows.**

- **E1 — the voting form holds recorded ballots.** The system refuses the deletion with exactly **`form_has_ballots`**; the voting form still exists and every recorded ballot is still recorded. *(FR-13)*
- **E2 — the person is not signed in as administrator.** The system refuses the request with exactly **`not_administrator`**; the voting form still exists. *(FR-14)*
- **E3 — the voting form does not exist.** The system refuses the request with exactly **`form_not_found`**. *(FR-9 reference)*

**Notes.** The requirements restrict deletion only through the protection on recorded ballots; whether a voting form that is open but holds no recorded ballots may be deleted is not restricted by the requirements (FR-13 notes).

---

### UC-7 — A voter creates their own account

*Rewritten for `CR-16` (self-registration), 1 December 2026. The previous version made this an administrator use case; that
assumption is what `CR-16` withdrew.*

| Field | Value |
|---|---|
| Primary actor | **Voter** |
| Supporting actor | None |
| Trigger | A person needs an account so that they can vote. |
| Preconditions | None. The person need not be signed in — that is the point of the requirement. |
| Requirements realised | **`CR-16`**, FR-31, FR-32, FR-33. |
| Related use cases | **UC-8** follows: the person signs in to the account they just made. |
| Postconditions | **Success:** the account exists with the name and the one phone number supplied; that phone number belongs to it; every interface that shows the phone number shows it masked. **Failure:** no account is created and no account changes. **The person is not signed in by creating the account** — signing in is UC-8. |

**Main success scenario.**

1. The person selects the action that creates an account.
2. The person supplies a name, a **calling code**, and a **national number**.
3. The system normalises the number to its canonical form and checks that no other account holds it.
4. The system creates the account with that name and that one phone number.
5. The account exists; the phone number belongs to it; every interface that shows the number shows a **masked** phone number (`FR-33`). The person is offered the sign-in step.

**Alternate flows.**

- **A1 — a person already signed in creates another account.** The operation is public, so this is allowed; the account is created and the existing sign-in is unchanged. *(A consequence of `CR-16`, recorded in `ADR-012`.)*
- **A2 — a further account is created with a different number.** Both accounts exist, each with one phone number; no refusal code is returned.

**Exception flows.**

- **E1 — the phone number already belongs to another account.** The system refuses with exactly **`phone_taken`**, creates no account, and leaves the existing account unchanged. *(FR-31)*

**Notes.** The format of a phone number is now **not** free text: the number is supplied as a calling code and a national
number and normalised to one canonical form before the `UNIQUE` comparison (`ADR-011`, amendment 2). Whether two accounts
may share a name is not stated by the requirements; this specification does not forbid it, because no requirement does. The
phone number is **not verified** (`CR-10`) and the interface says so. **Open registration admits unbounded account
creation** — the accepted consequence of `CR-16`, recorded there and in `ADR-012`.

### UC-8 — Voter signs in

| Field | Value |
|---|---|
| Primary actor | Voter |
| Supporting actor | Administrator (only on the delivery-failure path, through the extending use case UC-13) |
| Trigger | The voter needs a signed-in account to cast a ballot or to view a final count. |
| Preconditions | An account exists for the voter (created by an administrator, UC-7). |
| Requirements realised | FR-23, FR-24, FR-26, FR-27, FR-28, FR-33 (a masked phone number is shown), FR-34 (the phone number is used only inside the sign-in step — identification and delivery of the sign-in code; reading settled by journal entries 009 and 010). |
| Related use cases | **Extended by UC-13** (re-issue of the sign-in code after a delivery failure). |
| Postconditions | **Success:** the voter's sign-in on the account is complete and the account counts as signed in for the operations that require it. **Failure:** the sign-in is not completed; no ballot can be cast and no final count can be viewed from that attempt. |

**Main success scenario.**

1. The voter starts voter sign-in by typing the phone number of their account. (Journal entry 009 rules this identification route; journal entry 010 accepts it as the reading of `FR-34`. See `docs/02-specification.md` §7.3 G-1.)
2. The system identifies the account that holds that phone number.
3. The system generates a sign-in code for the phone number of that account.
4. The system hands the sign-in code to the delivery mechanism. Which route applies depends on the configuration; see A1 and A2.
5. The voter presents the sign-in code.
6. The system checks the sign-in code.
7. The sign-in is completed; the account counts as signed in.

**Alternate flows.**

- **A1 — until release: simulated delivery.** The sign-in code is shown on the screen and recorded in the audit trail; no text message is sent to a phone. No refusal code is returned. *(FR-23; `docs/01-requirements.md` §4.2)*
- **A2 — at release: real delivery.** The sign-in code is delivered to the account's phone number as a real text message by the paid text-message delivery service; the sign-in code is not shown on the screen. The delivery request conforms to the service's documentation (constraint C-1). No refusal code is returned. *(FR-26)*
- **A3 — the voter does not present a sign-in code.** The sign-in remains incomplete; no refusal code is returned for not yet presenting a code, but the account does not count as signed in until step 7 completes. *(FR-24)*

**Exception flows.**

- **E1 — no account holds the phone number presented.** The system refuses with exactly **`account_not_found`** and generates no sign-in code. *(FR-23)*
- **E2 — delivery of the sign-in code fails.** The system reports the failure with exactly **`code_delivery_failed`** (the voter is not left in silence), records the event in the audit trail, and the administrator may re-issue the sign-in code through the extending use case UC-13. The voter is not silently blocked. *(FR-27)*
- **E3 — a wrong sign-in code is presented.** The system refuses with exactly **`wrong_sign_in_code`**; the sign-in is not completed. The voter may present a sign-in code again; how long a code remains valid is a design matter (`contract/01-specification-negotiation.md` §3 item 5). *(FR-24)*

**Notes.** The sign-in code step confirms that the correct sign-in code was presented; it does **not** verify that the phone number belongs to the person signing in, and no interface may describe the phone as verified (FR-28; the limitation is the customer's, journal entry 005). Interfaces that show the phone number show it masked (FR-33). The phone number is used only inside the sign-in step — identifying the account and delivering the sign-in code — and for nothing else (FR-34; reading settled by journal entries 009 and 010). The inspection that evidences this is recorded in `docs/02-specification.md` §7.2.

---

### UC-9 — View a voting form's options, phase and countdown

| Field | Value |
|---|---|
| Primary actor | Voter |
| Supporting actor | None |
| Trigger | The voter wants to see what a voting form offers and how much time remains. |
| Preconditions | A voting form exists. Signing in is not a precondition of viewing in this use case: the requirements do not restrict viewing. |
| Requirements realised | FR-2, FR-15, FR-16. |
| Related use cases | **Included by UC-10** (cast a ballot). |
| Postconditions | **Success:** the voting form's options and its phase are presented, and while it is open its countdown is presented. **Failure:** nothing is presented; nothing changes. |

**Main success scenario.**

1. The voter selects a voting form.
2. The system presents the options that belong to that voting form.
3. The system presents the phase of the voting form: not yet open, open for voting, or closed.
4. While the voting form is open, the interface presents a countdown to its closing time; the value shown is the time remaining at the moment it is shown.
5. As time passes, the countdown decreases; at the closing time it reads zero.

**Alternate flows.**

- **A1 — before the opening time.** The interface states that the voting form is not yet open for voting and presents no countdown value; no refusal code is returned. *(FR-15)*
- **A2 — while open.** The countdown is presented and decreases with the time that passes; no refusal code is returned. *(FR-16)*
- **A3 — at and after the closing time.** At the closing time the countdown reads zero; after it, no positive time remaining is shown. What else the interface shows after closing is a design matter (gap G-3 in `docs/02-specification.md` §7.3). No refusal code is returned. *(FR-16)*

**Exception flows.**

- **E1 — the voting form does not exist.** The system refuses the request with exactly **`form_not_found`**. *(FR-9 reference)*

**Notes.** Whether options are shown before the opening time is not stated by the requirements; the FR-2 acceptance criterion uses an open voting form. The display format and refresh cadence of the countdown are design matters (gap G-5).

---

### UC-10 — Cast a ballot

| Field | Value |
|---|---|
| Primary actor | Voter |
| Supporting actor | None |
| Trigger | A voter with a completed sign-in has chosen an option on an open voting form and wants to cast a ballot. |
| Preconditions | The voter's sign-in is complete (UC-8); the voting form exists and is open for voting; the account has not already cast an accepted ballot on that voting form; the ballot names exactly one option of that voting form. |
| Requirements realised | FR-3, FR-4, FR-5, FR-6, FR-7, FR-17, FR-18, FR-19, FR-21, FR-25, FR-35, FR-36. |
| Related use cases | **Includes UC-9** (view a voting form's options, phase and countdown), always. |
| Postconditions | **Success:** exactly one recorded ballot exists for the account on that voting form; the recorded ballot records the option and the voting form and carries nothing that identifies or can be turned into the account; the count of recorded ballots for that option is one more than before. **Failure:** no ballot is recorded, no count changes, and the account does not become marked as having cast a ballot on that voting form. |

**Main success scenario.**

1. The voter views the voting form; UC-9 is included: the options, the phase and the countdown are presented.
2. The voter selects exactly one option belonging to that voting form.
3. The voter casts the ballot.
4. The system checks, in the precedence order of `docs/02-specification.md` §3.0: the voter's sign-in is complete; the voting form exists; the voting form is open; the ballot names one option that belongs to that voting form; the account has not already cast an accepted ballot on that voting form.
5. The system records the ballot against the voting form and the option chosen. The recorded ballot carries nothing that identifies or can be turned into the account (FR-35); the separate record of which accounts have cast a ballot is updated so that the single-ballot rule can be applied (FR-36).
6. The system confirms to the voter that the ballot was recorded. The requirements do not require the voter to receive proof that a ballot was recorded, and this use case does not offer one.
7. Any count of the voting form is made from the recorded ballots, and the count for the option chosen is one more than before (FR-5).

**Alternate flows.**

- **A1 — the same account casts on a different voting form.** The account has cast a ballot on this voting form, and now casts on another open voting form on which it has not cast a ballot: that ballot is accepted and recorded on the other voting form; no refusal code is returned. *(FR-18)*
- **A2 — a ballot and a deletion of the same voting form happen at the same moment.** The ballot is either recorded while the deletion is refused (UC-6 A1) or refused with `form_not_found` while the deletion succeeds; a ballot is never accepted and then lost. *(FR-7)*

**Exception flows.**

- **E1 — the voter's sign-in is not complete.** The system refuses the ballot with exactly **`not_signed_in`** and records no ballot. *(FR-25)*
- **E2 — the voting form does not exist.** The system refuses the ballot with exactly **`form_not_found`**. *(FR-9 reference)*
- **E3 — the opening time has not arrived.** The system refuses the ballot with exactly **`form_not_open`** and records no ballot. *(FR-17)*
- **E4 — the closing time has arrived or passed, without the administrator doing anything.** The system refuses the ballot with exactly **`form_closed`** and records no ballot. *(FR-21)*
- **E5 — the ballot names an option that does not belong to the voting form (including an option of another voting form, or no option).** The system refuses the ballot with exactly **`invalid_option`** and records no ballot. *(FR-4)*
- **E6 — the ballot names more than one option.** The system refuses the ballot with exactly **`multiple_options`** and records no ballot. *(FR-4)*
- **E7 — the account has already cast an accepted ballot on the voting form.** The system refuses the ballot with exactly **`already_voted`**; the number of recorded ballots is unchanged. *(FR-18)*
- **E8 — the same account makes several ballot attempts on the same voting form at the same moment.** Exactly one attempt follows the main success scenario; every other attempt is refused with exactly **`already_voted`**; exactly one ballot is recorded, and a further attempt afterwards is also refused with `already_voted`. *(FR-19; the mandatory concurrency refusal test, TST-19)*

**Notes.** Because a recorded ballot cannot be tied to the account that cast it (FR-35, FR-36), the protection against a second ballot rests on the single step that records the ballot and marks the account as having cast one; CR-13 records that cost and the reversal condition. The refusal in E7 and E8 must be tested directly (TST-18, TST-19). A ballot that is refused records nothing and changes no count.

---

### UC-11 — View the live count (extends UC-3)

| Field | Value |
|---|---|
| Primary actor | Administrator |
| Supporting actor | None |
| Trigger | The administrator wants the current count of recorded ballots while voting is still in progress. |
| Preconditions | The person is signed in as administrator (UC-1); the voting form exists and is open for voting. |
| Requirements realised | FR-5 (the live count is made from recorded ballots), FR-29. |
| Related use cases | **Extends UC-3**, extension point: UC-3 step 2, condition: the viewed voting form is open for voting. |
| Postconditions | **Success:** the live count is presented to the administrator: for each option, the current number of recorded ballots naming it. **Failure:** no count is presented. |

**Main success scenario.**

1. The administrator views a voting form that is open for voting (UC-3).
2. The system presents the live count of that voting form: for each option, the current number of recorded ballots naming that option.
3. As ballots are recorded, the live count reflects the recorded ballots.

**Alternate flows.**

- **A1 — the viewed voting form is not open.** No live count exists, and the administrator sees the voting form's phase instead. The requirements do not define a refusal for a live-count request outside the open phase; this is gap G-9 in `docs/02-specification.md` §7.3 and is not settled here.

**Exception flows.**

- **E1 — the requester is a voter with a completed sign-in.** The system refuses the live count with exactly **`not_administrator`** and returns no count. *(FR-29)*
- **E2 — the requester is a person not signed in.** The system refuses the live count with exactly **`not_administrator`** and returns no count. *(FR-29)*
- **E3 — the voting form does not exist.** The system refuses the request with exactly **`form_not_found`**. *(FR-9 reference)*

**Notes.** The requirements read the live count as the per-option count of recorded ballots (CR-11 design matter), and FR-5 requires it to be made from the recorded ballots. No person other than the administrator may see the live count while the voting form is open.

---

### UC-12 — View the final count

| Field | Value |
|---|---|
| Primary actor | Voter or Administrator — any signed-in account |
| Supporting actor | None |
| Trigger | Voting on a voting form has stopped, and a signed-in person wants to see the final count. |
| Preconditions | The person's sign-in on an account is complete; the voting form exists and its closing time has passed. |
| Requirements realised | FR-5 (the final count is made from recorded ballots), FR-30. |
| Related use cases | None. |
| Postconditions | **Success:** the final count is presented: for each option, the number of recorded ballots naming it. **Failure:** no count is presented. |

**Main success scenario.**

1. A signed-in account selects a voting form whose closing time has passed.
2. The system presents the final count: for each option, the number of recorded ballots on that voting form naming that option.
3. The final count is made from the recorded ballots and does not change while it is displayed.

**Alternate flows.**

- **A1 — the administrator views the final count.** The administrator is a signed-in account, so the final count is presented in the same way; no refusal code is returned. *(FR-30)*

**Exception flows.**

- **E1 — the person is not signed in.** The system refuses the final count with exactly **`not_signed_in`** and returns no count. *(FR-30)*
- **E2 — the voting form does not exist.** The system refuses the request with exactly **`form_not_found`**. *(FR-9 reference)*
- **E3 — the closing time has not arrived.** The system refuses the final count with exactly **`final_count_not_available`** and returns no final count. A voter cannot see the live count either (UC-11 E1); the administrator can (UC-11). *(FR-30)*

**Notes.** Any signed-in account may see a final count after the voting form closes (CR-11, journal entry 006 answer 5). No cryptographic verifiability is claimed: a voter cannot cryptographically verify that the count is correct, and trust is placed in the system's operator (out of scope, `docs/01-requirements.md` §4.3).

---

### UC-13 — Administrator re-issues a sign-in code after a delivery failure (extends UC-8)

| Field | Value |
|---|---|
| Primary actor | Administrator |
| Supporting actor | None |
| Trigger | A delivery failure has been recorded for a voter's sign-in, and the voter cannot complete sign-in. |
| Preconditions | The person is signed in as administrator (UC-1); a delivery failure is recorded for the voter's sign-in. |
| Requirements realised | FR-27. |
| Related use cases | **Extends UC-8**, extension point: UC-8 exception E2, after the delivery failure has been recorded; condition: the delivery failure was recorded. |
| Postconditions | **Success:** a new sign-in code has been generated and delivered, the re-issue is recorded in the audit trail, and the voter can complete sign-in with the new code. **Failure:** no new sign-in code is delivered; the voter is not silently blocked, because the failure remains visible and the administrator may try again. |

**Main success scenario.**

1. The administrator identifies the voter sign-in whose delivery failed. How the administrator identifies it is a design matter.
2. The administrator requests a re-issue of the sign-in code.
3. The system generates a new sign-in code for the account's phone number and hands it to the delivery mechanism by the configured route: simulated until release, real at release (UC-8 A1, A2).
4. The system records the re-issue in the audit trail.
5. The voter presents the new sign-in code, and UC-8 resumes at step 5 and completes the sign-in.

**Alternate flows.**

- **A1 — the re-issued delivery also fails.** UC-8 exception E2 applies again: the system reports **`code_delivery_failed`**, records the event, and the administrator may re-issue again. The voter is never silently blocked. *(FR-27)*

**Exception flows.**

- **E1 — the person is not signed in as administrator.** The system refuses the re-issue with exactly **`not_administrator`**; no new sign-in code is generated. *(FR-14 reference; FR-27)*

**Notes.** The requirements require that a delivery failure is reported, recorded and can be re-issued, and that it never silently blocks a voter (CR-10; journal entry 006 answer 2). How the administrator selects the failed sign-in, and how a re-issued code is delivered, are design matters. The phone is still not verified: the re-issue confirms delivery of a code, not ownership of the phone (FR-28).

---

## 5. Include and extend relationships

There are exactly four relationships, each listed with the reason it exists. No other include or extend relationship is part of this model, and none may be added to the diagram without changing this document.

| # | Relationship | From (the use case that includes / extends) | To (the included / base use case) | Type | Condition or extension point | Reason it exists |
|---|---|---|---|---|---|---|
| R-1 | UC-10 includes UC-9 | UC-10 Cast a ballot | UC-9 View a voting form's options, phase and countdown | «include» | Always, at UC-10 step 1 | A ballot must name exactly one option belonging to the voting form, and the voting form's phase decides whether the ballot can be accepted; the casting flow therefore always presents the voting form's options and phase first. The included use case is executed on every path of UC-10. |
| R-2 | UC-5 extends UC-4 | UC-5 Administrator changes the countdown | UC-4 Administrator changes a voting form | «extend» | UC-4 step 3, condition: the change is a change of the closing time | Changing the closing time is a specialised change with its own rule — it is possible only while the voting form has not closed — and it is not part of every change of a voting form. It is inserted where UC-4 validates a change, not repeated in the base flow. |
| R-3 | UC-11 extends UC-3 | UC-11 View the live count | UC-3 Administrator views voting forms | «extend» | UC-3 step 2, condition: the viewed voting form is open for voting | The live count is shown only to the administrator and only while a voting form is open; it is therefore an optional extension of viewing a voting form, not part of viewing a voting form that is not open or has closed. |
| R-4 | UC-13 extends UC-8 | UC-13 Administrator re-issues a sign-in code after a delivery failure | UC-8 Voter signs in | «extend» | UC-8 exception E2, after the delivery failure is recorded; condition: a delivery failure was recorded | Re-issuing is recovery performed by a different actor only when delivery has failed; it is an optional extension of the voter sign-in flow, not part of its success path. |

**Direction convention.** An «include» arrow points **from the including use case to the included use case** (UC-10 → UC-9). An «extend» arrow points **from the extending use case to the base use case** (UC-5 → UC-4, UC-11 → UC-3, UC-13 → UC-8). Both are dashed lines with an open arrowhead and the stereotype label.

---

## 6. Figure brief — use case diagram

The diagram is **not drawn here**. This brief is precise enough for a person or a tool to generate it from these instructions without further decisions.

### 6.1 Canvas and frame

- Landscape canvas, aspect ratio approximately 4:3.
- System boundary: a rectangle with rounded corners labelled **"Voting system"**, occupying x = 24% to 80% and y = 8% to 90% of the canvas. All 13 use cases lie inside it.
- Actors are outside the boundary: **Administrator** as a stick figure at (7%, 50%), **Voter** as a stick figure at (93%, 50%). Label each actor with its exact name directly below the figure.

### 6.2 Nodes

Each use case is an ellipse containing the use case id and name, on two lines if needed. The exact labels:

| Node | Exact label inside the ellipse | Centre (x%, y%) |
|---|---|---|
| UC-1 | UC-1 Administrator signs in as administrator | 30, 16 |
| UC-2 | UC-2 Administrator creates a voting form | 42, 16 |
| UC-4 | UC-4 Administrator changes a voting form | 54, 16 |
| UC-5 | UC-5 Administrator changes the countdown | 66, 16 |
| UC-3 | UC-3 Administrator views voting forms | 30, 36 |
| UC-11 | UC-11 View the live count | 42, 36 |
| UC-6 | UC-6 Administrator deletes a voting form | 54, 36 |
| UC-7 | UC-7 A voter creates their own account | 66, 36 |
| UC-13 | UC-13 Administrator re-issues a sign-in code after a delivery failure | 30, 58 |
| UC-8 | UC-8 Voter signs in | 58, 58 |
| UC-12 | UC-12 View the final count | 72, 58 |
| UC-9 | UC-9 View a voting form's options, phase and countdown | 58, 78 |
| UC-10 | UC-10 Cast a ballot | 72, 78 |

If a label does not fit inside its ellipse at the drawn size, enlarge the ellipse rather than shortening the label.

### 6.3 Associations

Solid lines, **no arrowheads**, one line per row of the table below. The Administrator's lines fan out from (7%, 50%); the Voter's from (93%, 50%).

| Actor | Associated use cases |
|---|---|
| Administrator | UC-1, UC-2, UC-3, UC-4, UC-5, UC-6, UC-7, UC-11, UC-13, UC-12 |
| Voter | UC-8, UC-9, UC-10, UC-12 |

**Routing note.** UC-12 has an association from both actors because any signed-in account may view the final count. Draw the Administrator–UC-12 line as a polyline along the top inside edge of the system boundary (from the Administrator figure up and across above UC-1, UC-2, UC-4, UC-5, then down to UC-12) so that it does not cross the voter use cases. All other association lines are straight.

### 6.4 Include and extend edges

Dashed lines with an open arrowhead, each labelled with its stereotype exactly as shown. Direction is as stated in §5.

| # | From | To | Stereotype label | Arrowhead at |
|---|---|---|---|---|
| R-1 | UC-10 | UC-9 | «include» | UC-9 |
| R-2 | UC-5 | UC-4 | «extend» | UC-4 |
| R-3 | UC-11 | UC-3 | «extend» | UC-3 |
| R-4 | UC-13 | UC-8 | «extend» | UC-8 |

All four arrows are short horizontal or near-horizontal runs between adjacent nodes in the layout above; no arrow needs to cross an actor or the boundary edge.

### 6.5 Legend

A legend box in the bottom-right corner of the canvas, outside the system boundary, containing:

| Symbol | Meaning |
|---|---|
| Stick figure | Actor (only Administrator and Voter) |
| Ellipse | Use case |
| Rounded rectangle | System boundary, labelled "Voting system" |
| Solid line, no arrowhead | Association between an actor and a use case |
| Dashed line with open arrowhead, label «include» | The including use case always executes the included use case |
| Dashed line with open arrowhead, label «extend» | The extending use case may be inserted into the base use case at the stated extension point |

### 6.6 What the diagram must not contain

- No actor other than Administrator and Voter; no auditor, presiding officer, observer or audience.
- No use case other than UC-1 … UC-13; no database, screen, class or component symbols.
- No include or extend edge other than R-1 … R-4, and no arrowhead on an association.
- No annotation that claims the phone is verified, or that every person casts at most one ballot.

---

## 7. Revalidation against requirements v4 (revision 2)

**What changed above this document.** The customer voided round 1 and added two requirements: `CR-14` (the system is built on Node.js with the Express framework) and `CR-15` (the architecture is chosen for a reason, recorded with a rejected alternative, and enforceable as a checkable boundary) — journal entries 013 and 014. `docs/02-specification.md` v2 carries them as constraints C-3 and C-4. Neither requirement adds an actor, a user goal or a user-visible behaviour: they constrain **how the system is built** and **how its structure is checked**. No use case is added, removed or renumbered.

**Judgement: all 13 use cases still hold under `CR-14` and `CR-15`.** Each use case describes what an actor does and what the system does in response — administrator sign-in, form management, voter sign-in, viewing a voting form, casting a ballot, counting, re-issue — in technology-neutral terms. No use case names or assumes a transport, an HTTP operation shape, a framework, a process model, a directory layout or a layering; none assumes a client/server split or a database. The new constraints change **how those flows are delivered** (through Express) and **how the code structure is enforced** (a checkable boundary), not what the flows are. The include/extend relationships (§5) and the figure brief (§6) are unchanged.

| Use case | Still holds under `CR-14` / `CR-15`? | Basis |
|---|---|---|
| UC-1 Administrator signs in as administrator | Yes | Describes an actor's goal and a system response; assumes no transport, screen technology or layering. |
| UC-2 Administrator creates a voting form | Yes | Behaviour only; the creation route and its screen are design matters, not use-case assumptions. |
| UC-3 Administrator views voting forms | Yes | Behaviour only; no browser-rendering or process assumption. |
| UC-4 Administrator changes a voting form | Yes | Behaviour only; the change operations are described as goals, not as routes. |
| UC-5 Administrator changes the countdown | Yes | Behaviour only; the countdown and its refusals are unchanged by the platform. |
| UC-6 Administrator deletes a voting form | Yes | Behaviour only; the protection on recorded ballots is unchanged. |
| UC-7 A voter creates their own account | Yes | Behaviour only; whether the form is a screen or another route is already a design matter (`contract/01`, §3 item 3). |
| UC-8 Voter signs in | Yes — unchanged by the platform constraints | The flow is behaviour only. Its identification step was already recorded per journal-009 ruling (typing the account's phone number), which is independent of, and predates, `CR-14`/`CR-15`; journal entry 010 accepted the reading of `FR-34`. Nothing in the flow depends on, or is changed by, the framework or the architecture boundary. |
| UC-9 View a voting form's options, phase and countdown | Yes | Behaviour only; the countdown phases and refusal codes are unchanged. |
| UC-10 Cast a ballot | Yes | Behaviour only; the ballot, duplicate-refusal and unlinkability behaviours are unchanged, and the architecture boundary check (C-4) does not change any response or refusal code. |
| UC-11 View the live count | Yes | Behaviour only; the administrator-only entitlement and count semantics are unchanged. |
| UC-12 View the final count | Yes | Behaviour only; the signed-in entitlement and post-closing visibility are unchanged. |
| UC-13 Administrator re-issues a sign-in code | Yes | Behaviour only; the recovery flow and its codes are unchanged. |

**What would have forced a rewrite — and did not happen.** A use case would have had to be rewritten if it had assumed an operation shape the platform changes (for example "the voter posts a form to a particular path"), a screen that only one rendering technology can provide, a client/server division of responsibility, or a layer-specific responsibility (for example "the controller validates the ballot"). None of the 13 does: they state actor intent and system response. The only text changed is UC-8's identification step and its `account_not_found` exception, which record the journal-009 ruling; no other use case text was changed by this revision.

**Consequence for traceability.** `CR-14` and `CR-15` trace to constraints C-3 and C-4 and to TST-37 and TST-38 in `docs/02-specification.md` §7.1, not to a use case, because they have no user-visible behaviour. The use cases continue to trace to the 36 functional requirements as before.

---

**End of the use case model.** The functional requirements it realises are in `docs/02-specification.md`; the gaps, rulings and cross-document defects it references are recorded there in §7.3 and are reported to the project manager and `ca`, not resolved here.
