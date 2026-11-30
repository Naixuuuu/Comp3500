# 06 — UX design

| | |
|---|---|
| Document | A4 — the experience design: the two actors and their tasks, the information architecture, the screens and all their states, the interaction decisions, the interface vocabulary, the visual tokens with computed contrast evidence, and the conformance measurement plan |
| Version | 1.0 |
| Status | **For implementation (round 1 — design).** This is the document the client is built against. It is **not** an audit of a client: no client was complete when it was written, so no screen, stylesheet, line number or screenshot of a client is cited in it, and none may be. The audit against the built client is a later round (§9). |
| Prepared by | `dg-ux`, UX designer, design group |
| Prepared for | `dv-impl` (build the client against this document), `dv-verify` (the messages and refusal codes to exercise), `dg-design` and `ca` (the points escalated in §11) |
| Input | [`docs/03-use-cases.md`](docs/03-use-cases.md) v1.0 (13 use cases and their exact refusal codes); [`docs/05-data-model.md`](docs/05-data-model.md) v1.0 (the only data a screen may show); [`docs/04-architecture.md`](docs/04-architecture.md) v1.0 (§2.6 runtime view, §2.7 interface boundary, §5 capabilities, §11 gaps; its working copy adds §5.3's selection route and XD-9); [`docs/02-specification.md`](docs/02-specification.md) v1.0 (§3.0 refusal codes, §7.2 untested criteria, §7.3 gaps G-3/G-5/G-10); [`docs/01-requirements.md`](docs/01-requirements.md) v3 (§4.2 accepted limitations); [`docs/00-glossary.md`](docs/00-glossary.md) v4; [`process/01-journal.md`](process/01-journal.md) entries 005–009; [`process/02-lessons-from-attempt-1.md`](process/02-lessons-from-attempt-1.md); `attempt-1-baseline:app/docs/05-ux-design.md` (the archived first attempt's recorded failure, findings V37 and V38 — cited as a failure to design against, never as evidence about this client) |
| Scope of this round | the tasks, the screens and their states, every message a person can see, the interaction rules, the design tokens, and a measurement of the design's own tokens — not of a delivered client (§7.1) |
| Vocabulary | [`docs/00-glossary.md`](docs/00-glossary.md). A product term used here and not defined there is a defect in this document. |
| Date | 30 November 2026 |

**How to read this document.** §1 says who the screens are for and what they must not allow. §2 fixes the screens and the navigation. §3 is the specification an implementer builds from: the data contract first, then one subsection per screen with its elements, data, actions and states. §4 fixes the behaviour that no single screen owns — above all what a refusal looks like. §5 is the honesty copy about the phone number. §6 fixes the visual tokens with the arithmetic behind every contrast value. §7 states what will be measured and what is not even attempted. §8 lists what was deliberately not designed. §9 dates the audit round. §10 names the weakest decisions rather than hiding them. §11 lists every point escalated and every datum wanted but not stored.

**The round's deviation, recorded.** The role prompt (`process/prompts/dg-ux.md`) says an audit must not be written against a client that does not exist. This round is **design**, not audit, by the round instruction, and this document is the design the client is built from. The prompt's audit rules are not abandoned: they are moved to the audit round (§9), where this document will be extended with measured evidence and file-and-line citations, not rewritten.

---

## 1. The people who use the interface, their tasks, and what they must not be able to do

### 1.1 The two actors

There are exactly two actors (`docs/01-requirements.md` §3; `docs/02-specification.md` §2). The interface has no auditor, presiding officer, observer or audience for a live count, and it must not imply one.

| Actor | Who they are | What they bring to the interface |
|---|---|---|
| **Administrator** | The person the Customer calls 网站管理员 / 管理员. | A secret, provisioned out of band (ADR-8). They create and maintain voting forms, create voter accounts, watch a live count, recover a failed sign-in-code delivery, and see final counts. |
| **Voter** | The person the Customer calls 用户: a person who casts, or attempts to cast, a ballot through an account. | The phone number stored on their account and a sign-in code. One person may hold more than one account; the system cannot tell that two accounts belong to the same person (§4.2 of the requirements). |

### 1.2 The moments the screens exist for

| # | Actor | The moment | What they are trying to do | The screen |
|---|---|---|---|---|
| M-1 | Anyone | They arrive, before any sign-in. | Find the voting form they care about and see whether it is open. | S1, then S2. |
| M-2 | Voter | A voting form is not yet open. | Know that voting has not started and when it opens. | S2. |
| M-3 | Voter | A voting form is open; they are not signed in. | Understand the options and get to a state where they can cast a ballot. | S2, then S3. |
| M-4 | Voter | A voting form is open; the sign-in code step is under way. | Type the code and complete the sign-in, or recover from a wrong code or a failed delivery. | S3. |
| M-5 | Voter | A voting form is open; they are signed in. | Choose exactly one option and cast a ballot that they are sure is recorded. | S2. |
| M-6 | Voter | Their ballot has been cast. | Know it was recorded, and know that nothing else is needed from them. | S2 (confirmation state). |
| M-7 | Voter | A voting form has closed. | See the final count. | S2 (final-count region). |
| M-8 | Administrator | They need administrator operations for the first time in the browser. | Sign in as administrator. | S4. |
| M-9 | Administrator | They maintain the set of voting forms. | Create a voting form, see it, change its options before it opens, change its closing time while it has not closed, delete one that holds no recorded ballots. | S1, S5, S6, S7. |
| M-10 | Administrator | A voting form is open. | See the live count. | S2 (live-count region). |
| M-11 | Administrator | A new voter needs an account. | Create an account with a name and exactly one phone number. | S8. |
| M-12 | Administrator | A voter says the sign-in code never arrived. | Find the recorded delivery failure and re-issue the code. | S9. |
| M-13 | Anyone | A reference is stale or wrong. | Understand that the object is gone and get back to the list. | S10. |

### 1.3 What each actor must not be able to do

The application layer enforces every one of these (`docs/04-architecture.md` §3 I-6, I-7; §5.1); the interface must never offer an action as though it would work and must show the refusal when one comes back. "Hiding an action is an affordance, never the enforcement" (`docs/04-architecture.md` §5.1).

| # | Must not be able to | Enforced by | What the person sees |
|---|---|---|---|
| X-1 | Create, change or delete a voting form without a completed administrator sign-in. | `not_administrator` | The administrator-required state, or the refusal in the affected region. |
| X-2 | Change a voting form's options once it has opened. | `options_frozen` | The editor is read-only with the reason; a stale attempt gets the refusal. |
| X-3 | Change anything on a voting form once it has closed. | `form_closed` | The change regions are read-only with the reason; a stale attempt gets the refusal. |
| X-4 | Delete a voting form that holds recorded ballots. | `form_has_ballots` | The delete confirmation states the rule; the refusal says nothing was deleted. |
| X-5 | Reopen a closed voting form for voting (including by moving its closing time). | `form_closed` on every change | The manage screen states that a closed voting form cannot be reopened. |
| X-6 | Create a second account that holds the same phone number. | `phone_taken` | The refusal names the rule and asks for a different number. |
| X-7 | See the sign-in code of a voter. | None: no administrator capability returns it (ADR-4; `docs/05-data-model.md` §3.7) | The re-issue screen states that the code is not shown to the administrator. |
| X-8 | See a full phone number of any account. | The masked-phone value type is the only phone representation presentation receives (ADR-5) | Only the masked phone number is ever rendered. |
| X-9 | See the live count once a voting form is closed, or a live count for a voting form that is not open. | `docs/04-architecture.md` §5.1; gap G-9 answer | The live-count region does not exist; after closing the final-count region replaces it. |
| X-10 | Create, change or delete an administrator identity, or create a second administrator. | No capability (ADR-8) | There is no screen or control for it. |
| X-11 | See the who-voted record, a list of who voted, any per-account record, the audit trail or a stored record. | No capability; none may cross (`docs/04-architecture.md` §2.7) | No screen shows or links to them. |
| X-12 | Cast a ballot without a completed voter sign-in on an account. | `not_signed_in` | The ballot region offers a voter sign-in instead of a ballot. |
| X-13 | Cast a second ballot from one account on one voting form. | `already_voted` | The refusal states that only one ballot per account is allowed. |
| X-14 | Cast a ballot outside the open phase. | `form_not_open`, `form_closed` | The phase block states the phase; the refusal says no ballot was recorded. |
| X-15 | Cast a ballot naming no option or more than one option. | `invalid_option`, `multiple_options` | The interface sends exactly one option; the refusals exist as defensive messages. |
| X-16 | See the live count or the final count without the required entitlement or phase. | `not_administrator`, `final_count_not_available`, `not_signed_in` | The count regions are absent or replaced by the refusal. |
| X-17 | Create their own account. | `not_administrator` (FR-31) | There is no self-registration screen or link. |
| X-18 | Obtain a confirmation code, a ballot reference or anything that could later be paired with the ballot. | No such value is produced (CR-13, ADR-1; `docs/05-data-model.md` §5.4) | The confirmation is a message only, and it says so. |
| X-19 | See the phone number presented as verified, or the system presented as giving one person one vote. | FR-28, NFR-5; CR-6/CR-12 and `docs/01-requirements.md` §4.2 | The limitation copy in §5; no screen makes either claim. |
| X-20 | Sign out, or make a completed sign-in expire. | No capability (ADR-7) | No sign-out control exists; the sign-in screens state that the sign-in lasts until the browser session ends. |

### 1.4 Limitations the interface must never contradict

| Limitation | Source | The interface's rule |
|---|---|---|
| The phone number is not verified. The code is shown on screen until release, so anyone who can see the screen can complete the step. | FR-28, NFR-5; `docs/01-requirements.md` §4.2; journal entry 005, D-SMS | The voter sign-in screen states what the step proves and what it does not (§5). No message claims the phone, the number or the person is verified, owned, confirmed or proven except inside a negation. |
| The system guarantees one ballot per account per voting form, not one person, one vote. A person who controls two phone numbers can hold two accounts. | CR-6, CR-12; `docs/01-requirements.md` §4.2 | The interface never says "one person, one vote" or "prevent double voting". It says "one ballot per account on each voting form" where the rule is stated, and the account-creation screen states that two accounts may belong to the same person. |
| No separate record for the voter: the voter gets a confirmation message, not a value they can keep or use later. | CR-13, ADR-1; `docs/05-data-model.md` §5.4; UC-10 step 6 | The confirmation says the ballot was recorded and that there is nothing to keep. It never offers a reference or a code. |
| The countdown is a display, not the authority. The server decides whether a ballot is accepted. | ADR-3; `docs/04-architecture.md` §2.6 | The countdown block says that the system decides whether a ballot is accepted, and the closed state is decided by the server. |
| There is no sign-out and no expiry; the sign-in lasts until the browser session ends. | ADR-7 | The sign-in screens state it; no control implies otherwise. |
| The administrator has no name, phone number or other personal data in the system; the identity is one salted verifier. | ADR-8; `docs/05-data-model.md` §3.6 | The session bar says "Signed in as administrator", never a name. |
| The final count is not cryptographically verifiable; trust is placed in the operator. | `docs/01-requirements.md` §4.3; UC-12 note | No screen claims verifiability. |
| The audit trail is not tamper-evident and is not a screen. | `docs/02-specification.md` §6.2; ADR-4 | No screen shows or links to the audit trail. |

---

## 2. Information architecture

### 2.1 The screens and the use cases they serve

There are **ten page templates**: nine task screens and one shared status template.

| # | Screen (page template) | URL | Audience | Use cases served | Requirements realised | Refusals it can show |
|---|---|---|---|---|---|---|
| S1 | Voting forms (list) | `/` | Anyone | UC-3 step 1, UC-9 step 1 (selection); entry to UC-1 and UC-8 | FR-1, FR-9, FR-15 (selection route: `docs/04-architecture.md` §5.3, XD-9) | `form_not_found` (on a stale link) via S10 |
| S2 | Voting form (view, ballot, counts) | `/forms/{form_ref}` | Anyone; the ballot region needs a completed voter sign-in; the live count needs a completed administrator sign-in; the final count needs a completed sign-in and a closed form | UC-9, UC-10, UC-11, UC-12 | FR-2, FR-3, FR-4, FR-5, FR-15, FR-16, FR-17, FR-18, FR-21, FR-25, FR-29, FR-30 | `form_not_found`, `not_signed_in`, `form_not_open`, `form_closed`, `invalid_option`, `multiple_options`, `already_voted`, `not_administrator` (live count), `final_count_not_available` |
| S3 | Voter sign-in | `/sign-in` | Anyone | UC-8 (UC-13 is reached from S9) | FR-23, FR-24, FR-25, FR-27, FR-28, FR-33, FR-34 (the number is typed here under the journal entry 009 ruling) | `account_not_found`, `code_delivery_failed`, `wrong_sign_in_code` |
| S4 | Administrator sign-in | `/administrator/sign-in` | Anyone | UC-1 | FR-8, FR-14 (entitlement) | `wrong_credentials` |
| S5 | Create a voting form | `/administrator/forms/new` | Administrator | UC-2 | FR-1, FR-9, FR-14, FR-20 (the closing time is set here and changeable later) | `not_administrator` |
| S6 | Manage a voting form | `/administrator/forms/{form_ref}/manage` | Administrator | UC-3, UC-4, UC-5 (and the route to UC-6) | FR-9, FR-10, FR-11, FR-12, FR-14, FR-20, FR-22 | `not_administrator`, `form_not_found`, `form_closed`, `options_frozen` |
| S7 | Delete a voting form | `/administrator/forms/{form_ref}/delete` | Administrator | UC-6 | FR-7, FR-13, FR-14 | `not_administrator`, `form_not_found`, `form_has_ballots` |
| S8 | Create a voter account | `/administrator/accounts/new` | Administrator | UC-7 | FR-31, FR-32, FR-33, FR-34 | `not_administrator`, `phone_taken` |
| S9 | Sign-in code delivery failures | `/administrator/delivery-failures` | Administrator | UC-13 | FR-27 | `not_administrator` |
| S10 | Status page (shared) | the requested URL, HTTP 404 or 500 | Anyone | the `form_not_found` paths of UC-3, UC-4, UC-5, UC-6, UC-9, UC-10, UC-11, UC-12 | FR-9 and the `form_not_found` reference in §3.0 | `form_not_found` |

**Use-case coverage.** All thirteen use cases are served: UC-1 (S4), UC-2 (S5), UC-3 (S1, S6, S10), UC-4 (S6), UC-5 (S6), UC-6 (S7), UC-7 (S8), UC-8 (S3), UC-9 (S2), UC-10 (S2), UC-11 (S2), UC-12 (S2), UC-13 (S9).

### 2.2 Why ten page templates, and not more or fewer

**The count.** Two shared public screens (S1 the list, S2 the voting form), two sign-in screens (S3, S4 — they must be separate doors: ADR-8), four administrator task screens (S5 create a voting form, S6 manage one, S8 create an account, S9 re-issue after a delivery failure), one destructive confirmation (S7), and one shared status template (S10). Ten.

**Why the final count and the live count are not screens of their own.** UC-11 *extends* UC-3 and UC-12 is reached by viewing a closed voting form (R-3 in `docs/03-use-cases.md` §5; UC-12 step 1). A separate count screen would add a second route to the same data, duplicate the selection route, and put a count on a screen whose object is not the voting form. The count regions live on S2, where the form and its phase are.

**Why the create screen and the manage screen are separate.** Creating a voting form is a one-shot act with no object yet; managing one is repeated work on an existing object, with its own protections and its own refusals. Merging them would put a "set the opening time" field where the opening time is read-only, and would mix a creation form with an editor whose controls may be frozen or closed. The create screen therefore uses the same options editor component as the manage screen (specified once, in §3.8), used at creation.

**Why there is no administrator home screen.** The list is the home for everyone; the administrator's affordances are an "Administrator actions" region on it (S1). An administrator's first task after signing in is the same as everyone's — see the voting forms — and a separate administrator dashboard would restate that list.

**Why S7 is a screen and not a modal.** A deletion is irreversible and must be reviewed. A separate page template keeps focus, history and the browser's Back button working predictably; there is no modal dialog anywhere in the interface (§2.3).

**What was deliberately not split.** One screen per change operation (options, closing time) would multiply navigation and refusals without adding a task; both are regions of S6. One screen per refusal would be a page for every code; one status template and one message table (S10, §4.2) cover them.

### 2.3 The navigation shape

The navigation is shaped by the object, not by a menu. A person's task is always "about a voting form" (or about their account, or about a failed sign-in), so the list is the hub, the voting form is the context, and the actions live on the object's own page.

```
┌────────────────────────────────────────────────────────────────────────┐
│ skip link (first focusable): "Skip to main content"                    │
│ header (banner):  [Voting system]      Administrator: … / Voter: …     │
├────────────────────────────────────────────────────────────────────────┤
│ breadcrumb (object pages): Voting forms / {name} [/ Manage | / Delete]  │
│ h1: the page's one topic                                               │
│ status / refusal region (where the page's action can produce one)       │
│ main content: the object and its regions                               │
│ primary action, then secondary actions, then destructive action last    │
└────────────────────────────────────────────────────────────────────────┘
```

Rules the implementer must keep:

1. **One identity area, always visible.** The header carries the session bar: "Administrator: not signed in / signed in" and "Voter: not signed in / signed in to the account ending ****42". Each fact is a separate statement, so a person can always see which door they are in. Links "Voter sign-in" and "Administrator sign-in" appear beside the state that is not signed in.
2. **The list is the hub.** S1 is the home link; every other task screen has "Back to voting forms" or a breadcrumb whose root is the list. The administrator's non-form tasks (S8, S9) are reached from the "Administrator actions" region on S1.
3. **Object pages carry object actions.** S2 carries the ballot/final-count/live-count regions and a link to S6 for an administrator. S6 carries the two change regions and the route to S7. S7 carries the confirmation. The same object is never edited from a list row.
4. **The manage link only appears where the object is.** An administrator reaches S6 from the "Manage" link in an S1 row or from S2; S6 is not a global screen.
5. **No modal dialogs.** The cast review (§4.3), the delete confirmation (S7), the refusal messages and the "frozen options" state are pages or in-page regions. There is no dialog to trap focus, no overlay to dismiss, and no Back behaviour that surprises.
6. **No automatic navigation on input or focus.** Nothing submits when a field changes (WCAG 2.2.1/3.2.1/3.2.2 by design). The only state that changes without a person's input is the countdown reaching zero, which is the phase and is handled in §4.1.
7. **Order of actions.** Primary action last in the region it belongs to; destructive action alone, separated, last on the page. Every page's h1 is its unique title subject.
8. **The session bar's wording is fixed** (§4.6): "Signed in as administrator" / "Signed in to the account ending ****42" / "Not signed in". It never uses a person's name, because none is stored.

### 2.4 What is deliberately not a screen

| Not a screen | Why | Where the capability lives instead |
|---|---|---|
| A separate live-count screen | UC-11 extends viewing a voting form (R-3); a second route to the same count would need its own selection and would put a count on a page whose object is not the form. | S2, live-count region, administrator sign-in and open phase only. |
| A separate final-count screen | UC-12 step 1 reaches the count by viewing a closed voting form; the count belongs beside the form's closed phase. | S2, final-count region. |
| An administrator home or dashboard | The list is the home; a dashboard would restate it and invite counts that are not an authorised cut (ADR-11). | S1 with the "Administrator actions" region. |
| A list of voter accounts, or an account detail screen | Not a capability; `docs/04-architecture.md` §5.2 lists "viewing voter accounts" as deliberately not built, and a who-voted list would be a correlation surface. | Only S8 (create) and S9 (failed sign-ins). |
| An audit-trail viewer | The audit trail is an inspection surface, not a capability; no requirement exposes it (ADR-4; `docs/04-architecture.md` §5.2). | Nothing; the store is inspected directly by the verification group. |
| A who-voted list | The record of which accounts cast a ballot may not show which ballot, and a list of who voted is not a capability (`docs/05-data-model.md` §3.4; ADR-1). | Nothing. |
| Sign-out, profile, settings, change phone number, delete account | Out of scope: no account lifecycle, no sign-out, no operational hardening (ADR-7; `docs/01-requirements.md` §4.3). | Nothing; the sign-in screens state the absence. |
| Search, filter, sort controls or pagination | No requirement states them; no maximum number of voting forms exists and no performance target exists. | The whole list is shown. The limitation is recorded in §10. |
| A help or about screen | The requirements state no help capability, and the limitation copy is placed where it is needed (§5). | Contextual helper text and note panels. |
| A separate page per refusal code | The codes are carried verbatim to the client and mapped to one message table (§4.2); one status template covers the page-level cases. | S10 and the message table. |
| Any test-only control (clock, delivery mode, pause) | ES-6 and ADR-12: a test arrangement may not be customer-visible behaviour. | Nothing; not reachable through the interface. |

---

## 3. The data contract and the screens

### 3.1 Every datum shown, and where it exists in the data model

**Rule.** A screen renders only values the data model stores, values the model's own rules derive from stored values, or the requester's own sign-in state. A value that is not in the model is not invented; if a screen seemed to need one, it is recorded in §11, not added here.

| # | Datum rendered | Where it exists | How the screen gets it | Permitted to cross by | Screens |
|---|---|---|---|---|---|
| D-1 | Voting form name | `voting_form.name` (`docs/05-data-model.md` §3.1) | Stored, read | `docs/04-architecture.md` §2.7 "the voting form's name" | S1, S2, S5, S6, S7 |
| D-2 | Option labels, in presentation order | `option.label`, `option.position` (§3.2) | Stored, ordered by `position` | §2.7 "options" | S2, S5, S6, S7 |
| D-3 | Opening time | `voting_form.opens_at` (§3.1) | Stored instant, rendered in the viewer's zone (§4.7) | §2.7 "opening and closing times" | S2, S5, S6, S7 |
| D-4 | Closing time | `voting_form.closes_at` (§3.1) | Stored instant, rendered in the viewer's zone | §2.7 "opening and closing times" | S2, S5, S6, S7 |
| D-5 | Phase: not yet open / open / closed | Computed by the domain from D-3, D-4 and the server's sampled instant (ADR-3) | Computed, never stored | §2.7 "phase" | S1, S2, S6, S7 |
| D-6 | Time remaining to the closing time (the countdown) | Derived: `closes_at` minus the instant sampled at the response (ADR-3) | Derived, never stored | §2.7 "the remaining interval to the closing time while the form is open" | S2 |
| D-7 | Live count per option | Derived aggregate over `recorded_ballot (form_ref, option_ref)` (§3.3), computed at read (ADR-11); no count is stored | Computed, never stored | §2.7 "the live count, only to a completed administrator sign-in, while the form is open" | S2 (administrator, open) |
| D-8 | Final count per option | Same aggregate over `recorded_ballot` (§3.3), computed at read (ADR-11) | Computed, never stored | §2.7 "the final count, only to a completed sign-in, once the closing time has passed" | S2 (signed in, closed) |
| D-9 | Masked phone number | Derived from `account.phone_number` (§3.5) by the mask rule fixed in §4.6; presentation receives only the masked value (ADR-5) | Derived, never stored | §2.7 "a masked phone number"; FR-33 | S3, S8, S9, session bar |
| D-10 | Account name | `account.name` (§3.5) | Stored, read | Only where `docs/05-data-model.md` §3.7 designs it: the failed-delivery list, joined for the account's name and masked number | S9 only |
| D-11 | Failed-delivery entry | `sign_in` rows with `subject_kind = account`, `state = started`, `delivery_state = failed` (§3.7), joined to D-10 and D-9 | Stored, read | `docs/05-data-model.md` §3.7's designed re-issue list | S9 |
| D-12 | Simulated sign-in code | `audit_event.code_value` for the two simulated code-recording events (§3.8); made available to the sign-in view by the simulated delivery adapter (ADR-4) | Stored in the audit trail until release; supplied by the delivery adapter to the sign-in view and nowhere else | §2.7 "the simulated sign-in code, only in the simulated composition and only on the sign-in screen" | S3 (simulated composition only) |
| D-13 | Refusal code | Produced by the domain policy per operation; no stored record (`docs/02-specification.md` §3.0) | Returned with the refusal; carried to the client unchanged | §2.7 "the refusal code, verbatim" | Every screen |
| D-14 | Ballot-recorded confirmation | The cast operation's outcome; a message only, not a stored record the voter can use (ADR-1; `docs/05-data-model.md` §5.4) | Returned with the success | §2.7 "the confirmation message 'the ballot was recorded'" | S2 |
| D-15 | The requester's own sign-in state | Resolved from the session-scoped sign-in reference in the cookie (§2.7 row 1) to the `sign_in.subject_kind` in `sign_in` (§3.7); a voter's state includes D-9 | Derived from the cookie resolution, never from a client-supplied account value | §2.7 row 1 (the reference the cookie carries); confirmed with `dg-design` as a boundary question (§11, E-4) | Header on every screen |
| D-16 | Voting form reference in the URL | `voting_form.form_ref` (§3.1) | Used only as the selection key; never displayed as a label | Required by the selection route (`docs/04-architecture.md` §5.3, XD-9) | S2, S6, S7 and the links to them |
| D-17 | Viewer's time zone label, and the formatted local time | Not stored: the instants are stored in UTC (§3.1, §8 of the data model); the zone is the viewer's environment | Formatting only; the machine-readable value is the stored instant | Presentation of D-3/D-4 | S2, S5, S6, S7 |
| D-18 | The phase of each voting form on the list | Same computation as D-5, for each form | Computed | `docs/04-architecture.md` §5.3: the list shows names and phases | S1 |

**What no screen renders, although the data model stores it:**

- `recorded_ballot.ballot_nonce` or anything that could identify a ballot.
- Any `ballot_right` row, any account reference, any per-account count or list of who voted. The one `ballot_right` use is the guard inside the cast operation; nothing reads it for display.
- The `audit_event` rows, except D-12's simulated code through the delivery adapter; the audit trail is not a screen.
- `administrator_identity.credential_verifier` or the administrator secret in plaintext.
- `account.phone_number` in full. FR-33 and ADR-5: the only phone representation presentation can obtain is the masked value.
- Any stored count, stored phase or timestamp: none exists (`docs/05-data-model.md` §5.2); the interface must not imply one.

**The one number the model does not make a column.** The countdown (D-6) and the counts (D-7, D-8) are derived, not stored. That is not a gap: `docs/05-data-model.md` §5.2 and ADR-11 require the count to be made from the recorded ballots, and ADR-3 requires the countdown to be derived from `closes_at` and the sampled instant. The interface adds no stored value and no second source.

### 3.2 Shared page patterns and states

These patterns are specified once and referenced by every screen.

**P-1 — The header and session bar.** Banner with the home link "Voting system" and the session bar (§4.6). The session bar's two statements: "Administrator: not signed in / signed in" and "Voter: not signed in / signed in to the account ending ****42". Links: "Administrator sign-in", "Voter sign-in" beside the state that is not signed in.

**P-2 — The breadcrumb.** On S2, S6, S7: `Voting forms / {name}` with "Voting forms" linking to S1; the current page's name as plain text. On S5, S8 and S9: a "Back to voting forms" link at the top instead of a breadcrumb (their object is not a voting form).

**P-3 — The h1.** One h1 per page, the page's unique topic. The document title is `{h1} — Voting system`, except S10, whose title is the status.

**P-4 — The phase block.** Used on S1 (as a badge per row), S2, S6, S7. Three states with fixed wording:
- "Not yet open for voting." + the opening time.
- "Open for voting." + the countdown block (S2 only) + the closing time.
- "Voting on this voting form has closed." + the closing time + "A closed voting form cannot be reopened for voting."
Every phase statement is text; the badge colour is never the only cue (WCAG 1.4.1). The phase is always the server's phase for the response that rendered the page.

**P-5 — The refusal region.** A `role="alert"` block placed immediately above the control or region that caused it, never only at the top of the page. Focus moves to it when it appears. It always states three things: what happened, what did **not** happen, and what to do next. Full rules in §4.2.

**P-6 — The status region.** A `role="status"` block for a success or a change of state (polite announcement), placed where the result belongs. E.g. "The closing time was changed to 8 Dec 2026, 18:00:00 (Asia/Shanghai). Voting on this voting form is now open."

**P-7 — The note panel.** A non-alarming panel (colour token `note-bg`) for the honesty copy (§5) and for the consequence notes on S5/S6/S8. It is not an error; it is not a warning. Its heading states the subject ("What this step does and does not prove").

**P-8 — Loading state.** Every region that fetches data after the page loads shows a text status in a `role="status"` region with `aria-busy="true"`, e.g. "Loading the final count…". Every in-page action disables its own control and changes its label, e.g. "Casting ballot…", "Saving options…", "Re-issuing sign-in code…". No spinner, no skeleton, no animation (§8). A full-page navigation has no designed loading state: the server renders the page and the browser's own progress indicator applies.

**P-9 — Empty state.** Each list and each editor has a stated empty state: it says there is nothing, what that means, and (only for an administrator who can act on it) the action that creates the first item. It never shows a blank region or a zero-length list with no explanation.

**P-10 — Transport-failure state.** A request that fails without a refusal code is a system fault, not a refusal (`docs/04-architecture.md` §8 note 2). The region shows: "The request did not complete." plus what is known and what to do; for a write whose outcome is unknown, the safe-retry guidance of §4.4. It never claims an operation succeeded or that nothing happened when the client cannot know.

**P-11 — Administrator-required state.** On S5–S9, when the requester is not signed in as administrator, the page renders the h1, a message "Sign in as administrator to use this page." and the link to S4. This is a navigation affordance, not a refusal; the application still refuses any operation reached without the entitlement (`not_administrator`). It is not a permission claim.

**P-12 — Already-signed-in state.** On S3, if the requester already has a completed voter sign-in: "You are already signed in to the account ending ****42." + "This sign-in lasts until you close the browser. There is no sign-out." + "Continue to voting forms" (or the return link). On S4, the equivalent administrator state. The form is not shown again.

**P-13 — Not-found state.** S10 renders: h1 "Voting form not found" (or "Page not found"), a sentence that the referenced object does not exist or may have been deleted, that nothing was changed, and a "Back to voting forms" link. It is served with HTTP 404.

**P-14 — The signed-in replacement warning.** If a person already has a completed sign-in of the other kind, the sign-in screen states it before the form: "You are signed in as administrator in this browser. Signing in as a voter will replace that sign-in." (and the reverse). This is the session model's consequence (§4.6); it is not a refusal.

**P-15 — The disabled control with a stated reason.** A disabled control is accompanied by the text that says why it is disabled (e.g. "Choose one option to continue.", "The options are frozen because the voting form has opened."). WCAG 1.4.3 exempts inactive controls (the measured disabled pair is in §6.3), so the explanatory text is normal, full-contrast text rather than a faint label.

**P-16 — One action at a time.** Each submit control is disabled and relabelled while its request is in flight; the page never applies an optimistic result; nothing is claimed until the response arrives (§4.8).

### 3.3 S1 — Voting forms (list)

**Purpose.** Let a person find and select the voting form they need. This is the selection route that UC-3 step 1 and UC-9 step 1 assume and that `docs/04-architecture.md` §5.3 provides (XD-9). It is also the home screen and the administrator's hub.

**Use cases.** UC-3 step 1 (select), UC-9 step 1 (select); entry to UC-1 and UC-8. It adds no use case of its own.

**Data.** D-1 (name), D-5 (phase), D-16 (form reference in each row's link). No counts, no times on the list.

**Elements.**

| # | Element | Content and behaviour | Data |
|---|---|---|---|
| S1-E1 | Header and session bar | P-1; "Administrator sign-in" / "Voter sign-in" links beside the unsigned state | D-15 |
| S1-E2 | h1 | "Voting forms" | — |
| S1-E3 | List | One row per voting form: the form name as the primary link to S2, followed by the phase badge (P-4). The rows are in name order (a display sort; the reference is the stable tie-break and is not shown). No timestamps are shown because none is stored. | D-1, D-5, D-16 |
| S1-E4 | Row for an administrator | The same row plus a "Manage" link to S6. It is shown only when the current sign-in is an administrator sign-in. | D-15 |
| S1-E5 | Administrator actions region | Shown only when the current sign-in is an administrator sign-in: links "Create voting form" (S5), "Create voter account" (S8), "Sign-in code delivery failures" (S9). | D-15 |
| S1-E6 | Status region | For the empty state and the transport-failure state (P-9, P-10) | — |

**Actions.** Select a voting form (go to S2); for an administrator, manage one, create a voting form, create a voter account, open the delivery-failure list. There is no action on the list itself that changes data.

**States.**

- **Default:** the list of rows, or the empty state.
- **Empty:** "No voting forms have been created yet." For an administrator: "No voting forms have been created yet. Create the first voting form." with the link. For anyone else: "No voting forms have been created yet. The administrator creates them." (The administrator is the only actor who can create one; there is no self-service.)
- **Loading:** P-8, "Loading voting forms…".
- **Transport failure:** P-10, "The voting forms could not be loaded. Reload to try again." + "Reload" link. Nothing is shown from a failed read.
- **Refusals:** none on this screen. A stale row link leads to S2 with `form_not_found` and S10.
- **Not signed in / voter signed in:** identical list; no administrator affordances (S1-E4, S1-E5 absent).

**Must never show.** Counts of any kind; the opening or closing time; an account's data; a who-voted state; any ballot or audit value.

### 3.4 S2 — Voting form (view, ballot, counts)

**Purpose.** Present the voting form's options, phase and countdown (UC-9); collect and confirm one ballot (UC-10); present the live count to the administrator while open (UC-11); present the final count to a signed-in person after closing (UC-12).

**Use cases.** UC-9, UC-10 (includes UC-9), UC-11, UC-12.

**Data.** D-1, D-2, D-3, D-4, D-5, D-6, D-7, D-8, D-9 (the signed-in account, in the ballot review only), D-13, D-14, D-15, D-16, D-17.

**Elements, in document order.**

| # | Element | Content and behaviour | Data |
|---|---|---|---|
| S2-E1 | Header and session bar | P-1 | D-15 |
| S2-E2 | Breadcrumb | P-2: "Voting forms / {name}" | D-1 |
| S2-E3 | h1 | The voting form name | D-1 |
| S2-E4 | Phase block | P-4. Open: the phase statement, the countdown block (S2-E5) and the closing time. Not open: the phase statement and the opening time; the closing time is also shown, with the sentence "The closing time may be changed by the administrator until the voting form closes." (gap G-10 permits the fixed times; no countdown value appears.) Closed: the closed statement, the closing time, and "A closed voting form cannot be reopened for voting." | D-3, D-4, D-5 |
| S2-E5 | Countdown block (open only) | Label "Time remaining to the closing time:" + the value in the format of §4.1 (a large monospaced-figure value, `01:23:45`, or `D days, HH:MM:SS` when 24 hours or more remain) + "Closes at {closing time} ({zone})." + the line "The countdown is a display of the time remaining; the system decides whether a ballot is accepted." No live-region announcement per tick (§4.1). | D-6, D-4 |
| S2-E6 | Options — static | When the form is not open (or the person cannot see a ballot control), the options are a plain list in presentation order. If there are no options: "This voting form has no options." | D-2 |
| S2-E7 | Ballot region — signed-out | When the form is open and there is no completed voter sign-in: the options are presented as a static list (S2-E6) and the region says "Sign in to cast a ballot on this voting form." + "Voter sign-in" link (S3, carrying the return to this voting form). | D-5, D-15 |
| S2-E8 | Ballot region — signed in | When the form is open and the sign-in is a completed voter sign-in: a `fieldset` with `legend` "Choose one option", one native radio button per option (label = the option label; the label is a full-height clickable area), the instruction "Choose one option to continue.", and the "Review your ballot" button. The button is disabled until an option is chosen, with the stated reason (P-15). If the form has no options: "This voting form has no options, so no ballot can be cast on it." | D-2, D-5 |
| S2-E9 | Review state (in page) | After "Review your ballot": h2 "Review your ballot"; "You are about to cast a ballot for: {option label}." + "Casting a ballot records it permanently. It cannot be changed or removed after it is cast." + "Casting as the account ending ****42." + "Cast ballot" (primary) and "Change selection" (secondary). The countdown remains visible above. | D-2, D-9 |
| S2-E10 | Casting state | The "Cast ballot" button is disabled and relabelled "Casting ballot…"; the region has `aria-busy="true"`; the selection is preserved; nothing else changes (P-16). | — |
| S2-E11 | Confirmation state (for this response only) | Replaces S2-E8/S2-E9: "Your ballot was recorded." + "A recorded ballot cannot be changed or removed. There is no confirmation code to save." + "You can see the final count after the voting form closes." + links "Back to voting forms" and "View this voting form". If the response also carries the option: "Recorded: {option label}." | D-2, D-14 |
| S2-E12 | Live-count region (administrator sign-in, open phase only) | h2 "Live count (administrator only)"; a per-option list including options with zero; the sentence "This is the current number of recorded ballots per option." + "Refresh live count" button. No auto-refresh. The region is absent for every other requester. | D-7, D-2 |
| S2-E13 | Final-count region (closed phase only) | h2 "Final count". If there is a completed sign-in (the architecture §5.1 reading, "any completed sign-in"): a per-option list with the count, including zero, and "The count is made from the recorded ballots and does not change while it is displayed." If there is no sign-in: "Sign in to see the final count after the closing time." + the voter and administrator sign-in links. | D-8, D-2 |
| S2-E14 | Administrator action | When the sign-in is an administrator sign-in: "Manage this voting form" link to S6, placed after the public content and the count regions. | D-1, D-15 |
| S2-E15 | Status and refusal regions | P-5/P-6 where each region's action can produce a result | D-13 |

**Actions.** Choose one option and review it; cast the ballot; refresh the live count (administrator, open); go to the voter sign-in; go to S6 (administrator); refresh or reload the page.

**States.**

- **Default by phase:** not open (static options, no countdown, no ballot, no count); open (countdown, ballot or sign-in prompt, live count for the administrator); closed (closed statement, static options, final count or sign-in prompt, no live count, no ballot).
- **Empty:** zero options. The form still shows its phase and countdown; the ballot region states that no ballot can be cast; an open zero-option form is a truthful dead end (gap G-7), not an error.
- **Loading:** the page as P-8; the count regions separately as P-8 ("Loading the live count…", "Loading the final count…").
- **Transport failure:** P-10 for the page ("This voting form could not be loaded. Reload to try again."); for a count region ("The live count could not be loaded. Retry." or, after a successful earlier read, "The live count could not be refreshed. The numbers shown may be out of date." + "Retry"). The count numbers are never silently kept as if current.
- **Refusals:** see the message table in §4.2. This screen can show `form_not_found` (via S10), `not_signed_in`, `form_not_open`, `form_closed`, `invalid_option`, `multiple_options`, `already_voted`, `not_administrator` (live count), `final_count_not_available`.
- **The zero state on the way out (ruling, journal entry 012).** A page that is open when the closing instant arrives shows `00:00:00` before it changes to the closed state, so the number does not jump from `00:00:01` to nothing. A page *loaded* at or after the closing instant shows the closed state directly and never renders a countdown, because there is nothing left to count down. The two moments are different, and the verification constraint C-16 that forbids omitting the zero state is reconciled with this by that distinction rather than by one of them giving way.
- **Countdown at zero:** §4.1. The screen changes to the closed state when the server says so, or to the "check the voting form" state if the re-request fails.
- **Confirmation:** S2-E11. It is not re-shown after a reload (nothing is stored to show it; §4.3).

**Must never show.** The live count to anyone but a completed administrator sign-in; any count while a voter is the requester; the final count before the closing time; a per-account "you have voted" state; the full phone number; any ballot reference, nonce or value the voter could keep; a stored phase or a stored count.

### 3.5 S3 — Voter sign-in

**Purpose.** UC-8: start a voter sign-in with the account's phone number, present the sign-in code delivered by the configured route, complete the sign-in only when the correct code is presented, and state the phone limitation truthfully (§5).

**Use cases.** UC-8; UC-13 is reached from S9 and its effect is seen here as a re-issued code or a new text message.

**Data.** D-9 (masked phone of the identified account), D-12 (simulated code, simulated composition only), D-13, D-15.

**Elements.**

| # | Element | Content and behaviour | Data |
|---|---|---|---|
| S3-E1 | Header and session bar | P-1 | D-15 |
| S3-E2 | Back link | "Back to voting forms" (or the return target's link) | — |
| S3-E3 | h1 | "Voter sign-in" | — |
| S3-E4 | Start state: step label | "Step 1 of 2: the phone number on your account" | — |
| S3-E5 | Start state: phone field | Label "Phone number on your account"; helper "Type it exactly as it was entered for your account, including spaces and symbols."; `type="tel"`, `autocomplete="tel"`; no placeholder and no format validation (gap G-11: no format rule is invented). Required. | D-15 |
| S3-E6 | Start state: submit | "Start sign-in" (primary) | — |
| S3-E7 | Note panel | §5.2's copy (the limitation), placed after the form | — |
| S3-E8 | Cross-link | "Are you an administrator? Administrator sign-in." | — |
| S3-E9 | Replacement warning | P-14, if the browser holds a completed administrator sign-in | D-15 |
| S3-E10 | Code state: step label | "Step 2 of 2: the sign-in code" | — |
| S3-E11 | Code state: account statement | "A sign-in code was generated for the account ending ****42." | D-9 |
| S3-E12 | Code state: simulated code panel | Only in the simulated composition: "Sign-in code (shown on screen because delivery is simulated until release): {code}" + the one-line limitation note of §5.2. The code is rendered exactly as the simulated delivery adapter supplies it and is never placed anywhere else. | D-12 |
| S3-E13 | Code state: release statement | Only in the release composition: "A sign-in code has been sent as a text message to the phone number on this account. Enter it below." No code value is rendered anywhere. | — |
| S3-E14 | Code field and submit | Label "Sign-in code"; text input; "Complete sign-in" (primary); "Use a different phone number" (returns to the start state). | — |
| S3-E15 | Completion | On success the browser is sent to the return target (the voting form the person came from, if it still exists; otherwise S1). The session bar then states the completed sign-in. No separate success page and no cross-request message are used. | D-15 |
| S3-E16 | Status and refusal regions | P-5/P-6 | D-13 |

**Actions.** Start sign-in; complete sign-in; start again with a different number; go to the administrator sign-in. There is no "resend code" action: re-issue is the administrator's operation (UC-13), not the voter's.

**States.**

- **Default (start):** S3-E4 to S3-E8.
- **Code pending:** if this browser already has a started but incomplete voter sign-in, the page renders the code state instead of the start state (refresh-safe; the state is the server's).
- **Simulated vs release:** the code panel is present only in the simulated composition; the release composition shows the release statement and no code value anywhere.
- **Already signed in as a voter:** P-12 (no form; a "Continue" link).
- **Already signed in as an administrator:** P-14 replacement warning before the form.
- **Loading:** "Starting sign-in…" / "Completing sign-in…" (P-8).
- **Transport failure:** P-10; the typed value is kept in place, so it does not have to be retyped.
- **Refusals:** `account_not_found` (start), `code_delivery_failed` (code state), `wrong_sign_in_code` (code state). Exact messages and placement in §4.2.
- **Empty:** not applicable; a sign-in has no list.

**Must never show.** The account name (not on the interface's phone boundary; only the masked number identifies the account here); the full phone number; the sign-in code in the release composition or anywhere but this screen; a countdown or expiry for the code (none exists, ADR-7); any claim that the phone is verified; any administrator operation.

### 3.6 S4 — Administrator sign-in

**Purpose.** UC-1: let the person with the administrator secret sign in as administrator, and make the entitlement and its separation from voter sign-in visible.

**Use cases.** UC-1.

**Data.** D-13, D-15. No name is stored or shown (`administrator_identity` has no name: `docs/05-data-model.md` §3.6).

**Elements.**

| # | Element | Content and behaviour | Data |
|---|---|---|---|
| S4-E1 | Header and session bar | P-1 | D-15 |
| S4-E2 | Back link | "Back to voting forms" | — |
| S4-E3 | h1 | "Administrator sign-in" | — |
| S4-E4 | Replacement warning | P-14, if the browser holds a completed voter sign-in | D-15 |
| S4-E5 | Secret field | Label "Administrator secret"; `type="password"`, `autocomplete="current-password"`; helper "The secret set when the system was installed." | — |
| S4-E6 | Submit | "Sign in as administrator" (primary) | — |
| S4-E7 | Note | "The administrator secret is set when the system is installed. There is no in-system reset; if it is lost, the operator must set it again." (ADR-8's accepted operational risk, stated rather than hidden.) | — |
| S4-E8 | Cross-link | "Looking to vote? Voter sign-in." | — |
| S4-E9 | Already-signed-in state | P-12 (administrator version): "You are already signed in as administrator." + links "Back to voting forms", "Create voter account", "Sign-in code delivery failures". | D-15 |
| S4-E10 | Status and refusal regions | P-5/P-6 | D-13 |

**Actions.** Sign in; go to the voter sign-in; go to the voting forms. There is no secret-reset, no account-creation and no second-administrator control.

**States.**

- **Default:** S4-E4 to S4-E8.
- **Already signed in as administrator:** P-12.
- **Already signed in as a voter:** P-14 replacement warning.
- **Loading:** "Signing in as administrator…" (P-8).
- **Transport failure:** P-10.
- **Refusals:** `wrong_credentials`. Exact message in §4.2. The secret field is cleared on refusal (the one credential exception in §4.2).
- **Success:** the browser is sent to S1; the session bar states "Signed in as administrator." No separate success page.

**Must never show.** The administrator secret or any part of it; an administrator name (none is stored); any account data; any claim that this sign-in also signs the person in as a voter (it does not: ADR-8).

### 3.7 S5 — Create a voting form

**Purpose.** UC-2: let a signed-in administrator create a voting form with the details the design defines: a name, an opening time, a closing time and the initial options (zero or more). Which details creation supplies is a design matter (FR-9); the model stores exactly these.

**Use cases.** UC-2.

**Data.** D-1, D-2, D-3, D-4 (the values being created); D-13, D-15.

**Elements.**

| # | Element | Content and behaviour | Data |
|---|---|---|---|
| S5-E1 | Header and session bar | P-1 | D-15 |
| S5-E2 | Back link | "Back to voting forms" | — |
| S5-E3 | h1 | "Create a voting form" | — |
| S5-E4 | Name field | Label "Name"; helper "This name is shown to voters. Names need not be unique, but two voting forms with the same name are hard to tell apart." Required. | D-1 |
| S5-E5 | Opening time field | Label "Opening time"; a local date-and-time control; helper "The moment the voting form starts accepting ballots. It cannot be changed after creation." Required. | D-3 |
| S5-E6 | Closing time field | Label "Closing time"; a local date-and-time control; helper "The countdown targets the closing time. A closing time in the past closes the voting form immediately. A closing time at or before the opening time means the voting form never opens. The closing time can be changed later while the voting form has not closed." Required. | D-4 |
| S5-E7 | Options editor | The shared editor specified in §3.8 (S6-E8), used with an empty option list. | D-2 |
| S5-E8 | Submit / cancel | "Create voting form" (primary); "Cancel and return to voting forms" (secondary link). | — |
| S5-E9 | Status and refusal regions | P-5/P-6 | D-13 |
| S5-E10 | No other fields | There is no description, instructions or "about" field: the model stores none (§11, E-1). | — |

**Actions.** Create the voting form; add, remove and reorder options before submitting; cancel.

**States.**

- **Default:** the empty form, an empty options editor, and the helper text.
- **Empty:** the options editor starts with zero options and may stay empty ("You may create a voting form with no options, but no ballot can be cast on it.").
- **Input errors (transport-level, not refusal codes):** "Enter a name.", "Enter an opening time.", "Enter a closing time.", "Every option needs a label. Remove the empty option or give it a label." Field-level messages beside the field; the first invalid field is focused; all values are kept. `docs/04-architecture.md` §5.3 treats malformed creation input as a transport-level input error; these are those errors, not refusals.
- **Loading:** "Creating voting form…" (P-8).
- **Transport failure:** P-10's unknown-outcome message: "The request did not complete, so the voting form may or may not have been created. Look at the voting form list before trying again." All values stay in place.
- **Refusals:** `not_administrator` only (the page-level administrator-required state normally prevents it; the refusal covers a stale page). Exact message in §4.2.
- **Success:** the browser is sent (HTTP 303 to a GET) to S6 for the created form. No cross-request success message is invented; the voting form's presence on its manage screen is the confirmation.

**Must never show.** A field for a datum the model does not store (description, instructions, a maximum, a total, an "active" flag); a count; any account data.

### 3.8 S6 — Manage a voting form

**Purpose.** UC-3, UC-4 and UC-5: show the voting form and expose the only two changes the design permits — the option set before opening, and the closing time while the voting form has not closed — plus the route to deletion. Every protection is stated before it is hit.

**Use cases.** UC-3, UC-4, UC-5; route to UC-6.

**Data.** D-1, D-2, D-3, D-4, D-5, D-13, D-15. No counts are shown on this screen; the live count is on S2.

**Elements.**

| # | Element | Content and behaviour | Data |
|---|---|---|---|
| S6-E1 | Header and session bar | P-1 | D-15 |
| S6-E2 | Breadcrumb | P-2: "Voting forms / {name} / Manage" | D-1 |
| S6-E3 | h1 | "Manage: {name}" | D-1 |
| S6-E4 | Phase and times block | P-4 plus "Opening time: … " and "Closing time: …", read-only. No countdown (the countdown is on S2; this screen does not run a second countdown). | D-3, D-4, D-5, D-17 |
| S6-E5 | Details note | "The name and opening time are set at creation and cannot be changed." (Architecture §5.2: no other change to a voting form exists.) | D-1, D-3 |
| S6-E6 | Options region | h2 "Options". Before opening: the options editor (S6-E8). After opening but not closed: the saved options as a read-only list and "The options are frozen because the voting form has opened. They cannot be changed." (theme `status`). Closed: the saved options read-only and "The voting form has closed. No change to it is possible." | D-2, D-5 |
| S6-E7 | Options region — stale refusal | If a save returns `options_frozen` or `form_closed`, the refusal appears above the editor; the editor keeps the entered labels in place, the save control is disabled, and a "Discard changes and show the saved options" link restores the read-only form. Nothing typed is discarded silently. | D-13 |
| S6-E8 | The options editor component | A list of rows. Each row: a label text input, "Move up" and "Move down" buttons (disabled at the ends), and a "Remove" button. Below: "Add option" button. Below: "Save options" (primary) — present only before opening. Empty state: "No options yet. A voting form with no options cannot accept any ballot." + "Add option". The order of rows is the presentation order (`option.position`). No drag-and-drop is designed (it is not keyboard-operable without extra work; buttons are). Validation: a blank label is an input error, not a refusal ("Every option needs a label. Remove the empty option or give it a label."). | D-2 |
| S6-E9 | Closing-time region | h2 "Closing time". While not closed: a local date-and-time field pre-filled with the stored closing time; "Save closing time" (primary); helper notes: "The countdown and the moment ballots stop being accepted both follow the changed closing time. A closing time in the past closes the voting form immediately; a closing time at or before the opening time means the voting form never opens." Closed: the closing time read-only and "The voting form has closed. Its closing time cannot be changed and it cannot be reopened for voting." | D-4, D-5 |
| S6-E10 | Closing-time region — stale refusal | If a save returns `form_closed`, the refusal appears in the region; the entered value stays in the field; the save control is disabled; "Nothing was changed." | D-13 |
| S6-E11 | Delete region | "Delete this voting form…" link to S7 + "A voting form that holds recorded ballots cannot be deleted. A voting form that holds none may be deleted, including one that is open or closed." (FR-13 notes.) | D-5 |
| S6-E12 | Status and refusal regions | P-5/P-6 in each region | D-13 |

**Actions.** Save the option set (before opening only); save the closing time (while not closed only); go to the delete confirmation; go back to the voting form or the list.

**States.**

- **Default by phase:** before opening — both regions editable; open — options read-only, closing time editable; closed — both read-only, delete still reachable (a closed voting form that holds no recorded ballots may be deleted; FR-13 notes).
- **Empty:** options empty (S6-E8's empty state).
- **Loading:** per region — "Saving options…", "Saving closing time…" (P-8).
- **Transport failure:** per region P-10; the entered values stay in place; for the options and closing-time writes, retrying is idempotent (the replacement set / the same instant), so the message says "Try again; the saved state is replaced as a whole" and no duplicate is created.
- **Refusals:** `not_administrator` (page-level prompt normally; the refusal for a stale page), `form_not_found` (S10), `form_closed` (closing-time region; stale page), `options_frozen` (options region; stale page). Exact messages in §4.2.
- **Success:** in-place status region: "The options were changed. The voting form now has {n} options." / "The closing time was changed to {time} ({zone}). Voting on this voting form is now {phase}." The success message for the closing time also says: "A voter who is already viewing the voting form sees the change when that page next reloads or checks it." (This is the honest consequence of the display-only countdown; §4.1 and §4.5.)

**Must never show.** A count (live or final); a who-voted state; the full phone number; an account's data; a change to the name or opening time (no control exists); a delete control for an object that is not this one.

### 3.9 S7 — Delete a voting form

**Purpose.** UC-6: confirm the irreversible deletion and surface the protection on recorded ballots.

**Use cases.** UC-6.

**Data.** D-1, D-2, D-5, D-13, D-15.

**Elements.**

| # | Element | Content and behaviour | Data |
|---|---|---|---|
| S7-E1 | Header and session bar | P-1 | D-15 |
| S7-E2 | Breadcrumb | P-2: "Voting forms / {name} / Delete" | D-1 |
| S7-E3 | h1 | "Delete this voting form?" | — |
| S7-E4 | Explanation | "You are about to delete the voting form {name} and its options. This cannot be undone. No recorded ballots are deleted: if this voting form holds a recorded ballot, the system refuses the deletion and nothing changes." | D-1, D-2 |
| S7-E5 | Warning panel | The same protection restated as a warning, not as an error. | — |
| S7-E6 | Buttons | "Delete the voting form" (danger) and "Cancel" (secondary link back to S6). | — |
| S7-E7 | Status and refusal regions | P-5/P-6 | D-13 |

**Actions.** Delete the voting form; cancel. There is no typed confirmation of the name (the action is a single, clearly labelled destructive button after a review page; typing the name again is friction without a requirement).

**States.**

- **Default:** S7-E4 to S7-E6.
- **Loading:** "Deleting voting form…" (P-8).
- **Transport failure:** P-10's unknown-outcome message: "The request did not complete, so we cannot say whether the voting form was deleted. Look at the voting form list." + link.
- **Refusals:** `form_has_ballots` (the message; the destructive and cancel buttons are replaced by "Back to the voting form" and "Manage this voting form"); `not_administrator` (page-level prompt or refusal); `form_not_found` (S10: "This voting form no longer exists. Nothing was deleted.").
- **Success:** the browser is sent to S1. The deleted form is absent from the list; that is the confirmation. No cross-request success message is invented.

**Must never show.** A count of the ballots the voting form may hold (not an authorised read; §11 E-6); the full phone number; any account data.

### 3.10 S8 — Create a voter account

**Purpose.** UC-7: create an account with a name and exactly one phone number, surface `phone_taken`, and state the two limitations that matter at this moment (the number is not verified; two accounts may belong to one person).

**Use cases.** UC-7.

**Data.** D-9 (masked phone after creation), D-13, D-15.

**Elements.**

| # | Element | Content and behaviour | Data |
|---|---|---|---|
| S8-E1 | Header and session bar | P-1 | D-15 |
| S8-E2 | Back link | "Back to voting forms" | — |
| S8-E3 | h1 | "Create a voter account" | — |
| S8-E4 | Name field | Label "Name"; helper "Two accounts may have the same name; the phone number is what distinguishes them." Required. | — |
| S8-E5 | Phone field | Label "Phone number"; helper "Stored exactly as typed. The voter must type it exactly the same way to sign in. Each phone number belongs to exactly one account."; `type="tel"`, `autocomplete="tel"`. Required. | — |
| S8-E6 | Honesty note | "The system uses this number to deliver sign-in codes. It does not verify that the number belongs to the voter. One phone number belongs to one account, but the system cannot tell whether two accounts belong to the same person." (§5.3.) | — |
| S8-E7 | Submit | "Create account" (primary). | — |
| S8-E8 | Success panel | "The account was created. The phone number, shown masked, is ********42. Sign-in codes will be delivered to it." + "Create another account" (returns to an empty form) and "Back to voting forms". The masked number is the only phone value rendered. | D-9 |
| S8-E9 | Status and refusal regions | P-5/P-6 | D-13 |

**Actions.** Create the account; create another; go back.

**States.**

- **Default:** the empty form.
- **Input errors (transport-level):** "Enter a name.", "Enter a phone number." beside the fields; the first invalid field is focused; values kept.
- **Loading:** "Creating account…" (P-8).
- **Transport failure:** "The request did not complete, so the account may or may not have been created. Try again with the same details: if the account was created, the same phone number will be refused as already in use, which shows that it exists."
- **Refusals:** `phone_taken` ("That phone number already belongs to an account. The account was not created. Each phone number belongs to exactly one account; enter a different number." — the phone field is cleared, the name is kept; §4.2's exception); `not_administrator` (page-level prompt or refusal).
- **Success:** S8-E8.

**Must never show.** The full phone number as a rendered value (it exists only in the live input while the administrator types it; §4.2's exception and §6.10); the sign-in code; another account's data; a uniqueness check on names (names need not be unique).

### 3.11 S9 — Sign-in code delivery failures

**Purpose.** UC-13: let a signed-in administrator identify a sign-in whose code delivery failed and re-issue the code, without ever seeing the code.

**Use cases.** UC-13.

**Data.** D-10, D-9, D-11, D-13, D-15. No timestamps: `sign_in` has no timestamp and `audit_event` has no event time (`docs/05-data-model.md` §3.7, §3.8).

**Elements.**

| # | Element | Content and behaviour | Data |
|---|---|---|---|
| S9-E1 | Header and session bar | P-1 | D-15 |
| S9-E2 | Back link | "Back to voting forms" | — |
| S9-E3 | h1 | "Sign-in code delivery failures" | — |
| S9-E4 | Explanation | "These sign-ins could not receive their sign-in code. Re-issuing generates a new code and delivers it again. The code is not shown to you." + "The system does not record when a delivery failed, so this list shows no times and its order is not a recency order." (The second sentence states an absence rather than leaving it looking broken.) | — |
| S9-E5 | List | One entry per failed sign-in: the account name and the masked phone number (the data model §3.7 designs the list with exactly these), and a "Re-issue sign-in code" button. | D-10, D-9, D-11 |
| S9-E6 | Empty state | "No sign-in code deliveries have failed." + "Failed deliveries appear here so you can re-issue the code." | — |
| S9-E7 | Success status | Simulated: "A new sign-in code was generated and is available on the voter's sign-in screen. Delivery is simulated until release." Release: "A new sign-in code was generated and sent as a text message." + "The voter can now complete sign-in with the new code." The entry leaves the list because the delivery state is no longer failed. | D-13 |
| S9-E8 | Re-issue failure | "The new sign-in code could not be delivered again. The failure is recorded and the sign-in remains on this list. You can try again." (UC-13 A1: the voter is never silently blocked.) | D-13 |
| S9-E9 | Status and refusal regions | P-5/P-6 | D-13 |

**Actions.** Re-issue one sign-in's code; go back.

**States.**

- **Default:** the list.
- **Empty:** S9-E6.
- **Loading:** "Loading delivery failures…" and "Re-issuing sign-in code…" (P-8).
- **Transport failure:** "The delivery failures could not be loaded. Reload to try again." / for a re-issue, "The request did not complete, so we cannot say whether the code was re-issued. Reload this list to see whether the entry is still there." (If it is gone, the delivery succeeded.)
- **Refusals:** `not_administrator` (page-level prompt or refusal). No other refusal code is defined for the re-issue (`docs/04-architecture.md` §8 note).
- **No failure reason:** the list cannot say why delivery failed (no reason is stored; §11, E-2). It says only that it failed.

**Must never show.** The sign-in code or any code value; the full phone number; account data beyond the name and masked number; the audit trail; a list of who voted.

### 3.12 S10 — Status page

**Purpose.** A shared page template for a reference that does not exist and for an unknown route: say what is not there, that nothing was changed, and how to get back. It carries no task of its own.

**Use cases.** The `form_not_found` paths of UC-3, UC-4, UC-5, UC-6, UC-9, UC-10, UC-11 and UC-12.

**Data.** None beyond the message. It never guesses why the object is gone (no tombstones are stored; "may have been deleted" is as specific as the model allows).

**Elements.**

| # | Element | Content and behaviour |
|---|---|---|
| S10-E1 | Header and session bar | P-1 |
| S10-E2 | h1 | "Voting form not found" (or "Page not found" for an unknown route) |
| S10-E3 | Explanation | "No voting form with that reference exists. It may have been deleted. Nothing was changed." For a ballot attempt: add "No ballot was recorded." For a change or delete attempt: "Nothing was changed." |
| S10-E4 | Link | "Back to voting forms" |

**States.** One state: the status. HTTP 404. The page is not a refusal region (there is no control to return to); it is the page.

**Must never show.** A guess about who deleted the object or when; any account data; a count.

---

## 4. Interaction decisions

### 4.1 The countdown: one target, one display, one server decision

**The decisions.** The countdown has a single target, the closing time (journal entry 005, D-COUNTDOWN). It updates on the page without a reload (gap G-5 answer: yes). Before the opening time there is no countdown value; the phase is stated and fixed opening and closing times may be shown (gap G-10 answer: they are shown, as stored values). At the closing time it reads zero, and after the closing time no positive remaining time is shown (FR-16 AC-16.3/AC-16.4). What is shown after closing (gap G-3) is fixed here: the closed phase statement, the closing time, the final count for a signed-in person, and no ballot control.

**Format and display granularity (this fixes the "equals" of FR-16 AC-16.1).** The design fixes the display granularity at **one second**.
- Less than 24 hours remain: `HH:MM:SS`, e.g. `01:23:45`.
- 24 hours or more remain: `D days, HH:MM:SS`, e.g. `2 days, 04:10:09`.
- The value is the remaining interval sampled at the response minus the monotonic time elapsed since the response, floored to whole seconds; it is clamped at zero and never shows a negative value.
- The displayed value is equal to the server's sampled interval within the one-second display granularity and the network and clock error. The audit will measure the displayed value against the server's sampled interval and record the difference; a difference greater than 2 seconds at the observation instant is a finding against this design or the client. No test in this round measures it.
- The display carries a static description: "The countdown is a display of the time remaining; the system decides whether a ballot is accepted."

**Updating without a reload (gap G-5).** Once the response has fixed an anchor (the sampled remaining interval and a monotonic timestamp), the page recomputes the value once per 1,000 ms from that anchor. It does not accumulate error by subtracting from the previous displayed value. It does not re-request the server for every tick. It requires scripting; a no-scripting fallback is not designed (§8).

**At zero — the exact behaviour.**
1. When the computed remaining time reaches zero, the page shows `00:00:00` for at most one tick and performs **one in-page re-request of the same voting form view**. It does not simply declare the voting form closed, because the administrator may have changed the closing time to a later instant while the page was open.
2. If the re-request says the form is closed: the page renders the closed state (P-4, S2-E4; no ballot control; the final count for a signed-in person; no positive remaining time). It announces the change in a `role="status"` region: "Voting on this voting form has closed."
3. If the re-request says the form is still open (the closing time moved): the page replaces the anchor with the new remaining interval, continues, and shows a single status message: "The closing time was changed to {time} ({zone})."
4. While the re-request is in flight: "Checking the voting form…" (P-8).
5. If the re-request fails: the page does not claim the form is closed. It shows "The countdown has reached zero. Reload this page to check whether the voting form is still open." and replaces the ballot control with a "Reload" link. This is the only honest state: the form may have closed, or the closing time may have moved, and the client cannot know.

**Before the opening time.** The phase statement "Not yet open for voting." + the opening time; the closing time is shown as a stored value with "The closing time may be changed by the administrator until the voting form closes." No countdown value, no running clock, no negative or zero value (journal entry 005: before opening there is nothing to count down to).

**After the closing time.** The closed statement + the closing time + "A closed voting form cannot be reopened for voting." No countdown value is kept at zero: a bare `00:00:00` reads like a stopped countdown, and the closed phase is the truth. The final count appears for a signed-in person; the live count is gone.

**The accepted display limitation.** The countdown is not an authority (ADR-3's accepted risk). If the administrator moves the closing time while a voter's page is open, that page can show a countdown that is too large or too small until it reaches the old zero (where the re-request corrects it) or the person reloads. A ballot cast at or after the real closing instant is still refused `form_closed` by the server, and the refusal is shown where the cast control was. The interface does not claim otherwise.

**Accessibility of the countdown.** The countdown is **not** a live region and is not announced every second; a `role="status"` announcement is made only when the phase changes (open → closed) or when the closing time changes. The countdown has a stable label and static text alternative. This also keeps the auto-updating content within the "essential" exception of WCAG 2.2.2 (see §7.2, W20).

### 4.2 Refusal presentation: the 352-pixel failure and the rule that replaces it

**The recorded failure, and why it is cited.** The first attempt's own audit recorded (finding V37, `attempt-1-baseline:app/docs/05-ux-design.md`; the archived attempt, not this client) that a refused administrator save was invisible at the point of action: at scroll position 452 on a 2,082-pixel page the error banner sat 352 pixels above the viewport (top at viewport y = −352), and the values the administrator had typed were silently discarded. The archived attempt's UX audit is used here as a **recorded failure to design against**, not as evidence about this client; no screenshot is cited, because none exists for this client and none may be.

**The rule set.** Every refusal in the delivered interface obeys all eight:

1. **Placement at the point of action.** The refusal is rendered in the same region as the control that caused it, immediately before that control in the document order. It is never placed only in a page-level banner, and never somewhere the person has to scroll up to find. For a region with several controls (the manage screen's three regions), the refusal is inside the region that was submitted.
2. **No navigation.** A refusal does not navigate away from the page. The entered values that remain valid are kept exactly as typed. The only values ever dropped are the two stated exceptions below, and the person is told why.
3. **Focus moves to the message.** The refusal block is focusable (`tabindex="-1"`) and receives focus when it appears, which scrolls it into view and makes it the starting point for the next Tab. The message states **what happened, what did not happen, and what to do next**.
4. **It is announced.** Refusals use `role="alert"`, so the message is announced when it appears. Successes and state changes use `role="status"` (polite). The countdown tick is not announced (§4.1).
5. **The causing control is marked and associated.** The control has `aria-describedby` pointing at the message; where a field is the cause it also has `aria-invalid="true"`. The message is text, so colour is never the only signal (WCAG 1.4.1).
6. **The message is in the viewport at the moment of the refusal.** Because the message is adjacent to the control that was just used and focus moves to it, it is in view. The audit will measure this: at the moment the refusal appears, the message's bounding box must satisfy top ≥ 0 and bottom ≤ the viewport height while the triggering control was in the viewport, and every valid entered value must be unchanged. This is the direct counter to the recorded 352-pixel failure.
7. **One message per code and context.** The stable code from `docs/02-specification.md` §3.0 is the mapping key; the exact message is fixed in the table below. No layer invents a refusal, a code or a message.
8. **No claim the client cannot verify.** A transport failure whose outcome is unknown says so and gives the safe retry (§4.4); a refusal never claims an operation succeeded or that nothing happened when the client cannot know.

**The two stated exceptions to value preservation.**

- **The administrator secret** is cleared after `wrong_credentials`. The value must be replaced (it is not a value that can be corrected in place), and leaving a wrong secret visible on the screen is a shoulder-surfing risk. The field is focused after the message.
- **The phone number on S8** is cleared after `phone_taken`. The value is the cause and cannot be reused; the name typed by the administrator is kept. This keeps a full phone number off the rendered page after the attempt (FR-33's intent) while dropping nothing the administrator could reuse. Recorded as a weakness in §10 and escalated in §11 (E-8).

**Every refusal message, and the code it maps from.** The first column is the exact code from `docs/02-specification.md` §3.0 and `docs/03-use-cases.md`; it is carried to the client unchanged and mapped here. The messages are the only wording for that code in that context.

| Code | Screen and context | The exact message shown | Placement, focus, values kept |
|---|---|---|---|
| `not_administrator` | Any administrator operation reached without a completed administrator sign-in (S2 live count, S5, S6, S7, S8, S9) | "You are not signed in as administrator, so nothing was changed. Sign in as administrator and then try again." | At the top of the affected region; focus the message; all valid entered values kept. The message includes a link "Administrator sign-in" that opens in a new tab so the entries on this page are not lost. |
| `wrong_credentials` | S4 | "That administrator secret is not correct. The sign-in was not completed." | Above the secret field; focus the message; the secret field is cleared and focused (stated exception). |
| `not_signed_in` | S2 ballot | "You are not signed in to an account, so no ballot was cast. Sign in to vote and then try again." | In the ballot region; focus the message; the chosen option is kept. |
| `not_signed_in` | S2 final count | "You are not signed in, so the final count is not shown. Sign in to see it." | In the final-count region; focus the message; links to both sign-ins. |
| `wrong_sign_in_code` | S3 code step | "That sign-in code is not correct. Your sign-in is not complete. Check the code and try again." | Above the code field; focus the message; the typed code is kept so a single character can be corrected; the field is reachable with one Tab. |
| `code_delivery_failed` | S3 code step (simulated composition) | "The sign-in code could not be delivered. Your sign-in is not complete. Tell the administrator so they can re-issue the code; when it is re-issued, reload this page to see the new code." | Where the code panel would be; focus the message; the code field stays (empty) because the re-issued code must be entered here. |
| `code_delivery_failed` | S3 code step (release composition) | "The sign-in code could not be delivered. Your sign-in is not complete. Tell the administrator so they can re-issue the code; when it is re-issued, a new text message will arrive." | As above. |
| `account_not_found` | S3 start step | "No account matches that phone number. Your sign-in was not started. Type the number exactly as it was entered for your account, including spaces and symbols." | Above the phone field; focus the message; the typed number is kept. |
| `form_not_found` | S10, from S2, S6, S7 or any stale link | "No voting form with that reference exists. It may have been deleted. Nothing was changed." For a ballot attempt, add "No ballot was recorded." | The status page (S10); HTTP 404; the page is the message, so the normal page focus applies; nothing is preserved because the object is gone. |
| `form_not_open` | S2 ballot | "This voting form is not open yet, so no ballot was cast. It opens at {opening time} ({zone})." | In the ballot region; focus the message; the selection is kept. |
| `form_closed` | S2 ballot | "Voting on this voting form has closed, so no ballot was cast. No ballot can be cast after the closing time." | In the ballot region; focus the message; the phase block updates to closed; the selection is kept. |
| `form_closed` | S6 closing-time region | "This voting form has closed. Its closing time cannot be changed, and it cannot be reopened for voting. Nothing was changed." | In the closing-time region; focus the message; the entered value stays in the field; the save control is disabled. |
| `form_closed` | S6 options region | "This voting form has closed. Its options cannot be changed. Nothing was changed." | In the options region; focus the message; the entered labels stay visible; the save control is disabled; "Discard changes and show the saved options" is offered. |
| `invalid_option` | S2 ballot (defensive; not reachable through the controls) | "A ballot must name exactly one option of this voting form. No ballot was recorded. Choose one option and try again." | In the ballot region; focus the message; the selection is kept. |
| `multiple_options` | S2 ballot (defensive; not reachable through the controls) | "A ballot can name only one option. No ballot was recorded. Choose exactly one option and try again." | In the ballot region; focus the message; the selection is kept. |
| `already_voted` | S2 ballot | "This account has already cast a ballot on this voting form. Only one ballot per account is allowed on each voting form, so no second ballot was recorded." | In the ballot region; focus the message; the selection is kept and can be changed or removed. |
| `form_has_ballots` | S7 | "This voting form holds recorded ballots, so it cannot be deleted. Recorded ballots are permanent, and a voting form that holds one can never be deleted. Nothing was deleted." | Above the buttons; focus the message; the destructive and cancel buttons are replaced by "Back to the voting form" and "Manage this voting form". |
| `options_frozen` | S6 options region | "This voting form has opened, so its options can no longer be changed. Nothing was changed." | In the options region; focus the message; the entered labels stay visible; the save control is disabled; "Discard changes and show the saved options" is offered. |
| `phone_taken` | S8 | "That phone number already belongs to an account. The account was not created. Each phone number belongs to exactly one account; enter a different number." | Above the phone field; focus the message; the phone field is cleared (stated exception); the name is kept. |
| `final_count_not_available` | S2 final-count region (defensive; not reachable through the delivered navigation) | "The final count is not available while voting on this voting form is still in progress. It becomes available after the closing time. No count is shown." | In the final-count region; focus the message; no count is shown. |

The raw code is not shown to the person: it is jargon. It is carried in the response and used here only as the mapping key. The verification group can assert it at the response; the person sees the message.

### 4.3 Casting a ballot: review, confirmation, and what is not kept

**The flow.** Select one option in the fieldset → "Review your ballot" → the review state shows the chosen option, the permanence warning, and the masked phone of the account that will cast it → "Cast ballot" → the confirmation. A cast ballot is permanent (CR-3; `docs/05-data-model.md` §5.4) and cannot be corrected, so one review step is the design's error-prevention measure (WCAG 3.3.4, §7.2 W38). It costs one click; the alternative — a single-click permanent cast — was rejected because a mis-click cannot be undone and the system stores no way to correct it.

**The confirmation is a message, not a record.** "Your ballot was recorded." There is no ballot reference, nonce or code to keep, and the confirmation says "There is no confirmation code to save." Nothing about the ballot can be produced later for the voter: the system keeps no value that could be paired to it (CR-13, ADR-1). If the response is lost, the voter cannot check a record; the safe action is to try again, because the server's single-ballot guard refuses a second accepted ballot with `already_voted` and records nothing (`docs/04-architecture.md` §8; ADR-2).

**What happens after a reload.** The confirmation is not stored and not re-shown. The page returns to the ballot region as if the person had not cast (the interface has no per-account "you have voted" state it is permitted to read: §11, E-9). A voter who reloads and tries again receives `already_voted` and the message that says a ballot was already recorded. This is the design's most uncomfortable interaction consequence; it is named as a weakness (§10) and escalated (E-9).

**Concurrent attempts.** If two casts of the same account on the same voting form arrive together, exactly one is accepted and the other is refused `already_voted` (FR-19; UC-10 E8). The interface shows whichever response its request receives; it does not try to hide or retry the refusal.

**The phase changing between review and cast.** If the voting form closes between the review and the cast, the `form_closed` refusal replaces the review panel's content, the chosen option is preserved, and the panel offers "Back to the voting form" (which now shows the closed state). The message says no ballot was recorded.

### 4.4 Loading, empty, transport-failure and unknown-outcome states

**Loading.** Every region that fetches a value after the document loads shows a text status (P-8): "Loading voting forms…", "Loading the live count…", "Loading the final count…", "Loading delivery failures…". Every in-page action disables its control and changes its label: "Starting sign-in…", "Completing sign-in…", "Casting ballot…", "Creating voting form…", "Saving options…", "Saving closing time…", "Deleting voting form…", "Creating account…", "Re-issuing sign-in code…", "Checking the voting form…". There is no spinner, no skeleton screen and no optimistic update.

**Empty.** S1: "No voting forms have been created yet." S9: "No sign-in code deliveries have failed." S6/S5 options: "No options yet. A voting form with no options cannot accept any ballot." S2 options: "This voting form has no options." The empty state always says what it means and, only where an administrator can act on it, what creates the first item.

**Transport failure.** A request that fails without a refusal code is a system fault (`docs/04-architecture.md` §8 note 2). The region shows "The request did not complete." and one of the following, according to what the client knows:

| Operation | What the interface says | Why it is safe |
|---|---|---|
| A read (a page, the live count, the final count, the failure list) | "…could not be loaded. Reload to try again." Nothing stale is presented as current; for a live count that was previously shown, the numbers stay with "The numbers shown may be out of date." + "Retry". | A read changes nothing. |
| Cast a ballot | "The request did not complete, so we cannot say whether your ballot was recorded. Cast again: if the first attempt was recorded, the system will refuse the second with 'already voted' and record nothing more." | The single-ballot guard makes the retry safe (ADR-2). |
| Create a voter account | "The request did not complete, so the account may or may not have been created. Try again with the same details: if it was created, the same phone number will be refused as already in use, which shows that it exists." | The phone-number uniqueness makes the retry informative (ADR-9). |
| Create a voting form | "The request did not complete, so the voting form may or may not have been created. Look at the voting form list before trying again." | The list shows whether a duplicate appeared. |
| Save options / save closing time | "The request did not complete, so the change may or may not have been saved. Reload this voting form to see its saved state before trying again." | Both writes are replacements (the whole option set; one instant), so a retry does not duplicate. |
| Delete a voting form | "The request did not complete, so we cannot say whether the voting form was deleted. Look at the voting form list." | The list shows whether it is gone. |
| Re-issue a sign-in code | "The request did not complete, so we cannot say whether the code was re-issued. Reload this list: if the entry is gone, the delivery succeeded." | The list is built from the delivery state. |

**No invented timeouts.** The interface defines no request timeout, no auto-cancel and no retry loop. If a request hangs, the control stays disabled and the browser's own stop/reload controls remain; the interface does not claim failure it cannot detect.

### 4.5 Changing the closing time: the administrator's side and the voter's side

**The administrator's side.** S6-E9 saves a new closing time; the success message states the new value and the phase that results ("The closing time was changed to {time} ({zone}). Voting on this voting form is now open/not yet open/closed."). The consequences the requirements do not constrain are stated before the change, not refused (gap G-6): a closing time in the past closes the voting form immediately, and a closing time at or before the opening time means the voting form never opens. The design invents no new refusal for those values; it warns and lets the phase rule do its work.

**The voter's side.** A voter's open page holds a countdown anchor from its last response. If the administrator changes the closing time while that page is open, the page's countdown runs against the old target until it reaches the old zero; the re-request at zero (§4.1) then either shows the closed state or the new target, and the page states that the closing time changed. A page that never reaches its old zero before the voter acts can show a stale countdown; the cast is still decided by the server and refused `form_closed` if the real closing instant has passed. The interface does not claim the countdown is the authority. The audit will measure the stale-countdown behaviour as a stated limitation, not as a conformance claim.

### 4.6 The two sign-ins and the session bar

**One session, one sign-in (the design's reading).** `docs/04-architecture.md` §2.7 describes "an opaque session-scoped sign-in reference in a cookie", and a `sign_in` record has one `subject_kind` (`administrator` or `account`). The design therefore assumes **one completed sign-in per browser session at a time**: signing in as an administrator while a voter sign-in is completed, or the reverse, replaces it (the replacement warning P-14 states this on the sign-in screen). If the implementation is later built to carry both sign-ins at once, the session bar already has the shape to show both states; the replacement warnings are then removed. This is escalated to `dg-design` (E-4) so the assumption is confirmed before the client is built, not discovered after.

**The session bar's states.** Each of the two statements is independent and always true:
- "Administrator: not signed in" + link "Administrator sign-in", or "Administrator: signed in".
- "Voter: not signed in" + link "Voter sign-in", or "Voter: signed in to the account ending ****42".

At most one is "signed in" under the session model above; the interface never implies otherwise. The no-sign-out decision (ADR-7) is stated on the sign-in screens, not hidden.

**The doors are visibly different.** Administrator sign-in and voter sign-in are separate screens with separate credentials and separate refusals (ADR-8). Each screen cross-links to the other; the copy on both says the two are separate and that being signed in to one does not sign the person in to the other.

**The masked phone rule.** The masked value is computed in the application layer from `account.phone_number` and is the only phone representation presentation receives (ADR-5). The mask keeps the last two characters of the stored text and replaces every other character with "`*`" when the stored text is at least 6 characters; a stored text shorter than 6 characters is masked entirely. Example: "61234567" becomes "******67".

**Ruling (journal entry 012) — the glyph is the server's, not the design's.** An earlier version of this
paragraph specified "•" while the delivered application returns "`*`". ADR-5 says presentation must not
re-mask a value it receives, so the client renders the received string verbatim and the glyph belongs to
the layer that produces it. The document is corrected to the delivered glyph rather than the code being
changed to match a decorative choice: the value is produced once, in one place, and no layer reformats it.
Any future change to the glyph is an application change, not a presentation change. The mask is a display rule only; it is not a phone-number format rule (gap G-11) and it never feeds a comparison.

### 4.7 Dates, times, zones and display granularity

**Stored instants.** `opens_at` and `closes_at` are stored as UTC instants (`docs/05-data-model.md` §8). The interface never displays a raw ISO string and never displays a zone-less time.

**Display.** Fixed times are shown as `D MMM YYYY, HH:MM:SS (Zone)`, e.g. "8 Dec 2026, 18:00:00 (Asia/Shanghai)". The zone is the viewer's zone, resolved by the page; if the page cannot resolve one, it shows the time in UTC labelled "(UTC)". The element carries the machine-readable UTC instant in its `datetime` attribute. The seconds are shown so that the fixed time and the one-second countdown agree at the boundary.

**The administrator's input.** A date-and-time input is interpreted in the administrator's browser zone, and the label states the zone ("Times are entered in Asia/Shanghai"). The submitted value is an absolute instant; the page is responsible for the conversion. A no-scripting fallback for the conversion is not designed (§8); this is recorded, not hidden.

**The countdown's display granularity** is one second (§4.1). That is the granularity at which FR-16 AC-16.1's "equals" is designed to hold (XD-2, escalated to `ca` by `dg-design`); the audit will measure the difference rather than assert it.

### 4.8 Requests, delays and the one-action-at-a-time rule

- Only one request from one action is in flight at a time on a region; the control is disabled and relabelled (P-16).
- A refusal or failure never leaves a control permanently disabled: the control is re-enabled when the response is rendered, except where the action can never succeed again (`form_has_ballots` on S7, `options_frozen`/`form_closed` on S6 — there the action is replaced by an explanation and a way back).
- No optimistic rendering: nothing is shown as saved until the server's response says so.
- No automatic retry and no invented timeout (§4.4).
- Double submission is prevented by disabling the control, but correctness never depends on it: the server's guards and constraints decide every outcome (`docs/04-architecture.md` §2.5, §3).

---

## 5. The limitation the interface must tell the truth about

### 5.1 What must be said, and the audit that will check it

FR-28 forbids any interface or response that describes the phone number, or the phone, as verified, owned, confirmed or proven, and NFR-5 requires every message the interface shows to be auditable for it. The limitation is the Customer's (`docs/01-requirements.md` §4.2; journal entry 005, D-SMS): until release the sign-in code is shown on the screen and recorded in the audit trail, not sent as a text message, so anyone who can see the screen can complete the step; and in every composition the step confirms the code, not that the phone number belongs to the person.

The audit in the later round (TST-28; NE-5 in `docs/02-specification.md` §7.2) checks every message the client defines. The messages below must be in that audit's set. The only occurrence of the words "verified", "owned", "confirmed" or "proven" in the interface is inside a negation; that is what the audit must find.

### 5.2 The voter sign-in copy

**Start state, note panel (both compositions), heading: "What this sign-in step does and does not prove."**

Simulated composition (until release):

> Until release, the sign-in code is not sent as a text message. It is shown on this screen and recorded in the audit trail, so the step can be demonstrated without a real phone.
>
> Anyone who can see this screen can complete the step. Entering the code shows that the code was entered correctly; it does not prove that the phone number belongs to you.

Release composition:

> A sign-in code is sent as a text message to the phone number on the account. Entering it shows that you can read the code; it does not prove that the phone number belongs to you.

**Code state, beside the simulated code panel:**

> Shown on screen because delivery is simulated until release. Anyone who can see this screen can complete this step.

**Code state, release:** the release statement in S3-E13 and no code value.

**Tone and placement.** The note is a normal note panel (P-7), not an error and not a warning: no red, no alarm icon, no "sorry". It is placed after the sign-in form, in reading order, at body size. It states what the step does do (checks the code) before what it does not. It does not make the product look broken because it does not describe a bug: it describes a deliberate, temporary delivery method and an honest boundary that the customer decided. The heading's "does and does not prove" is factual, not apologetic.

### 5.3 The administrator's account-creation copy

On S8, beside the phone field:

> The system uses this number to deliver sign-in codes. It does not verify that the number belongs to the voter. One phone number belongs to one account, but the system cannot tell whether two accounts belong to the same person.

This states both accepted limitations at the moment the administrator could otherwise mistake the step for identity proofing. It is a note, not an error.

### 5.4 What the interface must never say

| Never | Why | Say instead |
|---|---|---|
| "Verified phone", "phone verified", "we have confirmed your number", "ownership proven", "2FA", "second factor" | FR-28, NFR-5; the step confirms the code only. | "Sign-in code", "this step checks the code, not who owns the phone". |
| "One person, one vote", "prevent double voting", "duplicate-vote prevention" | CR-6/CR-12 guarantee one ballot per account and one account per number, not per person (`docs/01-requirements.md` §4.2). | "One ballot per account on each voting form", "each phone number belongs to exactly one account". |
| "Your reference number", "confirmation code", "keep this number" | No such value exists (CR-13; `docs/05-data-model.md` §5.4). | "Your ballot was recorded. There is no confirmation code to save." |
| "The countdown closes the voting form", "voting ends when the countdown on this screen reaches zero" | The server's sampled instant is the authority (ADR-3). | "Time remaining to the closing time"; "the system decides whether a ballot is accepted". |
| "Sign out", "your session will expire" | No sign-out and no expiry (ADR-7). | "This sign-in lasts until you close the browser. There is no sign-out." |
| "Signed in as {name}" (administrator) | The administrator identity stores no name (ADR-8). | "Signed in as administrator." |
| "Results", "live results", "tally" | The glossary's canonical terms are "live count" and "final count". | "Live count", "final count". |
| "Election", "poll", "candidate" | The Customer's system holds several voting forms with options; those words import meanings the statement does not have. | "Voting form", "option". |

### 5.5 The other limitations stated in the interface

| Limitation | Where it is stated | The sentence |
|---|---|---|
| No value to keep | S2 confirmation | "There is no confirmation code to save." |
| The countdown is a display | S2 countdown block | "The countdown is a display of the time remaining; the system decides whether a ballot is accepted." |
| A closed voting form cannot be reopened | S2 closed state, S6 | "A closed voting form cannot be reopened for voting." |
| Protections on deletion | S6 delete region, S7 | "A voting form that holds recorded ballots cannot be deleted." |
| No sign-out and no expiry | S3, S4 | "This sign-in lasts until you close the browser. There is no sign-out." |
| The administrator secret has no in-system reset | S4 | "There is no in-system reset; if it is lost, the operator must set it again." |
| No delivery-failure reason or time is stored | S9 | "The system does not record when a delivery failed, so this list shows no times and its order is not a recency order." |
| The code is never shown to the administrator | S9 | "The code is not shown to you." |

---

## 6. Design tokens and standard rules

The tokens below are the whole palette and type system the client uses. The arithmetic in §6.2 is the measurement this round can produce: it is a measurement of the **design's own hex values**, not of any client stylesheet (none exists at the writing of this document).

### 6.1 Colour palette

| Token | Hex | Role | Where used |
|---|---|---|---|
| `ink` | `#1A1D21` | Primary text and headings | Body, h1–h3, control labels, countdown digits |
| `ink-secondary` | `#3F464E` | Secondary text | Helper text, read-only values, breadcrumb current page |
| `ink-muted` | `#5B6472` | Least-emphasis text that still carries meaning | Meta text, empty-state explanation |
| `link` | `#0B5FA5` | Links, and the same colour for all link states | All links, always underlined at rest |
| `link-hover` | `#084A80` | Link hover/active | All links |
| `primary` | `#0B5FA5` | Primary button background, focus ring | "Start sign-in", "Cast ballot", "Save options", etc. |
| `primary-hover` | `#084A80` | Primary button hover/active | Primary buttons |
| `danger` | `#A32A1E` | Danger button background; error text | "Delete the voting form"; error text on white |
| `danger-hover` | `#7F2117` | Danger button hover/active | Danger buttons |
| `success` | `#1B5E20` | Success text | Success messages on white |
| `warning` | `#7A4F01` | Warning text | Consequence notes on white |
| `page` | `#FFFFFF` | Page background | Every page |
| `panel` | `#F5F7F9` | Grouped-content background | Lists, count regions, read-only blocks |
| `note-bg` | `#EEF4FB` | Note panel background (P-7) | Honesty copy, consequence notes |
| `error-bg` | `#FDECEA` | Refusal region background | Refusals |
| `success-bg` | `#E8F5E9` | Success region background | Success status |
| `warning-bg` | `#FFF4D6` | Warning background | Consequence warnings on S5/S6/S7 |
| `phase-open-bg` | `#D1F0DC` | "Open for voting" badge background | Phase badges |
| `phase-open-text` | `#0F5132` | "Open for voting" badge text | Phase badges |
| `phase-wait-bg` | `#FFF4D6` | "Not yet open" badge background | Phase badges |
| `phase-wait-text` | `#7A4F01` | "Not yet open" badge text | Phase badges |
| `phase-closed-bg` | `#E4E7EB` | "Closed" badge background | Phase badges |
| `phase-closed-text` | `#1A1D21` | "Closed" badge text | Phase badges |
| `border-strong` | `#6B7480` | The visible boundary of an input or a secondary button | Inputs, secondary buttons |
| `border-subtle` | `#C6CBD1` | Decorative separators only; never a control boundary | Dividers between regions |
| `disabled-bg` | `#EEEFF1` | Disabled control background | Disabled buttons and inputs |
| `disabled-text` | `#8A93A0` | Disabled control text (measured fail; inactive-component exemption — §6.3) | Disabled control labels |
| `focus` | `#0B5FA5` | The outer focus ring | All focusable controls |
| `focus-inner` | `#FFFFFF` | The inner focus ring on coloured controls | Primary and danger buttons |

### 6.2 Contrast arithmetic (WCAG 2.1)

**The formula.** WCAG 2.1 defines relative luminance `L = 0.2126·R + 0.7152·G + 0.0722·B`, where each channel is linearised from the 8-bit sRGB value `c`:
`c₁ = c/12.92` when `c ≤ 0.03928`, otherwise `c₁ = ((c + 0.055)/1.055)^2.4`.
The contrast ratio is `(L_light + 0.05) / (L_dark + 0.05)`.

**Colour luminance computed from the tokens** (each value is the linearised channel and the resulting `L`; the command that produced the table is recorded in the log).

| # | Token | Hex | R | G | B | R₁ | G₁ | B₁ | L |
|---|---|---|---|---|---|---|---|---|---|
| C01 | `ink` | `#1A1D21` | 0.101961 | 0.113725 | 0.129412 | 0.010330 | 0.012286 | 0.015209 | 0.012081 |
| C02 | `ink-secondary` | `#3F464E` | 0.247059 | 0.274510 | 0.305882 | 0.049707 | 0.061246 | 0.076185 | 0.059871 |
| C03 | `ink-muted` | `#5B6472` | 0.356863 | 0.392157 | 0.447059 | 0.104616 | 0.127438 | 0.168269 | 0.125534 |
| C04 | `link` / `primary` / `focus` | `#0B5FA5` | 0.043137 | 0.372549 | 0.647059 | 0.003347 | 0.114435 | 0.376262 | 0.109722 |
| C05 | `link-hover` / `primary-hover` | `#084A80` | 0.031373 | 0.290196 | 0.501961 | 0.002428 | 0.068478 | 0.215861 | 0.065077 |
| C06 | `danger` | `#A32A1E` | 0.639216 | 0.164706 | 0.117647 | 0.366253 | 0.023153 | 0.012983 | 0.095362 |
| C07 | `danger-hover` | `#7F2117` | 0.498039 | 0.129412 | 0.090196 | 0.212231 | 0.015209 | 0.008568 | 0.056616 |
| C08 | `success` | `#1B5E20` | 0.105882 | 0.368627 | 0.125490 | 0.010960 | 0.111932 | 0.014444 | 0.083427 |
| C09 | `warning` / `phase-wait-text` | `#7A4F01` | 0.478431 | 0.309804 | 0.003922 | 0.194618 | 0.078187 | 0.000304 | 0.097317 |
| C10 | `phase-open-text` | `#0F5132` | 0.058824 | 0.317647 | 0.196078 | 0.004777 | 0.082283 | 0.031896 | 0.062167 |
| C11 | `page` / `focus-inner` | `#FFFFFF` | 1.000000 | 1.000000 | 1.000000 | 1.000000 | 1.000000 | 1.000000 | 1.000000 |
| C12 | `panel` | `#F5F7F9` | 0.960784 | 0.968627 | 0.976471 | 0.913099 | 0.930111 | 0.947307 | 0.927736 |
| C13 | `note-bg` | `#EEF4FB` | 0.933333 | 0.956863 | 0.984314 | 0.854993 | 0.904661 | 0.964686 | 0.898435 |
| C14 | `error-bg` | `#FDECEA` | 0.992157 | 0.925490 | 0.917647 | 0.982251 | 0.838799 | 0.822786 | 0.868141 |
| C15 | `success-bg` | `#E8F5E9` | 0.909804 | 0.960784 | 0.913725 | 0.806952 | 0.913099 | 0.814847 | 0.883438 |
| C16 | `warning-bg` / `phase-wait-bg` | `#FFF4D6` | 1.000000 | 0.956863 | 0.839216 | 1.000000 | 0.904661 | 0.672443 | 0.908164 |
| C17 | `phase-open-bg` | `#D1F0DC` | 0.819608 | 0.941176 | 0.862745 | 0.637597 | 0.871367 | 0.715694 | 0.810428 |
| C18 | `phase-closed-bg` | `#E4E7EB` | 0.894118 | 0.905882 | 0.921569 | 0.775822 | 0.799103 | 0.830770 | 0.796440 |
| C19 | `disabled-bg` | `#EEEFF1` | 0.933333 | 0.937255 | 0.945098 | 0.854993 | 0.863157 | 0.879622 | 0.862610 |
| C20 | `disabled-text` | `#8A93A0` | 0.541176 | 0.576471 | 0.627451 | 0.254152 | 0.291771 | 0.351533 | 0.288088 |
| C21 | `border-strong` | `#6B7480` | 0.419608 | 0.454902 | 0.501961 | 0.147027 | 0.174647 | 0.215861 | 0.171751 |
| C22 | `border-subtle` | `#C6CBD1` | 0.776471 | 0.796078 | 0.819608 | 0.564712 | 0.597202 | 0.637597 | 0.593211 |

**The pairs that are actually used** (the ratio is `(L_higher + 0.05) / (L_lower + 0.05)`; e.g. P01 is `(1.000000 + 0.05) / (0.012081 + 0.05) = 1.05 / 0.062081 = 16.91`).

| # | Foreground | Background | Where used | Light L | Dark L | Ratio | Required | Result |
|---|---|---|---|---|---|---|---|---|
| P01 | `ink` #1A1D21 | `page` #FFFFFF | Body text, headings, control labels | 1.000000 | 0.012081 | **16.91:1** | 4.5 | Pass |
| P02 | `ink-secondary` #3F464E | `page` #FFFFFF | Helper text | 1.000000 | 0.059871 | **9.56:1** | 4.5 | Pass |
| P03 | `ink-muted` #5B6472 | `page` #FFFFFF | Empty-state explanation | 1.000000 | 0.125534 | **5.98:1** | 4.5 | Pass |
| P04 | `link` #0B5FA5 | `page` #FFFFFF | Links on white | 1.000000 | 0.109722 | **6.57:1** | 4.5 | Pass |
| P05 | `link` #0B5FA5 | `panel` #F5F7F9 | Links on panels | 0.927736 | 0.109722 | **6.12:1** | 4.5 | Pass |
| P06 | `focus-inner` #FFFFFF | `primary` #0B5FA5 | Primary button label | 1.000000 | 0.109722 | **6.57:1** | 4.5 | Pass |
| P07 | `focus-inner` #FFFFFF | `primary-hover` #084A80 | Primary button hover label | 1.000000 | 0.065077 | **9.12:1** | 4.5 | Pass |
| P08 | `focus-inner` #FFFFFF | `danger` #A32A1E | Danger button label | 1.000000 | 0.095362 | **7.22:1** | 4.5 | Pass |
| P09 | `focus-inner` #FFFFFF | `danger-hover` #7F2117 | Danger button hover label | 1.000000 | 0.056616 | **9.85:1** | 4.5 | Pass |
| P10 | `danger` #A32A1E | `page` #FFFFFF | Error text on white | 1.000000 | 0.095362 | **7.22:1** | 4.5 | Pass |
| P11 | `danger` #A32A1E | `error-bg` #FDECEA | Refusal message on its region | 0.868141 | 0.095362 | **6.32:1** | 4.5 | Pass |
| P12 | `ink` #1A1D21 | `error-bg` #FDECEA | Body text inside a refusal region | 0.868141 | 0.012081 | **14.79:1** | 4.5 | Pass |
| P13 | `link` #0B5FA5 | `error-bg` #FDECEA | Link inside a refusal region | 0.868141 | 0.109722 | **5.75:1** | 4.5 | Pass |
| P14 | `success` #1B5E20 | `success-bg` #E8F5E9 | Success message | 0.883438 | 0.083427 | **7.00:1** | 4.5 | Pass |
| P15 | `warning` #7A4F01 | `warning-bg` #FFF4D6 | Warning text on its region | 0.908164 | 0.097317 | **6.50:1** | 4.5 | Pass |
| P16 | `ink` #1A1D21 | `panel` #F5F7F9 | Body text on panels | 0.927736 | 0.012081 | **15.75:1** | 4.5 | Pass |
| P17 | `ink-secondary` #3F464E | `panel` #F5F7F9 | Helper text on panels | 0.927736 | 0.059871 | **8.90:1** | 4.5 | Pass |
| P18 | `ink-muted` #5B6472 | `panel` #F5F7F9 | Meta text on panels | 0.927736 | 0.125534 | **5.57:1** | 4.5 | Pass |
| P19 | `ink` #1A1D21 | `note-bg` #EEF4FB | Note-panel body text | 0.898435 | 0.012081 | **15.28:1** | 4.5 | Pass |
| P20 | `link` #0B5FA5 | `note-bg` #EEF4FB | Link inside a note panel | 0.898435 | 0.109722 | **5.94:1** | 4.5 | Pass |
| P21 | `phase-open-text` #0F5132 | `phase-open-bg` #D1F0DC | "Open for voting" badge | 0.810428 | 0.062167 | **7.67:1** | 4.5 | Pass |
| P22 | `phase-wait-text` #7A4F01 | `phase-wait-bg` #FFF4D6 | "Not yet open" badge | 0.908164 | 0.097317 | **6.50:1** | 4.5 | Pass |
| P23 | `phase-closed-text` #1A1D21 | `phase-closed-bg` #E4E7EB | "Closed" badge | 0.796440 | 0.012081 | **13.63:1** | 4.5 | Pass |
| P24 | `border-strong` #6B7480 | `page` #FFFFFF | Input and secondary-button boundary | 1.000000 | 0.171751 | **4.74:1** | 3.0 | Pass |
| P25 | `focus` #0B5FA5 | `page` #FFFFFF | Focus ring against the page | 1.000000 | 0.109722 | **6.57:1** | 3.0 | Pass |
| P26 | `focus` #0B5FA5 | `panel` #F5F7F9 | Focus ring against a panel | 0.927736 | 0.109722 | **6.12:1** | 3.0 | Pass |
| P27 | `focus-inner` #FFFFFF | `primary` #0B5FA5 | Inner focus ring on a primary button | 1.000000 | 0.109722 | **6.57:1** | 3.0 | Pass |
| P28 | `focus-inner` #FFFFFF | `danger` #A32A1E | Inner focus ring on a danger button | 1.000000 | 0.095362 | **7.22:1** | 3.0 | Pass |
| P29 | `disabled-text` #8A93A0 | `disabled-bg` #EEEFF1 | Disabled control label | 0.862610 | 0.288088 | **2.70:1** | 4.5 | **Fail (measured)** — see §6.3 |
| P30 | `border-subtle` #C6CBD1 | `page` #FFFFFF | Decorative divider | 1.000000 | 0.593211 | **1.63:1** | 3.0 | **Fail (measured)** — see §6.3 |

**The counts.** 30 pairs computed; 28 pass their required threshold; **2 fail** (P29, P30). Both are dispositioned in §6.3. A third failing computation — a discarded focus draft — is recorded there as F-3. The text-carrying pairs (P01–P23) all pass 4.5:1; the component-boundary pairs (P24–P28) all pass 3:1.

### 6.3 Computed pairs that fail AA, and their disposition

Three computations in this design fail an AA threshold. F-1 and F-2 are pairs the design still uses; each row states the disposition. F-3 is a discarded draft that the design replaced.

| # | Pair | Computed | Why it fails, and what happens |
|---|---|---|---|
| F-1 | `disabled-text` #8A93A0 on `disabled-bg` #EEEFF1 | **2.70:1** (normal text requires 4.5:1) | This is the text of an **inactive** control. WCAG 2.1 SC 1.4.3 explicitly exempts "text or images of text that are part of an inactive component". The label is still measured and recorded here, because the exemption is a property of the clause, not a licence to make it unreadable. The design does not put information the person needs only in a disabled control: every disabled control has a stated reason in normal `ink`-on-white text (P-15), measured at P01 = 16.91:1. The audit will confirm the exemption applies to the delivered controls. |
| F-2 | `border-subtle` #C6CBD1 on `page` #FFFFFF | **1.63:1** (UI components require 3:1, SC 1.4.11) | This token is used **only for decorative separators** between regions; it is never the only visible boundary of a control. Every input, secondary button and focus ring uses `border-strong` #6B7480 at **4.74:1** (P24) or `focus` #0B5FA5 at **6.57:1** (P25). If the audit finds the hairline load-bearing on any control, it is a finding: the token must be raised to 3:1 or the boundary moved to `border-strong`. |
| F-3 | A single `focus` ring #0B5FA5 on the `danger` button #A32A1E (the discarded focus draft) | **1.10:1** (a focus indicator requires 3:1, SC 1.4.11) | This was the first focus design; it is recorded because the failure was computed and then fixed, not erased. The ratio is `(0.159722) / (0.145362) = 1.0988`, below 3:1. The design that is built is the two-colour ring of §6.7: the `focus-inner` white ring is **7.22:1** against the danger background (P28), and the outer `focus` ring is **6.57:1** against the page (P25). The audit will confirm the built ring, not this draft. |

No text-carrying pair that the design uses fails its threshold. The two failures that remain in the used palette are exempt or decorative and are stated above rather than hidden; the third was fixed in the design.

### 6.4 Type scale

| Token | Size (rem / px) | Line height | Weight | Use |
|---|---|---|---|---|
| `fs-display` | 2.5rem / 40px | 1.1 | 700 | The countdown digits only; tabular figures |
| `fs-h1` | 1.75rem / 28px | 1.25 | 700 | One h1 per page |
| `fs-h2` | 1.375rem / 22px | 1.3 | 700 | Region headings |
| `fs-h3` | 1.125rem / 18px | 1.4 | 700 | Sub-headings inside a region |
| `fs-body` | 1rem / 16px | 1.5 | 400 | All body text, labels, buttons, inputs |
| `fs-small` | 0.875rem / 14px | 1.45 | 400 | Helper text, meta text, badge text, table captions |

No text is smaller than 14px. All text sizes are in `rem` so the browser's text-size setting and page zoom scale them. Headings, labels and buttons use the same colour pairs already measured (P01–P23); a large-text exception is never needed because every pair clears 4.5:1.

### 6.5 Spacing and layout

| Token | Value | Use |
|---|---|---|
| `space-xs` | 4px | Inline gaps, badge padding |
| `space-sm` | 8px | Label-to-field, row gaps inside a control group |
| `space-md` | 16px | Between elements in a region; page side padding |
| `space-lg` | 24px | Between regions |
| `space-xl` | 32px | Between major blocks (phase block, content, actions) |
| `space-2xl` | 48px | Above the h1 of a new page section |
| `space-3xl` | 64px | Page top and bottom |

**Layout.** One fluid column. `main` has `max-width: 44rem` (704px) for forms, prose and the voting-form view; the list and the count regions use a `wide` variant of `max-width: 56rem` (896px). The page has 16px side padding and `margin: 0 auto`. There are **no breakpoints**: the single column is the only layout, and no mobile-specific layout is designed (§8). Widths are percentages up to the max, so the page does not break at narrow width, but that is a consequence of the fluid column, not a designed mobile layout.

### 6.6 Controls and target sizes

| Control | Specified size and behaviour |
|---|---|
| Button | Min height 44px; padding 12px × 20px; text `fs-body`; border radius 4px; primary filled `primary`, secondary with `border-strong` boundary and `ink` text, danger filled `danger`. All native `<button>` or `<a>` elements; no custom widget. |
| Input | Min height 44px; padding 10px × 12px; `border: 1px solid border-strong`; background `page`; text `ink`; visible label above (never a placeholder-only label). |
| Radio | Native `<input type="radio">` 20px, with its `<label>` as a full-width block of min height 44px so the tap/click target is the whole row. |
| Link | Native `<a>` with `link` colour, underlined at rest; focus ring per §6.7. Inline links have no enlarged target (they are text); every non-inline navigation action is a button or a list row. |
| Target spacing | At least 8px between adjacent controls, so a 44px control is not crowded. |
| Disabled | `disabled` attribute, `disabled-bg`/`disabled-text`, and a stated reason in normal text (P-15). |

### 6.7 Focus treatment

**The rule.** Every focusable control uses the browser-visible focus state and this design's ring. `outline: none` without a replacement is forbidden.

- Default (control on `page` or `panel`): `outline: 2px solid #0B5FA5; outline-offset: 2px;` — the ring's outer edge is 2px away from the control, so it is visible against the page (P25 = 6.57:1 on white; P26 = 6.12:1 on a panel).
- On a coloured button (`primary`, `danger`): the same outer ring plus an inset white ring `box-shadow: inset 0 0 0 2px #FFFFFF`. The inset ring is visible against the button (P27 = 6.57:1 on primary; P28 = 7.22:1 on danger), and the outer ring is visible against the page. Either component alone meets 3:1 against what it sits on; together they remain visible if either background changes.
- The ring is never clipped: no ancestor uses `overflow: hidden` without enough padding; the ring is drawn with `outline` (which is not clipped by the element's own box) or an equivalent shadow.
- `:focus-visible` is the trigger so a mouse click does not draw the ring; keyboard focus always does (SC 2.4.7).
- Focus moves to a refusal message when it appears (§4.2) and to the first invalid field after a client-side input error.
- **Computed evidence:** P25, P26, P27, P28 in §6.2; the failing single-ring draft is recorded in §6.3 as F-3. The audit will confirm the ring against every surface on the built client and will record any place the ring is clipped or missing.

### 6.8 Language, titles, headings and landmarks

- **Page language:** `<html lang="en">` on every page. No localisation is designed (§8).
- **Titles:** every page's `<title>` is `{h1} — Voting system`, unique per page. S2's title carries the voting form's name.
- **Headings:** one `h1` per page; `h2` for regions; `h3` for sub-blocks. Headings are not used for styling a non-heading.
- **Landmarks:** `header` (banner) with the home link and the session bar; `main`; the skip link targets `main`. The header's links are in a `nav` element labelled "Site".
- **Lists:** the voting-form list, the option list and the count lists are real `<ul>`/`<li>` or a `<table>` with a caption where the content is tabular (the counts are a two-column table with a caption "Live count" / "Final count").
- **Forms:** every field has a visible `<label>`; groups have `<fieldset>`/`<legend>`; required fields say "(required)" in the label; helper text is associated with `aria-describedby`; the form has a submit button, not an automatic submission.

### 6.9 Text resizing and text spacing

- All text sizes in `rem`; no fixed pixel heights on text containers; no `overflow: hidden` on text.
- The layout must survive the browser's text size at 200% without clipping or overlapping: rows grow, the column narrows, buttons wrap their labels. This is designed but **not measured** in this round; the audit will measure it (SC 1.4.4).
- Text-spacing overrides (SC 1.4.12) must not clip content: no fixed-height line boxes, no `white-space: nowrap` on body text, no absolute positioning of labels.
- No text below 14px.

### 6.10 The rules that are not token-level

- **No images, no icons, no logos, no decorative graphics.** Every cue is text. This is why SC 1.1.1 and 1.4.5 are not applicable rather than "passed by hiding images".
- **No placeholders.** A placeholder is never the only label; `placeholder` is not used.
- **No custom colour pickers, no custom themes, no dark mode** (§8).
- **No `!important` overrides of the token values** except the focus rules; the tokens are the single source.
- **The full phone number is never rendered as a value.** It exists on screen only in the live input the administrator is typing (S8) because the account creation operation requires it; after that request the field is cleared or masked, and every rendered phone is a masked value from the application layer (ADR-5). The audit will check every render for a full number.

---

## 7. Conformance approach: a measurement, not a claim

### 7.1 What this section is

This is a **measurement, not a conformance claim**. The Customer excluded the claim and requires the measurement (journal entry 006, answer 6; constraint C-2; `docs/01-requirements.md` §4.3; glossary, Accessibility measurement). No document and no interface may say the system "meets WCAG" or is "accessible" without evidence; this document makes no such statement.

What has been measured in this round: the **design's own tokens** — the contrast ratios in §6.2, computed from the hex values above with the arithmetic shown. That is a real measurement of the design, and it is the only accessibility measurement that can be taken before the client exists.

What has not been measured: anything about a delivered client — keyboard operation, focus visibility in the built markup, text resizing, screen-reader announcements, page structure, or the position of a rendered message. The table below therefore uses these statuses, and never "pass" for an unmeasured clause:

| Status | Meaning |
|---|---|
| **Pass (computed)** | The design's own arithmetic or a structural rule in this document settles the numeric or structural requirement. It is still a measure of the design, not of a client. |
| **Designed — pending audit** | The design specifies the rule that would meet the clause. It is **not** a pass yet; the audit will measure the built client and record pass/partial/fail with file and line evidence. |
| **Partial** | The design meets part of the clause and states what it does not meet. |
| **Fail (not attempted)** | The clause is applicable to a text-and-form interface and this design does not attempt it. Stated with its reason in §7.3 and §8. |
| **N/A** | The clause cannot apply to this interface (no time-based media, no audio, no images, no multipoint gestures), with the absence stated. |

In the audit round, any "designed — pending audit" row that cannot be evidenced becomes a **fail**, not a blank (`process/prompts/dg-ux.md`; the contract's evidence standard). This document does not pre-empt that. No screenshot is cited here; none exists.

### 7.2 WCAG 2.1 A and AA checks (verification table)

The table covers every A and AA success criterion that can bear on a text-and-form interface and groups the ones that cannot apply. "Evidence now" is this document's section; "Audit" is what the later round must measure on the built client.

| # | Clause (WCAG 2.1) | Level | What the design specifies | Evidence now | Status | Audit will measure |
|---|---|---|---|---|---|---|
| W01 | 1.1.1 Non-text Content | A | No images, icons, logos or non-text content are designed; all cues are text | §6.10 | N/A (absence stated) | Confirm the delivered pages contain no non-text content; if any is added, it needs a text alternative |
| W02 | 1.2.1–1.2.5 Time-based media | A/AA | No audio or video | §8 | N/A | Confirm none is delivered |
| W03 | 1.3.1 Info and Relationships | A | Semantic headings, labels, `fieldset`/`legend`, lists and table captions | §6.8 | Designed — pending audit | Inspect the built markup for structure and programmatic relationships |
| W04 | 1.3.2 Meaningful Sequence | A | DOM order equals visual order; no CSS reordering | §2.3 rule 8, §6.8 | Designed — pending audit | Read the page in DOM order and compare with the visual order |
| W05 | 1.3.3 Sensory Characteristics | A | Instructions name labels and values, never colour, shape or position | §3 messages, §5 | Designed — pending audit | Audit the message set |
| W06 | 1.3.4 Orientation | AA | No orientation restriction is designed | §8 | Designed — pending audit | Confirm no orientation lock in the client |
| W07 | 1.3.5 Identify Input Purpose | AA | `autocomplete="tel"` on phone fields, `autocomplete="name"` on name fields, `autocomplete="current-password"` on the administrator secret | §3.5, §3.10, §3.6, §6.8 | Designed — pending audit | Inspect the built inputs |
| W08 | 1.4.1 Use of Colour | A | Phase is text plus colour; refusals are text; links are underlined; no information is colour-only | §3.2 P-4, §4.2, §6.1 | Designed — pending audit | Check every colour-only element in the client |
| W09 | 1.4.2 Audio Control | A | No audio | §8 | N/A | Confirm none |
| W10 | 1.4.3 Contrast (Minimum) | AA | Every text-carrying pair computed at 4.5:1 or better (P01–P23); the disabled pair is exempt and recorded | §6.2, §6.3 | **Pass (computed)** for the design tokens | Recompute from the delivered stylesheet's hex values and compare; measure every rendered pair |
| W11 | 1.4.4 Resize Text | AA | All text in rem, no fixed heights, 200% target | §6.9 | Designed — pending audit | Set the browser text size to 200% and record clipping/overlap |
| W12 | 1.4.5 Images of Text | AA | No images, so no images of text | §6.10 | N/A | Confirm none |
| W13 | 1.4.10 Reflow | AA | **Not attempted** — no mobile-specific layout; a fluid single column is not a reflow design | §8 | **Fail (not attempted)** | Record the failure; do not claim otherwise |
| W14 | 1.4.11 Non-text Contrast | AA | Input/secondary boundaries 4.74:1 (P24); focus rings 6.57:1 (P25, P26) and inner rings 6.57:1/7.22:1 (P27, P28); the decorative hairline fails and is not load-bearing | §6.2, §6.3, §6.7 | Partial (one decorative token fails; stated) | Measure every component boundary and focus indicator on the client; confirm the hairline is decorative |
| W15 | 1.4.12 Text Spacing | AA | No fixed line boxes, no nowrap body text, no absolute labels | §6.9 | Designed — pending audit | Apply the text-spacing overrides and record clipping |
| W16 | 1.4.13 Content on Hover or Focus | AA | No custom hover/focus content, no tooltips | §6.10 | N/A | Confirm no hover-only content was added |
| W17 | 2.1.1 Keyboard | A | All controls native; no drag-and-drop; every action reachable by keyboard | §3, §6.6 | Designed — pending audit | Complete every task with the keyboard only |
| W18 | 2.1.2 No Keyboard Trap | A | No modal dialogs, no focus traps; refusals do not trap | §2.3 rule 5, §4.2 | Designed — pending audit | Tab through every page and every state |
| W19 | 2.1.4 Character Key Shortcuts | A | No single-character shortcuts are designed | §6.10 | N/A | Confirm none |
| W20 | 2.2.2 Pause, Stop, Hide | A | The countdown auto-updates every second; no pause control is designed; the update is essential to FR-16 | §4.1 | Partial (essential-content exception claimed; stated) | Record the claim and the exception; a pause control was not designed |
| W21 | 2.3.1 Three Flashes | A | No flashing content; no animation at all | §8 | N/A | Confirm none |
| W22 | 2.4.1 Bypass Blocks | A | Skip link as the first focusable element; landmarks | §2.3, §6.8 | Designed — pending audit | Confirm the skip link works on every page |
| W23 | 2.4.2 Page Titled | A | Unique title per page | §6.8 | Designed — pending audit | Read every page title |
| W24 | 2.4.3 Focus Order | A | DOM order is the focus order; no positive tabindex | §6.8 | Designed — pending audit | Tab through each flow |
| W25 | 2.4.4 Link Purpose (In Context) | A | Descriptive link text; no "click here" | §3, §5.4 | Designed — pending audit | Audit every link |
| W26 | 2.4.5 Multiple Ways | AA | **Not attempted** — no search, sitemap or alternate route; a voting form is reached from the list only | §8 | **Fail (not attempted)** | Record the failure |
| W27 | 2.4.6 Headings and Labels | AA | Descriptive headings and labels | §6.8 | Designed — pending audit | Audit all headings and labels |
| W28 | 2.4.7 Focus Visible | AA | Two-colour focus ring; computed against page, panel, primary and danger backgrounds | §6.2 P25–P28, §6.7 | **Pass (computed)** for the design tokens | Confirm the ring is present, unclipped and visible on every control in every state |
| W29 | 2.5.1 Pointer Gestures | A | No multipoint or path gestures; every action is a click/keypress | §6.6 | N/A | Confirm none was added |
| W30 | 2.5.3 Label in Name | A | Visible labels are the accessible names; no icon-only controls | §6.6, §6.8 | Designed — pending audit | Audit control names |
| W31 | 3.2.1 On Focus | A | No context change on focus | §2.3 rule 6 | Designed — pending audit | Focus every control and observe |
| W32 | 3.2.2 On Input | A | No automatic submission; no change of context on input | §2.3 rule 6 | Designed — pending audit | Change every field and observe |
| W33 | 3.2.3 Consistent Navigation | AA | Identical header and home link on every page | §2.3 | Designed — pending audit | Compare navigation across pages |
| W34 | 3.2.4 Consistent Identification | AA | The same control is labelled the same everywhere (the message table fixes the wording) | §4.2 | Designed — pending audit | Audit labels across pages |
| W35 | 3.3.1 Error Identification | A | Refusals and input errors are text, adjacent, focusable and associated with the control | §4.2 | Designed — pending audit | Provoke each refusal; record position, focus and value preservation |
| W36 | 3.3.2 Labels or Instructions | A | Every field labelled; helper text and instructions are visible | §3, §6.8 | Designed — pending audit | Audit every field |
| W37 | 3.3.3 Error Suggestion | AA | Every refusal states what to do next; input errors say which field and what is wrong | §4.2 | Designed — pending audit | Audit every message for a correction |
| W38 | 3.3.4 Error Prevention (Legal, Financial, Data) | AA | A review step before a permanent cast; a confirmation page before deletion; the interface never claims reversibility it does not have | §4.3, §3.9 | Partial (the permanence itself cannot be reversed — stated) | Record the review/confirm steps and the permanence |
| W39 | 4.1.1 Parsing | A | Native HTML elements; no duplicated ids are designed | §6.8 | Designed — pending audit | Validate the delivered markup |
| W40 | 4.1.2 Name, Role, Value | A | Native controls with visible labels; no custom widgets | §6.6 | Designed — pending audit | Inspect the accessibility tree |
| W41 | 4.1.3 Status Messages | AA | `role="alert"` for refusals, `role="status"` for successes and phase changes; the countdown is deliberately excluded from live regions | §4.2, §4.1, §6.8 | Designed — pending audit | Force each message and observe the announcement |

**The count.** 41 rows: **2 pass (computed)** (W10, W28); **3 partial** (W14, W20, W38); **2 fail (not attempted)** (W13, W26); **8 N/A** (W01, W02, W09, W12, W16, W19, W21, W29); **26 designed — pending audit**. No row is blank and no row is a claim about the delivered client.

### 7.3 Criteria not attempted or only partly attempted, and why

| Clause | Why it is not attempted | Consequence |
|---|---|---|
| 1.4.10 Reflow (AA) | Mobile-specific layout is a confirmed out-of-scope boundary (`docs/01-requirements.md` §4.3; `docs/02-specification.md` §6.2). A fluid single column is not a reflow design at 320 CSS px, and this document does not pretend it is. | At 320 CSS px the design is expected to fail reflow. The audit will record the failure. |
| 2.4.5 Multiple Ways (AA) | The interface has no search, sitemap or alternate route; a specific voting form is reached from the list only. No requirement asks for a second way, and adding one would be a new capability. | A person who cannot use the list cannot reach a voting form by another in-product route. The audit will record the failure. |
| 2.2.2 Pause, Stop, Hide (A) — partial | The countdown must update while open (FR-16). A pause control would stop the display of a requirement, not an animation; the update is essential to the content. The design claims the essential-content exception and records the claim. | The design has no pause control. If the audit or `ca` rejects the exception, the design needs a "freeze the display" control that does not change the server's phase. |
| 3.3.4 Error Prevention (AA) — partial | The system cannot reverse a cast ballot or a deletion of a voting form (CR-3, FR-13: the record is permanent). The review and confirmation steps are the preventive mechanism; the permanence is the requirement. | A person can still make a permanent choice; the interface makes it deliberate and states the consequence. |
| 1.4.11 Non-text Contrast (AA) — partial | The decorative hairline fails 3:1. It is not a control boundary; the boundaries that must be perceived pass. | If the client uses the hairline as a boundary, it is a defect against §6.3 F-2. |

### 7.4 Nielsen's ten heuristics

All ten are addressed. Each row names where the design applies the heuristic and where it is only partly met — a list of ten ticks would be a lie.

| # | Heuristic | Where the design applies it | Where it is only partly met |
|---|---|---|---|
| N1 | Visibility of system status | Phase block, countdown, session bar, loading labels, success and refusal messages, "The count is made from the recorded ballots and does not change" | The countdown can be stale after an administrator changes the closing time (§4.1); the live count is manual-refresh only; the delivery-failure list has no time to show because none is stored (§3.11) |
| N2 | Match between system and the real world | The vocabulary (`docs/00-glossary.md`), phase words, a countdown in days/hours/minutes/seconds, "the account ending ••••42" | The exact-text phone rule asks a person to reproduce the administrator's typing (§3.5, T-7); the failure list's order is not a recency order |
| N3 | Control and freedom | "Change selection" before casting; "Cancel" on create/manage/delete; "Use a different phone number"; "Discard changes and show the saved options" | No sign-out (ADR-7); no way to undo a cast (permanent, CR-3); a refusal cannot be dismissed without addressing its cause |
| N4 | Consistency and standards | One message per code and context; the same control labels across screens; native HTML controls; one h1 per page | The two sign-ins are deliberately different doors with different credentials and refusals (ADR-8); the interface must not imply one sign-in, and the copy has to explain the difference |
| N5 | Error prevention | The review step before a permanent cast; the delete confirmation; the stated protections before they are hit; the disabled submit with a stated reason | Closing-time values the requirements leave unconstrained are not refused (gap G-6); the design warns of the consequence instead |
| N6 | Recognition rather than recall | Options visible with labels; the chosen option shown in the review; the form name in the breadcrumb and h1; the masked phone in the session bar and the review; the simulated code shown | After a reload the voter cannot be reminded that they already cast a ballot: the interface may not read the per-account record (§4.3, §11 E-9) |
| N7 | Flexibility and efficiency of use | The list is the hub; the manage regions are together; "Create another account"; the return path after sign-in; keyboard-native controls; the countdown needs no reload | No keyboard shortcuts, bulk operations, search or filtering; one column for all screens (mobile not designed) |
| N8 | Aesthetic and minimalist design | Only the data the model holds; no dashboard, no decorative imagery, no count where it is not authorised; the list minimal | The manage screen carries three regions and several consequence notes; the honesty copy adds text (required by FR-28); the countdown and the fixed closing time both appear while open |
| N9 | Help people recognise, diagnose and recover from errors | The refusal table (what happened / what did not / what next); focus at the message; the unknown-outcome retry guidance; the delivery-failure recovery path; S10 | A permanent cast cannot be recovered (by design); the failure list cannot show a time or a reason (not stored) |
| N10 | Help and documentation | Helper text on the exact-text phone rule; the consequence notes on create/manage; the "what this step does and does not prove" note; the no-reset note | No in-app help centre, FAQ or contact route (no requirement; operational); the administrator secret setup lives in the run instructions, not the interface |

### 7.5 ISO 9241-110 dialogue principles

All seven are addressed, with the partial and not-met ones named.

| # | Principle | How the design applies it | Where it is only partly met |
|---|---|---|---|
| I1 | Suitability for the task | One screen per task moment; the list → voting form → sign-in → ballot path; the administrator's create/manage/delete/accounts/failures tasks each have a screen; the count appears where the form is | The review step adds one click to a cast; the selection list is a route the use cases assume but no requirement states (architecture §5.3, XD-9) |
| I2 | Self-descriptiveness | Headings, labels, phase, helper text, the countdown's label and the note that it is display-only, the limitation note, the refusal messages | The raw refusal code is not shown (jargon); the response carries it, but a support person reading the screen cannot quote a code |
| I3 | Conformity with expectations | Native HTML controls; a countdown with a single target; a confirmation before a permanent action; a confirmation page before deletion; the glossary's vocabulary | A person expecting "phone verification" finds an honest statement that the phone is not verified; a person expecting a confirmation value finds none; a person expecting a sign-out finds none — all stated, none hidden |
| I4 | Learnability | One hub; consistent controls; the review step; helper text; short tasks; the sign-in screens explain the two doors | The administrator/account distinction and the exact-text phone rule take a sentence to learn; the two sign-ins are two doors by design |
| I5 | Controllability | The person sets the pace; nothing auto-submits; the countdown is display-only; the administrator can change the closing time; Back and Reload work predictably | The countdown changes the page state at zero without the person's action (it is the phase, but it is a state the person did not request); the administrator can change the closing time while a person is watching, which can make a displayed countdown stale |
| I6 | Error tolerance | Refusal messages that state the outcome; preservation of valid values; the safe-retry guidance for unknown outcomes; the review step; the delete confirmation | A cast ballot cannot be undone; a lost response to a cast cannot be checked by the voter against a record (no record is exposed) |
| I7 | Customisability | **Not met and not designed.** The interface has no settings, personalisation, display preferences, theme or layout choice; the requirements ask for none, and inventing one would be a new capability. | The interface is one fixed presentation. This is stated, not dressed up |

### 7.6 What the audit round adds

The later round will extend this document with measured evidence; it will not rewrite the design:

1. The contrast table recomputed from the **delivered stylesheet's** hex values and compared with §6.2; a difference is a finding against the client or against this document.
2. The keyboard walkthrough for every task and every refusal state (W17, W18, W24).
3. The focus-visible check on every control and surface (W28).
4. The refusal-position measurement of §4.2 rule 6, taken on the rendered pages: bounding boxes, scroll position and preserved values, with the exact numbers.
5. The text-resize (200%) and text-spacing checks (W11, W15); the 320 CSS px reflow check, expected to fail (W13); the multiple-ways check, expected to fail (W26).
6. The screen-reader check of the status and refusal announcements (W41), including that the countdown is not announced every second.
7. Every datum on every rendered screen traced to §3.1 and `docs/05-data-model.md`; any new datum found is a finding.
8. Every message the client emits compared with the §4.2 and §3 tables, and added to the TST-28 audit set if it is not already there; any message that claims the phone is verified is a defect.
9. File-and-line citations to the client replace "this document §…" references where the clause is about the delivered interface.
10. The limitations of §10 re-examined: which became real, which were mitigated, which were accepted.

---

## 8. Deliberately not designed

These are stated rather than pretended. None is met by this document; the audit will record each as not attempted or as a stated limitation.

| Not designed | What it would require | Why it is not designed | What the interface does instead |
|---|---|---|---|
| **Mobile layout** | Breakpoints, touch-specific sizing, a viewport layout, reflow at 320 CSS px | Confirmed out of scope: "No mobile-specific layout" (`docs/01-requirements.md` §4.3; `docs/02-specification.md` §6.2). | One fluid single column with 44px controls. It does not claim to be designed for a phone, and WCAG 1.4.10 is not attempted (§7.3). |
| **Dark mode** | A second palette, `prefers-color-scheme` handling, re-measured contrast for every pair | No requirement asks for it; the customer excluded related presentation scope, and a second palette would need its own measurement. | The light palette only. The OS dark-mode preference is not handled. |
| **Localisation** | Translation, a locale mechanism, translated messages, RTL support, locale-dependent date formatting | Confirmed out of scope: "No localisation — the interface is in English only" (`docs/01-requirements.md` §4.3). | English only, `<html lang="en">`, fixed message text, fixed formats with an explicit zone label. |
| **Animation** | Transitions, spinners, skeleton screens, animated countdown, `prefers-reduced-motion` rules | No requirement asks for it; a countdown that changes as text is not animation, and flashing or motion could create a 2.3.1 risk the design does not need. | Text substitution only; no transitions, no spinner, no skeleton. If the implementer adds animation, it must be recorded and measured, and a flash check applies. |

**Also not designed, and stated for the same reason.**

| Not designed | Consequence |
|---|---|
| A no-scripting fallback for the countdown update, the in-page submissions and the time-zone conversion | The design assumes scripting (§4.1, §4.4, §4.7). Static content still renders, but a countdown would not update and an in-page refusal may behave differently. This is a recorded limitation, not a claim. |
| Print styles | Printing a page is not a task. |
| A forced-colours / high-contrast mode | Not designed; the design relies on its own tokens. The audit will record what the OS forced-colours mode does to the built client without claiming it was designed. |
| RTL layout | Not designed; English only. |
| Any settings, profile or personalisation screen | No requirement; §7.5 I7. |
| Search, filtering, sorting controls, pagination | No requirement; no maximum number of voting forms exists (§10). |
| A help centre, FAQ, contact form or error-reporting channel | No requirement; the honesty copy is placed where it is needed. |
| Any test-only control (a clock control, a delivery-mode control, a pause) | ES-6 and ADR-12: not customer-visible behaviour. |

---

## 9. Dated note: the audit against the built client

**30 November 2026.** This document is the design the client is built against. The **audit against the built client happens in a later round**. When it does:

- This document will be **extended with measured evidence, not rewritten.** The design decisions, the screens, the messages and the token arithmetic stay as the record of what was intended; the audit adds what was measured, with the file and line in the client, and records any divergence as a finding against the client or against this document.
- The audit will take the measurements listed in §7.6, including the refusal-position measurement that answers the recorded 352-pixel failure, the recomputation of every contrast ratio from the delivered stylesheet, the keyboard and focus walkthroughs, the 200% text and 320 CSS px checks, and the comparison of every message with the §4.2 and §3 tables.
- The audit will cite no screenshot that it has not opened, and this design cites none: no client screen exists at the date above, so no screenshot is cited here.
- The audit will state what it found as **pass, partial or fail, with evidence**, and it will not claim a standard is met. A check it cannot verify is a fail, not a blank.
- Any new datum the built client renders that is not in §3.1 or `docs/05-data-model.md` is a finding, not a silent addition. Any refusal code the client emits that is not in §4.2 is a finding.

This dated note is the only promise in this document: the design is measured later, and the measurement is reported with its failures.

---

## 10. Where this design is weakest

The three the designer considers most serious are listed first, then the other known weaknesses.

| # | Weakness | Why it is weak | What would improve it | Where it is recorded |
|---|---|---|---|---|
| WK-1 | **The countdown can be stale after an administrator changes the closing time** | The page updates locally from a sampled anchor and re-checks only when it reaches the old zero. Between the change and that moment, a voter can see a countdown that is too large (the time was shortened) or too small (it was extended); the server still decides correctly, but the screen can be wrong, and the person cannot tell. | Re-request the remaining interval on a cadence, or push a change event. Both add network behaviour and load the requirements do not ask for; the single re-check was chosen as the smallest honest correction. | §4.1, §4.5, N1, I5 |
| WK-2 | **No persistent "this account has already cast a ballot" state** | The record of which accounts cast a ballot is stored (`ballot_right`), but the interface boundary does not expose a per-account state (`docs/04-architecture.md` §2.7 "never crosses"). After a reload, a voter sees the ballot control again and can try again; only the `already_voted` refusal tells them. A voter may think their ballot was lost, or make a wasted attempt. | A server-rendered "you have already cast a ballot on this voting form" state derived from `ballot_right` for the signed-in account. It is a per-account fact crossing the boundary, so it needs `dg-design` and `ca`; it is escalated as E-9, not invented. | §4.3, N6, I6 |
| WK-3 | **The two sign-ins in one browser are an unresolved assumption** | The design assumes one completed sign-in per browser session (the singular session cookie of `docs/04-architecture.md` §2.7; one `subject_kind` per `sign_in`). If the implementation holds both, the replacement warnings are wrong; if it holds one, a person who is both administrator and voter cannot use both in one browser and must know that. The header reports two independent facts, so the display survives either model, but the copy does not. | A decision by `dg-design` on the session model before the client is built. The interface then either removes the replacement warnings or keeps them and states the two-browser consequence. | §4.6, E-4 |
| WK-4 | **The account-creation phone field is cleared on `phone_taken`** | It keeps a full number off the rendered page (FR-33's intent), but it drops a typed value — the very failure class the round was told to avoid. The name is kept, and the dropped value is one that can never be reused, but it is still a loss and the person must retype. | Keep the number in the input and accept that it is the administrator's own live entry (arguably not an interface "display" of a stored number), at the cost of a refusal screen showing the full number. Escalated as E-8. | §4.2, E-8 |
| WK-5 | **The manage screen's `not_administrator` recovery opens a new tab** | A stale administrator page whose operation is refused `not_administrator` must sign in without losing the typed entries; the design opens the sign-in link in a new tab so the current page keeps its state. Tabs can be disorienting, and a person in a single-window environment loses the entries either way. | A session-refresh mechanism or an in-page sign-in would be needed; both add a capability. The current design is the smallest honest workaround. | §4.2, N9 |
| WK-6 | **The delivery-failure list cannot show a time or a reason, and its identification can be ambiguous** | No timestamp and no failure reason are stored (`docs/05-data-model.md` §3.7, §3.8), and the list identifies an entry by name plus masked phone; names are not unique and masked numbers can collide. Two failed sign-ins can look identical. | Storing a failure reason or time is a data-model change and a personal-data question; re-issuing both entries works but is a workaround. Escalated as E-2 and E-3. | §3.11, §11 |
| WK-7 | **No search, filter, sort or pagination on the list** | No requirement states them, and no maximum number of voting forms exists. A long list becomes a long page. | A filter or search is a new capability and would need the change procedure; the design does not invent it. | §2.4 |
| WK-8 | **The review step costs a click, and the design assumes scripting for the in-page interactions and the time-zone conversion** | The review is the only defence against a permanent mis-click; the scripting assumption is a limitation for a no-scripting environment, and no fallback is designed. | A no-scripting server-rendered fallback that re-displays the submitted values and places the message correctly; it is real work and is recorded as not designed (§8). | §4.3, §4.7, §8 |
| WK-9 | **The final count's audience depends on a reading that is not fully settled** | FR-30 says "any signed-in account", AC-30.2 requires an administrator to see the final count, and ADR-8 makes the administrator's sign-in a different subject kind. The architecture's §5.1 table says "any completed sign-in"; the screen follows that. If the implementation authorises only an account subject, the administrator is refused `not_signed_in`. | A decision by `dg-design` on the final-count audience (E-5). The screen's states are built for the "any completed sign-in" reading. | §3.4, E-5 |

---

## 11. Escalations and the data the model does not store

### 11.1 The data the interface wanted, and why it is not on a screen

The rule: a screen shows only what `docs/05-data-model.md` stores or derives. These are the values this design would have used if they existed. None is invented; each is either designed around or escalated.

| # | Wanted datum | State in the model | What the design does instead | Escalated? |
|---|---|---|---|---|
| E-1 | A voting form description or instructions for voters | **Not stored.** `voting_form` has only `name`, `opens_at`, `closes_at` (§3.1). | The form has a name and options only. No description field is designed (S5-E10). | Recorded; if the gate wants one it is a data-model change, not a UX addition. |
| E-2 | Why a sign-in-code delivery failed (a reason category) | **Not stored.** `sign_in.delivery_state` is only `delivered` or `failed` (§3.7); ADR-4's port returns a category, but the record does not keep it. | S9 says the delivery failed and offers the re-issue; it shows no reason. | Recorded; a stored reason would be new data and a personal-data question. |
| E-3 | When a delivery failed, so the list could show recency | **Not stored.** No timestamp on `sign_in` or `audit_event` (§3.7, §3.8); §5.3 of the data model explains why (personal data minimality). | S9 shows no time and says the order is not a recency order. | Recorded. |
| E-4 | The session model (one or two sign-ins per browser) | **A boundary question, not a missing column.** The design assumes one session-scoped sign-in reference (`docs/04-architecture.md` §2.7); the `sign_in` record has one subject kind. The session bar is designed as two independent facts so it can show either model. | §4.6's replacement warnings state the one-session consequence. | **To `dg-design`:** confirm the session model before the client is built; if both are held, remove the replacement warnings. |
| E-5 | The final count's audience: "any completed sign-in" or "an account only" | **A reading question.** FR-30 and AC-30.2 vs ADR-8's subject kinds; `docs/04-architecture.md` §5.1 says "any completed sign-in". | S2's final-count region is shown to any completed sign-in, per §5.1; the other state is the sign-in prompt. | **To `dg-design` and `ca`:** confirm the authorisation matches the reading, or the administrator would need a voter sign-in to see a final count. |
| E-6 | A form-level "this voting form holds recorded ballots" fact, for the delete control | **Derivable but not an authorised read.** It is a count > 0 over `recorded_ballot`; ADR-11 exposes only per-option aggregates and `docs/04-architecture.md` §5.2 exposes no other cut. | S7 states the rule before the attempt and relies on `form_has_ballots`; the button stays available. | **To `dg-design`:** may the delete screen show the fact before the attempt? If yes, it is a small read; if no, the current design stands. |
| E-7 | A total of all ballots on a voting form | **Derivable but not an authorised cut.** ADR-11 exposes per-option aggregates only. | No total is shown; only per-option counts. | Recorded; showing a total would need an authorisation decision. |
| E-8 | Keeping the typed phone number on the account-creation refusal | **The number is stored**; the question is whether re-displaying it in its live input after `phone_taken` counts as an interface showing the full number (FR-33). | The field is cleared and the name kept; the success state shows only the masked value. | **To `dg-design` and `ca`:** confirm the reading of FR-33 for a live input the administrator is typing. If a rendered full number is acceptable there, the field can keep the value. |
| E-9 | A persistent "this account has already cast a ballot" state | **Stored** (`ballot_right`) **but not exposed.** `docs/04-architecture.md` §2.7's "never crosses" list forbids per-account records; no operation reads the who-voted record for display. | The `already_voted` refusal is the only statement; a reload loses the confirmation (WK-2). | **To `dg-design` and `ca`:** a per-account "already voted" state for the account itself would fix WK-2; it needs a boundary decision, not a schema change. |
| E-10 | An administrator display name | **Not stored.** `administrator_identity` has only the fixed key and the salted verifier (§3.6); ADR-8 deliberately holds no personal data for the administrator. | The session bar says "Signed in as administrator" (§4.6). | Not needed; recorded so no one adds a name field casually. |
| E-11 | A validity period or expiry for the sign-in code | **Not stored, by decision.** ADR-7: there is no expiry. | The interface shows no code countdown and no "expires in" copy. | Not needed; showing one would contradict ADR-7. |
| E-12 | The account name on the voter's own screens | **Stored** (`account.name`), **but not in the boundary list** except for the failure list (§3.7 of the data model designs that list with the name). | The voter is identified by the masked phone only ("the account ending ••••42"). | Recorded; the name is used only where `docs/05-data-model.md` §3.7 designs it. |
| E-13 | The viewer's time zone as a stored value | **Not stored; not a model datum.** The instants are UTC; the zone is the viewer's environment. | The page formats in the viewer's zone and labels it; UTC if unknown. | Not a model change; recorded as a formatting dependency (§4.7). |
| E-14 | A per-form "created at" or "last changed" time, for sorting | **Not stored.** `voting_form` has no `created_at`/`updated_at` (§3.1), and §5.2 explains the absence. | S1 sorts by name; the list cannot say which form is newest. | Recorded. |

### 11.2 The points escalated to another role

| # | To | Point | Why it needs that role |
|---|---|---|---|
| ES-1 | `dg-design` | The session model: one or two sign-ins per browser (§4.6, E-4). | It changes the session bar's copy and the replacement warnings; it is an architecture decision, not a presentation choice. |
| ES-2 | `dg-design`, `ca` | The final count's audience reading (§3.4, E-5). | FR-30/AC-30.2 vs ADR-8's subject kinds; the screen follows `docs/04-architecture.md` §5.1's "any completed sign-in". |
| ES-3 | `dg-design` | Whether the delete screen may know a voting form holds recorded ballots before the attempt (E-6). | It is a read the architecture does not authorise today; showing it early improves the delete affordance. |
| ES-4 | `dg-design`, `ca` | Whether a full phone number may remain in the live account-creation input after `phone_taken` (E-8). | FR-33's "no interface shows the full number" vs the account creation operation needing the administrator to type it; the design's conservative reading is to clear it. |
| ES-5 | `dg-design`, `ca` | A per-account "already cast a ballot on this voting form" state for the signed-in account (E-9; WK-2). | It is a boundary decision: the who-voted record exists, but the interface's "never crosses" list does not expose it, even to the account itself. |
| ES-6 | `dg-design` | The selection list itself (`docs/04-architecture.md` §5.3, XD-9): the design depends on it; `ca` must confirm it is plumbing implied by the use cases, not a new capability. | The list is the hub of the information architecture; if it is refused, S1 cannot exist and the navigation needs a different shape. This was already escalated by `dg-design`, and this document states the dependency. |
| ES-7 | `ca` (via the project manager) | The note copy in §5 must be in the TST-28 message audit's set (NE-5); every message in §4.2 must be added if the verifier's list does not already contain it. | The audit's reach is bounded by the messages the interface defines; a message added later without being audited is a gap. |
| ES-8 | `dv-impl` | The client must implement the interaction rules, not just the layouts: the refusal placement and focus rules (§4.2), the countdown re-check at zero (§4.1), the two exceptions to value preservation, and the no-auto-refresh rule for the live count. | These are the behaviours the recorded failure and the requirements are about; a static layout that follows the screens but not the rules fails the design. |

**One cross-document tension found while writing this document, reported rather than resolved.** FR-30's statement says the final count is shown to "any signed-in account", its AC-30.2 requires that an administrator sees it, and ADR-8 makes the administrator's completed sign-in a different subject kind from an account's. `docs/04-architecture.md` §5.1 resolves it as "any completed sign-in", which this design follows; the specification's use case UC-12 A1 says the administrator is a signed-in account. One of the three wordings is wrong. It is recorded in §10 WK-9 and §11.2 ES-2; it is not settled by the UX design, and the screen is built to the architecture's reading.

---

**End of the UX design.** The screens are the interface; the data model is the ceiling; the audit is the measurement. This document makes no conformance claim and cites no screenshot: neither exists yet.
