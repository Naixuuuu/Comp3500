# 01 — Requirements of record

| | |
|---|---|
| Document | A1 — the requirements of record |
| Version | 2 — the Customer's four answers from the journal (entry 005) are folded in |
| Prepared by | `ca`, the Customer's Technical Assistant, on the Customer's side. The requirements are the Customer's; this document formalises them and decides none of them except the one the Customer delegated. |
| Prepared for | The Customer (to read and confirm before freezing) and the delivery team (to work from) |
| Status | **For the Customer to read and confirm. Not frozen until the Customer agrees.** |
| Source | `docs/00-customer-statement.md` — **FROZEN**, both batches, verbatim — and the Customer's decisions recorded in `process/01-journal.md` entry 005. The frozen statement is the only source of the first ten requirements and is never edited. |
| Date | 30 November 2026 |
| **M1 — requirements of record** | **12** — `CR-1` … `CR-6`, `CR-8` … `CR-11` (from the Customer's statement) and `CR-12` … `CR-13` (from the Customer's decisions and the one decision the Customer delegated). One further requirement — interface simplicity — was withdrawn; it is recorded under the withdrawal identifier `CR-7` in §4 and is not counted. |
| **M2 — requirements with a testable acceptance criterion** | **12 of 12**. |
| Vocabulary | `docs/00-glossary.md`. A product term used here and not defined there is a defect in this document. |

`M1` and `M2` are the fixed measures defined in `process/03-metrics.md`. They are counted from this document, not estimated. The Customer has answered four of the open questions since the first draft; those answers are now requirements here, not open questions.

**How to read this document.** Each requirement is laid out the same way:

1. **What the Customer said** — their own words, quoted once.
2. **What it means** — the same meaning in plain English, precise enough to test.
3. **How we will check it works** — an acceptance criterion: something a person can observe and judge pass or fail, without reading code.
4. **What is not decided yet** — anything the Customer has not settled, with the open-question number in §5. It is never filled in here.

**The one delegated decision.** For one open point the Customer said they did not understand the trade-off and asked the Customer's technical assistant to decide it. That decision is `CR-13`. It is written out with its reason, what it costs the Customer, and what would make it be revisited. It is the only requirement in this document that the Customer did not decide.

---

## 1. Context and purpose

The Customer is a member of the student group and is not a software engineer. They stated what the voting system must do in two batches: six original requirements, then five later statements, one of which withdraws an earlier requirement. They have since answered four of the open questions. The frozen statement and those answers together are the input to the whole project; the frozen statement is evidence and is never edited.

**The system the Customer describes, in one paragraph.** It holds several voting forms at once. Each voting form presents options, and a voter signs in to their account and casts a ballot for an option; every ballot is recorded. Each voting form has an opening time and a closing time, and shows a countdown to the closing time while it is open; when the countdown reaches zero, no more ballots are accepted on that form. An administrator signs in and can create, view, change and delete voting forms and change their countdowns. A voter's phone number is confirmed by a code, but in this project the code is shown on screen rather than sent to a phone, so the phone itself is not proven. One phone number belongs to exactly one account. An account can cast at most one ballot on a given voting form. Live counts are visible only to the administrator. A recorded ballot cannot be tied to the account that cast it.

**Purpose of this document.** It states the requirements of record: the Customer's own words, quoted once, and beside each one the plain-English meaning and a way to check it. It records the one requirement that was withdrawn, and the limitations the Customer has accepted. And it records every point still open as the Customer's to decide, not the team's.

**What this document is not.** It is not a design and it is not a plan. It names no technology: a requirement says what must be true, never how to make it true. The delivery team derives its own requirements, use cases, design decisions and tests from this document.

**If this document and the frozen statement ever disagree**, the frozen statement governs: this document would be wrong, not the Customer's words. A later Customer decision is recorded in the journal and applied here; it never rewrites the frozen statement.

---

## 2. Requirements

**Numbering.** `CR-1` … `CR-13` identify the Customer's requirements. Twelve are requirements of record (`M1 = 12`): `CR-1` … `CR-6` and `CR-8` … `CR-11` from the Customer's statement, and `CR-12` … `CR-13` from the Customer's decisions. `CR-7` is the Customer's withdrawal of a requirement: a change to the record, not a requirement, recorded in full in §4. The identifier is kept so that the withdrawal leaves a visible gap instead of an unexplained renumbering.

### CR-1 — Several voting forms

*The Customer's first statement, item 1 of 6.*

**What the Customer said:**

> 可以创建多个投票表单

**What it means.** The system can hold more than one voting form. Each voting form is separate: it has its own options, its own opening and closing times, and its own recorded ballots. "Several" means at least two; the Customer states no maximum, and no maximum is required.

**How we will check it works.** When the administrator has created two voting forms, both exist at the same time and each can be viewed on its own; the second form does not replace, hide or change the first.

**What is not decided yet.** The Customer does not say whether two voting forms must be able to accept ballots at the same moment, only that several exist at a time. That is a matter for the design as long as "at least two at a time" holds.

### CR-2 — Options, and a ballot for an option

*The Customer's first statement, item 2 of 6.*

**What the Customer said:**

> 每个表单都可以为对项投票

**What it means.** Each voting form presents its own options, and a voter can cast a ballot on a voting form for an option that belongs to that form. A ballot cannot name an option that does not belong to the form it is cast on; such a ballot is refused.

**A note on the wording.** The frozen text reads 对项, which is not a word in common use. The sentence is only meaningful with 选项 ("option"), and the archived record of the first attempt records the same sentence with 选项. It is read as "option". This reads an obvious typographical error; it does not change the Customer's meaning.

**How we will check it works.** On a voting form with at least two options, a voter casts a ballot for one of the form's options; the system accepts it, records it against that voting form and that option, and the number of recorded ballots on the form goes up by one. A ballot that names an option belonging to a different voting form is refused and nothing is recorded.

**What is not decided yet.** Whether a ballot may name more than one option is not stated: OQ-3. The Customer does not say how many options a voting form must have; a form with one option is not forbidden, and no minimum is invented.

### CR-3 — Ballots are recorded

*The Customer's first statement, item 3 of 6.*

**What the Customer said:**

> 选票需要记录

**What it means.** Every ballot the system accepts is recorded. The ballot itself is kept as a record on its voting form, not just added to a running total; the recorded ballots are what any count of a voting form is made from. An accepted ballot is not lost when the system stops and starts again.

**How we will check it works.** After a voter's ballot is accepted, the form's recorded ballots include it — the number of recorded ballots on the form is one more than before the ballot was cast — and the ballot is still recorded when the same form is looked at later, including after the system has been stopped and started again.

**What is not decided yet.** The Customer does not say whether a recorded ballot may later be changed or removed; nothing in the statement requires such an operation. Whether a voting form that holds recorded ballots may be deleted or changed is OQ-4. (The secrecy of the ballot is decided: see `CR-13`.)

### CR-4 — Administrator sign-in and management of voting forms

*The Customer's first statement, item 4 of 6.*

**What the Customer said:**

> 需要有管理员登陆界面 允许管理员对表单进行 CRUD 操作

**What it means.** The system lets an administrator sign in as administrator. An administrator can create a voting form, view a voting form, change a voting form and delete a voting form. A person who is not signed in as administrator cannot create, change or delete a voting form.

**How we will check it works.** (a) An administrator signs in as administrator and creates a voting form; the form exists and can be viewed. (b) The administrator changes the form; the change is shown on the form. (c) The administrator deletes a voting form that holds no recorded ballots; the form no longer exists. (d) A person who is not signed in as administrator tries to create, change or delete a voting form; the system refuses and no voting form changes.

**What is not decided yet.** The Customer writes 登陆界面 ("sign-in interface"). What is required is that an administrator can sign in as administrator; whether that is a separate administrator-only sign-in or one sign-in that recognises administrators is a design proposal for the delivery team, and the Customer accepts or rejects it. Whether the administrator may change or delete a form that holds recorded ballots is OQ-4. The Customer does not say how the first administrator's identity is created; that is a setup detail for the delivery team, not a requirement decision. Whether there is one administrator or several is not stated.

### CR-5 — A countdown on each voting form

*The Customer's first statement, item 5 of 6, as refined by the Customer's decision of 30 November 2026 (journal entry 005).*

**What the Customer said:**

> 表单需要有倒计时功能

**What it means.** Each voting form has an opening time and a closing time. **Before the opening time**, the interface tells the voter that the form is not yet open for voting and shows no countdown. **While the form is open for voting**, it shows a countdown: the time remaining until the closing time, which changes as time passes rather than showing a fixed date or time. **At the closing time** the countdown reads zero and the system stops accepting ballots (CR-9). The administrator can change the countdown — that is, the closing time (CR-8).

**The Customer's decision on the countdown (journal entry 005).** The countdown has a single target: the closing time. There is no two-phase countdown, and the earlier idea of counting down to an opening moment is withdrawn. Before the form opens there is nothing to count down to, so the interface states the phase instead of running a timer.

**How we will check it works.** (a) Before the opening time, the form says it is not yet open and shows no countdown value. (b) While the form is open, the countdown shown later is less than the countdown shown earlier by the time that passed between the two observations. (c) At the closing time the countdown reads zero and no ballot is accepted on the form (CR-9).

**What is not decided yet.** The Customer does not say how the opening time is set or changed; that is for the design to propose. Who is meant to see the countdown is not stated; it is shown on the form, which voters see.

### CR-6 — One ballot per account on a voting form

*The Customer's first statement, item 6 of 6, as refined by the Customer's decisions of 30 November 2026 (journal entry 005).*

**What the Customer said:**

> 同一个用户不可以投两次（可以验证手机号等）

**What it means.** One account can cast at most one ballot on a given voting form: when an account that has already cast an accepted ballot on a form tries to cast another one, the system refuses and records no second ballot. The same account may still cast a ballot on each of the other voting forms. The Customer's decision makes the **account** the unit: a voter votes through an account, and each account has exactly one phone number (CR-12).

**What this does and does not guarantee.** It guarantees one ballot per account per voting form. It does **not** guarantee one person, one vote: a person who controls two phone numbers can hold two accounts and cast one ballot with each on the same voting form. That limitation is stated plainly in §4.2.

**How we will check it works.** (a) An account casts a ballot on a form; a second attempt from the same account on the same form is refused, and the number of recorded ballots on the form does not go up. (b) The same account casts a ballot on a different voting form; that ballot is accepted.

**What is not decided yet.** Whether the once-only rule applies to a whole form or has any other scope is settled as "one ballot per account per voting form" by the Customer's decision. Whether every account must sign in with the code before casting a ballot is settled by CR-10. How the message is delivered, and who pays for paid delivery at release, is OQ-2.

> **CR-7 — withdrawn, not a requirement.** The Customer's fifth statement of batch 2 withdraws the requirement that the interface be as simple as possible. It is recorded in full in §4.1, where the withdrawn requirement and the Customer's reason are kept rather than deleted. `CR-7` is not counted in M1 and has no acceptance criterion.

### CR-8 — The administrator can change a voting form's countdown

*The Customer's second statement, item 1 of 5, as refined by the Customer's decision of 30 November 2026 (journal entry 005).*

**What the Customer said:**

> 倒计时允许网站管理员在表单上修改

**What it means.** The administrator can change the countdown on a voting form — that is, the time it counts down to, which is the form's closing time. The change takes effect on that form: the countdown shown on the form, and the moment it reaches zero, follow the administrator's change. Because the countdown has a single target (CR-5), changing it changes when the form closes and does not start a second phase.

**How we will check it works.** The administrator changes a voting form's countdown to a different remaining time; the form then shows the changed remaining time, and the form stops accepting ballots when the changed countdown reaches zero (CR-9).

**What is not decided yet.** The Customer does not say whether the countdown may be changed after it has already reached zero, or whether such a change could make a voting form accept ballots again: OQ-1. The Customer states no limit on when a change may be made; no limit is invented here. The Customer does not ask for a record of countdown changes, and nothing in the statement requires one.

### CR-9 — No ballots once the countdown reaches zero

*The Customer's second statement, item 2 of 5.*

**What the Customer said:**

> 归零时不允许再投票

**What it means.** When a voting form's countdown reaches zero — its closing time — the system accepts no more ballots on that form. The refusal does not depend on the administrator doing anything else: at the closing time, a ballot is refused.

**How we will check it works.** At the moment a voting form's countdown reaches zero, an attempt to cast a ballot on that form is refused and no ballot is recorded, without the administrator doing anything; attempts made after that moment are refused in the same way.

**What is not decided yet.** Whether the administrator may later change the countdown so that the form accepts ballots again is OQ-1. How exactly the system decides "the moment" is a matter for the design.

### CR-10 — The phone-number step at sign-in, with simulated delivery

*The Customer's second statement, item 3 of 5, as refined by the Customer's decision of 30 November 2026 (journal entry 005).*

**What the Customer said:**

> 手机验证功能做出来发短信的api你自己找一个按照他们的文档做一个test脚本等release时再使用付费api

**What it means.** The system includes a phone-number step at sign-in. When a voter signs in, a code is generated for the phone number of their account, handed to the delivery mechanism, and must be typed back in to complete sign-in; a wrong code does not complete sign-in. In the same statement the Customer imposes four conditions on how the delivery is built:

1. The service that would send the text messages is chosen by the delivery team; the Customer does not choose it.
2. The delivery team follows that service's own documentation.
3. A test script is produced that demonstrates delivery before release.
4. The paid service is used at release, and not before release.

**The Customer's decision on delivery (journal entry 005).** Until release, no real message is sent to a phone. The delivery is simulated: the code is shown on the screen and recorded by the system, so the demonstration can continue without a real handset. **The phone is not verified.** The step confirms that the correct code was presented; it does not prove that the phone number belongs to the person signing in, and the system must not present or describe the phone as verified. Anyone who can see the screen can complete the step.

**How we will check it works.** (a) Signing in generates a code and shows it on the screen. (b) Sign-in completes only when the correct code is typed back in. (c) A wrong code does not complete sign-in. (d) Sign-in is required before a ballot can be cast. (e) A test script demonstrates delivery against the chosen service's documentation before release. (f) At release, the paid service is used and the code is no longer shown on screen.

**What is not decided yet.** Who holds the paid delivery service account, who pays for the messages at release, and what happens at release if a real message cannot reach a voter is OQ-2. What the system may keep of voters' phone numbers is OQ-7.

### CR-11 — Live counts are visible only to the administrator

*The Customer's second statement, item 4 of 5.*

**What the Customer said:**

> 实时计票只允许管理员查看

**What it means.** The system counts ballots as they are recorded on a voting form — the live count is the current number of recorded ballots per option. That live count is shown only to the administrator: no person other than the administrator can see the live count of a voting form.

**How we will check it works.** While a voting form holds at least one recorded ballot, the administrator can see the form's live count; a person who is not signed in as administrator is not shown the live count and the system refuses to give it to them.

**What is not decided yet.** The Customer says 实时计票 ("real-time vote counting") and does not define whether the live count is per option or only a total; this document reads it as the per-option count of recorded ballots, because counting ballots for options is what the system does (CR-2). Whether a count other than the live one — for example a count after voting has stopped — may be seen by anyone other than the administrator is not stated: OQ-5. The Customer does not say whether the administrator may see more than counts; no such entitlement is required by the statement.

### CR-12 — One phone number belongs to one account

*Customer decision, journal entry 005 (D-IDENTITY). This requirement was not in the original statement; the Customer added it as a decision.*

**The Customer's decision, as recorded:** "One phone number, one account. A number belongs to exactly one account, and the system enforces it."

**What it means.** A phone number and an account match each other one to one: each phone number belongs to exactly one account, and each account has exactly one phone number. When the administrator tries to give an account a phone number that already belongs to another account, the system refuses and no account changes. Accounts are created by an administrator; a voter does not create their own account.

**What this does and does not guarantee.** It guarantees one account per phone number. It does **not** guarantee one account per person: a person who controls two phone numbers can hold two accounts, and — with CR-6 — cast one ballot with each on the same voting form. It also does not prove that the phone number belongs to the person the account names, because delivery is simulated (CR-10, §4.2).

**How we will check it works.** (a) The administrator creates an account with a phone number; the account exists and that number belongs to it. (b) A second account is offered the same phone number; the system refuses and the second account does not get that number. (c) No account holds more than one phone number.

**What is not decided yet.** How the first administrator's identity is created is a setup detail for the delivery team. What the system may keep of voters' phone numbers is OQ-7.

### CR-13 — A recorded ballot cannot be tied to the account that cast it

*Decision delegated by the Customer to the Customer's technical assistant, journal entry 005 (D-SECRECY).*

**Why this is here.** The Customer's statement requires one ballot per account (CR-6) and that ballots be recorded (CR-3). Enforcing the first is only possible if the system knows which accounts have voted, and that knowledge creates the risk that a ballot could be matched to the account that cast it. The Customer said plainly that they did not understand this trade-off and asked the Customer's technical assistant to decide it. This is that decision.

**The decision.** A recorded ballot must not be connectable to the account that cast it. The system may keep a separate record of which accounts have voted on which form — that is needed for CR-6 — but that record must not show which ballot an account cast. A recorded ballot carries the option chosen and the form it belongs to, and nothing that identifies or can be turned into the account: no account identifier, no phone number, no value computed from them.

**The reason, in one sentence a non-engineer can follow.** A voter's choice should not be recoverable from the system's records by whoever runs the system, and the one-ballot rule can still be enforced without keeping a link between the account and the ballot.

**What it costs the Customer.** Without a link between ballot and account, the system's stored records cannot refuse a second ballot on their own; the protection against a second ballot rests on the single step that records the ballot and marks the account as having voted. If that step is wrong, a second ballot could be accepted, so the delivery team must test the refusal directly (CR-6) and show the test. The alternative was to store on each ballot a value that can be matched to the account: that makes a duplicate ballot easier to refuse, but it lets someone with full access to the system's records work out how each account voted.

**What would make the decision be revisited.** If a second ballot from the same account is ever accepted in testing or at acceptance, the design chosen here is not protecting the one-ballot rule, and the alternative — a stored link between ballot and account — becomes necessary. The decision is to be recorded as a design decision (an ADR), with this alternative and reversal condition, before the design starts.

**How we will check it works.** A person inspecting the stored records of two accounts' ballots on the same voting form finds no value that identifies either account, and cannot work out which account cast which ballot; at the same time, the duplicate-ballot refusal required by CR-6 is shown by a test.

---

## 3. Actors

Two actors appear in the Customer's statement. No other actor is stated; the delivery team may not invent one.

| Actor | Who the Customer means | What the statement and decisions entitle them to do | What is not stated |
|---|---|---|---|
| **Administrator** | 网站管理员 / 管理员 — the site administrator | Sign in as administrator (CR-4); create, view, change and delete voting forms (CR-4); change a voting form's countdown (CR-8); see live counts (CR-11); create voter accounts and give each account one phone number (CR-12) | Whether a form holding recorded ballots may be changed or deleted (OQ-4); whether voting can be made possible again after the closing time (OQ-1); whether any count after voting stops may be seen (OQ-5); how the first administrator's identity is created (a setup detail for the delivery team) |
| **Voter** | The Customer's 用户 — the person who casts a ballot, through an account | Sign in to their account with the phone number and the code (CR-10, CR-12); see a voting form's options and countdown (CR-2, CR-5); cast one ballot per voting form (CR-6); see no live count (CR-11) | Whether a voter may name one option or several (OQ-3); whether a voter sees any count of the form, at any time (OQ-5); what the system may keep of their phone number (OQ-7) |

**No other actor.** The Customer's statement creates no auditor, no presiding officer, no observer and no audience for a count. A use case or a design that needs one of these is a scope addition and needs the Customer's change request (`contract/02-contract-terms.md` §5). It is not a requirement merely because the delivery team finds it natural.

---

## 4. Out of scope

### 4.1 The one requirement the Customer withdrew — CR-7, interface simplicity

**What the Customer agreed the system will not have to do:** *the system is not required to have an interface that is as simple as possible.*

The record of the withdrawal, kept rather than deleted:

- **The withdrawn requirement.** The Customer's first statement included a requirement that the interface be as simple as possible. The frozen statement's own note records that the Customer "asked for something in batch 1 (an interface requirement) and then withdrew it"; the archived record of the first attempt quotes the Customer's seventh item as `界面尽可能保持简洁` ("keep the interface as simple as possible"). The frozen text of batch 1 quotes only six items and does not include this seventh; the archive is the only record of its exact wording, and the archive is a reconstruction (`process/02-lessons-from-attempt-1.md`), so the fact and the subject of the withdrawal are firm and the exact characters are not independently verified.
- **The Customer's withdrawal, verbatim:** `简洁这个是我的错这个可以删掉` — "Simplicity — that is my mistake; it can be deleted."
- **The reason recorded.** The Customer's own words: the request was their mistake. The Customer gives no further reason, and none is invented.
- **Status.** The withdrawn requirement is not a requirement of record: it is not counted in M1, it has no acceptance criterion, it is not built, and simplicity must not be used as an acceptance condition, a design constraint or a quality claim. The withdrawal removes this requirement and nothing else: the other requirements remain in force.
- **The numbering.** `CR-7` identifies the withdrawal because the journal already numbers the second statement's items `CR-7` … `CR-11`, with `CR-7` reserved for the withdrawal. The identifier is kept so that the gap is visible.

**A recorded defect in the source.** The frozen statement's first batch lists six items and does not contain the interface-simplicity item that the second batch withdraws, so the withdrawal has no referent inside the quoted first batch. This is a defect in the frozen record, not in the Customer's statement, and it is recorded here rather than repaired: the frozen file is evidence, both measurement conditions receive the same text, and repairing it would invalidate the comparison. See finding F-1 in the assistant's log.

### 4.2 Limitations the Customer has accepted

The Customer's decisions of 30 November 2026 (journal entry 005) accept these limitations. They are stated here as bluntly as the requirements, because a reader must not take the system to protect something it does not.

- **The phone is not verified.** The sign-in code is shown on the screen, not sent to a handset, until release. The system confirms that the correct code was typed back; it does **not** confirm that the voter owns, holds or has access to the phone number. Anyone who can see the screen can complete the step, and a number that belongs to no working phone can still be entered on an account.
- **The system does not guarantee one person, one vote.** It guarantees one ballot per **account** per voting form (CR-6), and one account per phone number (CR-12). A person who controls two phone numbers can hold two accounts and cast one ballot with each on the same form. The system does not check identity documents and cannot tell that two accounts belong to the same person.
- **Real delivery is not shown before release.** The test script demonstrates delivery against the chosen service's documentation; the demonstration itself uses the simulated delivery. Real text-message delivery is exercised only at release (CR-10), and who pays for it is still open (OQ-2).

These are not omissions the team chose; the Customer decided them. If the Customer later wants the stronger guarantees, that is a change request under the contract's change procedure.

### 4.3 Nothing else is out of scope

No other exclusion has been agreed by the Customer. The delivery team's contract record proposes a list of exclusions (`contract/02-contract-terms.md` §3, "Explicitly excluded unless a change is approved"); those are proposals, not agreed scope, until the Customer confirms them: OQ-6.

In particular, the Customer's statement does **not** require, and the Customer has **not** agreed to exclude: a published count visible to voters, a receipt for the voter, a tamper-evident record of events, voter self-registration, accessibility or mobile conformance, any performance or availability figure, more than one organisation per installation, or localisation. Each of these is either a scope addition that needs a change request before it may be built as a requirement, or one of the open questions below. None of them may be reported to the Customer as "out of scope" until the Customer says so.

---

## 5. Open questions

Each question below is a decision the Customer has not made. Each is marked **CUSTOMER TO DECIDE** in square brackets: no answer is filled in here, and the delivery team may not choose one on the Customer's behalf. When the Customer answers, the answer is applied to this document as a recorded decision; the frozen statement is never edited.

Seven questions remain open. The four the Customer answered are no longer here: they are requirements in §2 (`CR-5`, `CR-6`, `CR-10`, `CR-12`) and, for the delegated one, `CR-13`.

### OQ-1 — May voting be made possible again after the countdown has reached zero?

CR-9 says no ballots are accepted once a voting form's countdown reaches zero. CR-8 says the administrator may change the countdown, and does not say "only while it is above zero". If the administrator sets a new future countdown after zero, does the form accept ballots again, or does zero end voting permanently for that form?

`[[CUSTOMER TO DECIDE: after a voting form's countdown has reached zero, may the administrator set a new countdown and have the form accept ballots again, or is the form finished for voting once it reaches zero?]]`

### OQ-2 — Who pays for paid delivery at release, and what happens when a real message cannot be delivered?

The Customer has decided that delivery is simulated until release and the paid service is used at release (CR-10, §4.2). Two points remain. First, who holds the paid service account and pays for the messages. Second, what the system should do at release when a voter cannot receive the message: refuse the sign-in for that voter, or provide some other route. The second point decides whether a voter without a working phone can vote at all once real delivery is switched on.

`[[CUSTOMER TO DECIDE: who holds the paid delivery account and pays for the messages at release; and when a real message cannot reach a voter, what should happen — should the voter be unable to sign in, or is there another route?]]`

### OQ-3 — May a ballot name more than one option?

The Customer says a voting form presents options and a voter casts a ballot for an option, but does not say whether a ballot selects exactly one option or more than one. The difference changes what a ballot means and what the live count counts.

`[[CUSTOMER TO DECIDE: does one ballot select exactly one option on a voting form, or may it select more than one?]]`

### OQ-4 — May the administrator change or delete a voting form that already holds recorded ballots?

CR-4 gives the administrator create, view, change and delete on voting forms; CR-3 requires ballots to be recorded. When a form already holds recorded ballots, the two requirements meet: deleting the form, or changing its options, would destroy or alter ballots that the Customer also asked to be recorded. The Customer must decide which protection applies.

`[[CUSTOMER TO DECIDE: may the administrator delete a voting form after ballots have been recorded on it, and may the administrator change a form's options once ballots have been recorded on it?]]`

### OQ-5 — Who may see a count after voting stops?

CR-11 makes the live count administrator-only. The Customer does not say whether a count after voting has stopped — the final count — may be seen by anyone other than the administrator, or by anyone at all. This decides whether the system publishes anything after voting has stopped.

`[[CUSTOMER TO DECIDE: after voting on a voting form has stopped, who, if anyone other than the administrator, may see the form's final count of recorded ballots?]]`

### OQ-6 — What will the system not do?

The Customer has agreed the withdrawal of one requirement (CR-7) and the limitations in §4.2. The delivery team proposes a wider list of exclusions in `contract/02-contract-terms.md` §3 (no self-registration, no identity proofing, no mobile-specific layout, no accessibility conformance claim, no tamper-evident record of events, no cryptographic verifiability, no paper-ballot or officer path, no auditor, no account lifecycle, no multi-process or availability guarantee, no multi-tenancy, no localisation, no operational hardening). The contract for this project fixes the scope before design starts, so these boundaries must be agreed, not assumed.

`[[CUSTOMER TO DECIDE: confirm the proposed list of things the system will not do, adding or removing items; anything not confirmed is not out of scope.]]`

### OQ-7 — What may the system keep of voters' phone numbers?

The system holds each account's phone number (CR-12), and the sign-in code is generated for it (CR-10). The Customer has not said whether the number may be kept after the account exists, how long it may be kept, or who may see it. Keeping it is how the account and the sign-in step are recognised; keeping it is also holding personal data about each voter. This is a visible privacy consequence, so it is the Customer's decision, not the team's.

`[[CUSTOMER TO DECIDE: may the system keep voters' phone numbers, for how long, and who may see them; or must a phone number be used only for the sign-in step and not kept?]]`

---

**End of the requirements of record.** Decisions already made by the Customer — including the four answers folded into version 2 — are in this document's requirements and in the journal. Decisions still to be made are the seven open questions above; none of them is decided by the delivery team, by the project manager, or by the Customer's assistant.
