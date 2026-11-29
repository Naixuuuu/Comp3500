# 3 Requirements

## 3.1 The customer's requirements

These requirements are the customer's. They were stated after the first increment and supersede the team's earlier user stories. The project record holds an English restatement; Table 3.1 quotes it once, including its words *election* and *user*. The seventh, interface simplicity, was withdrawn, leaving CR-1 to CR-6.

**Table 3.1 — Customer's stated requirements (English restatement)**

| ID | Stated requirement |
|---|---|
| CR-1 | The system can hold several ballot forms (more than one election at a time). |
| CR-2 | Each form presents options, and a voter chooses one. |
| CR-3 | Every ballot is recorded (persisted, not just counted in memory). |
| CR-4 | There is an administrator login, and the administrator can create, read, update and delete forms. |
| CR-5 | A form shows a countdown (a live timer, not only a date). |
| CR-6 | The same user cannot vote twice; identity may be checked by phone number or similar. |

## 3.2 The requirements the system is specified by

Table 3.2 restates each requirement as a testable obligation; "shall" marks what must hold. The six items do not fix every rule needed, so the team derived three more, P-1 to P-3.

**Table 3.2 — Restated requirements and rationale**

| ID | Requirement | Rationale |
|---|---|---|
| CR-1 | Several forms shall exist at once, each with its own status, voting window, options and roll; a signed-in voter shall read the phase and remaining time of any form. | The roll belongs to the form, not the account. |
| CR-2 | Each form shall present its own options and accept one selected option per ballot; an option from another form shall be refused; fewer than two options shall block opening. | A choice is meaningful only if the options belong to the question asked. |
| CR-3 | An accepted ballot shall be persisted before the voter is told it succeeded, shall not be edited or deleted, and shall yield a receipt that confirms recording without revealing the choice. | The ballot is the evidence; an editable record would be worthless. |
| CR-4 | An administrator shall sign in with a password and a one-time phone code; only an administrator shall create, read, update or delete forms and options or open and close a form, subject to the protections below. | Administrator-only management is what the customer asked for. |
| CR-5 | A form shall expose a live countdown to its next boundary — to opening before voting starts, to closing while it is open; an administrator may edit a draft form's window and shorten an open window only to a future time; at the closing boundary the server shall refuse ballots even if the form has not been closed. | The two-phase countdown is a team decision recorded in the project communications; a date alone is not a countdown. |
| CR-6 | A voter shall cast at most one ballot per form; one phone number shall belong to one account (test F7); signing in shall require an SMS one-time code stored and compared only as a keyed HMAC-SHA-256 digest, never in clear; refused attempts shall be recorded. | The tally depends on one ballot per voter per form, and six digits are enumerable if stored in clear. |

The CR-4 protections protect the record. A form holding ballots cannot be deleted, because the ballots are the record. A closed form cannot be edited, because the result must describe the question actually asked. Options are frozen after opening, because changing the list would change what existing votes mean. Ending a session is a status transition, not an edit; a window edit that would stop voting on a live form is refused with `window_would_stop_voting`, while shortening to a future instant is allowed (test F8).

Derived requirements: P-1 (from CR-3, CR-6): the ballot write and consumption of the right shall be one atomic operation, and the database shall refuse a second ballot for the same voter and form; P-2 (from CR-3): a ballot shall be stored as ciphertext with no direct voter identifier; P-3 (from CR-4): per-option counts are administrator-only before a form closes, and the tally is published only for a closed form.

## 3.3 Traceability

Table 3.3 maps each requirement, including derived ones, to its server code. Paths are under `app/server/src/`; the suite has 57 automated tests. The server exposes the countdown as `remainingMs`, computed by one function, `timeRemaining` in `domain/window.js`; when a ballot is submitted, `canAcceptVotes` applies the same window rule, so the displayed countdown and the decision cannot disagree.

**Table 3.3 — Requirement traceability**

| Requirement | Handled in app/server (file · function) |
|---|---|
| CR-1 | services/formService.js · createForm, listForms |
| CR-2 | services/formService.js · option CRUD; domain/eligibility.js · checkOption; services/voteService.js · castBallot |
| CR-3 | services/voteService.js · castBallot, checkReceipt; crypto.js · encrypt, newReceipt; db.js · ballots |
| CR-4 | services/authService.js · requestOtp, verifyOtp; middleware/auth.js · requireAuth, requireAdmin; routes/admin.js · guard; services/formService.js · form and option CRUD, setStatus |
| CR-5 | domain/window.js · phaseOf, timeRemaining, canAcceptVotes, validateWindow; services/formService.js · shape, updateForm |
| CR-6 | services/authService.js · requestOtp, verifyOtp; crypto.js · hashOtp; services/voteService.js · castBallot; db.js · users.phone, ux_ballot_once; sms/index.js · sendOtp |
| P-1 | db.js · inTransaction, ux_ballot_once; services/voteService.js · castBallot |
| P-2 | crypto.js · encrypt, voterHash; services/voteService.js · castBallot |
| P-3 | services/reportService.js · results; services/formService.js · liveCounts |

Presentation evidence:

```
[[CLIENT-EVIDENCE — PM to fill: countdown display, administrator window editor]]
```

## 3.4 Deliberately excluded

CR-7 is excluded by withdrawal. There is no self-registration and no identity proofing: the administrator provisions accounts, so the system cannot verify that an account belongs to the person it names, and the single-vote rule is per account per form, not per person. Administrator access is a role, not a separate login. Per-option counts are never published while a form is open. The earlier auditor and presiding-officer roles are not carried forward.
