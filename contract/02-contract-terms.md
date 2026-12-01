# 02 Contract terms — voting system delivery

| | |
|---|---|
| Document | Contract record, document 2 of 2 |
| Status | **AGREED — signature date 30 November 2026** (journal entry 007). Aligned to the frozen requirements (`docs/01-requirements.md` v3) and to `process/01-journal.md` entries 005, 006 and 007. In force from the signature date. |
| Version | 3 (final, 30 November 2026) |
| Parties | **Customer** (a member of the student group; single point of contact) and the **delivery team** (Project Manager `pm`, design group `dg-req` / `dg-design` / `dg-ux`, development group `dv-impl` / `dv-verify`, presentation `dv-deck`) |
| Customer's technical assistant | `ca`. On the customer's side; not a party; owns the requirements record and this contract; checks evidence; makes no decisions. |
| Requirements input | `docs/00-customer-statement.md` — **frozen** — and the Customer's eleven decisions in `process/01-journal.md` entries 005 and 006, folded into `docs/01-requirements.md` (v3, **frozen**). The contract terms themselves were settled in journal entry 007. This contract does not add requirements; it binds the parties to that frozen record. |
| Date prepared | 30 November 2026 (final: contract model confirmed and procedural windows set, journal entry 007) |

> **Plain-language promise.** This document says who decides what, what counts as proof, what
> happens if something changes, and what happens if one side stops. A decision that belonged to the
> customer and had not been made was marked CUSTOMER TO DECIDE; **there are none left at requirements
> level** (journal entries 005 and 006). A date, cost or name that is still unknown is marked in
> square brackets and must be filled in, never guessed. This is a course project: no money changes
> hands, and the "cost" of a change is work, schedule and evidence, not currency.

---

## 1. Definitions and precedence

| Term | Meaning here |
|---|---|
| **customer statement** | The frozen text in `docs/00-customer-statement.md`. Both measurement conditions receive it byte-identically. It is evidence and may not be edited. |
| **requirement of record** (`CR-n`) | A requirement that is current and binding after all Customer changes. There are **fourteen**: `CR-1` … `CR-6`, `CR-8` … `CR-13` (behaviour), plus `CR-14` (the Node.js + Express platform) and `CR-15` (the architecture must be chosen, recorded and checkable), added by journal entries 013 and 014. `CR-7` is the withdrawn requirement and is not one of them. |
| **customer decision** | A decision the Customer made after the statement, recorded in the journal entry for it and folded into the requirements of record. All eleven were made before the specification exists (journal entries 005 and 006). |
| **delegated decision** | A decision the Customer handed to their technical assistant, recorded with the decision, its reason in plain language, its cost and its reversal condition (journal entry 005; CR-13). |
| **derived requirement** (`FR-n`) | A testable functional requirement derived from a CR in the specification. It may not add customer-visible scope without a change request. |
| **use case** (`UC-n`) | A realisation of an FR. |
| **design decision** (`ADR-n`) | A recorded decision with alternatives, trade-off, accepted risk and a checkable reversal condition (charter section 8, amended). |
| **test** (`TST-n`) | An automated test that demonstrates a requirement. |
| **increment** | One round's working, validated, demonstrable slice of `src/`. |
| **evidence** | A named test from `tests/`, a screenshot that shows the claimed state, or a recorded command transcript. A claim without evidence is a finding, not a fact. |
| **gate** | The per-artefact pass/fail check in `process/00-charter.md` section 4. |

**Precedence.** These documents do not rank against one another; they govern different questions, and
an apparent disagreement is a defect to fix rather than a rule to apply:

- **what the Customer asked for** is governed by the frozen statement (`docs/00-customer-statement.md`),
  which is evidence and is never edited;
- **what counts as done** is governed by the requirements of record (`docs/01-requirements.md`), which
  express the frozen statement together with every Customer decision recorded in the journal;
- **how work is accepted, changed and bounded** is governed by the contract
  (`contract/02-contract-terms.md`);
- **the report and the round reports** are records, never sources of obligation: a report claim that is
  not true of the code is a defect to correct, not a promise to keep.

If two of these appear to conflict, the conflict is recorded in `process/01-journal.md` and resolved at a
gate. No document silently overrides another, and none of them outranks the Customer's own words about
what was asked for.

---

## 2. Which contract model applies, and why

The course is explicit that a **specification-based fixed contract** — a contract that sets out in
advance the functionality to be implemented — **precludes interleaving specification and
development**, which is the normal behaviour of incremental and agile work. For interleaved work the
course pairs the project with a different contract form, one that pays for developer time rather than
guaranteed functionality, at the risk that what will be delivered cannot be guaranteed (Lecture 3,
page 48, "Contractual issues").

**The model this project operates: a specification-based fixed-scope contract.** The restart put the
project in the one state where that model is honest: the customer's requirements are frozen
(`docs/00-customer-statement.md`), the requirements have been formalised into testable acceptance
criteria before design (`docs/01-requirements.md` v3, frozen), and design precedes code. The process
is still incremental — design, implementation and validation repeat per round, and a rejected round
returns to design — but that incrementality is confined to implementation below the frozen
specification: the *specification is settled once*, before design, and it is not re-opened mid-build
except through the change procedure. The scope ceiling is the frozen requirements: CR-1 to CR-6,
CR-8 to CR-11 and CR-12 to CR-13 (CR-7 is a withdrawal).

**The conditions for a clean signature were met before it was signed.** All eleven points were answered
before the specification existed — four in journal entry 005, seven in journal entry 006 — and folded
into the frozen requirements (`docs/01-requirements.md` v4: M1 = 14, M2 = 14, zero open questions,
zero placeholders, M3 = 2 after the platform requirements of journal entries 013 and 014). The route was taken:

1. the customer answered the eleven decisions (journal entries 005 and 006);
2. `docs/01-requirements.md` records the answers as testable acceptance criteria — every requirement
   has at least one (M2 = 12 of 12);
3. the requirements are frozen before the design group starts. That ordering is the thing this
   project is demonstrating, so it is recorded rather than assumed.

The fallback the previous attempt ran — a time-boxed incremental engagement in which the specification
is refined as work proceeds — is **not** needed and must not be used. The customer's guarantee is the
frozen scope in `docs/01-requirements.md`.

**Consequences of the model.**

- The delivery team cannot be held to behaviour that was never specified or accepted; the customer
  cannot be held to accept behaviour that was never evidenced.
- A request outside the frozen requirements is a change, not an expectation (section 5).
- The archived attempt is an **out-of-contract artefact**: it is reused at the abstraction level only
  (knowledge, not code; journal entry 004), and no requirement is satisfied by pointing at it.
- The customer's later changes are measured as M3 (requirements changed after first specification) in
  `process/03-metrics.md`; they are not silent edits to the frozen text. **M3 currently = 0**, because
  all eleven decisions were made before the specification exists.

The Customer confirmed the contract model in journal entry 007: **specification-based, fixed scope**.
The time-boxed incremental alternative was **rejected**: the deadline is fixed at 8 December 2026, and
a time-boxed engagement guarantees only an increment at a time; with eight days left the customer needs
a scope ceiling, not an open-ended engagement. The terms are signed under this model (section 10).

---

## 3. Scope: what is being delivered, per requirement

The deliverable is a working system in `src/` (with `tests/`), specified by the artefacts in
`process/00-charter.md` section 4 and accepted through the gate in section 4 of this contract. The
archived first attempt is **not** part of the deliverable; it is reused as design knowledge only.

| Requirement | What delivery must make true and evidenced | Source of the agreed scope |
|---|---|---|
| **CR-1** Several voting forms | More than one voting form can exist at the same time; creating one does not replace, hide or change another; each can be viewed on its own. Evidence: two forms existing independently. | frozen statement, batch 1 item 1 |
| **CR-2** Options, exactly one per ballot | Each form presents its own options; a ballot names exactly one option belonging to that form; a ballot naming more than one option, or an option from another form, is refused. Evidence: an accepted single-option ballot and the refusals. | frozen statement batch 1 item 2; exactly one: journal entry 006, answer 3 |
| **CR-3** Ballots recorded | Every accepted ballot is recorded on its form; the record survives a stop and start and is the source of every count; a form holding ballots cannot be deleted and its options cannot change after opening. Evidence: stored-record inspection and the CR-4 refusals. | frozen statement batch 1 item 3; protection: journal entry 006, answer 4 |
| **CR-4** Administrator sign-in and form management | An administrator signs in and creates, views, changes and deletes voting forms, subject to the agreed protections: never delete a form holding ballots; no change once the form has closed; options freeze when the form opens. Evidence: each allowed operation and each refused operation. | frozen statement batch 1 item 4; protections: journal entry 006, answers 1 and 4 |
| **CR-5** Countdown | A voting form has opening and closing times; before opening the interface states the phase and shows no countdown; while open it shows a countdown to the closing time that changes as time passes; at the closing time it reads zero and voting stops. Evidence: observations before, during, and at the closing time. | frozen statement batch 1 item 5; shape: journal entry 005 (D-COUNTDOWN) |
| **CR-6** One ballot per account | One ballot per account per voting form; the same account may vote on each form; the account is the unit. Evidence: a duplicate-ballot refusal and an accepted ballot on a second form. This is not one person, one vote (document 1 §5.3). | frozen statement batch 1 item 6; account unit: journal entry 005 (D-IDENTITY) |
| **CR-7** Interface simplicity | **Withdrawn by the customer.** Not a requirement; recorded so the withdrawal is visible. | frozen statement batch 2 item 5 |
| **CR-8** Administrator changes the countdown | The administrator changes the closing time until the form closes; the countdown and the stopping moment follow the change; a closed form cannot be changed or reopened. Evidence: a permitted change and a refused change after closing. | frozen statement batch 2 item 1; single target: journal entry 005; no reopening: journal entry 006, answer 1 |
| **CR-9** No ballots at zero, no reopening | At the closing time ballots are refused without any administrator action; after the closing time the form cannot be made to accept ballots again. Evidence: a boundary refusal and the failed attempt to reopen. | frozen statement batch 2 item 2; no reopening: journal entry 006, answer 1 |
| **CR-10** Phone-number step, simulated delivery | Sign-in generates a code for the account's phone number, shows it on screen until release, and completes only when the code is typed back; at release the paid service is used, the project pays, a failed delivery is reported, recorded and can be re-issued without silently blocking the voter. The phone is not verified (document 1 §5.2). Evidence: the simulated flow, the test script, the failure handling. | frozen statement batch 2 item 3; simulation: journal entry 005 (D-SMS); payer and failure handling: journal entry 006, answer 2 |
| **CR-11** Live count administrator-only; final count for signed-in accounts | While a form is open, only the administrator sees the live per-option count; after it closes, any signed-in account sees the final count. Evidence: an administrator read, a non-administrator refusal while open, a signed-in read after closing. | frozen statement batch 2 item 4; final count: journal entry 006, answer 5 |
| **CR-12** One phone number per account; minimal personal data | One phone number belongs to exactly one account and each account has exactly one number; the only personal data held is a name and the number; the number is used only for the sign-in code and is shown masked in every interface. Evidence: duplicate-number refusal, account-record inspection, masking check, use check. | journal entry 005 (D-IDENTITY); journal entry 006, answer 7 |
| **CR-13** Ballots cannot be tied to the account | A recorded ballot carries nothing that identifies or can be turned into the account that cast it; the separate record of who voted does not show which ballot. Evidence: stored-record inspection plus the duplicate-refusal test. | journal entry 005 (D-SECRECY), delegated decision; cost and reversal condition in document 1 §5.1 |
| **CR-14** Node.js with Express | The server runs on Node.js and Express is a declared runtime dependency used for the HTTP surface; every documented operation is answered through the Express application. Evidence: the start command, the dependency declaration, and the operation register exercised end to end. | frozen statement batch 3, item 1; journal entry 013 |
| **CR-15** Architecture chosen, recorded, enforceable | The architecture names the separation it uses, states why it suits this problem, records at least one rejected alternative with its reason, and defines a boundary that a check can exercise. Evidence: the architecture document, the decision records, and a boundary check that passes on the build and whose checkability is shown by a recorded failing run. | frozen statement batch 3, item 2; journal entries 013 and 014 |

**What this section deliberately does not do:** it does not name a design. It says what must be true,
not how. The derived requirements (`FR-n`), use cases, design decisions (`ADR-n`) and tests (`TST-n`)
are the delivery team's job; the customer agrees the observable outcome and the evidence. Where a row
names a customer decision, the journal entry is given so the agreed scope is checkable.

**Team proposals, not scope.** The delivery team may propose choices the customer has deliberately
left open: the shape of administrator sign-in, how the first administrator's identity is created,
whether account creation is available through the client, opening-time handling, session and
sign-in-code validity periods, whether to give the voter a receipt, whether an individual recorded
ballot may be edited or deleted, the mechanism of ballot unlinkability, the text-message service, and
deployment choices. They are listed in document 1 section 3. **None is scope:** each is accepted or
refused at a gate (or recorded as a design decision), and the customer may refuse any of them. A
proposal that would add customer-visible capability — a receipt, for example, or the ability to edit a
recorded ballot — is also a change under section 5 before it is built; a gate acceptance of a design
choice does not by itself add scope.

**Derived and supporting scope.** The specification may need requirements the customer did not state
(single-ballot enforcement, ballot unlinkability, administrator-only operations and so on). The design
group derives them from the CRs and records them as `FR-n`; the customer accepts any derived
requirement with a visible consequence (privacy, what the system will not do, cost) and may refuse the
rest. Derived requirements that add customer-visible capability are a change under section 5.

**Confirmed out-of-scope boundaries.** The Customer confirmed the proposed list (journal entry 006,
answer 6). The boundaries are recorded in full in document 1 section 6 and `docs/01-requirements.md`
§4.3: no self-registration; no identity proofing; no mobile-specific layout; no formal accessibility
conformance claim — **but accessibility is measured and reported, because the exclusion is of a
claim, not of a measurement**; no tamper-evident record of events; no cryptographic verifiability; no
paper-ballot path, presiding officer or auditor; no account lifecycle; no multi-process or
high-availability guarantee; no load or availability figure; no multi-tenancy; no localisation; no
operational hardening in the delivered code. Also outside the contract: reuse of archived code, schema
or document text, and migration. No other exclusion is agreed; a scope addition needs a change under
section 5.

**Recorded against this contract.** A first delivery round was completed and then **voided by the Customer**,
because it satisfied the behaviour but not the two requirements above: it was built on Node.js without Express, and
its architecture had not been chosen and recorded as `CR-15` now requires. The implementation and its documents were
withdrawn and archived. This is why `M3` reads 2 rather than zero, and it is recorded here rather than in a footnote:
a contract that hides a rollback cannot be used to judge the next round.

---

### Limitations the Customer has accepted

Two requirement-level limitations were put to the Customer and **accepted on 30 November 2026**. They are conditions
of the acceptance, not footnotes to it: the system is accepted with them, and each carries a reversal condition that
changes the storage representation if it is ever violated.

| Limitation | The condition accepted | Record |
|---|---|---|
| **`T-2`** | the strict unlinkability reading holds for the **record surface** and not for raw database-file internals; a ballot cannot be tied to an account through the stored records, but the file's internal layout is not claimed to hide same-transaction grouping | `decisions/ADR-004.md` |
| **`T-17`** | `FR-22` — a closed form cannot be reopened — holds **only while the release clock used for phase decisions is monotonic**; a backwards clock adjustment can make a closed form accept ballots again | `decisions/ADR-008.md` |

**What acceptance does not do.** It does not convert either into a met requirement, and no document may describe them
as met unconditionally. It records that the Customer, having seen the condition, chose to proceed with it.

---

## 4. Acceptance procedure

### 4.1 Who decides

- **The Customer** accepts or rejects each round and the final delivery. The Customer is the only
  person who accepts under this contract.
- **The Customer's technical assistant (`ca`)** owns the requirements of record and the
  customer-facing evidence summary; it checks claims against files, tests and commands and reports
  what is not evidenced. It does not decide.
- **The Project Manager (`pm`)** presents each round's artefacts and evidence and runs the gate. The
  Project Manager does not accept its own work.
- **The Group Leader** gives the group's accept/reject verdict on each round report, on the evidence
  presented, and never deals with the Project Manager directly (`process/00-charter.md` section 3).
  The round report and verdict travel through the Customer. The Group Leader's verdict is the group's
  process gate; the Customer's acceptance is the contract gate. Neither substitutes for the other.
- **The other group members** perform the third-party review: they read the round cold and report
  findings to the Group Leader. Reviewers are people; agents prepare material for them and do not
  issue the review verdict.

### 4.2 What is accepted, and against what

Each round is accepted or rejected as **one increment**, covering the gate artefacts:

1. `docs/01-requirements.md` — the frozen requirements of record (v3), which may change only by a
   recorded change request;
2. the specification and use cases derived from them, each requirement traced to a use case and an
   acceptance criterion;
3. the design decision records, each with alternatives, trade-off, accepted risk and a checkable
   reversal condition (charter section 8, amended);
4. the UX design with its accessibility measurement and stated evidence (a measurement, not a formal
   conformance claim — document 1 §6);
5. the working build in `src/` and its automated tests in `tests/`;
6. the module and interface documentation;
7. the round report to the Group Leader;
8. the round's measurements from the fixed plan (`process/03-metrics.md`), in particular:
   - **M9** contradictions between documents and code = 0 for the round;
   - **M10** unresolved placeholders = 0;
   - **M13** acceptance criteria with no test, listed explicitly (never hidden in a percentage);
   - **M4** requirements traced to a test, reported as a count;
   - **M1**, **M2** and **M3** as recorded in `docs/01-requirements.md`: M1 = 14, M2 = 14 (re-counted
     after the freeze) and M3 = 2.

**The evidence rule.** Every acceptance criterion claimed for the round must name a test, a screenshot
that shows the claimed state, or a recorded command transcript. Numbers are quoted only from a command
run in that round, with the command recorded beside them. A round cannot be accepted on a report
alone; "the tests pass" is not evidence that a requirement is met, only that named tests passed. A
screenshot that does not show the state it is named for is not evidence — the archive of the previous
attempt demonstrates exactly how that failure looks (`process/02-lessons-from-attempt-1.md`).

**The honesty rule.** A requirement with no test is listed under "not evidenced", not omitted. A
claim that cannot be traced to a file, a test or a command is a finding, and the delivered document
must correct it before acceptance.

### 4.3 Outcomes

| Outcome | When it applies | Effect |
|---|---|---|
| **ACCEPTED** | Every claimed item is evidenced; every must-have behaviour in the round is delivered; gate artefacts pass; M9 and M10 are zero; no team proposal was silently presented as agreed scope. | The increment joins the delivered baseline. The next round may start. |
| **ACCEPTED WITH RECORDED DEFECTS** | The increment works but named non-breaking defects or evidence gaps remain. | The increment enters the baseline; the defects are listed with an owner and a target round and become acceptance items later. |
| **REJECTED** | A must-have behaviour fails; a claimed behaviour is not true of the code; evidence is missing or false; the gate fails; or the round report misstates the state of the system. | Reasons return to the **design group** (not directly to the developers) and the work returns as a new increment. A rejected increment is not delivered. |

The customer may accept a round conditionally on a proposal or a contract item, and the condition is
recorded with the verdict. No verdict may be inferred from silence: a round that has not been accepted
is not part of the delivered baseline.

### 4.4 Timing and record

- The round evidence pack is due **on the same working day** after the round closes; the Customer's
  verdict is due **within 24 hours** after that.
- Verdicts are recorded in the append-only journal (`process/01-journal.md`), using ACCEPTED,
  ACCEPTED WITH RECORDED DEFECTS or REJECTED, with reasons. (The journal is the recorded place; a
  different customer-owned record would need a change under section 5.)
- A rejection states, for each reason, what would make the item acceptable.
- The round report is the artefact the Group Leader receives; the Customer forwards it and relays the
  verdict and third-party review findings to the delivery team.
- **The windows bind both sides equally.** The delivery team must present the evidence on the same
  working day and respond to a defect within 24 hours; the Customer's 24-hour acceptance window is
  fair only because the team is held to the same tightness. A contract whose windows bind only the
  customer would be a different contract.

### 4.5 Final acceptance

Final acceptance requires all of:

1. every requirement of record delivered and evidenced to the standard in section 4.2, or a recorded
   customer waiver;
2. every requirement-level question answered before the freeze (done — journal entries 005 and 006),
   with no requirement-level default carried as an assumption;
3. the known limitations in section 7 acknowledged in the Customer's verdict;
4. the course deliverables delivered by the deadline: the group project report, the presentation
   material and the material the students need for their individual logbooks (`BRIEF.md`);
5. the report containing every claim the brief demands: no invented features, no unresolved
   placeholders, every number reproduced by command, English only;
6. run instructions for the delivered system present and true, and the delivered documents
   cross-linked.

The course submission date is **8 December 2026, 23:59** (`BRIEF.md`); multiple submission is not
allowed and one file is accepted, so final acceptance must be complete before that instant. Late
final sign-off is a failure of the engagement, not a change.

---

## 5. Change procedure

### 5.1 What is a change

A change is any:

- addition, removal or alteration of a CR, including any change to the frozen statement's meaning
  (the frozen file itself is never edited; the change is recorded in the journal and applied in
  `docs/01-requirements.md`);
- alteration of an accepted customer decision or a settled contract term (journal entries 005, 006 and
  007);
- addition or alteration of a customer-visible derived requirement;
- alteration of an acceptance criterion or of the evidence standard;
- addition of an external dependency (for example a real text-message delivery account).

**Not a change:** internal implementation detail that does not alter observable behaviour; a fix that
makes the built system match the specification or this contract; an evidence repair (for example
regenerating a screenshot that does not show the claimed state). The Project Manager decides those
and records them; they are counted as defects/rework (M6, M8), not as requirements changes.

### 5.2 How a change is proposed

A change request is recorded in `process/01-journal.md` and contains: what changes; why; which
requirement, settlement or acceptance criterion it affects; and what the customer expects to see at
acceptance. `ca` restates the request in plain language and states its consequence for the customer.
Only the Customer approves.

### 5.3 What it costs

There is no money in this contract. The Project Manager must state the cost of a change as:

- the work it adds or removes, in rounds or partial rounds;
- the artefacts that must change (requirements, specification, design decision, code, tests, UX,
  module documentation, round report);
- the evidence that must be produced or re-produced;
- the schedule risk against the 8 December 2026 deadline.

The assessment is due **on the same working day**. If the change endangers the deadline, the
customer's options are stated plainly: accept the schedule risk, defer the change to after submission
(recorded as future work), or narrow another in-scope item to make room.

### 5.4 How it is decided and recorded

The Customer decides: **approved**, **deferred** or **refused**. An approved change updates the
requirements of record and the affected acceptance criteria, and the changed items are re-evidenced.
A deferred change is recorded as future work and cannot be claimed as delivered. A refused change is
closed with the reason. Every decision is journalled, and M3 (requirements changed after first
specification) counts it.

### 5.5 The default rule, after the freeze

There are no open requirement-level decisions left (journal entries 005 and 006). If a delivery
question arises that the requirements do not settle, the delivery team records it as a **proposal**
(document 1, section 3), carries it visibly in the round evidence pack, and the customer may accept it
at a gate or overturn it through this change procedure. A proposal that would add customer-visible
capability is a change under section 5 before it is built. Silence is not acceptance: a proposal the
customer has not answered is not delivered scope, and it cannot be used to avoid evidencing the
requirements that do exist. The requirements themselves change only through section 5.

### 5.6 No retroactive changes

A change cannot rewrite the evidence of an already accepted increment, and cannot make already
delivered behaviour retrospectively non-compliant. It starts a new increment and is judged by the
acceptance criteria that applied when it was delivered.

**The customer is not locked out.** An accepted round does not close the scope. The Customer may
propose a change at any time, including after acceptance of the first round. What acceptance protects
is the evidence already produced, not the customer's ability to ask for something different in later
work. Proposing is always allowed; this procedure prices and records the change, and only the evidence
already produced is protected from being rewritten.

---

## 6. What each side owes the other

### 6.1 The delivery team owes the Customer

| # | Deliverable | When | Evidence or format |
|---|---|---|---|
| 1 | The requirements of record, restated testably | **Done — frozen 30 November 2026** before design starts | `docs/01-requirements.md` v3; owned by `ca`, approved by the customer (journal entry 006) |
| 2 | Specification and use cases | Before implementation | `docs/02-…`; every requirement traced to a use case and acceptance criterion |
| 3 | Design decision records | Before implementation of each decision | `decisions/ADR-n.md`; **one** option plus mandatory alternatives, trade-off, accepted risk and a checkable reversal condition (charter section 8, amended) |
| 4 | The working build and its tests | Each round | `src/`, `tests/`; server and client test suites passing by recorded command |
| 5 | Browser evidence for client behaviours | Each round with client changes | Screenshots that show the claimed state, produced by a script that asserts the effect happened |
| 6 | Module and interface documentation; UX design with its accessibility measurement and evidence (a measurement, not a conformance claim) | Each round as it changes | `docs/` |
| 7 | The round report to the Group Leader | On the same working day after each round's gate | What works, what changed, what does not work, verified numbers, decisions needed, review findings |
| 8 | The round's measurements | Each round and at the gate | Fixed plan `process/03-metrics.md`; aggregation in `logs/pm/round-NN.md` |
| 9 | The report, presentation and logbook material | By the course deadline | `BRIEF.md` deliverables; English only; no unresolved placeholders |
| 10 | Run instructions for the delivered system | Before final acceptance | A README that describes the delivered system, not the archived attempt |
| 11 | Honest statement of limitations, evidence gaps and undecided points | Every round and in the final acceptance pack | Mirrors sections 7 and 8 of this document |
| 12 | Response to a rejection or recorded defect | Within 24 hours | A new increment with the reason addressed or the evidence supplied |
| 13 | No invented facts | Always | Every claim cites a file, a test or a command (`process/00-charter.md` section 6) |

### 6.2 The Customer owes the delivery team

| # | Item | When | Notes |
|---|---|---|---|
| 1 | The requirements statement and the requirements of record | Done — frozen in `docs/00-customer-statement.md` and `docs/01-requirements.md` (v3) | The same statement is the input to both measurement conditions; the requirements of record are frozen before design |
| 2 | Decisions on any outstanding points | **Done — all eleven answered before the specification** (journal entries 005 and 006) | No requirement-level decisions remain; anything new is a proposal under section 5.5 |
| 3 | An acceptance verdict for each round | Within 24 hours of the evidence pack | ACCEPTED / ACCEPTED WITH RECORDED DEFECTS / REJECTED, with reasons |
| 4 | Final sign-off of the whole delivery | Before 8 December 2026, 23:59 | Section 4.5 gate |
| 5 | The Group Leader's round verdict and reviewers' findings, relayed to the team | With each acceptance verdict | The Group Leader never contacts the Project Manager directly |
| 6 | The group's course facts needed for the report cover, logbook and submission: group number, member number, member names, group leader and video URL | Before the report is assembled for submission, and no later than 8 December 2026, 23:59 | These are the group's facts, not the delivery team's; the Customer supplies them when the report is assembled, and no value is invented before then |
| 7 | Access to the group's submission constraints and any lecturer feedback | As it arrives | So the delivery meets the actual marking rules |
| 8 | One voice | Always | The Customer is the single point of contact; no other member gives the delivery team conflicting instructions |
| 9 | A decision, even a refusal | By each deadline | Silence is handled by section 5.5; it is not acceptance |

### 6.3 What neither side can require

- The delivery team cannot require the Customer to accept evidence it cannot inspect.
- The Customer cannot require a capability outside section 3 without a change request.
- Neither side can require the other to meet a date that was never agreed. A date that is not yet known
  must be agreed and recorded before it is enforced.
- No payment, penalty, liability or exclusivity term applies. This is a course project; the only
  external consequences are the course's assessment rules and the honesty rules in `BRIEF.md`.

---

## 7. Known limitations carried as accepted risk

These are the limitations the archived attempt demonstrated and the process risks the new process must
avoid. The Customer's eleven decisions and confirmed boundaries settle most of them; the remaining
rows are carried risks or delivery-team proposals. Each row states its status and, where there is one,
the journal entry that settles it. The requirements themselves are in `docs/01-requirements.md`.

| # | Risk demonstrated by the archive | Plain consequence if repeated | Status for the new build |
|---|---|---|---|
| 1 | Deterministic per-form voter fingerprint under one application key | Whoever holds the key **and** the database can link a ballot to a voter. | **Decided** (journal 005, delegated): a recorded ballot cannot be tied to the account that cast it (CR-13). Cost and reversal condition in document 1 §5.1. |
| 2 | No real phone delivery exercised; development used a mock | The flow is proven, the phone is not. | **Decided** (journal 005, D-SMS; journal 006, answer 2): delivery is simulated until release; the project pays at release; a failure is reported, recorded and can be re-issued. Residual risk: the phone is never verified, and the first real delivery is exercised only at release (document 1 §5.2). |
| 3 | Entitlement per account rather than per person; no identity proofing | One person with two phone numbers can hold two accounts and vote twice. | **Decided** (journal 005, D-IDENTITY; limitation accepted via journal 006): one account per phone number; one person with two numbers can hold two accounts. Recorded in document 1 §5.3 and `docs/01-requirements.md` §4.2. |
| 4 | Permanent account lock; no password change or reset | Five wrong passwords lock an account permanently, and anyone who knows the username can do it; there is no recovery route. | **Out of scope** (confirmed, journal 006, answer 6: no account lifecycle). |
| 5 | Audit trail append-only by software convention only | Anyone with write access to the database can alter history; countdown changes recorded only the field name; a refusal logged after a crash could be lost. | **Out of scope boundary confirmed** (journal 006, answer 6: no tamper-evident record of events). The software-level trail remains a team record, not a requirement (document 1 §5.4). |
| 6 | Single process, one writer; no load or availability evidence | No throughput or availability figure can be claimed; a multi-process deployment is untested. | Carried risk; the confirmed out-of-scope list excludes any multi-process, availability or load claim (journal 006, answer 6). |
| 7 | No cryptographic verifiability; the archive's receipt proved recording, not counting | Trust is placed in the server and the key holder; a voter cannot verify the final count. | **Out of scope** (confirmed, journal 006, answer 6: no cryptographic verifiability). A receipt is not required (document 1 §5.5). |
| 8 | Partial test evidence in the archive (6 of 21 requirements fully covered; client untested by automation) | Acceptance rests on named evidence; some criteria may be accepted on screenshots rather than tests. | Carried risk; M13 at each gate makes the gap visible. |
| 9 | No mobile-specific layout; accessibility non-conformance admitted; no usability testing | The interface may be unusable on a phone and unproven with assistive technology. | **Decided boundary** (journal 006, answer 6): no mobile-specific layout and no formal accessibility conformance claim — but **accessibility must be measured and reported**; the exclusion is of a claim, not of a measurement (`docs/01-requirements.md` §4.3). |
| 10 | No self-registration and API-only account creation | A non-technical administrator may have no screen for creating voters. | **Decided** (journal 005): accounts are created by an administrator. Whether the client provides account creation is a team proposal (document 1 §3). |
| 11 | No operational hardening (no TLS, rate limiting, monitoring, backups) | One compromise or bad deployment can affect a ballot's integrity. | Carried risk; confirmed out of the delivered scope (journal 006, answer 6). |
| 12 | **Process risks** (the reason for the restart): retrospective round reports; screenshots that did not show the claimed action; the Project Manager writing most of the code; documentation drift | The process evidence would be worthless and the paper's comparison invalid. | Mitigated by the charter: journal entries written as the work happens, prompts and logs committed, evidence must assert the effect, gate checks M9/M10, tests must be falsifiable |

---

## 8. Recorded decisions — nothing remains open at requirements level

**None at requirements level.** All eleven questions were answered before the specification exists and
folded into the frozen requirements (`docs/01-requirements.md` v4): M1 = 14, M2 = 14, zero open
questions, zero placeholders, M3 = 2. The previous version of this section listed them as team
defaults; that version is superseded and must not be quoted. The table below is the checkable record of
where each settlement came from.

| # | Point | What the customer decided | Source |
|---|---|---|---|
| 1 | How the sign-in code reaches the voter | Simulated until release: shown on screen; the phone is not verified; paid service only at release (CR-10) | journal entry 005 (D-SMS) |
| 2 | "Same user", and phone/account relation | The account is the unit; one phone number per account (CR-6, CR-12) | journal entry 005 (D-IDENTITY) |
| 3 | Ballot linkability | A recorded ballot cannot be tied to the account that cast it (CR-13) | journal entry 005 (D-SECRECY, delegated) |
| 4 | What the countdown counts down to | One target: the closing time (CR-5, CR-8) | journal entry 005 (D-COUNTDOWN) |
| 5 | May voting resume after the closing time? | No; the form cannot be reopened for voting (CR-4, CR-8, CR-9) | journal entry 006, answer 1 |
| 6 | Who pays at release; what happens when delivery fails | The project pays; failures are reported, recorded and can be re-issued; never silently blocks a voter (CR-10) | journal entry 006, answer 2 |
| 7 | One option or several per ballot? | Exactly one (CR-2) | journal entry 006, answer 3 |
| 8 | Changing or deleting a form holding ballots | Never deleted; not editable once closed; options freeze when it opens (CR-3, CR-4, CR-8) | journal entry 006, answer 4 |
| 9 | Who may see the final count? | Any signed-in account (CR-11) | journal entry 006, answer 5 |
| 10 | Confirm the out-of-scope list | Confirmed; accessibility excluded as a **claim**, not as a **measurement** (section 3; document 1 §6) | journal entry 006, answer 6 |
| 11 | What may be kept of voters' phone numbers? | The number only, used only for the sign-in code, masked in every interface; no other personal data beyond name and number (CR-12) | journal entry 006, answer 7 |

The five points the customer's batch 2 settled (CR-7 to CR-11) are part of the frozen statement and are
not repeated here; document 1 section 2 is the record. **No decision in this contract depends on an
unanswered question**, which is what makes the specification-based fixed contract honest.

---

## 9. Termination and abandonment

### 9.1 If the delivery team stops

The Project Manager must tell the Customer in writing as soon as this is known (at least 24 hours'
notice). Work stops at the end of the current round. The delivery team hands over:

- the current repository state, including code, documents, tests, decisions, prompts and logs;
- the round report for the round in progress, stating honestly what works and what does not;
- a list of every requirement in section 3 that is incomplete, with its last known evidence state.

The last **accepted** increment stands. Work not accepted is not delivered. The report and
presentation must not claim undelivered capability (`BRIEF.md`); incomplete items are recorded as not
delivered or as future work. The group remains responsible for the course's submission obligations; a
stopped delivery team does not remove the students' obligation to submit what exists, honestly
described. Ownership of the repository and the produced materials after termination stays with the
student group; the Customer may specify otherwise by a change under section 5.

**Precedent.** The previous attempt was stopped in exactly this way: the working tree was archived as
tag `attempt-1-baseline`, the lessons were written down (`process/02-lessons-from-attempt-1.md`), and
the process restarted from the requirements. The archive is the handover certificate: a reader can
inspect what was delivered and what was not.

### 9.2 If the Customer stops responding

There are no requirement-level defaults left (section 8). Delivery continues on the frozen requirements
(`docs/01-requirements.md`) and on the proposals recorded under section 5.5. A proposal the customer has
not answered is recorded as a proposal, not as an acceptance; the delivery team may not claim the
customer accepted anything it never answered. Any proposal the customer later wants changed goes
through section 5. Schedule risk caused by an unanswered proposal is reported by the Project Manager
and shared, not borne by the team alone.

### 9.3 If the deadline cannot be met

The Project Manager reports the risk at the earliest round, not at the end. The Customer then chooses
between narrowing scope through section 5, submitting an honest incomplete delivery (recorded in the
report), or stopping the engagement under 9.1. The course rules are fixed: submission due 8 December
2026, 23:59, one file, multiple submission not allowed, Turnitin enabled (`BRIEF.md`). This contract
cannot extend those rules.

### 9.4 Effect of termination

- Acceptance given before termination stands.
- Rejected increments return to the design group and are not delivered.
- Both sides keep the journal, the prompts and logs, and the round reports; they are the record.
- No payment, penalty or damages apply (section 6.3). The consequences that remain are the course's
  assessment rules and the truthfulness rules in `BRIEF.md`.
- **Confidentiality:** no confidentiality obligation is proposed; the Customer may require one by a
  change under section 5.

---

## 10. Sign-off

This contract took effect on its signature date, **30 November 2026** (journal entry 007). From that
date the terms recorded here, the frozen requirements (`docs/01-requirements.md` v3) and the proposals
in document 1 section 3 govern the work.

| Party | Who signs | Decision or acknowledgement | Date |
|---|---|---|---|
| Customer | The group member who owns the requirements — the Customer | Accepted this contract | 30 November 2026 |
| Project Manager (delivery team) | `pm`, on behalf of the delivery team | Accepted on behalf of the delivery team | 30 November 2026 |
| Group Leader | The group's elected leader | Acknowledged the group-process role in section 4.1 | 30 November 2026 |
| Customer's technical assistant | `ca` | Evidence checked; no decision made | 30 November 2026 |

Personal names are written on the signed copy by the people signing; the roles above identify the
signatories, so no name is invented and no placeholder is left in the contract.

---

## Appendix A — Scope baseline

**A.1 Functional scope ceiling.** The frozen requirements of record `docs/01-requirements.md` (v3):
CR-1 to CR-6, CR-8 to CR-11 and CR-12 to CR-13 (CR-7 withdrawn). Nothing else is promised.

**A.2 Recorded settlements.** The five points the customer's batch 2 settled (CR-7 to CR-11) and the
eleven points settled in journal entries 005 and 006, folded into the frozen requirements. No
requirement-level defaults remain; team proposals are listed in document 1 section 3 and are **not**
scope.

**A.3 Excluded scope.** Section 3 of this document, document 1 section 6, and
`docs/01-requirements.md` §4.3 (the confirmed list, including the accessibility rule: no conformance
claim, but measurement and reporting required).

**A.4 Out-of-contract artefact.** The archived attempt (`attempt-1-baseline`): reusable as design
knowledge only (journal entry 004); not a delivered system, and no code, schema or document text is
reused.

## Appendix B — Evidence register

| Ref | What it is | How it was produced |
|---|---|---|
| E1 | Archived automated suite | `node --test` at commit `b78e5b4` → 62 tests, 62 pass, 0 fail |
| E2 | Archived API behaviour probe (in-memory database) | Throw-away Node script; outputs recorded in document 1 section 7 |
| E3 | Second archived probe (countdown, lockout, phone masking, voter-roll visibility) | As E2 |
| E4 | Archived browser screenshots | Nine images produced by the archive's walkthrough script |
| E5 | Archived engineering documents | Specification, use cases, module and API documentation, UX audit |

For the new build, the evidence register is the round report plus the tests and screenshots produced
in that round; metrics M9, M10, M13 and M4 are the gate checks.

## Appendix C — Records incorporated

- `docs/00-customer-statement.md` — the frozen requirement input (both batches; hash in the pm log).
- `docs/01-requirements.md` — the requirements of record, v3, **frozen** 30 November 2026 after the
  customer's eleven decisions.
- `process/01-journal.md` — append-only decisions, including the restart (entry 000); the
  single-option / abstraction-level-reuse / frozen-input decisions (entry 004); the four customer
  decisions of entry 005; the seven customer decisions and requirements freeze of entry 006; and the
  contract model, the clarified change procedure and the procedural windows of entry 007.
- `process/00-charter.md` — process, roles, artefact gate, traceability, Definition of Done; section 8
  amended to single-option design with mandatory alternatives and a reversal condition.
- `process/02-lessons-from-attempt-1.md` — what the archive supports and what it does not.
- `process/03-metrics.md` — the fixed measurement plan (M1–M13, D1–D6).
- `process/04-control-experiment.md` — the frozen input for the comparison condition.
- `attempt-1-baseline` (git tag) — the archived first attempt; used as design knowledge and evidence
  in document 1 only.
- `BRIEF.md` — the course's submission rules (deadline, one file, no multiple submission).

---

## 8. Acceptance of the final delivery — 2 December 2026

**Dated record of the contract gate.**

| | |
|---|---|
| **Version accepted** | `v1.0.0` — delivered as `v0.9.0-rc.9` at commit `ad1f8e7` |
| **Accepted by** | **The Customer** — *"好这个项目ok了 我验收了"* |
| **Date** | **2 December 2026** |
| **Round** | the delivery round that followed the customer-driven review cycle (`CR-D5` … `CR-D42`) |
| **Form of acceptance** | **in conversation, by the Customer, in the Customer's own words** — this record is the written form of it, made the same night |

### 8.1 What the Customer accepted

**The delivered behaviour, as the Customer met it**, against the requirements of record (sixteen) and the contract's
presentation of scope. **The acceptance covers the whole delivery, not a subset**: the public registration path, the
administrator's forms, the ballot, the results, the delivery settings, and the evidence that accompanies them.

### 8.2 What acceptance does not do — recorded as the contract already requires

Section 3 of this document makes the following part of *what is accepted*, not footnotes to it, and this record repeats them
so the acceptance cannot be read as wider than it is:

| not converted into a met requirement by this acceptance | why |
|---|---|
| **`T-2`** — strict unlinkability holds for the record surface, not raw database-file internals | accepted limitation, with its reversal condition in `ADR-004` |
| **`T-17`** — `FR-22` holds only while the release clock is monotonic | accepted limitation, reversal condition in `ADR-008` |
| **`T-19`** — the text-message provider token is stored, in the same SQLite file as the ballots | accepted limitation, reversal condition in `ADR-013` |
| **`A17`, `A12`, `A13`** — one way to reach a form; no countdown pause; review without reversal | the design's own recorded accessibility findings, measured and reported |
| **the removed disclosures** (`CR-D22`, `CR-D31`) | Customer decisions about the interface, each with a reversal condition |

### 8.3 What follows for the working relationship

The contract moves into **fulfilment**: from this date the delivery side fixes **defects** and leaves scope alone. **A new
capability now requires a change request** under section 5; **a defect does not.** The paper that this project exists to
support is written from the record, **and the record is not edited to make the paper read better** — that is the point of
having kept it.

### 8.4 The one thing that changed after the acceptance and would change the record

**Nothing about the code changed between `v0.9.0-rc.9` and `v1.0.0`.** The only change is this record and the documentation
corrections made in the same commit, which are listed in `process/01-journal.md` entry 049.

