# 02 Contract terms — voting system delivery

| | |
|---|---|
| Document | Contract record, document 2 of 2 |
| Status | **DRAFT, unratified.** Not in force until signed at section 10. |
| Version | `[[CONTRACT VERSION]]` |
| Parties | **Customer** (a member of the student group; single point of contact) and the **delivery team** (Project Manager `pm`, design group `dg-req` / `dg-design` / `dg-ux`, development group `dv-impl` / `dv-verify`, presentation `dv-deck`) |
| Customer's technical assistant | `ca`. On the customer's side; not a party; owns the requirements record and this contract; checks evidence; makes no decisions. |
| Requirements input | `docs/00-customer-statement.md` — **frozen**, both batches, hash recorded in `process/logs/pm/log.md`. This contract does not add requirements; it binds the parties to what is in the frozen statement plus the customer's recorded decisions. |
| Date prepared | 30 November 2026 |

> **Plain-language promise.** This document says who decides what, what counts as proof, what
> happens if something changes, and what happens if one side stops. Where a decision belongs to the
> customer and has not been made, it is `[[CUSTOMER TO DECIDE: ...]]`. Where a date, cost or name is
> unknown, it is `[[...]]` and must be filled in, never guessed. This is a course project: no money
> changes hands, and the "cost" of a change is work, schedule and evidence, not currency.

---

## 1. Definitions and precedence

| Term | Meaning here |
|---|---|
| **customer statement** | The frozen text in `docs/00-customer-statement.md`. Both measurement conditions receive it byte-identically. It is evidence and may not be edited. |
| **requirement of record** (`CR-n`) | A requirement recorded in the customer statement. Batch 1 has CR-1…CR-6; batch 2 has CR-7…CR-11, of which CR-7 withdraws an earlier requirement. |
| **derived requirement** (`FR-n`) | A testable functional requirement derived from a CR in the specification. It may not add customer-visible scope without a change request. |
| **use case** (`UC-n`) | A realisation of an FR. |
| **design decision** (`ADR-n`) | A recorded decision with alternatives, trade-off, accepted risk and a checkable reversal condition (charter section 8, amended). |
| **test** (`TST-n`) | An automated test that demonstrates a requirement. |
| **increment** | One round's working, validated, demonstrable slice of `src/`. |
| **evidence** | A named test from `tests/`, a screenshot that shows the claimed state, or a recorded command transcript. A claim without evidence is a finding, not a fact. |
| **gate** | The per-artefact pass/fail check in `process/00-charter.md` section 4. |

**Precedence if documents disagree:** (1) this contract; (2) the frozen customer statement
(`docs/00-customer-statement.md`); (3) decisions recorded in `process/01-journal.md`; (4) the
requirements of record (`docs/01-requirements.md`) and the specification; (5) round reports and the
report chapters. The report is a record, not a source of obligations; a report claim that is not true
of the code is a defect to correct, never a promise to keep.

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
(`docs/00-customer-statement.md`), the requirements will be formalised into testable acceptance
criteria before design, and design precedes code. The process is still incremental — design,
implementation and validation repeat per round, and a rejected round returns to design — but the
*specification is settled once*, so specification and development are not interleaved. The scope
ceiling is the frozen statement: CR-1 to CR-6 and CR-8 to CR-11 (CR-7 is a withdrawal).

**The barrier to a clean signature is the remaining defaulted points.** Eleven points in document 1
section 3 are still team defaults: the customer's statement does not settle them. A fixed contract
cannot be built on silent defaults. The route is:

1. the customer answers the eleven decisions (document 1 section 9), or explicitly accepts the
   recorded defaults;
2. `docs/01-requirements.md` records the answers as testable acceptance criteria (M2 rises from 0);
3. the customer accepts those criteria at the gate before design starts.

If that route is not taken, the fallback is the model the previous attempt ran: a time-boxed
incremental engagement in which the specification is refined as work proceeds. That fallback is
workable, but the course's warning then applies — the customer's guarantee is reduced to "an increment
at a time", and the report must say so rather than claim a fixed specification that did not exist.

**Consequences of the model.**

- The delivery team cannot be held to behaviour that was never specified or accepted; the customer
  cannot be held to accept behaviour that was never evidenced.
- A request outside the frozen statement is a change, not an expectation (section 5).
- The archived attempt is an **out-of-contract artefact**: it is reused at the abstraction level only
  (knowledge, not code; journal entry 004), and no requirement is satisfied by pointing at it.
- The customer's later answers and changes are measured as M3 (requirements changed after first
  specification) in `process/03-metrics.md`; they are not silent edits to the frozen text.

`[[CUSTOMER TO DECIDE: confirm the specification-based fixed-scope model above (with the eleven open
decisions answered at signature), or choose the time-boxed incremental model for the remaining
work]]`

---

## 3. Scope: what is being delivered, per requirement

The deliverable is a working system in `src/` (with `tests/`), specified by the artefacts in
`process/00-charter.md` section 4 and accepted through the gate in section 4 of this contract. The
archived first attempt is **not** part of the deliverable; it is reused as design knowledge only.

| Requirement (from the frozen statement) | What delivery must make true and evidenced | Status at the time of writing |
|---|---|---|
| **CR-1** Several ballot forms at a time | Several forms can exist; each is created, listed and opened under the administrator's control; a signed-in voter can see them. Evidence must show more than one form coexisting and being voted on independently. | **Not built** (0 lines of implementation). |
| **CR-2** Each form has options; one is chosen | Each form presents its own options; one ballot records exactly one option; an option from another form cannot be recorded. Evidence must include a refusal of an invalid choice. | **Not built.** |
| **CR-3** Every ballot is recorded | An accepted ballot is persisted and cannot be edited or deleted; the voter receives a receipt that confirms recording without revealing the choice; the tally shows the recorded ballots. Evidence must include storage inspection and a receipt check. | **Not built.** |
| **CR-4** Administrator login and form management | An administrator can sign in and create, read, update and delete forms, within the record-protecting limits the customer accepts; non-administrators cannot. Evidence must include both allowed and refused operations. | **Not built.** |
| **CR-5** A live countdown | A form shows a live countdown; the customer has additionally decided that the administrator may change it (CR-8) and that no balloting is possible at zero (CR-9). Evidence must show the countdown changing, the administrator changing it, and the zero behaviour. | **Not built.** |
| **CR-6** One vote per user, verified by phone or similar | One ballot per voter per form, enforced by the system and not only by the screen; sign-in includes a phone-based second factor delivered through a documented SMS provider, with a test script for development and the paid API at release (CR-10). Evidence must include a duplicate-vote refusal and a second-factor refusal. | **Not built.** |
| **CR-7** Interface simplicity | **Withdrawn by the customer.** Not a requirement; recorded so the withdrawal is visible. | Withdrawn. |
| **CR-8** Administrator may change the countdown on the form | The administrator can change a form's countdown/window; the guard rules are to be recorded as acceptance criteria once the customer confirms the limits (document 1, decision 3). Evidence must show a permitted change and a refused change. | **Not built; depends on decision.** |
| **CR-9** No voting at zero | At the countdown's zero the server refuses ballots; the client cannot present a stale button that still votes. Evidence must include a boundary test exactly at zero. | **Not built.** |
| **CR-10** Phone verification with a documented provider and a test script | The team selects an SMS provider, follows its documentation, provides a test script that does not spend credit during development, and uses the paid API only at release. Evidence must include the provider contract and the test script, and a statement of what a real delivery still needs. | **Not built; the provider and cost are open (document 1, decision 11).** |
| **CR-11** Live counting visible only to the administrator | Any live/running count is admin-only; no other role can read it while a form is live. Evidence must include an administrator read and a non-administrator refusal. | **Not built; the published-results rule is open (document 1, decision 2).** |

**What this section deliberately does not do:** it does not name a design. It says what must be true,
not how. The derived requirements (`FR-n`), use cases, design decisions (`ADR-n`) and tests (`TST-n`)
are the delivery team's job; the customer agrees the observable outcome and the evidence.

**Derived and supporting scope.** The specification may need requirements the customer did not state
(single-vote enforcement, ballot confidentiality, administrator-only operations and so on). The design
group derives them from the CRs and records them as `FR-n`; the customer accepts any derived
requirement with a visible consequence (privacy, what the system will not do, cost) and may refuse the
rest. Derived requirements that add customer-visible capability are a change under section 5.

**Explicitly excluded unless a change is approved:**

- CR-7 (interface simplicity) — withdrawn by the customer.
- No self-registration, no identity proofing, no form-level roll management.
- No mobile-specific layout, no accessibility conformance claim, no usability study with real voters.
- No tamper-evident audit trail, retention policy or export.
- No cryptographic verifiability; no public bulletin board; a receipt proves recording, not counting.
- No paper-ballot path, presiding-officer role or auditor role.
- No account lifecycle (password change, reset, unlock, deletion, role change).
- No multi-process or high-availability guarantee; no load or availability figure.
- No reuse of archived code, schema or document text; no migration; no multi-tenancy; no localisation.
- No operational hardening in the delivered code (TLS, rate limiting, monitoring, backups).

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

1. `docs/01-requirements.md` — the requirements of record, unchanged from the frozen statement
   except for recorded changes;
2. the specification and use cases derived from them, each requirement traced to a use case and an
   acceptance criterion;
3. the design decision records, each with alternatives, trade-off, accepted risk and a checkable
   reversal condition (charter section 8, amended);
4. the UX design with its stated conformance evidence;
5. the working build in `src/` and its automated tests in `tests/`;
6. the module and interface documentation;
7. the round report to the Group Leader;
8. the round's measurements from the fixed plan (`process/03-metrics.md`), in particular:
   - **M9** contradictions between documents and code = 0 for the round;
   - **M10** unresolved placeholders = 0;
   - **M13** acceptance criteria with no test, listed explicitly (never hidden in a percentage);
   - **M4** requirements traced to a test, reported as a count;
   - **M1** and **M2** as recorded in `docs/01-requirements.md`.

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
| **ACCEPTED** | Every claimed item is evidenced; every must-have behaviour in the round is delivered; gate artefacts pass; M9 and M10 are zero; no open customer decision was silently defaulted. | The increment joins the delivered baseline. The next round may start. |
| **ACCEPTED WITH RECORDED DEFECTS** | The increment works but named non-breaking defects or evidence gaps remain. | The increment enters the baseline; the defects are listed with an owner and a target round and become acceptance items later. |
| **REJECTED** | A must-have behaviour fails; a claimed behaviour is not true of the code; evidence is missing or false; the gate fails; or the round report misstates the state of the system. | Reasons return to the **design group** (not directly to the developers) and the work returns as a new increment. A rejected increment is not delivered. |

The customer may accept a round conditionally on a customer decision, and the condition is recorded
with the verdict. No verdict may be inferred from silence: a round that has not been accepted is not
part of the delivered baseline.

### 4.4 Timing and record

- The round evidence pack is due `[[ROUND REPORT WINDOW]]` after the round closes; the Customer's
  verdict is due `[[ACCEPTANCE WINDOW]]` after that.
- Verdicts are recorded in the append-only journal (`process/01-journal.md`) or another
  customer-owned record `[[CUSTOMER TO DECIDE: where verdicts are recorded]]`, using ACCEPTED,
  ACCEPTED WITH RECORDED DEFECTS or REJECTED, with reasons.
- A rejection states, for each reason, what would make the item acceptable.
- The round report is the artefact the Group Leader receives; the Customer forwards it and relays the
  verdict and third-party review findings to the delivery team.

### 4.5 Final acceptance

Final acceptance requires all of:

1. every requirement of record delivered and evidenced to the standard in section 4.2, or a recorded
   customer waiver;
2. every open decision in section 8 answered, or explicitly accepted as a default by the Customer at
   signature;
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
- alteration of an accepted open-point settlement;
- addition or alteration of a customer-visible derived requirement;
- alteration of an acceptance criterion or of the evidence standard;
- addition of an external dependency (for example a real SMS provider account).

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

The assessment is due within `[[CHANGE ASSESSMENT WINDOW]]`. If the change endangers the deadline, the
customer's options are stated plainly: accept the schedule risk, defer the change to after submission
(recorded as future work), or narrow another in-scope item to make room.

### 5.4 How it is decided and recorded

The Customer decides: **approved**, **deferred** or **refused**. An approved change updates the
requirements of record and the affected acceptance criteria, and the changed items are re-evidenced.
A deferred change is recorded as future work and cannot be claimed as delivered. A refused change is
closed with the reason. Every decision is journalled, and M3 (requirements changed after first
specification) counts it.

### 5.5 The default rule

If the customer does not answer an open decision by `[[CUSTOMER DECISION DEADLINE]]`, the recorded
team default continues and is carried as an **assumption** in the round evidence pack. Work already
accepted under that default stands; the customer may overturn it later only through this change
procedure. Silence is not acceptance, and it is not a way to stop delivery: the team continues on the
recorded default rather than inventing a new behaviour.

### 5.6 No retroactive changes

A change cannot rewrite the evidence of an already accepted increment, and cannot make already
delivered behaviour retrospectively non-compliant. It starts a new increment and is judged by the
acceptance criteria that applied when it was delivered.

---

## 6. What each side owes the other

### 6.1 The delivery team owes the Customer

| # | Deliverable | When | Evidence or format |
|---|---|---|---|
| 1 | The requirements of record, restated testably | Before design starts | `docs/01-requirements.md`; owned by `ca`, approved by the customer |
| 2 | Specification and use cases | Before implementation | `docs/02-…`; every requirement traced to a use case and acceptance criterion |
| 3 | Design decision records | Before implementation of each decision | `decisions/ADR-n.md`; **one** option plus mandatory alternatives, trade-off, accepted risk and a checkable reversal condition (charter section 8, amended) |
| 4 | The working build and its tests | Each round | `src/`, `tests/`; server and client test suites passing by recorded command |
| 5 | Browser evidence for client behaviours | Each round with client changes | Screenshots that show the claimed state, produced by a script that asserts the effect happened |
| 6 | Module and interface documentation; UX design with stated conformance evidence | Each round as it changes | `docs/` |
| 7 | The round report to the Group Leader | `[[ROUND REPORT WINDOW]]` after each round | What works, what changed, what does not work, verified numbers, decisions needed, review findings |
| 8 | The round's measurements | Each round and at the gate | Fixed plan `process/03-metrics.md`; aggregation in `logs/pm/round-NN.md` |
| 9 | The report, presentation and logbook material | By the course deadline | `BRIEF.md` deliverables; English only; no unresolved placeholders |
| 10 | Run instructions for the delivered system | Before final acceptance | A README that describes the delivered system, not the archived attempt |
| 11 | Honest statement of limitations, evidence gaps and undecided points | Every round and in the final acceptance pack | Mirrors sections 7 and 8 of this document |
| 12 | Response to a rejection or recorded defect | `[[DEFECT RESPONSE WINDOW]]` | A new increment with the reason addressed or the evidence supplied |
| 13 | No invented facts | Always | Every claim cites a file, a test or a command (`process/00-charter.md` section 6) |

### 6.2 The Customer owes the delivery team

| # | Item | When | Notes |
|---|---|---|---|
| 1 | The requirements statement | Done — frozen in `docs/00-customer-statement.md` | The same text is the input to both measurement conditions |
| 2 | Decisions on the open points in section 8 | `[[CUSTOMER DECISION DEADLINE]]` | Unanswered points continue on the recorded default |
| 3 | An acceptance verdict for each round | `[[ACCEPTANCE WINDOW]]` after the evidence pack | ACCEPTED / ACCEPTED WITH RECORDED DEFECTS / REJECTED, with reasons |
| 4 | Final sign-off of the whole delivery | Before 8 December 2026, 23:59 | Section 4.5 gate |
| 5 | The Group Leader's round verdict and reviewers' findings, relayed to the team | With each acceptance verdict | The Group Leader never contacts the Project Manager directly |
| 6 | The course and group facts the team cannot invent: `[[GROUP NUMBER]]`, `[[MEMBER NUMBER]]`, `[[MEMBER NAMES]]`, `[[LEADER?]]`, `[[VIDEO URL]]` | `[[DATA DEADLINE]]` | Needed for the report cover, logbook and submission |
| 7 | Access to the group's submission constraints and any lecturer feedback | As it arrives | So the delivery meets the actual marking rules |
| 8 | One voice | Always | The Customer is the single point of contact; no other member gives the delivery team conflicting instructions |
| 9 | A decision, even a refusal | By each deadline | Silence is handled by section 5.5; it is not acceptance |

### 6.3 What neither side can require

- The delivery team cannot require the Customer to accept evidence it cannot inspect.
- The Customer cannot require a capability outside section 3 without a change request.
- Neither side can require the other to meet a date that was never agreed. A date written `[[...]]`
  must be agreed and recorded before it is enforced.
- No payment, penalty, liability or exclusivity term applies. This is a course project; the only
  external consequences are the course's assessment rules and the honesty rules in `BRIEF.md`.

---

## 7. Known limitations carried as accepted risk

These are the limitations the archived attempt demonstrated and the process risks the new process must
avoid. They are **carried risks, not accepted limitations of the new build**: each row states what the
customer must decide when the design reaches that point.

| # | Risk demonstrated by the archive | Plain consequence if repeated | Status for the new build |
|---|---|---|---|
| 1 | Deterministic per-form voter fingerprint under one application key | Whoever holds the key **and** the database can link a ballot to a voter. | `[[CUSTOMER TO DECIDE: accept, or require a random per-ballot fingerprint and a code-level duplicate guard]]` |
| 2 | No real phone delivery exercised; development used a mock | The flow is proven, the phone is not. The customer has directed a documented provider and a test script (CR-10), but which provider and who pays `[[SMS COST]]` are open, and the first real delivery is untested. | `[[CUSTOMER TO DECIDE: provider and payer; real-delivery test before acceptance, or accept test-mode evidence]]` |
| 3 | Entitlement per account rather than per person; no identity proofing | One person with two phone numbers can hold two accounts and vote twice. | `[[CUSTOMER TO DECIDE: accept, or add identity proofing and roll management]]` |
| 4 | Permanent account lock; no password change or reset | Five wrong passwords lock an account permanently, and anyone who knows the username can do it; there is no recovery route. | `[[CUSTOMER TO DECIDE: accept, or require an account lifecycle]]` |
| 5 | Audit trail append-only by software convention only | Anyone with write access to the database can alter history; window changes recorded only the field name; a refusal logged after a crash could be lost. | `[[CUSTOMER TO DECIDE: accept, or require tamper-evident records and old/new values]]` |
| 6 | Single process, one writer; no load or availability evidence | No throughput or availability figure can be claimed; a multi-process deployment is untested. | Carried risk; customer to be told when deployment shape is discussed |
| 7 | No cryptographic verifiability; receipt proves recording, not counting | Trust is placed in the server and the key holder; a voter cannot verify the tally. | `[[CUSTOMER TO DECIDE: accept, or extend scope with a verifiable tally]]` |
| 8 | Partial test evidence in the archive (6 of 21 requirements fully covered; client untested by automation) | Acceptance rests on named evidence; some criteria may be accepted on screenshots rather than tests. | Carried risk; M13 at each gate makes the gap visible |
| 9 | No mobile-specific layout; accessibility non-conformance admitted; no usability testing | The interface may be unusable on a phone and unproven with assistive technology. | `[[CUSTOMER TO DECIDE: accept, or add a mobile/accessibility requirement]]` |
| 10 | No self-registration and API-only account creation | A non-technical administrator may have no screen for creating voters. | `[[CUSTOMER TO DECIDE: confirm how accounts are created and managed]]` |
| 11 | No operational hardening (no TLS, rate limiting, monitoring, backups) | One compromise or bad deployment can affect a ballot's integrity. | Carried risk; deployment is outside the delivered code |
| 12 | **Process risks** (the reason for the restart): retrospective round reports; screenshots that did not show the claimed action; the Project Manager writing most of the code; documentation drift | The process evidence would be worthless and the paper's comparison invalid. | Mitigated by the charter: journal entries written as the work happens, prompts and logs committed, evidence must assert the effect, gate checks M9/M10, tests must be falsifiable |

---

## 8. Open decisions that block a clean signature

These are the eleven team defaults in document 1 section 3. If a row is not answered by
`[[CUSTOMER DECISION DEADLINE]]`, its default applies and is carried as an assumption. The five
batch-2 decisions are **not** in this list: they are already the customer's (document 1 section 2).

| # | Decision (full wording in document 1, section 9) | Default if unanswered | Why it matters |
|---|---|---|---|
| 1 | What the countdown counts to | Two-phase countdown (to opening, then closing) | The customer decided a countdown exists and zero stops voting, but not its shape |
| 2 | Whether published results are closed-only | Closed-only for every role | CR-11 settles live counts; the published tally is unstated |
| 3 | Limits on changing a live form's countdown/window | Refuse changes that would stop voting; audit field name only | Earlier ballots could be cast under a different window than the record shows |
| 4 | "Administrator login" as a role on the shared sign-in | Shared sign-in with role | The customer's words could mean a separate login |
| 5 | Record-protecting limits on forms and options | Delete refused with ballots; closed form frozen; options freeze at opening; at least two options to open | Deletion and late edits could destroy the record of a vote |
| 6 | How accounts are created; client versus API | Administrator-only, API-only | A non-technical administrator may have no screen for account creation |
| 7 | Entitlement per account or per person | Per account per form | One person could vote twice with two phones |
| 8 | Deterministic voter fingerprints or random per-ballot | Deterministic fingerprints | Ballot secrecy against the key holder; strength of the duplicate guard |
| 9 | Audit trail strength | Software-level append-only | Disputes cannot be settled against a tamper-proof record |
| 10 | Permanent lockout or account lifecycle | Lockout continues | A voter can be locked out by anyone who knows the username |
| 11 | SMS provider and payer; out-of-scope boundaries | Provider unspecified; recorded boundaries | The customer decided the approach (CR-10) but not the cost or the boundaries |

---

## 9. Termination and abandonment

### 9.1 If the delivery team stops

The Project Manager must tell the Customer in writing as soon as this is known
(`[[NOTICE PERIOD]]` notice). Work stops at the end of the current round. The delivery team hands
over:

- the current repository state, including code, documents, tests, decisions, prompts and logs;
- the round report for the round in progress, stating honestly what works and what does not;
- a list of every requirement in section 3 that is incomplete, with its last known evidence state.

The last **accepted** increment stands. Work not accepted is not delivered. The report and
presentation must not claim undelivered capability (`BRIEF.md`); incomplete items are recorded as not
delivered or as future work. The group remains responsible for the course's submission obligations; a
stopped delivery team does not remove the students' obligation to submit what exists, honestly
described. Ownership of the repository and the produced materials after termination is
`[[CUSTOMER TO DECIDE]]`.

**Precedent.** The previous attempt was stopped in exactly this way: the working tree was archived as
tag `attempt-1-baseline`, the lessons were written down (`process/02-lessons-from-attempt-1.md`), and
the process restarted from the requirements. The archive is the handover certificate: a reader can
inspect what was delivered and what was not.

### 9.2 If the Customer stops responding

Delivery continues on the defaults in section 8. Decisions are recorded as assumptions; the team may
not claim the customer accepted anything it never answered. When the silence reaches
`[[CUSTOMER DECISION DEADLINE]]`, the assumptions become the baseline and can be changed only through
section 5. Schedule risk caused by unanswered decisions is reported by the Project Manager and is
shared, not borne by the team alone.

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
- `[[CUSTOMER TO DECIDE: confirm that no confidentiality obligation is required, or specify one]]`

---

## 10. Sign-off

This contract takes effect when the Customer signs it. Until then the project follows
`process/00-charter.md` and the recorded defaults in section 8.

| Role | Name | Decision or acknowledgement | Date |
|---|---|---|---|
| Customer | `[[CUSTOMER NAME]]` | Accept this contract / reject with reasons | `[[DATE]]` |
| Project Manager (delivery team) | `pm` | Accept on behalf of the delivery team / reject with reasons | `[[DATE]]` |
| Group Leader | `[[GROUP LEADER NAME]]` | Acknowledge the group-process role in section 4.1 | `[[DATE]]` |
| Customer's technical assistant | `ca` | Evidence checked; no decision made | 30 November 2026 |

---

## Appendix A — Scope baseline

**A.1 Functional scope ceiling.** The frozen customer statement `docs/00-customer-statement.md`:
CR-1 to CR-6 and CR-8 to CR-11 (CR-7 withdrawn). Nothing else is promised.

**A.2 Recorded settlements.** The 16 open points in document 1: 5 settled by the customer's batch-2
decisions (CR-7 to CR-11) and 11 team defaults. The defaults are part of the baseline only to the
extent the customer accepts them in section 8.

**A.3 Excluded scope.** Section 3.

**A.4 Out-of-contract artefact.** The archived attempt (`attempt-1-baseline`): reusable as design
knowledge only (journal entry 004); not a delivered system, and no code, schema or document text is
reused.

## Appendix B — Evidence register

| Ref | What it is | How it was produced |
|---|---|---|
| E1 | Archived automated suite | `node --test` at commit `b78e5b4` → 62 tests, 62 pass, 0 fail |
| E2 | Archived API behaviour probe (in-memory database) | Throw-away Node script; outputs recorded in document 1 section 7 |
| E3 | Second archived probe (window, lockout, phone masking, roll visibility) | As E2 |
| E4 | Archived browser screenshots | Nine images produced by the archive's walkthrough script |
| E5 | Archived engineering documents | Specification, use cases, module and API documentation, UX audit |

For the new build, the evidence register is the round report plus the tests and screenshots produced
in that round; metrics M9, M10, M13 and M4 are the gate checks.

## Appendix C — Records incorporated

- `docs/00-customer-statement.md` — the frozen requirement input (both batches; hash in the pm log).
- `process/00-charter.md` — process, roles, artefact gate, traceability, Definition of Done; section 8
  amended to single-option design with mandatory alternatives and a reversal condition.
- `process/01-journal.md` — append-only decisions, including the restart (entry 000) and the
  single-option / abstraction-level-reuse / frozen-input decisions (entry 004).
- `process/02-lessons-from-attempt-1.md` — what the archive supports and what it does not.
- `process/03-metrics.md` — the fixed measurement plan (M1–M13, D1–D6).
- `process/04-control-experiment.md` — the frozen input for the comparison condition.
- `attempt-1-baseline` (git tag) — the archived first attempt; used as design knowledge and evidence
  in document 1 only.
- `BRIEF.md` — the course's submission rules (deadline, one file, no multiple submission).
