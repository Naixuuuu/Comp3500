# 01 — Requirements of record

| | |
|---|---|
| Document | A1 — the requirements of record |
| Version | 5 — the eleven decisions from journal entries 005 and 006, **plus two platform requirements the Customer added on 30 November 2026** — `CR-14` and `CR-15`, journal entries 013 and 014, the second corrected the same day |
| Status | **FROZEN.** These are the requirements of record. A later change is made only by a change request under the contract's change procedure (`contract/02-contract-terms.md` §5) and is counted in M3. **M3 currently = 3**: the two platform requirements below were added after a first specification had been produced, and their cost is recorded in journal entry 013. |
| Prepared by | `ca`, the Customer's Technical Assistant, on the Customer's side. The requirements are the Customer's; this document formalises them and decides none of them except the one the Customer delegated. |
| Prepared for | The Customer (who approved it) and the delivery team (who work from it) |
| Source | `docs/00-customer-statement.md` — **FROZEN**, both batches, verbatim — and the Customer's decisions recorded in `process/01-journal.md` entries 005 and 006. The frozen statement is never edited. |
| Date | 30 November 2026 |
| **M1 — requirements of record** | **15** — `CR-1` … `CR-6`, `CR-8` … `CR-11`, `CR-12`, `CR-13`, `CR-14`, `CR-15`, `CR-16`. One further requirement, interface simplicity, was withdrawn; it is recorded under the withdrawal identifier `CR-7` in §4 and is not counted. |
| **M2 — requirements with a testable acceptance criterion** | **15 of 15** |
| **Open questions** | **0** |
| **Placeholders** | **0** |
| Vocabulary | `docs/00-glossary.md`. A product term used here and not defined there is a defect in this document. |

`M1`, `M2` and `M3` are the fixed measures defined in `process/03-metrics.md`. They are counted from this document, not estimated. M1 and M2 were re-counted after this version was written; the count is recorded in `process/logs/ca/log.md` entry 004.

**How to read this document.** Each requirement is laid out the same way:

1. **What the Customer said** — their own words, quoted once; or, where the requirement comes from a later decision, the decision as the journal records it.
2. **What it means** — the same meaning in plain English, precise enough to test.
3. **How we will check it works** — an acceptance criterion: something a person can observe and judge pass or fail, without reading code.
4. **What the Customer has decided** — the decisions that settle the requirement, each with its journal entry, so the settlement is checkable rather than asserted.

**The one delegated decision.** For one of the questions the Customer left open, they said they did not understand the trade-off and asked the Customer's technical assistant to decide it. That decision is `CR-13`. It is written out with its reason, what it costs the Customer, and what would make it be revisited. It is the only requirement in this document that the Customer did not decide.

---

## 1. Context and purpose

The Customer is a member of the student group and is not a software engineer. They stated what the voting system must do in two batches: six original requirements, then five later statements, one of which withdraws an earlier requirement. They then answered eleven of the questions the statement left open — four in journal entry 005, seven in journal entry 006 — all of them before this document existed and before any specification was written.

**The system the Customer describes, in one paragraph.** It holds several voting forms at once. Each voting form presents options, and a voter signs in to their account and casts a ballot for exactly one option; every ballot is recorded. Each voting form has an opening time and a closing time, and shows a countdown to the closing time while it is open; when the countdown reaches zero, no more ballots are accepted on that form and it cannot be reopened for voting. An administrator signs in and can create, view, change and delete voting forms and change their countdowns, subject to protections on forms that hold ballots. A voter's phone number is confirmed by a code, but in this project the code is shown on screen rather than sent to a phone, so the phone itself is not proven. One phone number belongs to exactly one account, and the only personal data the system holds about a voter is a name and one phone number, shown masked. An account can cast at most one ballot on a given voting form. Live counts are visible only to the administrator; the final count is visible to any signed-in account once voting has stopped. A recorded ballot cannot be tied to the account that cast it.

**Purpose of this document.** It states the requirements of record, the Customer's own words or recorded decisions with the plain-English meaning and a way to check each one, and the one requirement that was withdrawn. The document is frozen: the design and the tests are derived from it, and a change to it goes through the contract's change procedure.

**What this document is not.** It is not a design and it is not a plan. It names no technology **of its own choosing** — the one platform the Customer has fixed is stated in `CR-14`, and everything else stays the delivery team's. A requirement says what must be true, never how to make it true. Where a choice is left to the delivery team, it is marked as a design matter, not as an open question.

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

## 2. Requirements

**Numbering.** `CR-1` … `CR-15` identify the Customer's requirements. `CR-1` … `CR-6` come from the first statement, `CR-8` … `CR-11` from the second, and `CR-12` and `CR-13` from decisions the Customer took in journal entries 005 and 006. `CR-14` and `CR-15` come from a **third statement made on 30 November 2026** (journal entries 013 and 014). `CR-16` comes
from **customer feedback on the delivered prototype, 1 December 2026** (`process/change-requests.md`, CR-D4) and is the
reason M3 reads **3**: it arrived after a round had been delivered, which is the definition of a change. Fourteen are requirements of record (`M1 = 14`): `CR-1` … `CR-6` and `CR-8` … `CR-11` from the Customer's statement, and `CR-12` … `CR-13` from the Customer's decisions. `CR-7` is the Customer's withdrawal of a requirement: a change to the record, not a requirement, recorded in full in §4. The identifier is kept so that the withdrawal leaves a visible gap instead of an unexplained renumbering.

**Decisions.** Each requirement below names the journal entry that settles it: entry 005 for the four decisions made first, entry 006 for the seven made after review. All eleven were made before the specification, so none of them is a change to a written specification (M3 = 0).

### CR-1 — Several voting forms

*The Customer's first statement, item 1 of 6.*

**What the Customer said:**

> 可以创建多个投票表单

**What it means.** The system can hold more than one voting form. Each voting form is separate: it has its own options, its own opening and closing times, and its own recorded ballots. "Several" means at least two; the Customer states no maximum, and no maximum is required.

**How we will check it works.** When the administrator has created two voting forms, both exist at the same time and each can be viewed on its own; the second form does not replace, hide or change the first.

**Design matter, not an open question.** The Customer does not constrain whether two voting forms accept ballots at the same moment, only that several exist at a time.

### CR-2 — Options, and a ballot for exactly one option

*The Customer's first statement, item 2 of 6, as refined by the Customer's decision of 30 November 2026 (journal entry 006, answer 3).*

**What the Customer said:**

> 每个表单都可以为对项投票

**What it means.** Each voting form presents its own options, and a voter casts a ballot on a voting form for an option that belongs to that form. A ballot names **exactly one** option. A ballot cannot name an option that does not belong to the form it is cast on; such a ballot is refused.

**A note on the wording.** The frozen text reads 对项, which is not a word in common use. The sentence is only meaningful with 选项 ("option"), and the archived record of the first attempt records the same sentence with 选项. It is read as "option". This reads an obvious typographical error; it does not change the Customer's meaning.

**How we will check it works.** (a) On a voting form with at least two options, a voter casts a ballot naming one of the form's options; the system accepts it, records it against that voting form and that option, and the number of recorded ballots on the form goes up by one. (b) A ballot that names an option belonging to a different voting form is refused and nothing is recorded. (c) A ballot that names more than one option is refused and nothing is recorded.

**What the Customer has decided.** Exactly one option per ballot (journal entry 006, answer 3).

**Design matter, not an open question.** The Customer does not say how many options a voting form must have; a form with one option is not forbidden, and no minimum is invented.

### CR-3 — Ballots are recorded

*The Customer's first statement, item 3 of 6, as protected by the Customer's decision of 30 November 2026 (journal entry 006, answer 4).*

**What the Customer said:**

> 选票需要记录

**What it means.** Every ballot the system accepts is recorded. The ballot itself is kept as a record on its voting form, not just added to a running total; the recorded ballots are what any count of a voting form is made from. An accepted ballot is not lost when the system stops and starts again. The record of a vote is protected: a voting form that holds recorded ballots can never be deleted, and its options cannot change once it has opened (CR-4).

**How we will check it works.** After a voter's ballot is accepted, the form's recorded ballots include it — the number of recorded ballots on the form is one more than before the ballot was cast — and the ballot is still recorded when the same form is looked at later, including after the system has been stopped and started again, and after the form has closed.

**What the Customer has decided.** A ballot is the record of a vote; a form holding ballots is never deleted and its options freeze when it opens (journal entry 006, answer 4).

**Design matter, not an open question.** The Customer does not ask for any operation that changes or removes an individual recorded ballot, and no such operation is required. The routes that could destroy the record — deleting the form or rewriting its options — are closed by CR-4.

### CR-4 — Administrator sign-in and management of voting forms

*The Customer's first statement, item 4 of 6, as refined by the Customer's decisions of 30 November 2026 (journal entry 006, answers 1 and 4).*

**What the Customer said:**

> 需要有管理员登陆界面 允许管理员对表单进行 CRUD 操作

**What it means.** The system lets an administrator sign in as administrator. An administrator can create a voting form, view a voting form, change a voting form and delete a voting form, subject to the Customer's protections:

1. A voting form that holds recorded ballots is **never deleted**.
2. A voting form **cannot be changed once it has closed** — including its countdown, so a closed form cannot be reopened for voting (CR-8, CR-9).
3. A voting form's **options cannot be changed once the form has opened**; they are free to change before the form opens.

A person who is not signed in as administrator cannot create, change or delete a voting form.

**How we will check it works.** (a) An administrator signs in as administrator and creates a voting form; the form exists and can be viewed. (b) The administrator changes the form while it has not closed — for example its countdown (CR-8) — and the change is shown on the form. (c) The administrator changes the form's options before the form opens; the change is shown. (d) The administrator deletes a voting form that holds no recorded ballots; the form no longer exists. (e) The administrator tries to delete a voting form that holds recorded ballots; the system refuses and every recorded ballot is still there. (f) The administrator tries to change a voting form after its closing time; the system refuses and the form does not change. (g) The administrator tries to change a voting form's options after it has opened; the system refuses and the options do not change. (h) A person who is not signed in as administrator tries to create, change or delete a voting form; the system refuses and no voting form changes.

**What the Customer has decided.** No deletion of a form holding ballots; no change to a form once closed; options freeze when the form opens (journal entry 006, answer 4); a closed form cannot be reopened for voting (journal entry 006, answer 1).

**Design matter, not an open question.** The Customer writes 登陆界面 ("sign-in interface"). What is required is that an administrator can sign in as administrator; whether that is a separate administrator-only sign-in or one sign-in that recognises administrators is a design proposal for the delivery team. The Customer does not say how the first administrator's identity is created, or whether there is one administrator or several; those are design and setup matters.

### CR-5 — A countdown on each voting form

*The Customer's first statement, item 5 of 6, as refined by the Customer's decision of 30 November 2026 (journal entry 005, D-COUNTDOWN).*

**What the Customer said:**

> 表单需要有倒计时功能

**What it means.** Each voting form has an opening time and a closing time. **Before the opening time**, the interface tells the voter that the form is not yet open for voting and shows no countdown. **While the form is open for voting**, it shows a countdown: the time remaining until the closing time, which changes as time passes rather than showing a fixed date or time. **At the closing time** the countdown reads zero and the system stops accepting ballots (CR-9). The administrator can change the countdown — that is, the closing time — until the form closes (CR-8), but a closed form cannot be reopened for voting (CR-9).

**How we will check it works.** (a) Before the opening time, the form says it is not yet open and shows no countdown value. (b) While the form is open, the countdown shown later is less than the countdown shown earlier by the time that passed between the two observations. (c) At the closing time the countdown reads zero and no ballot is accepted on the form (CR-9).

**What the Customer has decided.** One countdown with a single target, the closing time; before the opening time the interface states the phase and runs no timer (journal entry 005, D-COUNTDOWN). A closed form cannot be reopened for voting (journal entry 006, answer 1).

**Design matter, not an open question.** The Customer does not say how the opening time is set or changed; that is for the design to propose.

### CR-6 — One ballot per account on a voting form

*The Customer's first statement, item 6 of 6, as refined by the Customer's decisions of 30 November 2026 (journal entries 005 and 006).*

**What the Customer said:**

> 同一个用户不可以投两次（可以验证手机号等）

**What it means.** One account can cast at most one ballot on a given voting form: when an account that has already cast an accepted ballot on a form tries to cast another one, the system refuses and records no second ballot. The same account may still cast a ballot on each of the other voting forms. The Customer's decision makes the **account** the unit: a voter votes through an account, and each account has exactly one phone number (CR-12).

**What this does and does not guarantee.** It guarantees one ballot per account per voting form. It does **not** guarantee one person, one vote: a person who controls two phone numbers can hold two accounts and cast one ballot with each on the same voting form. That limitation is stated plainly in §4.2.

**How we will check it works.** (a) An account casts a ballot on a form; a second attempt from the same account on the same form is refused, and the number of recorded ballots on the form does not go up. (b) The same account casts a ballot on a different voting form; that ballot is accepted.

**What the Customer has decided.** One phone number, one account (journal entry 005, D-IDENTITY); the phone-number sign-in step is required before a ballot can be cast (journal entries 005, D-SMS, and 006, answer 2).

> **CR-7 — withdrawn, not a requirement.** The Customer's fifth statement of batch 2 withdraws the requirement that the interface be as simple as possible. It is recorded in full in §4.1, where the withdrawn requirement and the Customer's reason are kept rather than deleted. `CR-7` is not counted in M1 and has no acceptance criterion.

### CR-8 — The administrator can change a voting form's countdown

*The Customer's second statement, item 1 of 5, as refined by the Customer's decisions of 30 November 2026 (journal entries 005 and 006).*

**What the Customer said:**

> 倒计时允许网站管理员在表单上修改

**What it means.** The administrator can change the countdown on a voting form — that is, the time it counts down to, which is the form's closing time. The change takes effect on that form: the countdown shown on the form, and the moment it reaches zero, follow the administrator's change. The change is possible only while the form has not closed: a closed form cannot be changed and cannot be reopened for voting (CR-4, CR-9).

**How we will check it works.** (a) While a voting form has not closed, the administrator changes its countdown to a different remaining time; the form then shows the changed remaining time, and the form stops accepting ballots when the changed countdown reaches zero (CR-9). (b) After the form's closing time, the administrator tries to change its countdown; the system refuses, and the form still accepts no ballots.

**What the Customer has decided.** The countdown has a single target, the closing time (journal entry 005, D-COUNTDOWN); a form is not editable once it closes and cannot be reopened for voting (journal entry 006, answers 1 and 4).

**Design matter, not an open question.** The Customer does not ask for a record of countdown changes; nothing in the statement requires one.

### CR-9 — No ballots once the countdown reaches zero, and no reopening

*The Customer's second statement, item 2 of 5, as refined by the Customer's decision of 30 November 2026 (journal entry 006, answer 1).*

**What the Customer said:**

> 归零时不允许再投票

**What it means.** When a voting form's countdown reaches zero — its closing time — the system accepts no more ballots on that form. The refusal does not depend on the administrator doing anything else: at the closing time, a ballot is refused. Once the closing time has passed, the form cannot be reopened for voting: no later change to it can make it accept ballots again.

**How we will check it works.** (a) At the moment a voting form's countdown reaches zero, an attempt to cast a ballot on that form is refused and no ballot is recorded, without the administrator doing anything; attempts made after that moment are refused in the same way. (b) After the closing time, an attempt to make the form accept ballots again — by changing it or by any other action — does not succeed; the form accepts no ballots.

**What the Customer has decided.** No resumption: once the closing time has passed the form accepts no further ballot and cannot be reopened for voting (journal entry 006, answer 1).

**Design matter, not an open question.** How exactly the system decides "the moment" is for the design to propose.

### CR-10 — The phone-number step at sign-in, with simulated delivery

*The Customer's second statement, item 3 of 5, as refined by the Customer's decisions of 30 November 2026 (journal entries 005 and 006).*

**What the Customer said:**

> 手机验证功能做出来发短信的api你自己找一个按照他们的文档做一个test脚本等release时再使用付费api

**What it means.** The system includes a phone-number step at sign-in. When a voter signs in, a code is generated for the phone number of their account, handed to the delivery mechanism, and must be typed back in to complete sign-in; a wrong code does not complete sign-in. The Customer imposes these conditions on the delivery:

1. The service that would send the text messages is chosen by the delivery team; the Customer does not choose it.
2. The delivery team follows that service's own documentation.
3. A test script is produced that demonstrates delivery before release.
4. The paid service is used at release, and not before release.
5. **The project pays** for the paid delivery service at release (journal entry 006, answer 2).

Until release, no real message is sent to a phone. The delivery is simulated: the code is shown on the screen and recorded by the system, so the demonstration can continue without a real handset. **The phone is not verified.** The step confirms that the correct code was presented; it does not prove that the phone number belongs to the person signing in, and the system must not present or describe the phone as verified.

At release, real delivery is used, and a failed delivery is handled openly: it is an error the system reports, the event is recorded, and the administrator can re-issue the code. A delivery failure must never silently block a voter.

**How we will check it works.** (a) Signing in generates a code and shows it on the screen. (b) Sign-in completes only when the correct code is typed back in. (c) A wrong code does not complete sign-in. (d) A ballot can be cast only after sign-in is complete. (e) A test script demonstrates delivery against the chosen service's documentation before release. (f) At release, the paid service is used and the code is no longer shown on screen. (g) When delivery fails at release, the system reports an error, records the event, and the administrator can re-issue the code; the voter is not silently blocked.

**What the Customer has decided.** Delivery is simulated until release; the phone is not verified (journal entry 005, D-SMS). The project pays for real delivery; a failure is reported, recorded and can be re-issued; a failure never silently blocks a voter (journal entry 006, answer 2). The phone number is used only to deliver the sign-in code (journal entry 006, answer 7; CR-12).

### CR-11 — Live counts administrator-only; final count for signed-in accounts

*The Customer's second statement, item 4 of 5, as refined by the Customer's decision of 30 November 2026 (journal entry 006, answer 5).*

**What the Customer said:**

> 实时计票只允许管理员查看

**What it means.** The system counts ballots as they are recorded on a voting form — the live count is the current number of recorded ballots per option. While voting on a form is in progress, that live count is shown **only to the administrator**: no person other than the administrator can see it. Once voting on the form has stopped — its closing time has passed — the **final count** is shown to any signed-in account.

**How we will check it works.** (a) While a voting form is open and holds at least one recorded ballot, the administrator can see the form's live count. (b) While the form is open, a voter is not shown the live count and the system refuses to give it to them. (c) After the form's closing time, a signed-in voter can see the form's final count of recorded ballots. (d) A person who is not signed in cannot see the final count.

**What the Customer has decided.** Any signed-in account may see the final count once voting has stopped (journal entry 006, answer 5).

**Design matter, not an open question.** The Customer says 实时计票 ("real-time vote counting") and does not define whether the live count is per option or only a total; this document reads it, and the final count, as the per-option count of recorded ballots, because counting ballots for options is what the system does (CR-2).

### CR-12 — One phone number per account, and no other personal data beyond a name and the number

*Customer decisions, journal entries 005 (D-IDENTITY) and 006 (answers 2 and 7). This requirement was not in the original statement; the Customer added it as a decision.*

**The Customer's decisions, as recorded:** "One phone number, one account. A number belongs to exactly one account, and the system enforces it." (journal entry 005, D-IDENTITY.) "The number only, used only to deliver the sign-in code, shown masked in every interface. No other personal data beyond name and number." (journal entry 006, answer 7.)

**What it means.** A phone number and an account match each other one to one: each phone number belongs to exactly one account, and each account has exactly one phone number. When the administrator tries to give an account a phone number that already belongs to another account, the system refuses and no account changes. Accounts are created by an administrator; a voter does not create their own account. The only personal data the system holds about a voter is a **name** and that **phone number**. The phone number is used only to deliver the sign-in code, and every interface that shows it shows it **masked** — never the full number.

**What this does and does not guarantee.** It guarantees one account per phone number. It does **not** guarantee one account per person: a person who controls two phone numbers can hold two accounts, and — with CR-6 — cast one ballot with each on the same voting form. It also does not prove that the phone number belongs to the person the account names, because delivery is simulated (CR-10, §4.2).

**How we will check it works.** (a) A person creates an account with a name and a phone number; the account exists and that number belongs to it. (b) A second account is offered the same phone number; the system refuses and the second account does not get that number. (c) No account holds more than one phone number. (d) An inspection of the account record finds a name and one phone number and no other personal data. (e) Every interface that shows the phone number shows it masked; no interface shows the full number. (f) A check of every use the system makes of the phone number finds that it is used only to deliver the sign-in code.

**What the Customer has decided.** One phone number per account (journal entry 005, D-IDENTITY); the number only, used only for the sign-in code, masked in every interface, and no other personal data beyond a name and the number (journal entry 006, answer 7).

### CR-13 — A recorded ballot cannot be tied to the account that cast it

*Decision delegated by the Customer to the Customer's technical assistant, journal entry 005 (D-SECRECY).*

**Why this is here.** The Customer's statement requires one ballot per account (CR-6) and that ballots be recorded (CR-3). Enforcing the first is only possible if the system knows which accounts have voted, and that knowledge creates the risk that a ballot could be matched to the account that cast it. The Customer said plainly that they did not understand this trade-off and asked the Customer's technical assistant to decide it. This is that decision.

**The decision.** A recorded ballot must not be connectable to the account that cast it. The system may keep a separate record of which accounts have voted on which form — that is needed for CR-6 — but that record must not show which ballot an account cast. A recorded ballot carries the option chosen and the form it belongs to, and nothing that identifies or can be turned into the account: no account identifier, no phone number, no value computed from them.

**The reason, in one sentence a non-engineer can follow.** A voter's choice should not be recoverable from the system's records by whoever runs the system, and the one-ballot rule can still be enforced without keeping a link between the account and the ballot.

**What it costs the Customer.** Without a link between ballot and account, the system's stored records cannot refuse a second ballot on their own; the protection against a second ballot rests on the single step that records the ballot and marks the account as having voted. If that step is wrong, a second ballot could be accepted, so the delivery team must test the refusal directly (CR-6) and show the test. The alternative was to store on each ballot a value that can be matched to the account: that makes a duplicate ballot easier to refuse, but it lets someone with full access to the system's records work out how each account voted.

**What would make the decision be revisited.** If a second ballot from the same account is ever accepted in testing or at acceptance, the design chosen here is not protecting the one-ballot rule, and the alternative — a stored link between ballot and account — becomes necessary. The decision is to be recorded as a design decision (an ADR), with this alternative and reversal condition, before the design starts.

**How we will check it works.** A person inspecting the stored records of two accounts' ballots on the same voting form finds no value that identifies either account, and cannot work out which account cast which ballot; at the same time, the duplicate-ballot refusal required by CR-6 is shown by a test.

---

### CR-14 — The system is built on Node.js with the Express framework

*Batch 3, statement 1 of 2 — added by the Customer on 30 November 2026 (journal entry 013).* The
Customer's words:

> 为什么不用 express和nodejs是要求的

**Restatement.** The server is implemented on **Node.js** and uses **Express** as its HTTP framework. These
are not implementation preferences to be traded away: the Customer requires them.

**Acceptance criterion.** The delivered server runs on Node.js and declares Express as a runtime dependency;
the HTTP surface is served through Express, not through a hand-rolled framework beneath it; the system starts
with a documented command and answers every documented operation.

**Not decided here.** Which Express major version, and which middleware the design chooses. Those are design
questions, and they are answered in a decision record.

---

### CR-15 — The architecture is chosen deliberately, recorded, and enforceable

*Batch 3, statement 2 of 2 — added by the Customer on 30 November 2026, and corrected the same day
(journal entries 013 and 014).* The Customer's words:

> 你应该使用mvc等模型

…and then, on being asked whether a named pattern was required:

> 不mvc不是硬性要求 选用合理的方式

**Restatement.** The Customer does **not** mandate a named pattern. What is required is that the architecture
be **chosen for a reason, written down with the alternatives it rejected, and enforceable as a rule** rather
than left as a convention that decays.

**Acceptance criterion.** The delivered system has an architecture document that (a) names the separation it
uses, (b) states why that separation suits this problem, (c) records at least one rejected alternative with the
reason it lost, and (d) defines a boundary that can be **checked** — a layer that is not permitted to perform a
particular kind of work, with that prohibition testable rather than described.

**What this deliberately leaves to the design group.** Whether the separation is MVC, or MVC with an
application layer, or a hexagonal arrangement, or something else. The Customer has fixed the *quality bar*, not
the *pattern name*.

**Why this is a requirement at all.** Both failures in this project came from work that satisfied what was
written and missed what was wanted. A structure that is chosen and recorded is checkable; a structure that is
implied is not.

---

### CR-16 — A voter creates their own account

*Batch 4, statement 1 — added by the Customer on 1 December 2026 (`process/change-requests.md`, CR-D4).* The Customer's
words:

> 管理界面为什么需要创建voter account用户账户不应该用户自己创建吗
>
> 一个手机一个账户是允许的

**Restatement.** A voter can create their own account. `CR-12` is unchanged and still governs it: one phone number per
account, and no personal data beyond a name and that number. Self-registration was previously listed as out of scope;
**that item is withdrawn**, and this requirement replaces it.

**Acceptance criterion.** A person who is not signed in can create an account by supplying a name and a phone number, and
can then sign in to it. A phone number that already belongs to an account is refused with `phone_taken`, so one phone
number still yields exactly one account.

**The consequence, accepted knowingly.** The phone number is **not verified** (`CR-10`): the sign-in code proves the code
was typed correctly, not that the number belongs to the voter. Before this requirement, an administrator's effort was
the only bound on how many accounts existed. After it, **anyone can create any number of accounts by supplying any
number of phone numbers, and each account may cast one ballot per voting form.** `FR-18` is per *account* and `CR-6` says
so deliberately, so the single-ballot rule is unchanged — but the number of accounts is no longer bounded.

The Customer was told this and accepted it. **The risk is recorded rather than removed**, because a later reader must be
able to see it was raised before the decision. If it becomes unacceptable, the named reversal path is to require an
administrator to activate a newly created account before it can vote.

**Decided on the design side, 1 December 2026** (`ADR-012`, amendment): account creation becomes a **public operation**;
the administrator keeps the capability by using the same public operation and has no separate privileged route. Creating
an account does **not** sign the person in. See `ADR-012` for the rejected alternative and its reversal condition.

---

## 3. Actors

Two actors appear in the Customer's statement. No other actor is stated; the delivery team may not invent one.

| Actor | Who the Customer means | What the statement and decisions entitle them to do |
|---|---|---|
| **Administrator** | 网站管理员 / 管理员 — the site administrator | Sign in as administrator (CR-4); create, view, change and delete voting forms, within the protections on recorded ballots and closed or open forms (CR-4); change a voting form's countdown until it closes (CR-8); see live counts while a form is open (CR-11); see a form's final count after it closes (CR-11); **create accounts through the same public operation everyone else uses — the administrator has no separate power to create accounts (`CR-16`, `ADR-012`)** |
| **Voter** | The Customer's 用户 — the person who casts a ballot, through an account | **create their own account with a name and one phone number (`CR-16`)**; sign in to their account with the phone number and the sign-in code (CR-10, CR-12); see a voting form's options and countdown (CR-2, CR-5); cast one ballot for exactly one option on each voting form (CR-2, CR-6); not see a live count while a form is open (CR-11); see a form's final count once it has closed (CR-11) |

**No other actor.** The Customer's statement creates no auditor, no presiding officer, no observer and no audience for a live count. A use case or a design that needs one of these is a scope addition and needs the Customer's change request (`contract/02-contract-terms.md` §5). It is not a requirement merely because the delivery team finds it natural.

**Design matters, not open questions.** Whether the administrator signs in through a separate administrator-only sign-in or a shared sign-in that recognises administrators (CR-4); how the first administrator's identity is created; whether the administrator creates voter accounts through the client or by another route.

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

The Customer's decisions accept these limitations. They are stated as bluntly as the requirements, because a reader must not take the system to protect something it does not.

- **The phone is not verified.** The sign-in code is shown on the screen, not sent to a handset, until release. The system confirms that the correct code was typed back; it does **not** confirm that the voter owns, holds or has access to the phone number. Anyone who can see the screen can complete the step, and a phone number that belongs to someone else, or to no working phone, can still be entered on an account.
- **The system does not guarantee one person, one vote.** It guarantees one ballot per **account** per voting form (CR-6), and one account per phone number (CR-12). A person who controls two phone numbers can hold two accounts and cast one ballot with each on the same form. The system does not check identity documents and cannot tell that two accounts belong to the same person.
- **Real delivery is not shown before release.** The test script demonstrates delivery against the chosen service's documentation; the demonstration itself uses the simulated delivery. Real text-message delivery is exercised only at release (CR-10), where the project pays for it and a failed delivery is reported, recorded and can be re-issued (journal entry 006, answer 2).

These are not omissions the team chose; the Customer decided them. If the Customer later wants the stronger guarantees, that is a change request under the contract's change procedure.

### 4.3 The confirmed out-of-scope list

The Customer confirmed the proposed boundaries (journal entry 006, answer 6). The system is not required to provide:

| Boundary | What it means for the Customer |
|---|---|
| ~~**No self-registration**~~ | **Withdrawn on 1 December 2026** and replaced by `CR-16`: a voter creates their own account. The consequence is recorded under `CR-16` and is accepted by the Customer. |
| **No identity proofing** | The system cannot prove an account belongs to the person it names; one ballot is per account, not per person (§4.2). |
| **No mobile-specific layout** | The system makes no claim that it is designed for a particular screen size or device. |
| **No formal accessibility conformance claim** | The system may not say it conforms to an accessibility standard. **This exclusion is of a claim, not of a measurement — see below.** |
| **No tamper-evident record of events** | The system's record of events is not proof against someone with write access to the system changing it. |
| **No cryptographic verifiability** | No voter can cryptographically verify that the published count is correct; trust is placed in the system's operator. |
| **No paper-ballot path, presiding officer or auditor** | The system is the only route to a ballot, and no independent auditor exists. |
| **No account lifecycle** | No password change, reset, unlock, deletion or permission change for accounts. |
| **No multi-process or high-availability guarantee** | No claim that the system keeps working across processes, failures or load; no load or availability figure may be claimed. |
| **No multi-tenancy** | One installation serves one voting context. |
| **No localisation** | The interface is in English only. |
| **No operational hardening in the delivered code** | No security deployment work (for example transport security, rate limiting, monitoring or backups) is part of the delivered system. |

**The accessibility exception, stated explicitly.** Accessibility is **not** excluded from *measurement*. The project may not make a formal conformance claim — it may not say the interface "meets WCAG" or any other standard — but the design **must measure** which accessibility checks it does and does not meet, and **must report** the result, including the failures. The exclusion is of a claim, not of a measurement. This obligation is carried into the design's accessibility report, which is part of the UX artefact required by the charter.

**No other exclusion has been agreed.** Nothing outside the table above and §4.1 is out of scope. The Customer's statement does not require, and the Customer has not agreed to exclude, anything else; a scope addition needs a change request under the contract's change procedure.

---

## 5. Open questions

**None remain.** All eleven questions the Customer left open were answered before the specification was written, and are now folded into the requirements in §2. The document is frozen: a later change is a change request under `contract/02-contract-terms.md` §5, counted in M3. **M3 = 3** — `CR-14` and `CR-15` were added after a first specification existed (journal entry 013), and **`CR-16` was
added on 1 December 2026** after a round had already been delivered (customer feedback, `process/change-requests.md`).

For traceability, the eleven decisions and where they live:

| # | Question the Customer answered | Answer | Journal entry | Requirement |
|---|---|---|---|---|
| 1 | How the sign-in code reaches the voter | Simulated until release: shown on screen; the phone is not verified | 005, D-SMS | CR-10 |
| 2 | What "the same user" means; phone numbers and accounts | The account is the unit; one phone number, one account | 005, D-IDENTITY | CR-6, CR-12 |
| 3 | Ballot linkability | Delegated to the technical assistant; recorded ballots must not be linkable to the account | 005, D-SECRECY | CR-13 |
| 4 | What the countdown counts down to | One target: the closing time; before opening, the phase is stated and there is no timer | 005, D-COUNTDOWN | CR-5 |
| 5 | May voting resume after the closing time? | No; the closed form cannot be reopened for voting | 006, answer 1 | CR-4, CR-8, CR-9 |
| 6 | Who pays for real delivery at release; what if a message fails? | The project pays; failures are reported, recorded and can be re-issued; a failure must never silently block a voter | 006, answer 2 | CR-10 |
| 7 | One option or several per ballot? | Exactly one | 006, answer 3 | CR-2 |
| 8 | May a form holding ballots be changed or deleted? | Never deleted; not editable once closed; options freeze when it opens | 006, answer 4 | CR-3, CR-4, CR-8 |
| 9 | Who may see the final count after voting stops? | Any signed-in account | 006, answer 5 | CR-11 |
| 10 | Confirm the out-of-scope list | Confirmed, with accessibility excluded as a claim but not as a measurement | 006, answer 6 | §4.3 |
| 11 | What may be kept of voters' phone numbers? | The number only, used only for the sign-in code, masked in every interface; no other personal data beyond name and number | 006, answer 7 | CR-12 |

---

**End of the requirements of record.** This document is frozen. The Customer's decisions are recorded in the journal (entries 005 and 006) and folded into the requirements above. Nothing in this document is decided by the delivery team, the project manager or the Customer's assistant, except the one decision the Customer delegated (`CR-13`).

---

## The Customer's third statement, and what it cost

The two requirements above were added **after** a first specification had already been produced and a first
round had been built. They are therefore the first entries in this project's M3 count, which read **2** at that point.
rather than zero. That is not a technicality: the round was voided, the implementation and its documents were
withdrawn, and the specification is being produced again against the new constraints. The cost is recorded in
journal entry 013 because a process that can hide a rollback cannot be trusted with its own measurements.

The two requirements say nothing about *how* Express is used or *what shape* the MVC split takes. Both are
design questions. What the Customer has fixed is: Node.js, Express, and an architecture that is chosen, recorded,
and checkable. **No pattern is mandated** — a first version of `CR-15` named MVC and was corrected the same day
(journal entry 014).

---

## The fourth statement, and the risk it carries

`CR-16` was raised by the Customer after a prototype had been delivered and a round had been reviewed, which is why it is
the project's **third** change after the specification existed rather than its first.

It is the first requirement in this project to **remove** something from the agreed scope: `docs/01` §4.3 previously
said, in as many words, *"No self-registration — A voter cannot create an account; an administrator creates it."* That
item is withdrawn, and this document records the withdrawal rather than deleting it, because a scope that can lose an
item without a trace cannot be trusted with the items it keeps.

**The consequence is a risk the Customer accepted knowingly.** The phone number is not verified, so open registration
means the number of accounts stops being bounded by anything. That sentence is here, in the requirement itself, rather
than in a report nobody re-reads, because the moment it becomes unacceptable the reader needs to know it was raised
before the decision and not discovered after it.
