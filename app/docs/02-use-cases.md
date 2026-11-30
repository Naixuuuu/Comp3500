# Use Case Model — Voting System (rebuilt implementation)

| | |
|---|---|
| Document | Use case model |
| Applies to | `app/server` (Node.js API + SQLite) and `app/web` (Vue browser client) |
| Companion document | `app/docs/01-specification.md` |
| System state | Rebuilt system, increments 1 and 2; `legacy/` is an evolutionary prototype and is **not** modelled here |
| Diagram status | A figure brief is in §4; the diagram itself is generated from that brief |

**How to read this document.** A use case here is a goal a named actor can pursue, not a screen. Every main and alternate flow names the API call that implements it, and every failure is written with the exact `error` code the server returns. The HTTP status is given with the code; the standard envelope is `{error: "<code>", message: "<text>"}`. Test ids follow the convention used in `app/docs/01-specification.md`: `D1`–`D17` are domain tests; `A…`–`F…` are HTTP tests; the four HTTP window tests are written `api D1`–`api D4`, and the provider-contract tests `sms C1`–`sms C11`.

The system is a **rebuilt implementation**, not the earlier prototype: this model describes the delivered system in `app/`. Where a use case exists in the server API but has no screen in the delivered client, that is stated rather than implied.

---

## 1 Actors and goals

| Actor | Type | Goals in this system | Notes |
|---|---|---|---|
| **Voter** | Primary | Sign in; see the forms they are entitled to vote on with a live countdown; cast one ballot in a form; receive and check a receipt; read published results of closed forms | An account whose role is `voter`. The account exists only because an administrator provisioned it (or because a development database was seeded). |
| **Administrator** | Primary | Sign in; create a form; open and close a form's session; add, edit and remove options; edit a form's window; delete a form that holds no ballots; read live per-option counts; read the audit trail; provision accounts; read published results | An account whose role is `admin`. Uses the same sign-in as a voter; administrator access is a role check on every administration request. |
| **SMS provider** | Supporting (external system) | Deliver the one-time code that completes a sign-in | In production this is Textbelt; the delivered default is an in-process `mock` transport. It has no goals inside the system and is drawn only as a supporting actor for UC-1. |

### 1.1 Account rules that shape the actor list

- **There is no self-registration.** UC-12 (provision an account) is the only way an account comes into existence after the development seed. A voter cannot enrol themselves, and no actor can create their own account.
- There are exactly two roles: `voter` and `admin`. There is no auditor, officer or observer role.
- Both roles use one sign-in (UC-1); the client shows the Administration tab only for the `admin` role.
- The code does not forbid an administrator account from being on a form's roll — every account existing at form creation is enrolled — so an administrator may in practice perform a voter's goals. The actor associations in the diagram (and in §2) are by **goal**: UC-2, UC-3 and UC-4 are modelled as voter goals.

### 1.2 Use case summary

| UC | Name | Primary actor | Traces to |
|---|---|---|---|
| UC-1 | Two-step sign-in | Voter, Administrator | FR-10 |
| UC-2 | View forms with countdown | Voter | FR-1, FR-3, FR-17 |
| UC-3 | Cast a ballot | Voter | FR-3, FR-4, FR-6, FR-18, FR-20 |
| UC-4 | Check a receipt | Voter | FR-7 |
| UC-5 | View published results | Voter, Administrator | FR-8 |
| UC-6 | Create a form | Administrator | FR-2 |
| UC-7 | Edit a form's window | Administrator | FR-13, FR-19 |
| UC-8 | Add or remove an option | Administrator | FR-5 |
| UC-9 | Open or close a session | Administrator | FR-15 |
| UC-10 | Read live counts | Administrator | FR-9 |
| UC-11 | Read the audit trail | Administrator | FR-21 |
| UC-12 | Provision an account | Administrator | FR-16 |
| UC-13 | Read a form's administration detail | Administrator | FR-12 |
| UC-14 | Delete a form | Administrator | FR-14 |

---

## 2 Use cases

### UC-1 — Two-step sign-in

**Primary actors:** Voter, Administrator (one shared flow) · **Supporting actor:** SMS provider · **Trigger:** the user opens the client with no valid token, or is returned to sign-in after the token expires · **Preconditions:** an account exists with a username, password and phone number; the SMS transport is configured (`mock` by default) · **Traces to:** FR-10 · **Tests:** `A1`, `A2`, `A3`, `A6`

**Main success scenario**

1. The user enters a username and password in the client; the client sends `POST /api/auth/request-otp` with `{username, password}`.
2. The server looks up the account, checks that the failed-attempt counter is below five, verifies the password with scrypt, and resets the counter.
3. The server creates a challenge: a random challenge id and a six-digit code with a five-minute lifetime. Only a keyed HMAC-SHA-256 digest of the code is stored in `otp`.
4. The server sends the code to the phone number on the account through the configured SMS transport and writes the `auth.otp_sent` audit entry.
5. The server responds `200` with `{challengeId, sentTo, expiresAt}`, where `sentTo` is the masked phone number. In `mock` mode only, the response also contains `devCode`, which the demo client displays so the walkthrough can proceed.
6. The user enters the six digits; the client sends `POST /api/auth/verify` with `{challengeId, code}`.
7. The server finds the challenge, checks that it is unused and unexpired, compares the digest of the entered code with the stored digest in constant time, marks the challenge consumed, creates a 30-minute token, stores the token row, and writes `auth.signed_in`.
8. The server responds `200` with `{token, user: {username, name, role}}`.
9. The client keeps the token in memory only (never in `localStorage`), clears the password field, and shows the Vote and Results views, plus Administration for the `admin` role.

**Alternate and exception flows**

- **A1** Missing username or password → `400 missing_fields`.
- **A2** Unknown username or wrong password → `401 invalid_credentials`. Both cases return the same code and message so the response cannot be used to enumerate accounts; a known account's `failed_attempts` is incremented and `auth.bad_password` is written.
- **A3** The account is already at five failed attempts → `403 account_locked`; no challenge is created and `auth.locked` is written.
- **A4** The SMS transport fails → the challenge has been created but not delivered; the server responds `502 sms_failed` rather than pretending success.
- **A5** Unknown challenge id → `401 unknown_challenge`.
- **A6** Challenge already consumed (for example a replay) → `401 challenge_used`.
- **A7** Challenge older than five minutes → `401 challenge_expired`.
- **A8** Wrong code → `401 invalid_otp`; the challenge is consumed so the same challenge cannot be retried, and the failed-attempt counter increases. A second attempt with the same challenge therefore returns `401 challenge_used`.
- **A9** The user signs out — `POST /api/auth/logout` with the token → `200 {ok: true}`; the token row is deleted and `auth.signed_out` is written. A token older than 30 minutes is rejected on the next authenticated request with `401 not_authenticated`.

**Postconditions**

- Success: a token row exists for 30 minutes, the challenge is consumed, the client holds the token in memory and knows the account's role.
- Failure: no token is issued; the challenge may be consumed (wrong code) or left unused (SMS failure), as stated above.

**Limits:** no password reset, no password change, no account self-registration.

---

### UC-2 — View forms with countdown

**Primary actor:** Voter · **Trigger:** the signed-in user opens the Vote view · **Preconditions:** a valid token · **Traces to:** FR-1, FR-3, FR-17 · **Tests:** `B1`, `B2`

**Main success scenario**

1. The client sends `GET /api/forms`.
2. The server responds `200` with `{forms: [...]}`; each form carries `id`, `title`, `note`, `status`, `opensAt`, `closesAt`, `phase` (`not_started` / `open` / `ended`) and `remainingMs`.
3. The client lists the forms with a phase badge and the window text, and selects one.
4. The client sends `GET /api/forms/{id}`.
5. The server responds `200` with the form shape plus `options`, `hasVoted`, `canVote` and `blockedBy`.
6. The client renders the countdown: the caption is "Voting opens in" when the phase is `not_started`, "Voting closes in" when it is `open`, and "Voting closed" when it is `ended`. The timer counts down from `remainingMs`, one tick per second.
7. When the local timer reaches zero, the client re-reads the form list and the selected form, so the server's next phase — not the timer — determines what is displayed and whether voting is possible.

**Alternate and exception flows**

- **A1** No valid token → any request responds `401 not_authenticated`; the client returns to sign-in.
- **A2** Unknown form id → `404 form_not_found`.
- **A3** The account is not on the form's roll → `200` with `canVote: false`, `blockedBy: "not_eligible"`.
- **A4** The form's status is `draft` or `closed` → `canVote: false`, `blockedBy: "form_not_open"`.
- **A5** The window has not started → `blockedBy: "voting_not_started"`; the countdown counts to opening. At or after the closing instant → `blockedBy: "voting_ended"`; the countdown shows zero.
- **A6** The account has already voted → `blockedBy: "already_voted"` and a "You have already voted" notice.
- **A7** The server is unreachable → the client shows the error message and keeps the last state; no local decision to vote is possible without a server response.

**Postconditions:** no state is changed.

---

### UC-3 — Cast a ballot

**Primary actor:** Voter · **Trigger:** the voter selects one option and presses Cast ballot · **Preconditions:** a valid token; the form exists; the form's status is `open`; the current instant is inside `[opensAt, closesAt)`; the account is on the form's roll; the account has not voted in this form; the chosen option belongs to this form · **Includes:** UC-2 · **Traces to:** FR-3, FR-4, FR-6, FR-18, FR-20 · **Tests:** `C1`, `C2`, `C6`, `api D3`, `api D4`, `D11`–`D14`

**Main success scenario**

1. The voter has the form detail from UC-2 and selects exactly one option in the client; the client enables Cast ballot only when an option is selected and the form's `canVote` is true.
2. The client sends `POST /api/forms/{id}/vote` with `{optionId}`.
3. The server opens one `BEGIN IMMEDIATE` transaction and, inside it, re-reads the form and applies the window rule.
4. The server re-reads the account, confirms that the account is on the roll and that the roll has no `voted_at`, and confirms that the option belongs to this form.
5. The server encrypts `{optionId, label}` with AES-256-GCM, creates a receipt code, inserts the `ballots` row with the per-form voter hash, sets `roll.voted_at`, and writes the `vote.accepted` audit entry.
6. The server commits and responds `201` with `{receipt, castAt, formTitle}`.
7. The client shows the receipt code and a message that the ballot was recorded, then re-reads the form list so the form now shows `hasVoted: true`.

**Alternate and exception flows**

- **A1** Unknown form id → `404 form_not_found`.
- **A2** The form's status is `draft` or `closed` → `409 form_not_open`.
- **A3** The status is `open` but the current instant is before `opensAt` → `409 voting_not_started`.
- **A4** The status is `open` but the current instant is at or after `closesAt` → `409 voting_ended`, even if no administrator has closed the form.
- **A5** The account is not on the form's roll → `409 not_eligible`.
- **A6** The account has already voted in this form → `409 already_voted` (`C2`).
- **A7** The option is not on this form, or does not exist → `400 option_not_in_form` (`D14`).
- **A8** `optionId` is missing or not an integer → `400 missing_fields`.
- **A9** Two concurrent requests from the same account and form: one succeeds with `201`, the other fails with `409 already_voted`; exactly one ballot row exists (`C6`).
- **A10** Any failure inside the transaction rolls the transaction back: no ballot row and no roll change survive, and the server writes a `vote.refused` audit entry whose detail carries the reason code before returning the error to the voter.

**Postconditions**

- Success: exactly one encrypted ballot row exists for this account and form; the roll records that the right has been used; the audit trail has a `vote.accepted` entry; the voter holds a receipt.
- Failure: no ballot row and no roll change; the audit trail has a `vote.refused` entry with the reason code.

---

### UC-4 — Check a receipt

**Primary actor:** Voter · **Trigger:** the voter enters a receipt code in "Check a receipt" on the vote screen · **Preconditions:** none for the server — the lookup endpoint is public on purpose, so a voter can check a receipt after the session expires; the client exposes the control on the signed-in vote screen · **Extends:** UC-3, extension point "after a receipt has been issued" · **Traces to:** FR-7 · **Tests:** `C4`

**Main success scenario**

1. The voter enters the receipt code they were given.
2. The client sends `GET /api/receipt/{code}`. No token is required.
3. The server trims the code, upper-cases it, and looks it up in `ballots`, joining the form title.
4. The server responds `200` with `{recorded: true, formTitle, castAt}`.
5. The client states that the ballot was recorded in that form and that the lookup does not reveal which option was chosen.

**Alternate and exception flows**

- **A1** The code does not exist → `200` with `{recorded: false}`; an unknown code is an answer, not an error, and no error code is returned.
- **A2** A code in lower case or with surrounding whitespace → it is normalised before lookup.
- **A3** The receipt response never contains `optionId`, `label` or any decryptable choice; secrecy is a property of the endpoint, not of the client.

**Postconditions:** no state is changed.

---

### UC-5 — View published results

**Primary actors:** Voter, Administrator (any signed-in account) · **Trigger:** the user opens the Results view · **Preconditions:** a valid token · **Traces to:** FR-8 · **Tests:** `E1`, `E2`, `E4`, `D15`–`D17`

**Main success scenario**

1. The client sends `GET /api/forms` and keeps the forms whose status is `closed`.
2. If at least one closed form exists, the client selects one and sends `GET /api/results/{id}`.
3. The server checks that the form exists and that its status is `closed`, decrypts each ballot, tallies per option, and reads the roll counts.
4. The server responds `200` with the form summary, `rows` (`optionId`, `label`, `votes`, `share`), `totalCounted`, `ballotsRecorded`, `undecryptable`, `decryptFailures`, `votersOnRoll`, `votersVoted`, `turnoutPercent` and `invariantHolds`.
5. The client shows the per-option counts, shares, turnout and whether the invariant holds; if there is no closed form, it says that results appear once a session is closed.

**Alternate and exception flows**

- **A1** The requested form's status is `draft` or `open` → `403 results_not_published`, for every role, including administrators (`E1`, `E2`).
- **A2** That refusal is the mechanism that keeps a running count off the voter's screen; the only running count is UC-10.
- **A3** Unknown form id → `404 form_not_found`.
- **A4** No token → `401 not_authenticated`.
- **A5** A ballot that cannot be decrypted is counted in `undecryptable`/`decryptFailures` and is not silently dropped; the response makes the discrepancy visible.

**Postconditions:** a `results.viewed` audit entry is written quietly; no voting state is changed.

---

### UC-6 — Create a form

**Primary actor:** Administrator · **Trigger:** the administrator presses New form and then Create draft · **Preconditions:** a valid administrator token; a title of 3–120 characters; a closing time after the opening time · **Traces to:** FR-2 · **Tests:** `api D1`, `F5`

**Main success scenario**

1. The client opens a New form panel with title, optional note, and window fields defaulted to now and seven days from now.
2. The administrator enters the title, optional note and window, and presses Create draft.
3. The client sends `POST /api/admin/forms` with `{title, note, opensAt, closesAt}`.
4. The server trims and validates the title, validates the window, inserts the form with status `draft`, and inserts a roll row for every existing account.
5. The server writes a `form.created` audit entry and responds `201` with the administration detail of the new form.
6. The client shows the draft, reports how many accounts are on its roll, and prompts for at least two options before the session can be opened.

**Alternate and exception flows**

- **A1** Title shorter than 3 or longer than 120 characters → `400 invalid_title`.
- **A2** A date cannot be parsed, or the closing time is not after the opening time → `400 invalid_dates`.
- **A3** No token → `401 not_authenticated`; voter token → `403 forbidden_role`.
- **A4** A valid form created without options is still a draft; it cannot be opened until two options exist (UC-9, `not_enough_options`).

**Postconditions:** a new `draft` form exists; its roll contains every existing account; `form.created` is audited; no ballot can be cast yet.

---

### UC-7 — Edit a form's window

**Primary actor:** Administrator · **Trigger:** the administrator changes the Opens/Closes fields (and optionally title or note) on a selected form and presses Save changes · **Preconditions:** a valid administrator token; the form's status is not `closed` · **Extends:** UC-13, extension point "a form has been selected in the administration detail" · **Traces to:** FR-13, FR-19 · **Tests:** `api D2`, `F3`, `F8`, `D9`–`D10`

**Main success scenario**

1. The administration detail (UC-13) displays the current window, title and note; the client converts the stored ISO instants to local form values.
2. The administrator changes the opening and/or closing time (and optionally the title or note) and presses Save changes.
3. The client sends `PATCH /api/admin/forms/{id}` with any of `title`, `note`, `opensAt`, `closesAt`.
4. The server validates the window; if the form's status is `draft`, the change is applied; if it is `open`, the change is applied only when the current instant is still inside the new window.
5. The server updates the row, writes a `form.updated` audit entry naming the changed fields, and responds `200` with the updated detail.
6. The client confirms the change and notes that the vote screen's countdown follows the new window on its next read.

**Alternate and exception flows**

- **A1** The form is `closed` → `409 form_closed`; the window and options are frozen so the published result keeps describing the question actually asked (`F3`).
- **A2** The form is `open` and the change would push the current instant outside the new window — opening moved into the future, or closing moved to the past → `409 window_would_stop_voting`; the stored window is unchanged (`F8`).
- **A3** The form is `open` and the new closing time is still in the future → the change is accepted; shortening a live window to a future instant is permitted (`F8`).
- **A4** An unparsable date or a closing time not after the opening time → `400 invalid_dates`; a title outside 3–120 characters → `400 invalid_title`.
- **A5** Unknown form id → `404 form_not_found`; no token → `401 not_authenticated`; voter token → `403 forbidden_role`.

**Postconditions:** the form's window/title/note are updated; `form.updated` is audited; the countdown on the vote screen is derived from the new numbers; a live form has not been moved out from under ballots already cast.

---

### UC-8 — Add or remove an option

**Primary actor:** Administrator · **Trigger:** the administrator uses Add or Remove in the Options card of a selected draft form · **Preconditions:** a valid administrator token; the selected form's status is `draft` for any change · **Extends:** UC-13, extension point "a draft form has been selected in the administration detail" · **Traces to:** FR-5 · **Tests:** `api D1`, `F2`, `F6`

**Main success scenario**

1. The administration detail shows the form's options. For a `draft` form it shows the Add row and a Remove button on each option.
2. **Add:** the administrator enters a label of at least 2 characters and an optional detail, and presses Add. The client sends `POST /api/admin/forms/{id}/options` with `{label, detail}`.
3. The server requires the form's status to be `draft`, refuses a label already used on the form, inserts the option, writes `option.added` and responds `201` with the updated detail.
4. **Remove:** the administrator presses Remove and confirms. The client sends `DELETE /api/admin/options/{id}`.
5. The server requires the form's status to be `draft`, deletes the option row, writes `option.deleted` and responds `200` with the updated detail.
6. The client refreshes the option list and the audit trail.

**Alternate and exception flows**

- **A1** The form's status is `open` or `closed` → `409 options_locked`; changing the choice list after votes exist would change the meaning of those votes (`F2`).
- **A2** The label already exists on this form → `409 duplicate_option`.
- **A3** A label shorter than 2 characters → `400 invalid_label`.
- **A4** Unknown option id → `404 option_not_found`; unknown form id → `404 form_not_found`.
- **A5** The administrator may also edit an option's label and detail with `PATCH /api/admin/options/{id}` (same `draft`-only rule and error codes); the delivered client wraps this call but exposes no edit control for it.

**Postconditions:** the draft form's option list is updated; the change is audited. A draft with fewer than two options still cannot open (UC-9, `not_enough_options`).

---

### UC-9 — Open or close a session

**Primary actor:** Administrator · **Trigger:** the administrator presses Open session or Close session on a selected form · **Preconditions:** a valid administrator token; the form exists; opening requires status `draft` and at least two options; closing requires status `open` · **Extends:** UC-13, extension point "a form has been selected in the administration detail" · **Traces to:** FR-15 · **Tests:** `api D1` (open), `api D3` (open of an already-ended window), `F6` (minimum options), `F2` (post-open freeze); the close endpoint has no automated test

**Main success scenario — open**

1. The administration detail shows Open session for a `draft` form.
2. The administrator presses Open session. The client sends `POST /api/admin/forms/{id}/open` (no body).
3. The server checks that the transition `draft → open` is allowed and that the form has at least two options, sets the status to `open`, writes a `form.open` audit entry and responds `200` with the detail.
4. Ballots are now accepted only while the form's phase is `open`: the administrator's opening is one of two independent controls, the voting window is the other.
5. The vote screen shows the live countdown and the options.

**Main success scenario — close**

1. The administration detail shows Close session for an `open` form.
2. The administrator confirms, then the client sends `POST /api/admin/forms/{id}/close`.
3. The server checks that the transition `open → closed` is allowed, sets the status to `closed`, writes a `form.closed` audit entry and responds `200` with the detail.
4. From this point the window and options are frozen (UC-7, UC-8), ballots are refused, and the tally becomes publishable to every signed-in account (UC-5).

**Alternate and exception flows**

- **A1** Open is attempted with fewer than two options → `409 not_enough_options`.
- **A2** A transition not in `draft → open → closed` (for example `draft → closed`, or reopening a closed form) → `409 invalid_transition`.
- **A3** Unknown form id → `404 form_not_found`; no token → `401 not_authenticated`; voter token → `403 forbidden_role`.
- **A4** Opening a form whose window has already ended is allowed; every vote is then refused with `409 voting_ended` by the window rule (`api D3` shows this sequence).
- **A5** Closing ends acceptance immediately, even if the window's closing instant is in the future; the countdown shows the form's status and phase together.

**Postconditions:** the form's status is `open` or `closed` as chosen; the transition is audited; voting eligibility and result visibility follow the status and the window (FR-18, FR-8).

---

### UC-10 — Read live counts

**Primary actor:** Administrator · **Trigger:** the administrator presses Read now in the Live count card of a selected form · **Preconditions:** a valid administrator token; the form exists · **Extends:** UC-13, extension point "a form has been selected in the administration detail" · **Traces to:** FR-9 · **Tests:** `E3`

**Main success scenario**

1. The administration detail shows the Live count card and a Read now button.
2. The administrator presses Read now; the client sends `GET /api/admin/forms/{id}/live`.
3. The server re-checks the administrator role, decrypts every ballot of the form, counts each option, records decryption failures, and responds `200` with `{formId, status, phase, live: true, counts: [{optionId, label, votes}], totalBallots, decryptFailures}`.
4. The client shows the per-option counts and the total number of ballots; the card states that these counts are visible only to administrators.

**Alternate and exception flows**

- **A1** A voter token → `403 forbidden_role`; no token → `401 not_authenticated`.
- **A2** Unknown form id → `404 form_not_found`.
- **A3** A ballot that cannot be decrypted is counted in `decryptFailures`, not silently ignored.
- **A4** Reading the live count writes no audit entry in the current implementation; auditability of reads covers the published result endpoint (`results.viewed`), not this administrator endpoint.

**Postconditions:** no state is changed. The counts remain unavailable through the voter-facing results endpoint until the form is closed (UC-5, `results_not_published`).

---

### UC-11 — Read the audit trail

**Primary actor:** Administrator · **Trigger:** the administration screen loads or refreshes the audit card · **Preconditions:** a valid administrator token · **Traces to:** FR-21 · **Tests:** `C5`

**Main success scenario**

1. The client sends `GET /api/admin/audit?limit=60`.
2. The server re-checks the administrator role and reads up to the requested number of entries, newest first; the limit defaults to 200 and is capped at 500.
3. The server responds `200` with `{entries: [{id, actor, action, detail, at}]}`.
4. The client renders the entries with time, actor, action and detail. Entries include sign-in events, form and option lifecycle, account provisioning, accepted and refused ballots, and result reads.

**Alternate and exception flows**

- **A1** A voter token → `403 forbidden_role`; no token → `401 not_authenticated`.
- **A2** An invalid or absent `limit` falls back to the default; a value above the cap is reduced to 500.
- **A3** There is no update or delete operation for an audit entry in the service, so the client cannot alter history through this API.

**Postconditions:** no state is changed.

---

### UC-12 — Provision an account

**Primary actor:** Administrator · **Trigger:** the administrator issues an account-creation call with an administration client or tool · **Preconditions:** a valid administrator token; a username of 3–32 lower-case letters, digits, `.`, `_` or `-`; a real name of at least 2 characters; an international phone number (`+` followed by 7–15 digits); an optional role, `voter` by default · **Traces to:** FR-16 · **Tests:** `A7`, `A8`, `A9`, `A10`, `F7`

**Main success scenario**

1. The administrator sends `POST /api/admin/users` with `{username, name, phone, role?}`.
2. The server validates every field and checks that neither the username nor the phone number is already in use.
3. The server creates the account with a generated temporary password, writes a `user.created` audit entry, and enrols the new account on every form whose status is not `closed`.
4. The server responds `201` with `{id, username, name, role, tempPassword, enrolledOn}`.
5. The administrator conveys the temporary password to the person out of band; the person can now complete UC-1 with it.
6. The administrator may list accounts with `GET /api/admin/users`, which returns `{users: [{id, username, name, phone, role}]}`.

**Alternate and exception flows**

- **A1** Invalid username format → `400 invalid_username`; name shorter than 2 characters → `400 invalid_name`; phone not in international form → `400 invalid_phone`; unknown role → `400 invalid_role`.
- **A2** Username already exists → `409 username_taken`; phone number already belongs to an account → `409 phone_taken`. The database also enforces both uniqueness rules (`F7`).
- **A3** A voter token → `403 forbidden_role`; no token → `401 not_authenticated` (`A10`).
- **A4** A newly provisioned account is not enrolled on forms whose status is `closed`, so it cannot vote in them; the response reports how many forms it was enrolled on (`A7`).

**Postconditions:** an account exists and can sign in (UC-1); a voter account can cast one ballot in each non-closed form whose roll it joined; `user.created` is audited.

**Limits:** there is no password change, no reset flow and no account deletion; the temporary password is returned once in the API response and is never forced to change.

**Interface note:** this use case is exercised through the HTTP API; the delivered Vue client has no account-provisioning screen. The capability exists and is covered by tests, but an administrator working only in the browser cannot reach it.

---

### UC-13 — Read a form's administration detail

**Primary actor:** Administrator · **Trigger:** the administrator selects a form in the Administration view · **Preconditions:** a valid administrator token; the form exists · **Traces to:** FR-12 · **Tests:** `api D1` (the create and open responses use this shape); the standalone read call has no dedicated automated test

**Main success scenario**

1. The administration view lists forms and selects one; the client sends `GET /api/admin/forms/{id}`.
2. The server re-checks the administrator role, reads the form, its options, the roll counts, the ballot count and the invariant, and responds `200` with the detail: the form shape plus `options`, `votersOnRoll`, `votersVoted`, `ballots` and `invariantHolds`.
3. The client shows the form's status and window, a window editor for a non-closed form, the options list, the Open/Close and Delete controls, the live-count card and the audit card.
4. From this screen the administrator may start UC-7, UC-8, UC-9, UC-10 or UC-14; this use case is the base of those extensions.

**Alternate and exception flows**

- **A1** Unknown form id → `404 form_not_found`.
- **A2** Voter token → `403 forbidden_role`; no token → `401 not_authenticated`.
- **A3** `invariantHolds` is computed as `ballots <= votersVoted` on every read; a broken invariant is displayed rather than hidden.

**Postconditions:** no state is changed.

---

### UC-14 — Delete a form

**Primary actor:** Administrator · **Trigger:** the administrator presses Delete form on a selected form and confirms · **Preconditions:** a valid administrator token; the form exists; the form has no recorded ballots · **Extends:** UC-13, extension point "a form has been selected in the administration detail" · **Traces to:** FR-14 · **Tests:** `F4`, `F5`

**Main success scenario**

1. The administration detail offers Delete form.
2. The administrator confirms the deletion; the client sends `DELETE /api/admin/forms/{id}`.
3. The server checks that the form exists and that it holds no ballots, deletes the form's options, roll and row in one transaction, writes a `form.deleted` audit entry, and responds `200` with `{ok: true, deletedId}`.
4. The client clears the selection and refreshes the form list and the audit trail.

**Alternate and exception flows**

- **A1** The form has recorded ballots → `409 form_has_ballots`; nothing is deleted, because the ballots are the record of votes and deleting their form would destroy that record (`F4`).
- **A2** Unknown form id → `404 form_not_found`; voter token → `403 forbidden_role`; no token → `401 not_authenticated`.

**Postconditions:** the form, its options and its roll are gone; `form.deleted` is audited; no ballot is ever deleted through this path.

---

## 3 Include and extend relationships

| Relationship | From → To | Type | Why |
|---|---|---|---|
| R1 | UC-3 Cast a ballot → UC-2 View forms with countdown | `«include»` | Casting cannot begin without reading the selected form's options and its current `canVote`/`blockedBy` state; the read is shared behaviour inside the casting flow, not an optional branch. |
| R2 | UC-4 Check a receipt → UC-3 Cast a ballot | `«extend»` | Checking the receipt is an optional follow-up after a successful cast; the cast is complete and meaningful without it. Extension point: "after a receipt has been issued". |
| R3 | UC-7 Edit a form's window → UC-13 Read a form's administration detail | `«extend»` | Editing starts from the selected form's detail screen; it is an optional branch of viewing that detail, not a required step. |
| R4 | UC-8 Add or remove an option → UC-13 | `«extend»` | Same reason: the option controls live inside the selected form's detail and are only usable while the form is a draft. |
| R5 | UC-9 Open or close a session → UC-13 | `«extend»` | The Open/Close controls are optional actions on the selected form's detail; they are not needed to read it. |
| R6 | UC-10 Read live counts → UC-13 | `«extend»` | The live count is read on demand from the selected form's detail; it is an optional branch. |
| R7 | UC-14 Delete a form → UC-13 | `«extend»` | Delete is an optional action on the selected form's detail, available only while the form holds no ballots. |

### 3.1 Relationships deliberately not drawn

- **UC-1 is not `«include»`d by the other use cases.** Every authenticated flow requires a token, but making UC-1 an include of thirteen other use cases would add thirteen identical arrows and imply that sign-in is shared behaviour inside each goal. It is a separate actor goal and a precondition; the diagram keeps it as its own use case associated with both human actors.
- **UC-5, UC-6, UC-11, UC-12 and UC-13 are standalone.** Viewing results, creating a form, reading the audit trail and provisioning an account are independent administrator or voter goals; none is an optional extension of another. UC-13 is the base of R3–R7 because those actions start from a selected form, not because it includes them.
- **No generalisation between actors.** A voter and an administrator are not modelled as a parent/child pair; they are separate roles with a shared sign-in and different goals.
- **No include from UC-3 to UC-1.** Sign-in is a precondition of casting and is modelled once, as its own goal.

### 3.2 Direction convention

In UML notation an `«include»` arrow points from the **base** use case to the **included** use case; an `«extend»` arrow points from the **extension** use case to the **base** use case. The figure brief in §4 follows this convention.

---

## 4 Figure brief — use case diagram

The figure is to be generated from this brief. It is a standard UML use case diagram; do not add elements that are not listed here.

### 4.1 Canvas and title

- **Canvas:** A4 landscape (or 16:9 slide proportion), light background, readable at A4 print size.
- **Title under the figure:** "Use case model of the rebuilt voting system".
- **System boundary:** one rectangle labelled **Voting System (`app/`)** containing every use case ellipse.
- **Actors:** stick figures or labelled rectangles outside the boundary. Place **Voter** on the left, **Administrator** on the right, and **SMS provider** on the far right (below the Administrator).
- **Legend (small, bottom-left):** solid line = association; dashed arrow with `«include»` = include; dashed arrow with `«extend»` = extend.

### 4.2 Use case nodes (exact labels)

Place the ellipse identifier and the name on two lines inside each ellipse, using exactly these labels:

| Node | Ellipse label (line 1 / line 2) | Suggested position |
|---|---|---|
| UC-1 | `UC-1` / `Two-step sign-in` | top-left, nearest the Voter |
| UC-2 | `UC-2` / `View forms with countdown` | left column, below UC-1 |
| UC-3 | `UC-3` / `Cast a ballot` | left column, below UC-2 |
| UC-4 | `UC-4` / `Check a receipt` | left column, below UC-3 |
| UC-5 | `UC-5` / `View published results` | bottom centre |
| UC-6 | `UC-6` / `Create a form` | top-right |
| UC-13 | `UC-13` / `Read a form's administration detail` | centre-right |
| UC-7 | `UC-7` / `Edit a form's window` | right column, upper, to the right of UC-13 |
| UC-8 | `UC-8` / `Add or remove an option` | right column, upper-middle |
| UC-9 | `UC-9` / `Open or close a session` | right column, middle |
| UC-10 | `UC-10` / `Read live counts` | right column, lower-middle |
| UC-14 | `UC-14` / `Delete a form` | right column, lower |
| UC-11 | `UC-11` / `Read the audit trail` | bottom-right |
| UC-12 | `UC-12` / `Provision an account` | top-right, beneath UC-6 |

### 4.3 Actor associations (solid lines, no arrowheads)

- **Voter — UC-1, UC-2, UC-3, UC-4, UC-5.**
- **Administrator — UC-1, UC-5, UC-6, UC-7, UC-8, UC-9, UC-10, UC-11, UC-12, UC-13, UC-14.**
- **SMS provider — UC-1** only; label the association "sends one-time code" and draw it as a supporting association (it may cross the system boundary).
- **No other actor associations.** In particular, do not connect the Administrator to UC-2, UC-3 or UC-4; those are voter goals. The code does not prevent an administrator account from being on a roll, but modelling a second actor on those goals would add no information to the diagram.

### 4.4 Dependency arrows (dashed, open arrowhead, stereotype label)

| Edge | From | To | Stereotype | Arrow points to |
|---|---|---|---|---|
| R1 | UC-3 | UC-2 | `«include»` | UC-2 |
| R2 | UC-4 | UC-3 | `«extend»` | UC-3 |
| R3 | UC-7 | UC-13 | `«extend»` | UC-13 |
| R4 | UC-8 | UC-13 | `«extend»` | UC-13 |
| R5 | UC-9 | UC-13 | `«extend»` | UC-13 |
| R6 | UC-10 | UC-13 | `«extend»` | UC-13 |
| R7 | UC-14 | UC-13 | `«extend»` | UC-13 |

Label the R2 extension arrow with its extension point: **"after a receipt has been issued"**. Label R3–R7 with the extension point **"form selected in the administration detail"**. Do not add an arrow from UC-3 to UC-1, and do not add include/extend arrows anywhere else.

### 4.5 Layout guidance

- Left third: UC-1, UC-2, UC-3, UC-4 stacked top-to-bottom, with a single vertical trunk from the Voter actor to the four lower voter use cases (or four short association lines; either is acceptable).
- Centre and right: UC-13 in the middle of the administration cluster, with UC-7, UC-8, UC-9, UC-10 and UC-14 fanned to its right and their `«extend»` arrows pointing left into UC-13. Keep these arrows separated so labels do not overlap.
- Top-right: UC-6 and UC-12; bottom-right: UC-11; bottom centre: UC-5.
- UC-5 is associated with both human actors; draw two association lines, one from each side.
- No text other than the labels, stereotypes, extension points, the system-boundary label and the legend.
