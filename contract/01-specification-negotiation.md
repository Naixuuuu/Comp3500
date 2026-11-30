# 01 Specification negotiation — how the customer's requirements were settled

| | |
|---|---|
| Document | Contract record, document 1 of 2 |
| Prepared by | `ca`, the Customer's Technical Assistant. On the customer's side; not a party to the contract and not a decision-maker, except for the one decision the Customer delegated (CR-13). |
| Prepared for | The Customer (human) and the Project Manager (`pm`) |
| Date | 30 November 2026, revised the same day after the Customer's decisions |
| Status | **FINAL — aligned to the frozen requirements and to `process/01-journal.md` entries 005, 006 and 007. The contract was signed on 30 November 2026 (journal entry 007).** |
| Requirements input | `docs/00-customer-statement.md` — **FROZEN** — together with the Customer's decisions in `process/01-journal.md` entries 005 and 006, now folded into `docs/01-requirements.md` (v3, **FROZEN**), and the contract terms settled in journal entry 007. This document must never become a second source of requirements. |
| System state | The repository was restarted from an empty tree (journal entry 000). There is **no implementation code** (pm log, round 0: 0 lines), and no specification exists yet: the requirements were frozen first, deliberately, so that the specification is written from them rather than the other way round. The archived first attempt (git tag `attempt-1-baseline`) is an **abandoned prototype**, reused only as design knowledge (journal entry 004). |

> **What this record is for.** The customer stated requirements twice (batch 1 and batch 2), and then
> answered **eleven** open questions — four in journal entry 005, seven in journal entry 006 — all
> before a specification exists. This document records (a) what the customer asked for, (b) exactly
> where each settled point was decided, so the settlement is checkable rather than asserted, (c) what
> remains a delivery-team proposal rather than a customer decision, and (d) the trade-offs the
> customer has now accepted. The requirements themselves are in `docs/01-requirements.md`, which is
> frozen.
>
> `CUSTOMER TO DECIDE` in double square brackets would mark a decision that belongs to the customer and
> has not been made. **There are none left at requirements level.** A fact that is not known and must
> not be invented would be marked in square brackets; the only such facts left in the contract
> documents are contract facts (names, dates, group data), listed in document 2.

**Counts for this document.** The requirements of record are **14** (`M1 = 14`): CR-1 … CR-6,
CR-8 … CR-11 from the customer's statement and CR-12 … CR-13 from the customer's decisions. All 12
have a testable acceptance criterion (`M2 = 12`), recorded in `docs/01-requirements.md` and re-counted
in `process/logs/ca/log.md` entry 004. **M3 = 2**: the two platform requirements were added after a specification existed; the eleven earlier decisions were made before the
specification exists, so no written specification has to be rewritten. The archive-era counts (6
statements, 10 effective requirements, M2 = 0) are superseded and must not be quoted.

---

## 1. What the customer asked for

The frozen statement (`docs/00-customer-statement.md`) is the only source of the first ten requirement
identifiers and must not be edited. The meanings, in English and without adding anything:

### 1.1 Batch 1 — original scope (frozen statement)

| ID | The customer's meaning |
|---|---|
| **CR-1** | The system can hold several voting forms, more than one at a time. |
| **CR-2** | Each form presents options, and a voter chooses one. |
| **CR-3** | Every ballot is recorded, not just counted in memory. |
| **CR-4** | There is an administrator sign-in, and the administrator can create, read, update and delete forms. |
| **CR-5** | A form shows a countdown: a live timer, not only a date. |
| **CR-6** | The same user cannot vote twice; identity may be checked by phone number, or similar. |

### 1.2 Batch 2 — refinements and one withdrawal (frozen statement)

| ID | The customer's meaning |
|---|---|
| **CR-7** | The requirement that the interface be as simple as possible is **withdrawn**. The customer says the mistake was theirs; the requirement is removed, not quietly dropped. |
| **CR-8** | The countdown may be **changed by the site administrator on the form**. |
| **CR-9** | **No voting once the countdown reaches zero.** |
| **CR-10** | Phone verification is to be built: the team finds a text-message service, follows its documentation, writes a test script, and uses the **paid service only at release**. |
| **CR-11** | **Live counting may be viewed only by the administrator.** |

### 1.3 Requirements added by later customer decisions

| ID | The customer's decision | Source |
|---|---|---|
| **CR-12** | **One phone number, one account**: a number belongs to exactly one account, and the system enforces it. Later narrowed to: the number only, used only to deliver the sign-in code, shown masked in every interface, and no other personal data beyond name and number. | journal entry 005 (D-IDENTITY); journal entry 006, answer 7 |
| **CR-13** | **A recorded ballot cannot be tied to the account that cast it** — decided by the Customer's technical assistant under delegation, with the alternative, the reason, the cost and the reversal condition recorded. | journal entry 005 (D-SECRECY); decision text in `docs/01-requirements.md` CR-13 |

**The requirements of record are CR-1 to CR-6 and CR-8 to CR-13.** CR-7 is withdrawn. The full,
testable statement of each is in `docs/01-requirements.md`; this table is a map, not a second
requirements document.

---

## 2. What the customer has decided, and where

Eleven points were unsettled when the customer's statement was frozen. All eleven were answered
before the specification exists. The journal entry is given for each so the settlement can be checked:

| # | Point | What the customer decided | Source |
|---|---|---|---|
| 1 | How the sign-in code reaches the voter | **Simulated delivery until release**: the code is shown on screen and recorded; the phone is **not** verified; a paid service is used only at release (CR-10). | journal entry 005 (D-SMS) |
| 2 | What "the same user" means, and the phone/account relation | The **account** is the unit; one phone number belongs to exactly one account (CR-6, CR-12). | journal entry 005 (D-IDENTITY) |
| 3 | Ballot linkability | **Delegated** to the technical assistant; decided that a recorded ballot cannot be tied to the account that cast it (CR-13). | journal entry 005 (D-SECRECY) |
| 4 | What the countdown counts down to | **One target: the closing time.** No two-phase countdown; before the opening time the interface states the phase and runs no timer (CR-5, CR-8). | journal entry 005 (D-COUNTDOWN) |
| 5 | May voting resume after the closing time? | **No.** Once the closing time has passed, the form accepts no further ballot and cannot be reopened for voting (CR-4, CR-8, CR-9). | journal entry 006, answer 1 |
| 6 | Who pays for real delivery at release; what if a message cannot reach a voter? | **The project pays.** A failed delivery is an error the system reports, the event is recorded, and the administrator can re-issue; a failure must never silently block a voter (CR-10). | journal entry 006, answer 2 |
| 7 | One option or several per ballot? | **Exactly one** (CR-2). | journal entry 006, answer 3 |
| 8 | May a form that already holds ballots be changed or deleted? | **Not deleted; not editable once it closes; its options freeze when it opens** (CR-3, CR-4, CR-8). | journal entry 006, answer 4 |
| 9 | Who may see the final count after voting has stopped? | **Any signed-in account** (CR-11). | journal entry 006, answer 5 |
| 10 | Confirm the out-of-scope list | **Confirmed**, with accessibility excluded as a **claim** but not as a **measurement** (§6 below; `docs/01-requirements.md` §4.3). | journal entry 006, answer 6 |
| 11 | What may be kept of voters' phone numbers? | **The number only**, used only to deliver the sign-in code, shown **masked** in every interface; **no other personal data beyond name and number** (CR-12). | journal entry 006, answer 7 |

**Eleven decisions, zero left open at requirements level.** The five points the customer's own batch 2
settled (CR-7 to CR-11) are also no longer open; they are part of the frozen statement. The count that
matters for the contract is: **all requirement-level decisions are made before the specification
exists**, which is what makes a specification-based fixed contract honest. The two later additions (M3 = 2) are the cost of the Customer fixing the platform after a first round had been built.

---

## 3. What remains a delivery-team proposal, not a customer decision

These are design choices the customer has deliberately left to the delivery team. None of them is a
requirement, and none may be presented to the customer as agreed. Each becomes binding only when it is
recorded as a design decision (ADR) or accepted at a round gate.

| # | Proposal | Why it is not a customer decision |
|---|---|---|
| 1 | **Administrator sign-in shape**: a separate administrator-only sign-in, or one sign-in that recognises administrators | The customer requires that an administrator can sign in (CR-4); the shape is a design choice (`docs/01-requirements.md` CR-4, design matter). |
| 2 | **How the first administrator's identity is created**, and whether there are several administrators | A setup matter; the customer did not specify it. |
| 3 | **Whether voter accounts are created through the client or by another route** | The customer decided accounts are created by an administrator (journal 005); the route is a design choice. |
| 4 | **Opening time handling**: how it is set and whether it can be changed before opening | The customer decided the phase behaviour (journal 005); the setting and editing rules are design choices. |
| 5 | **Session and sign-in-code validity periods** (how long a sign-in lasts, how long a code is valid) | Operational security values; not customer-visible requirements beyond "the code must be typed back and a wrong code fails". |
| 6 | **Whether to give the voter a receipt** | The customer never asked for one; a receipt would be a scope addition needing a change request (`docs/00-glossary.md` §4). |
| 7 | **Whether an individual recorded ballot is editable or deletable** | The customer has protected the record by forbidding form deletion and option changes (CR-4); no operation on the ballot record itself was requested. |
| 8 | **Mechanism of the ballot unlinkability** (for example a random per-ballot value) | The customer decided the property (CR-13 does not require linkability); the mechanism is a design choice that must satisfy the acceptance criterion. |
| 9 | **The exact text-message service** | The customer decided the delivery team chooses it (CR-10, condition 1). |
| 10 | **Deployment and operational choices** (process model, backups, monitoring) | Out of scope in the delivered code (confirmed, journal 006, answer 6). |

If a proposal is built and the customer accepts it at a gate, it is still **not** a requirement of
record; changing it later is a design change, not a requirements change, unless it changes a
customer-visible behaviour outside `docs/01-requirements.md`.

---

## 4. The eleven decisions, in plain language

The customer should be able to read this section without the rest of the document.

1. **The code is shown on screen, not sent to a phone, until release.** The sign-in step checks that the right code was typed; it does not prove the phone belongs to the voter. At release a real paid service is used, the project pays, and a failure is reported, recorded and can be re-issued — a voter is never left waiting silently.
2. **One account, one vote on each form.** A voter has an account with one phone number. One person with two phone numbers can hold two accounts and vote once with each on the same form; the system cannot tell that the two accounts are the same person.
3. **A ballot cannot be traced to the account that cast it.** Whoever runs the system can see the counts but cannot work out how each person voted. The price is that the duplicate-vote protection rests on one step in the system and must be tested directly; if a duplicate ever gets through, the decision will be revisited.
4. **One countdown, to the closing time.** Before the form opens it says so; while it is open, the countdown runs; at zero it stops accepting ballots. The administrator can change the closing time until the form closes.
5. **A closed form stays closed.** Once the closing time has passed it accepts no ballot and cannot be reopened.
6. **The project pays for real delivery at release**, and a delivery failure is reported, recorded and can be re-issued; it never silently blocks a voter.
7. **Exactly one option per ballot.**
8. **A form holding ballots is protected.** It is never deleted; it cannot be edited once it closes; its options cannot change once it opens.
9. **Any signed-in account can see the final count once voting has stopped**; while voting is running, only the administrator sees the live count.
10. **Accessibility is measured and reported, but no conformance claim is made.** The design must record which accessibility checks it does and does not meet.
11. **Only a name and a phone number are held about a voter**, the number is used only to send the sign-in code, and every interface shows it masked.

---

## 5. Trade-offs the customer has now accepted, in plain language

These are recorded because they cost the customer something visible. The customer accepted them with
the decisions above; they are not the team's private choices.

### 5.1 A ballot is unlinkable to its voter — and the duplicate guard is one step deep
The customer delegated the ballot-linkability decision (journal entry 005). The decision: a recorded
ballot carries nothing that identifies or can be turned into the account that cast it (CR-13). Reason:
a voter's choice should not be recoverable from the system's records by whoever runs the system.
**What it costs:** the stored records cannot refuse a second ballot on their own; the protection rests
on the single step that records the ballot and marks the account as having voted, and a defect there
could let a second ballot through. The delivery team must test that refusal directly. **What would
reverse it:** a second ballot from the same account accepted in testing or at acceptance.

### 5.2 The phone is not verified; real delivery is untested until release
Simulated delivery is the customer's decision (journal entry 005), and the project pays for the paid
service at release (journal entry 006). **What it costs:** anyone who can see the screen can complete
the sign-in step; a number that belongs to nobody can still be entered on an account; and the first
real delivery is exercised only at release. A failed delivery is reported, recorded and can be
re-issued, so a voter is not silently blocked, but the flow is proven before release, not the phone.

### 5.3 One account per phone number is not one person, one vote
The customer decided one phone number, one account (journal entry 005), and accepted the limitation
(journal entry 006): a person who controls two phone numbers can hold two accounts and cast one ballot
with each on the same form. The tests must demonstrate exactly one ballot per account per form and no
more; they must not claim one person, one vote.

### 5.4 The record of events is not tamper-evident
The customer confirmed the out-of-scope list (journal entry 006, answer 6), which includes no
tamper-evident record of events. The audit trail the delivery keeps (including the demonstration
sign-in code) is append-only in software only; someone with write access to the system's stored data
could alter it. This is an accepted boundary, not an omission.

### 5.5 Server trust: no cryptographic verifiability, and no receipt is required
The customer confirmed that no cryptographic verifiability is in scope (journal entry 006, answer 6):
a voter cannot cryptographically prove the published count is correct, and trust is placed in the
server and the key holder. A receipt was never requested; if the delivery team proposes one, it is a
scope addition, not a requirement.

---

## 6. Out-of-scope boundaries, confirmed by the customer

The customer confirmed the proposed boundaries (journal entry 006, answer 6). They are recorded in
`docs/01-requirements.md` §4.3 and repeated here; the requirements document governs the wording.

| Boundary | What it means for the customer |
|---|---|
| **No self-registration** | A voter cannot create an account; an administrator creates it. |
| **No identity proofing** | The system cannot prove an account belongs to the person it names; one ballot is per account, not per person. |
| **No mobile-specific layout** | No claim of design for a particular screen size or device. |
| **No formal accessibility conformance claim** | The system may not say it conforms to an accessibility standard. **Exception, deliberately kept: accessibility is not excluded from measurement — the design must measure and report what it does and does not meet.** |
| **No tamper-evident record of events** | The record of events is not proof against someone with write access changing it. |
| **No cryptographic verifiability** | No voter can cryptographically verify the count; trust is placed in the operator. |
| **No paper-ballot path, presiding officer or auditor** | The system is the only route to a ballot; no independent auditor exists. |
| **No account lifecycle** | No password change, reset, unlock, deletion or permission change for accounts. |
| **No multi-process or high-availability guarantee; no load or availability figure** | No claim that the system keeps working across processes, failures or load. |
| **No multi-tenancy; no localisation** | One installation serves one voting context; the interface is in English only. |
| **No operational hardening in the delivered code** | No transport security, rate limiting, monitoring or backups in the delivered system. |

No other exclusion is agreed. A scope addition needs a change request under document 2, section 5.

---

## 7. Evidence: what I checked, and what it proves

**E1 — the archived automated suite.** `node --test` at commit `b78e5b4` gives **62 tests, 62 pass,
0 fail** (`api.test.js` 34, `domain.test.js` 17, `sms.contract.test.js` 11). Evidence about the
archived prototype only; the new build has no code yet (pm log, round 0: 0 lines).

**E2 — API probe against the archive, in-memory database, no file written.** Sign-in step one masked
the phone and, in mock mode, returned a demo code which the mock transport captured; the stored code
was a 64-hex keyed digest; the first ballot returned `201` with a receipt and the second `409
already_voted`; the stored `voter_hash` equalled a recomputation of the voter's hash under the
application key; a refused ballot left a `vote.refused` audit entry with its reason code; live counts
were `200` for an administrator and `403` for a voter; counts on an open form were `403` for voter
and administrator and `200` after closing; `POST /api/auth/register` returned `404`; a duplicate
phone returned `409 phone_taken`.

**E3 — second probe.** Administrator account list masked phone numbers; form detail exposed counts
but no voter-roll identities; extending a live form's countdown succeeded and the audit recorded only
the field's name; opening a form whose closing time had already passed was allowed, and a title-only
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
documents are explicitly not usable as contemporaneous records (`process/02-lessons-from-attempt-1.md`),
which is why the evidence above comes from code, tests and commands, not from the archive's reports.

---

## 8. Record findings the customer should know

1. **The requirement set was settled before the specification, not after it.** All eleven decisions
   are recorded in journal entries 005 and 006, with dates, and folded into the frozen requirements
   (`docs/01-requirements.md` v3). This is the ordering the previous attempt got wrong
   (`process/02-lessons-from-attempt-1.md`).
2. **The contract record was realigned on 30 November 2026.** It previously listed the eleven points
   as open team defaults and, in places, presented design choices as agreed scope (document 2
   section 3). That drift is recorded in the assistant's log (entry 004) and fixed in both contract
   documents; each settled item now names its journal entry, so the alignment is checkable rather
   than asserted.
3. **Two source defects remain in the frozen record, recorded but not repaired.** The first batch's
   quotation lists six items and omits the interface-simplicity item that the second batch withdraws
   (F-1); the frozen item 2 reads `对项`, read as `选项` ("option") using the archived record (F-2).
   The frozen file is evidence and both measurement conditions receive the same text, so repairing it
   would invalidate the comparison.
4. **Numbers in the archive drifted.** The archive's report draft quoted 57 tests and its old charter
   31; the verified figure is 62. The new process records each number with the command that produced
   it (`process/00-charter.md` §6).
5. **The archive's documents are not trustworthy as process evidence.** The project's own review found
   the round reports were reconstructions and two screenshots did not show what they claimed; only
   code, tests and commands from the archive were used in section 7.

---

## 9. Decisions the customer still has to make

**None.** All eleven requirement questions were answered before the specification (journal entries 005
and 006), and the requirements are frozen with no open questions and no unresolved placeholders
(`docs/01-requirements.md` v3, §5). The contract terms were settled and signed on 30 November 2026
(journal entry 007): the contract model is **specification-based, fixed scope** — the time-boxed
alternative was rejected — and every procedural window is set, including the signature date. No
decision in either contract document depends on an unanswered question.

A later requirement change is a change request under document 2, section 5, and is counted in M3.
**M3 currently = 0.** The customer is not locked out by an accepted round (document 2, section 5.6).

**What this document decides.** Nothing that belongs to the customer. It records the customer's
statement, the eleven decisions with their journal entries, the proposals the delivery team still
makes, the trade-offs the customer accepted, the confirmed scope boundaries, and the settled contract
terms. The requirements themselves are frozen in `docs/01-requirements.md`.
