# 01 Specification negotiation — how the customer's requirements were settled

| | |
|---|---|
| Document | Contract record, document 1 of 2 |
| Prepared by | `ca`, the Customer's Technical Assistant. On the customer's side; not a party to the contract and not a decision-maker. |
| Prepared for | The Customer (human) and the Project Manager (`pm`) |
| Date | 30 November 2026 |
| Status | **DRAFT for the customer's confirmation.** No decision in this document is the assistant's. |
| System state | The repository was **restarted from an empty tree** on 30 November 2026 (journal entry 000). The new build (`src/`) does not exist yet. The only delivered behaviour that can be tested is the **archived first attempt**, git tag `attempt-1-baseline` (commit `b78e5b4`), which the project records as an **abandoned prototype, not a deliverable** (`process/02-lessons-from-attempt-1.md`). |

> **Why this record still matters after the restart.** The customer's requirements did not change
> when the repository was restarted (journal entry 002: the requirements of record are fixed from
> that point). What changed is that the engineering work is no longer done: the new build starts at
> the requirements. So this document records (a) what the customer asked for, (b) every point their
> words leave open, (c) what the archived attempt did about each point, and (d) which of those
> settlements the customer had actually made — which is only one of thirteen. For the new build,
> every point in section 3 is **open again** unless the customer decides it now.
>
> `[[CUSTOMER TO DECIDE: ...]]` marks a decision that belongs to the customer and is not made. The
> assistant does not make it. `[[...]]` marks an unknown fact that must not be invented.

---

## 1. What the customer asked for

The customer's statement is preserved in the archive:
`attempt-1-baseline:final_project/rounds/round-01.md` section 1 records it in the customer's own
language, with an English restatement. The restatement is used here; if the two ever disagree, the
customer's original wording governs. The requirements are also the frozen input to the measurement
plan (`process/03-metrics.md` section 1) and to the control condition
(`process/04-control-experiment.md`), so they must be recorded verbatim in
`docs/01-requirements.md` before the build starts. **That file does not exist yet** in the new
tree — a finding, because the charter makes it artefact A1 and the gate cannot pass without it.

| ID | What the customer asked for | What the words do not settle |
|---|---|---|
| **CR-1** | The system can hold several ballot forms, more than one at a time. | How many; how long they last; who creates them; what a form contains. |
| **CR-2** | Each form presents options, and a voter chooses one. | How many options are needed; whether the list may change later; what "one" means if it does. |
| **CR-3** | Every ballot is recorded, not just counted in memory. | Whether the choice must be secret; how a voter proves a ballot was recorded; who may see counts and when. |
| **CR-4** | There is an administrator login, and the administrator can create, read, update and delete forms. | Whether the administrator has a separate login or is a role on the shared one; what the administrator must **not** do to a form that already has votes; how accounts come into existence. |
| **CR-5** | A form shows a countdown: a live timer, not only a date. | What the countdown counts to; what happens at zero; whether the countdown or the window may be edited after voting starts. |
| **CR-6** | The same user cannot vote twice; identity may be checked by phone number, or similar. | Whether "user" means a person or an account; whether identity is proven at all; which channel performs the phone check; who pays for it. |
| **CR-7** | The interface should be as simple as possible. | **Withdrawn by the customer before specification.** Not a requirement. Recorded in the archive's communication record (entry 004). |

**The requirements of record are CR-1 to CR-6.** CR-7 is withdrawn. No requirement says anything
about: ballot secrecy strength; the visibility of a running count; an audit trail; mobile layout;
accessibility; performance; or how voter accounts are created.

**M1 (requirements stated) = 6.** **M2 (requirements with at least one acceptance criterion) = 0
in the new tree at the time of writing**, because `docs/01-requirements.md` and the specification
have not been written. That is not a criticism of the build; it is the state the gate has to
change before design starts.

---

## 2. What was left open

The archive's requirement record (`attempt-1-baseline:final_project/rounds/round-01.md` section 3)
put five questions to the customer as decisions the customer must make (D-1 to D-5). The record
shows the customer answered none of them in writing. Later project records added three further open
areas: whether the countdown and live-window rules were acceptable (`communications.md` entries 010
and 018), and the ballot-linkability trade-off, which was expressly reserved for the customer
(entry 020). The remaining gaps are simply where the customer's words stop.

---

## 3. The open points, one by one

The "what the archive did" column is evidence about the **abandoned prototype**, not a description
of the current deliverable. Evidence ids are defined in section 7.

### 3.1 The five questions the team put to the customer (archive)

| # | Open point | What the archive's prototype did | How I checked it | Settlement then, and status now |
|---|---|---|---|---|
| 1 | **D-1 — what the countdown counts to** | While a form was open, the client showed a live timer to the next boundary: to opening before the window began, to closing after. Draft and closed forms showed a status message instead of a false clock. | `window.js` · `timeRemaining`; `Countdown.vue`; test `api.test.js B1`; screenshot `03-vote-countdown.png`; E1, E4 | **Team default.** No customer answer. **Open for the new build.** |
| 2 | **D-2 — what happens at zero** | At exactly the closing instant the window counted as ended, not open; the server refused a ballot even if the administrator had not closed the form. The client re-read the form when its timer reached zero. | `domain/window.js` · `phaseOf`; `api.test.js D3`; `domain.test.js D3`; `Countdown.vue`; E1 | **Team default.** The archived code comments attribute the rule to the customer in the customer's original language, but no customer statement is in the record. **Open for the new build.** |
| 3 | **D-3 — phone as the identity check** | Sign-in required a password and a six-digit one-time code; the code was stored only as a keyed digest; the response masked the phone number; the default delivery was an in-process mock, so the demo displayed the code on screen; one phone number could hold only one account. | `services/authService.js`; `sms/`; `api.test.js A1`–`A6`; `sms.contract.test.js C1`–`C11`; `api.test.js F7`; E2 | **Customer's words permit phone verification; choosing it as the second factor and every delivery mechanism were team defaults.** **Open for the new build.** |
| 4 | **D-4 — what "simple" means** | The client had three signed-in views — Vote, Results, Administration — plus sign-in. | `App.vue`; E4 | **Settled by the customer, by withdrawal:** CR-7 was removed. No customer-authored sentence recording the withdrawal exists in the archive (a record defect, see section 8). **Not a requirement for the new build.** |
| 5 | **D-5 — who may see a running count** | Live per-option counts were available only to an administrator; published results were refused for every role until a form closed. | `services/formService.js` · `liveCounts`; `services/reportService.js` · `results`; `api.test.js E1`–`E4`; E2 | **Team default.** No customer statement; the archived code comments call it the customer's rule. **Open for the new build.** |

### 3.2 The gaps the customer's words left

| # | Open point | What the archive's prototype did | How I checked it | Settlement then, and status now |
|---|---|---|---|---|
| 6 | **What "one person, one vote" means** | Enforced **per account, per form**: one ballot row per account per form, unique phone per account, one transaction with a database duplicate guard. No identity proofing, so one person with two phone numbers could hold two accounts and vote twice. | `db.js`; `domain/eligibility.js`; `api.test.js C1`, `C2`, `C6`, `F7`; spec of record; E2 | **Team default.** **Open for the new build; a limitation the customer must accept or change.** |
| 7 | **How voter accounts come into existence** | Only an administrator could create an account (API only); no self-registration; demo accounts came from a development seed. The client had no account-provisioning screen. | `routes/admin.js`; `services/formService.js` · `createUser`; `api.test.js A7`–`A10`; E2 (register route 404); archived UX audit (non-goal: account-provisioning UI) | **Team default.** **Open for the new build.** |
| 8 | **What "administrator login" means** | One shared sign-in for every role; administrator was a role on the account, not a separate login screen; administration routes were guarded. | `services/authService.js`; `middleware/auth.js`; `api.test.js A10`, `F1`; archived specification §2.1 | **Team default.** **Open for the new build.** |
| 9 | **What administrator CRUD must not do** | A form holding ballots could not be deleted; a closed form could not be edited; options froze at opening; at least two options were needed to open; no ballot could be edited or deleted. | `services/formService.js`; `api.test.js F2`–`F6`, `C3`, `C4`; E2 | **Team default.** **Open for the new build.** |
| 10 | **May the countdown/window change while voting is live** | Yes on a live form, but any change that would put the current instant outside the resulting window was refused; extending and shortening-to-a-future-time were allowed. A live form whose window had lapsed could not be edited at all, even title-only. The audit recorded only the field name, not the values. | `services/formService.js` · `updateForm`; `api.test.js D2`, `F8`; E3 | **Team default.** **Open for the new build.** |
| 11 | **How secret a ballot must be** | Encrypted ballot payload (AES-256-GCM), no account column, plus a **deterministic** per-form hash of the voter's username under one application key. Without the key the record could not be linked; with the key **and** the database a ballot could be recomputed to a voter. | `crypto.js`; `db.js` ballots schema; `api.test.js C3`; archived specification NFR-3; E2 (hash recomputation matched) | **Never decided by the customer; the archived code comments and the specification disagreed about whether it was "accepted".** **Open, and explicitly the customer's call.** |
| 12 | **Whether an audit trail is required, and how strong** | A trail existed: insert and list only, administrator-readable, covering sign-in, administration, votes, refusals with a reason code, and result reads. Not tamper-evident (no hash chain); no retention or export; window changes recorded only the field name; refused votes were logged after rollback. | `services/audit.js`; `services/reportService.js`; `api.test.js C5`; archived specification FR-21, NFR-5; E2, E3 | **Team default.** Not in the customer's requirements. **Open for the new build.** |
| 13 | **What is out of scope** | Recorded boundaries: no self-registration; no identity proofing; no mobile-specific layout; no tamper-evident audit trail; no cryptographic verifiability; no paper-ballot or officer path; no auditor role; no account lifecycle (password change, reset, unlock); no multi-process or high-availability guarantee; no load/availability claim; no multi-tenancy; no localisation. | Archive specification §6; archived UX audit §6; E2 (no unlock route); E4 | **Team default, awaiting customer acknowledgement.** No customer sentence accepting these boundaries is in the record. **Open for the new build.** |

**Count.** Of the **13 open points above, 1 was settled by a customer decision** (point 4, which the
withdrawal of CR-7 disposed of). The other **12 are team defaults**. Of the five questions actually
put to the customer (D-1 to D-5), none was answered in writing: D-4 became moot, and D-1, D-2, D-3
and D-5 remain defaults. **The restart does not inherit any of these settlements**: they are open
again for the new build unless the customer decides them (section 9). This is the central fact of
this record.

---

## 4. The team defaults, in plain language

These are behaviours the archived prototype had that the customer never asked for. The new build
does not have to repeat any of them; if it does, the customer has effectively accepted a team
default.

1. **The countdown has two phases and the server is the judge.** Before the window opens the timer
   counts to opening; while voting is open it counts to closing; at the closing instant the server
   refuses ballots even if no administrator has closed the form. The only customer sentence is "a
   form shows a countdown".
2. **Running counts are administrator-only; published results are closed-only.** A voter sees no
   per-option count until a form closes; the administrator sees the live count at any time. The
   customer never said who may see a count.
3. **A live window can be changed while voting runs.** The archived build refused only changes that
   would stop voting, and audited the change by field name only. Earlier ballots could therefore be
   cast under a window the customer did not see and the audit cannot reconstruct.
4. **"Administrator login" was a role on the shared sign-in.** There was no separate administrator
   login screen. The customer's words do not choose between the two readings.
5. **Accounts existed only because an administrator created them, through the API.** The archived
   client had no account screen, no password reset and no account unlock.
6. **The audit trail, the encryption scheme and the phone mechanics were extra or team-chosen.**
   The customer never asked for an audit trail; the encryption and hashing scheme were entirely the
   team's choice; the provider, the mock/test modes, the on-screen demo code and the international
   phone format were team choices.
7. **Operational security rules were team choices with visible consequences.** A 30-minute session,
   a 5-minute one-time code, a permanent lock after five failed sign-ins (no unlock), and a
   one-time temporary password that could never be changed.

---

## 5. Trade-offs the customer has to be told about, in plain language

None of these was accepted by the customer. The new build must present them again at the point the
design proposes them.

### 5.1 A ballot can be linked to a voter by whoever holds the key and the database
The archived ballot row had no account number, but it carried a fingerprint computed from the
voter's account name and the form under the same single application key that encrypted the ballot.
Anyone holding the database **and** the key could recompute each voter's fingerprint and attach a
name to a ballot. Ballot secrecy was real against someone holding only the database, and not real
against the operator holding both. A random fingerprint per ballot would remove the linkability, but
the database could no longer refuse a duplicate ballot by itself.
**`[[CUSTOMER TO DECIDE: accept deterministic voter fingerprints, or require a random per-ballot fingerprint and depend on application code for the duplicate guard]]`**

### 5.2 Phone delivery was simulated
The archived default SMS mode was `mock`: the message was captured inside the server, and the
one-time code was returned in the response and shown on screen so the demonstration could proceed.
A provider-test mode validated a real request without spending credit; real delivery was never
exercised. The flow was proven; the phone was not. A real deployment needs a provider account, a
key and credit `[[SMS COST]]`.
**`[[CUSTOMER TO DECIDE: accept simulated delivery as evidence, or require a real-delivery test before acceptance; and decide who holds the provider account and pays for it]]`**

### 5.3 Entitlement was per account, not per person
"One person, one ballot" was implemented as "one account, one ballot per form". One phone number
could belong to only one account, but nothing proved the phone belonged to the named person and no
identity document was checked. One person with two phone numbers could hold two accounts and vote
twice. The roll also contained every account on every form, and could not be curated.
**`[[CUSTOMER TO DECIDE: accept entitlement per account per form, or extend scope with identity proofing and roll management]]`**

### 5.4 The audit trail was append-only by convention, not tamper-evident
The archived service layer had no update or delete operation for the audit table, but anyone with
write access to the database file could alter history. There was no hash chain, no retention policy
and no export; a window change recorded only the field name; a refused vote was logged after
rollback, so a crash in that gap lost the entry.
**`[[CUSTOMER TO DECIDE: accept a software-level append-only trail, or require tamper-evident evidence and old/new values for every window change]]`**

### 5.5 Server trust, and what a receipt proves
Whoever held the application key could decrypt every ballot. There was no cryptographic proof that
the published count was correct and no public bulletin board. A receipt proved that a ballot was
**recorded**, not that it was **counted**.
**`[[CUSTOMER TO DECIDE: confirm that server-trust and "receipt proves recording, not counting" are acceptable for this system]]`**

---

## 6. Out-of-scope boundaries the customer is treated as having accepted

The archived specification reported these boundaries, and the new contract repeats them as proposed
scope boundaries. They are not omissions; they must be accepted explicitly, because nothing in the
record shows the customer saying so.

| Boundary | What it means for the customer |
|---|---|
| **No self-registration** | A voter cannot create an account; an administrator must create it. |
| **No identity proofing** | The system cannot prove an account belongs to the person it names; one vote is per account, not per person. |
| **No mobile-specific layout** | The archived client had no responsive design rule at all; its evidence was recorded at desktop width only; the administration screen overflowed a narrow screen and there was no mobile-device test. |
| **No tamper-evident audit trail** | The trail is append-only in software only; it cannot prove that nobody altered history. |

Also recorded as out of scope: no cryptographic verifiability; no paper-ballot path or
presiding-officer role; no auditor role; no account lifecycle (password change, reset or unlock);
no multi-process or high-availability guarantee; no load or availability claim; no multi-tenancy;
no localisation.
**`[[CUSTOMER TO DECIDE: confirm this out-of-scope list, adding or removing items]]`**

---

## 7. Evidence: what I checked, and what it proves

**E1 — the archived automated suite.** The archive passes its suite: `node --test` at commit
`b78e5b4` gives **62 tests, 62 pass, 0 fail** (`api.test.js` 34, `domain.test.js` 17,
`sms.contract.test.js` 11). This is evidence about the archived prototype, not about the new build.
Two other test counts appear in the archive (57 in the report draft, 31 in the old team charter);
the verified count for the archived implementation is 62.

**E2 — API probe, in-memory database, no file written.** Sign-in step one masked the phone and, in
mock mode, returned a demo code which the mock transport captured; the stored one-time code was a
64-hex keyed digest; the first ballot returned `201` with a receipt and the second `409
already_voted`; the stored `voter_hash` equalled a recomputation of the voter's hash under the
application key; a refused ballot left a `vote.refused` audit entry with the reason code; live
counts were `200` for an administrator and `403` for a voter; results on an open form were `403` for
voter and administrator and `200` after closing; `POST /api/auth/register` returned `404`; a
duplicate phone returned `409 phone_taken`.

**E3 — second probe.** Administrator account list masked phone numbers; form detail exposed counts
but no roll identities; extending a live window succeeded and the audit said only
`form.updated … window`; opening a form whose window had already ended was allowed, and a title-only
patch on that lapsed open form was refused; five wrong passwords produced five `401` responses and
the sixth attempt with the correct password produced `403 account_locked`; no unlock route existed
(`404`).

**E4 — screenshots.** Nine archived browser captures, produced by a walkthrough script at a
1254 x 847 viewport with the locale pinned to English. They are evidence of the archived client's
rendering only.

**E5 — documents.** The archive's specification (21 functional requirements, acceptance criteria,
traceability matrix identifying which requirements are only partly covered), its 14 use cases, its
module and API documentation, and its UX audit (69 checks: 30 pass, 14 partial, 25 fail, with the
WCAG failures stated rather than hidden).

**What the evidence does not prove.** The suite covers the archived behaviour only; the archive's
own traceability matrix says 6 of 21 functional requirements are fully covered and 15 have named
gaps. There is no load, availability or multi-process evidence; no real phone delivery; no mobile or
assistive-technology evidence; and the archived client had no automated tests. The archive's process
documents are explicitly **not** usable as contemporaneous records — the project's own review found
that the round reports were written after the fact and that two screenshots were byte-identical
(recorded in `process/02-lessons-from-attempt-1.md`). That is why the evidence above is drawn from
the code, the tests and commands I ran, not from the archive's reports.

---

## 8. Record findings the customer should know

1. **No customer-authored decision or verdict is in the archive.** The only customer-voiced text is
   the requirement statement; the withdrawals and "decisions" appear only in a Project-Manager log.
   That is why the count in section 3 is one customer decision and twelve team defaults.
2. **Rules were attributed to the customer that the customer never stated.** The archived code
   comments called the zero-boundary rule, the administrator-only live count and the editable
   countdown "the customer's rules"; the customer-voiced record contains none of those sentences.
3. **"Accepted" and "undecided" were mixed for the ballot linkability trade-off.** The archive's
   specification called it "accepted, not solved" while its communication record said it was the
   customer's call.
4. **Numbers drifted.** The archive's report draft quoted 57 tests, its old charter 31, and the
   verified figure 62. The new process fixes this with a gate check on every claim
   (`process/00-charter.md` section 6).

---

## 9. Decisions the customer has to make

These are the same decisions for the new build. Until they are recorded in
`docs/01-requirements.md`, they are team defaults and may be changed only through the change
procedure in document 2.

1. `[[CUSTOMER TO DECIDE: accept deterministic voter fingerprints (key holder can link a ballot to
   a voter), or require a random per-ballot fingerprint and accept a weaker database-level
   duplicate guard]]`
2. `[[CUSTOMER TO DECIDE: confirm the two-phase countdown (to opening, then to closing) and that
   ballots are refused at exactly the closing instant]]`
3. `[[CUSTOMER TO DECIDE: confirm administrator-only live counts and closed-only published
   results]]`
4. `[[CUSTOMER TO DECIDE: confirm whether a live form's window may be changed, whether a lapsed live
   form may be edited, and whether window changes must record old and new times]]`
5. `[[CUSTOMER TO DECIDE: confirm that "administrator login" may be a role on the shared sign-in
   rather than a separate login screen]]`
6. `[[CUSTOMER TO DECIDE: confirm the record-protecting limits on forms and options: a form holding
   ballots cannot be deleted, a closed form cannot be edited, options freeze at opening, and at
   least two options are needed to open]]`
7. `[[CUSTOMER TO DECIDE: confirm how accounts are created, and whether administration must be
   possible from the client as well as the API]]`
8. `[[CUSTOMER TO DECIDE: accept entitlement per account per form rather than per person, or extend
   scope to identity proofing and form-level roll management]]`
9. `[[CUSTOMER TO DECIDE: accept simulated phone delivery as the evidence, or require a
   real-delivery test; and decide who holds the SMS provider account and pays for credit
   [[SMS COST]]]]`
10. `[[CUSTOMER TO DECIDE: accept a permanent account lock with no unlock and no password reset, or
    require an account lifecycle before acceptance]]`
11. `[[CUSTOMER TO DECIDE: accept the audit trail as a software-level append-only extra with no
    tamper evidence, retention or export, or require stronger evidence]]`
12. `[[CUSTOMER TO DECIDE: confirm the out-of-scope list in section 6, adding or removing items]]`
13. `[[CUSTOMER TO DECIDE: confirm the contract model in document 2 and the date by which
    decisions 1–12 are to be given [[CUSTOMER DECISION DEADLINE]]]]`

**This document decides nothing.** It records what the customer asked for, what the archived
prototype did about it, which decisions were actually the customer's (one), and which remain team
defaults. The customer's answers belong in `docs/01-requirements.md` (the requirements of record)
and, for changes after signature, in the journal; the contract in document 2 is what turns those
answers into obligations.
