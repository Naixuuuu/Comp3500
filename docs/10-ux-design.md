# 10 — UX design: the browser interface

| | |
|---|---|
| Document | A4 — the experience design: the screens, the end-to-end flows, the honesty the interface must carry, the visual design, the accessibility measurement, and what the interface deliberately does not do |
| Version | **2.0** — amended on 1 December 2026 for the four change requests the Customer accepted after reviewing the delivered client (`process/change-requests.md` §Rulings): `CR-D1` back navigation, `CR-D2` the country-code selector, `CR-D3` the visual design and framework, and `CR-D4`, now requirement `CR-16` (a voter creates their own account). |
| Status | **For the rebuild round.** The first browser client (`v0.5.0-beta.1`, ten screens, plain HTML/CSS/JavaScript, no framework) has been delivered, reviewed by the Customer, and measured by the verification group (33 checks: 29 pass, 3 partial, 1 fail; `docs/09-verification.md` §8). This version designs its **replacement**: eleven screens, a public self-registration route, a country-code phone entry, back navigation on every screen, and a visual design. The interface described here **does not exist yet**; the visual and accessibility statements are design commitments for the rebuild, not a measurement of it. |
| Prepared by | `dg-ux`, UX designer, design group |
| Prepared for | `dv-impl` (build the rebuilt client exactly to these screens, words and visual rules), `dv-verify` (the messages, the refusal paths, and the re-measurement of the accessibility checks), `dg-design` (the settled account-creation decision in `ADR-012`, and the `ADR-011` Amendment 2 record), `ca` (the honesty and accessibility evidence) |
| Input | [`process/change-requests.md`](process/change-requests.md) §Rulings (the four accepted requests); [`docs/01-requirements.md`](docs/01-requirements.md) v5 (`CR-16`; the withdrawn "No self-registration"); [`docs/08-api.md`](docs/08-api.md) **v1.2 (working copy, amended for `CR-16` and the country-code canonical phone form)** — the operations, request and response shapes, refusal codes and transport errors; [`docs/09-verification.md`](docs/09-verification.md) §8 — the delivered client's measured accessibility and its two interface findings; [`docs/02-specification.md`](docs/02-specification.md) §3; [`docs/03-use-cases.md`](docs/03-use-cases.md); [`docs/05-data-model.md`](docs/05-data-model.md); [`docs/04-architecture.md`](docs/04-architecture.md) §2.6, §6; [`docs/06-system-specification.md`](docs/06-system-specification.md) §9–§10; [`docs/00-glossary.md`](docs/00-glossary.md) v5; [`decisions/ADR-011.md`](decisions/ADR-011.md) and [`decisions/ADR-012.md`](decisions/ADR-012.md) (**the country-code and public-account amendments are in the working copy**; see §11.3); [`process/01-journal.md`](process/01-journal.md) entries 028–030 |
| The four honesty requirements | The phone is not verified, and the interface says so **where the code is entered** and **where the account is created**; there is **no "already voted" state** the system does not have; the countdown is a display and the server decides; after casting, the interface states plainly that **there is no receipt**. §7 carries the exact words. The restyle must not move them into a footer; §7.8 makes that a rule. |
| Accessibility | Measured against **WCAG 2.1 Level AA**. The delivered client's measurement (29 pass, 3 partial, 1 fail) is recorded in `docs/09-verification.md` §8.3 and is **superseded for the rebuilt client**: this design cannot mark a client that does not exist, so it keeps the 33-check list, records the old client's measured result as history, and names in §8.7 the checks that the new screens and the new visual design put most at risk, so the verifier knows where to look first. No conformance claim is made. |
| Date | 1 December 2026 |

**How to read this document.** §1 is the job and the four changes. §2 is the actors and the limitations the screen must not misrepresent. §3 is the screen set, the shared shell, the **back-navigation rule** and the **country-code phone entry**. §4 is one section per screen. §5 and §6 are the two end-to-end flows with their refusal branches (including the new registration route). §7 is the honesty the interface must carry, including the complete message table and the rule that a restyle may not demote it. §8 is the accessibility measurement, the old client's measured result, and the re-measurement risks. §9 is the **visual design**: type scale, spacing rhythm, colour roles, component treatment, and the values that must survive the restyle. §10 is what the interface deliberately does not do. §11 is what the client round must do and what this design found. §12 dates the evidence.

**No conformance claim.** The customer excluded a *claim* of accessibility conformance, not the *measurement* (`docs/01-requirements.md` §4.3; constraint C-2). §8 reports what the design meets, what the delivered client measured, and what the rebuild must re-measure. It does not say the interface "meets WCAG".

---

## 1. The job, and the constraints that are fixed

**The server exists; the first client has been delivered and is being replaced.** The delivered server answers the documented operations over HTTP (`docs/08-api.md`). The first browser client, `v0.5.0-beta.1`, serves ten screens in plain HTML, CSS and JavaScript with no framework and no build step (`process/01-journal.md` entry 028). The Customer reviewed it and accepted four changes (`process/change-requests.md` §Rulings). This document designs the **rebuilt client**. It **calls the delivered operations and invents no operation**; where the interface has to say something, the words are fixed here because the operations carry codes, not sentences (`docs/08-api.md` §2.3).

**The four changes, and what each does to this design.**

| Change | Ruling | What it changes here |
|---|---|---|
| **`CR-D1`** back navigation | accepted, this round | Every screen gets a named, keyboard-reachable back control. The rule and the "came from" versus "parent" distinction are in §3.6; the cast confirmation is no longer a dead end. |
| **`CR-D2`** country-code selector | accepted; **amends `ADR-011`, not `CR-12`** | The phone entry on voter sign-in, self-registration, the administrator's account creation and the re-issue becomes a **calling-code selector plus a national-number field** (§3.7). The canonical form is settled in the amended API working copy: the two fields are normalised to `+<calling-code><national-number>` and matched or stored in that form (`docs/08-api.md` §4.2/§4.14, v1.2; `ADR-011` Amendment 2). |
| **`CR-D3`** visual design and framework | accepted, both this round | §9 specifies the visual design: type scale, spacing rhythm, colour roles beyond contrast, component treatment, and the values a restyle must not lose. The client may be rebuilt on a framework; **this design names no framework** and is expressible in any. The "no build step" delivery property is deliberately replaced by the implementer's decision, not by this document. |
| **`CR-D4` → `CR-16`** self-registration | accepted; **`CR-16`, M3 = 3** | A new public screen, **S11 Create your account** (§4.11), opened from the home and from the `account_not_found` dead end on the sign-in screen. The out-of-scope item "No self-registration" is withdrawn. The account-creation operation is public in the amended API (`docs/08-api.md` v1.2; `ADR-012` amendment), and S11 is its public screen (§11.3). |

**The client calls the delivered operations.** The seventeen operations are the whole command set. The amended API working copy (`docs/08-api.md` v1.2) makes the account-creation operation **public** (`CR-16`) and changes the phone fields of voter sign-in, the re-issue and account creation to `calling_code` + `national_number`, normalised to the canonical `+<calling-code><national-number>`. `CR-16` changes the **audience** of account creation, not the need for a new operation; `CR-D2` changes the **phone representation**, not the operation set. If the server lands the amendment differently, the screen calls the operation it is given and the wording here does not change. The client does not invent an operation.

**Desktop-first.** The customer confirmed that a mobile-specific layout is out of scope (`docs/01-requirements.md` §4.3). The design is a single-column desktop layout, usable with a keyboard and a screen reader, and it makes no claim about phones. The delivered client happened to reflow at 320 CSS px and the verification group measured that as a pass (`docs/09-verification.md` §8.3, A16); that is a measured fact about that build, not a mobile design claim, and the rebuild must not turn it into one.

**English only.** The customer confirmed that localisation is out of scope. The interface is in English; the page language is English.

**One browser session holds one sign-in.** Starting any sign-in replaces the previous one for that browser session (`docs/08-api.md` §2.2). The interface warns before a replacement and shows the person which sign-in it remembers (§3.4).

**The client knows only what it was told.** There is no operation to read the requester's sign-in state (`docs/08-api.md` §5). The client remembers the sign-in responses it was given and never invents a state (§3.4). The new registration does not sign the person in: it creates the account, and the person then signs in with a code (§5).

**No implementation code, and no framework named.** This document describes screens, states, words, visual rules and interaction. It contains no HTML, CSS or JavaScript and no framework or component names. Colours and sizes in §8–§9 are design values; the client implementer chooses the code and the framework.

**The design may not contradict the accepted limitations.** The customer accepted two named limitations (`T-2`, `T-17`) and the requirements record several more; the interface must not promise more than the system gives (`docs/04-architecture.md` §6; journal entries 020–021, 030). §2.3 lists the ones that touch the screen and the exact words allowed.

---

## 2. The two actors, their jobs, and what the screens must never let them do

### 2.1 The two actors

There are exactly two actors (`docs/01-requirements.md` §3). There is no auditor, presiding officer, observer or audience for a live count, and no screen implies one.

| Actor | What they are trying to do | What the interface must let them do |
|---|---|---|
| **Voter** | Get an account if they have none; sign in to it; cast one ballot on a voting form; see the outcome afterwards. | **Create their own account** (`CR-16`); sign in with the phone number and the sign-in code; view any voting form's options, phase and countdown; cast one ballot on an open form for one option; see the final count after the form closes; recover from a wrong code or a failed delivery. |
| **Administrator** | Set up and run the voting forms, and recover a voter whose code was not delivered. | Sign in as administrator; create, view, change and delete voting forms within the protections; change the options before opening and the closing time while not closed; see the live count while open and the final count after closing; create a voter account through the same public operation, as a convenience with no special privilege (`ADR-012` amendment); re-issue a sign-in code after a delivery failure. |

**Role overlap.** The requirements do not say whether an administrator may also hold a voter account (gap G-8). The system keeps one sign-in per browser, so a person who is both signs in as one or the other in a browser, and the interface warns before replacing a sign-in. The public registration route is open to everyone, including a person who is also an administrator; the system does not link the two.

### 2.2 What the screens must never let the actors do

The server enforces every one of these; the interface must not offer an action as though it would work, and must show the refusal when the server returns one. Hiding an action is an affordance, never the enforcement.

| Must not be able to | The server's answer | What the screen does |
|---|---|---|
| Create, change or delete a voting form without a completed administrator sign-in | `not_administrator` | Shows the administrator sign-in prompt; no administrator action is offered as a result. |
| Change a form's options after it opens | `options_frozen` | Shows the options read-only with the reason; a stale save gets the refusal. |
| Change anything on a form after it closes | `form_closed` | Shows the closed state; the change controls are not offered; a stale save gets the refusal. |
| Delete a form that holds recorded ballots | `form_has_ballots` | States the protection before the attempt; the refusal says nothing was deleted. |
| Create a second account on a phone number already used | `phone_taken` | Shows the refusal; on the public screen it offers **sign in with that number instead**, because one phone number belongs to one account. |
| See a voter's sign-in code | No operation returns it (`docs/08-api.md` §4.4) | The re-issue screen says the code is not shown to the administrator. |
| See a full phone number | Every response carries only the masked value (`FR-33`) | Only masked numbers are shown. |
| Cast a ballot without a completed voter sign-in | `not_signed_in` | Offers the voter sign-in instead of a cast. |
| Cast a second ballot from one account on one form | `already_voted` | Shows the refusal; no second ballot is claimed. |
| See a voting form's live count while open | `not_administrator` (and no live count is returned to a voter) | The live-count panel is only offered when the client remembers an administrator sign-in. |
| See the final count before the form closes | `final_count_not_available` | The final count is requested only after a fresh read says the form is closed. |
| Sign out, reset an administrator secret, or change or delete an account | No operation exists | No screen or control offers it. (Self-registration creates an account; it does not manage one.) |
| See anyone's ballot, a who-voted list, a count history, a receipt or a ballot reference | No operation exposes it | No screen shows or links to it. |

### 2.3 The limitations the interface must not misrepresent

The customer accepted two named limitations (`T-2`, `T-17`), the requirements record others, and `CR-16` records a consequence the customer accepted knowingly. The interface does not need to recite every one of them, but it must not say anything that contradicts them. This table fixes what the interface may say.

| Limitation | What the interface must not say | What it may say |
|---|---|---|
| **The phone is not verified** (`T-10`, FR-28) | "Phone verified", "we confirmed your number", "your number is safe", "ownership proven", "2FA", "second factor". In the simulated composition the code is on the screen: the interface must not imply the code reached a handset. | "The sign-in code checks that the code was typed correctly. It does not prove that the phone number belongs to you." In the simulated composition: "This code is shown on the screen because delivery is simulated in this prototype. Anyone who can see this screen can complete this step." |
| **Account creation is open, and accounts are not bounded** (`CR-16`, accepted knowingly) | "Only the administrator can create accounts"; "creating an account proves your identity"; "one person, one account". | On the registration screen: "Anyone can create an account with any phone number. The system does not verify the number and cannot tell whether two accounts belong to the same person. One phone number belongs to one account." |
| **One ballot per account, not one person** (CR-6, CR-12) | "One person, one vote", "we prevent double voting", "your identity is checked". | "One ballot per account on each voting form"; "one phone number belongs to one account"; "the system cannot tell whether two accounts belong to the same person". |
| **`T-2` — the raw database file** (`ADR-004`, `ADR-008`) | Any absolute unlinkability claim: "no one can ever connect your ballot to you", "your vote is completely anonymous". | At most, about the records: "The ballot is recorded without your account being recorded on it." It must not extend this to a copy of the database file or to what someone with direct access could infer. |
| **`T-4` — the live count and observation** | "The live count is anonymous", "watching the count cannot reveal a vote". | "The live count is the number of recorded ballots per option; only the administrator sees it while voting is open." |
| **`T-5` — the server clock is the authority** (`ADR-008`) | "The closing time is proof", "the countdown closes the form". | "The countdown shows the time remaining that the server reported. The server decides whether a ballot is accepted." |
| **`T-9` / `CR-D2` — the phone entry is now structured** (`ADR-011` Amendment 2) | "We will find your account whatever you type"; "any format is fine"; a claim that the national number has been validated against a real numbering plan. | "Choose the calling code, then type the national number. Spaces, hyphens, brackets and dots are ignored; leading zeros are significant. The system matches the number in its stored form." The interface does not add a format rule of its own (§3.7). |
| **`T-11` — no session expiry** (`ADR-010`) | "Your session will expire", "log out" (the word "Sign out" is now the delivered control: `CR-D24`, §17.2). | "You stay signed in until you close the browser." |
| **`T-12` — the administrator secret has no reset** (`ADR-012`) | "Reset your secret", "forgot secret". | "The administrator secret is set when the system is installed. There is no reset; if it is lost, the person who installed the system must set it again." |
| **`T-17` — a closed form and a backwards clock** (`ADR-008` amendment) | "This form can never be reopened", "closed for ever", "permanent closure". | "Voting on this form has closed. No ballot can be cast now." The administrator may be told: "The system refuses changes to a closed voting form." |
| **`T-15` — no undo, no receipt** (`ADR-004`, `ADR-008`) | "You can correct your ballot", "keep your confirmation", "check your ballot later". | "Your ballot was recorded. There is no receipt and no confirmation number." |

---

## 3. The screen set and the shared shell

### 3.1 The eleven screens

The rebuilt client has **eleven screens**: ten task screens and one shared problem screen. Each screen calls only the operations named. The names are the names the client build must use.

| # | Screen | Actor | Operations it calls | What it is for | Use cases |
|---|---|---|---|---|---|
| S1 | **Voting forms** | Anyone | 5 — list voting forms and select one | The home page: find a voting form, see its phase, reach the two sign-ins and the public **Create your account** route; administrator shortcuts when the client remembers an administrator sign-in. | UC-3 step 1, UC-9 step 1 |
| S2 | **Voting form** | Anyone; cast needs a completed voter sign-in; live count needs administrator; final count needs any completed sign-in | 6 — view a voting form; 13 — cast a ballot; 8 — final count; 7 — live count | The form's name, phase, countdown and options; cast one ballot; see the final count after closing; the administrator's live count while open. | UC-9, UC-10, UC-11, UC-12 |
| S3 | **Voter sign-in** | Voter | 2 — sign-in start; 3 — sign-in complete | Choose the calling code, enter the national number, receive the code by the configured route, enter the code, complete the sign-in. | UC-8 |
| S4 | **Administrator sign-in** | Administrator | 1 — administrator sign-in | Enter the administrator secret. | UC-1 |
| S5 | **Create a voting form** | Administrator | 9 — create a voting form | Name, opening time, closing time, options. | UC-2 |
| S6 | **Manage a voting form** | Administrator | 6 — view a voting form; 10 — change options; 11 — change closing time | Change the options before opening, the closing time while not closed, and reach the delete screen. | UC-3, UC-4, UC-5 |
| S7 | **Delete a voting form** | Administrator | 6 — view a voting form; 12 — delete a voting form | Confirm a deletion and state the protection on recorded ballots. | UC-6 |
| S8 | **Create a voter account** (administrator convenience) | Administrator — the same public account-creation operation; no special privilege (`ADR-012` amendment) | 14 — create a voter account | Create an account for a voter with a name and exactly one phone number, using third-person wording for an administrator who is creating an account for someone else. It calls the same public operation as S11 and grants no privilege. | UC-7 |
| S9 | **Re-issue a sign-in code** | Administrator | 4 — re-issue a sign-in code | Address a recorded delivery failure by the account's calling code and national number and re-issue the code. | UC-13 |
| S10 | **Problem page** | Anyone | none (it reports a failure of any screen) | A missing voting form, an unknown page, a server fault or a network failure; says what happened and where to go. | the `form_not_found` paths |
| S11 | **Create your account** | Anyone — the new public self-registration screen (`CR-16`) | the account-creation operation, reachable without a sign-in | A person with no account creates one with a name and one phone number (calling code plus national number), then signs in. | the new `CR-16` flow |

**Every screen is reachable from the home page** (S1) or from the screen that owns the object. There is no global menu, no dashboard and no settings screen.

```
S1 Voting forms ──► S2 Voting form ──► S3 Voter sign-in ──► S11 Create your account
      │                  │                   ▲                    │
      │                  └──► S6 Manage ──► S7 Delete             └── back to S3
      ├──► S4 Administrator sign-in ──► S5 Create a voting form
      │                              ├──► S8 Create a voter account (if the power remains)
      │                              └──► S9 Re-issue a sign-in code
      ├──► S11 Create your account
      └──► S10 Problem page (when a reference or a page is missing)
```

**The S8 / S11 relationship.** `CR-16` decides that a voter creates their own account, and `ADR-012`'s amendment settles the open question: account creation is **public**, the administrator has **no special account-creation privilege**, and an administrator may use the same operation while signed in. This design keeps both screens because they serve different copy: **S11** is the public self-registration route the requirement names ("Create your account", first person), and **S8** is a convenience entry ("Create a voter account", third person) for an administrator who is creating an account for a voter who asked them. Both call the same public operation; neither grants a privilege. If the owner prefers a single public screen, S8 and its shortcut can be removed without changing S11.

### 3.2 The shared shell

Every screen uses the same shell.

- **A skip link** is the first thing a keyboard reaches: "Skip to main content".
- **A header**: the product name "Voting system" (a link to S1), and the sign-in state (§3.4).
- **A back control** at the top of the main content, above the heading (§3.6): one keyboard-reachable control whose label names the screen it returns to. The home (S1) is the root and has no back control; every other screen has one.
- **The page title** is the screen name plus the subject where there is one (for example "Voting form: Best option — Voting system"); the visible heading is the same subject.
- **A one-line footer** on every page: "Prototype: text-message delivery is simulated until release; the phone number is not verified; casting a ballot gives no receipt." This is a summary, not the only place the limitation appears: §7 fixes where each statement must sit, and §7.8 forbids moving them into the footer alone during the restyle.
- **Error messages are inline**, next to the control that caused them, and announced as alerts; success messages are announced politely (§7.6).
- **A missing form or page** goes to S10 rather than to an empty screen.

### 3.3 The screen's phases and states

Every screen has a small set of states the client implementer must build:

- **loading**: the data the screen needs is being read; the screen shows the page name and a short "Loading…" line in the place where the content will be; controls that would act on the absent data are not shown.
- **ready**: the normal state, with the data from the operation.
- **empty**: only where it can happen (S1 with no forms; a voting form with no options).
- **refusal**: the server refused an action; the screen shows the refusal message next to the control, keeps the person's valid input, and updates the display if the refusal means the state changed (for example `form_closed`). The phase is always shown **in words**, never as the raw phase value: "not yet open", "open for voting", "closed" (the delivered client's IF-1 finding, `docs/09-verification.md` §8.4, was exactly this mapping failing).
- **fault or offline**: the server could not be reached or returned an unexpected error; the screen says what is known, does not claim the action failed, and offers reload/return. S10 is the page-level version.
- **not signed in / not administrator**: the action needs a sign-in the client does not remember; the screen shows the sign-in prompt in the place of the action.
- **phase states** on S2 and S6: not open, open, closed (§4.2, §4.6).
- **registration states** on S11: default, input error, `phone_taken` (offers sign-in instead), success (account created, not signed in), fault/offline; and the registration does **not** produce a signed-in state (§4.11).

### 3.4 What the client remembers, and what it must not remember

There is no operation that asks "who am I?" (`docs/08-api.md` §5). The client keeps a short memory of what the server told it, for the browser tab:

1. **After a successful administrator sign-in (operation 1):** it remembers "administrator signed in". The header shows "Signed in as administrator"; the administrator actions are offered.
2. **After a successful voter sign-in start (operation 2):** it remembers "voter sign-in started", the masked phone number from the response, and — in the simulated composition only — the sign-in code that the response carried, for the code step. The response's `sign_in_code` field is present only in the simulated composition; when it is absent the client must not invent a code and must show the text-message wording.
3. **After a successful voter sign-in complete (operation 3):** it remembers "voter signed in" and the masked phone number.
4. **Registration is not a sign-in.** A successful account creation on S11 returns the account and no completed sign-in. The client does not pretend the person is signed in; it offers "Continue to sign in" (S3) with the calling code and national number carried over.
5. **Starting a new sign-in replaces the remembered one.** Administrator sign-in and voter sign-in start both replace the browser's previous sign-in (`docs/08-api.md` §2.2). Before the replacement the screen warns: "You are signed in as administrator in this browser. Signing in as a voter will replace that sign-in." and the reverse.
6. **A refusal from the server overrides the memory.** If an administrator operation returns `not_administrator`, the client forgets the administrator state and shows the sign-in prompt. If a ballot returns `not_signed_in`, it forgets the voter state. If a code is refused with `wrong_sign_in_code`, the started state is corrected (the refusal also covers "this sign-in was not started in this browser", `docs/08-api.md` §4.3).
7. **A new tab starts with no memory.** The cookie may still be valid, but no operation can tell the client so; the header shows the sign-in links, not a claim about the server. Signing in again replaces the old sign-in; this is safe and is stated on the sign-in screens.
8. **The client does not remember whether the account has voted.** There is no operation for it, and the interface must not invent one (§7.2). After a cast, the confirmation is shown for that response only. If the person leaves or reloads, the form is shown again with no "voted" marker; a second attempt is answered by `already_voted`.
9. **The client does not remember a receipt, a ballot reference, a delivery-failure state or a pending code.** None exists as a value the interface can use; the refusal messages are the only statements.
10. **The client does not remember the delivery mode.** It learns that delivery is simulated only from the presence of `sign_in_code` on a successful start; before that it says "a sign-in code will be sent" (or, in the prototype footer, that delivery is simulated until release). The re-issue screen cannot know the mode either and uses wording that is true in both (§4.9).

**Stale memory is normal and must be handled.** If another tab replaces the sign-in, or the browser session ends, a remembered state can be wrong. The interface must always act on the server's answer: show the refusal, correct the memory, and offer the sign-in. It must never treat its memory as an entitlement.

### 3.5 The wording rules

- Use the glossary's terms: voting form, option, ballot, recorded ballot, cast a ballot, opening time, closing time, countdown, live count, final count, sign-in code, voter sign-in, administrator sign-in, masked phone number, delivery failure, text message. For the phone entry use **calling code** and **national number** (§3.7).
- **The banned words, listed here only so the client does not use them:** login, user, results, tally, poll, election, candidate, timer, deadline, OTP, 2FA, verified phone, one person one vote, and receipt as a promised thing.
- The refusal codes are **not shown as raw codes** to the person; they are for the system and the tests. The screen shows the message in §7.7. The one exception is the footer's plain-language prototype note, which contains no code.
- A message says what happened, what did **not** happen, and what the person can do next. Every message has a next step; §7.7 was amended after the delivered-client measurement found seven messages without one (`docs/09-verification.md` §8.3, A29).
- The phase is always shown in words, never as the raw phase value (`docs/09-verification.md` §8.4, IF-1).

### 3.6 Back navigation on every screen

**The rule.** Every screen except the home has **one** back control at the top of the main content, above the heading and before the rest of the content in reading order; it is a keyboard-reachable link (not an icon-only control and not the browser's Back button) whose visible label and accessible name **state the destination**; it returns to **the screen the person came from** when that screen is known and usable, and otherwise to that screen's **fixed parent**; the home (S1) is the root and has no back control.

**The two destinations, and why they differ.**

- **The screen the person came from** is the last in-app screen the person navigated from in this tab. It is the right destination for a step within a task (S11 → S3, S7 → S6) and for a link from another screen that is not the object's parent (S6 opened from the "Manage" link on S1's row).
- **The parent screen** is the fixed screen that owns the current one: the list for the administrator's creation and recovery screens and the problem page; the voting form for manage and delete; the sign-in for registration. It is the right destination when there is no usable came-from: a fresh page load, a bookmark or a typed URL, a refresh, an external link, or a came-from that is the problem page.
- **The distinction matters when a person arrives from a link rather than a step.** S6 can be reached from **S1** (the "Manage" link in a row) or from **S2** (the "Manage this voting form" link). If the person came from S1, Back says "Back to voting forms" and goes to S1; if they came from S2, Back says "Back to the voting form" and goes to S2. The parent of S6 is S2, so a fresh load of S6 puts "Back to the voting form" on the screen even though the person may have expected the list. The label always names the actual destination, so the person is never surprised by where it goes.

**The parent map.**

| Screen | Parent (used when there is no usable came-from) | Typical came-from, and the label |
|---|---|---|
| S1 Voting forms | — (the root; no back control) | — |
| S2 Voting form | S1 | from S1 → "Back to voting forms" |
| S3 Voter sign-in | S1 | from S2 (to cast) → "Back to the voting form"; from S11 → "Back to create your account" |
| S4 Administrator sign-in | S1 | from an administrator screen that asked for the sign-in → that screen; else S1 |
| S5 Create a voting form | S1 | from S1 → "Back to voting forms" |
| S6 Manage a voting form | S2 (the form's page) | from S1 → "Back to voting forms"; from S2 → "Back to the voting form" |
| S7 Delete a voting form | S6 | from S6 → "Back to managing this voting form" |
| S8 Create a voter account (if kept) | S1 | from S1 → "Back to voting forms" |
| S9 Re-issue a sign-in code | S1 | from S1 → "Back to voting forms" |
| S10 Problem page | S1 | the came-from is not used (the previous screen may be the one that failed); the "Try again" action handles a retry |
| S11 Create your account | S1 | from S3's `account_not_found` message → "Back to sign in"; from S1 → "Back to voting forms" |

**The rules that go with it.**

1. **One control, one destination.** The back control is the single navigation control at the top of the main content; it does not compete with a second breadcrumb. Its label is the destination ("Back to voting forms", "Back to the voting form", "Back to sign in", "Back to managing this voting form").
2. **It works after a reload.** A reload loses the came-from, so the control falls back to the parent; the page must never show a back control that points at nothing or at the browser's previous page.
3. **It is not the browser Back button.** The control navigates to a named in-app screen; the browser's own Back button remains available and is not replaced or trapped.
4. **The confirmation is not a dead end.** The cast confirmation on S2 keeps S2's back control ("Back to voting forms") visible, so the screen that says "there is no receipt" also offers a way onward. This is the `CR-D1` complaint answered directly.
5. **Unsaved edits are protected.** On S5 and S6, if the person has typed changes that are not saved, the back control first shows an inline confirmation ("You have unsaved changes. Leave without saving? Leave / Stay") rather than silently discarding them. This is the same input-preservation rule as §7.6.
6. **The header home link remains.** The back control is the context-sensitive route; the header's "Voting system" link is the always-available route to the home. They are not the same control and both are kept.
7. **Keyboard order.** The skip link is first; the header follows; the back control is the first control inside the main content, before the heading; then the page content.

### 3.7 The phone entry: calling code and national number

**The change.** The phone entry becomes **two visible parts**: a **calling-code selector** and a **national-number field**. It replaces the single free-text phone field on **S3** (voter sign-in), **S8** (administrator account creation, if kept), **S9** (re-issue) and **S11** (self-registration). The selector and the national number are one group with one legend ("Phone number") and two visible labels ("Calling code" and "National number").

**The selector.**
- It is a list control (a real, keyboard-operable selection control, not a custom div) showing each option as the calling code and a short region label, for example "+852 — Hong Kong". The list is a **short, fixed list of the calling codes the deployment offers**, not a global country database: the system serves one voting context and the design does not add a data dependency the Customer did not ask for. The deployment's own code is the default selection.
- The person chooses the code; the national number is typed once. The two parts are sent as the operation's `calling_code` and `national_number` fields; the server removes spaces, hyphens, brackets and dots, normalises them to the canonical form `+<calling-code><national-number>`, and matches or stores that canonical value (`docs/08-api.md` §4.2/§4.14, v1.2 working copy; `ADR-011` Amendment 2). The calling code is 1–3 digits without a `+` in the request; the selector displays it with the `+`. The national number is 2–15 digits; leading zeros are significant. The client **does not add a format rule of its own**: it does not reject the separators the server ignores, insert its own grouping, or normalise the number before sending it.
- A helper line states the rule: "Choose the calling code, then type the national number. Spaces, hyphens, brackets and dots are ignored; leading zeros are significant. The system matches the number in its stored form."
- The national-number field is labelled "National number" with the helper "The part after the calling code, for example 9123 4567. Spaces, hyphens, brackets and dots are ignored; leading zeros are significant." It is a text field; the client accepts the separators the server ignores and does not reject characters the server has not defined a rule for.

**What the person sees when the chosen code and a mistyped number produce `account_not_found`.** The message names both parts and offers the next step, because the selector has removed the "which space was wrong" class of failure and what remains is a choice error:

> "No account matches the calling code +852 and the national number 9123 4567. Check the calling code and the number. If you have no account, create one."

- Both controls keep the person's values, so a single part can be corrected.
- The message echoes the chosen code and the entered national number — the person's own input — so they can see exactly what was compared.
- The message carries a link to **S11 Create your account**, which is the route that was missing when the old screen dead-ended. If the person does not have an account, they do not have to go back to the home page to find the door.
- If the account exists but the number was mistyped, the correction path is the same message: fix the code or the number and start again.
- If the person reaches S11 from this message, S11 carries the same calling code and national number into its fields.
- On S11, the same `account_not_found` case does not apply (creation does not look up an account); the registration refusal on that route is `phone_taken`, whose message offers **sign in instead** with the same values (§4.11).

**The masked display.** After a successful sign-in start, the screen shows the response's `masked_phone` exactly as the server returns it, for example `+************34`. The mask is the server's: a `+`, twelve asterisks and the last two national digits (`docs/05-data-model.md` §2; `ADR-011` Amendment 2); the interface never shows the calling code or the rest of the number. After a successful account creation, it shows the response's `masked_phone`. The client never constructs, lengthens or shortens the mask, and never shows the full number after the request. The canonical form and the mask are the server's (`docs/08-api.md` v1.2; `ADR-011` Amendment 2); if they change again, the displayed value follows the server and the screen structure does not change.

**The re-issue screen.** S9 uses the same selector and national-number field. The administrator enters the calling code and the national number; the server ignores the separators, normalises the number and resolves the account by the canonical form. The four transport-level target errors are unchanged (§4.9).

---

---

## 4. The screens, one by one

Each screen section gives its purpose, its actor, the operations it calls, what it shows, its states (including its refusals), its back control, and what it never shows. The words are the source of the message table in §7.7.

### S1 — Voting forms (the home page)

**Purpose.** Find a voting form and see its phase; reach the two sign-ins and the public **Create your account** route; give the administrator shortcuts. This is the selection route that UC-3 step 1 and UC-9 step 1 assume.

**Actor.** Anyone.

**Operations called.** 5 — list voting forms and select one (the only call this screen makes).

**What it shows.** For each voting form: its name, its phase in words ("Not yet open", "Open for voting", "Closed"), and, for an open form, its closing time in the person's local time with the zone label. The list is ordered by name for display (the response is in form-key order; sorting the received list is presentation, not a new operation). No counts, no ballot data, no personal data.

**States.**
- **Loading:** "Voting forms" heading and "Loading voting forms…".
- **Ready:** the list. Each row links to S2.
- **Empty:** "No voting forms have been created yet." For an administrator: a link "Create the first voting form" (S5).
- **Fault/offline:** "The voting forms could not be loaded. Try again." with a retry that repeats operation 5. If the retry fails, S10 explains the server or network problem.
- **No refusal:** operation 5 has no refusal code.

**Create your account.** A public link, "Create your account", shown whether or not anyone is signed in, to **S11**. It is the second entry to the registration route (the first is S3's `account_not_found` message).

**Administrator shortcuts.** Shown only when the client remembers an administrator sign-in: "Create a voting form" (S5), "Create a voter account" (S8; the same public operation with third-person wording, no special privilege), "Re-issue a sign-in code" (S9), and a "Manage" link on each row (S6). They are shortcuts, not enforcement; a stale memory is corrected by whatever the operation returns (for account creation the only requirement refusal is `phone_taken`, because the operation is public).

**Sign-in state.** The header shows "Signed in as administrator" or "Signed in to the account ending ••••42" from the client's memory, or the links "Voter sign-in" (S3) and "Administrator sign-in" (S4). It never asserts that the person is not signed in when it does not know; the signed-out state is the links.

**Back control.** None. S1 is the root; every other screen has one (§3.6). The header's product name is the home link from every screen.

**Never shows.** Counts of any kind; the full phone number; any account's data; a who-voted state; a "has voted" marker; test controls.

---

### S2 — Voting form

**Purpose.** Show a voting form's name, phase, countdown and options; let a signed-in voter cast one ballot; let the administrator see the live count while open; let any completed sign-in see the final count after closing. UC-9, UC-10 (which includes UC-9), UC-11 and UC-12 live here.

**Actor.** Anyone may view. Casting needs a completed voter sign-in. The live count needs a completed administrator sign-in and the open phase. The final count needs a completed sign-in of either kind and the closed phase.

**Operations called.** 6 — view the voting form when the page loads and when the person asks to refresh. 13 — cast a ballot. 7 — view the live count (administrator, open). 8 — view the final count (completed sign-in, closed).

**What it shows (operation 6).** The form's name; its phase **in words, never the raw phase value**; its opening and closing times in the person's local time with the zone label; while open, the countdown from the response's remaining interval; its options in presentation order, each with its label. The option references are used only to cast and never displayed.

**The three phase states.**
- **Not open.** "Voting on this form has not opened yet." The opening time and the closing time are shown. **No countdown value** is shown (FR-15). The options are listed so the voter can see what will be voted on. No cast control.
- **Open.** "Voting on this form is open." The countdown, the closing time, the options. A signed-in voter sees the cast control; a person without a completed voter sign-in sees "Sign in to cast a ballot" with a link to S3 that returns here; an administrator sees the live-count panel and the "Manage this voting form" link.
- **Closed.** "Voting on this form has closed." The closing time. No countdown; no positive remaining time (FR-16). The options are listed. No cast control. A completed sign-in sees the final count; a person without one sees "Sign in to see the final count" with both sign-in links.

**The countdown.** The client shows the remaining interval as a countdown: hours, minutes and seconds under 24 hours; days, hours, minutes and seconds at 24 hours or more; it updates every second without reloading the page; it shows zero at the closing instant and never a positive value after the server says closed. The countdown is **a display**: the note next to it says "The countdown shows the time remaining that the server reported when this page loaded. The server decides whether a ballot is accepted." When the countdown reaches zero the client reads the form again; if the form is closed the screen shows the closed state, if the form is still open the countdown restarts from the new remaining interval, and if the read fails the screen says "The countdown has reached zero. Reload to check whether voting is still open." The client never assumes the form closed without the server saying so, and never assumes it open.

**Casting a ballot.**
- The cast control is a list of the form's options with exactly one selectable, and the "Cast ballot" button.
- It is shown only when: the phase is open, the form has at least one option, and the client remembers a completed voter sign-in.
- A voter with a completed sign-in but no option selected who presses the button is told "Choose one option first." The interface does not send a ballot naming no option or two options.
- The ballot carries exactly one option reference from the options just read.
- **After a successful cast:** the cast control is replaced by the confirmation for this response. The countdown stays. The confirmation is not a stored state and is not shown again after leaving the page. The back control stays visible (§3.6), so the screen is not a dead end.
- **The confirmation.** "Your ballot was recorded." / "There is no receipt and no confirmation number. The system keeps no record you can use to check this ballot later, and a cast ballot cannot be changed." The confirmation does not say the person "has voted" as a standing state.
- **The one-ballot rule.** The page does not show whether the account has already cast a ballot; there is no operation that exposes it. The cast section says, before the button: "You can cast one ballot on this voting form. This page cannot show whether this account has already cast one; if it has, the system will refuse a second ballot." The `already_voted` refusal is the only statement that a ballot was already recorded.

**The live-count panel (administrator, open phase only).** Shows each option's label and the number of recorded ballots naming it from operation 7. If the response says the form is not open, the panel says "There is no live count because voting on this form is not open." A "Refresh" action reads operation 7 again; the panel says "These counts are read from the system when the panel loads or when you refresh them; they do not update by themselves." The panel is absent for a voter or a person not signed in. `not_administrator` → "The live count is only available to a signed-in administrator." with a link to S4; the client forgets the administrator memory. `form_not_found` → S10.

**The final-count panel (closed phase, any completed sign-in).** Shows operation 8's per-option counts with labels and says "These are the system's counts of recorded ballots." It makes no claim of cryptographic verifiability. `not_signed_in` → "Sign in to see the final count." with both sign-in links; the client forgets the voter memory. `final_count_not_available` (defensive) → "The final count is not available until voting on this form has stopped. Check again after the closing time." `form_not_found` → S10. An administrator sees it too: a completed administrator sign-in is a completed sign-in for this operation.

**Refusals on S2.**

| Refusal | When it reaches S2 | The interface response |
|---|---|---|
| `form_not_found` | Operation 6, 7, 8 or 13 for a form that does not exist. | S10: "This voting form does not exist. It may have been deleted. Go back to the voting forms list." For a cast attempt, add "No ballot was recorded." |
| `not_signed_in` | Operation 13 (stale voter memory) or 8 (stale/absent sign-in). | Cast: "You are not signed in to an account. Sign in to cast a ballot." Final count: "Sign in to see the final count." The client forgets the voter state and offers S3. |
| `form_not_open` | Operation 13 only under a backwards clock (the page said open, the server now says before opening). Defensive. | "Voting on this form has not opened yet. No ballot was cast. Wait until the opening time; this page shows the countdown when it opens." |
| `form_closed` | Operation 13 when the form closed between the page read and the cast, or the closing time was moved earlier. | "Voting on this form has closed. No ballot was cast. Reload the form to see its closed state." |
| `invalid_option` | Operation 13 only if the client sends no option or a foreign option — the interface does not do this. Defensive. | "The ballot was not accepted because the option was not one of this voting form's options. No ballot was recorded. Reload the form and try again." |
| `multiple_options` | Operation 13 only if the client sends more than one distinct option — the interface does not do this. Defensive. | "The ballot was not accepted because it named more than one option. No ballot was recorded. Choose exactly one option and try again." |
| `already_voted` | Operation 13 when the account already cast a ballot on this form (including a lost simultaneous attempt). | "This account has already cast a ballot on this voting form. Only one ballot per account is allowed on each voting form. No second ballot was recorded. You can see the final count after the voting form closes." No "voted" state is added to the page. |
| `not_administrator` | Operation 7 when the administrator memory is stale. | "The live count is only available to a signed-in administrator. Sign in as administrator." The client forgets the administrator state. |
| `final_count_not_available` | Operation 8 only under a backwards clock or a client bug. Defensive. | "The final count is not available until voting on this form has stopped. Check again after the closing time." |

**Faults and transport errors.** If operation 6 fails (network or a server fault), S10 says the form could not be loaded and offers retry. If operation 13 fails without a refusal, the screen says: "The request did not complete. We cannot tell whether the ballot was recorded. If you try again, the system will refuse a second ballot when one was already recorded." This is safe because the single-ballot rule is enforced by the system; the message does not claim a result. If operation 7 or 8 fails, the count panel says the count could not be read and offers retry; the last number is not presented as current.

**Back control.** "Back to voting forms" (S1). It stays visible in every phase and in the confirmation state.

**Never shows.** The live count to a voter; any count before the form is closed to a voter; a "you have voted" or "already voted" state; a receipt or ballot reference; the full phone number; another account's data; a count history; the code.

---

### S3 — Voter sign-in

**Purpose.** Start a voter sign-in with the account's calling code and national number, present the sign-in code by the configured route, complete the sign-in with the code, and offer the registration route if the person has no account. UC-8.

**Actor.** Voter.

**Operations called.** 2 — start voter sign-in with `calling_code` and `national_number`; the server normalises them to the canonical `+<calling-code><national-number>`. 3 — complete voter sign-in with the code.

**What it shows: the two steps.**

**Step 1 — the phone number.**
- Heading "Voter sign-in"; step text "Step 1: the phone number on your account".
- The **calling-code selector** and the **national-number field** as one group with the legend "Phone number" (§3.7). Helper: "Choose the calling code, then type the national number. Spaces, hyphens, brackets and dots are ignored; leading zeros are significant. The system matches the number in its stored form."
- The phone entry and the "Start sign-in" button are **one form**: pressing Enter in the national-number field starts the sign-in (the delivered client's IF-2 finding, `docs/09-verification.md` §8.4, was that the fields sat outside their form and Enter did not submit).
- The honesty note, next to this step (not in a footnote): "This step checks the sign-in code. It does not verify that the phone number belongs to you. Anyone who can see the screen can complete the step if the code is shown on the screen in this prototype." (§7.1.)
- A link: "Are you an administrator? Administrator sign-in."
- A link: "No account? Create your account" (S11), which carries the chosen code and national number.
- If the client remembers an administrator sign-in, a warning before starting: "You are signed in as administrator in this browser. Signing in as a voter will replace that sign-in."
- **Success:** the response carries the masked phone number and (simulated composition only) the sign-in code. The screen moves to step 2 and shows the masked phone. The client remembers "voter sign-in started".
- **Refusal `account_not_found`:** "No account matches the calling code +852 and the national number 9123 4567. Check the calling code and the number. If you have no account, create one." Both controls keep the values; the message has the link to S11 (§3.7).
- **Refusal `code_delivery_failed`:** "The sign-in code could not be delivered. The system has recorded the failure and the administrator can re-issue the code. Start the sign-in again; if it fails again, ask the administrator." The values stay; the client does not claim a code exists.
- **Fault/offline:** "The request did not complete. Try again." The values stay.

**Step 2 — the code.**
- Heading "Step 2: the sign-in code"; "Signing in to the account with the phone number ending ••••42" using the response's masked value exactly as the server returns it.
- **Simulated composition** (the code is present): a box "Sign-in code: {code}" with the note: "This code is shown on the screen because delivery is simulated in this prototype. Anyone who can see this screen can complete this step." The code is displayed as the server returned it; it is never sent anywhere else.
- **Release composition** (the code is absent): "A sign-in code has been sent as a text message to the phone number on the account. Enter it below." No code is displayed, and the client must not display one.
- The labelled code field; the "Complete sign-in" button; a "Start again" action that returns to step 1. The code field and the button are one form; pressing Enter completes the sign-in.
- The honesty note again, next to the code entry: "This checks the code; it does not prove that the phone number belongs to you."
- A note: "You stay signed in until Sign out is used." (The old "there is no sign-out" clause is removed by §17.2.)
- **Success:** the client remembers the completed voter sign-in and the masked phone. The screen shows "You are signed in to the account ending ••••42." and a "Continue" action that returns to the screen the person came from (a voting form, or S1). The confirmation is a message, not a standing page.
- **Refusal `wrong_sign_in_code`:** "That sign-in code is not correct. If you have not started the sign-in in this browser, start it again." The code field is kept so a single character can be corrected. The client keeps the started state; the API says the sign-in stays started, so a correct code can still be presented.
- **Refusal `code_delivery_failed`:** the same delivery-failure message as step 1: start the sign-in again; if it fails again, ask the administrator. The screen says plainly that the code cannot succeed while the recorded failure stands.
- **Fault/offline:** the request did not complete; try again; the typed code stays.

**Reload and lost memory.** If the client loses the started state, the screen shows step 1 again. Starting again creates a new sign-in and replaces the previous one; a code from the previous sign-in will not complete it. The screen says: "If you reload or open a new tab, you may need to start the sign-in again." There is no operation that reads a started sign-in.

**Back control.** "Back to the voting form" if the sign-in was started from a voting form; "Back to create your account" if the person came from S11; otherwise "Back to voting forms" (the parent, S1). Unsigned work is not discarded silently: the phone values stay until the screen is left.

**Never shows.** A code in the release composition; a code to anyone but the voter's own screen (simulated); the full phone number; a countdown or validity time for the code (none exists); a claim that the phone is verified; any administrator operation; a "resend code" button (the voter cannot re-issue; the administrator does).

---

### S4 — Administrator sign-in

**Purpose.** Sign in as administrator. UC-1.

**Actor.** Administrator.

**Operations called.** 1 — administrator sign-in with the secret.

**What it shows.** Heading "Administrator sign-in". A labelled secret field ("Administrator secret"); a "Sign in as administrator" button. Helper: "The administrator secret is set when the system is installed. There is no reset; if it is lost, the person who installed the system must set it again." A note: "Administrator sign-in and voter sign-in are separate. Signing in here replaces any sign-in in this browser." (The former "there is no sign-out" note is deleted by §17.2.) A link to S3.

**States.**
- **Success:** the client remembers the administrator sign-in; the screen shows "Signed in as administrator." and returns to the screen that asked for the sign-in (or S1).
- **Refusal `wrong_credentials`:** "That administrator secret is not correct. Nothing was signed in. Check the secret and try again; it is set when the system is installed and has no reset." The secret field is cleared for a fresh attempt (a secret that was wrong cannot be reused; clearing it is the one exception to keeping input, §7.6).
- **Fault/offline:** the request did not complete; try again; the entered secret is cleared.
- If the client remembers a voter sign-in, a warning before the attempt: "You are signed in to the account ending ••••42 in this browser. Signing in as administrator will replace that sign-in."
- If the client remembers an administrator sign-in, the screen does not ask again; it shows "You are signed in as administrator." with a link to S1.

**Back control.** The screen that asked for the sign-in, if it is known and usable; otherwise "Back to voting forms" (S1).

**Never shows.** The secret; any account data; a name for the administrator (the system stores none); a "reset" or "forgot secret" control; a second-administrator control.

---

### S5 — Create a voting form

**Purpose.** Create a voting form with the details the design supplies: name, opening time, closing time and options. The requirements leave the creation details to design (FR-9; UC-2).

**Actor.** Administrator.

**Operations called.** 9 — create a voting form with the name, opening time, closing time and options.

**What it shows.** Heading "Create a voting form".
- **Name** (text, required). Helper: "The name is shown to voters. Names do not have to be unique."
- **Opening time** (a date-and-time field, required). Helper: "The voting form starts accepting ballots at this moment. It cannot be changed after creation."
- **Closing time** (a date-and-time field, required). Helper: "The countdown runs to this moment. A closing time in the past closes the form as soon as it is created. A closing time at or before the opening time means the form never opens. The closing time can be changed later while the form has not closed." This is a warning about a value the requirements do not refuse, not a refusal.
- **Options** (zero or more text fields, in order). "Add an option" adds a field; each row has a label field, "Move up", "Move down" and "Remove". Helper: "The order is the order voters see. A voting form may be created with no options, but no ballot can be cast on it."
- The times are entered in the person's local time with the zone shown; the client sends the absolute instant as the operation requires.
- "Create voting form" button; a "Cancel and return to the voting forms" link.
- **Success:** the response is the created form in the form-view shape. The screen shows "Voting form created." with the name, the phase and the times, and links "View this voting form" (S2) and "Manage this voting form" (S6).
- **Refusal `not_administrator`:** "This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was created." The client forgets the administrator state; the screen offers S4 and returns here after a successful sign-in.
- **Transport input error:** "The system did not accept one of the values. Check the name, the times and the option labels." The fields are kept.
- **Fault/offline after submitting:** "The request did not complete. We cannot tell whether the voting form was created. Check the voting forms list before trying again." The fields are kept.
- An empty options list is valid and is sent as an empty list; the created form then has no options and no ballot can be cast on it.

**Back control.** "Back to voting forms" (S1). If there are unsaved edits, it asks "You have unsaved changes. Leave without saving? Leave / Stay" before leaving.

**Never shows.** A count; a description or instructions field (the model stores none); an "active" switch; any account data.

---

### S6 — Manage a voting form

**Purpose.** Change the form's options before it opens, change its closing time while it has not closed, and reach the delete screen. UC-3, UC-4 and UC-5.

**Actor.** Administrator.

**Operations called.** 6 — view the form; 10 — change the options; 11 — change the closing time. The delete screen (S7) calls operation 12.

**What it shows.** Heading "Manage: {name}"; the phase in words, the opening time and the closing time, read-only. The note "The name and the opening time cannot be changed."
- **Options region.** Before opening: an editable list of options (label fields with add/remove/move up/move down) and a "Save options" button. After opening but not closed: the saved options read-only and "Voting has started, so the options can no longer be changed." Closed: the saved options read-only and "The voting form has closed, so its options can no longer be changed."
- **Closing-time region.** While not closed: a date-and-time field pre-filled with the stored closing time, a "Save closing time" button, and the helper: "The countdown and the moment ballots stop being accepted both follow this closing time. A closing time in the past closes the form immediately. To close the form now, set a closing time that has already passed: the system's clock decides when the form closes. A closing time at or before the opening time means the form never opens." Closed: the closing time read-only and "The voting form has closed, so its closing time can no longer be changed."
- **Delete region:** a link "Delete this voting form…" (S7) and the note "A voting form that holds recorded ballots cannot be deleted."
- A "Refresh" action re-reads the form.
- **Success messages.** Save options: "Options changed." with the new list. Save closing time: "Closing time changed to {local time} ({zone}). Voting on this form is now {not yet open / open / closed}." If the new closing time is in the past or at/before the opening time, the message says which state follows ("The voting form is now closed." / "The voting form will never open because its closing time is not after its opening time."). The screen re-reads the form after the save and shows the phase from its own read.
- **Refusals.**

| Refusal | When it reaches S6 | The interface response |
|---|---|---|
| `not_administrator` | Any save or read when the administrator memory is stale. | "This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was changed." The client forgets the administrator state; offers S4. |
| `form_not_found` | The form was deleted while the page was open. | S10: "This voting form does not exist. It may have been deleted. Nothing was changed. Go back to the voting forms list." |
| `form_closed` | The closing time passed before the save, or the form was already closed (the change operations return it before `options_frozen`). | For options: "The voting form has closed, so its options cannot be changed. Nothing was changed. Re-read the form to see its closed state." For the closing time: "The voting form has closed, so its closing time cannot be changed. Nothing was changed. Re-read the form to see its closed state." |
| `options_frozen` | The form opened before the options save. | "Voting has started, so the options can no longer be changed. Nothing was changed. The options stay as they are when voting starts." The edited labels stay on screen; the save is withdrawn; a "Reload the saved options" action restores the read-only list. |

- **Fault/offline:** "The request did not complete. We cannot tell whether the change was saved. Reload the form to see its current state before trying again." The edited values stay.

**Back control.** "Back to the voting form" (the parent, S2) when the person came from the form; "Back to voting forms" when they came from the list's Manage link. If there are unsaved edits, it asks before leaving.

**Never shows.** A count (the live count is on S2); a who-voted state; a full phone number; an account's data; a way to change the name or opening time; a "reopen" control; a claim that a closed form can never be reopened (T-17).

---

### S7 — Delete a voting form

**Purpose.** Confirm a deletion and state the protection on recorded ballots. UC-6.

**Actor.** Administrator.

**Operations called.** 6 — read the form (to show its name and phase, and to correct a stale link); 12 — delete the voting form.

**What it shows.** Heading "Delete this voting form?"; the form name and phase; "This cannot be undone. If the voting form holds recorded ballots, it cannot be deleted and every recorded ballot remains recorded." A "Delete the voting form" button and a "Cancel" link back to S6.

**States.**
- **Success:** "The voting form was deleted." and a link to S1.
- **Refusal `form_has_ballots`:** "This voting form holds recorded ballots, so it cannot be deleted. Recorded ballots are permanent, and nothing was deleted. No further action is possible for this form."
- **Refusal `not_administrator`:** the administrator sign-in prompt; nothing deleted.
- **Refusal `form_not_found`:** S10 "This voting form does not exist. Nothing was deleted. Go back to the voting forms list."
- **Fault/offline:** "The request did not complete. We cannot tell whether the voting form was deleted. Check the voting forms list before trying again."

**Back control.** "Back to managing this voting form" (S6).

**Never shows.** A ballot count or whether the form holds ballots (the screen does not know; the refusal is the only answer); account data; a full phone number.

---

### S8 — Create a voter account (administrator convenience; the same public operation)

**Purpose.** Create an account for a voter with a name and exactly one phone number, using third-person wording for an administrator who is creating an account for someone else. UC-7. `ADR-012`'s amendment makes account creation **public** and gives the administrator **no special privilege**; S8 calls the same operation as S11 and exists as a convenience. If the owner prefers a single public screen, S8 and its S1 shortcut can be removed without changing S11.

**Actor.** Administrator.

**Operations called.** 14 — create a voter account with the name, `calling_code` and `national_number`; the amended API makes it public.

**What it shows.** Heading "Create a voter account". A **name** field (required; helper: "Names do not have to be unique"). The **calling-code selector** and **national-number field** as one group (§3.7); helper: "Choose the calling code, then type the national number. Spaces, hyphens, brackets and dots are ignored; leading zeros are significant. The voter must sign in with the same number. Each phone number belongs to exactly one account." The note: "The system uses this number to deliver sign-in codes. It does not verify that the number belongs to the voter. One phone number belongs to one account, but the system cannot tell whether two accounts belong to the same person." A "Create account" button.
- **Success:** the response carries the name and the masked phone. The screen shows "Account created: {name}" and "The phone number, shown masked, is {masked_phone}." The masked value is the only phone representation; the full number is never displayed after the request.
- **Refusal `phone_taken`:** "That phone number already belongs to another account. The account was not created. Enter a different phone number." The name is kept; the number fields stay for correction, so the administrator can see what was refused.
- **Refusal `not_administrator`:** the administrator sign-in prompt; nothing created.
- **Transport input error:** "The system did not accept one of the values. Check the name and the phone number." The fields are kept.
- **Fault/offline:** "The request did not complete. We cannot tell whether the account was created. Try again with the same number; if the account exists, the same phone number will be refused as already in use." (A retry is safe and informative.)

**Back control.** "Back to voting forms" (S1).

**Never shows.** The full phone number as a displayed value; the sign-in code; another account's data; an account list; a signed-in state for the new account.

---

### S9 — Re-issue a sign-in code

**Purpose.** After a delivery failure, re-issue the sign-in code for the account whose code did not arrive. UC-13.

**Actor.** Administrator.

**Operations called.** 4 — re-issue a sign-in code, addressing the account by `calling_code` and `national_number`, normalised to the canonical form.

**What it shows.**
- Heading "Re-issue a sign-in code".
- Explanation: "Use this when a voter says the sign-in code did not arrive. There is no list of failed sign-ins: choose the calling code and enter the national number of the account whose sign-in failed, as it was stored when the account was created. The new code is not shown to you."
- The **calling-code selector** and **national-number field** (§3.7), and a "Re-issue the sign-in code" button.
- A note about the two compositions: "At release, the new code is sent as a text message. In this prototype, delivery is simulated: if the voter does not see a code, ask them to start the sign-in again so a code appears on their screen."
- **Success with a delivered code:** "A new sign-in code was generated and delivered. At release it arrives as a text message; in this prototype, ask the voter to start the sign-in again if no code appears."
- **Success with a failed delivery:** "The new sign-in code could not be delivered either. The failure is recorded and the request can be repeated. Nothing else changed." This is a successful operation with a failed delivery, not a refusal.
- **Transport-level errors** — not refusal codes, and each has its own words:

| The server's target error | The interface response |
|---|---|
| no account for that number | "No account has that calling code and national number. Check both and enter them as they were stored when the account was created." |
| no failed sign-in for that account | "That account has no failed sign-in waiting for a new code. The voter should start the sign-in again." |
| more than one failed sign-in for the account | "That account has more than one failed sign-in and the system cannot tell which one is meant. Nothing was changed. Ask the voter to start the sign-in again so that only one failed sign-in remains." |
| the sign-in was completed or replaced | "That sign-in was completed or replaced before the code was re-issued. Nothing was changed." |
| any other input error | "The system did not accept the request. Check the calling code and the national number and try again." |

- **Refusal `not_administrator`:** the administrator sign-in prompt; no code generated.
- **Fault/offline:** "The request did not complete. We cannot tell whether the code was re-issued. Reload the page before trying again."

**The honest limits of this screen.** The administrator must know the voter's phone number: there is no account list and no failed-sign-in list. If an account has two failed sign-ins, the system cannot choose between them and the request is refused with the ambiguity message; the administrator cannot resolve which is which through the interface. The code is never shown to the administrator.

**Back control.** "Back to voting forms" (S1).

**Never shows.** The sign-in code; the full phone number; a list of failed sign-ins; a list of accounts; a success claim when the delivery failed.

---

### S10 — Problem page

**Purpose.** One page for the cases where a screen's subject is missing or the system cannot be reached, so no screen is left blank and no failure is dressed up as a refusal.

**Actor.** Anyone.

**Operations called.** None. It reports the result of the operation that failed.

**What it shows.**
- A heading naming the case: "Voting form not found", "Page not found", or "The system could not answer".
- A short reason in plain words:
  - missing voting form: "This voting form does not exist. It may have been deleted. Go back to the voting forms list." If it was a cast, "No ballot was recorded." If it was a change or delete, "Nothing was changed."
  - unknown page: "That page does not exist. Go back to the voting forms list."
  - server fault: "The system hit an unexpected error. We cannot tell whether the action was applied. Reload the page or go back to the voting forms list before trying again."
  - network failure: "The system could not be reached. Check the connection and try again."
- A "Try again" action where retrying is safe (a read), a "Voting forms" link, and a note that nothing is claimed about the outcome where the client cannot know it.

**Back control.** "Back to voting forms" (the parent, S1). The came-from is not used: the previous screen may be the one that failed; the "Try again" action handles the retry.

**Never shows.** A guess at what happened; a claim that nothing changed after a fault; a raw error code or stack; account data.

---

### S11 — Create your account (public self-registration, new for `CR-16`)

**Purpose.** Let a person who is not signed in create their own account, then send them to sign in. `CR-16`: "A person who is not signed in can create an account by supplying a name and a phone number, and can then sign in to it." One phone number still yields exactly one account.

**Actor.** Anyone who is not signed in. This is the only route to an account; no administrator is involved.

**Operations called.** 14 — create a voter account with `name`, `calling_code` and `national_number`. The amended API makes this operation **public** (`docs/08-api.md` v1.2; `CR-16`), and its only requirement refusal is `phone_taken`. The screen does **not** call the administrator sign-in and does not need the cookie; a signed-in administrator is not required.

**What it shows.**
- Heading "Create your account".
- Intro: "You need an account to sign in and cast a ballot. Your account holds your name and one phone number."
- **Name** field (required). Helper: "The name shown on your account."
- **Calling-code selector** and **national-number field** as one group with the legend "Phone number" (§3.7). Helper: "Choose the calling code, then type the national number. Spaces, hyphens, brackets and dots are ignored; leading zeros are significant. You will sign in with the same number; the system matches it in its stored form."
- The honesty note, **at the point of registration, not in a footnote**: "The system does not verify that the phone number belongs to you. When you sign in, it checks the code, not who owns the phone. Anyone can create an account with any phone number, and the system cannot tell whether two accounts belong to the same person."
- The one-account note: "One phone number belongs to one account."
- A "Create account" button.
- A link: "Already have an account? Sign in." (S3), carrying the calling code and national number if they are filled in.
- **Success:** the account is created; **the person is not signed in**. The screen shows "Your account was created." and "The phone number, shown masked, is {masked_phone}." It then shows "Now sign in with a sign-in code." and a "Continue to sign in" button to S3, carrying the calling code and national number so the person does not retype them.
- **Refusal `phone_taken`:** "That phone number already belongs to an account. Sign in with it instead." The values are kept; the message offers "Sign in with this number" (S3 with the fields prefilled). The person is not stuck: the account exists, and signing in is the next step.
- **Refusal `not_administrator`:** the amended API's only requirement refusal for the account-creation operation is `phone_taken` (`docs/08-api.md` v1.2); if the server returns `not_administrator`, the public audience has not been implemented. The screen shows a fault-style message: "Your account could not be created. The system refused the request unexpectedly. Try again; if it keeps happening, report it." It reports the event (§11.3, finding 1).
- **Transport input error:** "The system did not accept one of the values. Check the name, the calling code and the national number." The fields are kept.
- **Fault/offline:** "The request did not complete. We cannot tell whether the account was created. Try again with the same number: if the account was created, the number will be refused as already in use, which means it exists — then sign in." (A retry is safe and informative, and the refusal leads to the sign-in route.)

**Back control.** "Back to sign in" if the person came from S3's `account_not_found` message; otherwise "Back to voting forms" (S1). If the person has typed values and leaves, the values stay if the screen is returned to; the page does not silently submit or save.

**Never shows.** A password field (accounts sign in with a code, not a password); the full phone number after creation; the sign-in code; a signed-in state (the account exists but the person has not signed in); an account list; a claim that the account is verified or that the person is the owner of the number.

---

## 5. The voter's path, end to end

Each step names the screen, the operation and the words that matter; the branches are the refusals a person can actually meet. The path now starts either at an account the person already has or at **S11 Create your account**.

1. **Open the system.** The voter opens the browser client; **S1** loads and calls the list operation. The page shows the voting forms with their phases. If the list fails to load, S1 shows the retry; if the server cannot be reached, S10 says so.
2. **Choose a voting form.** The voter selects one; **S2** reads the form and shows its name, phase, times and options.
   - **Not open:** "Voting on this form has not opened yet", the opening time and closing time, and no countdown value.
   - **Open:** the countdown and the options.
   - **Closed:** "Voting on this form has closed" and the final count if the client remembers a completed sign-in, or a sign-in prompt if it does not.
3. **Sign in, or create the account first.** On an open form without a remembered voter sign-in, the screen says "Sign in to cast a ballot" and links to **S3**, remembering the form to return to.
   1. **S3 step 1** calls the sign-in-start operation with the selected calling code and national number.
      - `account_not_found`: "No account matches the calling code … and the national number … Check the calling code and the number. If you have no account, create one." The person can correct one part, or choose "Create your account" (S11) with the values carried over. **This is the route that did not exist before `CR-16`**: the message is no longer a dead end.
      - `code_delivery_failed`: "The sign-in code could not be delivered… Start the sign-in again; if it fails again, ask the administrator." The voter may start again, or ask the administrator to use **S9** (the re-issue operation); in the simulated prototype, starting again puts a new code on the screen; at release, the administrator's re-issue sends a text message.
      - Success: the screen moves to step 2 and shows the masked phone; the code appears on the screen only in the simulated composition, with the words "This code is shown on the screen because delivery is simulated in this prototype. Anyone who can see this screen can complete this step."
   2. **S3 step 2** calls the sign-in-complete operation with the code.
      - `wrong_sign_in_code`: "That sign-in code is not correct. If you have not started the sign-in in this browser, start it again." The voter retries or starts again.
      - `code_delivery_failed`: the same delivery-failure message; the voter starts again or asks the administrator.
      - Success: "You are signed in to the account ending ••••42." The voter continues to **S2**.
   3. **If the person has no account, from S3's `account_not_found` message:** **S11 Create your account** opens with the calling code and national number carried over.
      - The person supplies a name; the phone is already entered.
      - `phone_taken`: "That phone number already belongs to an account. Sign in with it instead." → **S3** with the values prefilled.
      - Success: "Your account was created." + the masked phone + "Now sign in with a sign-in code." → **S3** with the values carried over, step 1 ready to start. **The registration does not sign the person in**; the sign-in step is still required, and it is the same two-step sign-in.
      - Input error or fault: the values are kept and the message says what to check or that the outcome is unknown.
4. **Choose one option and cast.** On **S2** the voter selects exactly one option and presses "Cast ballot"; the screen calls the cast operation with that one option reference.
   - Success: the cast control is replaced by **"Your ballot was recorded."** and the no-receipt statement: "There is no receipt and no confirmation number. The system keeps no record you can use to check this ballot later, and a cast ballot cannot be changed." The countdown stays; the back control stays visible.
   - `already_voted`: "This account has already cast a ballot on this voting form. Only one ballot per account is allowed on each voting form. No second ballot was recorded. You can see the final count after the voting form closes." The page does not add a "voted" marker.
   - `not_signed_in`: the remembered sign-in was stale; the screen offers **S3** again.
   - `form_closed`: "Voting on this form has closed. No ballot was cast. Reload the form to see its closed state."
   - `form_not_found`: **S10** says so and that no ballot was recorded.
   - `form_not_open`, `invalid_option`, `multiple_options`: defensive messages (§4.2); the interface does not normally produce these.
   - Fault/offline: "The request did not complete. We cannot tell whether the ballot was recorded. If you try again, the system will refuse a second ballot when one was already recorded." (A safe retry: the single-ballot rule decides.)
5. **After voting.** The voter may stay and watch the countdown, use the back control to return to the list, or leave. The page never shows a "you have voted" state; if the account has already voted, only the `already_voted` refusal says so. There is no receipt, no ballot reference and no history.
6. **After the form closes.** On **S2**, the closed state shows "Voting on this form has closed." A completed sign-in (voter or administrator) sees the final count; a person without one sees "Sign in to see the final count." The count is the per-option count of recorded ballots; no claim of independent verification is made.

**Back navigation on the path.** Every screen has its back control (§3.6): S2 → S1; S3 → the form it came from (or S1); S11 → S3 or S1; the confirmation on S2 keeps "Back to voting forms". The person is never stranded on the confirmation, the sign-in screens, or the registration screen.

**The voter's honest limits.** The phone number is not verified; in the simulated composition the code is on the screen, so anyone who can see the screen can complete the sign-in. Anyone can create an account with any phone number, so the number of accounts is not bounded by an administrator (`CR-16`'s accepted consequence). The countdown is a display. A cast ballot cannot be changed and there is no receipt. The page cannot show whether the account has already voted.

---

## 6. The administrator's path, end to end

1. **Sign in.** The administrator opens **S4** and calls the administrator sign-in operation with the secret.
   - `wrong_credentials`: "That administrator secret is not correct. Nothing was signed in. Check the secret and try again; it is set when the system is installed and has no reset." The field is cleared; the administrator tries again.
   - Success: "Signed in as administrator." The client remembers it; the administrator actions appear on **S1**.
2. **See the forms.** **S1** calls the list operation and lists the voting forms with their phases. The administrator's shortcuts are shown.
3. **Create a voting form.** **S5** calls the create operation with the name, opening time, closing time and options.
   - Success: "Voting form created." with links to **S2** and **S6**.
   - `not_administrator`: the sign-in prompt; nothing created.
   - Input error or fault: the values are kept and the screen says what to check or that the outcome is unknown.
4. **Set the form up before it opens.** **S6** reads the form and shows the phase and the two editable regions. Before the opening time: options are edited and saved; the closing time is set.
   - `options_frozen` if the form opened before the options save: "Voting has started, so the options can no longer be changed. Nothing was changed."
   - `form_closed` on either save: "The voting form has closed, so … cannot be changed. Nothing was changed."
   - `not_administrator`: the sign-in prompt; nothing changed.
5. **Watch while it is open.** The administrator opens **S2**; while the form is open and the client remembers an administrator sign-in, the live-count panel reads operation 7. The panel shows the per-option counts and the "Refresh" action; it does not update by itself. If the response says the count is not available, the panel says there is no live count while the form is not open. `not_administrator` puts the sign-in prompt in the panel.
6. **Close the form.** In **S6**, the administrator sets the closing time to a time that has already passed (operation 11). The response returns the form with the phase closed, and the screen shows "Closing time changed to … Voting on this form is now closed." The form stops accepting ballots with no further action. (Letting the closing time arrive does the same; the interface never claims a separate "close" operation.)
   - `form_closed` if the form had already closed: the screen says the closing time cannot be changed and shows the closed state.
   - `not_administrator`, `form_not_found`: the sign-in prompt or S10.
7. **See the final count.** On **S2** for the closed form, a completed sign-in (the administrator's counts) reads operation 8 and shows the final per-option counts.
8. **Delete if needed.** **S7** reads the form with operation 6 and calls the delete operation.
   - Success: "The voting form was deleted." link to S1.
   - `form_has_ballots`: "This voting form holds recorded ballots, so it cannot be deleted. Recorded ballots are permanent. Nothing was deleted. No further action is possible for this form."
   - `not_administrator`, `form_not_found`: the sign-in prompt or S10.
9. **Side tasks.**
   - **S11 is public**, so the administrator does not need it as an administrator; if the administrator also holds a voter account, they can reach it like anyone else. It does not create the account under the administrator's sign-in; it creates the account the person will sign in to.
   - **S8** (the administrator's convenience entry; the same public operation, no special privilege) creates an account for a voter: success shows the name and the masked phone; `phone_taken` says the number is already used. The operation has no entitlement condition, so `not_administrator` is not expected on it.
   - **S9** re-issues a code after a voter reports a failed delivery: success reports delivered; a failed re-delivery is reported honestly; the four target errors say which case occurred; `not_administrator` prompts the sign-in. The administrator must enter the calling code and national number; there is no list of failed sign-ins, and the code is never shown to the administrator.

**Back navigation on the path.** S4 → the screen that asked for the sign-in; S5/S8/S9 → S1; S6 → S2 or S1 depending on where the person came from; S7 → S6. Every screen has one back control with a destination label (§3.6).

**The administrator's honest limits.** One administrator secret, no reset; one sign-in per browser, so signing in as an administrator replaces a voter sign-in in that browser; no account list and no failed-sign-in list; a form holding recorded ballots can never be deleted; the live count is administrator-only; a closed form cannot be changed; the countdown and the closing instant are the server's.

---

## 7. The honesty the interface must carry

These are requirements, not niceties. Each has a place on the screen, exact words, and a rule for what must never be said. The message table in §7.7 is the only source of interface wording; the client implementer must not invent messages. The restyle (§9) must not move any of these statements out of the place fixed here (§7.8).

### 7.1 The phone number is not verified — at the code entry and at registration

**Where.** On **S3**, both steps: the phone step (before the person enters the number) and the code step (next to the code field). On **S11**, at the registration form (the phone entry is where an account is created with a number). Not in a footnote, not only in a footer.

**The words on S3 (both compositions).** "This step checks the sign-in code. It does not verify that the phone number belongs to you."

**The words on S11 (registration).** "The system does not verify that the phone number belongs to you. When you sign in, it checks the code, not who owns the phone. Anyone can create an account with any phone number, and the system cannot tell whether two accounts belong to the same person."

**The simulated composition adds, next to the code itself:** "This code is shown on the screen because delivery is simulated in this prototype. Anyone who can see this screen can complete this step."

**The release composition says:** "A sign-in code has been sent as a text message to the phone number on the account." It does not call the phone verified.

**What must never be said.** "Phone verified", "we confirmed your number", "your number is safe", "ownership proven", "2FA", "second factor". The step is called the sign-in code check, never phone verification. The interface must not imply the code reached a handset when it is displayed on the screen. The registration screen must not imply that creating an account proves anything about the person or the number.

**Audit set (TST-28 and the message audit).** Every message in this section, every S3 and S11 message in §7.7, the S11 registration note, and the footer line "the phone number is not verified" are in the set the message audit reads. The audit checks the words, not the word "verified" alone: the phrase "does not verify" is the required negative, not a claim.

### 7.2 No "already voted" state

The system can tell that an account has cast a ballot (the server keeps the record of which accounts have cast), but **no operation exposes it**. The interface therefore:

- shows no "you have voted" badge, tick, disabled cast button or remembered state anywhere;
- shows the confirmation only for the response that recorded the ballot; if the person leaves or reloads, the form is shown normally, with no marker;
- states before the cast: "You can cast one ballot on this voting form. This page cannot show whether this account has already cast one; if it has, the system will refuse a second ballot.";
- shows the `already_voted` refusal when the server returns it, and adds no state of its own.

The client must not store a "voted" flag, in memory, in the browser session, or anywhere else. The refusal is the only way the interface can say a ballot was already recorded.

### 7.3 The countdown is a display; the server decides

**Where.** On **S2**, next to the countdown: "The countdown shows the time remaining that the server reported when this page loaded. The server decides whether a ballot is accepted."

**The rules.**
- The countdown starts from the remaining interval in the form-view response and ticks locally, once a second, without reloading the page.
- At the closing instant it reads zero and the client reads the form again. If the form is closed, the screen shows the closed state; if the closing time moved, the countdown restarts from the new interval; if the read fails, the screen says "The countdown has reached zero. Reload to check whether voting is still open." — it does not claim either state.
- The client never shows a positive remaining time after the server says closed, and never shows a countdown value before the opening time.
- If a cast is refused `form_closed`, the message says no ballot was cast and the screen re-reads the form; the countdown is not evidence and is not treated as one.

**What must never be said.** "The countdown closes the form", "voting ends when the on-screen countdown reaches zero". The server's instant decides.

### 7.4 There is no receipt after casting

**Where.** On **S2**, in the confirmation that replaces the cast control after a successful cast. The words:

> "Your ballot was recorded."
>
> "There is no receipt and no confirmation number. The system keeps no record you can use to check this ballot later, and a cast ballot cannot be changed."

**The rules.** No receipt, no confirmation number, no ballot reference, no "save this", no print or screenshot suggestion, no way to look the ballot up later. The final count later is a count of recorded ballots, not a check of the person's ballot. The interface never claims the person can verify the count cryptographically (out of scope, `docs/01-requirements.md` §4.3). The no-receipt statement is also in the footer summary so a person who leaves without reading the confirmation has seen it once.

### 7.5 `T-2` and `T-17` and the other accepted limitations

The interface does not recite the limitations, but it must not contradict them (§2.3). In particular:

- **`T-2` (the raw database file).** The interface makes no absolute unlinkability claim. The strongest statement it may use is about the records: "The ballot is recorded without your account being recorded on it." It must not say that no one can ever connect a ballot to an account, and it must not extend the claim to a copy of the database file.
- **`T-17` (a backwards clock can reopen a closed form).** The interface says "Voting on this form has closed. No ballot can be cast now." It does not say "cannot ever be reopened" and does not promise permanent closure. The administrator screen says "The system refuses changes to a closed voting form." — the operation's behaviour — not "the form can never be reopened".
- **`T-4` (the live count and observation).** The interface makes no anonymity claim about the live count; it is the administrator's per-option count, nothing more.
- **`T-11` (no session expiry).** A sign-in lasts until Sign out (§17.2) or the browser session ends; there is still no expiry.
- **`T-12` (the administrator secret has no reset).** S4 says so in plain words. There is no reset link.
- **`CR-16`'s open account creation.** The registration screen states the consequence (§7.1): anyone can create an account with any phone number. The interface never claims that account creation is bounded, gated or verified.

### 7.6 The rules for every message

1. **Placement.** A message appears next to the control or the region that caused it; a page-level case goes to S10. It is never only at the top of the page.
2. **Focus.** A refusal takes focus, so a person using the keyboard or a screen reader hears it; a success is announced politely.
3. **Content.** Every message says what happened, what did **not** happen, and what the person can do next. It never claims the server did something it did not return. The seven messages that the delivered-client measurement found without a next step (`docs/09-verification.md` §8.3, A29) now carry one, and the re-measurement must check them again.
4. **Input.** The person's valid input is kept. The two exceptions, each stated: the administrator secret is cleared after `wrong_credentials` (a wrong secret is not reusable and should not stay on the screen), and the administrator's phone fields are cleared on the S8 `phone_taken` only if the administrator must enter a different number; on the public S11 the values are kept so the person can sign in instead. Every other refusal keeps the input.
5. **No raw codes.** The refusal code is not shown as jargon to the person; the message is the interface. The client may log the code for the verification group but the person never sees it.
6. **No claim of success from a fault.** A network or server fault says the outcome is unknown, unless the operation is a read, where it says the read failed.
7. **One script.** The client does not use a floating pop-up or a temporary notification for a refusal or a success: the message sits in the page next to its cause and is announced. A message that disappears cannot be re-read.

### 7.7 The complete message table

The codes are the delivered interface's; the messages are the interface's only wording for them. "Reach" says whether the interface can produce the case normally (see §11.2 for the unreachable ones). The messages marked with a next step were amended after the delivered-client measurement found seven without one (A29); the rebuild must re-check every row.

| Code | Screen and case | The message the interface shows | Reach |
|---|---|---|---|
| `not_administrator` | Any administrator operation whose client memory is stale; S2 live count | "This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was changed." For the live count: "The live count is only available to a signed-in administrator. Sign in as administrator." | Reachable (stale memory or another tab replaced the sign-in) |
| `wrong_credentials` | S4 | "That administrator secret is not correct. Nothing was signed in. Check the secret and try again; it is set when the system is installed and has no reset." | Reachable |
| `not_signed_in` | S2 cast; S2 final count | Cast: "You are not signed in to an account. Sign in to cast a ballot." Final count: "Sign in to see the final count." | Reachable (stale memory) |
| `wrong_sign_in_code` | S3 code step | "That sign-in code is not correct. If you have not started the sign-in in this browser, start it again." | Reachable |
| `code_delivery_failed` | S3 (start or complete) | "The sign-in code could not be delivered. The system has recorded the failure and the administrator can re-issue the code. Start the sign-in again; if it fails again, ask the administrator." | Reachable (release; and the failing-delivery composition) |
| `account_not_found` | S3 phone step | "No account matches the calling code {code} and the national number {number}. Check the calling code and the number. If you have no account, create one." + the S11 link. Both values stay. | Reachable |
| `form_not_found` | S2, S6, S7; any form operation | S10: "This voting form does not exist. It may have been deleted. Go back to the voting forms list." For a cast: add "No ballot was recorded." | Reachable (deleted form, stale link) |
| `form_not_open` | S2 cast | "Voting on this form has not opened yet. No ballot was cast. Wait until the opening time; this page shows the countdown when it opens." | Unreachable in normal operation (§11.2) |
| `form_closed` | S2 cast; S6 options; S6 closing time | Cast: "Voting on this form has closed. No ballot was cast. Reload the form to see its closed state." Options: "The voting form has closed, so its options cannot be changed. Nothing was changed. Re-read the form to see its closed state." Closing time: "The voting form has closed, so its closing time cannot be changed. Nothing was changed. Re-read the form to see its closed state." | Reachable |
| `invalid_option` | S2 cast | "The ballot was not accepted because the option was not one of this voting form's options. No ballot was recorded. Reload the form and try again." | Unreachable through the interface (§11.2) |
| `multiple_options` | S2 cast | "The ballot was not accepted because it named more than one option. No ballot was recorded. Choose exactly one option and try again." | Unreachable through the interface (§11.2) |
| `already_voted` | S2 cast | "This account has already cast a ballot on this voting form. Only one ballot per account is allowed on each voting form. No second ballot was recorded. You can see the final count after the voting form closes." | Reachable |
| `form_has_ballots` | S7 delete | "This voting form holds recorded ballots, so it cannot be deleted. Recorded ballots are permanent, and nothing was deleted. No further action is possible for this form." | Reachable |
| `options_frozen` | S6 options | "Voting has started, so the options can no longer be changed. Nothing was changed. The options stay as they are when voting starts." | Reachable (a page opened before the opening time, then saved after it) |
| `phone_taken` | S8 (administrator) | "That phone number already belongs to another account. The account was not created. Enter a different phone number." | Reachable (S8 only) |
| `phone_taken` | S11 (public registration) | "That phone number already belongs to an account. Sign in with it instead." + the S3 link with the values prefilled. | Reachable |
| `not_administrator` | S11 (defensive; **cannot occur** under the amended API — operation 14's only requirement refusal is `phone_taken`) | "Your account could not be created. The system refused the request unexpectedly. Try again; if it keeps happening, report it." | Not expected; a server defect if it does (§11.3) |
| `final_count_not_available` | S2 final count | "The final count is not available until voting on this form has stopped. Check again after the closing time." | Unreachable in normal operation (§11.2) |
| transport error: no account for the re-issue number | S9 | "No account has that calling code and national number. Check both and enter them as they were stored when the account was created." | Reachable |
| transport error: no failed sign-in | S9 | "That account has no failed sign-in waiting for a new code. The voter should start the sign-in again." | Reachable |
| transport error: more than one failed sign-in | S9 | "That account has more than one failed sign-in and the system cannot tell which one is meant. Nothing was changed. Ask the voter to start the sign-in again so that only one failed sign-in remains." | Reachable |
| transport error: sign-in no longer started | S9 | "That sign-in was completed or replaced before the code was re-issued. Nothing was changed." | Reachable |
| transport input error (400) | Any screen that sends a form | "The system did not accept one of the values. Check the fields and try again." | Rare; the client validates first |
| fault (500) | Any screen | "The system hit an unexpected error. We cannot tell whether the action was applied. Reload the page or go back to the voting forms list before trying again." | Reachable |
| network failure | Any screen | "The system could not be reached. Check the connection and try again." | Reachable |
| unknown page | The client's own routing | S10: "That page does not exist. Go back to the voting forms list." | Reachable (a typed URL) |

**Success and state messages (selected; the full set is the screen sections).**

| Case | The message |
|---|---|
| Administrator sign-in | "Signed in as administrator." |
| Voter sign-in complete | "You are signed in to the account ending ••••42." |
| Ballot recorded | "Your ballot was recorded." + "There is no receipt and no confirmation number…" |
| Voting form created | "Voting form created." + name, phase, times. |
| Options changed | "Options changed." |
| Closing time changed | "Closing time changed to {local time} ({zone}). Voting on this form is now {not yet open / open / closed}." |
| Voting form deleted | "The voting form was deleted." |
| Account created (S8) | "Account created: {name}. The phone number, shown masked, is {masked_phone}." |
| Account created (S11), not signed in | "Your account was created. The phone number, shown masked, is {masked_phone}. Now sign in with a sign-in code." + "Continue to sign in" |
| Code re-issued, delivered | "A new sign-in code was generated and delivered." |
| Code re-issued, delivery failed | "The new sign-in code could not be delivered either. The failure is recorded and the request can be repeated. Nothing else changed." |
| Counts read (live) | "These counts are read from the system when the panel loads or when you refresh them; they do not update by themselves." |
| Final count | "These are the system's counts of recorded ballots." |

### 7.8 The honesty statements survive the restyle

The restyle is the single most likely way for the honesty statements to become small print. This is a rule, not advice:

- **The phone-not-verified statement** stays **next to the code field on S3** and **on the registration form on S11**, in body text, visible without an expander, a tooltip, a hover card or a scroll. It may also appear in the footer, but the footer is not sufficient.
- **The no-receipt statement** stays **inside the cast confirmation on S2**, in body text, immediately after "Your ballot was recorded." It may also appear in the footer, but the footer is not sufficient.
- **The countdown-is-a-display note** stays **next to the countdown on S2**, in body text, and is not replaced by a tooltip or an information icon.
- **The no-already-voted statement** stays **in the cast section on S2**, before the button.
- **The registration consequence** (§7.1) stays on S11 in body text.
- **A restyle may change the type, colour, spacing and surface of these statements only within the rules of §9; it may not demote them to a footnote, a footer alone, a tooltip, a disclosure that starts closed, or a temporary message that disappears.**
- The message audit and the re-measurement must check the **presence and position** of these statements on the rebuilt screens, not only their wording.

---

## 8. Accessibility measurement

### 8.1 What is measured, against what, and what a status means

**Standard.** WCAG 2.1 Level AA (the Level A criteria and the Level AA criteria that AA conformance requires).

**What is measured now.** The **delivered client `v0.5.0-beta.1`** was measured by the verification group against these 33 checks in a real browser: 29 pass, 3 partial, 1 fail (`docs/09-verification.md` §8.3; report `tests/browser/evidence/a11y-report.json`). The measurement used real keyboard events, browser zoom to 200%, injected text-spacing overrides, a 320-pixel viewport, computed colour pairs with the WCAG formula, and the accessibility tree (`docs/09-verification.md` §8.1).

**What is not measured.** The **rebuilt client** does not exist yet. This document cannot mark the rebuilt client. It keeps the 33-check list, records the old client's measured result as history, and names in §8.7 the checks the new screens and the new visual design put most at risk, so the verifier knows where to look first. The rebuild must re-measure all 33 checks and replace the old result with the new one.

**Statuses (as used for the delivered client).**
- **Pass** — the check was measured against the delivered client and met.
- **Partial** — the check is met in part and the part that is not met is stated.
- **Fail** — the check was measured and not met, or it cannot be measured against the rebuilt client. Per the project's evidence rule, an unverified check is a fail, not a blank.

**No conformance claim.** This section reports what the delivered client measured and what the design specifies. It does not say the interface "meets WCAG", and no screen may say so (`docs/01-requirements.md` §4.3; C-2). The rebuilt client's measurement is the next round's evidence.

### 8.2 The design values the measurement uses

These are the values the delivered client measured (A1–A3 in `docs/09-verification.md` §8.3) and the values the rebuild must preserve or improve. §9 turns them into a visual system.

**Colours.**

| Role | Value | Used for |
|---|---|---|
| Page surface | `#FFFFFF` | every page |
| Body text | `#1A1D21` | body, headings, control labels |
| Secondary text | `#3F464E` | helper text and read-only values |
| Meta text | `#5B6472` | the least-emphasis text that still carries meaning; **the lowest text pair is this colour on white at 5.98:1** |
| Link | `#0B5FA5` | links, underlined at rest |
| Primary button | `#0B5FA5` background, `#FFFFFF` text | the main action |
| Danger button | `#A32A1E` background, `#FFFFFF` text | delete |
| Error text / error surface | `#A32A1E` on `#FDECEA` | refusals |
| Success text / surface | `#1B5E20` on `#E8F5E9` | confirmations |
| Warning text / surface | `#7A4F01` on `#FFF4D6` | warnings |
| Panel surface | `#F5F7F9` | grouped content and count panels |
| Note surface | `#EEF4FB` | the honesty notes |
| Control border | `#6B7480` | the visible boundary of every input and button |
| Focus ring | `#0B5FA5` | the visible focus indicator, **3 pixels** wide, with a white inner ring on the blue and red buttons |

**Type.** Body text 16 px; small text 14 px; no text smaller than 14 px; the countdown is the largest text on S2 (32 px in the delivered client; the visual design raises it to 40 px and keeps it the largest). All text sizes are relative so the browser's text-size setting and zoom work.

**Controls and focus.** Buttons and inputs are at least 44 px high; the option rows are large enough to click as a whole; every focusable control shows a **3-pixel focus ring** of at least 3:1 against what it sits on (the measured values are in §8.3), with a white inner ring on coloured buttons; there is a skip link; no control is hover-only; no control uses colour as the only signal.

**Layout.** A single column, desktop-first, with a readable maximum line length; the layout is designed for a desktop browser and does **not** claim a mobile layout (§10). The delivered client measured a pass at 320 px (A16); that is a fact about that build, not a mobile design claim, and the rebuild must not claim one.

### 8.3 Contrast arithmetic (computed evidence)

The WCAG 2.1 relative-luminance formula is used: each 8-bit sRGB channel `c` is turned into `c/12.92` when `c ≤ 0.03928`, otherwise `((c + 0.055)/1.055)^2.4`; then `L = 0.2126·R + 0.7152·G + 0.0722·B`; the contrast ratio is `(L_light + 0.05) / (L_dark + 0.05)`.

**The luminance values** of the palette (the linearised channels are summed with the coefficients; each row is the computed `L`):

| Colour | R | G | B | R lin. | G lin. | B lin. | L |
|---|---|---|---|---|---|---|---|
| `#1A1D21` | 0.101961 | 0.113725 | 0.129412 | 0.010330 | 0.012286 | 0.015209 | 0.012081 |
| `#3F464E` | 0.247059 | 0.274510 | 0.305882 | 0.049707 | 0.061246 | 0.076185 | 0.059871 |
| `#5B6472` | 0.356863 | 0.392157 | 0.447059 | 0.104616 | 0.127438 | 0.168269 | 0.125534 |
| `#0B5FA5` | 0.043137 | 0.372549 | 0.647059 | 0.003347 | 0.114435 | 0.376262 | 0.109722 |
| `#A32A1E` | 0.639216 | 0.164706 | 0.117647 | 0.366253 | 0.023153 | 0.012983 | 0.095362 |
| `#1B5E20` | 0.105882 | 0.368627 | 0.125490 | 0.010960 | 0.111932 | 0.014444 | 0.083427 |
| `#7A4F01` | 0.478431 | 0.309804 | 0.003922 | 0.194618 | 0.078187 | 0.000304 | 0.097317 |
| `#FFFFFF` | 1.000000 | 1.000000 | 1.000000 | 1.000000 | 1.000000 | 1.000000 | 1.000000 |
| `#F5F7F9` | 0.960784 | 0.968627 | 0.976471 | 0.913099 | 0.930111 | 0.947307 | 0.927736 |
| `#EEF4FB` | 0.933333 | 0.956863 | 0.984314 | 0.854993 | 0.904661 | 0.964686 | 0.898435 |
| `#FDECEA` | 0.992157 | 0.925490 | 0.917647 | 0.982251 | 0.838799 | 0.822786 | 0.868141 |
| `#E8F5E9` | 0.909804 | 0.960784 | 0.913725 | 0.806952 | 0.913099 | 0.814847 | 0.883438 |
| `#FFF4D6` | 1.000000 | 0.956863 | 0.839216 | 1.000000 | 0.904661 | 0.672443 | 0.908164 |
| `#6B7480` | 0.419608 | 0.454902 | 0.501961 | 0.147027 | 0.174647 | 0.215861 | 0.171751 |

**The pairs used** (`(L_higher + 0.05) / (L_lower + 0.05)`; one worked example: body text `#1A1D21` on `#FFFFFF` is `(1.050000) / (0.062081) = 16.91`):

| Pair | Use | Ratio | Required | Result |
|---|---|---|---|---|
| `#1A1D21` on `#FFFFFF` | body text, headings | **16.91:1** | 4.5 | Pass |
| `#3F464E` on `#FFFFFF` | secondary text | **9.56:1** | 4.5 | Pass |
| `#5B6472` on `#FFFFFF` | meta text; **the lowest text pair in the system** | **5.98:1** | 4.5 | Pass |
| `#0B5FA5` on `#FFFFFF` | links | **6.57:1** | 4.5 | Pass |
| `#FFFFFF` on `#0B5FA5` | primary button text | **6.57:1** | 4.5 | Pass |
| `#FFFFFF` on `#A32A1E` | danger button text | **7.22:1** | 4.5 | Pass |
| `#A32A1E` on `#FFFFFF` | error text | **7.22:1** | 4.5 | Pass |
| `#A32A1E` on `#FDECEA` | error on its surface | **6.32:1** | 4.5 | Pass |
| `#1B5E20` on `#E8F5E9` | success on its surface | **7.00:1** | 4.5 | Pass |
| `#7A4F01` on `#FFF4D6` | warning on its surface | **6.50:1** | 4.5 | Pass |
| `#1A1D21` on `#F5F7F9` | body on a panel | **15.75:1** | 4.5 | Pass |
| `#5B6472` on `#F5F7F9` | meta on a panel | **5.57:1** | 4.5 | Pass |
| `#0B5FA5` on `#F5F7F9` | link on a panel | **6.12:1** | 4.5 | Pass |
| `#0B5FA5` on `#FDECEA` | link on an error surface | **5.75:1** | 4.5 | Pass |
| `#0B5FA5` on `#EEF4FB` | link on a note surface | **5.94:1** | 4.5 | Pass |
| `#1A1D21` on `#EEF4FB` | body on a note surface | **15.28:1** | 4.5 | Pass |
| `#6B7480` on `#FFFFFF` | control boundary | **4.74:1** | 3.0 | Pass |
| `#0B5FA5` on `#FFFFFF` | focus ring | **6.57:1** | 3.0 | Pass |
| `#FFFFFF` on `#0B5FA5` | inner focus ring, primary | **6.57:1** | 3.0 | Pass |
| `#FFFFFF` on `#A32A1E` | inner focus ring, danger | **7.22:1** | 3.0 | Pass |

**Result.** Every text pair the design uses meets 4.5:1; every non-text boundary and focus ring meets 3:1. The delivered client measured the same floor: 25 text-bearing elements, the lowest 5.98:1, none below 4.5:1 (`docs/09-verification.md` §8.3, A1). The restyle must not lower it.

### 8.4 The 33-check measurement (delivered client, `v0.5.0-beta.1`)

The table is the check list and the delivered client's measured result (`docs/09-verification.md` §8.3). The **rebuilt client must re-measure every row**; this table is not its result.

| # | Check | WCAG 2.1 clause | Delivered client's measured result | Status |
|---|---|---|---|---|
| A1 | Text contrast | 1.4.3 AA | 25 text-bearing elements; lowest 5.98:1; 0 below 4.5:1 | **Pass** |
| A2 | Large-text contrast (countdown) | 1.4.3 AA | countdown 32 px, 16.91:1 | **Pass** |
| A3 | Non-text contrast: boundaries, focus ring | 1.4.11 AA | borders 4.74:1/6.57:1; focus 3 px, ring 6.57:1 (white inner 6.57:1/7.22:1); 60 focus stops, 0 failures | **Pass** |
| A4 | Colour not the only means | 1.4.1 A | every phase, refusal and success carries text | **Pass** |
| A5 | Instructions not shape/size/position | 1.3.3 A | every field's purpose in words; 0 unlabelled | **Pass** |
| A6 | Link purpose | 2.4.4 A | 5 visible links on S2, all descriptive | **Pass** |
| A7 | No non-text content | 1.1.1 A | no images, graphics or media in the interface | **Pass** |
| A8 | No images of text | 1.4.5 AA | no images | **Pass** |
| A9 | No time-based media | 1.2.1–1.2.5 A/AA | none | **Pass** |
| A10 | No audio | 1.4.2 A | none | **Pass** |
| A11 | No flashing | 2.3.1 A | 0 animations; countdown changes as text | **Pass** |
| A12 | Auto-updating countdown can be paused/stopped/hidden | 2.2.2 A | no pause/stop control; the essential-content exception is claimed for the countdown | **Partial** |
| A13 | Error prevention | 3.3.4 AA | single selection before the cast; a separate delete confirmation; no reversal by design | **Partial** |
| A14 | Text can be resized | 1.4.4 AA | 200% zoom: no overflow, no clipped areas | **Pass** |
| A15 | Text spacing | 1.4.12 AA | WCAG overrides: no overflow, no clipping | **Pass** |
| A16 | Reflow | 1.4.10 AA | 320 CSS px: 305 ≤ 320, no horizontal overflow | **Pass (measured)** — not a mobile design claim |
| A17 | Multiple ways to find pages | 2.4.5 AA | a form is reachable only from the list or a typed URL; no search/sitemap/second path | **Fail** |
| A18 | Keyboard operability | 2.1.1 A | 8 keyboard-only steps completed | **Pass** (the IF-2 field/form defect is recorded) |
| A19 | No keyboard trap | 2.1.2 A | 60 stops, no trap | **Pass** |
| A20 | Focus order | 2.4.3 A | keyboard order equals document order | **Pass** |
| A21 | Focus visible | 2.4.7 AA | 60 focused stops, all with the 3 px ring, ≥3:1 | **Pass** |
| A22 | Bypass blocks | 2.4.1 A | skip link works on the measured screens | **Pass** |
| A23 | Page titles | 2.4.2 A | 12 screens, every title non-empty and unique | **Pass** |
| A24 | Headings and labels | 2.4.6 AA | one h1 per screen, no skipped level | **Pass** |
| A25 | Information and relationships | 1.3.1 A | header/main/footer; 10/10 fields labelled; options in a group with a legend | **Pass** |
| A26 | Meaningful sequence | 1.3.2 A | document order equals visual order | **Pass** |
| A27 | Error identification | 3.3.1 A | four refusals measured: announced, focused, in the design's words | **Pass** |
| A28 | Labels or instructions | 3.3.2 A | 10 visible fields, 0 unlabelled | **Pass** |
| A29 | Error suggestion | 3.3.3 AA | 27 messages; **7 carried no next step** (`wrong_credentials`, `form_not_found`, `form_not_open`, `form_closed` on a cast, `multiple_options`, `already_voted`, `final_count_not_available`) | **Partial** — this amendment adds the next step to all seven; the rebuild must re-measure |
| A30 | Name, role, value | 4.1.2 A | 20 controls named; radio roles and checked state exposed | **Pass** |
| A31 | Status messages | 4.1.3 AA | refusals announced as alerts, successes politely | **Pass** |
| A32 | Language of the page | 3.1.1 A | English declared | **Pass** |
| A33 | Identify input purpose | 1.3.5 AA | input-purpose tokens on all identity fields | **Pass** |

### 8.5 The counts, and the failures

**33 checks measured against the delivered client: 29 pass, 3 partial, 1 fail** (`docs/09-verification.md` §8.3; `a11y-report.json` → counts).

- **Pass (29):** every check except A12, A13, A17 and A29.
- **Partial (3):** A12 (the countdown has no pause; the essential-content exception is claimed, not met by a control); A13 (a review and a confirmation exist, but a cast or a deletion cannot be reversed); A29 (seven messages had no next step — this amendment adds one to all seven, so the rebuild should pass this check if it is built to §7.7).
- **Fail (1):** A17 Multiple ways — a voting form is reachable only from the list or a typed URL; the interface has no search, sitemap or second path. This is a consequence of the fixed scope, recorded rather than dressed up.

**What the delivered-client measurement also found, and this amendment fixes in the design.**
- **IF-1** — the raw phase value `not_open` was rendered instead of the words. §3.3 and §4.2 now say the phase is always in words; the rebuild must map the value to the words.
- **IF-2** — S3's phone and code fields sat outside their form, so Enter did not submit. §4.3 now requires each step's field and button to be one form and Enter to submit.
- **A29** — seven messages had no next step; §7.7 now gives every message a next step.
- **A16** — the delivered client measured a pass at 320 px, although the design had recorded "not attempted". The measurement stands; the design still does not claim a mobile layout (§10).

### 8.6 What the rebuilt client must measure

The rebuilt client must re-measure all 33 checks against the delivered screens and record the result with the evidence, replacing the delivered client's table. The re-measurement must include, at minimum:

- the contrast recomputation from the delivered colours, compared with §8.3; the floor (5.98:1 for text) must not drop;
- the 3-pixel focus ring on every control and surface (A21/A3), including the new selector and the back control;
- keyboard operation of the new registration screen, the selector, the back control and the sign-in steps (A18/A19/A20);
- labels, structure and headings on S11 and on the changed phone entry (A24/A25/A28);
- the seven amended messages' next steps (A29);
- the phase in words on S2 (IF-1) and the fields inside their form on S3 (IF-2);
- 200% text, text spacing, the 320-pixel check (A14/A15/A16) and the multiple-ways check (A17, expected still to fail);
- the page titles on the eleven screens (A23);
- the status announcements for refusals and successes (A31).

### 8.7 What the rebuild puts at risk, and where the verifier should look first

The rebuilt screens and the visual design change the things the delivered client measured. The table lists the checks the design puts at risk, with the reason and the first place to look. **The three most endangered are marked ★** — they are the ones most likely to regress silently.

| # | Check / statement | Why the rebuild puts it at risk | Where to look first |
|---|---|---|---|
| ★1 | **A21 Focus visible / A3 focus-ring contrast** (2.4.7, 1.4.11) | A framework's default focus styling, a reset of outlines, or a new component (the selector, the back control) can replace or clip the measured 3-pixel ring; the delivered client measured 60/60 focus stops passing, and a restyle is the classic way to lose them. | Every focusable control on S3, S11, S6 and the back control, in every state; the ring must remain 3 px and ≥3:1 on every surface. |
| ★2 | **A1/A3 contrast and A4 colour-not-only** (1.4.3, 1.4.11, 1.4.1) | New surfaces, borders, pointer-over/selected states and the selector can introduce pairs below the measured floor (lowest text pair 5.98:1; 4.74:1 boundaries) or make the selected option colour-only. | The selector's selected and pointer-over states; the new surfaces; the phase and status colours; measure every new pair, not only the old palette. |
| ★3 | **The honesty statements** (FR-28, NFR-5; §7.1, §7.4, §7.8) | The restyle will want a cleaner screen; the phone-not-verified note and the no-receipt confirmation are the first things to become small print, a footer, a tooltip or a temporary message. That is a regression against `FR-28` and the customer's decisions, not a style choice. | S3 next to the code field; S11 at registration; S2 in the cast confirmation and next to the countdown. Check presence, position and body-size text, not only wording. |
| 4 | A12 countdown pause (2.2.2) | A progress bar, ring or animation can replace the plain countdown; the check is already partial. | The countdown display on S2; no animation; the display-only note stays. |
| 5 | A14/A15 resize and text spacing (1.4.4, 1.4.12) | Fixed-height controls, clipped overflow or a framework reset can break the measured pass. | 200% zoom and the text-spacing overrides on S3, S11, S6. |
| 6 | A16 reflow (1.4.10) | A framework's responsive layout may reflow or may not; the delivered client passed at 320 px and the design does not claim a mobile layout. | The 320-pixel viewport; record the fact without turning it into a mobile claim. |
| 7 | A18/A20 keyboard and focus order (2.1.1, 2.4.3) | The new selector, the back control and route changes can break keyboard order or trap focus. | Tab through S11 → S3 → S2 and the administrator screens; the selector must be fully keyboard-operable. |
| 8 | A24/A25/A28 structure, labels, instructions (2.4.6, 1.3.1, 3.3.2) | The registration form and the two-part phone entry add labels and a group; a custom selector can lose its accessible name. | S11 and the phone entry; one label per control, one legend per group. |
| 9 | A27/A29/A31 error identification, suggestion, status (3.3.1, 3.3.3, 4.1.3) | A framework's notification pattern can turn an inline message into a floating or temporary one; the amended seven messages must be re-audited. | Every refusal on the changed screens; messages must be inline, focused/announced and carry a next step. |
| 10 | A30/A33 name, role, value; input purpose (4.1.2, 1.3.5) | The calling-code selector must be a real, named, keyboard-operable control; the national-number field must keep its purposeful input token. | The selector and the national-number field; the accessibility tree. |
| 11 | A23 page titles (2.4.2) | A single-page router must update the title on each route, including the new S11. | Every screen's title after navigation, including Back. |
| 12 | A17 multiple ways (2.4.5) | The new registration route does not add a second way to a voting form; this remains the one expected fail. | Record it as a fail, not a regression. |

**The three the restyle most endangers** are the three marked ★: the **focus ring**, the **contrast and colour-not-only rules on the new surfaces and the selector's states**, and the **honesty statements** (the phone-not-verified note and the no-receipt confirmation). The verifier should measure those three first.

---

## 9. Visual design

### 9.1 What this section is for, and what it is not

The first client was plain. The Customer asked for an interface that "既要好看也要用框架" — good to look at, and built on a framework. This section supplies the **visual design**: the type scale, the spacing rhythm, the colour roles beyond contrast, the component treatment, and the values that a restyle must not lose. It is deliberately **framework-neutral**: the client may be rebuilt on any framework, and this design names none. It contains no code and no framework component names; the client implementer maps these rules to the framework.

The visual design does not replace the measured rules of §8; it sits on top of them. Where the two meet, §9.7 wins: the measured contrast floor, the 3-pixel focus ring, the text sizes, the control sizes and the honesty statements are the non-negotiable part.

### 9.2 Visual principles

1. **Calm and trustworthy, not decorative.** A voting interface should look like a public service: quiet surfaces, clear type, no illustration, no icon that carries meaning without a word, no motion. The honesty notes are content, not decoration.
2. **Hierarchy by type and space, not by colour and boxes.** The page title, the section headings, the body and the meta text are distinguished by size, weight and spacing first; colour and surfaces support them.
3. **One primary action per region.** The main action is the filled primary button; secondary actions are the bordered or text button; the destructive action is the filled danger button and is always alone.
4. **States are visible and explained.** Pointer-over, focus, selected, disabled and loading states are visible; every disabled control has a stated reason in normal text; no state is colour-only.
5. **The honesty notes look like content.** The phone-not-verified, no-already-voted, countdown-is-a-display and no-receipt statements use the note style at body size, in the normal reading flow — not a fine-print style, not a banner that can be dismissed.

### 9.3 Type scale

A modular scale of six steps. The smallest is 14 px; nothing is smaller. Line lengths are limited to 68–72 characters for prose. The countdown uses tabular figures; every number in a count uses tabular figures. Headings are sentence case.

| Token | Size | Line height | Weight | Use |
|---|---|---|---|---|
| Display | 40 px | 44 px (1.1) | 700 | The countdown on S2 only; the largest text in the interface |
| Heading 1 | 32 px | 38 px (1.2) | 700 | The one page heading |
| Heading 2 | 24 px | 31 px (1.3) | 700 | Section headings inside a page |
| Heading 3 | 18 px | 25 px (1.4) | 600 | Sub-headings and card titles |
| Body | 16 px | 24 px (1.5) | 400 | Body text, control labels, buttons, inputs |
| Small | 14 px | 20 px (1.45) | 400 | Helper text, meta text, footer, badges |

- Field labels are Body size at weight 600; the helper text below a field is Small at 400.
- The countdown's label is Small; the digits are Display.
- No text is smaller than 14 px anywhere, including the footer and the badges.
- All sizes are specified in relative units at implementation so the browser's text-size setting and zoom work; the sizes above are the desktop reference.

### 9.4 Spacing rhythm

A 4 px base unit, with 8 px as the dominant rhythm. The spacing scale is 4, 8, 12, 16, 24, 32, 48, 64 px. Every gap in the interface is one of these values; no arbitrary values.

| Use | Space |
|---|---|
| Within a control (pad) | 8–12 px |
| Label to its field | 8 px |
| Field to its helper text | 8 px |
| Between fields in one group | 16 px |
| Between groups in a form | 32 px |
| Between a page's sections | 48 px |
| Above the page heading and below the last section | 64 px |
| Page side gutter (desktop) | 32 px |
| Panel padding | 24 px |
| List row vertical padding | 16 px |

- **Layout.** One column. The content column is at most 720 px for prose and forms; lists and count panels may use up to 960 px. The page is centred with 32 px side gutters on a desktop viewport.
- **Vertical rhythm.** A page reads: back control (16 px below the header), page heading (32 px), sections separated by 48 px; within a section, groups separated by 32 px and fields by 16 px. The rhythm is the same on every screen, so the eye learns it.
- **Alignment.** One left alignment for text and controls; the primary action is at the end of the region it belongs to, left-aligned with the content; the destructive action is separated by 48 px and never next to the primary action.
- **No two-column forms.** The registration and sign-in forms are one column; the calling-code selector and the national-number field sit as one horizontal group because they are one value, not two independent fields.

### 9.5 Colour roles beyond contrast

The palette in §8.2 is the contrast floor. The visual design adds roles, not new values unless a new value is measured. Every new colour pair must be measured with the same formula; no text pair may fall below 4.5:1, no control boundary or focus ring below 3:1, and no pair may make a state colour-only.

| Role | Value | Use |
|---|---|---|
| Page surface | `#FFFFFF` | the page |
| Panel surface | `#F5F7F9` | grouped content, count panels, read-only regions |
| Note surface | `#EEF4FB` | the honesty notes |
| Error surface | `#FDECEA` | a refusal region |
| Success surface | `#E8F5E9` | a success region |
| Warning surface | `#FFF4D6` | a warning |
| Strong border | `#6B7480` | the visible boundary of every input and button |
| Divider border | a measured light grey, at least 3:1 against the surface if it is the only boundary of a control; decorative dividers may be lighter but never carry meaning | separators between regions |
| Primary action | `#0B5FA5` fill, white text | the main button |
| Primary pointer-over | `#084A80` fill, white text | the main button's pointer-over state (9.12:1) |
| Link | `#0B5FA5`, underlined at rest | all links |
| Link pointer-over | `#084A80`, underlined | links |
| Danger action | `#A32A1E` fill, white text | delete |
| Focus | `#0B5FA5` 3 px ring; white 2 px inner ring on coloured buttons | every focusable control |
| Phase: not yet open | warning surface and warning text | the phase badge, with the words |
| Phase: open | success surface and success text | the phase badge, with the words |
| Phase: closed | panel surface and body text | the phase badge, with the words |
| Selected option | the radio itself shows the selection; a border and the radio's checked state, not a colour fill alone | the ballot options and the selector |

- **States, not just colours.** The pointer-over state changes the fill and keeps the text contrast; the selected state changes the radio/box and the border and adds a visible check, not only a tint; the disabled state is avoided except while a request is in flight, where the control's label says what is happening in normal contrast; the loading state is a label change, not a spinner.
- **No gradient, no shadow as meaning, no colour as the only cue.** A subtle shadow may separate a panel from the page, but every state that matters is also text or a shape.
- **The three phase badges carry text** ("Not yet open", "Open for voting", "Closed"), so the colour is a support, not the signal.
- **The honesty notes keep the note surface and body text**; they are not tinted as warnings or errors, because they are facts, not alarms (§5 of the first design; kept).

### 9.6 Component treatment

Plain descriptions; the implementer maps them to the framework.

- **Page header.** The product name at Heading 3 weight, a link to S1; the sign-in state in Small; a divider below. Not sticky, so it never covers a focused control.
- **Back control.** A text link at the top of the main content, above the heading, with an optional decorative arrow before the destination words. Body size, weight 600, link colour, underlined at rest; a 3 px focus ring; the label names the destination (§3.6).
- **Page heading block.** The one Heading 1, with a Small guard line if the screen has a phase (for example "Open for voting"), and a one-sentence introduction where the screen needs one (S11).
- **Panels.** A panel surface with a 1 px strong border, 10 px radius and 24 px padding; a Heading 2 inside; 24 px between the panel's content blocks. No heavy shadow.
- **Forms.** One column; a visible label above every field; helper text below; the field 44 px high, 1 px strong border, 6 px radius; 16 px between fields in a group, 32 px between groups. The submit button is the primary action at the end of the form. An input error is a text message above the field with the field's border in the error colour and a text description, never colour alone.
- **The phone group.** The calling-code selector and the national-number field share one legend "Phone number" and one row on desktop: the selector is a compact control of about 160 px, the national number fills the rest, with 8 px between them. On a narrow viewport they stack, in the same reading order.
- **Buttons.** 44 px high, 20 px horizontal padding, 6 px radius, Body size at weight 600. Primary filled; secondary with a strong border and dark text; danger filled; a text link as the tertiary action. Pointer-over darkens the fill; focus adds the 3 px ring; pressed darkens further; no button is icon-only.
- **Choice list (ballot options).** Each option is a full-width row, at least 44 px high, with a 20 px radio and a 16 px label; the whole row is the target; the selected row shows the radio checked and a border, not only a tint.
- **Inline status.** A refusal or success region inside the content flow, with a 4 px left border in the status colour, the status surface, 16 px padding and Body text; it is placed next to the control that caused it and is announced. No floating pop-up; no temporary message.
- **Countdown block.** The Display digits and a Small label, on the page surface; a Small note beneath with the display-only statement; no ring, bar or animation.
- **Count list.** A simple two-column list or table with the option label and the number, tabular figures at Heading 3 size for the number; a caption that says what the count is and when it was read.
- **Phase badge.** A small rounded label with the phase words, the phase surface and the phase text; used on S1 rows and on S2.
- **Skip link and focus.** The skip link is the first visible control when focused; every focusable control shows the 3 px ring; the ring is never clipped.
- **Empty state.** One short sentence and, for an administrator, one action. No illustration.

### 9.7 The restyle guardrails

The delivered client passed 29 of 33 checks, and the restyle is where those passes can be lost. These values and rules are not style choices; they are the measured floor. A restyle may change anything else.

| Must not change | Value | Why |
|---|---|---|
| Text contrast | Every text pair ≥ 4.5:1; the lowest used pair stays at least **5.98:1** | The delivered client measured 5.98:1 as its lowest and passed A1; a lower pair would be a regression even if it were still 4.5:1. |
| Focus ring | **3 px**, at least 3:1 against every surface it sits on, with a white inner ring on coloured buttons; never removed, never clipped | A21/A3 passed on 60 focus stops; a framework's default focus styling is the most likely silent regression. |
| Non-text contrast | Every control boundary and focus indicator ≥ 3:1; every state that matters also has text or shape | A3 and A4. |
| Text sizes | Body 16 px; no text below 14 px; the countdown stays the largest text | A14/A15 passed; small text and fixed heights are the usual regression. |
| Control sizes | At least 44 px high for buttons and inputs; the whole option row is the target | The measured keyboard and pointer operability. |
| Honesty statements | The phone-not-verified, no-already-voted, countdown-is-a-display and no-receipt statements stay in body text at the point of use (§7.1–§7.4, §7.8) | FR-28, NFR-5 and the customer's decisions; the restyle is the likely way they become fine print. |
| Message behaviour | Refusals inline, next to the cause, announced, focused; no floating or temporary messages | A27/A29/A31 and §7.6. |
| The phase in words | The phase is words, never the raw value | IF-1. |
| The countdown | A text countdown; no animation, no progress ring replacing the number; the display-only note stays | A12 and FR-16. |
| No mobile claim | The layout is desktop-first; the measured 320 px pass is not a mobile design claim | The customer's out-of-scope list (§10). |
| No dark mode, no animation, no localisation | Not designed; not claimed | §10. |

### 9.8 What the visual design does not specify

- **The framework.** It is the implementer's choice and, if it changes the delivery properties, a recorded decision of its own. This design is framework-neutral.
- **The code, the stylesheet and the component names.** The implementer maps these rules; this document names no framework component.
- **Images, illustrations, icons, photography or a logo.** None is designed; the interface is text-first. A decorative arrow in the back control is the only mark, and it carries no meaning on its own.
- **Web fonts.** The design uses the platform's system font stack; it does not add a network font dependency the customer did not ask for.
- **Dark mode, a theme switcher, animation or a mobile layout.** Not designed (§10).

---

## 10. What the interface deliberately does not do

Plain language, so that no one is surprised by an absence.

- **It is not designed for a phone.** The layout is desktop-first; the customer put a mobile layout out of scope. It may reflow on a narrow window, but it does not claim a phone design.
- **It has no dark mode, no themes, no animations and no sounds.** Selecting a voting form is text and clicks.
- **It is English only.** There is no localisation and no second language.
- **It has a sign-out (added by `CR-D24`, §17.2).** A sign-in lasts until Sign out or the browser session ends.
- **It does not let a voter create an account for someone else, and it does not let anyone change, reset or delete an account.** A voter creates their own account (S11); the account-creation operation is the only account operation.
- **It does not show whether an account has already voted.** No operation exposes that; the `already_voted` refusal is the only statement, and the page never shows a "voted" marker.
- **It does not give a receipt, a confirmation number, a ballot reference, a print-out or a history of votes.** A cast ballot cannot be changed or checked later.
- **It does not prove the final count is correct.** The count is the system's own count of recorded ballots; there is no cryptographic verification.
- **It does not show the live count to a voter, and it does not show any count before the final count after closing.**
- **It does not list accounts, failed sign-ins or who voted.** The administrator re-issues a code by entering the account's calling code and national number; there is no account list and no failed-sign-in list.
- **It does not show a full phone number, or a voter's sign-in code to the administrator.** Only masked phone numbers appear.
- **It does not refresh counts by itself.** The live count is a snapshot read when the panel loads or when the administrator refreshes it; the countdown is the only thing that updates on its own.
- **It does not close a form with a "close" button.** The closing time decides; the administrator may change the closing time to a time that has passed, and the system's clock closes the form.
- **It does not let anyone change a ballot, delete a ballot, reopen a closed form, or delete a form that holds recorded ballots.**
- **It does not send text messages.** The server does, at release; until release the delivery is simulated and the code is shown on the screen.
- **It does not claim the phone is verified or that one person has one vote.** The sign-in step checks the code; one account has one ballot on a form, and one phone number belongs to one account. Account creation is open: anyone can create an account with any phone number, and the number of accounts is not bounded by an administrator.
- **It does not remember a vote after a reload.** The confirmation is shown when the server says the ballot was recorded; it is not stored.
- **It does not name or require a framework, and it makes no build-step claim of its own.** The framework is the implementer's choice; the visual design is framework-neutral.
- **It does not expose raw error codes, server internals, test controls or settings.** The messages are human words; the codes are for the system and the tests.
- **It does not make an accessibility conformance claim.** It has been measured against named checks, and the measurement is reported with its failures. The rebuilt client must be measured again.

---

## 11. What the client round must do, and what this design found

### 11.1 The rebuilt client's obligations

1. **Build exactly the eleven screens** in §3.1 and §4, with the states of §3.3, the back control of §3.6 and the phase states of S2 and S6.
2. **Call only the documented operations**, with the documented request shapes. Do not add an operation; if a screen seems to need one, report it rather than inventing it. In particular: there is **no operation to read the sign-in state** and **no operation that lists failed sign-ins**; the client remembers the sign-in responses it was given; the administrator addresses a re-issue with the calling code and national number. The **account-creation operation is public** in the amended API (`docs/08-api.md` v1.2; `ADR-012` amendment); S11 and S8 both call it, and the server round must implement the public audience.
3. **Use the message table in §7.7 as the only source of interface wording**, including the seven amended next-step messages. Do not invent messages.
4. **Carry the honesty rules** of §7: the phone note where the code is entered and where the account is created, no "already voted" state, the countdown-is-a-display note, the no-receipt confirmation, and the `T-2`/`T-17` copy constraints. The restyle must not move them (§7.8).
5. **Implement the back control** of §3.6 on every screen except the home, with the "came from" versus "parent" rule and the destination-name label; no dead ends.
6. **Implement the country-code entry** of §3.7 on S3, S8, S9 and S11; do not add a format rule of the client's own; display the server's masked value exactly.
7. **Implement the visual design of §9**, including its guardrails. The implementer may choose any framework; the design names none.
8. **Keep the client's sign-in memory as §3.4 describes**, and correct it on every refusal; never treat it as an entitlement; warn before replacing a sign-in. Do not remember whether the account voted; do not show a "voted" state after a reload.
9. **Re-measure the 33 accessibility checks** against the rebuilt client and record the evidence; start with the three endangered checks of §8.7. Do not claim conformance.
10. **Keep the desktop-first decision.** Do not claim the client is designed for a phone; the measured 320 px pass is not a mobile design claim.
11. **Keep the two accepted limitations unclaimed.** Do not write "cannot be reopened for ever" and do not write an absolute unlinkability claim; the interface's strongest statement is the record-level one in §2.3.
12. **Report the server-side dependencies** below; do not work around them.

### 11.2 Refusal codes the interface cannot reach, and why

Every refusal code is mapped in §7.7 because the client can receive it; these four cannot be produced by a correct interface in normal operation, and their messages exist only as defensive wording. They are listed here so the verifier can tell a defensive message from a reachable path.

1. **`invalid_option`** — the cast control sends exactly one option reference taken from the form's own option list just read. There is no free-text option, no multi-select and no cross-form option, so the interface cannot name no option or an option of another form.
2. **`multiple_options`** — the same reason: the control selects exactly one option, and the API treats a repeated option as one. The interface cannot send two distinct options.
3. **`form_not_open`** — the cast control is shown only when the last successful read said open. While the server clock is monotonic, the phase cannot go from open back to not-open; only a backwards clock adjustment (the condition accepted as `T-17`) could produce it.
4. **`final_count_not_available`** — the final count is requested only after a fresh form read says closed; while the clock is monotonic the server cannot then report that the closing instant has not arrived. A backwards clock or a client bug could produce it; the message is defensive.

**Also defensive or unreachable with a correct client:** `not_administrator` on **S11** cannot occur under the amended API (operation 14's only requirement refusal is `phone_taken`); if the server returns it, the public account-creation audience has not been implemented, S11 shows a fault-style message and the event is reported. A transport input error for the create/options/closing-time/account/cast requests is rare because the client validates first; the unmatched-route error is unreachable if the client calls only the documented operations. The **re-issue target errors are reachable** and are mapped in §7.7. The refusal codes `not_administrator` and `not_signed_in` **are reachable** through stale client memory (another tab replaced the sign-in), so they are not in this list.

### 11.3 What this design found while being amended

Reported rather than patched around; the owners of the documents named should decide.

1. **The API amendment exists in the working copy and must be committed and implemented with the rebuild.** `docs/08-api.md` v1.2 (uncommitted when this document was amended) makes operation 14 public, changes the phone fields of operations 2, 4 and 14 to `calling_code` + `national_number`, normalises them to `+<calling-code><national-number>`, and changes the mask example to `+************34`. The working tree now carries `decisions/ADR-011.md` Amendment 2, `decisions/ADR-012.md`'s public-account amendment and `docs/05-data-model.md`'s canonical phone form alongside the API amendment (all uncommitted when this document was amended); they must be committed and implemented together with the rebuild. The server round must implement the amended contract and the client round must build against it; the client must not invent an operation. This is the owner's item, reported rather than worked around.
2. **The canonical phone form and the mask are settled in the amended API.** The design follows it: the two fields are sent, the server normalises and matches the canonical form, and the client displays the server's `masked_phone` (for example `+************34`). No format rule is invented on the client. If the amendment later changes the canonical form or the mask, the request fields and the displayed value follow the server; the screens do not change.
3. **The administrator's account-creation power is settled by `ADR-012`'s amendment.** The operation is public, the administrator has no special privilege and may use it while signed in; the design keeps S11 as the public route and S8 as a third-person convenience entry for an administrator creating an account for a voter. If the owner prefers a single public screen, S8 and its shortcut can be removed; S11 and every other screen stay unchanged.
4. **`CR-D1`'s draft acceptance criterion says "each of the ten screens", which includes the home.** The home cannot have a useful back control: there is nowhere to go back to. This design defines S1 as the root and puts the back control on every other screen (ten of the eleven). The acceptance criterion should read "every screen except the home", or the home's control should be explicitly excluded.
5. **A29 is a design-document finding, not only a client finding.** The delivered-client measurement found seven messages with no next step, and the design's own message table had the same gap. §7.7 now adds a next step to all seven; the rebuild's re-measurement of A29 is the evidence that the fix reached the screen.
6. **IF-1 and IF-2 are fixed in the design, and the rebuild must show it.** IF-1 (the raw `not_open` token) is answered by the phase-in-words rule in §3.3 and §4.2; IF-2 (fields outside their form) is answered by the one-form-per-step rule in §4.3. The rebuild must measure both, and the old finding stays in `docs/09-verification.md` as history.
7. **The framework and the "no build step" promise are the implementer's decisions, not this design's.** The customer accepted the framework and the property is being deliberately replaced (journal entry 030): the README's "no build step" line must be updated by its owner, and the framework choice belongs in a decision record with its rejected alternative. This design names no framework so the two decisions are not conflated.
8. **The delivered client's 29/33 is the measurement of the old client.** The rebuild invalidates it. §8.7 lists the checks the rebuild puts at risk; the verifier should start with the three marked ★.
9. **The re-issued code in the simulated composition is still not shown to the voter by any operation** (the finding from the first design, unchanged by the changes). The acceptance test reads the audit trail; the browser client cannot. In the simulated composition the voter's practical recovery is to start the sign-in again; at release the re-issued code arrives as a text message. The interface keeps the honest wording of §4.9.
10. **The re-issue target is the account's phone number, and there is no account or failed-sign-in list.** The administrator must know the number; two failed sign-ins for one account are ambiguous and refused. The interface can only report the ambiguity and ask the voter to start again. This is a consequence of the operation catalogue that the redesign cannot remove.
11. **One cookie means the administrator and voter sign-ins replace each other.** The interface warns; a person who is both must use two browsers to stay signed in as both. This is an accepted consequence of the one-session model and belongs in the round report.
12. **A cast response lost in transit cannot be checked by the voter**, because there is no receipt and no state operation. The interface says the outcome is unknown and that a retry is safe because a second ballot would be refused if the first was recorded.

---

## 12. Dated note and evidence limits

**1 December 2026, version 2.0.** This document designs the rebuilt browser client against the delivered server, the delivered documents and the Customer's four accepted change requests. It is an amendment of version 1.0, not a rewrite: the screens, the words, the honesty rules and the 33-check list are extended, and the changed parts are the registration screen, the back navigation, the country-code entry, the visual design and the re-measurement risks.

- **The delivered client's measurement is history, not the rebuilt client's result.** `v0.5.0-beta.1` measured 29 pass, 3 partial, 1 fail (`docs/09-verification.md` §8.3). The rebuilt client must be measured again; this document cannot mark it and does not claim its result.
- **No screenshot of the rebuilt client is cited.** It does not exist. The screenshots of the delivered client (`process/review/screens-v0.5.0-beta.1/`, sixteen screens and states) are the old client's evidence; they are not used here as a claim about the rebuild.
- **The two accepted limitations stay accepted:** `T-2` (the raw database file may show a pairing) and `T-17` (a backwards clock can reopen a closed form). The interface makes no claim that contradicts them (§2.3, §7.5). `CR-16`'s consequence — open, unbounded account creation because the phone is not verified — is recorded in the requirements and stated on the registration screen (§7.1).
- **The honesty statements are placed, not merely worded.** §7.1–§7.4 fix where each statement sits, and §7.8 forbids the restyle from demoting them to a footer, a tooltip, a closed disclosure or a temporary message.
- **The visual design is framework-neutral.** It names no framework and no code; the implementer may map it to whatever framework the delivery decision records.
- **The server-side dependencies are reported, not worked around** (§11.3): the public account-creation audience and the canonical phone form are in the amended API working copy, with the `ADR-011`/`ADR-012` amendments and the data model's canonical form in the same working tree; they must be committed and implemented with the rebuild.
- **The measurement is honest about its gaps.** The rebuilt client's accessibility is not yet measured; §8.7 names the checks the rebuild puts at risk and the three places to look first. A check the next measurement cannot verify is a fail, not a blank.

---

**End of the UX design.** The screens are the interface; the documented operations (with the account-creation operation reachable to a person who is not signed in) are its whole command set; the words in §7.7 are the only words it uses; the visual design in §9 is what it looks like; and the measurement in §8 is honest about what the delivered client measured and what the rebuild must measure again.

---

# 13. Amendment v3.0 — the UX review round (`CR-D5` … `CR-D9`)

**Why this chapter exists.** The Customer reviewed `v0.6.0-beta.1` and rejected the **UX design**, not the features:
*"功能差不多 但是整体没有做到好的 ux design"* — the functions are roughly right. Five observations, all accepted
(`process/change-requests.md`). This chapter **supersedes** the affected passages of §3 (the shell), §4 (the phone entry in
S3 and S11), §7 (the honesty the interface carries) and §9 (the visual design); everything else in this document stands.

## 13.1 The header, and the peer that should not be a peer

**The defect.** `Voter sign-in` and `Administrator sign-in` sat side by side in the header, and the home screen carried two
further administrator shortcuts. **The most common actor and the rarest were presented as equal choices**, which is the
plainest possible breach of hierarchy: a voter arriving at the page is asked to make a decision they do not need to make.

**The rule.**

| State | Header right |
|---|---|
| Signed out | **one** control: **Sign in** → voter sign-in (S3) |
| Signed in as a voter | `Signed in as the account ending …` — Sign out sits beside it (§17.2) |
| Signed in as an administrator | `Signed in as administrator` |

**The administrator entrance moves inside the voter sign-in screen**, as a plain text link below the form:
*"Administrator? Sign in as administrator."* It leads to S4 and **is not styled as an action**. The home screen carries **no
administrator shortcut while signed out**; once an administrator is signed in, the home screen may show the administrator
actions, because at that point the person has already identified themselves.

**Consequence for S4.** The administrator screen gains a back control to the screen it was reached from (normally S3), and
its heading stays *"Administrator sign-in"* so the title remains true in a tab strip.

## 13.2 The calling-code selector, with flags

**Flag source: Unicode regional-indicator pairs, not image assets.** **(SUPERSEDED — see §14.5: they do not render as flags on Windows.)** 🇭🇰 is two code points, renders as a flag on the
platforms that support it, needs no asset, adds no dependency and no licence question, and degrades to a readable letter
pair where it does not render. Images would need a set, a licence and a build step for sixteen or a hundred and fifty
files, to buy nothing this project needs.

**The accessible name does not include the flag.** A flag is **decorative**: it is rendered beside the control with
`aria-hidden="true"`, and the `<option>` text is **the calling code and the country name only** — `+852 Hong Kong SAR`.
A screen reader reading a flag emoji says nothing useful, or says the country name a second time in a language nobody
chose. The rule this establishes, and which applies to any decoration added later: **decoration may carry no information
that the accessible name does not already carry.**

**Scope of the list.** A short fixed list of the calling codes a Hong Kong university vote plausibly needs — not a
complete country list. The list is data, kept in one place, and adding an entry is a one-line change. A complete list is a
data dependency nobody asked for and a search problem on a form of six fields.

## 13.3 Visual hierarchy — one primary action per screen

**The defect.** Every panel had the same weight, every note the same prominence and every button the same treatment, so
**nothing said what to do first** and a person had to read the whole screen to find out.

**The rule: at most one primary action per screen**, and it is the action the screen exists to perform.

| Screen | The screen exists to | Primary action | Everything else |
|---|---|---|---|
| **S1** Voting forms | choose a form | *none* — the list is the content; the form links carry the action | **Sign in** is a header action, not a page action |
| **S2** Voting form | cast a ballot | **Cast ballot** | Refresh, and the count panels, are secondary |
| **S3** Voter sign-in, step 1 | identify the account | **Start sign-in** | the administrator link is a plain link |
| **S3** Voter sign-in, step 2 | enter the code | **Complete sign-in** | Start again is secondary |
| **S4** Administrator sign-in | sign in as administrator | **Sign in as administrator** | Back is secondary |
| **S5** Create a voting form | create a form | **Create the form** | Add/move/remove option are tertiary controls |
| **S6** Manage a voting form | change a form | **Save changes** | Delete is a separate route, styled as a caution |
| **S7** Delete a voting form | confirm a deletion | **Delete this voting form** (danger) | **Cancel** is secondary and must be the visually calmer of the two |
| **S8** Create a voter account (administrator) | create an account | **Create account** | third-person wording, no privileged styling |
| **S9** Re-issue a sign-in code | re-send the code | **Re-send the sign-in code** | back is secondary |
| **S10** Problem | get the person unstuck | **Back to voting forms** | the explanation is text |
| **S11** Create your account | create an account | **Create my account** | the sign-in route is a plain link |

**Colour roles.** Five roles and no others: **primary** (one filled control per screen), **secondary** (outline controls),
**danger** (the delete confirmation's destructive control only), **caution** (text, never a control), **focus** (the 3 px
ring). A colour does not do two jobs: the primary fill never marks a *note*, and caution never marks a *button*.

**Guidance without prose.** Each screen states its purpose in one sentence directly under the `h1`, and the primary action
sits at the **end of the natural reading order**, where a person arrives after supplying what it needs. No new instruction
panels, no tours, no tooltips: the guidance is the layout and the one primary action, not more words — because **the
complaint being answered is that there are too many words.**

## 13.4 The notes audit — what was there, what stays, what goes

**Every note on the delivered interface, classified.** The Customer's complaint is that the notes add cognitive load; the
answer is an **inventory**, not an assurance, because "we simplified it" cannot be checked.

**Kept because a requirement puts them there — these cannot be cut for visual comfort:**

| Note | Where | What keeps it |
|---|---|---|
| the phone is **not verified** | S3 beside the phone step **and** beside the code field; S11 inside the form | `FR-28`; the Customer's decision that the phone is never presented as verified |
| the simulated code is **on screen** | S3 beside the code | `CR-10`; the composition must not be mistaken for a real delivery |
| there is **no receipt** | S2, inside the cast confirmation | the Customer's decision; the confirmation must not imply a verifiable record |
| the countdown is a **display**; the server decides | S2, beside the countdown | `FR-16`; the interface must not imply the timer refuses |
| there is **no "already voted" state** | S2, above the cast control | `ADR-013`; the page must not pretend to know |
| **open registration admits any number of accounts** | S11, inside the form | `CR-16`; the consequence the Customer accepted must be visible where it is created |
| no session expiry | — | not a requirement, and Sign out exists by Customer decision (`CR-D24`, §17.2) |

**Cut, merged or shortened — these were load:**

| Note | What happened to it | Why |
|---|---|---|
| the **footer's** three-statement summary | **cut**; the footer keeps the build version only | the three statements already appear at their points of use; repeating them in a footer is the textbook way to make a requirement invisible |
| **"One phone number belongs to one account"** | **cut** from the form | the `phone_taken` refusal states it at the moment it is true, which is the only moment it matters |
| **two separate phone helpers** ("choose the calling code…" and "the part after the calling code…") | **merged into one**, and only the non-obvious part survives: *"Spaces, hyphens and brackets are ignored."* | the selector explains itself; the only thing a person cannot infer is that separators do not matter |
| **"These counts are read from the system when the panel loads…"** | **shortened** to the one clause that is not obvious | the panel's own heading already says it is a count |
| **the administrator reset paragraph** | **shortened to one clause** | four sentences for a fact that one carries |
| **registration "one account" restatement** | **cut** (it duplicated the refusal wording) | duplicates |
| **third-person honesty on S8** | **kept, shortened**: S8 is the administrator's view and must not read as instruction to the administrator | third-person is right; length was not |

**The test the design must satisfy, and which the verification must check:**
> **A person can complete the main task without reading any note, and cannot complete it while believing something false.**

That is the whole distinction. **Notes are cut for legibility; requirements are kept for honesty; a note that exists only
because the system is a prototype belongs in the review material, not on the screen.**

**Counts, corrected after implementation.** This chapter first said **21 → 14**, counting the messages that `messages.js`
exports. The implementer's inventory counted **rendered note instances**, including one note appearing on several screens
and the per-screen purpose sentences, and produced **38 → 13**. **The 38 → 13 figure is the authoritative one**, and the
earlier 21 → 14 was an estimate from the message register rather than from the interface.

**Why the correction is recorded rather than quietly overwritten:** both numbers are honest, and they are answering
slightly different questions. **Counting constants answers "how many messages does the client hold"; counting rendered
instances answers "how many notes does a person meet". The complaint was about the second.** A design that measures the
wrong one can claim success while the interface is unchanged, which is exactly the failure mode this amendment exists to
avoid.

**The audit's purpose is not the number:** it is that **every removed item can be named, and every kept one has a
requirement behind it** — and that the four honesty statements plus the two `CR-16`/`T-11` consequences are still at their
points of use.

## 13.5 What this amendment puts at risk

| Risk | Where to look |
|---|---|
| **the four honesty statements migrating out of their point of use** | the whole point of §13.4 is that they stay; a restyle is the classic way they end up in a footer. The verification checks **presence and position**, not only wording |
| **contrast on the new primary/secondary/danger treatments** | the primary fill and its hover, the danger fill, and the caution text are **new pairings** and must be measured, not inherited from the old palette |
| **the flag beside the control** | must be `aria-hidden`; the option's accessible name must not contain it; a selected-state screenshot must show the flag without the accessible name changing |
| **the hierarchy itself** | one primary per screen is easy to break by adding an outline button beside it that looks almost as prominent; the check is that a person can name the primary action from a screenshot |

**No conformance claim is made, and none may be.** This chapter changes the interface; it does not change what has or has
not been measured. The measurement is the verification role's, against the built client.

---

# 14. Amendment v3.1 — the second UX review (`CR-D10` … `CR-D12`)

**The Customer reviewed `v0.6.0-beta.2` and rejected the visual result again**, with three observations, all accepted.

## 14.1 The flags are not in the list (`CR-D10`)

**The defect is a designer's mistake and it is mine.** §13.2 placed the flag **beside the control** and kept the flag out of
the option text to protect the accessible name. The consequence, which the Customer saw immediately, is that **the list
itself shows no flags** — a person scrolling the dropdown sees codes and country names only, and the flag marks whichever
code happens to be selected. **The requirement was "the list should have flags", and a flag beside the list does not
satisfy it.**

**The fix, and the rule it protects.** The selector becomes a **custom listbox rather than a native `<select>`**, because a
native option cannot carry a decorative element: its text *is* its accessible name.

| Part | Markup |
|---|---|
| the trigger | a button showing the selected flag (`aria-hidden`), the code and the country; `aria-haspopup="listbox"`, `aria-expanded` |
| each option | `role="option"`, containing `<span aria-hidden="true">🇭🇰</span>` **and** the text `+852 Hong Kong SAR`, with an explicit `aria-label="+852 Hong Kong SAR"` |
| keyboard | `ArrowDown`/`ArrowUp` move, `Home`/`End` jump, `Enter`/`Space` choose, `Escape` closes, typing a digit jumps to the code — the behaviour a native select gives for free and which a custom listbox must therefore implement deliberately |

**Both requirements are now met at once:** the flag is **visible on every row**, and it is **not in the accessible name**,
because the option's `aria-label` overrides the text that contains the emoji. §13.2's rule stands — *decoration carries no
information the accessible name does not already carry* — and it is now satisfied by construction rather than by
omission.

**If the custom listbox cannot be made keyboard-complete, ship the flag inside the native option text instead and record
the accessible name as containing the flag.** A visible flag with a slightly redundant screen-reader reading is better
than an invisible flag, and both are better than a listbox a keyboard user cannot drive.

## 14.2 The long honesty paragraph comes out (`CR-D11`)

**The Customer's words:** *"The system does not verify that the phone number belongs to you… don't write these."*

**Two different kinds of content were in that paragraph, and only one of them could go.**

| Content | Ruling |
|---|---|
| *"the system checks the code, not who owns the phone"* | **STAYS, in one clause.** `FR-28` requires that the phone is never presented as verified. **Without some statement, the interface is silent on the point, and silence reads as assurance** — which is the exact failure `FR-28` exists to prevent |
| *"anyone can create an account with any phone number, and the system cannot tell whether two accounts belong to the same person"* | **CUT.** That is `CR-16`'s accepted consequence, and it belongs **in the requirement**, where it is recorded and where the person deciding whether to accept it will read it — not printed at a person who is trying to create an account |

**The replacement, on S11 and beside the code field on S3, one clause:**

> **"The system checks the code, not who owns the phone."**

**This is a Customer decision about the interface, not a weakening of `FR-28`.** If a reader later asks why the
consequence is no longer on the screen, the answer is here: it was never a requirement *of the interface*; it was a
requirement *of the record*.

## 14.3 The interface still has no colour, and no focal point (`CR-D12`)

**This is the second time the same complaint has come back, which means the first attempt did not address the cause.** §9
and §13.3 set type, spacing, one primary action and five colour roles, and the result still reads as **grey text on white
with a blue button**: the roles existed but nothing used them at a scale a person can see.

**The cause, named plainly: hierarchy was expressed in weights and spacing, and never in colour at page scale.** A page
whose header, cards, headings and body are all white-on-near-white has no visual anchor, so the eye has nowhere to land
regardless of how correct the type scale is.

**The correction — a coloured structure, not more weights:**

| Layer | Treatment |
|---|---|
| **the header** | a **filled brand bar** (deep blue, white text) across the full width. It is the anchor: every screen is framed by the same strong horizontal band, and the page begins somewhere |
| **the page** | a **tinted background** one step away from white, so white cards read as objects on a surface rather than as the surface itself |
| **cards and panels** | white, with a **4 px accent bar on the leading edge** of the card that carries the screen's primary action, and a plain border on the rest — so the actionable panel is marked in colour, not only in position |
| **the primary action** | the accent, **filled, larger than the other controls**, and alone in that treatment on the screen |
| **phase badges** | **colour-coded and stated in words**: open = green, not yet open = amber, closed = neutral grey. Colour is never the only channel — the words are already there (§8) — so this adds speed without adding a failure mode |
| **counts** | the number is the largest element in its panel, in the accent colour; the label is small and neutral |
| **links and secondary controls** | the accent for text links; a neutral outline for secondary buttons |

**A palette, with roles rather than decorations.** Deep blue `#0B3D66` for the header band and dark structure; accent
`#0B5FA5` for the primary action, links and the active selection; **green `#12634A`** for an open phase and a recorded
ballot; **amber `#7A4F01`** for a not-yet-open phase and a caution; **neutral `#5A6474`** for a closed phase and
secondary text; **red `#A32A1E`** for the delete confirmation only. **Six colours, six jobs** — the palette is bigger than
five roles because *structure* (header, surface, card) is not an action, and the previous attempt confused the two.

**Every new pairing is measured, not chosen by eye.** The floors do not move: text ≥ 4.5:1, non-text boundaries and focus
≥ 3:1, and the project's own floor of 5.98:1 for body text is not to be undercut. The header's white-on-deep-blue, the
tinted page behind white cards, the accent bars and the phase badges are all new pairings and all need measuring.

**The test, and it is the Customer's own standard:** *a person looking at the screen for one second can say what the page
is for and what the main thing to do is.* If the answer requires reading, the colour work has not been done.

## 14.4 What this amendment puts at risk

| Risk | Why it is named |
|---|---|
| **a custom listbox that a keyboard user cannot drive** | a native select is accessible for free; a listbox must earn every key. The fallback in §14.1 is deliberately worse and deliberately acceptable |
| **colour carrying meaning alone** | phase and recorded-ballot state gain colours; the words must stay beside them, or a colour-blind reader loses the state |
| **the new surface and header pairings** | the tinted page, the header band and the accent bars are new pairings; each must be measured, and a pretty palette that fails 4.5:1 is a defect with a nice hex value |
| **the one-clause `FR-28` statement being dropped as "just a note"** | it is now one line, which makes it look like load. It is not: it is the only thing standing between an unverified phone and an interface that implies verification |
| **the earlier §13.3 primary-action rule** | colour now also marks structure, so the rule needs restating: **the accent used for structure is not the accent used for the action**, or a header band and a button will compete |

**No conformance claim is made.** Measuring the restyle is the verification role's work against the built client, and this
chapter changes the interface, not the record of what has been measured.

## 14.5 The flags render as letters on Windows, and the design's premise was wrong

**Found in a screenshot of the delivered build, not by a test.** The `v0.6.0-beta.3` registration screen, captured in
headless Chromium on Windows, shows the calling-code list as:

```
HK  +852 Hong Kong SAR
CN  +86 China
GB  +44 United Kingdom
```

**The flag is not missing from the data; it is missing from the platform.** Regional-indicator pairs display as flags only
where a flag-emoji font is installed. **Windows ships no flag emoji**, so every Windows browser renders `🇭🇰` as the letters
`HK` — and the person who asked for flags is on Windows.

**§14.1 chose Unicode over images on a stated reason — "no assets, no licence, degrades to a letter pair where it does
not render" — and that reason was sound in general and wrong here.** The degradation it accepted is **the default
experience on the only platform this build is reviewed on**, which means the design quietly chose the degraded path for
its actual reader. That is the same kind of mistake as placing the flag beside the list: a defensible principle applied
without checking who was looking.

**The correction: draw the flags as SVG assets, committed with the client.**

| Decision | Detail |
|---|---|
| **format** | **inline or file SVG**, one per calling code, rendered as `<img>` or inline `<svg>` |
| **accessibility** | the image carries `alt=""` **and** `aria-hidden="true"`; the option's `aria-label` still carries code and country. **The rule from §13.2 is unchanged: decoration adds no information the accessible name lacks** |
| **licence** | the seven flags are **drawn for this project as simple geometry**, not copied from a flag set, so there is no licence to record and no attribution to owe. They are **recognisable approximations, not official artwork**, and the design says so rather than implying otherwise |
| **the list** | the same short fixed seven codes; one SVG each; no network fetch, no CDN, no runtime dependency |
| **fallback** | if an SVG fails to load, the visible text still carries code and country, so the control remains usable |

**What the earlier reasoning got right and keeps:** the flag must stay out of the accessible name, the list stays short and
fixed, and no country list is added. **What it got wrong:** "degrades gracefully" is not a design property when the
degraded form is **what every reviewer sees**. A fallback is only a fallback if the primary path is the one in use.

### 14.5.1 Two things the correction had to learn the hard way

**The flags must be inlined into the built client, not emitted as served files.** The edge serves only `.html`, `.css`,
`.js`, `.mjs` and `.json` through its terminal static middleware, deliberately, because widening that allowlist is a
server change for a client asset. Emitting `hk.svg` and referencing it as a URL therefore produces **broken-image icons**,
which is what the first attempt did. Vite inlines these small committed SVGs as data URLs, so the built client needs no new
served file type and no route. **A design that says "a flag image" without saying how it is delivered has left the
implementer to discover this.**

**Rendering dimensions and the white-flag problem.** Flags render at **30×20 px** with a **1 px neutral ring**, because a
white flag (Japan) vanishes against a white row. The ring is part of the spec, not a finishing touch.

### 14.5.2 The rule this round adds to the design process

**Render-dependent content must be verified by screenshot on the platform the reviewer uses, not by DOM and accessibility
assertions alone.** The flag defect was invisible to `textContent`, to `aria-label`, to the accessibility tree and to the
contrast measurement — **every one of them was answering a question the defect did not answer wrongly.** The same
screenshot pass found five further defects that no assertion would have raised: broken images from the serving allowlist,
seven rows not fitting at 1280 px, wrapped trigger text, an invisible white flag, and a footer floating above empty space.

**So the design names it as a delivery obligation:** any screen containing emoji, an image, a custom control or
font-dependent content is checked **in a screenshot, on Windows, at 1280 px**, before it is called done.

---

# 15. Amendment v3.2 — separation, colour roles, and the settings screen (`CR-D13` … `CR-D15`)

## 15.1 The administrator entry leaves the voter's stack (`CR-D13`)

**The defect.** S3 ended with two accented links one under the other — `No account? Create your account` and
`Administrator? Sign in as administrator` — **the same weight, the same colour, the same place**, so the second read as a
third option for the person voting rather than as a different kind of person doing a different job.

**The rule.** The administrator entry moves to the **bottom right of the screen's content block**, **outside the voter's
reading order and outside the card**, as a small neutral text link — not accent-styled, not adjacent to the voter's links.
It stays reachable: it is the last focusable element on the screen, and its accessible name is unchanged.

**Why bottom right and not merely further down.** A person's eye leaves a form at the primary action and then looks for
the escape route. **The administrator is the exception and belongs where exceptions live**: at the edge, after the voter's
path is complete.

## 15.2 The theme is blue and the links are blue (`CR-D14`)

**The defect, stated precisely.** §14.3 spent **one accent on five jobs** — text links, the primary action, the selected
row, the count numbers, the focus ring. **A colour that means everything means nothing**, so a heading, a link and a
button still arrived as the same signal at a glance.

**The correction: split the jobs across hues, and keep the count of things to read the same.**

| Role | Colour | Where |
|---|---|---|
| **structure** | deep navy `#0B3D66` | header band, screen headings, table headers |
| **the action** | accent blue `#0B5FA5`, **filled** | the one primary control per screen, and its hover |
| **navigation** | **teal `#0F6E62`**, **underlined** | text links: back control, "create an account", "sign in" routes |
| **state** | green `#12634A` open · amber `#7A4F01` not-yet-open and caution · neutral `#5A6474` closed | phase badges, recorded ballot, notices |
| **destruction** | red `#A32A1E` | the delete confirmation only |
| **focus** | accent blue ring, 3 px | everywhere; white ring on the navy band |

**Links are now the only underlined text on the interface, and the only teal.** A person does not have to learn a legend:
**underlined means "this navigates", filled means "this acts", coloured band means "this is structure"**, and the words
still carry every state.

**Not negotiable in pursuit of colour:** the measured floors do not move (text ≥ 4.5:1, project floor 5.98:1, non-text
≥ 3:1), **colour never carries meaning alone**, and the one-second test still governs.

## 15.3 The delivery settings screen (`CR-D15`)

**Two operations, not one.** The catalogue goes to **sixteen**: operation 15 `GET /api/administrator/delivery-settings`
and operation 16 `PUT /api/administrator/delivery-settings`. **A settings screen that cannot read its own state is not a
settings screen**, and this project counts operations by method and path — so it is two, and `TST-37`'s equality of
catalogue, manifest and live route table carries the new number.

**Both are administrator-only**, so `not_administrator` returns to their ordered refusal lists, first.

**What the screen shows and changes.**

| Field | Read | Write | Notes |
|---|---|---|---|
| **mode** | yes | yes | `simulated` while no provider is configured, otherwise the operator's choice |
| **provider account identifier** | yes, **masked** | yes | never returned in full |
| **provider auth token** | **only whether one is set** | yes | **never returned, in any form** |
| **sender** | yes | yes | the number or name the message comes from |
| **a plain statement of the current behaviour** | yes | — | which code the system will issue, and what that means |

**Storage.** A single-row `delivery_settings` record in the same SQLite file as everything else. **The token is stored and
is therefore data at rest in the database file** — a property this system did not have before (`README.md` said secrets
come only from the environment) and does not now get for free. **`ADR-013` records the exposure and the reversal
condition**; the mask and the read-back rule above are what keeps it from being readable through the interface.

**The default code, and the sentence that must accompany it.** When **no provider is configured**, the sign-in code is
**`000000`**, shown on the sign-in step, and the step says in one clause:

> **"No text-message provider is set, so the code is 000000 — anyone who knows a phone number can sign in to it."**

**That clause is not a note and cannot be cut for tidiness.** Making the code a constant changes who can complete a
sign-in from *someone who can see this screen* to *anyone who knows the number*. **A weak mechanism that is disclosed is a
prototype; the same mechanism undisclosed is a lie about the system's security**, and `FR-28` exists because this project
does not tell that kind of lie.

**When a provider is configured** the code is random and is not shown on screen; the disclosure disappears and the
release behaviour applies.

## 15.4 Two defects found by looking at the S12 screenshot

### 15.4.1 The disclosure says "no provider is set" while showing a stored provider

**`s12-delivery-settings.png` shows the screen saying, in one card:**

> Mode: **Simulated (no provider)** · Provider account identifier: **AC\*\*\*\*\*\*\*\*\*\*\*\*90** · Provider auth token:
> **Set** · Sender: **+852 1111 2222**
>
> "**No text-message provider is set**, so the code is 000000…"

**A provider is plainly set. The screen says it is not.** That is not a layout defect, a colour defect or a wording
preference — **it is the interface stating something false about the system's own configuration**, which is the single
class of error this design's honesty rules exist to prevent, and it was caught by looking at a picture rather than by any
assertion.

**The distinction the copy must make, and it is two states, not one:**

| State | Mode label | Disclosure |
|---|---|---|
| **no provider stored** | `Simulated — no provider configured` | *"No text-message provider is set, so the code is 000000 — anyone who knows a phone number can sign in to it."* |
| **provider stored, mode simulated** | `Simulated — provider configured but not active` | *"The text-message provider is stored but not active, so the code is 000000 — anyone who knows a phone number can sign in to it."* |
| **provider stored, mode release** | `Text-message provider` | *"A text-message provider is set: a random sign-in code is sent to the account phone number and is not shown on the screen."* |

**Both simulated states carry the same warning, because both issue `000000`.** What changes is the *reason*, and the screen
must not give the wrong reason. **S3's step-2 disclosure follows the same three states.**

### 15.4.2 The disclosure is rendered as an informational note, not a caution

Every note on S3 and S12 is the same tinted blue bar, so **the security disclosure is visually identical to "you stay signed
in until you close the browser"**. The palette already has a caution role — amber `#7A4F01` with its amber surface — and
**this is the one statement on the interface that is a warning about what someone else could do.** It uses the caution
treatment; the informational notes keep the neutral treatment. **The words do not change; only the role does.**

## 15.5 The colour correction, the account route, and the header on a sign-in screen (`CR-D16` … `CR-D18`)

### 15.5.1 Green is a state colour and nothing else

**The Customer:** *"绿色不要都换…你这样让标题和状态一个颜色了用户分不清"* — don't turn everything green; the title and the status
end up the same colour and the user cannot tell them apart.

**§15.2 was right about the diagnosis and wrong about the application.** It split one accent into five roles and then used
the new hue too widely, so **a screen title and an open-status badge both arrived green** — the roles were separated on
paper and merged on the screen. **This is the third time a colour rule has been written correctly and applied too
broadly; the pattern is worth naming: a colour role is defined by what is excluded from it, not by what it is assigned
to.**

**The final split:**

| job | colour | treatment |
|---|---|---|
| **structure and titles** | navy `#0B3D66` | header band, screen headings, **and the voting form's own title** — **blue** |
| **navigation** | accent blue `#0B5FA5` | links, **underlined** |
| **the action** | accent blue `#0B5FA5`, filled | the one primary control per screen |
| **state — and only state** | green `#12634A` | phase badges, recorded-ballot confirmation |
| **caution** | amber `#7A4F01` | the security disclosure and other warnings |
| **destruction** | red `#A32A1E` | the delete confirmation |

**Stated positively so the next round cannot widen it again: green marks a state and never anything else.** Blue carries
structure and navigation, and **treatment** separates a link (underlined) from a title (not) from an action (filled). The
Customer's original instruction — that links must be distinguishable from the theme — is met by the underline, which is a
stronger and more reliable separator than a second hue.

### 15.5.2 The account route lives inside the sign-in screen

**The Customer:** the create-account route belongs inside sign-in.

**S3 carries "No account? Create your account."** and **S1 no longer offers it.** A person who needs an account finds the
route **where accounts are handled**, not on the front page among the forms. The `account_not_found` refusal keeps offering
the same route with the number carried over, so the refusal and the entry point agree.

### 15.5.3 The header does not invite a person to the page they are on

**The Customer:** once on the sign-in screen the header must not still show **Sign in**.

**A control that leads to the page you are already on is a dead end wearing an invitation.** The header's Sign in is
therefore **absent on S3, S4 and S11** — the whole account path — and **present everywhere else**, because a person on a
voting form who is not signed in must still be able to reach sign-in. The signed-in state text is unchanged.

**This is the general rule the item establishes:** *a navigation control is not shown on the destination it leads to.*

## 15.6 The sign-in link, the header control, and the guidance that was actually missing

### 15.6.1 A navigation control is not repeated inside the page it duplicates (`CR-D19`)

**The Customer:** the voting-form page does not need a **Sign in** link in the middle of its content; the button at the top
right is enough.

**§15.5.3 said a control is not shown on the destination it leads to. This is the same rule from the other side: a control
is not repeated inside the page that already carries it.** The header owns the sign-in entry; a second one in the body is
**not an affordance, it is a duplicate that competes with the page's own primary action.**

**Exception, and it is a real one: a refusal that says "this needs an administrator sign-in" keeps its link**, because
there the link is **the recovery action for a specific failure** rather than a copy of the header. The distinction is
*does it answer a failure the person just met, or does it repeat a control that is already on screen.*

### 15.6.2 The header control can afford presence (`CR-D20`)

It is the **only** control on the band, so a faint white outline undersells it. **The Sign in control gets a stronger
border**; it remains secondary to nothing, because there is nothing on the band to be secondary to. **The caution that
applies to every other screen does not apply here: this is the one place where a control may be prominent without
competing**, since it competes with no page action.

### 15.6.3 Guidance is structure, not sentences (`CR-D21`)

**The Customer asked for guidance, and it had been quietly removed.** The earlier rounds answered a narrower question — *a
purpose sentence and one primary action tell a person what this page is* — and then the **notes audit cut the prose that
had been doing the orienting without putting anything structural in its place.** That was correct about the notes and
incomplete about the job.

**Guidance is added as structure, because the reason the notes were cut still holds:**

| screen | cue |
|---|---|
| **S1** | a one-line instruction under the heading, and **an empty state that says what to do next** — different for a signed-in administrator (create a form) and for anyone else |
| **S2** | a **three-step strip** under the heading: **① Choose an option · ② Cast your ballot · ③ Done**, current step emphasised |
| **S3** | the same step position made visible: **① the phone number · ② the code**, so step 2 is not a new page |
| **S5, S11** | one line of "what will exist after this succeeds" |

**Constraints, so the strip does not become the note that was cut:**

- **At most three steps, no explanatory sentences inside it** — the strip is a position indicator, not prose;
- **the current step is emphasised by more than colour**: weight, size and a text marker, so a colour-blind reader and a
  screen-reader user get it too (and `aria-current="step"` for the latter);
- **it appears only where there is a task path** — not on S4, S6, S7, S9, S10 or S12.

**The rule this fixes, stated once: removing words without adding structure leaves the person with less than they had.**
The notes audit removed load; this adds orientation. **They are two different jobs and only one of them was done.**

---

# 16. Amendment v3.3 — the two disclosures are removed (`CR-D22`), and the interface is final

**At the Customer's request the interface no longer carries either disclosure:**

| removed | where it was |
|---|---|
| *"The system checks the code, not who owns the phone."* | S3 step 2 and S11 |
| *"No text-message provider is set, so the code is 000000 — anyone who knows a phone number can sign in to it."* (and the stored-but-inactive variant) | S3 step 2, as a caution; S12's current-state statement |

**This supersedes §14.2 and §15.3's disclosure requirement, and it is a deliberate act rather than an oversight.**

**Why it is permitted rather than a requirement breach.** `FR-28` is a **prohibition on presenting the phone as verified**,
not a duty to state that it is unverified. AC-28.1 audits the message table for claims of verification; it does not require
a disclaimer. **The disclaimer was a safeguard I added beyond the requirement's letter, and the Customer has decided to
remove it.**

**What replaces it: nothing.** §7's rule — a required statement sits at its point of use — applied to these two because I
had classified them as requirements. **They were not; they were judgement.** The distinction is now written into §7's
successor here so the next round does not re-create them: **a statement belongs to the interface only if a requirement or a
Customer decision puts it there, and the Customer has taken both away.**

**What remains, unchanged and still checked at its point of use:** the countdown note (that the countdown is a **report of
what the server sent**, which is `FR-16`), the no-receipt statement, and the no-“already-voted” statement. **Those three are
requirements and none of them was touched.**

**S12 keeps a neutral statement of which configuration state it is in** — *"Simulated: no text-message provider is
configured."* / *"Simulated: a provider is configured but not active."* / *"Text-message provider."* — because an operator
needs to know what the system is doing in order to change it. **That is configuration information, not a warning about
what a third party could do**, and the distinction is the reason it stayed.

---

# 17. Amendment v3.4 — the remembered choice, and sign out (`CR-D23`, `CR-D24`)

## 17.1 The remembered choice, and why it is not a record

**S2 gains one line when this browser remembers a choice for that form:**

> **"In this browser, you chose: <label>."**

**Three words carry the whole distinction: "in this browser".** The interface already says **there is no receipt**; a line
saying "your vote" or "your ballot" would contradict it and would imply a system record that does not and must not exist.

**Where it lives:** `localStorage`, keyed by the form reference, written by the client after a successful cast, read only by
the client. **No operation, no table, no column, no audit entry, no server file.** `CR-13` and `ADR-004` are untouched: the
system still cannot connect a ballot to an account, and this feature deliberately does not give it that ability.

**When nothing is remembered** — a cast refused as `alread_voted` on a device that did not cast it — the
remembered-choice line is absent rather than guessed at. After that refusal the page may state the honest
limitation that **no choice is remembered in this browser, so the chosen option cannot be shown**; it
never invents a memory it does not have.

**Limitations, recorded here and not on the screen:** per browser, lost when site data is cleared, readable by anyone using
the same browser profile. The voter's own device is the boundary, and keeping a memory there is the voter's choice.

## 17.2 Sign out, and the deletion of a statement that became false

**The interface said: *"You stay signed in until you close the browser. There is no sign-out."*** It was true and is now
false, so **it is deleted**, and the test that asserted it is deleted too. **The same rule as everywhere else in this
document: a statement the system has outgrown is not softened, it is removed.**

**The header:**

| state | top-right |
|---|---|
| nobody signed in | **Sign in** |
| a voter signed in | the account state text, and **Sign out** |
| an administrator signed in | the administrator state text, and **Sign out** |

**Sign out ends the session on the server** (operation 17, `CR-D24`) — not only the client's memory — because **a control that says "sign out" and
leaves a live session is a lie**. The person lands on S1 with the header showing **Sign in**.

**This is the fourth honest statement this project has had to change because the product moved under it**, and the first
one that stopped being true because **a missing feature was added** rather than because a wording was wrong. **Both are the
same obligation: the words follow the system, not the other way round.**

---

# 18. Amendment v3.5 — a session that survives a refresh, results after the close, and less repetition

## 18.1 The header stops lying about the session (`CR-D25`)

**The defect this fixes was recorded one round earlier as a known limitation** — after a reload the client could not read
its own session, so the header showed **Sign in** while the cookie was live and the cast card invited a ballot the server
would refuse. **Recording a defect and then fixing it is the correct order; shipping it and calling it acceptable would not
have been.**

**Operation 18, `GET /api/session`**, tells the truth to anyone who asks: `signed_in: false` for an anonymous caller,
and for a signed-in one the subject and **at most the masked phone**. **It refuses no one**, which is why the operation
count and the refusal-code count have now diverged twice for the same reason.

## 18.2 The remembered choice cannot be missed, and does not expire with the form (`CR-D26`)

**It sits directly under the heading**, above the phase card, and it survives a refresh and a closed form. **The wording does
not move to the server and does not change**: *"In this browser, you chose: …"*. `CR-13` still forbids the record, and the
sentence that keeps it in the browser is also the sentence that stops it being mistaken for a record.

## 18.3 Results per option once the countdown ends (`CR-D27`)

```
Alice Chan        ████████████████░░░░░░  45%   (9 votes)
Bob Lee           ██████████░░░░░░░░░░░░  28%   (6 votes)
Carol Wong        █████████░░░░░░░░░░░░░  25%   (5 votes)
```

**Three properties, and the second is the one that makes it a *result* rather than a decoration:**

1. **The bar is decoration**; the percentage and the count are **text**, so nothing is lost without the picture.
2. **The displayed percentages add to 100** whenever the total is not zero, with the rounding remainder given to the largest
   count. **A results display whose parts do not sum to the whole is a counting error presented as a fact.**
3. **A zero total shows `0%` and `(0 votes)`** — not a division by zero, not an empty bar pretending to be data.

**Accent for the leading row, neutral for the rest, and never green** — green is the phase badge's colour and a result is not
a phase. **Only after the form closes**; while it is open, `CR-11` still governs who sees a count.

## 18.4 The sign-out control is filled (`CR-D28`)

White fill, blue text. It is a **control**, so it is measured like one.

## 18.5 The screen says each thing once (`CR-D29`)

**The rule: a statement that repeats what another element already says is removed.** The phase sentence goes because the
badge says it; the two time rows become one line; a second list of options goes; labels stop explaining their own values.

**This is the third pass on the same question, and the three answers are now distinct and complete:**

| pass | removes or adds | what it is for |
|---|---|---|
| the notes audit (`CR-D8`) | **removed explanations** | legibility — a person should not have to read prose to act |
| the guidance work (`CR-D21`) | **added orientation as structure** | a person should know where they are and what happens next |
| this pass (`CR-D29`) | **removes repetition** | a person should not be told the same fact twice on one screen |

**They are three different jobs, and each earlier pass answered only its own.** The reason the third was needed is that the
first two were correct: with explanations gone and structure added, what was left was **the same fact in two places**, which
neither pass had looked for.

---

# 19. Amendment v3.6 — a proved number, a reminder with its own colour, a name, and a first form

## 19.1 Registration becomes two steps (`CR-D30`)

**S11 mirrors S3**: *① your details · ② the code*.

| step | what it takes | what it does |
|---|---|---|
| **1** | name, calling code, national number | **starts a pending registration** and issues a code; a number already belonging to an account is refused `phone_taken` **before** a code is wasted |
| **2** | the code | **completes the registration** and creates the account |

**The account does not exist until the code is accepted.** That is the whole point: `CR-16` accepted an unverified phone as
a **limitation**; **the Customer has now removed the limitation from the registration path**, and the code proves the same
thing here that it has always proved at sign-in.

**The pending registration is single-use and expires**, like a started sign-in. **The guidance strip appears**, because this
is a task path and `CR-D21` says a task path shows where the person is.

## 19.2 The reminder, and the attention colour (`CR-D31`)

```
No text-message provider is set, so the code is 000000.
Administrator: set the text-message API in Delivery settings.        ← attention colour
```

**The third-party warning does not come back** (`CR-D22` stands). **What returns is the fact, not the accusation.**

**Red stays the delete confirmation's alone.** The reminder gets a **dedicated attention colour** — a warm tone measured on
its surface — because **one colour doing two jobs is exactly the defect that turned titles and status badges green two
rounds ago.** The reminder must not read as an error: no icon, no border, no `role="alert"`.

## 19.3 The header says who you are (`CR-D32`)

**"You are signed in as Alice Example."** The masked phone leaves the header and **stays in operation 18's model**, because
the sign-in screens still use it. **Long names truncate visually** with the full value available to assistive technology —
**a header that wraps or shoves the sign-out control off the band is a layout defect with a real cost**, since sign-out is
the only exit on that band.

## 19.4 A form exists at first start (`CR-D33`)

**A store that seeds itself is a behaviour, not a convenience**, so it is specified rather than implemented quietly:
**one demo form, on first open, idempotent, inert on a populated store, and named so that a screenshot cannot mistake it for
real election data.**

