# 01 — Requirements of record

| | |
|---|---|
| Document | A1 — the requirements of record |
| Prepared by | `ca`, the Customer's Technical Assistant, on the Customer's side. The requirements are the Customer's; this document formalises them and decides none of them. |
| Prepared for | The Customer (to confirm or reject) and the delivery team (to work from) |
| Status | **DRAFT — for the Customer's confirmation.** Until the Customer confirms it, this is the assistant's restatement, not an agreed record. |
| Source | `docs/00-customer-statement.md` — **FROZEN**, both batches, verbatim. It is the only source of requirements and is never edited. The quotes below are the Customer's own words. |
| Date | 30 November 2026 |
| **M1 — requirements of record** | **10** — `CR-1` … `CR-6` and `CR-8` … `CR-11`. One further requirement — the interface-simplicity requirement, recorded under the withdrawal identifier `CR-7` — was stated and then withdrawn; it is recorded in §4 and is not counted. |
| **M2 — requirements with at least one acceptance criterion** | **10 of 10**. No requirement in this document is without one. |
| Vocabulary | `docs/00-glossary.md`. A product term used here and not defined there is a defect in this document. |

`M1` and `M2` are the fixed measures defined in `process/03-metrics.md`. They are counted from this document, not estimated.

---

## 1. Context and purpose

The Customer is a member of the student group and is not a software engineer. They stated what the voting system must do in two batches: six original requirements, then five later statements, one of which withdraws an earlier requirement. The frozen statement is the input to the whole project and to both measurement conditions; it is evidence and it is not edited.

**The system the Customer describes.** It holds several voting forms at once. Each voting form presents options; a voter casts a ballot for an option, and every ballot is recorded. Each voting form carries a countdown, and when the countdown reaches zero no more ballots are accepted on that form. An administrator signs in and can create, view, change and delete voting forms, and can change a form's countdown. The same voter cannot cast a second ballot on a voting form; the Customer names phone verification as the way the system may establish who a voter is. Live counts are visible only to the administrator.

**Purpose of this document.** It states those requirements as the requirements of record: the Customer's own words, quoted once, and beside each one the smallest precise restatement that can be tested. It records the one requirement that was withdrawn, rather than deleting it. And it records every point the Customer's words leave open, as the Customer's to decide, not the team's.

**What this document is not.** It is not a specification, a design or a plan. It names no technology and no mechanism: a requirement says what must be true, never how to make it true. The delivery team derives functional requirements, use cases, design decisions and tests from it (`process/00-charter.md` §5). Where a requirement needs a decision the Customer has not made, the gap is recorded in §5 and is not filled in here.

**Precedence.** If this document and the frozen statement ever disagree, the frozen statement governs: this document would be defective, not the Customer's words. A later Customer decision is a change request recorded in the journal and applied here; it never rewrites the frozen statement.

---

## 2. Requirements

**Numbering.** `CR-1` … `CR-11` identify the Customer's statements. Ten of them are requirements of record (`M1 = 10`): `CR-1` … `CR-6` from batch 1, and `CR-8` … `CR-11` from batch 2. `CR-7` is the Customer's withdrawal of a requirement: it is a change to the record, not a requirement, and it is recorded in full in §4. The identifier is kept so that the withdrawal leaves a visible gap instead of an unexplained renumbering.

**How to read an entry.** Each entry gives the Customer's words verbatim, then a restatement in English precise enough to test, then at least one acceptance criterion, then what the Customer's words leave undecided. Acceptance criteria are observations of the system from outside; they name no mechanism. Every requirement below has one (`M2 = 10 of 10`).

### CR-1 — Several voting forms

*Batch 1, statement 1 of 6.*

The Customer's words:

> 可以创建多个投票表单

**Restatement.** The system can hold more than one voting form. Each voting form is separate: it has its own options, its own countdown and its own recorded ballots. "Several" means at least two; the Customer states no maximum, and no maximum is required.

**Acceptance criterion.** When the administrator has created two voting forms, both exist at the same time and each can be viewed on its own; the second form does not replace, hide or change the first.

**Not decided here.** The Customer does not say whether voting forms must be able to accept ballots at the same time, only that several exist at a time. That is a matter for the specification as long as "at least two at a time" holds; it is not a Customer decision.

### CR-2 — Options, and a ballot for an option

*Batch 1, statement 2 of 6.*

The Customer's words:

> 每个表单都可以为对项投票

**Restatement.** Each voting form presents its own options, and a voter can cast a ballot on a voting form for an option that belongs to that form. A ballot cannot name an option that does not belong to the form it is cast on; such a ballot is refused.

**Note on the wording.** The frozen text reads 对项, which is not a word in common use. The sentence is only meaningful with 选项 ("option"), and the archived record of the first attempt records the same sentence with 选项. It is read as "option". This reads an obvious typographical error; it does not change the Customer's meaning.

**Acceptance criterion.** On a voting form with at least two options, a voter casts a ballot for one of the form's options; the system accepts it, records it against that voting form and that option, and the count of the form's recorded ballots is one greater than before. A ballot that names an option belonging to a different voting form is refused and nothing is recorded.

**Not decided here.** Whether a ballot may name more than one option is not stated: OQ-6. The Customer does not say how many options a voting form must have; a form with one option is not forbidden, and no minimum is invented.

### CR-3 — Ballots are recorded

*Batch 1, statement 3 of 6.*

The Customer's words:

> 选票需要记录

**Restatement.** Every ballot the system accepts is recorded. The ballot itself is kept as a record on its voting form, not only included in a running total; the recorded ballots are what any count of a voting form is made from. An accepted ballot is not lost when the system stops and starts again.

**Acceptance criterion.** After a voter's ballot is accepted, the voting form's recorded ballots include it — the number of recorded ballots on the form is one greater than before the ballot was cast — and the ballot is still recorded at a later observation of the same form, including after the system has been stopped and started again.

**Not decided here.** The Customer does not say whether a ballot must be secret, or whether a recorded ballot may be linked to its voter: OQ-4. The Customer does not say whether a recorded ballot may later be changed or removed; nothing in the statement requires such an operation. Whether a voting form that holds recorded ballots may be deleted or changed is OQ-7.

### CR-4 — Administrator sign-in and management of voting forms

*Batch 1, statement 4 of 6.*

The Customer's words:

> 需要有管理员登陆界面 允许管理员对表单进行 CRUD 操作

**Restatement.** The system lets an administrator sign in as administrator. An administrator can create a voting form, view a voting form, change a voting form and delete a voting form. A person who is not signed in as administrator cannot create, change or delete a voting form.

**Acceptance criterion.** (a) An administrator signs in as administrator and creates a voting form; the form exists and can be viewed. (b) The administrator changes the form; the change is shown on the form. (c) The administrator deletes a voting form that holds no recorded ballots; the form no longer exists. (d) A person who is not signed in as administrator attempts to create, change or delete a voting form; the system refuses the operation and no voting form is changed.

**Not decided here.** The Customer writes 登陆界面 ("sign-in interface"). The requirement is that an administrator can sign in as administrator; whether that is a separate administrator-only sign-in or one sign-in that recognises administrators is a design proposal for the specification, and the Customer accepts or rejects it. The Customer does not say whether a voting form's options are part of the form for these operations; a form's options belong to it (CR-2), so a change to a form may include a change to its options, but this document does not require one. Whether the administrator may change or delete a form that holds recorded ballots is OQ-7. How the administrator's own identity is created is OQ-10. Whether there is one administrator or several is not stated.

### CR-5 — A countdown on each voting form

*Batch 1, statement 5 of 6.*

The Customer's words:

> 表单需要有倒计时功能

**Restatement.** Each voting form shows a countdown: a display of the time remaining before voting on that form stops, which changes as time passes rather than showing a fixed date or time. The countdown reaches zero at the moment voting on the form stops (CR-9). The administrator can change it (CR-8).

**Acceptance criterion.** On a voting form, the countdown displayed at a later moment is less than the countdown displayed earlier by the time that passed between the two observations, and it reads zero at the moment the system stops accepting ballots on that form. The display is not a fixed date or time.

**Not decided here.** The first statement did not say what the countdown counts down to; batch 2 settles that zero stops voting (CR-9) and that the administrator can change the countdown (CR-8). Whether a voting form has a moment at which voting begins — and therefore what the countdown counts from — is not stated: OQ-8. The Customer does not say who is meant to see the countdown; it is shown on the form.

### CR-6 — One ballot per voter on a voting form

*Batch 1, statement 6 of 6.*

The Customer's words:

> 同一个用户不可以投两次（可以验证手机号等）

**Restatement.** The same voter cannot cast more than one ballot on a voting form. When a voter who has already cast an accepted ballot on a voting form attempts a second one, the system refuses the second attempt and does not record a second ballot. The Customer names phone verification as the way the system may establish who a voter is; CR-10 requires the phone verification feature to be built.

**Acceptance criterion.** Given a voter who has cast an accepted ballot on a voting form, a second attempt by that voter to cast a ballot on the same form is refused, and the number of recorded ballots on the form does not increase.

**Not decided here.** What "the same voter" means — one sign-in identity or account, or one real person — is OQ-1, and whether the once-only rule applies per voting form or across all voting forms is also OQ-1. Whether every voter must complete phone verification before voting is OQ-2; how the message is delivered, and who pays for paid delivery at release, is OQ-5. The Customer writes 等 ("etc.") after "verify the phone number", which leaves the method open in the Customer's own words; CR-10 narrows it to phone verification but does not say it is the only check.

> **CR-7 — withdrawn, not a requirement.** The Customer's fifth batch-2 statement withdraws the requirement that the interface be as simple as possible. It is recorded in full in §4.1, where the withdrawn requirement and the Customer's reason are kept rather than deleted. `CR-7` is not counted in M1 and has no acceptance criterion.

### CR-8 — The administrator can change a voting form's countdown

*Batch 2, statement 1 of 5.*

The Customer's words:

> 倒计时允许网站管理员在表单上修改

**Restatement.** The administrator can change the countdown on a voting form. The change takes effect on that form: the countdown displayed on the form, and the moment at which it reaches zero, follow the administrator's change.

**Acceptance criterion.** The administrator changes a voting form's countdown to a different remaining time; the form then displays the changed remaining time, and the moment at which the form stops accepting ballots (CR-9) is the moment the changed countdown reaches zero.

**Not decided here.** The Customer does not say whether the countdown may be changed after it has already reached zero, or whether such a change could make a voting form accept ballots again: OQ-3. The Customer states no limit on when a change may be made; no limit is invented here. The Customer does not ask for a record of countdown changes, and nothing in the statement requires one.

### CR-9 — No ballots once the countdown reaches zero

*Batch 2, statement 2 of 5.*

The Customer's words:

> 归零时不允许再投票

**Restatement.** When a voting form's countdown reaches zero, the system accepts no more ballots on that form. The refusal does not depend on the administrator taking any further action: at zero, a ballot is refused.

**Acceptance criterion.** At the moment a voting form's countdown reaches zero, an attempt to cast a ballot on that form is refused and no ballot is recorded on the form, without the administrator doing anything; attempts made after zero are refused in the same way.

**Not decided here.** Whether the administrator may later change the countdown so that the form accepts ballots again is OQ-3. How exactly the system determines "the moment" — the time it uses and how precisely it resolves it — is a matter for the specification.

### CR-10 — Phone verification

*Batch 2, statement 3 of 5.*

The Customer's words:

> 手机验证功能做出来发短信的api你自己找一个按照他们的文档做一个test脚本等release时再使用付费api

**Restatement.** The system includes phone verification: it confirms that a voter can receive a message at the phone number the voter claims, by sending a message to that number and checking that the voter received it. In the same statement the Customer imposes four conditions on the delivery:

1. The service that sends the text messages is chosen by the delivery team; the Customer does not choose it.
2. The delivery team follows that service's own documentation.
3. A test script is produced that demonstrates delivery before release.
4. The paid delivery service is used at release, and not before release.

**Acceptance criterion.** (a) A voter's phone number is treated as verified only after the system has delivered a message to that number and the voter has done what the message requires; a voter who has not received the message cannot complete verification. (b) A test script exists and demonstrates delivery against the chosen service's documentation before release. (c) At release, a message actually reaches a real phone number through the paid service.

**Not decided here.** Whether phone verification is required of every voter before voting, or is one way among others, is OQ-2. How delivery is handled before release, and who pays for and holds the paid service at release, is OQ-5. What the system may keep of voters' phone numbers is OQ-12. Whether one phone number may belong to more than one voter is OQ-10. The Customer writes "verify the phone number" but does not say what happens to a voter who cannot receive a message: part of OQ-5.

### CR-11 — Live counts are visible only to the administrator

*Batch 2, statement 4 of 5.*

The Customer's words:

> 实时计票只允许管理员查看

**Restatement.** The system counts ballots as they are recorded on a voting form — the live count is the current number of recorded ballots per option. That live count is shown only to the administrator: no person other than the administrator can see the live count of a voting form.

**Acceptance criterion.** While a voting form holds at least one recorded ballot, the administrator can see the form's live count; a person who is not signed in as administrator is not shown the live count and the system refuses to give it to them.

**Not decided here.** The Customer says 实时计票 ("real-time vote counting") and does not define whether the live count is per option or only a total; this document reads it as the per-option count of recorded ballots, because counting ballots for options is what the system does (CR-2). Whether a count other than the live one — for example a count after voting has stopped — may be seen by anyone other than the administrator is not stated: OQ-9. The Customer does not say whether the administrator may see more than counts (for example which ballots were recorded); no such entitlement is required by the statement.

---

## 3. Actors

Two actors appear in the Customer's statement. No other actor is stated; the delivery team may not invent one.

| Actor | Who the Customer means | What the statement entitles them to do | What is not stated |
|---|---|---|---|
| **Administrator** | 网站管理员 / 管理员 — the site administrator | Sign in as administrator (CR-4); create, view, change and delete voting forms (CR-4); change a voting form's countdown (CR-8); see live counts (CR-11) | How the administrator's identity is created and whether there is one administrator or several (OQ-10); whether a form holding recorded ballots may be changed or deleted (OQ-7); whether voting can be made possible again after zero (OQ-3); whether any count after voting stops may be seen (OQ-9) |
| **Voter** | The Customer's 用户 — the person who casts a ballot | See a voting form's options and its countdown (CR-2, CR-5); cast one ballot per voting form (CR-6); complete phone verification (CR-10) | How a voter becomes known to the system (OQ-10); whether every voter must complete phone verification before voting (OQ-2); whether two voters may share a phone number (OQ-10); whether a voter may name one option or several (OQ-6); whether a voter sees any count of the form, at any time (OQ-9) |

**No other actor.** The Customer's statement creates no auditor, no presiding officer, no observer, no results audience, and no second kind of administrator. A use case or a design that needs one of these is a scope addition and needs the Customer's change request (`contract/02-contract-terms.md` §5). It is not a requirement merely because the delivery team finds it natural.

---

## 4. Out of scope

### 4.1 The one exclusion the Customer has agreed — CR-7, withdrawn

**What the Customer agreed the system will not have to do:** *the system is not required to have an interface that is as simple as possible.*

The record of the withdrawal, kept rather than deleted:

- **The withdrawn requirement.** The Customer's first statement included a requirement that the interface be as simple as possible. The frozen statement's own note records that the Customer "asked for something in batch 1 (an interface requirement) and then withdrew it"; the archived record of the first attempt quotes the Customer's seventh item as `界面尽可能保持简洁` ("keep the interface as simple as possible"). The frozen text of batch 1 quotes only six items and does not include this seventh; the archive is the only record of its exact wording, and the archive is a reconstruction (`process/02-lessons-from-attempt-1.md`), so the fact and the subject of the withdrawal are firm and the exact characters are not independently verified.
- **The Customer's withdrawal, verbatim (batch 2, statement 5 of 5):** `简洁这个是我的错这个可以删掉` — "Simplicity — that is my mistake; it can be deleted."
- **The reason recorded.** The Customer's own words: the request was their mistake. The Customer gives no further reason, and none is invented.
- **Status.** The withdrawn requirement is not a requirement of record: it is not counted in M1, it has no acceptance criterion, it is not built, and simplicity must not be used as an acceptance condition, a design constraint or a quality claim. The withdrawal removes this requirement and nothing else: `CR-1` … `CR-6` and `CR-8` … `CR-11` remain in force.
- **The numbering.** `CR-7` identifies the withdrawal because the process record already numbers the batch-2 statements `CR-7` … `CR-11`, with `CR-7` reserved for the withdrawal. The identifier is kept so that the gap is visible.

**A recorded defect in the source.** The frozen statement's batch-1 quotation lists six items and does not contain the interface-simplicity item that batch 2 withdraws, so the withdrawal has no referent inside the quoted batch 1. This is a defect in the frozen record, not in the Customer's statement, and it is recorded here rather than repaired: the frozen file is evidence, both measurement conditions receive the same text, and repairing it would invalidate the comparison. See finding F-1 in the assistant's log.

### 4.2 Nothing else is out of scope

No other exclusion has been agreed by the Customer. The delivery team's contract record proposes a list of exclusions (`contract/02-contract-terms.md` §3, "Explicitly excluded unless a change is approved"); those are proposals, not agreed scope, until the Customer confirms them: OQ-11.

In particular, the Customer's statement does **not** require, and the Customer has **not** agreed to exclude: a published count visible to voters, a receipt for the voter, an audit trail, voter self-registration, accessibility or mobile conformance, any performance or availability figure, more than one organisation per installation, or localisation. Each of these is either a scope addition that needs a change request before it may be built as a requirement, or one of the open questions below. None of them may be reported to the Customer as "out of scope" until the Customer says so.

---

## 5. Open questions

Each question below is a decision the Customer has not made. Each is marked **CUSTOMER TO DECIDE** in square brackets: no answer is filled in here, and the delivery team may not choose one on the Customer's behalf. When the Customer answers, the answer is applied to this document as a recorded change; the frozen statement is never edited. Where work must proceed before an answer, the contract record's team default applies and is presented to the Customer as a default, not as a decision.

### OQ-1 — Who counts as "the same voter"?

The Customer's words are "the same user cannot vote twice". That leaves two questions with different consequences. First, does one ballot belong to one sign-in identity (an account), or to one real person? If it belongs to an account, a person who can obtain two accounts can vote twice. If it belongs to a person, the system needs a way to establish who a real person is, which the statement does not describe and which is harder to build. Second, does the rule apply once per voting form, so a voter may vote on each of several forms, or once across all voting forms?

`[[CUSTOMER TO DECIDE: does "the same user" mean one account or one real person, and does the once-only rule apply once per voting form or once across the whole system?]]`

### OQ-2 — Is phone verification required of every voter?

The Customer requires the phone verification feature to be built (CR-10) and names phone verification as a possible way to establish who a voter is (CR-6). The Customer does not say whether every voter must complete phone verification before voting, or whether it is one way among others. The difference is visible: if verification is required, a voter who cannot receive a text message cannot cast a ballot; if it is optional, the single-ballot rule is weaker for anyone who does not verify.

`[[CUSTOMER TO DECIDE: must every voter complete phone verification before casting a ballot, or is phone verification one way of establishing identity that the system may also allow to be skipped?]]`

### OQ-3 — May voting be made possible again after the countdown has reached zero?

CR-9 says no ballots are accepted once a voting form's countdown reaches zero. CR-8 says the administrator may change the countdown, and does not say "only while it is above zero". If the administrator sets a new future countdown after zero, does the form accept ballots again, or does zero end voting permanently for that form?

`[[CUSTOMER TO DECIDE: after a voting form's countdown has reached zero, may the administrator set a new countdown and have the form accept ballots again, or is the form finished for voting once it reaches zero?]]`

### OQ-4 — May a recorded ballot be linked to the voter who cast it?

The system must refuse a voter's second ballot (CR-6), which means it must know who has already voted. That creates a privacy question the Customer must answer. This is the ballot-linkability decision. If the record of who voted can be connected to a recorded ballot, then someone with full access to the system's records could reconstruct how each person voted. If no recorded ballot can be connected to a voter, the duplicate check must rest on a separate record that cannot reveal the choice. The Customer's statement does not say whether a ballot must be secret; this question decides whether the system protects the voter's choice against someone with full access, and how much duplicate prevention it can guarantee.

`[[CUSTOMER TO DECIDE: must a recorded ballot be impossible to connect to the voter who cast it, even for someone with full access to the system's records; or may the system keep a connection between voter and ballot in order to guarantee that no voter votes twice?]]`

### OQ-5 — How the verification message is delivered before release, who pays, and what happens when a voter cannot receive it

The Customer requires text-message delivery, a test script before release, and the paid service at release (CR-10). The Customer does not say what is used before release, who holds the paid service account and pays for the messages, or what the system does when a voter cannot receive the message. The last point decides whether a voter without a working phone can vote at all.

`[[CUSTOMER TO DECIDE: may delivery be simulated or tested without real messages before release, and what must be demonstrated before acceptance; who holds the paid delivery account and pays for the messages; and what happens to a voter who cannot receive the message?]]`

### OQ-6 — May a ballot name more than one option?

The Customer says a voting form presents options and a voter casts a ballot for an option, but does not say whether a ballot selects exactly one option or more than one. The difference changes what a ballot means and what the live count counts.

`[[CUSTOMER TO DECIDE: does one ballot select exactly one option on a voting form, or may it select more than one?]]`

### OQ-7 — May the administrator change or delete a voting form that already holds recorded ballots?

CR-4 gives the administrator create, view, change and delete on voting forms; CR-3 requires ballots to be recorded. When a form already holds recorded ballots, the two requirements meet: deleting the form, or changing its options, would destroy or alter ballots that the Customer also asked to be recorded. The Customer must decide which protection applies.

`[[CUSTOMER TO DECIDE: may the administrator delete a voting form after ballots have been recorded on it, and may the administrator change a form's options once ballots have been recorded on it?]]`

### OQ-8 — When does voting begin on a voting form?

The Customer says a voting form has a countdown and that zero stops voting, and that the administrator can change the countdown. The Customer does not say when voting begins: whether a newly created voting form accepts ballots immediately and counts down from then, or whether the administrator controls a separate start. This decides what the countdown counts from and how early a voter can cast a ballot.

`[[CUSTOMER TO DECIDE: does a newly created voting form accept ballots immediately until its countdown reaches zero, or does the administrator open voting separately and the countdown start at that moment?]]`

### OQ-9 — Who may see a count after voting stops?

CR-11 makes the live count administrator-only. The Customer does not say whether a count after voting has stopped — the final count — may be seen by anyone other than the administrator, or by anyone at all. This decides whether the system publishes anything after voting has stopped.

`[[CUSTOMER TO DECIDE: after voting on a voting form has stopped, who, if anyone other than the administrator, may see the form's final count of recorded ballots?]]`

### OQ-10 — How do voters and administrators become known to the system?

The Customer says a voter cannot vote twice and requires phone verification, and says an administrator signs in, but does not say how a voter or an administrator comes to have an identity the system recognises. This decides who can vote and who can administer: for example, whether a voter registers, whether the administrator creates voter identities, or whether something else is intended. It also decides whether one phone number may be used by more than one voter.

`[[CUSTOMER TO DECIDE: how does a voter come to be known to the system (does the voter register, does the administrator create voter identities, or something else); may two voters share one phone number; and how does an administrator's own identity come to exist?]]`

### OQ-11 — What will the system not do?

The Customer has agreed exactly one exclusion: CR-7. The delivery team proposes a wider list of exclusions in `contract/02-contract-terms.md` §3 (no self-registration, no identity proofing, no mobile-specific layout, no accessibility conformance claim, no tamper-evident audit trail, no cryptographic verifiability, no paper-ballot or officer path, no auditor, no account lifecycle, no multi-process or availability guarantee, no multi-tenancy, no localisation, no operational hardening). Under a specification-based contract these boundaries must be agreed before design, not assumed.

`[[CUSTOMER TO DECIDE: confirm the proposed list of things the system will not do, adding or removing items; anything not confirmed is not out of scope.]]`

### OQ-12 — What may the system keep of voters' phone numbers?

Phone verification means the system will receive voters' phone numbers, which are personal data. The Customer has not said whether the system may keep a phone number after verification, how long it may keep it, or who may see it. Keeping it helps recognise a voter later; not keeping it reduces what is held about each person. This is a visible privacy consequence of CR-10, so it is the Customer's decision, not the team's.

`[[CUSTOMER TO DECIDE: may the system keep voters' phone numbers after verification, for how long, and who may see them; or must a phone number be used only for verification and not kept?]]`

---

**End of the requirements of record.** Decisions already made by the Customer are in this document's requirements and in the journal. Decisions still to be made are the twelve open questions above; none of them is decided by the delivery team, by the project manager, or by the Customer's assistant.
