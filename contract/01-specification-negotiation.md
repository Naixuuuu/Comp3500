# 01 Specification negotiation — how the customer's requirements were settled

| | |
|---|---|
| Document | Contract record, document 1 of 2 |
| Prepared by | `ca`, the Customer's Technical Assistant. On the customer's side; not a party to the contract and not a decision-maker. |
| Prepared for | The Customer (human) and the Project Manager (`pm`) |
| Date | 30 November 2026 |
| Status | **DRAFT for the customer's confirmation.** No decision in this document is the assistant's. |
| Requirements input | `docs/00-customer-statement.md` — **frozen**, both batches, hash recorded in `process/logs/pm/log.md`. This document must never become a second source of requirements. |
| System state | The repository was restarted from an empty tree (journal entry 000). There is **no implementation code** (pm log, round 0: 0 lines). The only delivered behaviour available as evidence is the archived first attempt, git tag `attempt-1-baseline` (commit `b78e5b4`), which the project classifies as an **abandoned prototype**, reused only as design knowledge (journal entry 004). |

> **What this record is for.** The customer has stated requirements twice: batch 1 (the original
> scope) and batch 2 (five refinements, one of which withdraws a requirement). This document records
> (a) what those statements mean, (b) which ambiguities in them are now settled by the customer's own
> batch-2 decisions, and (c) which remain team defaults that the customer has never decided. The new
> build has not started, so the "what the archive did" column is evidence about the **abandoned
> prototype**, not a description of the deliverable; it is used only to show what the ambiguity
> looked like in a working system.
>
> `[[CUSTOMER TO DECIDE: ...]]` marks a decision that belongs to the customer and has not been made.
> The assistant does not make it. `[[...]]` marks a fact that is not known and must not be invented.

**Counts for this document.** The customer's frozen statement records **11 statements**: six
requirements in batch 1 (`CR-1`…`CR-6`) and five in batch 2 (`CR-7`…`CR-11`), of which `CR-7` is a
withdrawal. The requirements of record are therefore **10 effective requirements** (6 original + 4
amendments). M1 as recorded by the Project Manager is 6 in batch 1 plus 5 amendments; M2 (requirements
with an acceptance criterion) is **0 until `docs/01-requirements.md` exists** — that is my next
deliverable, and the gate cannot pass without it.

---

## 1. What the customer asked for

The frozen statement (`docs/00-customer-statement.md`) is the only source of requirements. It quotes
both batches verbatim and must not be edited. The meanings, in English and without adding anything:

### Batch 1 — original scope

| ID | The customer's meaning |
|---|---|
| **CR-1** | The system can hold several ballot forms, more than one at a time. |
| **CR-2** | Each form presents options, and a voter chooses one. |
| **CR-3** | Every ballot is recorded, not just counted in memory. |
| **CR-4** | There is an administrator login, and the administrator can create, read, update and delete forms. |
| **CR-5** | A form shows a countdown: a live timer, not only a date. |
| **CR-6** | The same user cannot vote twice; identity may be checked by phone number, or similar. |

### Batch 2 — refinements and one withdrawal

| ID | The customer's meaning |
|---|---|
| **CR-7** | The requirement that the interface be as simple as possible is **withdrawn**. The customer says the mistake was theirs; the requirement is removed, not quietly dropped. |
| **CR-8** | The countdown may be **changed by the site administrator on the form**. |
| **CR-9** | **No voting once the countdown reaches zero.** |
| **CR-10** | Phone verification is to be built: the team finds an SMS provider, follows its documentation, writes a test script, and uses the **paid API only at release**. |
| **CR-11** | **Live counting may be viewed only by the administrator.** |

Batch 2 is not a set of suggestions to the design group. It resolves open questions that were left
open in the previous attempt and it is part of the frozen input. It will be formalised as testable
acceptance criteria in `docs/01-requirements.md`.

---

## 2. What batch 2 settled (customer decisions)

Before the restart, the project had five open design questions (D-1 to D-5) and a set of gaps where
the customer's words stopped. Batch 2 answers five of them. These are **customer decisions** and are
not to be re-opened by the delivery team as if they were design choices.

| # | Open point | What the customer decided | Evidence |
|---|---|---|---|
| 1 | **What "simple interface" means** (D-4) | Withdrawn: the requirement is removed. | `docs/00-customer-statement.md` batch 2 (CR-7); archive `final_project/rounds/round-01.md` D-4 |
| 2 | **What happens when the countdown reaches zero** (D-2) | No voting at zero. | batch 2 (CR-9) |
| 3 | **Phone-based identity** (D-3) | Build it: find the SMS provider, follow the documentation, write a test script, paid API only at release. | batch 2 (CR-10) |
| 4 | **Who may see live counts** (D-5) | The administrator only. | batch 2 (CR-11) |
| 5 | **May the countdown be changed while a form exists** | Yes — changed by the administrator on the form. | batch 2 (CR-8) |

**Five open points are therefore settled by the customer.** They are recorded above so that a later
reader cannot mistake them for team defaults — the failure mode the archive's process review found
(`process/02-lessons-from-attempt-1.md`).

---

## 3. What remains open (team defaults)

Each row below is an ambiguity the customer's statement does not settle. Each is currently running on
a team default. The "archive precedent" column says what the abandoned prototype did, which is useful
evidence of the consequence but **not** a decision for the new build.

| # | Open point | Archive precedent (abandoned prototype) | Evidence | Status |
|---|---|---|---|---|
| 6 | **What the countdown counts to** | A two-phase countdown: to opening before the window opened, to closing while open. Draft and closed forms showed a status message instead of a clock. | archive `window.js · timeRemaining`; test `api.test.js B1`; screenshot `03-vote-countdown.png` (E1, E4) | **Team default.** The customer decided *that* the countdown exists (CR-5) and *that* zero stops voting (CR-9) and *that* it is editable (CR-8), but never what it counts to. |
| 7 | **Who may see published results, and when** | Published results were refused for every role until the form closed; live counts were administrator-only. | archive `services/reportService.js · results`; `api.test.js E1`–`E4`; E2 | **Team default.** CR-11 settles live counts; it says nothing about the published tally. |
| 8 | **What window edits are allowed while a form is live** | Any edit that would place the current instant outside the resulting window was refused; extending was allowed. A live form whose window had lapsed could not be edited at all, even title-only. The audit recorded only the field name, never the old/new values. | archive `services/formService.js · updateForm`; `api.test.js D2`, `F8`; E3 | **Team default.** CR-8 says the countdown may be changed; the guard and the audit content are not stated. |
| 9 | **What "administrator login" means** | One shared sign-in for every role; the administrator was a role on the account, not a separate login screen; administration routes were role-guarded. | archive `services/authService.js`; `middleware/auth.js`; `api.test.js A10`, `F1` | **Team default.** The customer's words do not choose between a role and a separate login screen. |
| 10 | **What administrator CRUD must not do** | A form holding ballots could not be deleted; a closed form could not be edited; options froze at opening; at least two options were needed to open; no ballot could be edited or deleted. | archive `services/formService.js`; `api.test.js F2`–`F6`, `C3`, `C4` | **Team default.** The customer asked for CRUD and said nothing about limits that protect the record. |
| 11 | **How voter accounts come into existence** | Only an administrator could create an account (API only); no self-registration; demo accounts came from a development seed. The client had no account-provisioning screen. | archive `routes/admin.js`; `services/formService.js · createUser`; `api.test.js A7`–`A10`; E2 (register route 404) | **Team default.** The customer's statement does not say how accounts are created. |
| 12 | **What "one person, one vote" means** | Enforced per **account**, per form: one ballot row per account per form, unique phone per account, one transaction plus a database duplicate guard. No identity proofing, so one person with two phone numbers could hold two accounts and vote twice. | archive `db.js`; `domain/eligibility.js`; `api.test.js C1`, `C2`, `C6`, `F7`; E2 | **Team default, and a limitation the customer must accept or change.** |
| 13 | **How secret a ballot must be** | Encrypted ballot payload (AES-256-GCM), no account column, plus a **deterministic** per-form hash of the voter's username under one application key. Without the key the record could not be linked; with the key **and** the database a ballot could be recomputed to a voter. | archive `crypto.js`; `db.js` ballots schema; `api.test.js C3`; E2 (hash recomputation matched) | **Team default; never decided by the customer.** The archive mixed this up: its specification called it "accepted", its communication record said it was the customer's call. It is the customer's call. |
| 14 | **Whether an audit trail is required, and how strong it is** | A trail existed: insert and list only, administrator-readable, covering sign-in, administration, votes, refusals with a reason code and result reads. Not tamper-evident; no retention or export; window changes recorded only the field name; refused votes were logged after rollback. | archive `services/audit.js`; `services/reportService.js`; `api.test.js C5`; E2, E3 | **Team default.** Not in the customer's statement at all. |
| 15 | **Which SMS provider, and who pays** | The archive used Textbelt with a mock transport for development and a provider-test mode that spends no credit; real delivery was release-only. | archive `config.js`; `sms/`; `sms.contract.test.js C1`–`C11`; E2 | **Partly decided by the customer** (CR-10 requires a documented provider, a test script, paid API at release); **the provider choice and who pays `[[SMS COST]]` are team defaults.** |
| 16 | **What is out of scope** | Recorded boundaries: no self-registration; no identity proofing; no mobile-specific layout; no tamper-evident audit trail; no cryptographic verifiability; no paper-ballot or officer path; no auditor role; no account lifecycle; no multi-process or high-availability guarantee; no load or availability claim; no multi-tenancy; no localisation. | archive specification §6; archived UX audit §6; E4 | **Team default, awaiting customer confirmation.** The customer never said these; they are proposed boundaries. |

**Count.** Of the **16 open points in this document, 5 are settled by the customer's batch-2
decisions** and **11 are running on team defaults**. The archive-era count (one customer decision,
twelve team defaults) is superseded by batch 2 and should not be quoted. This is the central fact of
this record: five of the decisions the previous attempt made on the team's own authority have now
been made by the customer, and eleven have still not been made by anyone but the team.

---

## 4. The team defaults, in plain language

The new build does not have to repeat any of these; if it does, the customer has accepted a team
default rather than a requirement.

1. **The countdown has two phases and the server is the judge.** Before the window opens the timer
   counts to opening; while voting is open it counts to closing; at the closing instant ballots are
   refused. The customer decided that a countdown exists and that zero stops voting (CR-5, CR-9), but
   not the shape of the countdown.
2. **Published results are closed-only.** A voter sees no result until a form closes. CR-11 settles
   live counts being administrator-only; it does not settle the published tally.
3. **A live window can be changed, but not so as to stop voting.** CR-8 explicitly allows the
   administrator to change the countdown; the archive's extra guard (refuse changes that would stop
   voting) and its thin audit record (field name only) are team choices the customer has not seen.
4. **"Administrator login" is a role on the shared sign-in.** There is no separate administrator
   login screen in the archive. The customer's words do not choose between the two readings.
5. **Accounts are created by an administrator, through the API.** The archive client had no account
   screen, no password reset and no unlock; the customer's statement does not say how accounts, or
   identity, are established.
6. **The audit trail is an extra.** It was never requested; the archive built one because the
   previous project's requirements (from outside this customer's statement) expected it. Its
   evidentiary strength is a team choice.
7. **The encryption and hashing scheme is entirely a team choice**, and it carries the linkability
   trade-off in section 5.
8. **Operational security rules are team choices with visible consequences:** a 30-minute session, a
   5-minute one-time code, a permanent lock after five failed sign-ins with no unlock, and a one-time
   temporary password that could never be changed.

---

## 5. Trade-offs the customer has to be told about, in plain language

### 5.1 A ballot can be linked to a voter by whoever holds the key and the database
The archived ballot row had no account number, but it carried a fingerprint computed from the
voter's account name and the form under the same single application key that encrypted the ballot.
Anyone holding the database **and** the key could recompute each voter's fingerprint and attach a
name to a ballot. Without the key the fingerprint cannot be reversed. A random fingerprint per ballot
would remove the linkability, but the database could no longer refuse a duplicate ballot by itself.
**`[[CUSTOMER TO DECIDE: accept deterministic voter fingerprints, or require a random per-ballot fingerprint and depend on application code for the duplicate guard]]`**

### 5.2 Phone delivery: the customer's decision, and what is still risky
CR-10 decides the approach: a documented SMS provider, a test script, the paid API only at release.
What is still not settled is the provider, the account holder and the cost `[[SMS COST]]`. What is
still not proven is that a real phone ever receives a message: in the archive the development
transport was a mock and the code was displayed on screen. The flow is proven; the phone is not.
**`[[CUSTOMER TO DECIDE: accept a development-time test/demo as the evidence and a paid provider at release, or require a real-delivery test before acceptance; and decide who holds the provider account and pays for it]]`**

### 5.3 Entitlement is per account, not per person
"One person, one ballot" is implemented as "one account, one ballot per form". One phone number can
belong to only one account, but nothing proves the phone belongs to the named person and no identity
document is checked. One person who controls two phone numbers can hold two accounts and vote twice.
The archive's roll also contained every account on every form, and could not be curated.
**`[[CUSTOMER TO DECIDE: accept entitlement per account per form, or extend scope with identity proofing and roll management]]`**

### 5.4 The audit trail is append-only by convention, not tamper-evident
The archived service layer had no update or delete operation for the audit table, but anyone with
write access to the database file could alter history. There was no hash chain, retention policy or
export; a window change recorded only the field name; a refused vote was logged after rollback, so a
crash in that gap lost the entry.
**`[[CUSTOMER TO DECIDE: accept a software-level append-only trail, or require tamper-evident evidence and old/new values for every window change]]`**

### 5.5 Server trust, and what a receipt proves
Whoever held the application key could decrypt every ballot. There was no cryptographic proof that
the published count was correct and no public bulletin board. A receipt proved that a ballot was
**recorded**, not that it was **counted**.
**`[[CUSTOMER TO DECIDE: confirm that server-trust and "receipt proves recording, not counting" are acceptable for this system]]`**

---

## 6. Out-of-scope boundaries proposed for the customer to accept

These are the proposed boundaries, repeated from the archive's specification. They are not
omissions, but they are not customer decisions either; the customer must confirm them.

| Boundary | What it means for the customer |
|---|---|
| **No self-registration** | A voter cannot create an account; an administrator must create it. |
| **No identity proofing** | The system cannot prove an account belongs to the person it names; one vote is per account, not per person. |
| **No mobile-specific layout** | The archived client had no responsive design rule; its evidence was desktop width only; the administration screen overflowed a narrow screen and there was no mobile-device test. |
| **No tamper-evident audit trail** | The trail is append-only in software only; it cannot prove that nobody altered history. |

Also proposed as out of scope: no cryptographic verifiability; no paper-ballot path or
presiding-officer role; no auditor role; no account lifecycle (password change, reset or unlock); no
multi-process or high-availability guarantee; no load or availability claim; no multi-tenancy; no
localisation.
**`[[CUSTOMER TO DECIDE: confirm this out-of-scope list, adding or removing items]]`**

---

## 7. Evidence: what I checked, and what it proves

**E1 — the archived automated suite.** `node --test` at commit `b78e5b4` gives **62 tests, 62 pass,
0 fail** (`api.test.js` 34, `domain.test.js` 17, `sms.contract.test.js` 11). This is evidence about
the archived prototype only; the new build has no code yet (pm log, round 0: 0 lines).

**E2 — API probe against the archive, in-memory database, no file written.** Sign-in step one masked
the phone and, in mock mode, returned a demo code which the mock transport captured; the stored code
was a 64-hex keyed digest; the first ballot returned `201` with a receipt and the second `409
already_voted`; the stored `voter_hash` equalled a recomputation of the voter's hash under the
application key; a refused ballot left a `vote.refused` audit entry with its reason code; live counts
were `200` for an administrator and `403` for a voter; results on an open form were `403` for voter
and administrator and `200` after closing; `POST /api/auth/register` returned `404`; a duplicate
phone returned `409 phone_taken`.

**E3 — second probe.** Administrator account list masked phone numbers; form detail exposed counts
but no roll identities; extending a live window succeeded and the audit said only
`form.updated … window`; opening a form whose window had already ended was allowed, and a title-only
patch on that lapsed open form was refused; five wrong passwords produced five `401` responses and
the sixth attempt with the correct password produced `403 account_locked`; no unlock route existed
(`404`).

**E4 — screenshots.** Nine archived browser captures, produced by a walkthrough script at a
1254 x 847 viewport with the locale pinned to English. Evidence of the archived client's rendering
only.

**E5 — documents.** The archive's specification (21 functional requirements, acceptance criteria and
a traceability matrix that itself admits partial coverage), 14 use cases, module and API documents,
and a UX audit of 69 checks (30 pass, 14 partial, 25 fail, with the failures stated).

**What the evidence does not prove.** The suite covers the archived behaviour only; the archive's
traceability matrix says 6 of 21 functional requirements are fully covered and 15 have named gaps.
There is no load, availability or multi-process evidence; no real phone delivery; no mobile or
assistive-technology evidence; and the archived client had no automated tests. The archive's process
documents are explicitly not usable as contemporaneous records: the project's own review found the
round reports were written after the fact and that two screenshots were byte-identical
(`process/02-lessons-from-attempt-1.md`), which is why the evidence above comes from code, tests and
commands I ran, not from the archive's reports.

---

## 8. Record findings the customer should know

1. **Batch 2 is the customer's voice, and it settles five points the previous attempt had left to the
   team.** It must be formalised in `docs/01-requirements.md` before the specification, or the same
   ambiguity will reappear.
2. **`docs/01-requirements.md` does not exist yet.** The requirements are frozen in
   `docs/00-customer-statement.md`, but they are not yet testable: M2 = 0. This is the next artefact
   and it is mine to produce.
3. **No customer-authored verdict exists in the new process record yet.** Batch 2 is customer
   authorised; the acceptance verdicts in the charter will be the customer's own.
4. **The archive's documents are not trustworthy as process evidence.** The archive's own lessons
   record says the round reports were reconstructions and two screenshots did not show what they
   claimed; only code, tests and commands from the archive were used in section 7.
5. **Numbers in the archive drifted.** The archive's report draft quoted 57 tests and its old charter
   31; the verified figure is 62. The new process records each number with the command that produced
   it (`process/00-charter.md` section 6).

---

## 9. Decisions the customer still has to make

These 11 decisions correspond to the team-default rows in section 3. They are the contract's open
points and block a clean signature (document 2, section 8). The five batch-2 decisions in section 2
are **not** in this list: they are already the customer's.

1. `[[CUSTOMER TO DECIDE: what the countdown counts to — two phases (to opening, then to closing) or a single target — and that ballots are refused at exactly the closing instant]]`
2. `[[CUSTOMER TO DECIDE: confirm that published results are closed-only (live counts being administrator-only is already decided by CR-11)]]`
3. `[[CUSTOMER TO DECIDE: confirm the limits on changing a live form's countdown/window, and whether each change must record the old and new times]]`
4. `[[CUSTOMER TO DECIDE: confirm that "administrator login" may be a role on the shared sign-in rather than a separate login screen]]`
5. `[[CUSTOMER TO DECIDE: confirm the record-protecting limits on forms and options: a form holding ballots cannot be deleted, a closed form cannot be edited, options freeze at opening, and at least two options are needed to open]]`
6. `[[CUSTOMER TO DECIDE: confirm how accounts are created (administrator only, no self-registration) and whether that must be possible from the client as well as the API]]`
7. `[[CUSTOMER TO DECIDE: accept entitlement per account per form rather than per person, or extend scope to identity proofing and roll management]]`
8. `[[CUSTOMER TO DECIDE: accept deterministic voter fingerprints (key holder can link a ballot to a voter), or require a random per-ballot fingerprint and accept a weaker database-level duplicate guard]]`
9. `[[CUSTOMER TO DECIDE: accept the audit trail as a software-level append-only extra with no tamper evidence, retention or export, or require stronger evidence]]`
10. `[[CUSTOMER TO DECIDE: accept a permanent account lock with no unlock and no password reset, or require an account lifecycle before acceptance]]`
11. `[[CUSTOMER TO DECIDE: confirm the SMS provider choice and who holds the account and pays for use [[SMS COST]]; and confirm the out-of-scope boundaries in section 6]]`

**What this document decides.** Nothing. It records the customer's two statements, the five points
batch 2 settled, the eleven points still running on team defaults, the evidence from the archived
prototype, and the decisions that belong to the customer. The customer's answers belong in
`docs/01-requirements.md` (requirements of record) and, once the contract is signed, changes are
recorded in the journal.
