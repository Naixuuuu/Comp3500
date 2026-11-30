# 5 UX Design — Voting System (browser client)

| | |
|---|---|
| Document | User-experience design and usability / accessibility compliance evidence |
| Applies to | `app/web` (Vue 3 browser client), served by `app/server` |
| System state | Increment 2: the client delivered in round 3 (`final_project/TEAM.md` §3) |
| Companion documents | `app/docs/01-specification.md` (behaviour), `app/docs/03-modules.md` (module design) |
| Customer record | `final_project/rounds/round-01.md` (CR-1…CR-7, D-1…D-5), `final_project/team/communications.md` entries 004, 022 and 024 |
| Status | Design record of the delivered client, with measured compliance evidence. **No conformance claim is made**: the client fails WCAG 2.1 AA on several clauses (§4.2.8, §7). |

**How this document is produced, and how evidence is cited.**

- Code is the source of truth. Citations are `path:line` relative to the repository root
  `project_election/`; a citation range is given when a rule spans several lines. Test ids are
  qualified by file, as in `03-modules.md` (`api B1` is test B1 in `app/server/test/api.test.js`).
- Screenshots are the rendered truth and are cited from `app/server/docs/screenshots/`. Their
  bytes were hashed and compared (§3.10), because a screenshot that does not show the screen it
  is named for is not evidence.
- Contrast ratios are **computed** from the hexadecimal values in `app/web/src/style.css` with the
  WCAG 2.1 relative-luminance formula. The calculation is shown in §4.2.1 and every value can be
  re-derived from the luminances printed in Tables 5.1 and 5.2.
- Browser facts ("measured") were taken on 30 November 2026 by driving the **built** client in
  headless Edge (Chromium) against a throw-away server instance on port 3999 with a temporary
  database (`DB_PATH` override, `app/server/src/config.js:8`), so the repository database
  `app/server/data/vote.db` was not modified. The viewport measured 1254 × 847 CSS pixels.
  The one-off probe script is not committed; Appendix A gives the exact expressions so every
  measurement can be repeated in a browser console.
- **What was not done is stated as such.** There was no usability test with real voters (the
  process chapter already records this), no session with a screen reader, no mobile-device test
  and no load test. Consequences: screen-reader behaviour is inferred from measured DOM and CSS,
  not from an assistive-technology transcript; and checks that depend on those conditions are
  marked `partial` or `fail` rather than asserted.

**Summary of findings.** The verification table in §7 contains 69 checks: **30 pass, 14 partial,
25 fail**. The most consequential are:

| # | Finding | Where | Rows |
|---|---|---|---|
| 1 | A keyboard user cannot select a form on any of the three screens: the form rows are `div` elements with a click handler and neither a role nor a tabindex. | §4.2.4 | V25 |
| 2 | Every input on the Administration screen is visually labelled but programmatically unlabelled: 4 of 4 inputs in the default view, 8 of 8 with the "New form" panel open. | §4.2.3 | V17 |
| 3 | The secondary text colour fails the 4.5:1 minimum almost everywhere it is used (4.45:1 on white, 4.18:1 on the page background, 3.99:1 on a selected row), and input borders have 1.27:1 non-text contrast against their fill. | §4.2.1, §4.2.2 | V4–V6, V9 |
| 4 | A refused administrator save is invisible at the point of action (the error banner was 352 px above the viewport) and silently discards the values the administrator typed. | §5.1 | V37, V38 |
| 5 | Screenshot 07 is byte-identical to screenshot 06 (0 differing pixels of 1,062,138), and screenshot 08 does not contain the live count it is named for (267 differing pixels, all in the scrollbar column). | §3.10 | V58, V59 |
| 6 | The Administration screen does not reflow at 320 CSS pixels: the audit table forces a 399 px page width and two-dimensional scrolling. | §4.2.6 | V32 |
| 7 | The countdown reports the voting window and ignores the administrative status, so a draft form inside its window advertises "Voting closes in…" while refusing ballots. | §4.1, §4.3 | V42 |
| 8 | No dynamic status or error message is announced to assistive technology: the client contains no `aria-live`, `role="status"` or `role="alert"`. | §4.2.7 | V34 |

---

## 1 Users and tasks

### 1.1 Who uses the client

The client has two human actors with accounts, and one state without an account. The actors are
defined by the account model in `app/server/src/db.js:18-28` and `app/server/src/services/authService.js`.

| Actor | How the client knows | What the client shows |
|---|---|---|
| **Voter** (`role = 'voter'`) | The `user` object returned by sign-in (`app/web/src/App.vue:13-18`) | Vote and Results tabs; no Administration tab (`App.vue:46-49`) |
| **Administrator** (`role = 'admin'`) | The same sign-in; role is a property of the account (`app/docs/01-specification.md` §2.1) | Vote, Results and Administration tabs (`App.vue:47-49`, `:64`) |
| **Unauthenticated visitor** | No token (the token lives in memory only, `app/web/src/api.js:9-15`) | The sign-in card only (`App.vue:60`) |

There is no separate administrator login screen. The customer asked for "an administrator login"
(CR-4) and for a phone check on identity (CR-6); the design answer is one two-step sign-in for
every account, with administrator capability shown only after the role is known (`App.vue:46-49`,
`app/server/src/middleware/auth.js:16-20`). This satisfies "an administrator can sign in" but it is
a deliberate simplification of the wording, and the whole client has no way to provision an
account (§4.3, V50).

### 1.2 What each actor is trying to do, moment by moment

| Moment | Actor | Goal | Screen | Where it is served |
|---|---|---|---|---|
| Arrival | all | Get past the door without being told whether an account exists | Sign in | `LoginView.vue:63-75`; one message for unknown account and wrong password (`authService.js:26-38`) |
| Second factor | all | Obtain the code from the phone and prove it | Sign in | `LoginView.vue:77-99`; the phone number is masked (`authService.js:58-62`) |
| Before a vote opens | voter | Know when it opens | Vote | Countdown caption "Voting opens in" (`Countdown.vue:44-48`), list badge `not started` (`datetime.js:71-75`) |
| While a vote is open | voter | Find the form, read the question, choose one option, submit once | Vote | Form list (`VoteView.vue:118-130`), countdown (`:133-138`), radio rows (`:165-174`), cast button (`:177-183`) |
| After voting | voter | Know it was recorded, keep the receipt, check the receipt later | Vote | Receipt card (`:104-108`), receipt checker (`:187-203`) |
| After a vote ends | voter | Read the published result | Results | Closed-only list (`ResultsView.vue:18`, `:61-72`), tally (`:74-107`) |
| Setting up a form | administrator | Create a draft form, add options, open it | Administration | Create panel (`AdminView.vue:232-256`), options (`:329-362`), open (`:322-326`) |
| Running a form | administrator | Edit the countdown window, read live counts, close the session | Administration | Window editor (`:291-316`), live count (`:364-386`), close (`:322-326`) |
| After the close | administrator | Check the audit trail and the published tally | Administration, Results | Audit table (`:389-406`), Results screen |

### 1.3 What each actor must **not** be able to do

The customer's rules and the team's derived rule P-3 make some actions forbidden, and a UX
document has to show that the client does not offer them:

| Forbidden action | Enforced in the client | Enforced on the server | Evidence |
|---|---|---|---|
| A voter reads a **running count** | The Vote screen renders no count of any kind (`VoteView.vue:100-204`); Results requests only forms whose `status` is `closed` (`ResultsView.vue:18`) | Results are refused unless `status === 'closed'` (`reportService.js:18-20`); live counts are behind the administrator guard (`routes/admin.js:13`, `formService.js:331-355`) | `api E1`, `api E2`, `api E3` |
| A voter reads the Administration screen | The tab is rendered only for `role === 'admin'` (`App.vue:46-49`), and the view only renders for an administrator (`:64`) | Every administration route is guarded by `requireAdmin` (`routes/admin.js:13`) | `api A10`, `api F1` |
| A voter votes twice | After a ballot the ballot UI is replaced by a status note (`VoteView.vue:147-149`) | The roll's `voted_at` is checked in the cast transaction (`voteService.js:46-52`) and a unique index refuses a second ballot | `api C1`, `api C2`, `api C6` |
| A voter votes outside the window | The submit button is not rendered when `canVote` is false (`VoteView.vue:178-179`) | `canAcceptVotes` refuses at and after the closing instant (`window.js:36-50`) | `api D3`, `api D4` |
| A voter sees which option a receipt encodes | The receipt lookup says only that the ballot exists (`VoteView.vue:196-202`) | `checkReceipt` returns no option (`voteService.js:81-89`) | `api C4` |
| An administrator deletes a form that holds ballots | The client offers the button, but the refusal is shown as an error | `form_has_ballots` (`formService.js:152-156`) | `api F4` |
| An administrator edits a closed form or opens one with fewer than two options | The client hides the editor once closed (`AdminView.vue:291-320`) and the open button only on a draft | `form_closed`, `not_enough_options` (`formService.js:108-110`, `:293-296`) | `api F3`, `api F6` |
| An administrator moves a live form's window so that voting stops | The client states the rule (`AdminView.vue:311-314`) but does not prevent the attempt | `window_would_stop_voting` (`formService.js:124-130`) | `api F8` |
| A voter or administrator reads a plaintext ballot or phone number | Not reachable through any client request (`api.js:43-71` has no such call) | Ballots are ciphertext (`voteService.js:58-65`); the phone is masked when returned (`authService.js:58-62`) | `api C3` |

Two gaps against this table are recorded elsewhere: the **sign-in code is printed on screen** in
the delivered default configuration (`SMS_MODE=mock`, `config.js:40`; `authService.js:58-64`;
screenshot 02), so the phone factor adds no assurance in that configuration; and the client offers
**no account provisioning**, although CR-6 needs accounts with phone numbers (§4.3, V50).

---

## 2 Information architecture

### 2.1 The shape

The client is a single page in a fixed order: **an app header, then one of four content states**
(sign-in, Vote, Results, Administration). It has no routes and no URLs; the current view is one
piece of component state (`view = ref('vote')`, `App.vue:10`, changed by the tab buttons at
`App.vue:44-49`). The three task screens are the three tabs; sign-in is a state, not a tab.

```
not signed in ──► Sign-in (two steps, no tab) ................ LoginView.vue
                        │ token in memory only (api.js:9-15)
                        ▼
        ┌────────────────────────────── app shell ──────────────────────────────┐
        │  h1 "Ballot"   [Vote] [Results] (Administration)   identity  Sign out  │
        └──────────────┬───────────────┬──────────────────────────┬─────────────┘
                       │               │                          │ administrator only
                       ▼               ▼                          ▼
                    Vote            Results                  Administration
          forms + countdown   closed forms + tally    forms + window editor
          + ballot + receipt  + invariant line        + options + live count + audit
                                                      (one long page, five cards)
```

The header is the only navigation. It is identical on every screen except that the
Administration tab exists only for an administrator, and it displays the signed-in identity and
the sign-out control at the right (`App.vue:51-54`). The active tab is marked by class
`.tab.on` (`App.vue:44-48`, `style.css:46`).

### 2.2 Why the navigation is shaped this way

1. **Three tasks, three screens.** The customer's record reduced the first implementation's five
   tabs (Ballot, Receipt, Results, Admin, Audit) to three screens in decision D-4
   (`rounds/round-01.md:67`, option a). The delivered client implements that reduction: the audit
   trail moved inside Administration (`AdminView.vue:389-406`), and the receipt moved into the
   vote result (`VoteView.vue:104-108`). The customer subsequently withdrew the simplicity
   requirement CR-7 (`communications.md` entry 004), but the reduction was kept as a design
   constraint.
2. **Role, not route.** The administrator tab is hidden rather than protected by a different URL.
   For this deployment that is defensible: there is one deployment for one organisation, the
   server guards every administrative endpoint (`routes/admin.js:13`), and hiding the tab keeps a
   voter's screen to the two jobs a voter has. The cost is that the client has no deep link, no
   browser history and no bookmarkable result (§2.4).
3. **A voter's screen keeps the question, the clock and the action together.** The forms list,
   the countdown and the ballot are on one screen so a voter does not have to remember the window
   while deciding (`VoteView.vue:110-185`). The countdown is directly above the ballot, not in a
   separate tab.
4. **Administration is a single workspace.** Creating a form, editing its window, seeing its
   options, reading its counts and reading the audit trail all concern one selected form, so they
   are stacked on one page with the selected form highlighted at the top (`AdminView.vue:223-406`).
   The cost is page length: measured 2,082 px at a 1,254 × 847 viewport, i.e. 2.5 screens.

### 2.3 What is on each screen

| Screen | Cards, in order | Primary action |
|---|---|---|
| **Sign in** | One centred card: username + password; then the verification-code step in the same card | Continue → Verify (`LoginView.vue:72`, `:94-97`) |
| **Vote** | 1. Forms list with phase/status badge per form · 2. Countdown for the selected form · 3. The selected form's title, note, status note or ballot · 4. Receipt checker | Cast ballot (`VoteView.vue:178-182`), enabled only when `canVote` and an option is selected |
| **Results** | 1. Closed forms list · 2. Tally table with votes, share and a bar; then an accounting line | None; reading only (`ResultsView.vue:59-107`) |
| **Administration** | 1. Forms list + New form/Refresh · 2. Selected form: metadata, window editor, status actions, delete · 3. Options table (+ add/remove while draft) · 4. Live count (read on demand) · 5. Audit trail | Save changes (`AdminView.vue:315`), plus Open/Close session (`:322-326`) |

### 2.4 What was deliberately left out

| Left out | Why | Consequence recorded |
|---|---|---|
| A separate receipt screen | D-4(a): merge the receipt into the vote result | The receipt card disappears when the voter changes tab (§3.4, V51) |
| A separate audit-log screen | D-4(a): move it into Administration | Audit is the fifth card on a 2,082 px page |
| Account provisioning (creating voters or administrators) | No client screen and no client API method; the server endpoint exists (`routes/admin.js:59-65`) | A real deployment cannot create a voter from the delivered client (V50) |
| A separate administrator login | One sign-in for both roles; the role decides the tab set | The customer's wording "administrator login" is met by the role, not by a screen |
| URLs, history, deep links | Single-page state, no router | Back/Forward do nothing useful; refresh signs the user out because the token is memory-only (`api.js:9-15`; `App.vue:30-33`) |
| Help, FAQ, onboarding, contact route | Inline explanations were preferred | No answer to "how do I..."; §4.1 H10 |
| Search, sort, filter, pagination | Simplicity; form counts are small | Audit is capped at 60 entries by the client (`AdminView.vue:68`) though the endpoint allows 500 (`reportService.js:54-56`) |
| User preferences, saved state, dark mode, localisation | Non-goals (§6) | No way to express accessibility preferences inside the client (§4.3) |
| Notifications, email, exports | Out of scope | Results can only be read on screen; no export |

---

## 3 Screen-by-screen design

### 3.0 The shared visual language

The design is a small token set used consistently (`style.css:1-13`): navy `#12386b` for
headings and primary actions, ink `#12203a` for body text, muted `#6b7891` for secondary text,
line `#dde5f0` for borders, page `#f6f8fb`, card `#ffffff`, and semantic green/gold/red for
status. A single 920 px column (`style.css:25`) holds white cards with 10 px radii
(`style.css:51-54`), each card with a 17 px navy heading. Type is a five-step scale: 22 px page
title, 17 px card title, 15 px body, 14 px controls, 12.5–13 px secondary text. The only large
type on any screen is the countdown, at 27 px (`style.css:115`). There are no images, icons,
illustrations, gradients, shadows or animations in the client (measured: 0 `<img>`, no
`@keyframes`/`transition`/`animation` rules in `style.css`).

### 3.1 Screenshot 01 — Sign in (`01-login.png`)

**For.** Getting past the door with a username and password, without learning whether an account
exists.

**Decisions.** One centred 460 px card on an otherwise empty page
(`LoginView.vue:58`), so the task is unmistakably the only thing to do. The app title sits outside
the card in the page header, so the card holds exactly one job. The sign-in is deliberately
two-step in one card: the client does not reveal the phone step until the password is right
(`LoginView.vue:17-19`), which keeps the first screen to two fields. The primary button is
disabled until both fields are non-empty (`LoginView.vue:72`), and the disabled state is carried by
opacity and `cursor: not-allowed` (`style.css:73`). There is no "forgot password" link because the
system has no password reset (`01-specification.md` §2.1); showing a dead link would be worse.

**Visual hierarchy.** Page title "Ballot" (22 px navy) → card heading "Sign in" (17 px) → two
labels at 13 px muted with 14 px inputs → one navy button. The muted labels are the weakest text on
the screen and **fail the AA contrast minimum** (§4.2.1, V4).

### 3.2 Screenshot 02 — One-time code (`02-one-time-code.png`)

**For.** Proving the second factor and getting into the app.

**Decisions.** The card echoes the phone number **masked** (`+85291****01`) and the expiry time
(`LoginView.vue:78-81`), because echoing the full number would hand account data to anyone who has
the password (`LoginView.vue:2-8`; `authService.js:58-62`). The code field is numeric,
`maxlength="6"` and `autocomplete="one-time-code"` (`LoginView.vue:84-85`). The demo transport's
code is disclosed in a blue note rather than hidden (`LoginView.vue:88-91`), which is honest — but
the sentence above it says the code "was sent" while in the default configuration nothing is sent
(§4.1 H2). "Start over" is a secondary ghost button beside the primary Verify
(`LoginView.vue:93-98`), so recovery from a wrong number is one click.

**Visual hierarchy.** Muted context line → code label and field → info note with the demo code
(13 px) → primary Verify (disabled until six characters) with Start over beside it. The demo note
is the second-highest-contrast element on the card and competes with the field for attention; in a
deployment with real delivery it would not be there.

### 3.3 Screenshot 03 — Vote with countdown (`03-vote-countdown.png`)

**For.** Choosing the form, seeing how long is left, reading the question and casting one ballot.

**Decisions.** The form list comes first because several forms can be open at once (CR-1); the
selected form is highlighted with a tinted background and a navy border (`style.css:87`). Every
form's window is printed under its title (`VoteView.vue:126`), so the voter can compare windows
without clicking. The countdown is the largest text on the screen (27 px, tabular numerals,
`style.css:115`), deliberately: the deadline is the fact that changes a voter's behaviour. It is
driven by the server's `remainingMs` (`Countdown.vue:19-40`), not by a locally invented date. The
question is a heading, the options are full-width radio rows with a label and a detail
(`VoteView.vue:165-174`), and the primary action is below them so the reading order is title →
options → action. The cast button is disabled until an option is selected (`VoteView.vue:178-182`).

**Visual hierarchy.** Header (title, tabs, identity) → card 1 "Forms" (rows with badge at right) →
the countdown band → card 2 with the question and options → the receipt checker below the fold.
The closed form in the list is a dead end **for voting**: it can be selected and it shows a
countdown, but its ballot area is replaced by the note "Voting has ended for this form."; its
result is still readable on the Results tab. A form whose window has ended while its
administrator has not yet closed the session is the worse dead end: no vote and no published
result (V43).

### 3.4 Screenshot 04 — Receipt (`04-receipt.png`)

**For.** Confirming that the ballot was recorded and giving the voter something to keep.

**Decisions.** The receipt is the visual focus: a green-tinted card with the code in 22 px monospace
with letter spacing (`VoteView.vue:104-108`, `style.css:32`), because a code that is hard to copy is
not a receipt. A green banner above it says the ballot was recorded (`VoteView.vue:77`), and the
form's own card now shows "You have already voted in this form. A second ballot is not possible."
(`VoteView.vue:147-149`). The countdown and form list stay visible so the voter can see the state
they are in. The receipt checker remains below, so the code can be tested immediately.

**Visual hierarchy.** Green banner → green receipt card (heading, muted prompt, large mono code) →
forms list → countdown → form card with the already-voted note. Two success messages carry the same
news (V53); the already-voted note uses the success (green) style for a neutral state (V56); and the
receipt exists only in this component's state — changing tab or reloading loses it (V51).

### 3.5 Screenshot 05 — Results (`05-results.png`)

**For.** Reading the published tally of a form whose session has been closed.

**Decisions.** Results are **closed-only for every role** (`ResultsView.vue:18`;
`reportService.js:18-20`), which is what makes the screen safe to show to a voter (project rule
P-3, inherited from D-5). The screen states the policy when there is nothing to show
(`ResultsView.vue:54-57`) and shows the turnout arithmetic explicitly
("3 ballot(s) counted from 3 recorded · turnout 75% of 4 on the roll", `:76-79`). Numbers are
right-aligned and tabular (`style.css:124`), and each row also has a bar (`:95`) so shares are
comparable at a glance; the bar is secondary to the number. The accounting line
("Every recorded ballot is accounted for: consistent", `ResultsView.vue:100-106`) is a deliberate
audit signal, not decoration.

**Visual hierarchy.** Closed-forms list (one row selected) → tall card: title → muted turnout line
→ table (Option, Votes, Share, bar) → muted accounting line. The weakest text is again the muted
text that carries the turnout and accounting explanation; it fails AA contrast (V4). The bar has a
2% minimum width (`ResultsView.vue:46`), so a zero share still shows a sliver — acceptable because
the numeric column is the truth and the bar is redundant, but it is a graphic that can mislead at
a glance.

### 3.6 Screenshot 06 — Administration, forms and window editor (`06-admin-forms.png`)

**For.** Selecting a form to administer, and editing its title, note and voting window.

**Decisions.** The form list is identical in shape to the voter's list, so one CSS pattern
(`.choice`) carries both ("consistency"): selected row tinted, status badge at right. The selected
form's card repeats the id and title, the status badge and a metadata line
(`AdminView.vue:278-289`). The window editor has two native `datetime-local` inputs side by side,
then Title and Note full width (`:293-310`). A live-form warning and the primary Save button close
the card (`:311-315`). The warning states the server rule in the administrator's own terms: the
form refuses any window change that would stop it accepting ballots (`:311-314`;
`formService.js:124-130`). Editing is not offered at all for a closed form (`:317-320`).

**Problems recorded in this screen.** The header's two buttons are laid out by `.row`
(`AdminView.vue:226-229`) whose children are forced to `flex: 1 1 180px` (`style.css:65-66`);
measured, "New form" renders 66 × 46 px with its text wrapped onto two lines and "Refresh"
renders below it at 66 × 29 px instead of beside it (V62). The `datetime-local` controls render
in the **browser's** locale (`11/29/2026 01:14 AM`) while every other date on the page is en-GB
(`29 Nov 2026, 01:14`) — two date conventions on one screen (V61). And every input in this card is
unlabelled to assistive technology (V17).

**Visual hierarchy.** Card 1 "Forms" (selection) → card 2 "#1 · title" (editing) with a single
primary action. The five cards below (options, live count, audit) are not visible in this
screenshot; the page continues for another 1,235 px.

### 3.7 Screenshot 07 — Administration, window editor (`07-admin-window-editor.png`)

**For.** The claimed purpose is to evidence the countdown-window editor specifically.

**What the screen shows.** The same window editor that is already visible in screenshot 06: the
"Countdown window" card, two `datetime-local` inputs, Title, Note, the live-form warning and
"Save changes".

**Evidence problem.** The file is **byte-identical to screenshot 06**: the same SHA-256 digest and
0 differing pixels out of 1,062,138. The walkthrough captures both at the same scroll position
(`ui-check.js:221-225`): after the "Forms" wait it captures 06, then after a text assertion it
captures 07 without scrolling, so the second capture shows the same viewport. The window editor is
above the fold, so the content is not wrong — but 07 adds no evidence that 06 does not already
give, and the walkthrough never actually **edits** a window value; it only asserts that the words
"Countdown window" are present. The evidence for "an administrator can edit a window" is therefore
the template (`AdminView.vue:108-128`, `:291-316`) and the tests (`api D2`, `api F8`), not this
screenshot (V58).

**Visual hierarchy.** As in 3.6.

### 3.8 Screenshot 08 — Administration, live count (`08-admin-live-count.png`)

**For.** The claimed purpose is to evidence that an administrator can read live per-option counts
that a voter cannot see.

**What the screen shows.** The same top-of-page viewport as 06 and 07. The Live count card is the
fourth card, below the captured area.

**Evidence problem.** Compared with 06, only **267 pixels differ, all inside x = 1242–1250**, which
is the vertical scrollbar column: clicking "Read now" changed the page height slightly and therefore
the scrollbar thumb, and nothing else in the captured viewport. The live-count table is not in the
image (V59). The feature does exist — `AdminView.vue:364-386` calls `api.live`
(`api.js:69`), the server decrypts ballots and returns per-option counts
(`formService.js:331-355`), and `api E3` proves a voter is refused — and three of its rows are
visible at the top of screenshot 09, but they appear there only as a side effect of the audit
capture that scrolled to the bottom of the page. The named evidence for the live count is
therefore not the screenshot that claims to be it.

**Visual hierarchy (of the card as rendered further down).** Heading "Live count" with a secondary
"Read now" button; a muted sentence explaining that counts are visible only here; a two-column
table of options and votes plus a total row; "Not read yet." before the first read
(`AdminView.vue:369-385`). The read is manual, which keeps it simple but also means the number is
a snapshot with no timestamp.

### 3.9 Screenshot 09 — Administration, audit trail (`09-admin-audit.png`)

**For.** Reading the append-only record of who did what.

**Decisions.** The audit is inside Administration rather than a separate tab (D-4(a)), rendered as
the last card. The table shows When, Actor, Action and Detail (`AdminView.vue:394-404`), newest
first, with the actor and action in `mono` (`style.css:32`) so codes are readable, and the detail in
muted text. The audit is capped at 60 entries by the client (`AdminView.vue:68`) and refreshed only
by the button (`:392`).

**Visual hierarchy.** The screenshot is scrolled to the bottom: the top shows the last rows of the
live-count table (Chan Ka-yan 1, Leung Wai-ming 0, Ng Sze-chit 0, total ballots 1) — the only
direct visual evidence of live counts in the set — then the audit card: heading, Refresh button,
four-column table of dense 12.5 px text. The audit's Action column shows raw event names
(`auth.signed_in`, `vote.accepted`, `form.updated`) and the Detail column contains internal
phrases such as `form 1, receipt GVASC-G4LKG`; an administrator is expected to read system
vocabulary here (§4.1 H2, §4.3).

### 3.10 Evidence integrity of the screenshot set

All nine files are 1254 × 847 px. SHA-256 digests (first 12 hex digits) and the pixel comparisons
that matter:

| File | Digest (first 12) | Comparison |
|---|---|---|
| `01-login.png` | `ca2b23ece9bc` | — |
| `02-one-time-code.png` | `519c4808a8f5` | — |
| `03-vote-countdown.png` | `bca626aeb984` | — |
| `04-receipt.png` | `28e2dad6495c` | — |
| `05-results.png` | `3aa2e71a5a47` | — |
| `06-admin-forms.png` | `2ceafd1505cd` | reference for 07 and 08 |
| `07-admin-window-editor.png` | `2ceafd1505cd` | **identical to 06**: 0 differing pixels of 1,062,138 |
| `08-admin-live-count.png` | `a3038b330c87` | 267 pixels differ from 06, bounding box (1242, 326)–(1250, 357), all in the scrollbar column |
| `09-admin-audit.png` | `83cb4ea2c28a` | 293,404 pixels differ from 08 (27.6% of the image), consistent with a scroll to the page bottom |

Method: SHA-256 of each file, then an ARGB pixel comparison of each pair with `System.Drawing`
bitmaps. A digest match is not "similar" — it is the same camera frame. The consequence is stated
plainly: **screenshots 07 and 08 must not be cited as evidence of distinct screens, and the
walkthrough they come from does not exercise a window edit at all.**

---

## 4 Design principles actually applied

### 4.1 Nielsen's ten usability heuristics

Each heuristic is given the places it is satisfied and the places it is only partly satisfied.
The weak points are the point of the exercise: a line of ticks would not be credible.

#### H1 — Visibility of system status

**Applied.** Every asynchronous action says what it is doing: "Checking…", "Verifying…",
"Casting…" replace the button labels while busy (`LoginView.vue:73`, `:95`; `VoteView.vue:182`),
and the button is disabled meanwhile (`LoginView.vue:72`, `VoteView.vue:180`). The countdown is
re-derived from the server's `remainingMs` and resynchronised whenever a fresh value arrives
(`Countdown.vue:19-37`), and when it reaches zero it asks the parent to re-read the form
(`Countdown.vue:24-30`; `VoteView.vue:66-67`). Each administrator write reports its result in a
banner (`AdminView.vue:97`, `:119`, `:140`, `:169`, `:183`). The results screen states how many
ballots were counted, recorded and on the roll (`ResultsView.vue:76-79`), and the live count says
"Not read yet." before it is read (`AdminView.vue:385`).

**Only partly.** (a) The first render is not a status: both the forms list and the results screen
show their **empty** message before the first request resolves, because there is no loading flag
(`VoteView.vue:14`,`:116`; `ResultsView.vue:13`,`:54-57`). For as long as the request takes, the
client asserts something false (V52). (b) There is no indication of how old the data is and no
periodic resynchronisation; the countdown keeps time locally and the form is re-read only when the
timer hits zero (`Countdown.vue:33-37`), and the administrator's live count and audit trail must be
refreshed by hand (`AdminView.vue:367`, `:392`). (c) After an administrator action, the success or
error banner is at the top of a 2,082 px page; measured, the refusal banner was at y = −352 in the
viewport when Save was clicked (V37). (d) The current screen is shown by a coloured tab
(`style.css:46`) with no programmatic state (no `aria-current`) and the document title stays
"Ballot" on every screen (measured), so the status is visual only.

#### H2 — Match between system and the real world

**Applied.** The user-facing language is the task's language: "Vote", "Results", "Cast ballot",
"Ballot recorded", "Check a receipt", "Voting closes in". Dates are formatted in a pinned en-GB
format rather than the host locale (`datetime.js:40-48`), a deliberate fix for a defect where dates
rendered in Chinese (`communications.md` entry 022). Pluralisation is handled in the visible text
("ballot(s)", `ResultsView.vue:77`) rather than silently.

**Only partly.** (a) Internal vocabulary leaks into the user's screen: the administrator sees a
form as "#1 · Student Union President 2027" (`AdminView.vue:279`), reads `invariant holds` and
`BROKEN` (`:288`), and reads raw event codes in the audit trail (`:394-404`); a voter is told
"turnout 75% of 4 on the roll" (`ResultsView.vue:78`) and that the result is "consistent"
(`:102`). (b) "A six-digit code **was sent** to …" is not true in the delivered default
configuration: the transport is an in-process mock (`config.js:40`), nothing is delivered, and the
code is returned to the browser only for the demo (`authService.js:58-64`) and printed on screen
(screenshot 02). The note below the field discloses this, so the client is honest overall, but the
primary sentence contradicts what happened. (c) Two date conventions appear side by side: the
`datetime-local` controls show `11/29/2026 01:14 AM` while the formatted text on the same card
shows `29 Nov 2026, 01:14` (screenshot 06; V61). (d) The same event has three names: the badge
`window ended`, the countdown caption "Voting closed" and the note "Voting has ended"
(`datetime.js:71-75`, `Countdown.vue:44-48`, `VoteView.vue:154-156`), while the Results screen
requires the *administrative* status `closed` (`ResultsView.vue:18`).

#### H3 — User control and freedom

**Applied.** Every step has an exit: "Start over" on the second sign-in step (`LoginView.vue:97`),
"Cancel" on the create form (`AdminView.vue:254`), "Sign out" on every screen (`App.vue:54`), and
"Refresh" on the two lists the administrator may need to re-read. The destructive operations the
system does allow are confirmed first: removing an option, closing a session and deleting a form
each open a `window.confirm` with an explicit consequence (`AdminView.vue:151`, `:178`, `:192`).
The client never traps the user in a modal of its own.

**Only partly.** (a) Casting a ballot is final, but there is **no review step and no confirmation**:
one click on "Cast ballot" submits the irreversible record (`VoteView.vue:178-182`). The choice is
shown as selected first (`:167`), so it is not a blind click, but a voter who mis-clicks has no
second chance. That is a deliberate trade against "one ballot per voter", yet it means the client
offers less control than the administration side does for much smaller consequences. (b) Switching
tab or signing out **discards unsaved administrator edits** (the view is unmounted by `v-if`,
`App.vue:62-64`) with no warning: the create panel's text, or an edited window, is gone. (c) A
session cannot be extended (30-minute life, `config.js:22`); the client only reports the expiry
afterwards (`App.vue:30-33`). (d) Banners cannot be dismissed; they persist until the next action
clears them (`App.vue:58`; each handler sets `error.value = ''` at its start, e.g.
`AdminView.vue:110`).

#### H4 — Consistency and standards

**Applied.** One design vocabulary is used everywhere: the same card, the same choice row, the
same table, the same note and the same button classes across the four screens (`style.css:51-132`),
and one HTTP layer (`api.js:43-71`). Standard HTML controls are used where they exist: native
radio inputs (`VoteView.vue:169`), native `datetime-local` inputs (`AdminView.vue:296`), native
buttons and native `window.confirm`. The header is in the same place and order on every screen
(`App.vue:38-56`), and the primary action is always a filled navy button while secondary actions
are ghost buttons (`style.css:68-78`).

**Only partly.** (a) "Closed" means two different things, as noted in H2: the window phase
(`datetime.js:71-75`) and the administrative status (`ResultsView.vue:18`). A form whose window has
ended but whose session is still open shows "Voting closed" on the Vote screen and does not appear
on the Results screen at all. (b) The `datetime-local` controls render in the browser's locale,
inconsistent with the en-GB text beside them (V61). (c) The active tab has no programmatic state: a
screen-reader user hears three buttons and cannot tell which screen is current (V29). (d) The
header's two-button group breaks the card pattern: the same `.row` that works inside cards stacks
and wraps in the header (screenshot 06; V62). (e) The account's role is printed raw — "voter" and
"admin", not "administrator" (`App.vue:52`) — which contradicts the task vocabulary used
everywhere else.

#### H5 — Error prevention

**Applied.** Most errors are prevented rather than reported: the sign-in button cannot be pressed
with an empty field (`LoginView.vue:72`), the cast button cannot be pressed without a choice
(`VoteView.vue:180`), create and add-option buttons are disabled below the server's own length
minimum (`AdminView.vue:253`, `:356`), and the server refuses every state that would corrupt the
record: a closed form cannot be edited (`formService.js:108-110`), options are frozen once open
(`:235-237`, `:273-275`), a form with ballots cannot be deleted (`:152-156`), a live window cannot
be moved so that voting stops (`:124-130`). The live-window rule is explained **before** the
administrator tries it (`AdminView.vue:311-314`).

**Only partly.** (a) The window editor has no client-side validation: the administrator can type a
closing time before the opening time, or before now, and only learns on save through a banner
(`AdminView.vue:108-128`) that is off-screen (V37). (b) There is no confirmation or review for the
one action that cannot be undone — casting a ballot (H3). (c) Nothing prevents an administrator
from navigating away with unsaved edits (H3). (d) The receipt — the voter's only evidence — is not
persisted, so leaving the screen destroys it (V51). (e) The delete-option button sits as a small
"Remove" in the row it deletes (`AdminView.vue:340`); the confirm dialog names the option, which
mitigates the placement, but the small target in a dense table is a mis-click risk.

#### H6 — Recognition rather than recall

**Applied.** The voter does not have to remember a window: the form list repeats every window and
badge next to the title (`VoteView.vue:118-130`) and the countdown sits directly above the ballot.
After voting, the receipt is displayed in large type rather than described (`:104-108`). The
administrator's selected form is repeated with its metadata above the editor (`AdminView.vue:278-289`),
so the editor does not require remembering which form is selected. The audit trail shows actor and
action side by side (`:394-404`).

**Only partly.** (a) The receipt must be copied by hand: there is no copy-to-clipboard control, no
download and no persistence, and it is lost on tab change or reload (V51). (b) The forms list does
not show **which forms the voter has already voted in**: the badge shows status and phase only, so
the "already voted" fact appears only after selecting each form (`VoteView.vue:118-130` versus
`:147-149`). A voter returning to the screen has to open forms one by one to remember. (c) The
one-time code's expiry is shown as a clock time only (`LoginView.vue:80`), so the user must remember
it; there is no countdown or warning before it lapses. (d) The live count and audit trail are read
on demand, so the administrator must remember to press two separate buttons to see current values
(`AdminView.vue:367`, `:392`).

#### H7 — Flexibility and efficiency of use

**Applied.** The common path is short: the first form is selected automatically
(`VoteView.vue:40-42`), a new form is pre-filled with a sensible seven-day window
(`datetime.js:33-37`; `AdminView.vue:82`), and saving a window returns to the same form. The radio
group is a native keyboard group, so a voter who uses the keyboard can arrow between options. The
list row is one click, not a hover-then-confirm sequence.

**Only partly.** There are no accelerators, shortcuts, skip links or bulk actions anywhere; no way
to search, sort or filter the forms list, the options table or the audit trail; the audit is
hard-capped at 60 rows client-side (`AdminView.vue:68`) with no "load more" or date filter; and
"Read now"/"Refresh" are the only way to update a view. The single biggest efficiency defect is
that **form selection requires a pointer**, so the "efficient" path is unavailable to a keyboard
user (V25). For an administrator with many forms, the page is a linear scroll with no in-page
navigation (§4.3).

#### H8 — Aesthetic and minimalist design

**Applied.** The layout is deliberately plain: one 920 px column (`style.css:25`), white cards on a
very light background, one primary action per card, no decorative images, no shadows, no animation,
a restrained palette of six functional colours (`:root`, `style.css:2-11`). The countdown's large
type is the only strong emphasis, and it is the information a voter needs. On the sign-in screen,
the card is the only object on the page, which is as minimal as a login can be.

**Only partly.** (a) The Vote screen mixes three jobs: choosing among forms, casting a ballot and
checking a receipt (`VoteView.vue:110-203`). (b) Forms that cannot be voted in — draft, closed,
window-ended — are still listed in the voter's form list and are clickable, producing dead ends
(`VoteView.vue:118-130`); H8 and H5 both suffer. (c) The Administration screen is five cards and a
measured 2,082 px tall, with equal visual weight for "Forms", "Options", "Live count" and "Audit
trail" and no in-page navigation (`AdminView.vue:219-406`). (d) After a ballot the same news is
shown twice, a green banner and a green card (screenshot 04; V53). (e) The "New form"/"Refresh"
header is visibly broken (screenshot 06; V62).

#### H9 — Help users recognise, diagnose and recover from errors

**Applied.** Refusals are translated into plain sentences that say what happened and, where
possible, what to do instead: "This change would stop voting on a live form. Use \"close the
session\" instead" (`formService.js:127-128`); "A form needs at least two options to open"
(`:295`); "This form has 2 recorded ballot(s) and cannot be deleted" (`:154-155`); "Options cannot
change while the form is open" (`:236`). The already-voted state is presented as a reassuring
status rather than a failure (`VoteView.vue:147-149`). An expired session produces a readable
message rather than a silent blank page (`App.vue:30-33`). A receipt that does not exist is a
neutral result, not an error banner (`VoteView.vue:201`).

**Only partly.** (a) The message is not next to the offending control: one banner at the top of the
view (`AdminView.vue:220-221`) while the failing control is hundreds of pixels below (V37). (b)
Where the server supplies no message, raw codes reach the user: `internal_error`, `bad_json` and
`not_found` are rendered as the error text by `api.js:35` because `index.js:37-49` sends no
message; a network failure renders the browser's own "Failed to fetch" because the `fetch` call is
not wrapped (`api.js:18-25`). (c) The catch-all branch of the blocked-state note tells the voter
"You are not entitled to vote in this form" for **any** code the template does not recognise
(`VoteView.vue:160`), so a future reason code would be explained wrongly. (d) A refused
administrator save wipes the values typed into the editor, because the catch block reloads the
detail from the server (`AdminView.vue:122-125`; measured V38). (e) The error does not persist
beside the input and is cleared as soon as the user tries anything else, so there is nothing to
re-read while fixing the field.

#### H10 — Help and documentation

**Applied.** This is the strongest of the ten in this client. The interface documents its own
non-obvious rules in place: why live counts are administrator-only ("Live per-option counts are
visible here only. Voters see nothing until the session closes.", `AdminView.vue:369-371`), why
options freeze ("changing the choice list would change the meaning of votes already cast",
`:358-361`), why a live window edit is refused (`:311-314`), why results are closed-only
(`ResultsView.vue:54-57`), why the demo code is visible (`LoginView.vue:88-91`), and what a receipt
lookup can and cannot prove (`VoteView.vue:196-202`).

**Only partly.** There is no help page, onboarding, glossary, tooltip or contact route, and no
documentation of keyboard use. The vote screen does not say what will happen when the countdown
reaches zero — that explanation appears only after the phase changes (`VoteView.vue:150-161`). The
Results screen says results appear "once a session is closed" but never tells a voter when, or
that closing is an administrator's act; the same screen's countdown calls the window's end "Voting
closed" (`Countdown.vue:44-48`), which makes the wait look like a fault. The administrator receives
no guidance on the workflow as a whole (create → add options → open → close), only per-field hints.

### 4.2 WCAG 2.1 level AA

#### 4.2.1 Contrast ratio — the calculation and the result

Ratios are computed with the WCAG 2.1 definition of relative luminance:
for a channel value `c` in 0…1, the linearised value is
`c/12.92` when `c ≤ 0.03928`, otherwise `((c + 0.055)/1.055)^2.4`;
relative luminance `L = 0.2126·R + 0.7152·G + 0.0722·B`;
the contrast ratio is `(L_lighter + 0.05) / (L_darker + 0.05)`.

**Worked example 1 — muted text #6b7891 on a white card #ffffff** (the colour of every `label`,
`th`, helper sentence and `.detail`; `style.css:3`, `:58`, `:90`, `:121`):

```
R = 107/255 = 0.419608  →  ((0.419608 + 0.055)/1.055)^2.4 = (0.449865)^2.4 = 0.147075
G = 120/255 = 0.470588  →  ((0.470588 + 0.055)/1.055)^2.4 = (0.498188)^2.4 = 0.187860
B = 145/255 = 0.568627  →  ((0.568627 + 0.055)/1.055)^2.4 = (0.591116)^2.4 = 0.283181
L(fg) = 0.2126(0.147075) + 0.7152(0.187860) + 0.0722(0.283181)
      = 0.031268 + 0.134358 + 0.020446 = 0.186072
L(bg) = 1.000000
ratio = (1.000000 + 0.05) / (0.186072 + 0.05) = 1.05 / 0.236072 = 4.4478  →  4.45:1
required for normal text: 4.5:1  →  FAIL (by 0.05, about 1.2%)
```

**Worked example 2 — input border #dde5f0 on the white field #ffffff** (`style.css:4`, `:60-61`):

```
L(#dde5f0): R 0.723047, G 0.783527, B 0.871383
L = 0.2126(0.723047) + 0.7152(0.783527) + 0.0722(0.871383)
  = 0.153720 + 0.560347 + 0.062914 = 0.776981
ratio = (1.000000 + 0.05) / (0.776981 + 0.05) = 1.05 / 0.826981 = 1.2697  →  1.27:1
required for a non-text UI boundary: 3:1  →  FAIL
```

**Worked example 3 — a passing pair, navy headings #12386b on #ffffff** (`style.css:7`, `:27-28`):

```
L(#12386b): R 0.006052, G 0.039524, B 0.147075
L = 0.2126(0.006052) + 0.7152(0.039524) + 0.0722(0.147075)
  = 0.001287 + 0.028268 + 0.010619 = 0.040174
ratio = 1.05 / 0.090174 = 11.6443  →  11.64:1  →  PASS (≥ 4.5:1)
```

Table 5.1 lists every text pair the client actually uses. The luminances are printed so each ratio
can be re-derived with the formula above.

**Table 5.1 — text contrast (WCAG 2.1 SC 1.4.3, normal text: 4.5:1)**

| Used for (selector) | Foreground | Background | L fg | L bg | Ratio | Result |
|---|---|---|---|---|---|---|
| Body copy (`body`, `style.css:20`, `:19`) | `#12203a` | `#f6f8fb` | 0.0147 | 0.9369 | 15.26:1 | pass |
| Body copy on a card (`style.css:52`) | `#12203a` | `#ffffff` | 0.0147 | 1.0000 | 16.24:1 | pass |
| Headings h1–h3 (`style.css:27-29`) | `#12386b` | `#ffffff` | 0.0402 | 1.0000 | 11.64:1 | pass |
| Headings on the page background | `#12386b` | `#f6f8fb` | 0.0402 | 0.9369 | 10.94:1 | pass |
| Primary button, active tab (`style.css:46`, `:70`) | `#ffffff` | `#12386b` | 1.0000 | 0.0402 | 11.64:1 | pass |
| Primary button hover (`style.css:72`) | `#ffffff` | `#1a4a86` | 1.0000 | 0.0684 | 8.87:1 | pass |
| Ghost button label (`style.css:74`) | `#12386b` | `#ffffff` | 0.0402 | 1.0000 | 11.64:1 | pass |
| Info note (`style.css:96`) | `#12386b` | `#eef3f9` | 0.0402 | 0.8912 | 10.44:1 | pass |
| Success note and open badge (`style.css:94`, `:104`) | `#1b5e20` | `#eaf5ea` | 0.0834 | 0.8874 | 7.03:1 | pass |
| Error note (`style.css:95`) | `#8e1f1f` | `#fdecec` | 0.0683 | 0.8693 | 7.77:1 | pass |
| Closed badge (`style.css:105`) | `#7a4b00` | `#fff8e6` | 0.0917 | 0.9411 | 6.99:1 | pass |
| Danger button, ended countdown (`style.css:76`, `:117`) | `#c62828` | `#ffffff` | 0.1368 | 1.0000 | 5.62:1 | pass |
| Placeholder (UA default, measured `rgb(117,117,117)`) | `#757575` | `#ffffff` | 0.1779 | 1.0000 | 4.61:1 | pass |
| **Muted text on a card**: `label`, `th`, `.muted`, `.detail`, `.cap`, `.u`, `.empty`, draft badge (`style.css:31`, `:58`, `:90`, `:103`, `:113`, `:116`, `:121`, `:130`) | `#6b7891` | `#ffffff` | 0.1860 | 1.0000 | **4.45:1** | **fail** |
| **Muted text on the page background**: `.who` (`style.css:47`) | `#6b7891` | `#f6f8fb` | 0.1860 | 0.9369 | **4.18:1** | **fail** |
| **Muted text on a selected row**: `.choice.on .detail` (`style.css:87`, `:90`) | `#6b7891` | `#eef3f9` | 0.1860 | 0.8912 | **3.99:1** | **fail** |

The failure is broad because the token is broad: `#6b7891` is the colour of **every form label**
(`style.css:58`), every table header (`:121`), every helper sentence (`.muted`), every option detail
(`:90`), every countdown caption and unit (`:113`, `:116`), the empty states (`:130`) and the
account line in the header (`:47`). It is 0.05 short on white and clearly short on the tinted
backgrounds. The fix is a darker token; the document does not make the change, because the design
group does not edit the implementation (`TEAM.md` §2) — it records the defect.

**Where contrast passes.** Body, headings, primary and secondary actions, the four semantic tones
(success, error, info, closed) and the countdown numerals all exceed 4.5:1. The disabled state
(`opacity: .45`, `style.css:73`) is exempt from SC 1.4.3 as an inactive component; it is still
readable as a disabled control because of the cursor and the surrounding layout, but the client does
not explain *why* a particular button is disabled.

#### 4.2.2 Non-text contrast (SC 1.4.11)

Table 5.2 computes the non-text pairs that carry information or identify a component.

**Table 5.2 — non-text contrast (WCAG 2.1 SC 1.4.11: 3:1)**

| Component | Foreground | Background | L fg | L bg | Ratio | Result |
|---|---|---|---|---|---|---|
| Text-field boundary (`style.css:60-61`) | `#dde5f0` | `#ffffff` | 0.7770 | 1.0000 | 1.27:1 | **fail** |
| Card and unselected choice row boundary vs page (`style.css:52`, `:83`) | `#dde5f0` | `#f6f8fb` | 0.7770 | 0.9369 | 1.19:1 | **fail** |
| Author focus ring over white (`style.css:63`) | `#bacce1` (composited rgba) | `#ffffff` | 0.5906 | 1.0000 | 1.64:1 | **fail** |
| Focused input border (`style.css:63`) | `#3a6ea8` | `#ffffff` | 0.1488 | 1.0000 | 5.28:1 | pass |
| Selected row fill as an extra cue (`style.css:87`) | `#eef3f9` | `#ffffff` | 0.8912 | 1.0000 | 1.12:1 | **fail** (see note) |
| Result bar fill vs track (`style.css:127-128`) | `#3a6ea8` | `#eef1f6` | 0.1488 | 0.8774 | 4.67:1 | pass |
| Badge border (`style.css:102-105`) | `#bfe0c0` | `#ffffff` | 0.6819 | 1.0000 | 1.43:1 | **fail** (decorative) |

**Result for 1.4.11: fail.** The boundary of every text field is the only thing that identifies it,
because the browser's default border is replaced (`style.css:59-62`), and at 1.27:1 that boundary
is not perceivable enough for the requirement. The selected row's faint fill fails on its own, but
the component's *state* is also carried by a border that changes to `#12386b` (11.64:1) and by the
checked radio, so the state passes even though the fill does not. The author focus ring is visible
(2 px solid, plus a border colour change) but at 1.64:1 it would fail a focus-appearance contrast
criterion; WCAG 2.1's SC 2.4.7 does not set a numeric minimum, which is why V10/V11 separate
"visible" from "strong".

#### 4.2.3 Labels on inputs (SC 1.3.1, 3.3.2, 4.1.2)

Measured on the real client by reading `input.labels` and `aria-label` for every visible field:

| Screen | Visible fields | Fields with a programmatic label |
|---|---|---|
| Sign in (step 1) | 2 | 2 (`LoginView.vue:65-70`, `for`/`id`) |
| Sign in (step 2) | 1 | 1 (`LoginView.vue:83-85`) |
| Vote — option radios | 3 | 3 (each radio is wrapped by a `<label>`, `VoteView.vue:165-174`) |
| Vote — receipt lookup | 1 | 1 (`VoteView.vue:191-192`) |
| Administration — default view | 4 | **0** (`AdminView.vue:295-309`) |
| Administration — with the "New form" panel open | 8 | **0** (`AdminView.vue:235-249` plus the four above) |
| Administration — add-option row (draft form only) | 2 | **0** (`AdminView.vue:347-357`) |

The Administration template writes the label as a **sibling** of the input with no `for` attribute
and no wrapping label — for example `<label>Closes</label><input v-model="editing.closesAt"
type="datetime-local" />` (`AdminView.vue:298-300`). A sighted user reads the label; a screen reader
announces an unlabelled date or text field. This is a Level A failure of both SC 1.3.1 (the visual
relationship is not programmatic) and SC 3.3.2 (no label or instruction is associated), and it
affects the only screen an administrator uses to change anything. There is no `aria-label`,
`aria-labelledby` or `title` fallback anywhere in the client: a search of `app/web/src` for
`aria-` or `role=` returns nothing.

The radio group is a smaller version of the same problem: each option has an accessible name
(pass), but the **question** the radios answer is a paragraph — `<p class="muted">Choose one
option:</p>` (`VoteView.vue:164`) — not a `<fieldset>`/`<legend>`, and the measured count of
`fieldset` elements is 0. The form's title is a heading earlier in the card, so the context is
visible but not programmatically bound to the group.

#### 4.2.4 Keyboard operability (SC 2.1.1, 2.4.3)

The client fails SC 2.1.1 on its most important interaction. On the Vote, Results and Administration
screens, **selecting a form is a `div` with a click handler**:

- Vote: `<div v-for="form in forms" class="choice" @click="pick(form)">` (`VoteView.vue:119-123`)
- Results: the same pattern (`ResultsView.vue:62-66`)
- Administration: the same pattern (`AdminView.vue:260-264`)

None of them has `role`, `tabindex` or an equivalent control. Measured on the running client:

```
div.choice            tabIndex = -1     role = null     cursor = "pointer"
Tab sequence on Vote: Vote → Results → Sign out → Refresh → (radio group) → Receipt field → body
Tab sequence on Administration: New form → Refresh → Opens → Closes → Title → Note → Save changes → Close session
```

The pointer cursor shows that the elements are meant to be clicked; the tab sequence shows they
cannot be reached. A keyboard-only user can read the page and even vote in the **default** form,
because the first form is selected automatically (`VoteView.vue:40-42`), but cannot switch to the
second form on any screen, and cannot select a form to administer. SC 4.1.2 also fails: the click
behaviour has no role, name or state exposed to assistive technology.

Everything else that is interactive is a native control and behaves correctly: the tabs, sign-out,
refresh, create, save, open/close and delete buttons are native `<button>`s; the option selector is
a native radio group in a shared `name` (`VoteView.vue:169`), so arrow-key selection works; the
two sign-in steps are native `<form>` elements with submit buttons
(`LoginView.vue:63`, `:77`), so Enter submits them (the receipt checker is a plain `div` with a
button, so Enter does nothing there — `VoteView.vue:187-194`). The measured tab order follows the
visual order (V26), and the only control absent from a tab sequence because it is disabled is the
sign-in Continue button before the fields are filled, which is correct.

#### 4.2.5 Focus visibility (SC 2.4.7)

- **Text fields:** a custom focus style is defined for `input`, `select` and `textarea` only
  (`style.css:63`): a 2 px translucent blue outline plus a border colour change to `#3a6ea8`
  (5.28:1 against white). Measured: `outline: solid 2px rgba(58,110,168,0.35)`, border
  `rgb(58,110,168)`. **Visible — pass**, although the ring alone is 1.64:1 (§4.2.2).
- **Buttons:** there is **no author focus rule**; the client relies on the user agent. Measured in
  Edge: `outline: auto 1px rgb(16,16,16)`, which is visible on both the white cards and the navy
  filled buttons. **Visible in the tested browser — partial**, because visibility depends on the
  browser's default drawing and the design group cannot demonstrate it for other browsers.
- **Screen changes:** activating a tab swaps the content under `v-if` (`App.vue:60-65`) but focus
  stays on the tab button and nothing announces the new content: measured `main` landmarks = 0,
  `aria-live` regions = 0. The user must re-orient by exploring from the header. **Fail** for the
  navigation experience as a whole (SC 2.4.3) and for status messages (SC 4.1.3) (V29).

#### 4.2.6 Text resizing (SC 1.4.4) and reflow (SC 1.4.10)

- **200% zoom:** the browser zoom equivalent (640 CSS px on a 1280 px window) reflows without a
  horizontal scrollbar on all three screens: measured `scrollWidth` 625 ≤ 640. **Pass** at 200% (V30).
- **Text-only resizing:** every font size in the client is an absolute pixel value — `body` 15 px
  (`style.css:21`), h1 22 px, h2 17 px, h3 15 px (`:27-29`), `.muted`/labels 13 px (`:31`, `:58`),
  controls 14 px (`:60`, `:69`), badges 11.5 px (`:100`), countdown caption 12.5 px and unit 12 px
  (`:113`, `:116`), table header 12.5 px (`:121`) — and the root font size is never used. Measured:
  setting the document root to 32 px leaves the computed body font size at 15 px. A user who raises
  the browser's default font size gets **no larger text at all**; only page zoom works.
  **Fail** (SC 1.4.4, which requires text to be resizable without assistive technology beyond
  zoom changes) (V31).
- **320 CSS px reflow:** Vote and Results reflow (`scrollWidth` 305 ≤ 320). **Administration does
  not**: measured `scrollWidth` 399, caused by the audit table's fixed column widths
  (130 + 110 + 150 px, `AdminView.vue:395`) plus cell padding. A 320 px-wide user must scroll
  horizontally to read the audit trail (SC 1.4.10). **Partial** across the client, **fail** on the
  Administration screen (V32).

#### 4.2.7 Language of the page and status messages (SC 3.1.1, 4.1.3)

- **Language:** `<html lang="en">` (`app/web/index.html:2`); measured `document.documentElement.lang
  === "en"`. Individual phrases are English. **Pass** SC 3.1.1 (V13). The mixed date formats
  (`11/29/2026` versus `29 Nov 2026`) are a consistency defect, not a language-of-page failure.
- **Status messages:** the client creates, updates and removes status and error banners without any
  live-region semantics: measured `[aria-live]`, `[role="status"]`, `[role="alert"]` = **0**. The
  banners are plain `<div>`s (`App.vue:58`; `LoginView.vue:61`; `VoteView.vue:101-102`;
  `AdminView.vue:220-221`; `ResultsView.vue:52`), and the countdown updates a number every second
  with no announcement strategy. A screen-reader user who is not already looking at the banner is
  never told that a ballot was recorded, that a save failed, or that a session ended. **Fail**
  SC 4.1.3 (AA) (V34).

#### 4.2.8 Where the client falls short — plain summary

No conformance claim is made, because failures at both Level A and Level AA exist:

| Clause | Level | Failure |
|---|---|---|
| 1.4.3 Contrast (Minimum) | AA | Muted text 4.45:1 / 4.18:1 / 3.99:1 against the 4.5:1 minimum (Table 5.1) |
| 1.4.11 Non-text Contrast | AA | Text-field boundaries at 1.27:1 against the 3:1 minimum (Table 5.2) |
| 1.4.4 Resize Text | AA | All type is fixed in px; the user's font-size preference is ignored (V31) |
| 1.4.10 Reflow | AA | Administration does not reflow at 320 px (audit table, 399 px) (V32) |
| 2.4.7 Focus Visible | AA | Visible in the tested browser only through the user agent's default on buttons (V28) |
| 4.1.3 Status Messages | AA | No live regions anywhere (V34) |
| 1.3.1 Info and Relationships | A | Administration inputs unlabelled; no group label for the radio group; no main landmark (V17, V18, V24) |
| 2.1.1 Keyboard | A | Form selection is pointer-only on all three screens (V25) |
| 3.3.2 Labels or Instructions | A | Same label failure as 1.3.1 (V17) |
| 4.1.2 Name, Role, Value | A | Clickable `div` form rows expose no role, name or state (V25) |
| 2.4.1 Bypass Blocks | A | No skip link and no `main` landmark (measured: 0 and 0) (V24) |

The passing checks matter too: the language is declared, the sign-in and receipt fields are
properly labelled, the option radios are properly labelled, headings are ordered, tables are marked
up as tables, no image needs alternative text, no content flashes, primary and semantic colours are
well above 4.5:1, the countdown is legible at 11.64:1, focus is visible in the browser we tested,
200% zoom reflows, and the destructive administrator actions are all confirmed before they run.

### 4.3 ISO 9241-110 dialogue principles

The seven principles are assessed as **design intent and observed behaviour**, not as a validated
conformance claim: no usability test with representative users was conducted, so applicability and
user satisfaction are not measured. The evidence is the code plus the measured behaviour above.

| Principle | How it is applied | Where it is only partly met |
|---|---|---|
| **1. Suitability for the task** | The voter's task is three steps and one decision (sign in → select form → choose option → cast); the administrator's five tasks for one selected form are on one screen so context is not lost between them (`AdminView.vue:219-406`); results are closed-only so the published screen matches the task of reading a result (`ResultsView.vue:18`) | A voter cannot see a form's options before the window opens or after it ends, although "each form presents options" is a stated need (CR-2); non-votable forms are still listed and clickable (`VoteView.vue:118-130`); account provisioning has no screen, so the administrator's real task of setting up a voter is impossible from the client (V50); the Administration page is 2,082 px with five equal cards and no in-page navigation |
| **2. Self-descriptiveness** | The interface explains its non-obvious rules in place (live counts administrator-only, options frozen, live-window rule, results policy, demo code, receipt limits — cited in H10); every server refusal is a full English sentence (§5.1); every card has a heading that states its content | The Administration fields are unlabelled to assistive technology (V17); internal identifiers and status words are shown (`#1`, `invariant holds`, `vote.accepted`, `#id created`); "phase" vocabulary and "status" vocabulary conflict (§4.1 H2, H4); two date conventions appear on one screen (V61) |
| **3. Conformity with expectations** | Buttons look and behave like buttons; native radio, native date input, native confirm dialogs; the table looks like a table; the primary action is at the end of the reading order; a receipt is shown in large type where a user expects it | Form rows look clickable (`cursor: pointer`, hover border, selected tint) but are not controls in the platform sense — they cannot be focused or activated by keyboard, which breaks the expectation a desktop user brings (V25); the countdown for a draft form advertises "Voting closes in" while the form refuses ballots (V42); "closed" means two different things (H2, H4); "already voted" is green success styling (V56); `datetime-local` rendering contradicts the en-GB dates |
| **4. Learnability** | One consistent card layout, one primary action per card, the first form selected automatically, every form's window visible in the list, and explanatory sentences where a rule is surprising; a new user can complete the voter path without instruction | The only cue that a form row is a selector is the highlight and the pointer cursor — no button affordance, no "Select", no chevron; the receipt checker is a second, unrelated task at the bottom of the Vote screen (`VoteView.vue:187-203`); no help or onboarding; the Administration screen's five cards have no in-page navigation, so a new administrator must scroll to discover the live count and the audit trail |
| **5. Controllability** | The user can start over, cancel, sign out, refresh, re-read live counts, and choose when to close a session; every in-flight action disables its button so the user cannot double-submit (`LoginView.vue:72`, `:94`; `AdminView.vue:315`) | Input method limits control: keyboard users cannot select a form (V25); the one irreversible action (casting) has no review step (H3); unsaved administrator edits are lost on tab change or sign-out without a warning (H3); error banners cannot be dismissed and can appear off-screen (V37); an expired session ends the task with no warning and no extension (`config.js:22`; `App.vue:30-33`) |
| **6. Error tolerance** | The server refuses every state that would corrupt the record (§1.3); destructive actions are confirmed; message text names the cause and, where known, the remedy; an already-voted voter is reassured, not scolded; a refused second ballot never writes a second ballot (`voteService.js:16-32`, `api C6`) | A refused save wipes the values typed into the editor (`AdminView.vue:122-125`; measured V38); errors are shown far from the offending field and off-screen (V38); there is no client-side validation of the window before the request; a network failure prints the browser's own error text (`api.js:18-25`); the voter's selected choice is cleared after a refused vote (`VoteView.vue:79-83`); the catch-all blocked-state branch gives a wrong explanation for an unknown code (`VoteView.vue:160`) |
| **7. Individualisation** | The interface adapts to the **role**: an administrator gets the third tab and the administration view, a voter does not (`App.vue:46-49`, `:64`) — the only adaptation in the client | There is no user-level adaptation at all: no display preferences, no saved state, no remembered form, no text-size or contrast control, no language choice (English is pinned, `index.html:2`), no per-user defaults for the window editor, no personal history. Any adaptation the user needs must come from the browser or operating system. This is the weakest principle and is recorded as a deliberate non-goal (§6) rather than presented as a strength |

---

## 5 Error and empty-state design

### 5.1 How a refusal reaches the user

The chain is the same for every refusal:

1. A server rule returns an `AppError` carrying an HTTP status, a machine **code** and an English
   **message** (`app/server/src/errors.js:2-14`; the JSON shape `{error, message}` is produced at
   `app/server/src/index.js:40-43`).
2. `api.js` turns a non-2xx response into an `Error` whose `message` is the server's message and
   whose `code` is the server's code (`app/web/src/api.js:34-39`). A 401 also clears the token and
   calls the unauthorised handler (`:30-33`), which produces the "Your session has ended." message
   (`App.vue:30-33`).
3. The view catches the error and writes `e.message` into a single `error` ref
   (`LoginView.vue:28-31`; `VoteView.vue:79-83`; `ResultsView.vue:29-32`; `AdminView.vue:100-105`).
4. A banner at the top of that view renders the text verbatim (`LoginView.vue:61`;
   `VoteView.vue:101`; `ResultsView.vue:52`; `AdminView.vue:220`). The banner is styled as
   `.note.err` (`style.css:95`) at 7.77:1 contrast, and it is not a live region (§4.2.7).

The good consequence of this chain is that the administrator sees the **server's own sentence**,
not a generic failure. The bad consequences are that the message has no field association, appears
at the top of a long page, and disappears the moment another action starts (V37, V38).

### 5.2 Refusal codes and the message the user sees

Every refusal the client can display is listed with the exact text. "Rendered at" is the banner
element; all four banners use the same class.

**Sign-in refusals** (`LoginView.vue:61`):

| Code | HTTP | User-visible message (verbatim) | Raised at |
|---|---|---|---|
| `invalid_credentials` | 401 | "Username or password is incorrect" | `authService.js:28`, `:37` |
| `account_locked` | 403 | "This account is locked after repeated failures" | `authService.js:32` |
| `sms_failed` | 502 | "The verification code could not be sent. Try again later" | `authService.js:54-55` |
| `unknown_challenge` | 401 | "Challenge not found" | `authService.js:71` |
| `challenge_used` | 401 | "This code has already been used" | `authService.js:72` |
| `challenge_expired` | 401 | "This code has expired" | `authService.js:73-74` |
| `invalid_otp` | 401 | "The verification code is incorrect" | `authService.js:84` |
| `missing_fields` | 400 | "username and password are required" / "challengeId and code are required" | `authService.js:20`, `:68` |
| `not_authenticated` | 401 | not shown as an error when a session expires; the banner says "Your session has ended. Please sign in again." | `middleware/auth.js:9`; `App.vue:32` |

**Voting refusals** (`VoteView.vue:101`). Some are also expressed as a **state**, not an error, when
the form view is loaded (see Table 5.3):

| Code | HTTP | User-visible message (verbatim) | Raised at |
|---|---|---|---|
| `already_voted` | 409 | "You have already voted in this form" | `eligibility.js:14` |
| `voting_ended` | 409 | "Voting has ended" | `window.js:48` |
| `voting_not_started` | 409 | "Voting has not started yet" | `window.js:45` |
| `form_not_open` | 409 | "This form is not open for voting" | `window.js:38` |
| `not_eligible` | 403 | "You are not entitled to vote in this form" | `eligibility.js:11` |
| `option_not_in_form` | 400 | "That option is not on this form" | `eligibility.js:22` |
| `missing_fields` | 400 | "formId and optionId are required" | `voteService.js:22` |
| `form_not_found` | 404 | "No such form" | `voteService.js:38` |

**Administration refusals** (`AdminView.vue:220`):

| Code | HTTP | User-visible message (verbatim) | Raised at |
|---|---|---|---|
| `window_would_stop_voting` | 409 | "This change would stop voting on a live form. Use \"close the session\" instead" | `formService.js:127-128` |
| `form_closed` | 409 | "A closed form can no longer be edited" | `formService.js:109` |
| `form_has_ballots` | 409 | "This form has N recorded ballot(s) and cannot be deleted" | `formService.js:154-155` |
| `options_locked` | 409 | "Options cannot change while the form is open" (or "…closed") | `formService.js:236`, `:274` |
| `duplicate_option` | 409 | "That option already exists" | `formService.js:239` |
| `invalid_label` | 400 | "The option label is too short" | `formService.js:229`, `:258` |
| `not_enough_options` | 409 | "A form needs at least two options to open" | `formService.js:295` |
| `invalid_transition` | 409 | "Cannot go from draft to closed" (the two status names are filled in) | `formService.js:291` |
| `invalid_title` | 400 | "The title needs at least 3 characters" / "The title is too long" | `formService.js:64-65` |
| `invalid_dates` | 400 | "A start time is required" / "An end time is required" / "The end time must be after the start time" | `window.js:65-69` |

**Refusals that leak a raw code or browser text** (`api.js:35`):

| Situation | What the user sees | Why |
|---|---|---|
| An unhandled server fault | `internal_error` | `index.js:48` sends the code with no message; `api.js:35` falls back to the code |
| Malformed JSON body | `bad_json` | `index.js:44-46` sends the code only |
| Unknown API path | `not_found` | `index.js:37` sends the code only |
| Network unavailable or the server is down | the browser's message, e.g. "Failed to fetch" | `api.js:18-25` does not wrap `fetch` |

**Refusals a voter cannot reach through the client** (no UI, or filtered out before the request):
`results_not_published` (the Results screen only requests closed forms, `ResultsView.vue:18`;
server raises it at `reportService.js:19`), and the account-provisioning codes
(`invalid_username`, `invalid_name`, `invalid_phone`, `invalid_role`, `username_taken`,
`phone_taken` — `formService.js:178-193`), because the client has no provisioning screen or API
method (`api.js:43-71`); and `forbidden_role` ("Administrator only", `middleware/auth.js:18`) and
`user_not_found` ("No such user", `authService.js:126`), which the client can only reach if the
account's role or existence changes while it is signed in. This is exactly the evidence for V50 in §7.

### 5.3 Refusal expressed as state, not error (Table 5.3)

When the form view loads, the server returns `canVote` and a `blockedBy` reason
(`formService.js:46-57`). The client translates each into a note above the ballot rather than an
error banner (`VoteView.vue:147-161`):

| `blockedBy` (or `hasVoted`) | Note shown (verbatim) | Tone | Note |
|---|---|---|---|
| `hasVoted` true | "You have already voted in this form. A second ballot is not possible." | green `.note ok` | The state is positive news, but green means "success" everywhere else; the tone conflicts with the message (V56) |
| `voting_not_started` | "Voting has not started yet — the countdown above shows when it opens." | blue `.note info` | Good: it points at the countdown |
| `voting_ended` | "Voting has ended for this form." | blue `.note info` | The countdown above says "Voting closed" and Results may still say nothing is published — three statements about the same instant |
| `form_not_open` | "This form is not currently accepting ballots." | blue `.note info` | For a form whose window is running but whose status is `draft`, the countdown above says "Voting closes in…" (V42) |
| `not_eligible` | "You are not entitled to vote in this form." | blue `.note info` | Correct for the intended case |
| any other code (fallback) | "You are not entitled to vote in this form." | blue `.note info` | The branch is a catch-all (`VoteView.vue:160`), so an unrecognised future code is explained wrongly |
| `already_voted` as a `blockedBy` value | never rendered | — | `hasVoted` is checked first (`VoteView.vue:147`), so the `blockedBy` value cannot be shown; harmless today, but dead logic |

### 5.4 Empty states

| Empty state (verbatim) | When it appears | Assessment |
|---|---|---|
| "No forms are available yet." (`VoteView.vue:116`) | `forms.length === 0` | The same message is shown **during the first request**, because there is no loading flag (V52). It also appears for a voter whose account is on no form's roll, which is a different situation with the same words |
| "No forms yet." (`AdminView.vue:258`) | No forms exist | Short and adequate; the next action ("New form") is visible in the card header |
| "No form has closed yet, so there is nothing to publish. Results appear here once a session is closed — live counts are not shown outside the administration screen." (`ResultsView.vue:54-57`) | No closed form | The best empty state in the client: it explains the rule as well as the absence. It is also shown during the first request (V52). It does not help a voter whose form's window has ended but whose session is still open |
| "No options yet." (`AdminView.vue:345`) | Selected form has no options | Adequate; the add-option row follows it only for a draft (`:347`) |
| "Not read yet." (`AdminView.vue:385`) | Live count not requested | A deliberate "not read" state rather than an empty one; with no timestamp, a stale count is indistinguishable from a fresh one (H1) |
| "No audit entries yet." (`AdminView.vue:405`) | Empty audit trail | Adequate |
| "No ballot carries that code." (`VoteView.vue:201`) | Receipt lookup found nothing | Correctly a neutral result in muted text, not an error banner |
| (no dedicated state) | Closed form with zero ballots | The table shows zeros and the meta line reads "0 ballot(s) counted from 0 recorded · turnout 0% of N on the roll"; accurate, but no sentence distinguishes "no ballots" from "count failed" |

---

## 6 Deliberate non-goals

These are stated rather than presented as met. Each is verifiable by absence in the source.

| Non-goal | Evidence that it is absent | Consequence recorded |
|---|---|---|
| **Mobile-specific layout** | `style.css` contains no `@media` query at all and no viewport-dependent rule; the only responsive mechanisms are `flex-wrap` (`:36`, `:65`, `:109`, `:132`) | At 320 px the Vote and Results screens happen to reflow, but Administration overflows to 399 px because of the audit table (§4.2.6, V32). No touch-target or viewport-specific design was attempted |
| **Dark mode** | No `prefers-color-scheme` rule and no theme switch; the palette is fixed in `:root` (`style.css:1-13`) | The client is light-only; a user who needs a dark or high-contrast presentation must use an operating-system or browser feature |
| **Localisation beyond English** | `<html lang="en">` fixed (`index.html:2`); every visible string is a literal in the templates; dates are pinned to `en-GB` (`datetime.js:40-48`) | English-only is honest, but it is not fully consistent: `datetime-local` controls format themselves in the browser's locale (V61), so even the English build shows two date conventions |
| **Animation / motion** | No `@keyframes`, `animation` or `transition` declaration in `style.css`; the countdown updates by replacing text (`Countdown.vue:52-64`) | Nothing flashes and nothing moves (SC 2.3.1 passes), but there is also no loading indicator, which is part of the false-empty-state problem (V52) |
| **Routing, URLs, deep links** | No router dependency; `view` is component state (`App.vue:10`) | Back/Forward and bookmarks do not address a screen or a form; refresh signs the user out because the token is memory-only (`api.js:9-15`; `App.vue:30-33`) |
| **Account provisioning UI** | No user-related method in `api.js:43-71`; no user screen in `AdminView.vue` | The server can provision (`routes/admin.js:59-65`) but the delivered client cannot; a real deployment cannot create a voter from the UI (V50) |
| **Password change or reset** | No view, no API method (`api.js:43-71`), no server route | A voter who forgets a password has no self-service path; the client offers no message saying so |
| **Search, sort, filter, pagination** | The forms lists render all rows (`VoteView.vue:118-130`, `AdminView.vue:259-273`); the audit list is capped at 60 by the client (`AdminView.vue:68`) | Small deployments are fine; larger ones are not supported |
| **Preferences / personalisation** | No settings screen, no storage of preferences, no user profile view | ISO 9241-110 individualisation is the weakest principle (§4.3) |
| **Help / documentation in the client** | No help view, no route, no tooltip; only inline explanatory sentences | H10 is only partly satisfied (§4.1) |
| **Print styles** | No `@media print` rule in `style.css` | Results cannot be printed as a clean tally; the browser will print the navigation and bars |
| **Offline / PWA** | No service worker, no manifest | The client requires the server for every screen, including the countdown's form data |
| **Images and icons** | No `<img>`, no icon font, no SVG in the client (measured 0 images) | Nothing needs alternative text (SC 1.1.1 passes), and the interface is text-only by design |
| **A usability test programme** | No test script, no participant record, no findings register; the process chapter records that none was carried out | Every usability statement in this document is an inspection or a measurement of the delivered build, not a user study; efficacy and satisfaction are not measured |

---

## 7 Verification table

One row per check. "Clause" is the standard clause or the requirement; "Evidence" is a
`file:line` citation, a computed value, or a measured observation from the runs described in the
header (the re-usable expressions are in Appendix A). Result is pass / partial / fail —
**there is no blank row: a check that could not be verified is a fail.** Measured values were taken
on the built client at 1254 × 847 CSS px. Rows lettered **A**–**I** are group separators, not checks;
every check row is numbered V1–V69.

| ID | Claim checked | Clause | Evidence | Result |
|---|---|---|---|---|
| **A** | **Colour and contrast** | **WCAG 2.1 SC 1.4.3, 1.4.11** | **computed from `style.css` hex values** | |
| V1 | Body text is legible on the page background | 1.4.3 | `#12203a` on `#f6f8fb` = 15.26:1; `style.css:20`, `:19`; Table 5.1 | pass |
| V2 | Body and heading text is legible on cards | 1.4.3 | `#12203a` on `#ffffff` = 16.24:1; `#12386b` on `#ffffff` = 11.64:1; `style.css:27-28`, `:52` | pass |
| V3 | Primary actions and the active tab are legible | 1.4.3 | `#ffffff` on `#12386b` = 11.64:1; hover `#1a4a86` = 8.87:1; `style.css:46`, `:68-72` | pass |
| V4 | Secondary text meets the 4.5:1 minimum on a card | 1.4.3 | `#6b7891` on `#ffffff` = 4.45:1 (worked calculation, §4.2.1); labels `style.css:58`, table headers `:121`, `.detail` `:90`, `.cap` `:113`, `.u` `:116`, empty `:130`, draft badge `:103` | fail |
| V5 | Secondary text meets 4.5:1 on the page background | 1.4.3 | `#6b7891` on `#f6f8fb` = 4.18:1; `.who` `style.css:47` | fail |
| V6 | Secondary text meets 4.5:1 on a selected row | 1.4.3 | `#6b7891` on `#eef3f9` = 3.99:1; `style.css:87`, `:90` | fail |
| V7 | Semantic status colours are legible | 1.4.3 | success 7.03:1, error 7.77:1, info 10.44:1, closed badge 6.99:1, red 5.62:1; `style.css:94-96`, `:105`, `:11`, `:117` | pass |
| V8 | Placeholder text is legible | 1.4.3 | measured UA placeholder `rgb(117,117,117)` = `#757575` on white = 4.61:1; no author placeholder rule in `style.css` | pass |
| V9 | Text-field boundaries meet 3:1 non-text contrast | 1.4.11 | `#dde5f0` border on `#ffffff` fill = 1.27:1 (worked calculation, §4.2.1); `style.css:4`, `:60-61` | fail |
| V10 | Input focus is visible | 2.4.7 | measured `outline: solid 2px rgba(58,110,168,0.35)` plus border `rgb(58,110,168)` = 5.28:1; `style.css:63` | pass |
| V11 | The author focus ring alone is a strong indicator | 1.4.11 | ring composited over white = `#bacce1` = 1.64:1 against the 3:1 minimum; `style.css:63` | fail |
| V12 | The result bar meets 3:1 against its track | 1.4.11 | `#3a6ea8` fill on `#eef1f6` track = 4.67:1; `style.css:127-128`; numeric share also given (`ResultsView.vue:94`) | pass |
| **B** | **Structure, labels and semantics** | **WCAG 2.1 SC 3.1.1, 1.3.1, 3.3.2, 1.1.1, 2.4.1, 3.2.3** | | |
| V13 | The page declares its language | 3.1.1 | `<html lang="en">` `app/web/index.html:2`; measured `documentElement.lang === "en"` | pass |
| V14 | Sign-in fields have programmatically associated labels | 1.3.1, 3.3.2 | 3 of 3; `for`/`id` pairs `LoginView.vue:65-70`, `:83-85`; measured `labels = 1` | pass |
| V15 | The receipt field has an associated label | 1.3.1, 3.3.2 | `VoteView.vue:191-192`; measured `labels = 1` | pass |
| V16 | Every option radio has an accessible name | 1.3.1, 4.1.2 | 3 of 3, label wraps input `VoteView.vue:165-174`; measured `labels = 1` | pass |
| V17 | Every administration input has a programmatic label | 1.3.1, 3.3.2 | 0 of 4 in the default view and 0 of 8 with the create panel open (measured); labels are siblings with no `for`/`id`: `AdminView.vue:295-309`, `:235-249`, `:347-357` | fail |
| V18 | The option radio group has a programmatic group label | 1.3.1 | measured `fieldset` count 0; the group prompt is a paragraph `VoteView.vue:164`; no `legend` | fail |
| V19 | Headings are ordered and describe their sections | 1.3.1, 2.4.6 | one `h1` "Ballot" `App.vue:40`, then `h2` per card (`VoteView.vue:112`, `ResultsView.vue:61`, `AdminView.vue:225`); measured h2 list per screen | pass |
| V20 | Tables are marked up as tables with header cells | 1.3.1 | `ResultsView.vue:81-98`; `AdminView.vue:394-404`; no `<caption>` or `scope` attributes | partial |
| V21 | Sign-in fields identify their input purpose to the browser | 1.3.5 | `autocomplete="username"` `LoginView.vue:66`; `current-password` `:70`; `one-time-code` `:85` | pass |
| V22 | No image requires alternative text | 1.1.1 | measured `img` count 0 in the whole client; no SVG or icon font | pass |
| V23 | Navigation and identification are consistent across screens | 3.2.3, 3.2.4 | header order identical `App.vue:43-54`; but vocabulary conflicts: phase words `datetime.js:71-75` against status words `AdminView.vue:269-270`; role printed raw `App.vue:52` | partial |
| V24 | There is a way to bypass repeated blocks | 2.4.1 | measured `main` landmarks 0, `skipLinks` 0; the only navigation is the header `App.vue:43-50` | fail |
| **C** | **Keyboard and focus** | **WCAG 2.1 SC 2.1.1, 2.4.3, 2.4.7, 4.1.2** | | |
| V25 | Every interactive control is reachable and operable by keyboard | 2.1.1, 4.1.2 | form rows are clickable `div`s with no role or tabindex: `VoteView.vue:119-123`, `ResultsView.vue:62-66`, `AdminView.vue:260-264`; measured `tabIndex = -1`, `role = null`, `cursor = pointer`; measured tab sequence skips them on all three screens | fail |
| V26 | Tab order follows visual order for focusable controls | 2.4.3 | measured sequences: Vote → Results → Sign out → Refresh → radio group → receipt field; Admin: New form → Refresh → opens → closes → title → note → Save → Close session | pass |
| V27 | The option group is operable without a pointer | 2.1.1 | native radios sharing `name="option"` `VoteView.vue:169`; arrow-key selection is native | pass |
| V28 | Focus is visible on buttons | 2.4.7 | no author rule (focus rules at `style.css:63` cover only input/select/textarea); measured UA default `auto 1px rgb(16,16,16)` | partial |
| V29 | A screen change moves focus and announces the new screen | 2.4.3, 4.1.3 | views swap under `v-if` `App.vue:60-65`; focus stays on the tab button; the tabs have no `aria-current`/`aria-selected` (`App.vue:44-49`); measured `main` 0 and live regions 0 | fail |
| **D** | **Resize, reflow and motion** | **WCAG 2.1 SC 1.4.4, 1.4.10, 2.3.1** | | |
| V30 | The layout survives 200% zoom | 1.4.4 | 640 CSS px equivalent: measured `scrollWidth` 625 ≤ 640 on Vote, Results and Administration | pass |
| V31 | Text can be resized independently of layout | 1.4.4 | every font size is px (`style.css:21`, `:27-29`, `:31`, `:43`, `:47`, `:58`, `:60`, `:69`, `:100`, `:113`, `:115-116`, `:121`, `:130`); measured root font-size 32 px leaves body at 15 px | fail |
| V32 | Content reflows at 320 CSS px | 1.4.10 | measured: Vote 305, Results 305, **Administration 399 > 320**; offender is the audit table with fixed columns 130/110/150 px `AdminView.vue:395` | partial |
| V33 | Nothing flashes or animates | 2.3.1 | no `@keyframes`, `animation` or `transition` in `style.css`; the countdown replaces text `Countdown.vue:52-64` | pass |
| **E** | **Messages, errors and time limits** | **WCAG 2.1 SC 4.1.3, 3.3.1, 3.3.3, 2.2.1** | | |
| V34 | Dynamic status and error messages are announced | 4.1.3 | measured `[aria-live]`, `[role=status]`, `[role=alert]` = 0; banners are plain divs `App.vue:58`, `LoginView.vue:61`, `VoteView.vue:101-102`, `AdminView.vue:220-221`, `ResultsView.vue:52` | fail |
| V35 | Errors are identified in text and a remedy is suggested when known | 3.3.1, 3.3.3 | verbatim server sentences, e.g. "This change would stop voting on a live form. Use \"close the session\" instead" `formService.js:127-128`; message table §5.2 | pass |
| V36 | An error is associated with the control that caused it | 3.3.1 | no `aria-describedby` or `aria-invalid` anywhere in `app/web/src`; one banner at the top of the view, e.g. `AdminView.vue:220` | fail |
| V37 | A refused save is visible where the save was clicked | usability | measured at scrollY 452: the `.note.err` banner's top is at viewport y = −352, i.e. off-screen, when Save changes was clicked; page height 2,082 px in an 847 px viewport | fail |
| V38 | A refused save preserves the values the administrator typed | usability | measured: the edited "Closes" value `2026-11-30T00:00` reverted to the stored `2026-12-06T15:23` after the refusal; `AdminView.vue:122-125` reloads the detail in the catch block | fail |
| V39 | A time limit is adjustable or the user is warned before it expires | 2.2.1 | OTP: 5-minute life `config.js:23`, absolute expiry time only `LoginView.vue:80`, no warning; session: 30 minutes `config.js:22`, message only after expiry `App.vue:30-33` | partial |
| **F** | **Behaviour the customer can see** | **CR-1 … CR-6, project rules** | | |
| V40 | A live countdown is on the voting screen | CR-5 | screenshot 03 shows "Voting closes in 5 d 23 h 59 m 55 s"; `Countdown.vue:19-40`; server supplies `remainingMs` `formService.js:8-22`; `api B1` | pass |
| V41 | At zero the screen re-checks the server and refuses a stale ballot | CR-5; round-01 D-2 | `Countdown.vue:24-30` emits `finished`, `VoteView.vue:66-67` re-reads; server refuses at `closes_at` `window.js:20-27`; `api D3` | pass |
| V42 | The countdown agrees with the form's administrative status | CR-5 | caption and number come from the window phase only `Countdown.vue:44-48`, `VoteView.vue:134-138`; a `draft` form inside its window shows "Voting closes in…" while the note says it is not accepting ballots `VoteView.vue:150-161`, badge `:29-33` | fail |
| V43 | The countdown and the results screen agree about "closed" | CR-5, project rule D-5 | countdown caption "Voting closed" for phase `ended` `Countdown.vue:44-48`; Results needs `status === 'closed'` `ResultsView.vue:18`; empty state "No form has closed yet" `:54-57` | fail |
| V44 | One ballot per voter per form is enforced and shown | CR-6 | roll check `voteService.js:46-52`, unique index `db.js:66`, `api C1`/`C2`/`C6`; client replaces the ballot with the status note `VoteView.vue:147-149` | pass |
| V45 | A voter cannot see a running count | project rule D-5 / P-3 | `ResultsView.vue:18` requests closed forms only; `reportService.js:18-20`; `VoteView.vue:100-204` has no count; `api E1`, `api E2` | pass |
| V46 | An administrator cannot be reached from a voter session | CR-4 | tab gated `App.vue:46-49` and view gated `:64`; server guard `routes/admin.js:13`; `api A10`, `api F1` | pass |
| V47 | Forms and their voting windows can be created and edited from the client | CR-4, CR-5 | screenshots 06/07 show the editor; `AdminView.vue:85-128`, `:291-316`; `api D1`, `api D2`, `api F8` | pass |
| V48 | The audit trail can be read from the client | CR-4 support | screenshot 09; `AdminView.vue:389-406` | pass |
| V49 | Live per-option counts can be read from the client | project rule P-3 | `AdminView.vue:364-386`; `formService.js:331-355`; `api E3`; but screenshot 08 does not show the table (V59) — no client-readable evidence of the rendered result | partial |
| V50 | Accounts (and so phone numbers) can be provisioned from the client | CR-6 | no user method in `api.js:43-71`; no user screen in `AdminView.vue`; server endpoint only `routes/admin.js:59-65`, `formService.js:173-217` | fail |
| V51 | A receipt remains available after the voter leaves the Vote screen | CR-3 | receipt is component state `VoteView.vue:18`, `:75-78`; cleared when another form is picked `:59-64`; view unmounted on tab change `App.vue:62-64` | fail |
| **G** | **Feedback and states** | **usability, WCAG 2.1 SC 3.3.4** | | |
| V52 | The first render is not mistaken for a real empty state | usability | no loading flag; initial `forms = []` renders "No forms are available yet." `VoteView.vue:14`, `:116`; Results renders "No form has closed yet…" `ResultsView.vue:13`, `:54-57` before the request resolves | fail |
| V53 | Success after voting is unambiguous and not duplicated | usability | screenshot 04 shows a green banner and a green card for the same event: the `.note ok` banner at `VoteView.vue:101-102` and the receipt card `:104-108`; text set at `:77` | partial |
| V54 | Destructive administrator actions are confirmed | 3.3.4 | `window.confirm` before remove option `AdminView.vue:151`, close session `:178`, delete form `:192` | pass |
| V55 | Empty and absent states are described in words | usability | seven states listed in §5.4, e.g. `VoteView.vue:116`, `:201`; `ResultsView.vue:54-57`; `AdminView.vue:258`, `:345`, `:385`, `:405` | pass |
| V56 | A non-error refusal is styled as status, not success | usability | "You have already voted in this form. A second ballot is not possible." is rendered with the green `.note ok` tone `VoteView.vue:147-149`, `style.css:94` | partial |
| **H** | **Screenshot evidence integrity** | **evidence rule: the screenshot must show its subject** | | |
| V57 | Nine screenshots exist and are readable | evidence | `app/server/docs/screenshots/01…09`, each 1254 × 847 px; hashes in §3.10 | pass |
| V58 | Each screenshot shows the screen it is named for | evidence | 07 is byte-identical to 06 (same SHA-256, 0 differing pixels of 1,062,138) | fail |
| V59 | Screenshot 08 shows the live count | evidence | 267 pixels differ from 06, bounding box (1242, 326)–(1250, 357), i.e. only the scrollbar column; the live-count table is outside the 847 px capture | fail |
| V60 | Screenshot 09 shows the audit trail | evidence | audit rows visible: `auth.signed_in`, `auth.otp_sent`, `auth.signed_out`, `results.viewed`, `vote.accepted`, `seed`; live-count tail visible at the top | pass |
| V61 | Dates in the client are English and consistent within a screen | evidence, 3.1.1 | text dates are en-GB `datetime.js:40-48`; `datetime-local` controls render the browser locale, "11/29/2026 01:14 AM" beside "29 Nov 2026, 01:14" in screenshots 06–08 | partial |
| V62 | The Administration card header lays out its two buttons as designed | usability | measured "New form" 66 × 46 px with wrapped text and "Refresh" 66 × 29 px stacked below it; `AdminView.vue:226-229` with `.row > * { flex: 1 1 180px }` `style.css:65-66` | fail |
| **I** | **ISO 9241-110:2006 dialogue principles** | **seven principles** | **design intent and observed behaviour; no user study** | |
| V63 | Suitability for the task | ISO 9241-110 principle 1 | core voter flow is three steps with one decision `VoteView.vue:110-185`; admin's five tasks are on one screen `AdminView.vue:219-406`; but dead-end forms are offered `VoteView.vue:118-130`, options are hidden before opening, and account provisioning has no screen (V50) | partial |
| V64 | Self-descriptiveness | ISO 9241-110 principle 2 | inline explanations of the non-obvious rules `AdminView.vue:311-314`, `:358-361`, `:369-371`, `LoginView.vue:88-91`, `ResultsView.vue:54-57`; but unlabelled admin inputs (V17), internal ids and codes (`AdminView.vue:279`, `:288`, `:394-404`), conflicting phase/status vocabulary | partial |
| V65 | Conformity with expectations | ISO 9241-110 principle 3 | native controls and platform conventions throughout; but form rows look clickable yet are not keyboard controls (V25), the countdown contradicts status (V42), "closed" means two things (V43), date conventions conflict (V61) | partial |
| V66 | Learnability | ISO 9241-110 principle 4 | one card pattern, first form auto-selected `VoteView.vue:40-42`, windows repeated in the list; but the form row's selector affordance is only a highlight, the receipt checker is a second task on the vote screen, no help or onboarding exists | partial |
| V67 | Controllability | ISO 9241-110 principle 5 | start over `LoginView.vue:97`, cancel `AdminView.vue:254`, sign out `App.vue:54`, confirmations, busy-disabled buttons; but input-method control is incomplete (V25), unsaved edits are lost on tab change, banners cannot be dismissed, and the session cannot be extended (V39) | partial |
| V68 | Error tolerance | ISO 9241-110 principle 6 | server guards `formService.js:108-130`, `:235-237`, `:293-296`; confirmations; readable refusals; a second ballot is impossible `api C6`; but a refused save discards typed values (V38), the error is off-screen (V37), network failures leak browser text (`api.js:18-25`) and there is no client-side window validation | fail |
| V69 | Individualisation | ISO 9241-110 principle 7 | role-based navigation only `App.vue:46-49`, `:64`; no preferences, no saved state, no text-size or contrast control, no localisation, no per-user defaults | fail |

**Totals: 69 checks — 30 pass, 14 partial, 25 fail.** Per group: A 7/0/5, B 7/2/3, C 2/1/2,
D 2/1/1, E 1/1/4, F 7/1/4, G 2/2/1, H 2/1/3, I 0/5/2 (pass/partial/fail).

A note on what a `fail` row means here. Some are conformance failures (V4–V6, V9, V17, V18, V24,
V25, V31, V34, V36). Some are requirement or evidence failures (V42, V43, V50, V51, V58, V59).
Some are usability failures that no standard clause covers (V37, V38, V52, V62). They are kept in
one table because the purpose is to record what is true of the delivered client, not to score it.

---

## Appendix A — Re-running the checks

The checks above can be repeated without the one-off probe script. Contrast needs only the
formula and the hex values; the browser checks are expressions that can be pasted into the
console of the running client.

**A.1 Contrast (any tool, or by hand).**

```js
const lum = (h) => {
  const c = [0, 2, 4].map((i) => parseInt(h.slice(1).slice(i, i + 2), 16) / 255);
  const lin = (v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
};
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05); };
cr('#6b7891', '#ffffff'); // 4.4478 = 4.45:1
cr('#dde5f0', '#ffffff'); // 1.2697 = 1.27:1
```

**A.2 Labels, roles and live regions (any screen, after signing in).**

```js
[...document.querySelectorAll('input,select,textarea')]
  .map(el => ({ type: el.type, labels: el.labels ? el.labels.length : -1,
                aria: el.getAttribute('aria-label') }));
document.querySelectorAll('[aria-live],[role=status],[role=alert]').length; // 0
document.querySelectorAll('main').length;                                   // 0
[...document.querySelectorAll('div.choice')]
  .map(d => ({ tabIndex: d.tabIndex, role: d.getAttribute('role'),
               cursor: getComputedStyle(d).cursor }));                      // -1, null, pointer
```

**A.3 Keyboard.** Press Tab repeatedly and read `document.activeElement`. The form rows
(`div.choice`) never appear; the sequence is the header controls, then the first form's controls.

**A.4 Focus, reflow and text sizing.**

```js
// focus a button and an input, then read the computed indicator:
const b = [...document.querySelectorAll('button')][0]; b.focus();
getComputedStyle(b).outline;                     // "auto 1px rgb(16, 16, 16)" in Edge
const i = document.querySelector('#rc'); i.focus();   // the receipt field on the Vote screen
getComputedStyle(i).outline;                     // "solid 2px rgba(58,110,168,0.35)"
getComputedStyle(i).borderTopColor;              // "rgb(58,110,168)"

// reflow: set the viewport to 320 px wide, then
document.documentElement.scrollWidth;            // Vote/Results 305; Administration 399

// text-only sizing: raise the root font size
document.documentElement.style.fontSize = '32px';
getComputedStyle(document.body).fontSize;        // still "15px"
```

**A.5 Screenshot integrity.** Hash the files and compare pixel buffers:

```powershell
Get-ChildItem app\server\docs\screenshots\*.png | Get-FileHash -Algorithm SHA256
# then compare two bitmaps pixel by pixel with System.Drawing (LockBits + byte arrays)
# 06 vs 07: 0 differing pixels; 06 vs 08: 267, bounding box (1242,326)-(1250,357)
```
