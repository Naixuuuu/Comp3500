# 10 — UX design: the browser interface

| | |
|---|---|
| Document | A4 — the experience design: the screens, the two end-to-end flows, the honesty the interface must carry, the accessibility measurement, and what the interface deliberately does not do |
| Version | 1.0 |
| Status | **For the client round.** This is the design the browser client is built against. The interface it describes **does not exist yet**: the server is delivered (`src/server/`, `docs/08-api.md`) and answers fourteen operations, but a human cannot vote in a browser until the client is built. This document is therefore a **design**, not an audit of a delivered screen: no screenshot of the interface is cited, because none exists. |
| Prepared by | `dg-ux`, UX designer, design group |
| Prepared for | `dv-impl` (build the client exactly to these screens and words), `dv-verify` (the messages and refusal paths to exercise), `ca` (the honesty and accessibility evidence) |
| Input | [`docs/08-api.md`](docs/08-api.md) — the fourteen delivered operations, request and response shapes, statuses, refusal codes and transport errors; [`docs/02-specification.md`](docs/02-specification.md) §3 — 36 functional requirements and 73 acceptance criteria; [`docs/03-use-cases.md`](docs/03-use-cases.md) — 13 use cases and their refusal branches; [`docs/05-data-model.md`](docs/05-data-model.md) — what a response can and cannot carry; [`docs/04-architecture.md`](docs/04-architecture.md) §2.6, §6 — the view boundary and the accepted limitations (`T-2`, `T-17` and the others that touch the screen); [`docs/01-requirements.md`](docs/01-requirements.md) §3–§4 — the two actors, the accepted limitations and the out-of-scope list; [`docs/06-system-specification.md`](docs/06-system-specification.md) §9–§10; [`docs/00-glossary.md`](docs/00-glossary.md) v5; [`process/01-journal.md`](process/01-journal.md) entries 013, 014, 020 and 027 |
| The four honesty requirements | The phone is not verified, and the interface says so **where the code is entered**; there is **no "already voted" state** the system does not have; the countdown is a display and the server decides; after casting, the interface states plainly that **there is no receipt**. §7 carries the exact words. |
| Accessibility | Measured against **WCAG 2.1 Level AA**; the measurement is of the design specification, because no client exists. Every check that needs the built interface is recorded as **fail (not verified)**, not as a blank. No conformance claim is made (§8). |
| Date | 1 December 2026 |

**How to read this document.** §1 fixes the job and its constraints. §2 is the two actors and the limitations the screen must not misrepresent. §3 is the screen set and the shared shell. §4 is one section per screen. §5 and §6 are the two end-to-end flows with their refusal branches. §7 is the honesty the interface must carry, including the complete message table. §8 is the accessibility measurement and its computed contrast evidence. §9 is what the interface deliberately does not do. §10 is what the client round must do next. §11 dates the evidence.

---

## 1. The job, and the constraints that are fixed

**The server exists; the client does not.** The delivered server answers fourteen operations over HTTP (`docs/08-api.md` §3). The browser client is the next artefact, and this document is its design. The client **calls those fourteen operations and invents no operation**. Every request, every response field and every refusal code used below is the delivered API's; where the interface has to say something, the words are fixed here because the API carries codes, not sentences (`docs/08-api.md` §2.3).

**Desktop-first.** The customer confirmed that a mobile-specific layout is out of scope (`docs/01-requirements.md` §4.3). The design is a single-column desktop layout, usable with a keyboard and a screen reader, and it makes no claim about phones. A mobile layout is deliberately not designed (§9).

**English only.** The customer confirmed that localisation is out of scope. The interface is in English; the page language is English.

**One browser session holds one sign-in.** Starting any sign-in replaces the previous one for that browser session (`docs/08-api.md` §2.2). The interface warns before a replacement and shows the person which sign-in it remembers (§3.4).

**The client knows only what it was told.** There is no operation to read the requester's sign-in state (`docs/08-api.md` §5). The client must remember the sign-in responses it was given and must never invent a state. This is a central interaction rule, not an implementation detail (§3.4).

**No test controls, no extra capability.** The interface exposes no clock, delivery mode, transaction or store control (`docs/04-architecture.md` §2.6; ADR-009). No screen adds a capability the fourteen operations do not provide.

**No implementation code.** This document describes screens, states, words and interaction. It contains no HTML, CSS or JavaScript; the colours and sizes in §8 are design values, and the client implementer chooses the code.

**No conformance claim.** The customer excluded a *claim* of accessibility conformance, not the *measurement* (`docs/01-requirements.md` §4.3; constraint C-2). §8 reports what the design meets and what it does not, including every failure, and it makes no claim that the interface "meets WCAG".

**The design may not contradict the accepted limitations.** The customer accepted two named limitations and the requirements record several more; the interface must not promise more than the system gives (`docs/04-architecture.md` §6; journal entries 020–021). §2.3 lists the ones that touch the screen and the exact words that are allowed.

---

## 2. The two actors, their jobs, and what the screens must never let them do

### 2.1 The two actors

There are exactly two actors (`docs/01-requirements.md` §3). There is no auditor, presiding officer, observer or audience for a live count, and no screen implies one.

| Actor | What they are trying to do | What the interface must let them do |
|---|---|---|
| **Voter** | Cast one ballot on a voting form, and see the outcome afterwards. | View any voting form's options, phase and countdown; start and complete a voter sign-in; cast one ballot on an open form using one option; see the final count after the form closes; recover from a wrong code or a failed delivery. |
| **Administrator** | Set up and run the voting forms, and recover a voter whose code was not delivered. | Sign in as administrator; create, view, change and delete voting forms within the protections; change the options before opening and the closing time while not closed; see the live count while open and the final count after closing; create a voter account; re-issue a sign-in code after a delivery failure. |

**Role overlap.** The requirements do not say whether an administrator may also hold a voter account (gap G-8). The system keeps only one sign-in per browser, so a person who is both signs in as one or the other in a browser, and the interface warns before replacing a sign-in. It does not model the overlap and does not forbid it.

### 2.2 What the screens must never let the actors do

The server enforces every one of these; the interface must not offer an action as though it would work, and must show the refusal when the server returns one. Hiding an action is an affordance, never the enforcement.

| Must not be able to | The server's answer | What the screen does |
|---|---|---|
| Create, change or delete a voting form without a completed administrator sign-in | `not_administrator` | Shows the administrator sign-in prompt; no administrator action is offered as a result. |
| Change a form's options after it opens | `options_frozen` | Shows the options read-only with the reason; a stale save gets the refusal. |
| Change anything on a form after it closes | `form_closed` | Shows the closed state; the change controls are not offered; a stale save gets the refusal. |
| Delete a form that holds recorded ballots | `form_has_ballots` | States the protection before the attempt; the refusal says nothing was deleted. |
| Create a second account on a phone number already used | `phone_taken` | Shows the refusal and keeps the name, not the taken number. |
| See a voter's sign-in code | No operation returns it (`docs/08-api.md` §4.4) | The re-issue screen says the code is not shown to the administrator. |
| See a full phone number | Every response carries only the masked value (`FR-33`) | Only masked numbers are shown. |
| Cast a ballot without a completed voter sign-in | `not_signed_in` | Offers the voter sign-in instead of a cast. |
| Cast a second ballot from one account on one form | `already_voted` | Shows the refusal; no second ballot is claimed. |
| See a voting form's live count while open | `not_administrator` (and no live count is returned to a voter) | The live-count panel is only offered when the client remembers an administrator sign-in. |
| See the final count before the form closes | `final_count_not_available` | The final count is requested only after a fresh read says the form is closed. |
| Create an account, sign out, reset a secret, or change an account | No operation exists | No screen or control offers it. |
| See anyone's ballot, a who-voted list, a count history, a receipt or a ballot reference | No operation exposes it | No screen shows or links to it. |

### 2.3 The limitations the interface must not misrepresent

The customer accepted two named limitations, and the requirements record others (`docs/04-architecture.md` §6; `docs/01-requirements.md` §4.2). The interface does not need to recite them all, but it must not say anything that contradicts them. This table fixes what the interface may say.

| Limitation | What the interface must not say | What it may say |
|---|---|---|
| **The phone is not verified** (`T-10`, FR-28) | "Phone verified", "we confirmed your number", "your number is safe", "ownership proven", "2FA", "second factor". In the simulated composition the code is on the screen: the interface must not imply the code reached a handset. | "The sign-in code checks that the code was typed correctly. It does not prove that the phone number belongs to you." In the simulated composition: "This code is shown on the screen because delivery is simulated in this prototype. Anyone who can see this screen can complete this step." |
| **One ballot per account, not one person** (CR-6, CR-12) | "One person, one vote", "we prevent double voting", "your identity is checked". | "One ballot per account on each voting form"; "one phone number belongs to one account"; "the system cannot tell whether two accounts belong to the same person" (on the account-creation screen). |
| **`T-2` — the raw database file** (`ADR-004`, `ADR-008`) | Any absolute unlinkability claim: "no one can ever connect your ballot to you", "your vote is completely anonymous". | At most, about the records: "The ballot is recorded without your account being recorded on it." It must not extend this to a copy of the database file or to what someone with direct access could infer. |
| **`T-4` — the live count and observation** | "The live count is anonymous", "watching the count cannot reveal a vote". | "The live count is the number of recorded ballots per option; only the administrator sees it while voting is open." |
| **`T-5` — the server clock is the authority** (`ADR-008`) | "The closing time is proof", "the countdown closes the form". | "The countdown shows the time remaining that the server reported. The server decides whether a ballot is accepted." |
| **`T-9` — exact-text phone matching** (`ADR-011`) | "We will find your account" / "any format is fine". | "Type the phone number exactly as it was entered when the account was created." |
| **`T-11` — no sign-out, no expiry** (`ADR-010`) | "Sign out", "your session will expire", "log out". | "You stay signed in until you close the browser. There is no sign-out." |
| **`T-12` — the administrator secret has no reset** (`ADR-012`) | "Reset your secret", "forgot secret". | "The administrator secret is set when the system is installed. There is no reset; if it is lost, the person who installed the system must set it again." |
| **`T-17` — a closed form and a backwards clock** (`ADR-008` amendment) | "This form can never be reopened", "closed for ever", "permanent closure". | "Voting on this form has closed. No ballot can be cast now." The administrator may be told: "The system refuses changes to a closed voting form." |
| **`T-15` — no undo, no receipt** (`ADR-004`, `ADR-008`) | "You can correct your ballot", "keep your confirmation", "check your ballot later". | "Your ballot was recorded. There is no receipt and no confirmation number." |

---

## 3. The screen set and the shared shell

### 3.1 The ten screens

The client has **ten screens**: nine task screens and one shared problem screen. Each screen calls only the operations named. The names are the names the client build must use.

| # | Screen | Actor | Operations it calls (docs/08 §4) | What it is for | Use cases |
|---|---|---|---|---|---|
| S1 | **Voting forms** | Anyone | 5 — list voting forms and select one | The home page: find a voting form, see its phase, reach the sign-ins; administrator shortcuts when the client remembers an administrator sign-in. | UC-3 step 1, UC-9 step 1 |
| S2 | **Voting form** | Anyone; cast needs a completed voter sign-in; live count needs administrator; final count needs any completed sign-in | 6 — view a voting form; 13 — cast a ballot; 8 — final count; 7 — live count | The form's name, phase, countdown and options; cast one ballot; see the final count after closing; the administrator's live count while open. | UC-9, UC-10, UC-11, UC-12 |
| S3 | **Voter sign-in** | Voter | 2 — sign-in start; 3 — sign-in complete | Enter the account's phone number, receive the code by the configured route, enter the code, complete the sign-in. | UC-8 |
| S4 | **Administrator sign-in** | Administrator | 1 — administrator sign-in | Enter the administrator secret. | UC-1 |
| S5 | **Create a voting form** | Administrator | 9 — create a voting form | Name, opening time, closing time, options. | UC-2 |
| S6 | **Manage a voting form** | Administrator | 6 — view a voting form; 10 — change options; 11 — change closing time | Change the options before opening, the closing time while not closed, and reach the delete screen. | UC-3, UC-4, UC-5 |
| S7 | **Delete a voting form** | Administrator | 6 — view a voting form; 12 — delete a voting form | Confirm a deletion and state the protection on recorded ballots. | UC-6 |
| S8 | **Create a voter account** | Administrator | 14 — create a voter account | Create an account with a name and exactly one phone number. | UC-7 |
| S9 | **Re-issue a sign-in code** | Administrator | 4 — re-issue a sign-in code | Address a recorded delivery failure by the account's phone number and re-issue the code. | UC-13 |
| S10 | **Problem page** | Anyone | none (it reports a failure of any screen) | A missing voting form, an unknown page, a server fault or a network failure; says what happened and where to go. | the `form_not_found` paths |

**Every screen is reachable from the home page** (S1) or from the screen that owns the object. There is no global menu, no dashboard and no settings screen.

```
S1 Voting forms ──► S2 Voting form ──► S3 Voter sign-in
      │                  │
      │                  └──► S6 Manage ──► S7 Delete
      ├──► S4 Administrator sign-in ──► S5 Create a voting form
      │                              ├──► S8 Create a voter account
      │                              └──► S9 Re-issue a sign-in code
      └──► S10 Problem page (when a reference or a page is missing)
```

### 3.2 The shared shell

Every screen uses the same shell.

- **A skip link** is the first thing a keyboard reaches: "Skip to main content".
- **A header**: the product name "Voting system" (a link to S1), and the sign-in state (§3.4).
- **The page title** is the screen name plus the subject where there is one (for example "Voting form: Best option — Voting system"); the visible heading is the same subject.
- **A one-line footer** on every page: "Prototype: text-message delivery is simulated until release; the phone number is not verified; casting a ballot gives no receipt." This is a summary, not the only place the limitation appears: the limitation is also stated where the code is entered and where the ballot is cast (§7).
- **Error messages are inline**, next to the control that caused them, and announced as alerts; success messages are announced politely (§7.6).
- **A missing form or page** goes to S10 rather than to an empty screen.

### 3.3 The screen's phases and states

Every screen has a small set of states the client implementer must build:

- **loading**: the data the screen needs is being read; the screen shows the page name and a short "Loading…" line in the place where the content will be; controls that would act on the absent data are not shown.
- **ready**: the normal state, with the data from the operation.
- **empty**: only where it can happen (S1 with no forms; a voting form with no options).
- **refusal**: the server refused an action; the screen shows the refusal message next to the control, keeps the person's valid input, and updates the display if the refusal means the state changed (for example `form_closed`).
- **fault or offline**: the server could not be reached or returned an unexpected error; the screen says what is known, does not claim the action failed, and offers reload/return. S10 is the page-level version.
- **not signed in / not administrator**: the action needs a sign-in the client does not remember; the screen shows the sign-in prompt in the place of the action.
- **phase states** on S2 and S6: not open, open, closed (§4.2, §4.6).

### 3.4 What the client remembers, and what it must not remember

There is no operation that asks "who am I?" (`docs/08-api.md` §5). The client keeps a short memory of what the server told it, for the browser tab:

1. **After a successful administrator sign-in (operation 1):** it remembers "administrator signed in". The header shows "Signed in as administrator"; the administrator actions are offered.
2. **After a successful voter sign-in start (operation 2):** it remembers "voter sign-in started", the masked phone number from the response, and — in the simulated composition only — the sign-in code that the response carried, for the code step. The response's `sign_in_code` field is present only in the simulated composition; when it is absent the client must not invent a code and must show the text-message wording.
3. **After a successful voter sign-in complete (operation 3):** it remembers "voter signed in" and the masked phone number.
4. **Starting a new sign-in replaces the remembered one.** Administrator sign-in and voter sign-in start both replace the browser's previous sign-in (`docs/08-api.md` §2.2). Before the replacement the screen warns: "You are signed in as administrator in this browser. Signing in as a voter will replace that sign-in." and the reverse.
5. **A refusal from the server overrides the memory.** If an administrator operation returns `not_administrator`, the client forgets the administrator state and shows the sign-in prompt. If a ballot returns `not_signed_in`, it forgets the voter state. If a code is refused with `wrong_sign_in_code`, the started state is corrected (the refusal also covers "this sign-in was not started in this browser", `docs/08-api.md` §4.3).
6. **A new tab starts with no memory.** The cookie may still be valid, but no operation can tell the client so; the header shows the sign-in links, not a claim about the server. Signing in again replaces the old sign-in; this is safe and is stated on the sign-in screens.
7. **The client does not remember whether the account has voted.** There is no operation for it, and the interface must not invent one (§7.2). After a cast, the confirmation is shown for that response only. If the person leaves or reloads, the form is shown again with no "voted" marker; a second attempt is answered by `already_voted`.
8. **The client does not remember a receipt, a ballot reference, a delivery-failure state or a pending code.** None exists as a value the interface can use; the refusal messages are the only statements.
9. **The client does not remember the delivery mode.** It learns that delivery is simulated only from the presence of `sign_in_code` on a successful start; before that it says "a sign-in code will be sent" (or, in the prototype footer, that delivery is simulated until release). The re-issue screen cannot know the mode either and uses wording that is true in both (§4.9).

**Stale memory is normal and must be handled.** If another tab replaces the sign-in, or the browser session ends, a remembered state can be wrong. The interface must always act on the server's answer: show the refusal, correct the memory, and offer the sign-in. It must never treat its memory as an entitlement.

### 3.5 The wording rules

- Use the glossary's terms: voting form, option, ballot, recorded ballot, cast a ballot, opening time, closing time, countdown, live count, final count, sign-in code, voter sign-in, administrator sign-in, masked phone number, delivery failure, text message.
- **The banned words, listed here only so the client does not use them:** login, user, results, tally, poll, election, candidate, timer, deadline, OTP, 2FA, verified phone, one person one vote, and receipt as a promised thing.
- The refusal codes are **not shown as raw codes** to the person; they are for the system and the tests. The screen shows the message in §7.7. The one exception is the footer's plain-language prototype note, which contains no code.
- A message says what happened, what did **not** happen, and what the person can do next. It never claims an outcome the server did not return.

---

## 4. The screens, one by one

### S1 — Voting forms (the home page)

**Purpose.** Find a voting form and see its phase; reach the two sign-ins; give the administrator shortcuts. This is the selection route that UC-3 step 1 and UC-9 step 1 assume (`docs/07-software-specification.md` §2, operation 5).

**Actor.** Anyone.

**Operations called.** 5 — `GET /api/voting-forms` (the only call this screen makes).

**What it shows.** The response's `forms` array. For each voting form: its name, its phase as words — "Not yet open", "Open for voting", "Closed" — and, for an open form, its closing time in the person's local time with the zone label. The list is ordered by name for display (the response is in form-key order; sorting the received list is presentation, not a new operation). No counts, no ballot data, no personal data.

**States.**
- **Loading:** "Voting forms" heading and "Loading voting forms…".
- **Ready:** the list. Each row links to S2.
- **Empty:** "No voting forms have been created yet." For an administrator: a link "Create the first voting form" (S5).
- **Fault/offline:** "The voting forms could not be loaded. Try again." with a retry that repeats operation 5. If the retry fails, S10 explains the server or network problem.
- **No refusal:** operation 5 has no refusal code (`docs/08-api.md` §4.5).

**Administrator shortcuts.** Shown only when the client remembers an administrator sign-in: "Create a voting form" (S5), "Create a voter account" (S8), "Re-issue a sign-in code" (S9), and a "Manage" link on each row (S6). They are shortcuts, not enforcement; a stale memory is corrected by `not_administrator` on the target screen.

**Sign-in state.** The header shows "Signed in as administrator" or "Signed in to the account ending ••••42" from the client's memory, or the links "Voter sign-in" (S3) and "Administrator sign-in" (S4). It never asserts that the person is not signed in when it does not know; the signed-out state is the two links.

**Never shows.** Counts of any kind; the full phone number; any account's data; a who-voted state; a "has voted" marker; test controls.

---

### S2 — Voting form

**Purpose.** Show a voting form's name, phase, countdown and options; let a signed-in voter cast one ballot; let the administrator see the live count while open; let any completed sign-in see the final count after closing. UC-9, UC-10 (which includes UC-9), UC-11 and UC-12 all live here.

**Actor.** Anyone may view. Casting needs a completed voter sign-in. The live count needs a completed administrator sign-in and the open phase. The final count needs a completed sign-in of either kind and the closed phase (`docs/08-api.md` §4.8).

**Operations called.** 6 — `GET /api/voting-forms/{form_ref}` when the page loads and when the person asks to refresh. 13 — `POST /api/voting-forms/{form_ref}/ballots` to cast. 7 — `GET /api/voting-forms/{form_ref}/live-count` when an administrator asks for the live count. 8 — `GET /api/voting-forms/{form_ref}/final-count` when any completed sign-in views a closed form.

**What it shows (operation 6).** The form's `name`; its `phase`; its `opens_at` and `closes_at` in the person's local time with the zone label; while open, the `remaining_ms` countdown; its `options` in `position` order, each with its label; the option `option_ref` values are used only to cast and never displayed.

**The three phase states.**
- **Not open.** "Voting on this form has not opened yet." The opening time is shown; the closing time is also shown as it stands. **No countdown value** is shown anywhere (FR-15). The options are shown as a list so the voter can see what will be voted on. No cast control.
- **Open.** "Voting on this form is open." The countdown, the closing time, the options. A signed-in voter sees the cast control; a person without a completed voter sign-in sees "Sign in to cast a ballot" with a link to S3 that returns here; an administrator sees the live-count panel and the "Manage this voting form" link.
- **Closed.** "Voting on this form has closed." The closing time. No countdown; no positive remaining time (FR-16 AC-16.4). The options are listed. No cast control. A completed sign-in sees the final count; a person without one sees "Sign in to see the final count" with both sign-in links.

**The countdown.** The client shows `remaining_ms` as a countdown: `HH:MM:SS` under 24 hours, `D days, HH:MM:SS` at 24 hours or more; it updates every second without reloading the page; it shows `00:00:00` at the closing instant and never a positive value after the server says closed. The countdown is **a display**: the note next to it says "The countdown shows the time remaining that the server reported when this page loaded. The server decides whether a ballot is accepted." When the countdown reaches zero the client reads operation 6 again; if the form is closed the screen shows the closed state, if the form is still open the countdown restarts from the new `remaining_ms`, and if the read fails the screen says "The countdown has reached zero. Reload to check whether voting is still open." The client never assumes the form closed without the server saying so, and never assumes it open.

**Casting a ballot.**
- The cast control is a list of the form's options with exactly one selectable (a radio group), and the "Cast ballot" button.
- It is shown only when: the phase is open, the form has at least one option, and the client remembers a completed voter sign-in.
- A voter with a completed sign-in but no option selected who presses the button is told "Choose one option first." The interface does not send a ballot naming no option or two options.
- The ballot carries exactly one `option_ref` from the options just read. If the person has a stale page and the form's options changed before it opened, the read before display refreshed them; after opening the options cannot change (FR-11).
- **After a successful cast (201):** the cast control is replaced by the confirmation (below) for this response. The countdown stays. The confirmation is not a stored state and is not shown again after leaving the page.
- **The confirmation.** "Your ballot was recorded." / "There is no receipt and no confirmation number. The system keeps no record you can use to check this ballot later, and a cast ballot cannot be changed." The confirmation also notes that the account can cast only one ballot on this form. It does **not** say the person "has voted" as a standing state.
- **The vote is one ballot per account per form.** The page does not show whether the account has already cast a ballot; there is no operation that exposes it. The cast section says, before the button: "You can cast one ballot on this voting form. This page cannot show whether this account has already cast one; if it has, the system will refuse a second ballot." The `already_voted` refusal is the only statement that a ballot was already recorded.

**The live-count panel (administrator, open phase only).**
- Shows the count from operation 7: each option's label and the number of recorded ballots naming it. It shows the phase from that response; if the response says the form is not open (`count: null`), the panel says "There is no live count because voting on this form is not open." — the request itself is not a refusal for that case (`docs/08-api.md` §4.7; specification gap G-9).
- A "Refresh" action reads operation 7 again. The panel says "These counts are read from the system when the panel loads or when you refresh them; they do not update by themselves."
- The panel is absent for a voter or a person not signed in.
- `not_administrator` → the panel is replaced by "The live count is only available to a signed-in administrator." with a link to S4. The client forgets the administrator memory.
- `form_not_found` → S10.

**The final-count panel (closed phase, any completed sign-in).**
- Shows operation 8's per-option counts with labels. It says "These are the system's counts of recorded ballots." It makes no claim of cryptographic verifiability (out of scope).
- `not_signed_in` → "Sign in to see the final count." with both sign-in links; the client forgets the voter memory.
- `final_count_not_available` (defensive; see §5.4) → "The final count is not available until voting on this form has stopped."
- `form_not_found` → S10.
- The panel is shown to an administrator too: a completed administrator sign-in is a completed sign-in for operation 8 (`docs/08-api.md` §4.8).

**Refusals on S2.**

| Refusal | When it reaches S2 | The interface response |
|---|---|---|
| `form_not_found` | Operation 6, 7, 8 or 13 for a form that does not exist (deleted while the page was open, or a stale link). | S10: "This voting form does not exist. It may have been deleted." For a cast attempt, add "No ballot was recorded." A link back to S1. |
| `not_signed_in` | Operation 13 (stale voter memory) or 8 (stale/absent sign-in). | Mail: "You are not signed in to an account. Sign in to cast a ballot." / "Sign in to see the final count." The client forgets the voter state and offers S3. |
| `form_not_open` | Operation 13 only under a backwards clock (the page said open, the server now says before opening). Defensive. | "Voting on this form has not opened yet. No ballot was cast." Re-read the form. |
| `form_closed` | Operation 13 when the form closed between the page read and the cast, or the closing time was moved earlier. | "Voting on this form has closed. No ballot was cast." Re-read the form; show the closed state. |
| `invalid_option` | Operation 13 only if the client sends no option or a foreign option — the interface does not do this. Defensive. | "The ballot was not accepted because the option was not one of this voting form's options. No ballot was recorded. Reload the form and try again." |
| `multiple_options` | Operation 13 only if the client sends more than one distinct option — the interface does not do this. Defensive. | "The ballot was not accepted because it named more than one option. No ballot was recorded." |
| `already_voted` | Operation 13 when the account already cast a ballot on this form (including a lost simultaneous attempt). | "This account has already cast a ballot on this voting form. Only one ballot per account is allowed on each voting form. No second ballot was recorded." No "voted" state is added to the page. |
| `not_administrator` | Operation 7 when the administrator memory is stale. | "The live count is only available to a signed-in administrator. Sign in as administrator." The client forgets the administrator state. |
| `final_count_not_available` | Operation 8 only under a backwards clock or a client bug. Defensive. | "The final count is not available until voting on this form has stopped. Check again after the closing time." |

**Faults and transport errors.** If operation 6 fails (network or `500 fault`), S10 says the form could not be loaded and offers retry. If operation 13 fails without a refusal (network/fault), the screen says: "The request did not complete. We cannot tell whether the ballot was recorded. If you try again, the system will refuse a second ballot when one was already recorded." This is safe because the single-ballot rule is enforced by the system; the message does not claim a result. If operation 7 or 8 fails, the count panel says the count could not be read and offers retry; the last number is not presented as current.

**Never shows.** The live count to a voter; any count before the form is closed to a voter; a "you have voted" or "already voted" state; a receipt or ballot reference; the full phone number; another account's data; a count history; the code.

---

### S3 — Voter sign-in

**Purpose.** Start a voter sign-in with the account's phone number, present the sign-in code by the configured route, complete the sign-in with the code. UC-8.

**Actor.** Voter.

**Operations called.** 2 — `POST /api/voter/sign-in/start` with `phone_number`. 3 — `POST /api/voter/sign-in/complete` with `code`.

**What it shows: the two steps.**

**Step 1 — the phone number.**
- Heading "Voter sign-in"; step text "Step 1: the phone number on your account".
- A labelled field "Phone number on your account", with the helper: "Type the number exactly as it was entered when your account was created. The system compares it exactly, including spaces and symbols." (exact-text matching, T-9; no format rule is invented, G-11).
- A "Start sign-in" button.
- The honesty note, next to this step (not in a footnote): "This step checks the sign-in code. It does not verify that the phone number belongs to you. Anyone who can see the screen can complete the step if the code is shown on the screen in this prototype." (§7.1.)
- A link: "Are you an administrator? Administrator sign-in."
- If the client remembers an administrator sign-in, a warning before starting: "You are signed in as administrator in this browser. Signing in as a voter will replace that sign-in."
- **Success (200):** the response carries `signed_in: false`, `subject: "account"`, `masked_phone`, and (simulated composition only) `sign_in_code`. The screen moves to step 2 and shows the masked phone. The client remembers "voter sign-in started".
- **Refusal `account_not_found`:** "No account has that exact phone number. Check the number and type it exactly as it was entered for your account." The typed number stays in the field.
- **Refusal `code_delivery_failed`:** "The sign-in code could not be delivered. The system has recorded the failure and the administrator can re-issue the code. Start the sign-in again; if it fails again, ask the administrator." The typed number stays; the screen offers "Start sign-in again" and the link to the administrator sign-in is not relevant to the voter; the screen explains the administrator path in words. The client does not claim a code exists.
- **Fault/offline:** "The request did not complete. Try again." The typed number stays.

**Step 2 — the code.**
- Heading "Step 2: the sign-in code"; "Signing in to the account with the phone number ending ••••42" using the response's `masked_phone` (the masked value exactly as the API returns it).
- **Simulated composition** (`sign_in_code` present): a box "Sign-in code: {code}" with the note: "This code is shown on the screen because delivery is simulated in this prototype. Anyone who can see this screen can complete this step." The code is displayed as the API returned it; it is never sent anywhere else.
- **Release composition** (`sign_in_code` absent): "A sign-in code has been sent as a text message to the phone number on the account. Enter it below." No code is displayed, and the client must not display one.
- The labelled code field; the "Complete sign-in" button; a "Start again" action that returns to step 1.
- The honesty note again, next to the code entry: "This checks the code; it does not prove that the phone number belongs to you."
- A note: "You stay signed in until you close the browser. There is no sign-out." (T-11.)
- **Success (200):** `signed_in: true, subject: "account"`. The client remembers the completed voter sign-in and the masked phone. The screen shows "You are signed in to the account ending ••••42." and a "Continue" action that returns to the voting form the person came from (or S1). The confirmation is a message, not a standing page.
- **Refusal `wrong_sign_in_code`:** "That sign-in code is not correct. If you have not started the sign-in in this browser, start it again." The code field is kept so a single character can be corrected. The client keeps the started state (the API says the sign-in stays started, so a correct code can still be presented, `docs/08-api.md` §4.3).
- **Refusal `code_delivery_failed`:** the same delivery-failure message as step 1: start the sign-in again; if it fails again, ask the administrator. The code field is shown but cannot succeed while the recorded failure stands; the screen says so plainly.
- **Fault/offline:** the request did not complete; try again; the typed code stays.

**Reload and lost memory.** If the client loses the started state (a reload without the remembered state, or a new tab), the screen shows step 1 again. Starting again creates a new sign-in and replaces the previous one; a code from the previous sign-in will not complete it. The screen says: "If you reload or open a new tab, you may need to start the sign-in again." The API has no operation to read a started sign-in (`docs/08-api.md` §5), so the interface cannot recover the step for the person.

**Never shows.** A code in the release composition; a code to anyone but the voter's own screen (simulated); the full phone number; a countdown or validity time for the code (none exists, ADR-010); a claim that the phone is verified; any administrator operation; a "resend code" button (the voter cannot re-issue; the administrator does, operation 4).

---

### S4 — Administrator sign-in

**Purpose.** Sign in as administrator. UC-1.

**Actor.** Administrator.

**Operations called.** 1 — `POST /api/administrator/sign-in` with `secret`.

**What it shows.** Heading "Administrator sign-in". A labelled secret field ("Administrator secret"); a "Sign in as administrator" button. Helper: "The administrator secret is set when the system is installed. There is no reset; if it is lost, the person who installed the system must set it again." (T-12.) A note: "Administrator sign-in and voter sign-in are separate. Signing in here replaces any sign-in in this browser." T-11: "You stay signed in until you close the browser. There is no sign-out." A link to S3.

**States.**
- **Success (200):** `signed_in: true, subject: "administrator"`. The client remembers the administrator sign-in; the screen shows "Signed in as administrator." and returns to the screen that asked for the sign-in (or S1). The administrator actions appear on S1 and the "Manage" links on S1.
- **Refusal `wrong_credentials`:** "That administrator secret is not correct. Nothing was signed in." The secret field is cleared for a fresh attempt (a secret that was wrong cannot be reused; clearing it is the one exception to keeping input, §7.6).
- **Fault/offline:** the request did not complete; try again; the entered secret is cleared.
- If the client remembers a voter sign-in, a warning before the attempt: "You are signed in to the account ending ••••42 in this browser. Signing in as administrator will replace that sign-in."
- If the client remembers an administrator sign-in, the screen does not ask again; it shows "You are signed in as administrator." with a link to S1.

**Never shows.** The secret; any account data; a name for the administrator (the system stores none); a "reset" or "forgot secret" control; a second-administrator control.

---

### S5 — Create a voting form

**Purpose.** Create a voting form with the details the design supplies: name, opening time, closing time and options. The requirements leave the creation details to design (FR-9; UC-2).

**Actor.** Administrator.

**Operations called.** 9 — `POST /api/voting-forms` with `name`, `opens_at`, `closes_at`, `options`.

**What it shows.**
- Heading "Create a voting form".
- **Name** (text, required). Helper: "The name is shown to voters. Names do not have to be unique."
- **Opening time** (a date-and-time field, required). Helper: "The voting form starts accepting ballots at this moment. It cannot be changed after creation."
- **Closing time** (a date-and-time field, required). Helper: "The countdown runs to this moment. A closing time in the past closes the form as soon as it is created. A closing time at or before the opening time means the form never opens. The closing time can be changed later while the form has not closed." This is a warning about a value the requirements do not refuse (`docs/08-api.md` §4.9; gap G-6), not a refusal.
- **Options** (zero or more text fields, in order). "Add an option" adds a field; each row has a label field, "Move up", "Move down" and "Remove". Helper: "The order is the order voters see. A voting form may be created with no options, but no ballot can be cast on it."
- The times are entered in the person's local time with the zone shown; the client sends the absolute instant as the API requires (`docs/08-api.md` §2.1). No format rule for the name or option labels is invented; the API's text limits are stated only if a value is too long (input error, not a refusal).
- "Create voting form" button; "Cancel and return to the voting forms" link.
- **Success (201):** the response is the created form in the operation-6 shape. The screen shows "Voting form created." with the name, the phase and the times, and links "View this voting form" (S2) and "Manage this voting form" (S6).
- **Refusal `not_administrator`:** "This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was created." The client forgets the administrator state; the screen offers S4 and returns here after a successful sign-in (the client can keep the return path).
- **Transport input error (400):** "The system did not accept one of the values. Check the name, the times and the option labels." The fields are kept. The API's `detail` is not shown as jargon.
- **Fault/offline after submitting:** "The request did not complete. We cannot tell whether the voting form was created. Check the voting forms list before trying again." The fields are kept.
- An empty options list is valid and is sent as an empty array; the created form then has no options and no ballot can be cast on it.

**Never shows.** A count; a description or instructions field (the model stores none); an "active" switch; any account data.

---

### S6 — Manage a voting form

**Purpose.** Change the form's options before it opens, change its closing time while it has not closed, and reach the delete screen. UC-3, UC-4 and UC-5.

**Actor.** Administrator.

**Operations called.** 6 — `GET /api/voting-forms/{form_ref}` to display the form; 10 — `PUT /api/voting-forms/{form_ref}/options`; 11 — `PUT /api/voting-forms/{form_ref}/closing-time`. The delete screen (S7) calls operation 12.

**What it shows.**
- Heading "Manage: {name}"; the phase, the opening time and the closing time, read-only.
- The note "The name and the opening time cannot be changed." (No operation changes them.)
- **Options region.** Before opening: an editable list of options (label fields with add/remove/move up/move down) and a "Save options" button. After opening but not closed: the saved options read-only and "Voting has started, so the options can no longer be changed." (FR-11). Closed: the saved options read-only and "The voting form has closed, so its options can no longer be changed." The screen knows the phase from its read; a page that has gone stale is corrected by the refusal.
- **Closing-time region.** While not closed: a date-and-time field pre-filled with the stored closing time, a "Save closing time" button, and the helper: "The countdown and the moment ballots stop being accepted both follow this closing time. A closing time in the past closes the form immediately. To close the form now, set a closing time that has already passed: the system's clock decides when the form closes. A closing time at or before the opening time means the form never opens." Closed: the closing time read-only and "The voting form has closed, so its closing time can no longer be changed." (FR-12, FR-22; the copy avoids claiming permanent closure, §2.3 T-17.)
- **Delete region:** a link "Delete this voting form…" (S7) and the note "A voting form that holds recorded ballots cannot be deleted."
- A "Refresh" action re-reads operation 6.
- **Success messages.** Save options: "Options changed." with the new list. Save closing time: "Closing time changed to {local time} ({zone}). Voting on this form is now {not yet open / open / closed}." If the new closing time is in the past or at/before the opening time, the message says which state follows ("The voting form is now closed." / "The voting form will never open because its closing time is not after its opening time."). The screen re-reads the form after the save and shows the phase from its own read.
- **Refusals.**

| Refusal | When it reaches S6 | The interface response |
|---|---|---|
| `not_administrator` | Any save or read when the administrator memory is stale. | "This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was changed." The client forgets the administrator state; offers S4. |
| `form_not_found` | The form was deleted while the page was open. | S10: "This voting form does not exist. It may have been deleted. Nothing was changed." |
| `form_closed` | The closing time passed before the save, or the form was already closed (price order: the change operations return `form_closed` before `options_frozen`, `docs/08-api.md` §4.10–4.11). | For options: "The voting form has closed, so its options cannot be changed. Nothing was changed." For the closing time: "The voting form has closed, so its closing time cannot be changed. Nothing was changed." Re-read the form; show the closed state; the edit controls are withdrawn. |
| `options_frozen` | The form opened before the options save. | "Voting has started, so the options can no longer be changed. Nothing was changed." The edited labels stay on screen but the save is withdrawn; a "Reload the saved options" action restores the read-only list. |

- **Fault/offline:** "The request did not complete. We cannot tell whether the change was saved. Reload the form to see its current state before trying again." The edited values stay.

**Never shows.** A count (the live count is on S2); a who-voted state; a full phone number; an account's data; a way to change the name or opening time; a "reopen" control; a claim that a closed form can never be reopened (T-17).

---

### S7 — Delete a voting form

**Purpose.** Confirm a deletion and state the protection on recorded ballots. UC-6.

**Actor.** Administrator.

**Operations called.** 6 — read the form (to show its name and phase, and to correct a stale link); 12 — `DELETE /api/voting-forms/{form_ref}`.

**What it shows.** Heading "Delete this voting form?"; the form name and phase; "This cannot be undone. If the voting form holds recorded ballots, it cannot be deleted and every recorded ballot remains recorded." A "Delete the voting form" button (the danger style) and a "Cancel" link back to S6.

**States.**
- **Success (200):** `deleted: true`. The screen shows "The voting form was deleted." and a link to S1.
- **Refusal `form_has_ballots`:** "This voting form holds recorded ballots, so it cannot be deleted. Recorded ballots are permanent, and nothing was deleted." A link back to the form and to S6.
- **Refusal `not_administrator`:** the administrator sign-in prompt; nothing deleted.
- **Refusal `form_not_found`:** S10 "This voting form does not exist. Nothing was deleted."
- **Fault/offline:** "The request did not complete. We cannot tell whether the voting form was deleted. Check the voting forms list before trying again."

**Never shows.** A ballot count or whether the form holds ballots (the screen does not know; the refusal is the only answer); account data; a full phone number.

---

### S8 — Create a voter account

**Purpose.** Create an account with a name and exactly one phone number. UC-7.

**Actor.** Administrator.

**Operations called.** 14 — `POST /api/accounts` with `name`, `phone_number`.

**What it shows.** Heading "Create a voter account". A **name** field (required; helper: "Names do not have to be unique"). A **phone number** field (required; helper: "Enter the number exactly as it should be stored. The voter must type it exactly the same way to sign in; the system compares it exactly. Each phone number belongs to exactly one account."). The note: "The system uses this number to deliver sign-in codes. It does not verify that the number belongs to the voter. One phone number belongs to one account, but the system cannot tell whether two accounts belong to the same person." (§7.1 and §2.3.) A "Create account" button.
- **Success (201):** the response is `{account: {name, masked_phone}}`. The screen shows "Account created: {name}" and "The phone number, shown masked, is {masked_phone}." The masked value is the only phone representation; the full number is never displayed after the request (the administrator typed it into the field; the field is cleared on success).
- **Refusal `phone_taken`:** "That phone number already belongs to another account. The account was not created. Enter a different phone number." The name is kept; the phone field is cleared (the taken number cannot be reused; §7.6).
- **Refusal `not_administrator`:** the administrator sign-in prompt; nothing created.
- **Transport input error (400):** "The system did not accept one of the values. Check the name and the phone number." The fields are kept.
- **Fault/offline:** "The request did not complete. We cannot tell whether the account was created. Check with the voter before trying again; if the account exists, the same phone number will be refused as already in use." (A retry with the same number is safe and informative.)

**Never shows.** The full phone number as a displayed value; the sign-in code; another account's data; an account list (there is no operation for one); a sign-in link to the new account.

---

### S9 — Re-issue a sign-in code

**Purpose.** After a delivery failure, re-issue the sign-in code for the account whose code did not arrive. UC-13.

**Actor.** Administrator.

**Operations called.** 4 — `POST /api/administrator/sign-in-codes/reissue` with `phone_number`.

**What it shows.**
- Heading "Re-issue a sign-in code".
- Explanation: "Use this when a voter says the sign-in code did not arrive. There is no list of failed sign-ins: enter the phone number of the account whose sign-in failed, exactly as it was entered when the account was created. The new code is not shown to you."
- A labelled phone-number field; a "Re-issue the sign-in code" button.
- A note about the two compositions: "At release, the new code is sent as a text message. In this prototype, delivery is simulated: if the voter does not see a code, ask them to start the sign-in again so a code appears on their screen." This wording is true in both compositions and does not claim the voter sees the re-issued code.
- **Success (200) with `delivery_state: "delivered"`:** "A new sign-in code was generated and delivered. At release it arrives as a text message; in this prototype, ask the voter to start the sign-in again if no code appears."
- **Success (200) with `delivery_state: "failed"`:** "The new sign-in code could not be delivered either. The failure is recorded and the request can be repeated. Nothing else changed." This is a successful operation with a failed delivery, not a refusal (`docs/08-api.md` §4.4; journal entry 024).
- **Transport-level errors (400)** — not refusal codes, and each has its own words:

| `detail` from the API | The interface response |
|---|---|
| `reissue_target_account_not_found` | "No account has that exact phone number. Check the number and type it exactly as it was entered when the account was created." |
| `reissue_target_not_found` | "That account has no failed sign-in waiting for a new code. The voter should start the sign-in again." |
| `reissue_target_ambiguous` | "That account has more than one failed sign-in and the system cannot tell which one is meant. Nothing was changed. Ask the voter to start the sign-in again so that only one failed sign-in remains." |
| `reissue_target_no_longer_started` | "That sign-in was completed or replaced before the code was re-issued. Nothing was changed." |
| any other input error | "The system did not accept the request. Check the phone number and try again." |

- **Refusal `not_administrator`:** the administrator sign-in prompt; no code generated.
- **Fault/offline:** "The request did not complete. We cannot tell whether the code was re-issued. Reload the page before trying again." (A repeat re-issue is allowed while a failed sign-in exists; the words do not claim it failed.)

**The honest limits of this screen.** The administrator must know the voter's phone number: there is no account list and no failed-sign-in list (`docs/08-api.md` §5; ADR-011 amendment). If an account has two failed sign-ins, the system cannot choose between them and the request is refused with the ambiguity message; the administrator cannot resolve which is which through the interface. The code is never shown to the administrator.

**Never shows.** The sign-in code; the full phone number; a list of failed sign-ins (no operation); a list of accounts (no operation); a success claim when the delivery failed.

---

### S10 — Problem page

**Purpose.** One page for the cases where a screen's subject is missing or the system cannot be reached, so no screen is left blank and no failure is dressed up as a refusal.

**Actor.** Anyone.

**Operations called.** None. It reports the result of the operation that failed.

**What it shows.**
- A heading naming the case: "Voting form not found", "Page not found", or "The system could not answer".
- A short reason in plain words:
  - missing voting form (operation 6 or any form operation returned `form_not_found`): "This voting form does not exist. It may have been deleted." If it was a cast, "No ballot was recorded." If it was a change or delete, "Nothing was changed."
  - unknown page (a client route that does not exist): "That page does not exist."
  - server fault (`{error:{kind:"fault"}}`, HTTP 500): "The system hit an unexpected error. We cannot tell whether the action was applied. Reload the page or go back to the voting forms list before trying again."
  - network failure: "The system could not be reached. Check the connection and try again."
- A "Try again" action where retrying is safe (a read), a "Voting forms" link, and a note that nothing is claimed about the outcome where the client cannot know it.

**Never shows.** A guess at what happened; a claim that nothing changed after a fault (the client cannot know); a raw error code or stack; account data.

---

## 5. The voter's path, end to end

Each step names the screen, the operation and the words that matter; the branches are the refusals the person can actually meet.

1. **Open the system.** The voter opens the browser client; **S1** loads and calls operation 5. The page shows the voting forms with their phases. If the list fails to load, S1 shows the retry; if the server cannot be reached, S10 says so.
2. **Choose a voting form.** The voter selects one; **S2** calls operation 6 and shows the form's name, phase, times and options.
   - **Not open:** the screen says "Voting on this form has not opened yet", shows the opening time and closing time, and shows no countdown value.
   - **Open:** the screen shows the countdown and the options.
   - **Closed:** the screen says "Voting on this form has closed" and shows the final count if the client remembers a completed sign-in, or a sign-in prompt if it does not.
3. **Sign in (if needed).** On an open form without a remembered voter sign-in, the screen says "Sign in to cast a ballot" and links to **S3**, remembering the form to return to.
   1. **S3 step 1** calls operation 2 with the account's phone number.
      - `account_not_found`: "No account has that exact phone number…" — the voter corrects the number.
      - `code_delivery_failed`: "The sign-in code could not be delivered… Start the sign-in again; if it fails again, ask the administrator." The voter may start again, or ask the administrator to use **S9** (operation 4); in the simulated prototype, starting again puts a new code on the screen; at release, the administrator's re-issue sends a text message.
      - Success: the screen moves to step 2 and shows the masked phone; the code appears on the screen only in the simulated composition, with the words "This code is shown on the screen because delivery is simulated in this prototype. Anyone who can see this screen can complete this step."
   2. **S3 step 2** calls operation 3 with the code.
      - `wrong_sign_in_code`: "That sign-in code is not correct. If you have not started the sign-in in this browser, start it again." The voter retries or starts again.
      - `code_delivery_failed`: the same delivery-failure message; the voter starts again or asks the administrator.
      - Success: "You are signed in to the account ending ••••42." The voter continues to **S2**.
4. **Choose one option and cast.** On **S2** the voter selects exactly one option and presses "Cast ballot"; the screen calls operation 13 with that one option reference.
   - Success (201): the cast control is replaced by **"Your ballot was recorded."** and the no-receipt statement: "There is no receipt and no confirmation number. The system keeps no record you can use to check this ballot later, and a cast ballot cannot be changed." The countdown stays. The voter has now seen that the ballot was recorded — that is the confirmation the system gives, and it is all it gives.
   - `already_voted`: "This account has already cast a ballot on this voting form. Only one ballot per account is allowed on each voting form. No second ballot was recorded." The page does not add a "voted" marker; the refusal is the only statement.
   - `not_signed_in`: the voter's remembered sign-in was stale; the screen offers **S3** again.
   - `form_closed`: the form closed before the cast; the screen says "Voting on this form has closed. No ballot was cast." and re-reads to show the closed state.
   - `form_not_found`: the form was deleted; **S10** says so and that no ballot was recorded.
   - `form_not_open`, `invalid_option`, `multiple_options`: defensive messages (§4.2); the interface does not normally produce these.
   - Fault/offline: "The request did not complete. We cannot tell whether the ballot was recorded. If you try again, the system will refuse a second ballot when one was already recorded." (A safe retry: the single-ballot rule decides.)
5. **After voting.** The voter may stay and watch the countdown, or leave. The page never shows a "you have voted" state; if the account has already voted, only the `already_voted` refusal says so. There is no receipt, no ballot reference and no history.
6. **After the form closes.** On **S2**, the closed state shows "Voting on this form has closed." A completed sign-in (voter or administrator) sees the final count from operation 8; a person without one sees "Sign in to see the final count." The count is the per-option count of recorded ballots; no claim of independent verification is made.

**The voter's honest limits.** The phone number is not verified; in the simulated composition the code is on the screen, so anyone who can see the screen can complete the sign-in. The countdown is a display. A cast ballot cannot be changed and there is no receipt. The page cannot show whether the account has already voted.

---

## 6. The administrator's path, end to end

1. **Sign in.** The administrator opens **S4** and calls operation 1 with the secret.
   - `wrong_credentials`: "That administrator secret is not correct. Nothing was signed in." The field is cleared; the administrator tries again.
   - Success: "Signed in as administrator." The client remembers it; the administrator actions appear on **S1**.
2. **See the forms.** **S1** calls operation 5 and lists the voting forms with their phases. The administrator's shortcuts are shown.
3. **Create a voting form.** **S5** calls operation 9 with the name, opening time, closing time and options.
   - Success: "Voting form created." with links to **S2** and **S6**.
   - `not_administrator`: the sign-in prompt; nothing created.
   - Input error or fault: the values are kept and the screen says what to check or that the outcome is unknown.
4. **Set the form up before it opens.** **S6** calls operation 6 and shows the phase and the two editable regions. Before the opening time:
   - options are edited and saved with operation 10; success "Options changed.";
   - the closing time is set with operation 11; success states the new time and phase.
   - `options_frozen` if the form opened before the options save: "Voting has started, so the options can no longer be changed. Nothing was changed."
   - `form_closed` on either save: "The voting form has closed, so … cannot be changed. Nothing was changed."
   - `not_administrator`: the sign-in prompt; nothing changed.
5. **Watch while it is open.** The administrator opens **S2**; while the form is open and the client remembers an administrator sign-in, the live-count panel calls operation 7. The panel shows the per-option counts and the "Refresh" action; it does not update by itself. If the response says `count: null` the panel says there is no live count while the form is not open. `not_administrator` puts the sign-in prompt in the panel.
6. **Close the form.** In **S6**, the administrator sets the closing time to a time that has already passed (operation 11). The response returns the form with `phase: "closed"`, and the screen shows "Closing time changed to … Voting on this form is now closed." The form stops accepting ballots with no further action. (Letting the closing time arrive does the same; the interface never claims a separate "close" operation.)
   - `form_closed` if the form had already closed: the screen says the closing time cannot be changed and shows the closed state.
   - `not_administrator`, `form_not_found`: the sign-in prompt or S10.
7. **See the final count.** On **S2** for the closed form, a completed sign-in (the administrator's counts) reads operation 8 and shows the final per-option counts.
8. **Delete if needed.** **S7** calls operation 12 after reading the form with operation 6.
   - Success: "The voting form was deleted." link to S1.
   - `form_has_ballots`: "This voting form holds recorded ballots, so it cannot be deleted. Recorded ballots are permanent. Nothing was deleted."
   - `not_administrator`, `form_not_found`: the sign-in prompt or S10.
9. **Side tasks.**
   - **S8** creates a voter account with operation 14: success shows the name and the **masked** phone; `phone_taken` says the number is already used; `not_administrator` prompts the sign-in.
   - **S9** re-issues a code with operation 4 after a voter reports a failed delivery: success reports `delivered`; a failed re-delivery reports `delivery_state: "failed"` honestly; the four target errors say which case occurred; `not_administrator` prompts the sign-in. The administrator must type the exact phone number; there is no list of failed sign-ins and the code is never shown to the administrator.

**The administrator's honest limits.** One administrator secret, no reset; one sign-in per browser, so signing in as an administrator replaces a voter sign-in in that browser; no account list and no failed-sign-in list; a form holding recorded ballots can never be deleted; the live count is administrator-only; a closed form cannot be changed; the countdown and the closing instant are the server's.

---

## 7. The honesty the interface must carry

These are requirements, not niceties. Each has a place on the screen, exact words, and a rule for what must never be said. The message table in §7.7 is the only source of interface wording; the client implementer must not invent messages.

### 7.1 The phone number is not verified — at the code entry

**Where.** On **S3**, both steps: the phone step (before the person types the number) and the code step (next to the code field). Not in a footnote, not only in a footer.

**The words (both compositions).** "This step checks the sign-in code. It does not verify that the phone number belongs to you."

**The simulated composition adds, next to the code itself:** "This code is shown on the screen because delivery is simulated in this prototype. Anyone who can see this screen can complete this step."

**The release composition says:** "A sign-in code has been sent as a text message to the phone number on the account." It does not call the phone verified.

**What must never be said.** "Phone verified", "we confirmed your number", "your number is safe", "ownership proven", "2FA", "second factor". The step is called the sign-in code check, never phone verification. The interface must not imply the code reached a handset when it is displayed on the screen.

**Audit set (TST-28).** Every message in this section, every S3 message in §7.7, and the footer line "the phone number is not verified" are in the set the message audit reads. The audit checks the words, not the word "verified" alone: the phrase "does not verify" is the required negative, not a claim.

### 7.2 No "already voted" state

The system can tell that an account has cast a ballot (the server keeps the FR-36 record), but **no operation exposes it** (`docs/08-api.md` §5; `docs/04-architecture.md` §6). The interface therefore:

- shows no "you have voted" badge, tick, disabled cast button or remembered state anywhere;
- shows the confirmation only for the response that recorded the ballot; if the person leaves or reloads, the form is shown normally, with no marker;
- states before the cast: "You can cast one ballot on this voting form. This page cannot show whether this account has already cast one; if it has, the system will refuse a second ballot.";
- shows the `already_voted` refusal when the server returns it, and adds no state of its own.

The client must not store a "voted" flag, in memory, in the browser session, or anywhere else. The refusal is the only way the interface can say a ballot was already recorded.

### 7.3 The countdown is a display; the server decides

**Where.** On **S2**, next to the countdown: "The countdown shows the time remaining that the server reported when this page loaded. The server decides whether a ballot is accepted."

**The rules.**
- The countdown starts from the `remaining_ms` in the operation-6 response and ticks locally, once a second, without reloading the page.
- At the closing instant it reads zero and the client reads operation 6 again. If the form is closed, the screen shows the closed state; if the closing time moved, the countdown restarts from the new `remaining_ms`; if the read fails, the screen says "The countdown has reached zero. Reload to check whether voting is still open." — it does not claim either state.
- The client never shows a positive remaining time after the server says closed, and never shows a countdown value before the opening time.
- If a cast is refused `form_closed`, the message says no ballot was cast and the screen re-reads the form; the countdown is not evidence and is not treated as one.

**What must never be said.** "The countdown closes the form", "voting ends when the on-screen countdown reaches zero". The server's instant decides.

### 7.4 There is no receipt after casting

**Where.** On **S2**, in the confirmation that replaces the cast control after a successful operation 13. The words:

> "Your ballot was recorded."
>
> "There is no receipt and no confirmation number. The system keeps no record you can use to check this ballot later, and a cast ballot cannot be changed."

**The rules.** No receipt, no confirmation number, no ballot reference, no "save this", no print or screenshot suggestion, no way to look the ballot up later. The final count later is a count of recorded ballots, not a check of the person's ballot. The interface never claims the person can verify the count cryptographically (out of scope, `docs/01-requirements.md` §4.3). The no-receipt statement is also in the footer summary so a person who leaves without reading the confirmation has seen it once.

### 7.5 `T-2` and `T-17` and the other accepted limitations

The interface does not recite the limitations, but it must not contradict them (§2.3). In particular:

- **`T-2` (the raw database file).** The interface makes no absolute unlinkability claim. The strongest statement it may use is about the records: "The ballot is recorded without your account being recorded on it." It must not say that no one can ever connect a ballot to an account, and it must not extend the claim to a copy of the database file.
- **`T-17` (a backwards clock can reopen a closed form).** The interface says "Voting on this form has closed. No ballot can be cast now." It does not say "cannot ever be reopened" and does not promise permanent closure. The administrator screen says "The system refuses changes to a closed voting form." — the operation's behaviour — not "the form can never be reopened".
- **`T-4` (the live count and observation).** The interface makes no anonymity claim about the live count; it is the administrator's per-option count, nothing more.
- **`T-11` (no sign-out, no expiry).** The sign-in screens say "You stay signed in until you close the browser. There is no sign-out." No screen shows a sign-out control.
- **`T-12` (the administrator secret has no reset).** S4 says so in plain words. There is no reset link.

### 7.6 The rules for every message

1. **Placement.** A message appears next to the control or the region that caused it; a page-level case goes to S10. It is never only at the top of the page.
2. **Focus.** A refusal takes focus, so a person using the keyboard or a screen reader hears it; a success is announced politely.
3. **Content.** Every message says what happened, what did **not** happen, and what the person can do next. It never claims the server did something it did not return.
4. **Input.** The person's valid input is kept. The two exceptions, each stated: the administrator secret is cleared after `wrong_credentials` (a wrong secret is not reusable and should not stay on the screen), and the phone field is cleared after `phone_taken` (the taken number cannot be reused). Every other refusal keeps the input.
5. **No raw codes.** The refusal code is not shown as jargon to the person; the message is the interface. The client may log the code for the verification group but the person never sees it.
6. **No claim of success from a fault.** A network or server fault says the outcome is unknown, unless the operation is a read, where it says the read failed.

### 7.7 The complete message table

The codes are the delivered API's (`docs/08-api.md` §2.3); the messages are the interface's only wording for them. "Reach" says whether the interface can produce the case normally (see §10.2 for the unreachable ones).

| Code | Screen and case | The message the interface shows | Reach |
|---|---|---|---|
| `not_administrator` | Any administrator operation whose client memory is stale; S2 live count | "This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was changed." For the live count: "The live count is only available to a signed-in administrator. Sign in as administrator." | Reachable (stale memory or another tab replaced the sign-in) |
| `wrong_credentials` | S4 | "That administrator secret is not correct. Nothing was signed in." | Reachable |
| `not_signed_in` | S2 cast; S2 final count | Cast: "You are not signed in to an account. Sign in to cast a ballot." Final count: "Sign in to see the final count." | Reachable (stale memory) |
| `wrong_sign_in_code` | S3 code step | "That sign-in code is not correct. If you have not started the sign-in in this browser, start it again." | Reachable |
| `code_delivery_failed` | S3 (start or complete) | "The sign-in code could not be delivered. The system has recorded the failure and the administrator can re-issue the code. Start the sign-in again; if it fails again, ask the administrator." | Reachable (release; and the failing-delivery composition) |
| `account_not_found` | S3 phone step | "No account has that exact phone number. Check the number and type it exactly as it was entered for your account." | Reachable |
| `form_not_found` | S2, S6, S7; any form operation | S10: "This voting form does not exist. It may have been deleted. Nothing was changed." For a cast: add "No ballot was recorded." | Reachable (deleted form, stale link) |
| `form_not_open` | S2 cast | "Voting on this form has not opened yet. No ballot was cast." | Unreachable in normal operation (§10.2) |
| `form_closed` | S2 cast; S6 options; S6 closing time | Cast: "Voting on this form has closed. No ballot was cast." Options: "The voting form has closed, so its options can no longer be changed. Nothing was changed." Closing time: "The voting form has closed, so its closing time can no longer be changed. Nothing was changed." | Reachable |
| `invalid_option` | S2 cast | "The ballot was not accepted because the option was not one of this voting form's options. No ballot was recorded. Reload the form and try again." | Unreachable through the interface (§10.2) |
| `multiple_options` | S2 cast | "The ballot was not accepted because it named more than one option. No ballot was recorded." | Unreachable through the interface (§10.2) |
| `already_voted` | S2 cast | "This account has already cast a ballot on this voting form. Only one ballot per account is allowed on each voting form. No second ballot was recorded." | Reachable |
| `form_has_ballots` | S7 delete | "This voting form holds recorded ballots, so it cannot be deleted. Recorded ballots are permanent, and nothing was deleted." | Reachable |
| `options_frozen` | S6 options | "Voting has started, so the options can no longer be changed. Nothing was changed." | Reachable (a page opened before the opening time, then saved after it) |
| `phone_taken` | S8 | "That phone number already belongs to another account. The account was not created. Enter a different phone number." | Reachable |
| `final_count_not_available` | S2 final count | "The final count is not available until voting on this form has stopped. Check again after the closing time." | Unreachable in normal operation (§10.2) |
| transport error `reissue_target_account_not_found` | S9 | "No account has that exact phone number. Check the number and type it exactly as it was entered when the account was created." | Reachable |
| transport error `reissue_target_not_found` | S9 | "That account has no failed sign-in waiting for a new code. The voter should start the sign-in again." | Reachable |
| transport error `reissue_target_ambiguous` | S9 | "That account has more than one failed sign-in and the system cannot tell which one is meant. Nothing was changed. Ask the voter to start the sign-in again so that only one failed sign-in remains." | Reachable |
| transport error `reissue_target_no_longer_started` | S9 | "That sign-in was completed or replaced before the code was re-issued. Nothing was changed." | Reachable |
| transport input error (400) | Any screen that sends a form | "The system did not accept one of the values. Check the fields and try again." | Rare; the client validates first |
| fault (500) | Any screen | "The system hit an unexpected error. We cannot tell whether the action was applied. Reload the page or go back to the voting forms list before trying again." | Reachable |
| network failure | Any screen | "The system could not be reached. Check the connection and try again." | Reachable |
| unknown page | The client's own routing | S10: "That page does not exist." | Reachable (a typed URL) |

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
| Account created | "Account created: {name}. The phone number, shown masked, is {masked_phone}." |
| Code re-issued, delivered | "A new sign-in code was generated and delivered." |
| Code re-issued, delivery failed | "The new sign-in code could not be delivered either. The failure is recorded and the request can be repeated. Nothing else changed." |
| Counts read (live) | "These counts are read from the system when the panel loads or when you refresh them; they do not update by themselves." |
| Final count | "These are the system's counts of recorded ballots." |

---

## 8. Accessibility measurement

### 8.1 What is measured, against what, and what a status means

**Standard.** WCAG 2.1 Level AA (the Level A criteria and the Level AA criteria that AA conformance requires).

**What is measured.** The **design specification** in this document, because the interface does not exist yet. That is the honest object of measurement in this round: the design's palette, text rules, wording, control rules and interaction rules. It is not a measurement of a delivered client.

**Statuses.**
- **Pass** — the design settles the check with evidence that can be produced now (a computed contrast ratio, or a design rule whose object is the design's own text or colours).
- **Partial** — the design meets part of the check and the part it does not meet is stated.
- **Fail** — the check is not attempted by the design, **or** it cannot be verified because no built interface exists. Per the project's evidence rule, an unverified check is a fail, not a blank (`process/prompts/dg-ux.md`; the contract's evidence standard).

**No conformance claim.** This section reports what the design does and does not meet. It does not say the interface "meets WCAG", and no screen may say so (`docs/01-requirements.md` §4.3; C-2). The client round will convert the unverified fails into measured pass/partial/fail with the delivered interface as evidence.

### 8.2 The design tokens the measurement uses

**Colours** (design values; the client uses these exact values):

| Token | Value | Used for |
|---|---|---|
| Page background | `#FFFFFF` | every page |
| Body text | `#1A1D21` | body, headings, control labels |
| Secondary text | `#3F464E` | helper text and read-only values |
| Meta text | `#5B6472` | the least-emphasis text that still carries meaning |
| Link | `#0B5FA5` | links, underlined at rest |
| Primary button | `#0B5FA5` background, `#FFFFFF` text | the main action |
| Danger button | `#A32A1E` background, `#FFFFFF` text | delete |
| Error text / error panel | `#A32A1E` on `#FDECEA` | refusals |
| Success text / panel | `#1B5E20` on `#E8F5E9` | confirmations |
| Warning text / panel | `#7A4F01` on `#FFF4D6` | warnings |
| Panel | `#F5F7F9` | grouped content and the count panels |
| Note panel | `#EEF4FB` | the honesty notes |
| Control border | `#6B7480` | the visible boundary of every input and button |
| Focus ring | `#0B5FA5` | the visible focus indicator; a white inner ring on the blue and red buttons |

**Type.** Body text 16px; small text 14px; no text smaller than 14px; headings proportionally larger; the countdown is the largest text on S2 (at least 32px). Text sizes are in relative units so the browser's text-size setting and zoom work.

**Controls and focus.** Buttons and inputs are at least 44px high; the option rows are large enough to click as a whole; every focusable control shows a visible focus ring of at least 3:1 against what it sits on (the computed values are in §8.3); there is a skip link; no control is hover-only; no control uses colour as the only signal.

**Layout.** A single column, desktop-first, with a readable maximum line length; the layout is designed for a desktop browser and does **not** claim a mobile layout (§9).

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
| `#5B6472` on `#FFFFFF` | meta text | **5.98:1** | 4.5 | Pass |
| `#0B5FA5` on `#FFFFFF` | links | **6.57:1** | 4.5 | Pass |
| `#FFFFFF` on `#0B5FA5` | primary button text | **6.57:1** | 4.5 | Pass |
| `#FFFFFF` on `#A32A1E` | danger button text | **7.22:1** | 4.5 | Pass |
| `#A32A1E` on `#FFFFFF` | error text | **7.22:1** | 4.5 | Pass |
| `#A32A1E` on `#FDECEA` | error on its panel | **6.32:1** | 4.5 | Pass |
| `#1B5E20` on `#E8F5E9` | success on its panel | **7.00:1** | 4.5 | Pass |
| `#7A4F01` on `#FFF4D6` | warning on its panel | **6.50:1** | 4.5 | Pass |
| `#1A1D21` on `#F5F7F9` | body on a panel | **15.75:1** | 4.5 | Pass |
| `#5B6472` on `#F5F7F9` | meta on a panel | **5.57:1** | 4.5 | Pass |
| `#0B5FA5` on `#F5F7F9` | link on a panel | **6.12:1** | 4.5 | Pass |
| `#0B5FA5` on `#FDECEA` | link on an error panel | **5.75:1** | 4.5 | Pass |
| `#0B5FA5` on `#EEF4FB` | link on a note panel | **5.94:1** | 4.5 | Pass |
| `#1A1D21` on `#EEF4FB` | body on a note panel | **15.28:1** | 4.5 | Pass |
| `#6B7480` on `#FFFFFF` | control boundary | **4.74:1** | 3.0 | Pass |
| `#0B5FA5` on `#FFFFFF` | focus ring | **6.57:1** | 3.0 | Pass |
| `#FFFFFF` on `#0B5FA5` | inner focus ring, primary | **6.57:1** | 3.0 | Pass |
| `#FFFFFF` on `#A32A1E` | inner focus ring, danger | **7.22:1** | 3.0 | Pass |

**Result.** Every text pair the design uses meets 4.5:1; every non-text boundary and focus ring meets 3:1. The measurement produces **no contrast failure**; the contrast is the one part of the accessibility measurement that can be fully computed in this round.

### 8.4 The measurement table

One row per named check. "Evidence" is what can be produced in this round; where no built interface exists, the evidence is that absence, and the status is fail. The last column is what the client round must measure.

| # | Check | WCAG 2.1 clause | Evidence now | Status | The client round must measure |
|---|---|---|---|---|---|
| A1 | Text contrast | 1.4.3 Contrast (Minimum), AA | §8.3: every text pair ≥ 4.5:1; the lowest is 5.57:1 | **Pass (computed)** | Recompute from the delivered colours; measure rendered text |
| A2 | Large-text contrast (the countdown) | 1.4.3, AA | 16.91:1 against the page in §8.3 | **Pass (computed)** | Recompute against the delivered page |
| A3 | Non-text contrast: control boundaries and focus ring | 1.4.11, AA | §8.3: boundaries 4.74:1; focus ring 6.57:1 on the page, 6.57:1/7.22:1 inner on buttons | **Pass (computed)** | Measure every control boundary and focus indicator in the built client |
| A4 | Colour is not the only means of information | 1.4.1, A | Every phase, refusal and success also has text; §7.7 | **Pass (design)** | Inspect the delivered screens for any colour-only cue |
| A5 | Instructions do not rely on shape, size or position | 1.3.3, A | §4 and §7.7 name the control and the value in words | **Pass (design)** | Read every instruction in the built client |
| A6 | Link purpose | 2.4.4, A | Every link has descriptive text in §4 (§3.1, §4.9) | **Pass (design)** | Audit every link's accessible name |
| A7 | No non-text content (images, icons) | 1.1.1, A | The design contains no images or icons; all cues are text | **Pass (design)** | Confirm the client adds none without a text alternative |
| A8 | No images of text | 1.4.5, AA | The design contains none | **Pass (design)** | Confirm none is added |
| A9 | No time-based media | 1.2.1–1.2.5, A/AA | None designed | **Pass (design)** | Confirm none is added |
| A10 | No audio | 1.4.2, A | None designed | **Pass (design)** | Confirm none is added |
| A11 | No flashing | 2.3.1, A | No animation or flashing is designed | **Pass (design)** | Confirm no animation was added |
| A12 | Auto-updating countdown can be paused, stopped or hidden | 2.2.2, A | The countdown updates every second and has no pause; it is essential to the countdown requirement (FR-16) | **Partial** — the essential-content exception is claimed; no pause is designed | Decide whether the exception is accepted; if not, add a way to freeze the display without changing the phase |
| A13 | Error prevention | 3.3.4, AA | Casting has a review step; deletion has a confirmation page; a ballot is permanent and cannot be undone | **Partial** — the review and confirm steps exist; no reversal is possible by design | Record the review/confirm steps and the permanence |
| A14 | Text can be resized | 1.4.4, AA | The design specifies relative text sizes and no fixed heights; resize is unverified | **Fail (not verified)** — no built interface exists in this round | Set the browser text to 200%; record clipping or overlap |
| A15 | Text spacing | 1.4.12, AA | Relative sizes and no fixed line boxes specified; unverified | **Fail (not verified)** | Apply the text-spacing overrides; record clipping |
| A16 | Reflow | 1.4.10, AA | **Not attempted** — desktop-first; a mobile layout is out of scope | **Fail (not attempted)** | Record the failure; do not claim a reflow design |
| A17 | Multiple ways to find the pages | 2.4.5, AA | **Not attempted** — no search, sitemap or second route; the list is the only way to a form | **Fail (not attempted)** | Record the failure |
| A18 | Keyboard operability | 2.1.1, A | The design uses native controls and no pointer-only action; unverified | **Fail (not verified)** | Complete every task with the keyboard alone |
| A19 | No keyboard trap | 2.1.2, A | No modal dialogs are designed; unverified | **Fail (not verified)** | Tab through every screen and state |
| A20 | Focus order | 2.4.3, A | Document order specified; unverified | **Fail (not verified)** | Tab through each flow; record the order |
| A21 | Focus visible | 2.4.7, AA | A focus ring is specified with computed contrast (§8.3); its rendered visibility is unverified | **Fail (not verified)** | Measure the focus ring on every control and surface |
| A22 | Bypass blocks (skip link) | 2.4.1, A | A skip link is specified as the first focusable element; unverified | **Fail (not verified)** | Confirm the skip link works on every screen |
| A23 | Page titles | 2.4.2, A | Titles are specified per screen; unverified | **Fail (not verified)** | Read every delivered page title |
| A24 | Headings and labels | 2.4.6, AA | Descriptive headings and labels are specified; unverified | **Fail (not verified)** | Audit the delivered headings and labels |
| A25 | Information and relationships | 1.3.1, A | Structure is specified; unverified | **Fail (not verified)** | Inspect the delivered structure and associations |
| A26 | Meaningful sequence | 1.3.2, A | Document order is specified; unverified | **Fail (not verified)** | Read each page in document order |
| A27 | Error identification | 3.3.1, A | Messages are specified; their rendered association is unverified | **Fail (not verified)** | Provoke each refusal; measure position, focus and input kept |
| A28 | Labels or instructions | 3.3.2, A | Every field has a visible label in the design; unverified | **Fail (not verified)** | Audit every field in the client |
| A29 | Error suggestion | 3.3.3, AA | Every message states what to do next; unverified | **Fail (not verified)** | Audit every message |
| A30 | Name, role, value | 4.1.2, A | Native controls specified; unverified | **Fail (not verified)** | Inspect the accessibility tree |
| A31 | Status messages | 4.1.3, AA | Refusals are announced as alerts and successes politely; unverified | **Fail (not verified)** | Force each message; observe the announcement |
| A32 | Language of the page | 3.1.1, A | The page is in English; the delivered declaration is unverified | **Fail (not verified)** | Inspect the delivered language declaration |
| A33 | Identify input purpose | 1.3.5, AA | Fields are labelled and their purpose is stated; unverified | **Fail (not verified)** | Inspect the delivered fields |

### 8.5 The counts, and the failures

**33 checks: 11 pass, 2 partial, 20 fail.**

- **Pass (11):** A1, A2, A3 (computed); A4–A11 (design-level facts: no images, no media, no flashing, text as the cue, link text, instructions in words).
- **Partial (2):** A12 (the countdown has no pause; the essential-content exception is claimed), A13 (review and confirmation exist; no reversal by design).
- **Fail (20):** A14, A15 and A18–A33 (18 checks that need the built interface and cannot be verified in this round) and A16, A17 (2 checks the design does not attempt).

**Every failure, stated.**
- **18 checks fail because the interface does not exist in this round.** The design specifies the behaviour (labels, focus, keyboard, resize, structure, messages), but a specification is not evidence of the delivered interface. The project's evidence rule says an unverified check is a fail, and this measurement follows it. The client round must measure each one; if any cannot be measured there, it stays a fail.
- **2 checks fail because the design does not attempt them.** A16 Reflow: a mobile layout is out of scope by the customer's decision, so the desktop layout is not a reflow design. A17 Multiple ways: the interface has no search, sitemap or second route to a voting form; a person who cannot use the list has no other route. Both are consequences of the fixed scope, recorded rather than dressed up.
- **No contrast failure.** All text pairs pass 4.5:1 and all component boundaries and focus rings pass 3:1 (§8.3). That is the only part of the measurement that is complete.

### 8.6 What the client round must measure

The client round must take the 20 fails and turn each into a measured pass, partial or fail against the delivered interface: the 200% text check, the text-spacing check, the keyboard walkthrough, the keyboard-trap check, the focus order and focus visibility checks, the skip link, page titles, headings and labels, structure, sequence, error identification, field labels, error suggestions, name/role/value, status announcements, the page language, and input purposes. It must also re-run the contrast computation from the delivered colours and compare it with §8.3; a difference is a finding against the client or against this document. It must record the failures it still finds, not only the passes.

---

## 9. What the interface deliberately does not do

Plain language, so that no one is surprised by an absence.

- **It is not designed for a phone.** The layout is desktop-first; the customer put a mobile layout out of scope. It may still reflow on a narrow window, but it does not claim a phone design.
- **It has no dark mode, no themes, no animations and no sounds.** Selecting a voting form is text and clicks.
- **It is English only.** There is no localisation and no second language.
- **It has no sign-out.** A sign-in lasts until the browser session ends; the sign-in screens say so.
- **It cannot create, change or delete an account, reset an administrator secret, or sign up a voter.** Only an administrator creates accounts; there is no self-registration.
- **It does not show whether an account has already voted.** No operation exposes that; the `already_voted` refusal is the only statement, and the page never shows a "voted" marker.
- **It does not give a receipt, a confirmation number, a ballot reference, a print-out or a history of votes.** A cast ballot cannot be changed or checked later.
- **It does not prove the final count is correct.** The count is the system's own count of recorded ballots; there is no cryptographic verification.
- **It does not show the live count to a voter, and it does not show any count before the final count after closing.**
- **It does not list accounts, failed sign-ins or who voted.** The administrator re-issues a code by typing the account's exact phone number; there is no account list and no failed-sign-in list.
- **It does not show a full phone number, or a voter's sign-in code to the administrator.** Only masked phone numbers appear.
- **It does not refresh counts by itself.** The live count is a snapshot read when the panel loads or when the administrator refreshes it; the countdown is the only thing that updates on its own.
- **It does not close a form with a "close" button.** The closing time decides; the administrator may change the closing time to a time that has passed, and the system's clock closes the form.
- **It does not let anyone change a ballot, delete a ballot, reopen a closed form, or delete a form that holds recorded ballots.**
- **It does not send text messages.** The server does, at release; until release the delivery is simulated and the code is shown on the screen.
- **It does not claim the phone is verified or that one person has one vote.** The sign-in step checks the code; one account has one ballot on a form, and one phone number belongs to one account.
- **It does not remember a vote after a reload.** The confirmation is shown when the server says the ballot was recorded; it is not stored.
- **It does not expose raw error codes, server internals, test controls or settings.** The messages are human words; the codes are for the system and the tests.
- **It does not make an accessibility conformance claim.** It has been measured against named checks, and the measurement is reported with its failures.

---

## 10. What the client round must do, and what this design found

### 10.1 The client implementer's obligations

1. **Build exactly the ten screens** in §3.1 and §4, with the states of §3.3 and the phase states of S2 and S6.
2. **Call only the fourteen documented operations** (`docs/08-api.md` §3), with the documented request shapes. Do not add an operation; if a screen seems to need one, report it rather than inventing it. In particular, there is **no operation to read the sign-in state** and **no operation that lists failed sign-ins**; the client remembers the sign-in results it was given, and the administrator addresses a re-issue with the phone number.
3. **Use the message table in §7.7 as the only source of interface wording.** Do not invent messages. The message audit (TST-28) reads the messages the interface defines; a message added without being in this document is a gap.
4. **Carry the honesty rules** of §7: the phone note where the code is entered, no "already voted" state, the countdown-is-a-display note, the no-receipt confirmation, and the `T-2`/`T-17` copy constraints.
5. **Keep the client's sign-in memory as §3.4 describes**, and correct it on every refusal; never treat it as an entitlement; warn before replacing a sign-in.
6. **Do not remember whether the account voted**, and do not show a "voted" state after a reload.
7. **Implement the accessibility rules as far as this design specifies them**, and record what the client actually does for every check in §8.6. Do not claim conformance.
8. **The desktop-first decision is not a mobile design.** Do not claim the client is designed for a phone; do not add a mobile claim to the round report.
9. **The two accepted limitations stay unclaimed.** Do not write "cannot be reopened for ever" and do not write an absolute unlinkability claim; the interface's strongest statement is the record-level one in §2.3.

### 10.2 Refusal codes the interface cannot reach, and why

Every refusal code is mapped in §7.7 because the client can receive it; these four cannot be produced by a correct interface in normal operation, and their messages exist only as defensive wording. They are listed here so the verifier can tell a defensive message from a reachable path.

1. **`invalid_option`** — the cast control sends exactly one `option_ref` taken from the form's own option list just read. There is no free-text option, no multi-select and no cross-form option, so the interface cannot name no option or an option of another form. The refusal is mapped defensively.
2. **`multiple_options`** — the same reason: the control selects exactly one option, and the API treats a repeated option as one. The interface cannot send two distinct options.
3. **`form_not_open`** — the cast control is shown only when the last successful read said `open`. While the server clock is monotonic, the phase cannot go from `open` back to `not_open`; only a backwards clock adjustment (the condition accepted as `T-17`) could produce it. The refusal is mapped defensively.
4. **`final_count_not_available`** — the final count is requested only after a fresh form read says `closed`; while the clock is monotonic the server cannot then report that the closing instant has not arrived. A backwards clock or a client bug could produce it; the message is defensive.

**Not refusal codes, but also unreachable with a correct client:** a transport input error for the create/options/closing-time/account/cast requests (the client validates the required fields and the documented text bounds before sending); and the unmatched-route `not_found` error (the client calls only the fourteen documented operations). The **re-issue target errors are reachable** and are mapped in §7.7. The refusal codes `not_administrator` and `not_signed_in` **are reachable** through stale client memory (another tab replaced the sign-in), so they are not in this list.

### 10.3 What this design found while being written

Reported rather than patched around; the owners of the documents named should decide.

1. **A re-issued code in the simulated composition is not shown to the voter by any operation.** Operation 4 returns `{reissued, delivery_state}` with no code field (`docs/08-api.md` §4.4). The acceptance test obtains the new code from the audit trail (`tests/acceptance/tst-23-28-sign-in.test.js`, TST-27), but the browser client has no operation for the audit trail. In the simulated composition the voter's practical recovery is to start the sign-in again, which generates a *new* code and shows it; the re-issued code is not visible to them. At release the re-issued code is sent as a text message and the problem does not arise. The interface is designed around this honestly (§4.9, §5 step 3.1); the owners should confirm whether the simulated re-issue is meant to expose the code to the voter (for example in the re-issue response, or through a code-read operation) or whether "start again" is the accepted simulated recovery. The same gap means AC-27.2's "the voter can complete sign-in by presenting the new sign-in code" is demonstrated only through the audit trail, not through the interface.
2. **There is no operation to read the requester's sign-in state** (`docs/08-api.md` §5). The client must remember; after a reload or in a new tab it cannot know, and the interface shows the sign-in links rather than a claim. This is deliberate in the API, but it has a consequence a person sees: a person with a valid session who opens a new tab is offered the sign-in again, and signing in replaces the previous sign-in. The design handles it (§3.4); the cost a person sees should be in the round report.
3. **The re-issue target is the exact phone text, and there is no account or failed-sign-in list.** The administrator must know the number; if an account has two failed sign-ins the system refuses as ambiguous. The interface can only report the ambiguity and ask the voter to start again (§4.9). This is a consequence of the fourteen-operation catalogue that the UX cannot remove; it should be in the report's limitations.
4. **The list operation returns form-key order (random).** The client sorts by name for display (presentation only); no operation returns a sorted list. Not a defect, but the client implementer should not assume the response is in a useful order (`docs/08-api.md` §4.5).
5. **The `wrong_sign_in_code` code covers both "wrong code" and "no started sign-in in this browser"** (`docs/08-api.md` §4.3). The message therefore has to say both and offer "start again" (§7.7). The client cannot distinguish the two cases from the code alone.
6. **The live count outside the open phase is a success with `count: null`, not a refusal** (`docs/08-api.md` §4.7; gap G-9). The interface must not treat it as an error; it says there is no live count while the form is not open (§4.2).
7. **The administrator sign-in and the voter sign-in share one cookie and replace each other** (`docs/08-api.md` §2.2). The interface warns; a person who is both must use two browsers to stay signed in as both. This is an accepted consequence of the one-session model, but it belongs in the report.
8. **A cast response lost in transit cannot be checked by the voter**, because there is no receipt and no state operation. The interface says the outcome is unknown and that a retry is safe because a second ballot would be refused if the first was recorded (§4.2). This is the honest consequence of the no-receipt rule.

---

## 11. Dated note and evidence limits

**1 December 2026.** This design is written against the delivered server (`docs/08-api.md`, prototype `v0.1.0`) and the delivered documents. The **interface it describes does not exist** at this date. Therefore:

- **No screenshot of the interface is cited**: none exists. (Screenshots of the server demonstration and the review harness are not the interface and are not used here.)
- **The accessibility measurement is a measurement of this design specification**, not of a built interface. It says so, it counts its failures, and it makes no conformance claim. The client round must measure the built client and replace the "fail (not verified)" rows with measured evidence; the document will be **extended, not rewritten**.
- **The two accepted limitations stay accepted**: `T-2` (the raw database file may show a pairing) and `T-17` (a backwards clock can reopen a closed form). The interface makes no claim that contradicts them (§2.3, §7.5). They are in the round evidence and the customer's acceptance; this document does not convert them into a stronger claim.
- **The interface is measured, not asserted.** Every check in §8 has an evidence line; the failures are listed; the contrast arithmetic is shown; and the checks that the client round must run are named.
- **A gap or a contradiction found by the client round must be reported to the document's owner**, not worked around. The design already names seven consequences of the delivered operation catalogue in §10.3; a new one is a finding, not a silent addition.

---

**End of the UX design.** The screens are the interface; the fourteen operations are its whole command set; the words in §7.7 are the only words it uses; and the measurement in §8 is honest about what does not exist yet.
