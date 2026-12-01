# 01 — Process journal

Append-only. One entry per decision or event worth citing in the paper. Never edited after the fact;
corrections are new entries.

**Entry format**

```
## NNN — <date> — <what happened>
Context / Decision / Evidence / Consequence
```

---

## 000 — 30 November 2026 — clean-slate restart

**Context.** The first attempt produced a working system with a client, 62 passing tests, four
engineering documents and nine screenshots. It was archived as tag `attempt-1-baseline` and then
deleted from the working tree, deliberately, along with all of its documentation.

**Decision.** Restart from an empty repository, keeping only the course materials, and run the
process properly from the requirements up. Reasons, in order of weight:

1. **The process was not real, and the paper depends on it being real.** An independent review
   established that the round records had been written after the fact: round 2's report cited tests
   that only appeared in round 3, and all three round reports were committed in one commit
   (`ea4cad8`) at the end. A paper comparing "SE discipline" with "wishing at an agent" cannot rest
   on a process that was reconstructed retroactively.
2. **The evidence was partly false.** Two screenshots cited as proof of the window editor and of
   live counting were byte-identical to an earlier screenshot; the walkthrough had never performed
   the actions it claimed to record. Found only because a UX review hashed the images.
3. **The project manager wrote most of the code himself.** The agents produced documents, not the
   system, so the "multi-agent" condition was not actually being tested.

**Evidence.** `process/02-lessons-from-attempt-1.md` records what the archive still contains and what
it can and cannot support.

**Consequence.** This charter is written before any code. The measurement plan is fixed before the
results exist. Every prompt and every agent log is committed as the work happens.

---

## 001 — 30 November 2026 — charter adopted

**Context.** A restart is only a process if the process is specified in advance.

**Decision.** Adopt `00-charter.md` v1.0: incremental development with a functional project
organisation, an artefact-based gate, a five-part traceability scheme, and the two-option rule for
architecturally significant decisions.

**Reason the two-option rule is in the charter rather than left to judgement.** Producing two
designs doubles the design cost, so it is only defensible where the decision is expensive to
reverse. Putting it in the charter also forces the decision to be made **before** seeing the two
options, which is the only way to avoid writing the second option as a straw man.

**Consequence.** The design group's first deliverable after the specification is a decision record
with two competing designs, not one design.

---

## 002 — 30 November 2026 — requirements received from the customer

**Context.** The customer stated the requirements for the voting system in their own words.

**Decision.** Take the customer's wording as the requirements of record. Do not "improve" it into a
design; the formulation stage belongs to the customer's technical assistant, and the customer
approves the result.

**Consequence.** `CR-1 … CR-n` are fixed from this entry onward. Any later change is a change
request recorded here, not a silent edit.

---

## 003 — 30 November 2026 — working agreement on the control condition

**Context.** The paper needs a comparison. Running the single-agent condition now would contaminate
the process record of the main build (the same agents would have seen the same requirements twice,
and the whole point is that the single-agent run has no process).

**Decision.** The control condition runs **last**, on a separate branch, from the same requirements,
with one agent and one request. Its prompt, its single response, and the result are recorded in
`04-control-experiment.md`.

**Consequence.** The main build must not consult any single-agent output, and the control run must
not be influenced by anything learned about how the build went.

---

## 004 — 30 November 2026 — charter amended: one design option, and the archive treated as reused knowledge

**Context.** Two changes to how the project runs, both requested by the customer before any code
exists.

**Decision 1 — one design option instead of two.** Charter v1.0 required two competing options for each
architecturally significant decision. The customer asked for a single option with an evaluation.

*What this costs.* Producing two options forced each to be justified against the other. With one, the
first idea can become the design by default. This is a real loss of rigour, accepted knowingly.

*What replaces it.* The alternatives section of every ADR becomes mandatory, and so does a **checkable
reversal condition**. The cost removed from writing a second design is spent on recording why the
others were rejected. Recorded in `00-charter.md` §8.

**Decision 2 — the archived first attempt is reused at the abstraction level.** The customer ruled
that the original code is not to be reused as code, but that the **knowledge** gained from it is
reused. In the course's own terms (Lecture 7, reuse levels, p.42):

> "The abstraction level — at this level, you don't reuse software directly but use knowledge of
> successful abstractions in the design of your software."

So the archive contributes design knowledge — what the data model must not do, which invariants are
load-bearing, which failure modes are real — and contributes **no** source code, no schema, and no
document text. `02-lessons-from-attempt-1.md` is the record of that reuse, and every claim in it is
cross-referenced to the archive tag `attempt-1-baseline` so it can be checked.

*Why this distinction matters for the paper.* It is the difference between "we started from scratch"
(which is false — we started from what we learned) and "we reused the code" (also false — nothing was
carried over). Abstraction-level reuse is exactly the middle position, and the course has a name for
it.

**Decision 3 — the customer's requirements are frozen as one input.** Both the process build and the
later single-agent control must receive byte-identical text. `docs/00-customer-statement.md` records
both batches verbatim and is never edited.

**Consequence.** No implementation code exists yet. The requirements are now allowed to come before
the design, and the design before the code.

---

## 005 — 30 November 2026 — the customer answers four open points, and the experiment starts

**Context.** The customer-side analysis identified 16 open points; 5 had already been decided. These
four decisions were outstanding and the design group could not start without them.

**DECISION D-SMS — delivery is simulated.** The one-time code is not sent to a real handset. The demo
transport shows the code on screen and records it in the audit trail; a paid provider API is used only
at release, as stated in CR-10.

*Consequence, recorded rather than hidden.* The phone factor is **demonstrated, not assured**. Anyone
who can see the screen can complete the second step. The requirements must say this, and the system
must not claim the second factor is verified when the transport is simulated.

**DECISION D-IDENTITY — one phone number, one account.** A number belongs to exactly one account, and
the system enforces it.

*Consequence.* "One person, one vote" is still not guaranteed: a person holding two phone numbers can
hold two accounts. Because account creation is an administrative act, the guarantee is
**one account per number**, not one account per person. This is the honest statement and the tests must
demonstrate exactly that, no more.

**DECISION D-SECRECY — delegated to the customer's technical assistant.** The customer stated that they
do not understand the ballot-linkability trade-off and asked the technical assistant to decide it.

*Consequence, and this is the important part.* The decision moves to `ca`, **with the obligation to
record it in plain language and to name what it costs**. A delegated decision is still a decision: it
must appear in an ADR with the alternative, the reason, and what would reverse it. Delegation is not
permission to leave it implicit.

**DECISION D-COUNTDOWN — a single target: the closing time.** The countdown counts down to
`closes_at`, full stop. Not two phases.

*Consequence.* Before the form opens there is nothing to count down to, so the interface states the
phase ("not yet open") instead of running a timer. The earlier two-phase design is withdrawn. This
removes an ambiguity the customer never asked for, and it makes the client and the server agree more
simply: one number, one boundary.

**What starts now.** The requirements are formalised by `ca` with these four decisions folded in, then
shown to the customer before they are frozen. The design group does not start until the customer has
seen them.

**Measured impact.** M3 (requirements changed after first specification) will record these as
clarifications supplied **before** the first specification, not as later changes — the distinction
matters, because a change after the documents exist costs rework and one before them does not.

---

## 006 — 30 November 2026 — the last seven questions answered, and the requirements frozen

**Context.** Entry 005 settled four points. Twelve requirements remained with seven open questions,
all marked `CUSTOMER TO DECIDE`. The customer reviewed the recommended defaults and approved all
seven without amendment.

**DECISION — the seven, as approved**

| # | Question | Answer |
|---|---|---|
| 1 | May voting resume after the closing time? | **No.** Once the closing time has passed the form accepts no further ballot and cannot be reopened for voting. |
| 2 | Who pays for real delivery at release, and what if a message cannot reach a voter? | The project pays. A failed delivery is an error the system reports and the administrator can resolve by re-issuing; every such event is recorded. A delivery failure must never silently block a voter. |
| 3 | One option or several per ballot? | **Exactly one.** |
| 4 | May a form that already holds ballots be changed or deleted? | **Not deleted.** Not editable once it closes. Its options freeze when it opens. A ballot is the record of a vote; deleting the form would destroy it. |
| 5 | Who may see the final count after voting has stopped? | **Any signed-in user.** |
| 6 | Confirm the out-of-scope list | **Confirmed**, with one deliberate exception: accessibility is **not** excluded from measurement. No formal conformance claim is made, but the design measures and reports what it does and does not meet. |
| 7 | What may be kept of voters' phone numbers? | **The number only**, used only to deliver the sign-in code. Interfaces show it masked. No other personal data beyond name and number. |

**Decision 6 is the one worth noting.** The easy move would have been to exclude accessibility along
with everything else. It is excluded as a *claim*, not as a *measurement*: the project may not say
"WCAG compliant" without evidence, and it may not say "accessibility out of scope" to avoid looking.
That distinction is in the requirements, not just in this journal.

**Requirements are now FROZEN.** `docs/01-requirements.md` is the requirements of record. Any later
change is a change request under the contract's change procedure and is counted in M3.

**Consequence for the gate.** M3 (requirements changed after the first specification) currently reads
**zero**, and that is a meaningful zero: all eleven customer decisions were made *before* the
specification exists, so no document has to be rewritten. The previous attempt did it the other way
round, and its gap analysis had to justify work already done instead of directing work not started.

**Next.** The contract record is aligned to these decisions, then the design group starts.

---

## 007 — 30 November 2026 — the contract model confirmed, and every procedural window set

**Context.** The contract record had one undecided term — which contract model applies — and nine
unfilled procedural windows. A contract full of `[[…]]` cannot be signed, and an unsigned contract
means the scope has never been agreed.

**DECISION — the contract model is specification-based, fixed scope.** The alternative, a time-boxed
incremental engagement, was rejected because the deadline is fixed at 8 December 2026 and a
time-boxed model guarantees only "an increment at a time". With eight days left, the customer needs a
scope ceiling, not an open-ended engagement.

The honest consequence is recorded in `contract/02` §2: a fixed-scope contract *precludes interleaving
specification and development* (Lecture 3, p.48), which is why the project's incremental behaviour is
confined to **implementation rounds** — the specification is settled once, before design, and it is not
re-opened mid-build except through the change procedure.

**DECISION — the change procedure is clarified, not narrowed.** Added to §5.6:

> "An accepted round does not close the scope. The Customer may propose a change at any time, including
> after acceptance of the first round. What acceptance protects is the evidence already produced, not the
> customer's ability to ask for something different in later work."

This was added because §5.6's "no retroactive changes" could be misread as "the scope locks at first
acceptance". It does not. The customer may always propose; the procedure prices and records the change;
only the *evidence already produced* is protected from being rewritten.

**DECISION — the procedural windows.** Eight days leaves no room for slow bureaucracy, so every window
is short and equal in both directions:

| Window | Value | Why this value |
|---|---|---|
| Change assessment | same working day | a change unassessed for a day is a day of the deadline gone |
| Round report to the customer | same working day after the gate | the customer cannot accept what they have not seen |
| Acceptance decision | 24 hours | short enough to keep the rounds moving, long enough to read |
| Defect response | 24 hours | a defect found late is expensive; a day is the most we can afford |
| Notice period before termination | 24 hours | termination at eight days out is a decision, not a negotiation |
| Signature date | 30 November 2026 | the day the terms are agreed, not the day the work ends |

**What is deliberately not symmetrical.** The windows bind the delivery team as tightly as the
customer. That is not generosity; it is the only way a 24-hour customer window is fair — the team
cannot ask the customer to answer in a day while taking three days to present the evidence.

**Measured impact.** None yet on M3: this is a contract term being settled, not a requirement changing.

---

## 008 — 30 November 2026 — contract final, and three cross-document contradictions closed

**Context.** The requirements and contract are final: zero placeholders in `contract/` and `docs/`, the
contract model settled, every procedural window filled. The requirements agent reported three
contradictions between documents rather than editing through them — the right behaviour, and the reason
they are recorded here.

**FIXED — F-8, the charter contradicted a frozen decision.** Charter §4 still required the UX gate item
to "state conformance against a named standard". Journal entry 006 decided the opposite: accessibility is
excluded as a **claim**, not as a **measurement**. The charter now requires the UX design to *measure*
and report what it does and does not meet, and forbids a conformance claim without evidence.

**FIXED — F-9, a stale metric description.** M5 still described the withdrawn two-option rule. It now
measures whether the amended single-option rule was applied: a rejected alternative plus a checkable
reversal condition.

**FIXED — F-10, a real conflict of precedence.** The contract ranked itself above the customer's frozen
statement; the requirements document said the statement and the journal govern. Both were wrong in the
same way: they tried to order documents linearly.

The resolution is not a ranking but a **split of authority by subject**:

| Question | Governed by |
|---|---|
| what the Customer asked for | the frozen statement — evidence, never edited |
| what counts as done | the requirements of record, which express the statement plus every journaled decision |
| how work is accepted, changed and bounded | the contract |
| what the documents say happened | the reports — records, never sources of obligation |

**The identical paragraph is now in both documents**, so they cannot drift apart again. If they
disagree in future, the disagreement is a defect recorded in the journal and resolved at a gate — not a
rule to apply.

**Why this matters more than it looks.** A contract that outranks the customer's own words would let the
delivery team satisfy the letter of an agreement while missing what was asked for. That is precisely the
failure the archived attempt displayed: work that answered questions nobody had asked, justified after
the fact by a gap analysis.

---

## 009 — 30 November 2026 — the specification is delivered, and three rulings on what it exposed

**Context.** `docs/02-specification.md` (36 functional requirements, 5 non-functional, 13 use cases,
35 of 36 functional requirements carrying a test id) and `docs/03-use-cases.md` are delivered. The design
group reported rather than papered over five requirements it believes are not testable as stated, ten
ambiguities, and three cross-document defects. That is the correct behaviour and it is recorded.

**FIXED — X-3, the design prompt contradicted the charter.** `process/prompts/dg-design.md` still ordered
two competing design options, while charter §8 had been amended to one option with recorded alternatives
(journal entry 004). Left alone, the next step would have followed the superseded rule. The prompt now
states the amended rule, and the last stale instruction in it is gone.

**FIXED — X-1 and X-2, the charter named files that do not exist.** Its artefact table pointed at
`docs/02-…`, `docs/03-…`, `docs/04-ux.md` and `docs/05-…`, while the files actually delivered are
`02-specification`, `03-use-cases`, and — from the design group — `04-architecture`, `05-data-model`,
`06-ux-design`, `07-modules`, `08-api`. The table now names them. This is the same class of defect as
F-1: a document referring to something that is not there, invisible until someone follows the link.

**RULED — G-1, how a voter identifies their account at sign-in.** The requirements never say. CR-10 keys
the code to the account's phone number; CR-12 says the number is used "only to deliver the sign-in code",
which read strictly would forbid using it as the identifier. The design group called this blocking and
correctly refused to invent an answer.

**Ruling: the voter signs in by typing the phone number on their account.** Reasons:
- it is the only identifier the system already holds, so no new personal data is added, which is what
  CR-12 constrains;
- a separately issued account reference would be additional stored data, and a name is not unique;
- CR-12's restriction is about what the number may be used *for elsewhere*, not about the sign-in step
  itself: the sign-in step is exactly the delivery of the code.

This is recorded as a **team proposal within the contract's proposal list** (the shape of sign-in), not
as a requirement change, and it is therefore the customer's to refuse at a gate without going through
the change procedure.

**RULED — G-2, the strength of CR-13.** The specification adopted the strict reading: neither the stored
values nor their order or timing may correlate the who-voted record with the recorded ballots. The strict
reading is accepted, because the inexpensive alternative is a design that "usually" does not link, which
is not what the customer was told. The CR-13 decision record must state how order and timing are kept
from correlating, and must carry a test.

**NOT RULED, and deliberately so.** G-3 to G-11 are design matters that belong to the design group, not
to the customer: what the interface shows after closing, who is told about a delivery failure, whether the
countdown refreshes without a reload, unconstrained closing-time values, zero-option forms, whether an
administrator may also be a voter, live counts requested before opening, and fixed timestamps before
opening. They are recorded in the specification §7.3 and the design group answers them in the ADRs.

---

## 010 — 30 November 2026 — seven escalations from the design group answered, and a gate rule fixed

**Context.** The design group delivered 12 decision records, the architecture and the data model, and
reported nine tensions between the specification and the design plus seven interpretations it believed
belonged above it. It also found that **the charter's own gate contradicted the amended charter**: §4's A3
row still required a decision record with *two* options, while §8 had been amended to one option with
recorded alternatives. A gate run against that row would have **failed a compliant design**.

**FIXED — the gate rule.** A3 now reads: one chosen option, at least one named rejected alternative, a
named trade-off, an accepted risk, and a checkable reversal condition. The contradiction was created by
amending §8 and not §4; the design group caught it by reading the gate it was being measured against.

**FIXED — the ADR template now says where the records go.** The template sits in `process/decisions/`
while the records sit in `decisions/`. That is defensible — the process owns the template, the design owns
the artefacts — but it has to be written down or the next agent looks in the wrong directory.

**RULED — the seven escalations.** Each is a decision the design group correctly refused to make alone.

| # | Question | Ruling |
|---|---|---|
| **1** | Does FR-34's "used only to deliver the code" accept the journal-009 reading, where the phone number is also the sign-in identifier? | **Accepted.** The number identifies the account *within the sign-in step*; FR-34 constrains what the number may be used for elsewhere. Without this, voter sign-in has no identification route at all, which would make the system unusable. Recorded as the acceptance reading of FR-34. |
| **2** | Is exact-text phone matching acceptable, or does it need a normalisation rule? | **Exact text stands for this increment.** Normalisation invents a format rule the customer never gave, and a format rule is customer-visible scope. It is recorded as a known brittleness (T-7) and is an obvious change request if the customer wants it. |
| **3** | Are the transport-level input error and the form-selection list plumbing or new visible capability? | **Plumbing.** Neither adds a capability the customer did not ask for: one reports malformed input, the other is how a voter reaches a form. Both are recorded as design, not scope. |
| **4** | How is "equals" in FR-16 judged? | **At the server's sample instant.** The displayed countdown is a rendering of that sample; the display may lag by a tick and that is not a violation. |
| **5** | Does AC-23.2 require the literal phone number in the delivery record, or is a resolvable account reference enough? | **A resolvable account reference is enough**, and is preferable: storing a second copy of the number would breach FR-32's minimality. |
| **6** | Is a form that never opens — possible when an administrator sets an unconstrained closing value — acceptable? | **Acceptable, and no extra rule.** The administrator has the control; inventing a refusal the requirements do not contain would be the design group legislating. It is recorded as an accepted operational risk. |
| **7** | Which charter rule governs the A3 gate — amended §8 or the stale §4 row? | **Amended §8.** §4 is corrected as above. |

**On the nine specification-versus-design tensions (XD-1…XD-9):** they are accepted as recorded in
`docs/04-architecture.md` §12, on the reasoning above. None of them makes a requirement of record
unsatisfiable, and two evidence limits — FR-34 inspection-only, and the real-handset leg of FR-26 at
release — are inherited from the specification rather than introduced by the design.

**What this round demonstrates for the paper.** The design group was asked to be measured against a gate
that had become wrong, and it said so rather than failing silently or quietly ignoring the row. A gate that
contradicts the rule it enforces is not a safety mechanism; it is a way to fail correct work. The
correction came from the agent under review, which is the behaviour a review process is supposed to
produce.

---

## 011 — 30 November 2026 — the server increment is delivered, and two interface gaps are escalated rather than invented

**Context.** The server increment is complete: 37 modules across four layers, 15 endpoints, one process, and
**zero runtime dependencies** — even the one permitted dependency was not needed, because `node:http` covers
the route surface. Every arrangement the verification design required (C-1 … C-20) is answered in
`docs/07-modules.md` §9, including the ones that matter most: a controllable clock, a pausable transaction
boundary with ordered release, three delivery adapters, a recording transport, and store inspection.

**What the implementer did that is worth recording.** It reported two interface gaps rather than inventing
answers: the client needs an operation to read its own current sign-in state (UX D-15), and a way to fetch the
pending simulated code after a re-issue (UX D-12). Neither exists in the architecture's surface. Both are
escalated. An implementer that quietly added an endpoint would have made the client look finished and the
architecture a lie.

**FIXED — M9 drift, found by the implementer.** `docs/09-verification.md` §9.2 recorded "implementation files
under src/ = 0", a design-time snapshot that the implementation made false. The gate requires M9 = 0, so the
line is marked stale **with the reason** rather than silently overwritten: a document that is edited to match
reality without recording that it was wrong has lost the evidence that it was ever wrong.

**A finding that improves the privacy claim.** The data model asserted that no cast order is stored. The
implementer made the two privacy-sensitive records `WITHOUT ROWID`, so the database engine adds no implicit
row ordinal — an implicit identifier would have been a cast-order sequence and would have failed CR-13's
strict reading. The claim is now true at the physical layer, not only at the logical one.

**A deviation, declared.** The verification design's C-10 asked for an in-memory store per test; that
conflicts with C-8 (inspect the same file) and C-11 (two paused transactions) under `node:sqlite`. The
implementer used a unique temporary file per test, which C-10 explicitly allows, and recorded it. That is the
right handling of a constraint that contradicts itself: comply with the intent, record the deviation.

**Escalated to the design group, not decided here.** The two client interface gaps. The design group owns the
interface surface; the project manager does not add endpoints to make a round look complete.

---

## 012 — 30 November 2026 — the two design conflicts the implementation found, ruled and closed

**Context.** The implementer refused to invent answers to four places where the UX design was silent or
wrong, and asked instead. Two of them were genuine contradictions between two accepted documents. Both
are closed here, before the prototype goes to the Group Leader, because a prototype delivered with two
open contradictions is not a prototype — it is a question.

**RULED — the masked-phone glyph: the server's, not the design's.**

The UX design specified `•` and said the application computes the mask; the delivered application
returns `*`. Both documents are internally consistent and they disagree with each other.

The ruling is that **the glyph belongs to the layer that produces the value**. ADR-5 already says
presentation must not re-mask a value it receives, and that rule exists so that a phone number is
formatted in exactly one place. A presentation layer that reformats `*` into `•` would be re-masking by
another name.

Consequence: `docs/06-ux-design.md` is corrected to the delivered glyph, and its three examples are
updated. **No code changes.** The alternative — changing the application to emit `•` — was rejected
because it would put a decorative choice in the layer that also decides what may leave the process.

*Recorded because it is the small version of a large question:* when a design document and the code
disagree about something cosmetic, the correct answer is not automatically "change the code to match the
document". It is "work out which layer owns the fact".

**RULED — the zero countdown: two different moments, both correct.**

The verification design's constraint C-16 forbids omitting the zero state at the closing instant. The UX
design says the closed state carries no countdown value. Read as one statement they contradict; read as
two moments they do not.

| Moment | What the screen shows | Why |
|---|---|---|
| a page **already open** when the closing instant arrives | `00:00:00`, then the closed state | the number must not jump from `00:00:01` to nothing; that reads as a broken page |
| a page **loaded** at or after the closing instant | the closed state directly, no countdown | there is nothing left to count down, and rendering a timer that is already over is noise |

Both documents now say this, and the delivered client already behaves this way. Neither constraint gives
way; the distinction was simply missing.

**The remaining two escalations are not contradictions and are closed as design matters:** the UX design
names messages by code only and the client adds stable message ids (the verification design needs them, and
the ids are an implementation detail, not a new requirement); and the UX design's assumption that the
server renders some pages is superseded by ADR-13, which rejected a server-rendered shell — the client
routes are served 200 and the not-found content is rendered in place. Both are recorded in the module
documentation rather than in this journal's decisions list.

**Why this entry matters for the round.** A prototype is handed to the Group Leader to be judged. It
cannot be judged while two of its own specifications disagree, because the Group Leader would be judging
which document wins rather than whether the system works.

---

## 013 — 30 November 2026 — round 1 voided, and two platform requirements added

**Context.** The Customer reviewed the first round and rejected its foundation, not its execution: the system
had been built on Node.js without Express, and without an MVC separation. The Customer then stated that
**Node.js and Express are requirements**, and that the implementation must follow **MVC**.

**DECISION — round 1 is void.** The implementation, the tests, the architecture, the data model, the UX
design, the module documentation, the interface reference, the verification design, the fourteen decision
records, the browser evidence, the review brief and the round report are all withdrawn from the working tree.
They are archived as tag `round-1-void`.

The code was not defective: 138 automated tests passed and nine screens had been captured from a real
browser. It was withdrawn because **it was not the system the Customer asked for**. That distinction matters
for the paper: a round can pass every check the team set itself and still be the wrong build, because the
checks were written against the wrong constraints.

**Why this is the expensive kind of discovery.** The two constraints are not subtle, and they are not late
information: the Customer had to state them because nothing in the process ask the right question at the
right time. The requirements document recorded what the system must *do*; it never recorded what platform
the system must *run on*. That is the third element of a requirement and it was missing.

**DECISION — two requirements added, `CR-14` and `CR-15`.**

| ID | Requirement | Acceptance criterion |
|---|---|---|
| `CR-14` | built on **Node.js** with the **Express** framework | Express declared and used for the HTTP surface; every documented operation answered |
| `CR-15` | **MVC** separation, visible in the code and enforceable as a rule | a controller holds no data-access statement of its own; a view holds no business rule of its own; the check is evidence, not a directory listing |

**M3 is now 2, and it was 0.** These are the first requirements in this project to change **after** a
specification existed, and the count is honest rather than flattering: the previous zero was a property of
how early the decisions were made, not of how carefully the scope was bounded. A scope can be complete about
behaviour and silent about platform.

**DECISION — the specification is produced again.** `docs/02-specification.md` was written under the old
constraints and is withdrawn with the round. `docs/03-use-cases.md` is retained for now because use cases
describe behaviour and the behaviour has not changed by one user-visible act — they are marked for
revalidation against the new specification rather than assumed still correct.

**What survives, and why.** The process record survives: the charter, the journal, the lessons from the
archived first attempt, the measurement plan, the control-experiment design, the parallelism analysis, the
role prompts and the agent logs. Those describe **how the team works**, and nothing about the platform
changes how a requirement is traced to a test.

**Consequence for the paper.** This is the second time the same failure class has appeared in this project:
work that satisfied the letter of what was written and missed what was wanted. The first attempt built before
the requirements existed; this round built something the requirements permitted and the Customer did not
want. Both are recorded, and neither is explained away.

---

## 014 — 30 November 2026 — the architecture requirement corrected, and the design phase now has a floor of three iterations

**Context.** Two corrections to entry 013, both from the Customer, both worth recording because a journal that
shows only settled decisions is a journal nobody should trust.

**CORRECTED — `CR-15` no longer mandates MVC.** Entry 013 recorded the architecture requirement as "the
implementation follows MVC". The Customer clarified that MVC is **not** a hard requirement: a **reasonable
approach, chosen deliberately**, is what is wanted.

The requirement now says the architecture must be:
1. **chosen for a reason** — naming the separation it uses and why it suits this problem;
2. **recorded with the alternative it rejected**, and why that alternative lost;
3. **enforceable as a rule** — a boundary that can be checked, not a convention that decays.

The pattern name is left to the design group. What the Customer fixed is the quality bar, not the vocabulary.

**Why the correction matters more than the wording.** Entry 013's version would have made a *pattern name* an
acceptance criterion, which is the same class of mistake as the round that was voided: measuring the letter of
the instruction instead of the property it was trying to buy. A mandated pattern can be satisfied by a
directory layout; a chosen-and-checkable structure cannot.

`CR-14` is unchanged: **Node.js and Express are requirements**, not preferences.

**DECISION — the design phase has a floor of three iterations.** The Customer requires the design phase to
iterate at least three times, and requires that this appear in the process diagram.

This is recorded as a **process requirement**, not a schedule preference, and it has a consequence for how the
design group is asked to work: a first design submission is **not** expected to be the design. The floor exists
because the previous round produced a single design pass and the architecture was wrong in a way nobody
challenged — the design was accepted because it was finished, not because it had survived anything.

What each iteration must do differently, stated now so that the three passes cannot be the same pass repeated:

| Iteration | What it must produce | What sends it forward |
|---|---|---|
| **1** | a structural proposal: the separation, the boundaries, the invariants | it must name at least one alternative it rejected |
| **2** | the proposal taken apart: what breaks, what the alternatives would have cost, which boundary is untestable | it must find at least one thing wrong with iteration 1 |
| **3** | the settled architecture and the decision records, with the boundaries expressed as checks | it must be able to answer "how would you know if someone broke this boundary?" |

An iteration that produces no criticism of the previous one has not iterated; it has re-typed.

**M3 remains 2** — this entry corrects a requirement's wording and adds a process rule, and neither changes the
behaviour the system must exhibit.

---

## 015 — 30 November 2026 — the design phase begins, and pass 1 is opened with a reset

**Context.** The requirements are v4, the specification is v2.0, and the design prompt has been corrected to carry
the fixed platform, the `CR-15` obligation and the three-iteration floor. The design phase can start.

**DECISION — the previous design is explicitly declared dead to the design group.** The agent that produced the
voided architecture has a memory of it, and a memory is a risk: it will reproduce its earlier structure out of
momentum unless told plainly not to. The brief therefore opens by stating that the earlier documents no longer
exist, that they are not to be reproduced, and why the round was voided — the platform was wrong, not the detail.
That last clause matters: "the detail was wrong" would invite a rewrite of the same shape; "the platform was wrong"
invites a fresh decision.

**DECISION — pass 1 is scoped to a proposal, not an architecture.** It produces one file,
`docs/04-architecture-pass1.md`, with six required parts: the separation, why it suits *this* problem argued from
the 36 functional requirements rather than from general practice, where each invariant is enforced, at least one
rejected alternative at real depth, the boundary it intends to make checkable with a proposal for what would make
the check fail, and **the three weakest points in its own proposal**.

The last part is the mechanism that makes the three-iteration floor real rather than ceremonial: pass 1 is asked to
hand pass 2 its own weaknesses. A pass that produces no criticism has not iterated, and the design group is now
responsible for producing the first criticism itself.

**What pass 1 may not close without.** A named rejected alternative with a specific reason. A rejection reason that
would apply to the accepted proposal too is not a reason, and the gate will read it that way.

**The boundary must be able to fail.** The specification's `C-4` requires the boundary check to have a recorded
negative run — an occasion where the boundary was broken deliberately and the check caught it. Pass 1 states what
that check would do and what would make it fail; pass 3 has to make it real.

**M3 stays 2.** Starting the design phase changes no requirement.

---

## 016 — 30 November 2026 — the Customer delegates the three design iterations to the delivery team

**Context.** The design phase has three passes. The Customer has stated that they will not participate in them:
the pass 1 proposal, the pass 2 criticism and the pass 3 settlement are the team's to run, and the Customer will
see the settled design.

**What that means, and what it must not mean.**

It is a **delegation of the iteration**, not a delegation of the acceptance. The Customer still accepts or rejects a
round; what they have given up is the right to be consulted between the passes. That is a reasonable division: the
three passes are engineering work, and a Customer asked to judge three successive architectures would be judging
engineering judgement rather than what they came for.

It must **not** mean that the passes become softer because nobody outside is watching. The opposite: with the
Customer absent from the loop, the only remaining check on pass 1 is pass 2, and the only check on pass 2 is pass 3.
So the team has to supply what the Customer would otherwise have supplied — a reason to disagree.

**Measures adopted in place of Customer participation.** "Use every means" is the Customer's instruction, and it is
taken literally:

1. **Pass 2 is performed by an agent that did not write pass 1.** A person asked to find the flaws in their own
   proposal finds the flaws they already know about. An independent critic with no memory of the argument has no
   such loyalty — and the requirement that pass 2 find at least one genuine fault is only meaningful if the finder
   had nothing invested in pass 1.
2. **The proposer answers every criticism in writing**, and may refuse one only by saying why the criticism does not
   apply. A silent refusal is not allowed.
3. **Pass 3 must survive the boundary check failing on purpose.** The specification's `C-4` already requires a
   recorded negative run; the design phase will not close without it.
4. **The project manager gates each pass** against the specification's own obligations rather than against taste.

**Recorded because the paper is about exactly this.** The interesting question in a multi-agent build is not whether
agents can produce work; it is whether a process can make them disagree productively with nobody human in the room.
This delegation is the cleanest test of it the project will get.

---

## 017 — 30 November 2026 — the design phase closes: three passes, and the third one settled

**Context.** The Customer delegated the three design passes to the delivery team (entry 016). They are done.

**What the three passes produced, and what each pass is evidence of.**

| Pass | Done by | Produced | What it is evidence of |
|---|---|---|---|
| **1** | `dg-design` | a structural proposal, one rejected alternative at depth, and **three weaknesses it named against itself** | that the proposer will criticise its own work rather than defend it |
| **2** | `design-critic`, then `dg-design` | 11 findings (3 blocking) from an agent that did not write pass 1, then a revised proposal answering all eleven: **10 accepted, 1 accepted in part, 0 silently refused** | that an independent critic with nothing invested finds what the proposer missed — all three self-declared weaknesses were judged under-called |
| **3** | `dg-design` | the settled architecture, the data model, **12 decision records**, and `TST-37`/`TST-38` defined with their failure modes | that the settlement answers the weaknesses it inherited rather than deferring them |

**The change that justified the whole exercise.** Pass 1 placed the single-ballot guard's enforcement point at a
unique constraint, but its cast path pre-read the record and returned `already_voted` first — so on a serialised
store the constraint could never be the deciding step, and the test arrangement manufactured the only interleaving in
which it could act. The critic called this blocking and said it would stake its credibility on it. Pass 2 removed the
pre-read, made the insert's uniqueness rejection the deciding step, and consequently **withdrew the test-only
transaction seam entirely**: the removal diagnostic is now "drop the constraint, re-run, observe a second recorded
ballot", which fails for the right reason. Without three passes this would have shipped as a guard that was
described rather than enforced.

**The settlement, in numbers.** 12 decision records, each with a named rejected alternative, a trade-off, a
plain-language accepted risk and a checkable reversal condition. The architecture enforces all 36 functional
requirements and all 5 non-functional requirements in one table naming the deciding place and the second line for
each. `TST-37` and `TST-38` are specified with what makes each fail and with the negative runs the gate requires.

**One limitation needs the Customer, and it is stated rather than absorbed.** `T-2`: the record surface genuinely
satisfies the strict unlinkability reading — no value, no order column, no exposed row identifier, and `WITHOUT
ROWID` tables keyed by a random nonce and by (form, account) — but **raw database-file internals** (page allocation,
the rollback journal during a transaction, file metadata) could still reveal that a ballot row and a who-voted row
were written together. That is a machine-level gap, not a record-level one. It is recorded as an accepted limitation
with its consequence in plain language, and `ADR-004` carries the reversal condition: if the Customer will not accept
it, the storage representation changes. **This is the one remaining requirement-level question, and it is the
Customer's, not the team's.**

**What the design phase did not do, by design.** `TST-37` and `TST-38` are **specified, not implemented**. They are
the verification group's next work, and `C-4` is satisfied only when their recorded failing runs exist. A boundary
check that has never been observed to fail is a sentence with a filename.

**M3 stays 2.** The design phase changed no requirement.

---

## 018 — 30 November 2026 — a fourth iteration, on artefacts the design group did not write

**Context.** The design phase was closed after three passes. It then became clear that the phase had produced
**reasoning** but not the **models** a contract is signed against: no context model, no use case diagram, no
sequence diagrams, no class model, no state machine, no activity model, and no consolidated system or software
specification. Those were produced afterwards, by the project manager, in one sitting.

**DECISION — the artefacts go back to the design group for a fourth iteration.** They are mine, and that is the
reason. An artefact written by the person who will present it, and never reviewed by the group that owns the
design, has exactly the weakness every earlier round had: it was accepted because it was finished.

**Why this is not a breach of the three-pass floor.** The floor governs how a *design* is settled. This is a
different object — the *description* of a settled design — and it arrived after the settlement rather than
replacing it. Applying the same rule to it is not extra process; it is the same rule applied to a second kind of
artefact that had escaped it.

**The brief is explicitly hostile.** The design group is told the artefacts are a first draft by someone else,
told not to polish, and told that **a clean report is a suspicious report** — these were written in one sitting,
so a review that finds nothing has not read them. It is also told to fix what it finds rather than to send back a
list, because a review that ends in a list has moved the work rather than done it.

**One expectation is recorded in advance.** The figures break one of the project's own rules twice over: a diagram
that draws an arrow for a relationship that does not exist is asserting something false. The class model had that
defect and it was fixed before this iteration opened, which is precisely the sort of thing a second reader finds
that the author did not.

**M3 stays 2.**

---

## 019 — 30 November 2026 — the fourth iteration closes: 63 defects, 44 fixed, and the figure that put the bug back

**Result.** The design group reviewed the model set and the two specifications against `docs/01`–`docs/05`, the
twelve decision records, the use case figure brief and the contract. It found **63 defects, fixed 44, and reported
19**: twelve in the system specification, twelve in the software specification, twenty-one in the figures, and
eighteen in the bilingual reading editions.

**The finding that matters most, and it is against the project manager.** The activity model the project manager
drew contained a decision diamond — "the account already holds a ballot right?" — **before** the transaction. That
is a **pre-read of the FR-36 record**, which is precisely the defect the independent critic found in design pass 1
and which pass 2 removed. The three-pass floor was built to catch exactly this, and it caught it again one round
later, this time in a diagram rather than in code — drawn by the person who had written the journal entry explaining
why it was wrong.

That is the strongest evidence in the project so far for the claim the paper is about: **a process that makes one
person check another person's work finds things that no amount of care by the author finds.** The author had the
rule in memory and still drew the wrong diagram.

**Other defects worth recording, because they are the same shapes as before.**

| Defect | The shape |
|---|---|
| the class model drew an association from `sign_in` to `recorded_ballot`, which does not exist | a diagram asserting something false about the thing it exists to prove cannot be joined |
| the state machine drew three forbidden transitions as arrows with arrowheads | a prohibition drawn as a permission |
| the state machine invented a stored `available`/`consumed` ballot-right state | a design detail invented to make a diagram simpler |
| the activity model used `voting_not_started`/`voting_ended`; the specification's codes are `form_not_open`/`form_closed` | invented vocabulary in a normative artefact |
| both specifications claimed provenance they did not have — "produced by the design phase's three passes" | a document claiming a review it had not received |
| the specification said "every table is `WITHOUT ROWID`"; two are | a precise claim made loosely, which is worse than a vague one |

**The bilingual editions had 18 defects**, all reported rather than edited by the design group, and all fixed here.
The worst three: the architecture digest said the composition root may import Express, which `ADR-005` forbids; the
data-model digest **invented a `CHECK` constraint** that `docs/05` does not declare; and the digest reintroduced the
pre-read model in its description of `BEGIN IMMEDIATE`. All four files also now say plainly that they are
**thematic digests** and not section-for-section editions, because a reading aid that does not say what it omits is
mistaken for a translation.

**One finding is not a documentation fix and is open.** `S-12`: `FR-22` forbids reopening a closed form, the phase
is derived from the server clock, and nothing states the clock is monotonic. If an operator sets the clock back
after `closes_at`, the phase function returns `open` and the form accepts ballots again. The specification and the
state diagram present it as a model property; the architecture does not record the assumption that makes it true.
**This is the project's worst failure class — a claim true in the document and not enforced in the system** — and it
is with the design group to decide: a stated monotonicity assumption, a stored closing fact, or a disclosed
limitation. Two of those three change `ADR-008`.

**M3 stays 2.** No requirement changed; one claim about the system was found to rest on an unstated assumption.

---

## 020 — 30 November 2026 — S-12 resolved as accepted limitation T-17, and the second limitation the Customer must decide

**Decision.** `ADR-008` is **amended, not replaced**. `FR-22` — a voting form that has closed cannot be reopened — is
met **only while the release clock used for phase decisions is monotonic**. A backward clock adjustment after
`closes_at` can make a closed form accept ballots again. That is now accepted limitation **`T-17`**, disclosed in
`docs/04` §6 and `docs/06` §9, put to the Customer at the gate, and demonstrated by a **TST-22 clock-reversal
limitation run**.

**Why Option C and not A or B, as the design group argued it.** Option A (state the monotonicity assumption and
leave the design) was rejected because **the test that would demonstrate it fails for the right reason** — a test
that shows the reopening is evidence of the limitation, not evidence of the requirement, and calling it acceptance
evidence would be exactly the deception this project keeps catching. Option B (a stored closing fact) is the
reversal path and would genuinely enforce the requirement, but it costs a new insert-only closure record or latch,
a write path, a resolution of the rule that *a refusal records and changes nothing*, and a new representation
decision. It is not silently implemented, and `ADR-008`'s reversal condition names it.

**The decisive property of this resolution is that the claim is no longer unconditional anywhere.** The enforcement
row in `docs/04` §3 carries the condition; the data model records that **no closing fact and no clock high-water
mark is stored**, which is *what makes the requirement conditional*; the system specification's phase state points
at `T-17`; and the state-machine figure's footer says the closed-to-open prohibition holds only while the clock is
monotonic.

**What this exchange actually demonstrated.** A diagram asserted an unconditional prohibition that the architecture
did not enforce. The first reviewer found the assertion unsupported; the second reviewer (the design group, owning
the architecture) chose between three honest resolutions and recorded why the two were rejected. The project did not
get a stronger system — it got **a system that says what it does**, which at this stage is the more valuable of the
two.

**Two limitations are now put to the Customer, and both are requirement-level.**

| Limitation | What is conditional | Source |
|---|---|---|
| **`T-2`** | the strict unlinkability reading holds for the record surface, not for raw database-file internals | `ADR-004` |
| **`T-17`** | `FR-22` holds only while the release clock is monotonic | `ADR-008` amendment |

**Neither is a team decision.** Both have a reversal condition that changes the storage representation, and both are
worded so that the Customer is accepting a named condition rather than a vague assurance. They are the last two
items between this project and a signable contract.

**M3 stays 2.**

---

## 021 — 30 November 2026 — the Customer accepts T-2 and T-17, and the project is signable

**The Customer's words, verbatim:** `这两个都可以接受 问题不大` — "both are acceptable, not a problem."

**DECISION — `T-2` and `T-17` are accepted limitations, and the acceptance is of record.** Both were put to the
Customer as **named conditions** rather than as assurances, and both were accepted with the condition visible. The
record is in `decisions/ADR-004.md`, `decisions/ADR-008.md`, `docs/04` §6, `docs/06` §9 and now in the contract's
acceptance procedure.

**What the acceptance means, and what it does not.** It means the system is accepted **with** two stated conditions.
It does **not** convert either limitation into a met requirement, and no document may now describe them as met
unconditionally. If either reversal condition ever fires — a ballot tied to an account, or a reopened form — the
storage representation changes; that is written into both decision records before the acceptance, so the acceptance
cannot be used later to argue that the design was fine.

**Why this is worth a journal entry at all.** A limitation accepted in a conversation is an unfalsifiable claim; a
limitation accepted in the record, with its condition, its consequence and its reversal condition written **before**
the acceptance, is a decision someone can be held to. The difference is the whole reason this project keeps a record.

**The state of the project, recorded plainly.**

| | |
|---|---|
| Requirements | 14 of record, frozen, `M3 = 2` |
| Specification | 36 functional, 73 acceptance criteria, 5 non-functional, 5 constraints |
| Design | settled in three passes plus a fourth on its descriptions; **12 decision records** |
| Models | 8 figures, every one reviewed against the document it summarises |
| Specifications | system and software, annex parts A and B |
| **Accepted limitations** | **2, both accepted with their conditions visible** |
| **Blocking the contract** | only the group's own facts: group number, who may sign, member names |

**What comes next is implementation, and it is the first phase where the project's own evidence can be produced and
not merely specified.** `TST-37` and `TST-38` are still **specified, not run**: the platform evidence and the boundary
check with its recorded failing runs. Until those runs exist, `C-3` and `C-4` are unmet, and no amount of design
review changes that.

---

## 022 — 1 December 2026 — the first prototype of this cycle opens: v0.1.0

**Context.** The design is settled, reviewed four times, and gated. The Customer has accepted the two limitations
(`T-2`, `T-17`). Nothing in the design is waiting on a decision. It is time to build, and this is the first round where
the project's own claims can be **produced** rather than specified.

**DECISION — the prototype is numbered `v0.1.0`.** Semantic versioning, and the zero is the point: `0.x` says the
software is not stable and the interface may still change, which is the honest label for a first prototype. The
`1.0.0` release comes after acceptance, not before. Document artefacts keep their own numbering (`docs/01` v4,
`docs/02` v2.0, `docs/06`/`docs/07` v1.1) because a document is revised rather than versioned, and the decision
records do not renumber at all — `ADR-008` gained an amendment section instead of becoming `ADR-013`.

**What is being built, and by whom.** Two agents with disjoint write scopes, which is the parallelism rule of
`process/05-parallelism.md` applied to the first time it matters:

| Agent | Scope | Deliverable |
|---|---|---|
| `dv-impl` | `src/server/` | the eight parts, the fourteen operations, the eight records, the running server |
| `dv-verify` | `tests/` | the acceptance suite, and `TST-37` and `TST-38` **with their recorded negative runs** |

**The brief to both carries the project's hard-won corrections explicitly, and this is deliberate.** The single-ballot
rule is decided by the insert's unique rejection and there is no pre-read: that defect cost a full design pass, and
both agents are told so. Refusals are values carrying minted provenance. Nothing reachable through the delivered
interface may select a test behaviour. These are not reminders; they are the two things most likely to be lost when
code is written quickly, and the review history is the record of that.

**What this round must produce that no earlier round could.** `TST-37` and `TST-38` are **specified and unrun**. Until
their failing runs exist, `C-3` and `C-4` are unmet, and no amount of design review changes that. The verification
brief states the requirement in the form the contract does: **a check that has never been observed to fail is a
sentence with a filename.**

**M3 stays 2.** Implementation changes no requirement, and if it needs to, that is a finding to report rather than a
change to make.

---

## 023 — 1 December 2026 — dv-impl stopped part-way; the work was recovered, not restarted

**What happened.** `dv-impl` stopped after installing Express and writing the three pure domain modules. Nothing was
corrupt and nothing was half-written — it simply stopped. `dv-verify` was further along and had **committed** `TST-38`
Check A with its structural checker, its failing self-tests and the negative-run recorder.

**DECISION — the partial work is kept and committed, and the agent continues from it rather than restarting.** A
restart would discard three well-made modules for no reason, and worse, it would be a decision made out of discomfort
rather than evidence. The modules are sound: `phase.js` is the one definition of the phase and reads no clock,
`refusals.js` owns the minting capability with a closed sixteen-code vocabulary, and `masked-phone.js` exports a value
that only its own factory can build and that cannot be converted back. Each cites the requirement and the decision
record it implements.

**DECISION — the remaining work is split into two messages.** The first asks for the bottom half only: persistence,
ports and adapters, identity. The second will ask for services, views, the edge and the composition root. A smaller
unit is easier to finish and easier to verify; the failure mode of an unbounded "build the server" instruction is
exactly the one that just occurred.

**A defect in the working tree that had to be fixed before committing anything.** `npm install` had produced
`node_modules/` — roughly eight hundred files — and nothing excluded it. A `.gitignore` now excludes the vendor
directory, the store file and `data/`. The lock file is committed and the vendor directory is not: that is what the
lock file is for, and a repository that commits its dependencies cannot be read by the person trying to see what was
actually written.

**One thing worth recording about the timing.** The failure arrived with a closing message that was a plan — "building
bottom-up now: domain → persistence → …" — which is the least useful possible last message, because it describes
intent rather than state. The recovery did not depend on it: the working tree, the git log and the files themselves
said what they were. **A summary of intent is not evidence; the tree is.**

**M3 stays 2.**

---

## 024 — 1 December 2026 — the bottom half is verified, and implementation found a design defect

**State.** `2566a94`: 1,489 lines of `src/`, 2,111 lines of tests, **55 unit tests passing**, and the structural
boundary check classifying all sixteen files into their parts with **one** violation — `R-EMITTER-MISSING`, because
the edge does not exist yet. That single failure is the check working: nothing can answer a request, and the check
says so rather than passing quietly.

I ran both myself rather than accepting the report, because a report that says "tests pass" is a claim and the tree is
the evidence.

**What exists.** The schema with the two `WITHOUT ROWID` records and six append-only triggers; the store with
`BEGIN IMMEDIATE` and a rejection of any callback that returns a thenable, so a transaction cannot suspend; repositories
that report **facts** (`duplicate`, `phone_taken`, `form_has_ballots`) rather than meanings, so the mapping to a refusal
code happens in the service where the ordered list lives; the four ports and their adapters; and identity.

**The single-ballot rule is implemented as the design says and not the way that cost a round.** `accountRight.insert`
returns `{ outcome: 'duplicate' }` on a unique rejection. The cast path maps that to `already_voted`. **No read of the
FR-36 record exists anywhere in the code.** The defect that survived a whole design pass is not present in the build.

**IMPLEMENTATION FOUND A REAL DESIGN DEFECT, AND IT IS THE SAME SHAPE AS `T-17`.** `FR-27` requires a delivery failure
to be recoverable. The fourteen-operation catalogue has **no list operation and no operation that reveals a sign-in
reference**, so no administrator can address the failed sign-in that needs re-issuing. `docs/04` §3.6 operation 4
presumes a reference the interface never supplies. `dv-impl` implemented the re-issue addressed by the **account's
phone number** — the only identifier the account record holds — and correctly reported that this **exceeds
`ADR-011`'s enumerated uses** rather than quietly doing it.

**RULING.** The use is permitted. It stays within `CR-12` because it serves **delivering the sign-in code** — the code
cannot be re-issued without locating the failed attempt, and `FR-27` requires recovery to exist — rather than serving
identification for any other purpose. `dg-design` is amending `ADR-011` to name the use, record the rejected
alternative (a fifteenth list operation, which would still not let an administrator tell two failures apart), and give
it a reversal condition. **An enumeration that grows without a decision record is the defect; the use itself is not.**

**Two smaller rulings, recorded because they were choices.** A re-issued delivery that fails returns a **success result
carrying `deliveryState: "failed"`**, audited and re-issuable, rather than gaining a refusal code — `FR-27` requires
reporting, recording and recovery, not a code, and widening the closed sixteen-code vocabulary to serve a case the
requirements never wrote would be the tail wagging the dog. And when two failures exist for one account and nothing
distinguishes them, the re-issue **refuses with a transport-level input error** rather than choosing arbitrarily.

**One limitation to state in the prototype report.** No migration mechanism is delivered: an existing store with a
divergent schema is opened unchanged and the divergence goes undetected. A first prototype against a freshly created
store does not need migration, and `docs/07` §7 delegates the mechanism — but it must be said plainly, not left
implicit.

**M3 stays 2.** No requirement changed; one decision record needed an amendment because implementation is where
enumerations get tested.

---

## 025 — 1 December 2026 — ADR-011 amended: the phone number's uses are enumerated, and the enumeration grew by a decision

**The amendment.** `ADR-011` is amended, not replaced, and a thirteenth record was not created: this is a property of
how an account is identified, which is what `ADR-011` already decides. It gains **use (f)**:

> the administrator types the account's phone number to address the re-issue of that account's failed sign-in,
> **because the phone number is the delivery address of the re-issued code.**

**Why the argument holds, in the design group's own words.** The number is already the account's only stored delivery
address; `FR-27` requires the re-issued code to be delivered and the failure to be recoverable, so the failed sign-in
must be located; typing the number is the **addressing step of a delivery**, not a new purpose and not an
identity-proof or authorisation use. It adds no new data, no new operation and no new audience. The design group also
stated the **limit of its own judgment**: if `ca` or the `FR-34` inspection reads "used only to deliver" as forbidding
any administrator lookup even for the addressing step, the decision stops and the use becomes a **requirement change
under `CR-12` for the Customer** — not a design decision.

**That last sentence is the most valuable thing in the amendment.** A decision record that states the reading under
which it would be wrong is a decision someone can audit. Most do not.

**The ambiguity is now in the record rather than discovered later.** Two failed sign-ins for one account are
indistinguishable by this address, so the re-issue refuses with a **transport-level input error and changes nothing**.
`docs/04` §2.5, §3.1 and §3.6 and `docs/07` §2 now say so. **No fifteenth operation and no failed-sign-in listing** —
the operation table is still fourteen.

**Two reversal conditions worth naming.** The amendment reverses if the `FR-34` inspection finds an administrator phone
use that is not re-issue addressing, or if the Customer requires a failed-sign-ins list or per-sign-in addressing —
in which case the rejected list operation is the fallback and it goes through the change procedure.

**M3 stays 2.** This is a decision-record amendment that implementation forced; no requirement changed. **And that is
the honest point of the whole exchange:** five rounds of design review did not find this, because a review reads the
documents against each other while an implementation reads them against the *world*. The catalogue had no way to
address a failed sign-in, and nothing in the documents noticed until something had to be built.

**Also in flight.** `dv-impl` is building the top half: services, views, the Express edge and the composition root, with
`docs/07-modules.md` and `docs/08-api.md` still to come.

---

## 026 — 1 December 2026 — the server runs, Check A passes, and the two checks the contract needs are still missing

**What is delivered.** `bb04aed`, `e6b4461`, `f45ff6d`: 2,969 lines of `src/`, 2,870 lines of tests, the fourteen
operations each registered once through one binder, one emitter that verifies refusal provenance before the view maps
a code, the composition root, `main.js`, the provisioning script, and **`docs/07-modules.md` (50.5 KB) and
`docs/08-api.md` (26.8 KB)**.

**Verified by the project manager rather than accepted from the report.** Three things, each run here:

| Check | Result |
|---|---|
| full suite, `node --test` at the repository root | **81 tests, 81 pass, 0 fail** |
| `tests/checks/check-a-boundary.mjs` | **PASS — 35 files classified, no boundary violation**, emitter `web/emit-result.js` |
| the server as an operator starts it | listens on the configured port, `GET /api/voting-forms` → `200 {"forms":[]}`, wrong secret → **401**, right secret → **200 `{"signed_in":true,"subject":"administrator"}`**, unknown form → **404** |

**A note on how that last one was verified.** The first attempt used `ELECTION_HTTP_PORT`, which does not exist — the
documented name is `ELECTION_PORT` — and the server silently started on 3000. That is not a server defect; it is what
happens when configuration is read from the environment and an unknown variable is not an error. It is worth recording
because the same failure mode in a deployment would look like "the port setting is ignored", and the configuration
document is where a reader finds out.

**THE CONTRACT'S EVIDENCE IS NOT YET PRODUCED.** `TST-37` and `TST-38` Check B **do not exist in the tree**.
`tests/checks/` holds Check A and its self-tests only. The verification role is re-tasked to deliver both, with their
**recorded negative runs**, and an honest partial acceptance suite.

**This is the second time the verification role has stopped short of the deliverable the contract names**, and the
pattern is worth stating: the parts that got built are the parts with a **single concrete artefact** (a checker, a
document, a module), and the parts that slipped are the ones described as "then also do the acceptance suite". A brief
that names three artefacts and grades them as one lets the hardest one disappear. The re-tasking splits them and
requires each to be reported separately.

**`dv-impl` reported five document defects rather than working around them**, and two are real design gaps now
documented: `G-9` (the live count outside the open phase) had no settled answer beyond "not settled here" and is
implemented as the ordered refusal list implies — success with the phase and `count: null`, inventing no refusal; and
the provisional module locations in `docs/07` §7 sit one level above the delivered tree, because the deliverable is a
self-contained package with its own `package.json` and lock file. Part boundaries and permitted edges are unchanged.

**One real finding about the check itself.** Check A's response-write pattern matched `.json(` inside
`express.json()` — counting the body parser as a second response writer, and matching a mention of the pattern inside
a comment. The implementation avoided it by taking the parser as a value; the check itself should match a response
receiver instead, and that is with the verification role now. **A check that can be fooled by a comment is a check
that will eventually be fooled by a comment.**

**M3 stays 2.**

---

## 027 — 1 December 2026 — `v0.1.0` is complete: the checks pass, the evidence exists, and the round report is written

**State of the round, verified at the gate rather than assembled from reports.**

| Measurement | Value |
|---|---|
| Automated tests | **155, all passing, 0 failing** |
| Acceptance criteria covered | **72 of 73**, the gap named rather than skipped |
| Source | 35 files, 2,969 lines |
| Tests | 5,529 lines |
| Operations | 14, each registered once through one binder |
| `TST-37` | **PASS** — two-way exact equality between the documented operations, the manifest and the live Express route stack |
| `TST-38` Check A | **PASS** — 35 files classified, no boundary violation |
| `TST-38` Check B | **PASS** — a hand-built refusal becomes a 500 fault and reaches neither the view nor the response |
| Recorded deliberate violations | **5**, each with its real failing output |

**`C-3` and `C-4` are now satisfied, and this is the first time in the project that sentence is true.** Both were
specified and unrun for the whole design phase. The evidence is in `tests/checks/negative-runs/` — twelve files plus a
`summary.json`, each run pass → injected violation fails with its output → restored pass. **A check never observed to
fail is a sentence with a filename; these have been observed to fail and the sentences are on disk.**

**The round report is `process/rounds/round-02.md`.** It is written for the Group Leader and it separates what works
from what does not, with the second section as long as the first. Two things in it are worth naming here:

1. **One design defect was caught by review and one was not.** The caught one was the pre-read of the FR-36 record,
   which would have shipped a single-ballot guard that could never be the deciding step. The missed one was that
   `FR-27` had no way to address a failed sign-in — five rounds of review did not find it, and building did, in the
   first hour. That asymmetry is the most honest thing this project has learned and it belongs in the paper.
2. **The limitations are stated with their effect on a person**, not as a list of nouns: the phone is not verified,
   the records cannot be joined but the file might leak, a backwards clock reopens a form, an existing divergent store
   opens silently. Each names the decision record or the reason.

**What the round does not have, and does not pretend to.** No browser client, so a human cannot vote in a browser
yet. `AC-34.1` is an inspection rather than a test. No migration mechanism. No real handset has received a code. The
next round's first item is the client, because the system cannot be used without one and because the UX design has
never been measured against a delivered screen.

**DECISION — the goal is complete and the round goes to the Group Leader for a verdict.** The Group Leader is asked for
a verdict, not a decision: nothing in this round is waiting on an answer. The two requirement-level limitations were
put to the Customer as named conditions and accepted with the conditions visible, each with its reversal condition
written before the acceptance.

**M3 stays 2.**

---

## 028 — 1 December 2026 — the interface exists: `v0.5.0-alpha.1`

**What was missing and why it mattered.** `v0.1.0-alpha.1` was a server with no interface, so **a person could not
vote**. Every requirement about what a voter or an administrator *sees* was unobservable, and the charter's A4 gate —
the UX design and its accessibility measurement — had been empty since the round that was voided.

**What exists now.** `src/client/`: five files, vanilla HTML/CSS/JS, no framework and no build step, serving ten
screens that call the fourteen documented operations and invent none. Served by the edge as **terminal static
middleware** rather than as routes, so **`TST-37` still compares exactly fourteen route layers** and Check A still
classifies only the eight server parts, with the emitter writing the bytes. **No check was weakened and no negative run
needed regenerating**, which is the outcome to check hardest when a new subsystem lands — the temptation is to widen a
check until the new thing fits.

**Verified at the gate, not from the report.** The server prints `election server v0.5.0-alpha.1 listening on …`;
`GET /` returns the client; `#/form/<ref>` renders a real form with a live countdown and the honesty note beside it; the
cast confirmation carries *"There is no receipt and no confirmation number"*; the `already_voted` refusal appears as an
alert with the design's wording **while the page still says it cannot show whether the account has voted** — which is
the requirement, not a gap. 155 tests pass and the three checks pass.

**Three things the interface has to say that a normal product would hide**, and does:
1. the phone is **not verified**, stated beside the phone step and beside the code field;
2. there is **no receipt**, stated in the cast confirmation and in the footer;
3. there is **no "already voted" state**, so the interface says plainly that it cannot tell you — and the refusal is
   the only truth.

**One honest note about the version.** This is `-alpha` and not `-beta`. The ten screens are built, but `-beta` means
*feature complete and frozen for review*, and the verification record still describes a build with no interface. A
beta is a promise to a reviewer that nothing will move under them; **it is not given until the record and the build
agree.**

**Open, and with the verification role.** `docs/09-verification.md` is stale; the **twenty accessibility checks** that
`docs/10` recorded as fail-because-unbuilt can now be measured, and measuring them is the A4 gate; and the acceptance
criteria whose evidence is the interface need coverage that is about what a person sees. **The round cannot close
until those are done**, because the requirements are not met by a build whose own verification record describes a
different build.

---

## 029 — 1 December 2026 — `v0.5.0-beta.1` is marked as the round-1 prototype

**DECISION — the delivered version is the prototype of this cycle, and it is marked so it can be checked.** Tag
**`prototype-1`** points at the same commit as `v0.5.0-beta.1`. Two tags on one commit is deliberate: one answers
*which version is this* for a machine and a package manager, the other answers *what was this for* for a person reading
the paper in a year.

**What "prototype" is being used to mean, stated so it cannot drift.** It is **evolutionary, not throwaway**: the next
increments build on this code rather than starting again, and the architecture, the schema and the fourteen operations
are meant to survive. It is a prototype in the plain sense that it is the first version anyone can actually use, and
that it is **expected to change in response to what the customer and the reviewers say about it** — which is exactly
what the two change requests recorded today are, before anyone has built them.

**Why this needed saying rather than assuming.** The charter distinguishes a *prototype* from an *increment*, and the
word had been used loosely. A version called "the prototype" without a marker means nothing six weeks later: there is
no way to tell whether it meant the first usable build, the first build at all, or something thrown away. A tag and two
sentences in the README settle it.

**What the prototype claims, and what it does not.**

| It claims | It does not claim |
|---|---|
| a person can sign in, vote, be refused a second ballot, and see the result | that the system is finished |
| 165 tests pass, and both contract checks have been observed to fail | that the accessibility is complete — 3 checks are partial and 1 fails |
| the two accepted limitations are recorded with reversal conditions | that the phone is verified, or that there is a receipt |
| every requirement is traced to evidence | that a round has been **accepted** — this one has not |

**M3 stays 2.** Marking a version is not a requirement change.

---

## 030 — 1 December 2026 — the first requirement this project has had to *remove* from its own scope

**The Customer reviewed the prototype and returned five pieces of feedback**, which reduce to four change requests. All
four are accepted; one is a requirement change.

| Request | Ruling | M3 |
|---|---|---|
| back navigation on the screens that lack it | accepted, this round | — |
| country-code selector for phone entry | accepted; **amends `ADR-011`, not `CR-12`** | — |
| richer styling **and** a framework | accepted, both | — |
| **self-registration** | accepted | **+1 → 3** |

**`CR-16` is the first requirement in this project to take something *out* of the agreed scope.** `docs/01` §4.3 said, in
as many words, *"No self-registration — A voter cannot create an account; an administrator creates it"*, and the Customer
confirmed that out-of-scope list in journal entry 006. It is now **withdrawn and marked withdrawn**, not deleted, because
a scope that can lose an item without a trace cannot be trusted with the items it keeps.

**THE RISK WAS RAISED BEFORE THE DECISION AND IS RECORDED WITH IT.** The phone number is not verified. Before this
requirement, an administrator's effort was the only bound on how many accounts existed; afterwards **anyone can create
any number of accounts by supplying any number of phone numbers, each voting once per form.** The Customer was told this
plainly and answered *"一个手机一个账户是允许的"* — one phone, one account, is permitted — which accepts the consequence
knowingly. It is written into `CR-16` itself rather than left in a report, because the reader who needs it is the one
deciding whether it is still acceptable.

**A third of this round is a delivery decision disguised as a styling request.** The Customer asked for both a better
interface and a framework; those are different things. The styling is inside the current architecture. The framework adds
a build step to a project whose `README.md` promises *"no build step"* — so that promise is being replaced deliberately
rather than quietly broken, and the one-command property is being **kept** by building the client as a start-up step
rather than by asking the person to run a second command.

**What `ADR-011`'s amendment leaves open, and why that is the right shape.** The Customer ruled that a selector amends the
decision record, which settles *who decides* but not *what is stored*. The substantive question — **normalised or as
typed** — is a data-model decision with a real trade-off on both sides, and it is now with the design group, recorded as
part of the amendment rather than decided in a chat.

**M3 = 3.** One requirement added after a delivered round. The number is the project's honest measure of how much it has
had to change its mind, and it has just gone up because the Customer changed theirs — which is the correct reason for it
to move.

---

## 031 — 1 December 2026 — the design absorbed four changes, and both agents reported the contradictions they could not edit

**What the two design roles delivered.**

`dg-design` amended `ADR-011` and `ADR-012` **in place** — no thirteenth record, no fourteenth — because both are the same
decisions maturing rather than new ones. Two substantive calls came out of it:

1. **Storage: normalise.** A number is supplied as a calling code plus a national number and stored as
   `+<calling-code><national-number>`. The canonical value is what the `UNIQUE` constraint, every lookup, every refusal and
   every mask uses. The rejected alternative (keep the typed form) is recorded with its cost, and it is the reversal path.
2. **`CR-16` is met by making operation 14 public, not by adding a fifteenth.** The catalogue stays at fourteen, so
   `TST-37` keeps reading the same list; the administrator keeps the capability through the same public operation; and
   creating an account does **not** sign the person in.

**The migration is the part that could quietly ruin a store, and it is specified as a sequence that refuses to be partial:**
one transaction at open, separators stripped, `ELECTION_LEGACY_CALLING_CODE` prefixed where the legacy value carries no
international prefix, and **an empty, invalid or colliding value aborts the migration and stops the server from starting**.

**BOTH AGENTS REPORTED WHAT THEY COULD NOT EDIT, AND THEY WERE RIGHT TO.** `dg-design` found that `docs/02` still said an
administrator creates voter accounts, asserted `not_administrator` in AC-31.4, listed account creation's refusals as
"`not_administrator` then `phone_taken`", kept self-registration in the out-of-scope table and still said "fourteen frozen
requirements". It also found `docs/03`'s UC-7 still written as an administrator use case whose exception flow refused
self-registration — a use case that would have contradicted the requirement the same round introduced.

**Closed here, in this order, so the record shows them as one act:** `docs/01`'s CR-12 check method and the CR-16
deferral; `docs/02`'s FR-31, AC-31.1/31.2/31.4, the refusal sequence, the out-of-scope row and the requirement count;
`docs/03`'s UC-7 rewritten with a **Voter** primary actor, no precondition that the person is signed in, and an exception
flow that no longer refuses the thing the requirement asks for; and `docs/09`'s TST-31, restated with a note that **the
delivered tests still assert the old behaviour and will fail against a `CR-16` build — which is the correct first signal
that the requirement changed.**

**`dg-ux` delivered `docs/10` v2.0: eleven screens.** The new one is S11, the voter's own route into an account, reachable
from the home screen and from `account_not_found` — which until now was a dead end. It also named **the three places its
own restyle most endangers a measured check**: focus visibility on the new selector and back control, contrast on new
surfaces, and the honesty statements migrating into a footer. A designer naming the risks of their own work is worth more
than a design that claims none.

**One thing `docs/10` reported that is now a correction to the record:** the draft criterion for the back-navigation
request says "every screen", but the home screen cannot have a back control. The design treats S1 as the root, and the
criterion should read "every screen except the home". Recorded rather than silently reinterpreted.

**M3 = 3.** One requirement added. The selector and the styling are design and delivery decisions and move nothing.

---

## 032 — 1 December 2026 — the verification found the regression the rewrite introduced, and it was fixed rather than written off

**The round's evidence is whole again.** `TST-37` PASS, `TST-38` Check A PASS, Check B PASS, **178 tests green**, the five
negative runs regenerated and committed. The verifier proved the repair was in the fixtures rather than the system the
right way: `git status -- src` empty, and the diff to `tests/checks` touching only request bodies and the operation-14
drive — no assertion, no route-set comparison, no emitter check, no fabrication assertion.

**THE VUE REWRITE SILENTLY LOST A BEHAVIOUR THE PLAIN CLIENT HAD, AND THE VERIFIER FOUND IT.** Accessibility check
**A23** (WCAG 2.4.2, page titles): the v0.5 client set twelve distinct titles; the rebuilt client set **one**, because the
router never touched `document.title`. The implementer's own eighteen-step walkthrough had no per-screen title check, so
**its evidence could not have found it** — a walkthrough asserts what its author thought to assert.

**Fixed, not accepted.** The router now sets a title for every route from a table, and the screens that know what they are
showing refine it: a voting form, its manage screen and its delete screen each carry **the form's name**, and the two steps
of voter sign-in no longer share a title because they no longer share a purpose. Re-measured: **14 screens, 14 distinct
titles, A23 pass.**

**The measurement is now 30 pass / 2 partial / 1 fail**, up from 29/2/2. The remaining items are the design's own recorded
findings and none of them is a surprise: **A17** (a form is reachable one way), **A12** (no countdown pause), **A13**
(review without reversal). A measurement that only records passes is not a measurement, so they stay.

**A disagreement worth recording, because it went the verifier's way.** The implementer reported the focus ring at
**16.91:1**; the verifier measured the delivered indicator at **6.57:1** and observed that 16.91 is the body-text ratio.
The check passes either way and 6.57 is comfortably above the 3:1 floor — **but the record uses the verifier's number,
because a measurement is not a claim and the person who measured the screen outranks the person who predicted it.**

**The verifier also caught a harness defect of its own**: the recorder's self-test nested a server start under load, so
it was moved to a `--check-a-only` mode. Ten lines of the fix were in its own tooling. Recorded because it is the third
time this project has found that the measurement apparatus needs the same scepticism as the thing it measures.

**M3 = 3.** No requirement moved this round.

---

## 033 — 1 December 2026 — "the functions are roughly right but the UX design is not good", and the line between a note and a requirement

**The Customer's verdict on `v0.6.0-beta.1`:** *功能差不多 但是整体没有做到好的 ux design* — the functions are roughly right,
the overall UX design is not good. Five observations, all accepted, recorded as `CR-D5`–`CR-D9`.

**Four of the five are ordinary design work.** The header offers **Voter sign-in** and **Administrator sign-in** as peers,
so the most common actor and the rarest look identical — that becomes one **Sign in** leading to the voter's, with the
administrator entry as a link inside it. The calling-code list gains flags, with the constraint that **a flag is
decorative and must not be the accessible name**, or a keyboard and screen-reader user gets a letter pair. And the
interface gets a **stated primary action per screen** and a colour that means "this is the action", because at the moment
every panel, note and button has the same weight and a person must read the whole screen to find out what to do.

**THE FIFTH COLLIDES WITH REQUIREMENTS, AND THIS IS THE ENTRY THAT MATTERS.** *"Too many notes increase cognitive load"* is
right, and **four of the notes are not notes**: the phone is not verified (`FR-28` and the Customer's own decision), there
is no receipt (the Customer's decision), the countdown is a display and the server decides (`FR-16`), and there is no
"already voted" state (`ADR-013`). **Those exist so the system cannot deceive, and cutting them for visual comfort would
be a regression dressed as a refinement.**

**RULED, in writing, before anyone touches the interface:** the four stay at their point of use; **everything else is fair
game** — instructions that restate a visible control (the "type the number exactly as it was entered" helper is now
obsolete anyway, because a selector exists), repeated explanations, defensive restatements of what the system is about to
do, meta-commentary that repeats the footer, and **peer-level prominence for a note**: a required statement may be present
and quiet, and it does not need a panel of its own.

**The test the design has to satisfy, stated once and used as the gate:** *a person can complete the main task without
reading any note, and cannot complete it while believing something false.* That is the whole distinction. **Notes are cut
for legibility; requirements are kept for honesty; and a note that exists only because the system is a prototype belongs
in the review material, not on the screen.**

**The deliverable that answers the complaint is an inventory, not a claim.** `docs/10` v3.0 must carry a **notes audit**:
every note currently on the interface, classified requirement (kept, with the requirement that keeps it) or load (cut, with
what replaced it), with before and after counts. "We simplified it" is not an answer to "there are too many notes"; a
table showing which went and which could not go is.

**M3 stays 3.** None of the five changes a requirement.

---

## 034 — 1 December 2026 — the flags were never in the list, and the same complaint came back twice

**Three more observations on `v0.6.0-beta.2`, all accepted.** The one that matters most is not a requirements problem; it is
a **designer's error of mine**.

**THE FLAGS WERE NEVER IN THE LIST.** §13.2 put the flag **beside** the control to keep it out of the accessible name, so
the dropdown itself shows codes and country names and the flag marks only the selected entry. **The request was "the list
should have flags"; a flag beside the list does not satisfy it, and the accessibility rule that motivated the placement was
bought with the thing that was asked for.** That trade was never put to the Customer and should not have been made
silently. The resolution is a **custom listbox**: a decorative flag on every row with an explicit `aria-label` carrying
code and country, so both requirements hold at once — and the honest cost is that **a native select gives keyboard
behaviour for free and a listbox must earn every key**, which is why the amendment names the keys and a worse fallback
rather than pretending the swap is free.

**THE HONESTY PARAGRAPH WAS TWO THINGS WEARING ONE COAT.** The Customer said "don't write these". One half was
`FR-28` — *the phone is not verified* — and **silence about that reads as assurance**, which is the precise failure the
requirement exists to prevent. The other half was `CR-16`'s accepted consequence, which belongs **in the requirement**, not
printed at someone creating an account. So the paragraph goes and **one clause stays**: *the system checks the code, not
who owns the phone.* **Recorded as the Customer's decision about the interface, so that a later reader cannot conclude the
disclosure was dropped for convenience.**

**THE COLOUR COMPLAINT CAME BACK TWICE, WHICH IS THE POINT.** Two rounds set type, spacing, one primary action and five
colour roles, and the result still read as grey text on white with a blue button. **The cause was not the type scale: it
was that hierarchy had been expressed in weights and spacing and never in colour at page scale**, so a page of
white-on-near-white had no anchor and the eye had nowhere to land. The correction is colour as **structure** — a filled
header band, a tinted page behind white cards, accent bars on the actionable panel, colour-coded phase badges that keep
their words — with the customer's own sentence as the acceptance test: **one second to say what the page is for and what
the main thing to do is.**

**And a rule restated because more colour creates a new way to fail:** the accent for **structure** is not the accent for
the **action**, or the header and the button compete for the same signal.

**M3 = 3.** No requirement moved. One Customer ruling about the interface was recorded.

---

## 035 — 1 December 2026 — a screenshot found what every test missed

**`v0.6.0-beta.3` passed 178 tests, both contract checks and the accessibility measurement, and it still did not show the
Customer the thing that was asked for.** I captured the registration screen from the running build and looked at it:

```
HK  +852 Hong Kong SAR
CN  +86 China
GB  +44 United Kingdom
```

**The flags are not missing from the data — they are missing from the platform.** Regional-indicator pairs render as flags
only where a flag-emoji font exists, and **Windows ships none**. Every Windows browser draws `🇭🇰` as `HK`. **The reviewer
is on Windows.**

**Why no test caught it, and this is the part worth keeping.** The DOM assertions checked `textContent` and `aria-label`
and both were right; the accessibility tree reported the region and the name and it was right; the contrast
measurement measured colour pairs and they were right. **Every one of them asked a question that the defect did not
answer wrongly.** The data was correct; **the rendering was not**, and only an image shows a rendering.

**The design error is mine and it is the second one of the same shape this round.** §14.1 chose Unicode over images because
it "degrades to a letter pair where it does not render" — a defensible principle, applied without checking **who was
looking**. The degradation it accepted as a graceful fallback **is the default experience on the only platform this build
is reviewed on**. A fallback is only a fallback if the primary path is the one in use. §13.2 made the same mistake from the
other side: it protected the accessible name by putting the flag where nobody could see it.

**The correction:** seven SVG flags, **drawn for this project as simple geometry** — recognisable approximations, not
official artwork, no licence to record, no network fetch — with `alt=""` and `aria-hidden` so the accessible name stays
code plus country. And the verification for this one is a **screenshot of the open listbox**, not an assertion, because an
assertion was already answering and answering correctly.

**Two tests also had to change for `CR-D11`, and the reason is worth recording:** they asserted the *long* honesty
paragraph, which the Customer then removed. They were rewritten to assert the surviving clause **at the place the person
meets it** — the code step — which meant the test had to complete a sign-in to get there. **A test that asserts a sentence
is asserting the sentence; a test that asserts a requirement has to survive the sentence changing.**

**M3 = 3.** No requirement moved.

---

## 036 — 1 December 2026 — the flags render, and the screenshot pass found five more things no assertion would have raised

**`v0.6.0-beta.4`: seven SVG flags, drawn for this project as simple geometry, inlined into the built client as data URLs.**
The screenshot shows seven flags in the open list — Hong Kong, China, the United Kingdom, the United States, Australia,
Singapore, Japan — with the selected row in the accent, and the single filled **Create my account** below.

**Two constraints had to be discovered by breaking them.**

1. **The flags cannot be served as files.** The edge serves only `.html/.css/.js/.mjs/.json` through its terminal static
   middleware, deliberately, because widening the allowlist is a server change for a client asset. The first attempt
   emitted `hk.svg` and produced **broken-image icons**. Inlining is not a preference; it is the only path that keeps the
   server unchanged.
2. **White flags disappear.** Japan's flag vanished against a white row until it got a 1 px neutral ring. **A ring is
   spec, not polish.**

**And the screenshot pass found three more layout defects that every assertion had passed:** seven rows did not fit at
1280 px with Japan clipped behind a scrollbar; the trigger and row text wrapped; and the footer floated above an empty
band on short pages — the fix for which introduced a *new* regression on the next screenshot, which is why the fix was
screenshotted again rather than assumed.

**THE RULE THIS ADDS, AND IT IS THE POINT OF THE ROUND:** **render-dependent content is verified by screenshot on the
reviewer's platform, not by DOM and accessibility assertions.** Emoji, images, custom controls and font-dependent text all
faux-pass every semantic check there is. The accessibility measurement is not extended to claim it can see rendering — it
cannot, and pretending otherwise would be the same class of error as the original one. **Two kinds of evidence, and
neither substitutes for the other.**

**Verification unchanged where it should be:** 178 tests pass, `TST-37` and both `TST-38` checks pass unamended, no server
source touched, and the accessibility measurement is still **30 pass / 2 partial / 1 fail** — A17, A12 and A13 remain the
design's recorded findings.

**M3 = 3.** No requirement moved.

---

## 037 — 1 December 2026 — a fixed code is a different kind of weakness, and saying so is part of building it

**Three observations on `v0.6.0-beta.4`. Two are interface; the third adds a requirement, a stored secret and two
operations, so `M3` becomes 4 and the catalogue becomes 16.**

**`CR-D13`** — the administrator entry sat directly under the voter's account links, in the same accent, the same weight, one
line apart, so it read as a third option for a person voting. It moves to the **bottom right, outside the card, outside the
voter's reading order, in neutral text**. **The administrator is the exception and belongs where exceptions live: at the
edge, after the voter's path is complete.**

**`CR-D14`** — and this one named a real failure in what I had built: **the palette spent one accent on five jobs** — text
links, the primary action, the selected row, the count numbers, the focus ring. **A colour that means everything means
nothing**, so a heading, a link and a button still arrived as the same signal however correct the type scale was. The roles
are now split by hue: **structure deep navy, action filled accent, navigation teal and underlined, state green/amber/neutral,
destruction red.** A person does not learn a legend — **underlined navigates, filled acts, band is structure** — and the words
still carry every state.

**`CR-D15` IS THE ONE THAT MATTERS, AND NOT BECAUSE OF THE FEATURE.**

**A fixed code is a different kind of weakness from a shown code.** Today simulated delivery shows a **random** code on the
screen, so to use it someone must **be in the room**. With `000000`, **anyone who can reach the sign-in page signs in as any
account whose phone number they know or guess** — the attacker no longer needs to see anything. The single-ballot rule is
**per account**, so this is a ballot-casting capability for someone else's account.

**The Customer asked for it, and the Customer may have it. But `docs/10` §15.3 requires one clause at the code step
whenever no provider is configured:** *"No text-message provider is set, so the code is 000000 — anyone who knows a phone
number can sign in to it."* **That clause is not a note and cannot be cut for tidiness.** A weak mechanism that is disclosed
is a prototype; **the same mechanism undisclosed is a lie about the system's security**, and `FR-28` exists because this
project does not tell that kind of lie.

**THE SECOND CONSEQUENCE IS A PROPERTY BEING GIVEN UP, NOT A FORMALITY.** A settings screen means the provider's auth token
is **stored**, and the only store is **the same SQLite file that holds the ballots**. `README.md` and `docs/08` currently
promise *"no secret is ever stored… settings come only from the environment"* — **that promise becomes false in this round
and both documents are being corrected rather than quietly dropped.** It goes in as `T-19` and `ADR-013`, with the
mitigations that keep it from being readable through the interface (**the token is never returned, in any form; only
"set" or "not set"**) and with the reversal condition written before the exposure is accepted.

**`M3 = 4`.** One requirement added, and it is the first one this project has added that **lowers a security property**
rather than extending a capability.

---

## 038 — 1 December 2026 — the settings screen said "no provider is set" while displaying the provider

**Caught by looking at a screenshot, again, and this one is the class of error the whole project is organised against.**

`s12-delivery-settings.png` shows one card containing **Mode: Simulated (no provider)**, **Provider account identifier:
AC\*\*\*\*\*\*\*\*\*\*\*\*90**, **Provider auth token: Set**, **Sender: +852 1111 2222** — and directly beneath them,
**"No text-message provider is set, so the code is 000000…"**

**A provider is plainly set. The screen says it is not.** No assertion caught it, because every assertion was checking that
the disclosure sentence **exists**, not that it is **true**. That is the distinction this project keeps rediscovering in a
new costume: **presence is not truth, and rendering is not semantics.**

**The cause was a design omission of mine.** §15.3 described "simulated while no provider is configured, otherwise the
operator's choice" as if there were **two** states. There are **three**, because a provider can be stored and inactive:

| state | what the screen must say |
|---|---|
| nothing stored | no provider is set, the code is 000000 |
| **stored but simulated** | **the provider is stored but not active**, the code is 000000 |
| stored and release | a provider is set, the code is random and not shown |

**Both simulated states warn, because both issue `000000` — but the reason differs, and a screen that gives the wrong
reason is lying about its own configuration even when the warning is right.** The implementer had the data to distinguish
them and was not told to.

**The second defect is smaller and the same shape:** the disclosure was rendered as the **same tinted-blue note** as "You
stay signed in until you close the browser". The palette has a **caution** role and this is the one sentence on the
interface that warns what **someone else** could do. **A warning styled as information is a warning nobody reads.**

**Both are recorded in `docs/10` §15.4 and sent back for correction — with the new rule for that round: screenshot the
screen in each of the three states and look at it, because the sentence's existence was already asserted and the sentence
was false.**

---

## 039 — 1 December 2026 — removing the words did not add the structure, and that is what "用户的引导呢" was asking

**Three more items. Two are ordinary; the third names something I had been getting wrong for several rounds.**

**`CR-D19`** — a sign-in link in the middle of the voting-form page. **§15.5.3 said a control is not shown on the destination
it leads to; this is the same rule from the other side: a control is not repeated inside the page that already carries
it.** The header owns that entry, and a second one in the body competes with the page's own primary action. **A refusal
that says "this needs an administrator sign-in" keeps its link**, because there it is the recovery action for a failure the
person just met rather than a copy of the header — and that distinction is the whole rule.

**`CR-D20`** — the header button's border is too faint. **It is the only control on the band**, so it can afford presence
without competing with anything.

**`CR-D21` IS THE ONE THAT MATTERS.** The Customer asked **"用户的引导呢"** — where is the guidance. **It had been quietly
removed, by me, two rounds ago.**

The notes audit cut prose that added load, and it was right to. **But some of that prose had been doing the orienting**, and
**nothing structural replaced it.** A purpose sentence and one primary action tell a person **what the page is**; they do not
tell a person **where they are in the task or what happens next.** So the interface got quieter and, in the same movement,
**less guided** — and the next review said so.

**The correction is structure, not sentences:** a one-line instruction and a real **empty state** on S1; a **three-step
strip** on S2 (① choose an option · ② cast your ballot · ③ done) and the step position made visible on S3, so step 2 stops
feeling like a new page. **At most three steps, no prose inside it, the current step marked by more than colour**
(`aria-current="step"`, weight and size), and **no strip on screens without a task path.**

**The rule this adds, and it is the one that generalises:** *removing words without adding structure leaves the person with
less than they had.* **The notes audit removed load and the guidance work adds orientation — two different jobs, and only
one of them had been done.** A design that measures itself by how much it deleted will keep failing this way.

---

## 040 — 1 December 2026 — `v0.6.0-beta.5`: sixteen operations, guidance added back, and both agents failed while finishing

**Both delegated agents failed without a closing message while this round was being completed** — `dv-verify` after
repairing the checks for sixteen operations, `dv-impl` part-way through the guidance and colour corrections. **I finished
the round myself**: built the client, ran the suite, reviewed the diff, took the screenshots and looked at them, ran the
three checks and the measurement, and closed it.

**What is in it.**

| change | what it does |
|---|---|
| **CR-D15** | operations **15** (`GET`) and **16** (`PUT`) for delivery settings; nine tables; **`T-19`** and **`ADR-013`** record the stored token |
| **CR-D15** | when **no provider is active** the code is **`000000`**, disclosed in **one clause** at the code step |
| **CR-D16** | **green is a state colour and nothing else**; the form title stays **blue**, so title and status are distinguishable |
| **CR-D17** | the create-account route moved **inside the sign-in screen**; the home screen no longer offers it |
| **CR-D18** | the header's Sign in is **absent on the sign-in path** (S3, S4, S11) — a control is not shown on the destination it leads to |
| **CR-D19** | the duplicated sign-in link left the voting-form body; **recovery links in refusals stay** |
| **CR-D20** | the header control's border was too faint; **it is the only control on the band, so it can afford presence** |
| **CR-D21** | **the guidance that had been removed is added back as structure** — a three-step strip on the form, a two-step strip on sign-in, an instruction line and a real empty state on the home screen |

**The false disclosure is fixed, and it was the worst thing in the round.** S12 had said *"No text-message provider is set"*
while displaying the provider's identifier, token status and sender. **A provider stored but inactive and no provider at
all issue the same `000000` and need different sentences**, because **a screen that gives the right warning for the wrong
reason is still lying about its own configuration.** Three states now, each with its own sentence, and the disclosure
carries the **caution** role rather than the informational one.

**Verification: 185 tests pass. `TST-37`, `TST-38` Check A and Check B all pass with the catalogue at sixteen and the two
new operations bound to a service and reaching the single emitter. Accessibility stays 30 pass / 2 partial / 1 fail** —
A17, A12 and A13 the same recorded findings, and **the step strip cost no check**, which was the risk.

**One defect is recorded and not fixed:** dates render in Chinese (`2026年12月1日 21:00 (Asia/Shanghai)`) inside an English
interface. It is a data-layer formatting choice, it fails nothing, and it is written down so it is a recorded defect rather
than an unnoticed one.

---

## 041 — 1 December 2026 — a colour rejected by measurement, and half a sentence that had to stay

**Two small requests, and one of them is a good example of why the floor is written down.**

**The countdown note lost its second sentence.** *"The server decides whether a ballot is accepted"* is gone at the
Customer's request; **"The countdown shows the time remaining that the server reported when this page loaded" stays**,
because that sentence does `FR-16`'s work on its own — **it says the countdown is a report of what the server sent, not a
timer that grants or refuses.** Removing both would have left a person free to believe the number on the screen is what
accepts the ballot. **The cut was of a redundant sentence, not of the requirement.**

**The page is now visibly light blue, and the first blue was rejected by the measurement.** `#e8f1fb` looked right and
measured **5.76:1** for the darkest text on the surface — **under this project's own 5.98:1 floor.** `#f0f6fd` measures
**6.04:1** and still reads as blue, so that is what shipped.

**The rejected value is recorded, not discarded.** A colour that looks right and misses the floor by 0.22 is precisely the
change that gets waved through when nobody re-measures — and **this is the second time in three rounds that a restyle moved
a measured number.** The floor is only a floor if it is applied to the things that look fine.

**Version `v0.6.0-beta.6`.** Tests 185 pass; the three checks pass; accessibility 30 pass / 2 partial / 1 fail, lowest text
pair 6.04:1, nothing below 4.5:1.

---

## 042 — 1 December 2026 — the two disclosures come out, by the Customer's decision, and the checks are shown not to have gone hollow

**The Customer's final instruction: remove the phone-verification clause and the `000000` warning. This is the final
version.**

**Checked against the requirement before acting.** `FR-28`'s statement is that the sign-in code **confirms the code, not the
ownership**, and **AC-28.1 is a prohibition on claiming verification**. **It is not a duty to disclose.** So removing the
disclaimer **does not breach the requirement** — what it removes is **a safeguard I added beyond the letter**, and a
safeguard the Customer is entitled to take away.

**That distinction is the whole entry.** For three rounds I described those sentences as requirements. **They were
judgement** — mine — and the Customer has now decided the other way. **`CR-D22` records that, with the two things a reader
in a year needs:** what a person can now believe that they could not before, and **the reversal condition written before the
decision is accepted** — *restore both statements before this system is used by anyone outside the project.*

**The part that needed real care was the evidence.** Five tests were asserting the sentences. **Deleting an assertion to
make a suite green is how a project's checks quietly stop meaning anything**, so each was rewritten to assert the new truth
instead of erased:

| test | now asserts |
|---|---|
| **TST-28** | **no screen claims the phone is verified** — `FR-28`'s actual criterion — and nothing about a disclaimer |
| **TST-23** | the code the person types **is on the screen and is the code the system recorded** |
| **honesty** | the **three** remaining required statements at their points of use |
| **CR-D15** | the fixed code **is shown**, the removed warning **is gone**, nothing claims verification |

**The two assertions that would still catch a real defect are intact:** *no screen claims verification*, and *the shown code
is the recorded code*. **Nothing was deleted to make a check pass; three tests now assert the truth they should always have
asserted, and two of them are strictly better than before.**

**One thing stayed because it is not a warning but configuration information:** S12 still states which of the three states
the system is in — *"Simulated: no text-message provider is configured"* and its variants — **because an operator needs to
know what the system is doing in order to change it.** That is the line: **a fact the operator needs to act on stays; a
warning about what a third party could do, the Customer removed.**

**Version `v0.9.0-rc.1`.** Not `1.0.0`: **the ladder says `1.0.0` is a promise made when a round is accepted**, and no round
has been accepted. `rc` is exactly "feature complete, acceptance gaps closed, waiting for the verdict".

---

## 043 — 1 December 2026 — "show me what I chose" collides with the one property the customer accepted as a limitation

**Two more requests on what was to be the final version.**

**`CR-D24` is ordinary.** Sign out in the top right. **It deletes a statement that was true and is about to stop being
true** — *"You stay signed in until you close the browser. There is no sign-out."* — and the test that asserted it goes with
it. **Same rule as the two disclosures earlier today: a statement the system has outgrown is removed, not softened.** The
one part that needed saying is that **sign out must end the session on the server**, because **a control that says "sign out"
and leaves a live session is a lie**, and that is the class of defect this project keeps being bitten by.

**`CR-D23` is not ordinary.** *"After casting, a refresh should show what I chose"* — and **the obvious implementation breaks
`CR-13`.**

`CR-13` says **a recorded ballot must not be connectable to the account that cast it**, and permits only *"a separate record of
which ACCOUNTS"* voted — **not which option.** Storing the choice against the account would turn `T-2` from "the only accepted
unlinkability limitation" into "the unlinkability guarantee is void", and **the Customer accepted `T-2` on the explicit
promise that the record surface stays unlinkable.**

**So the request is met without the system learning anything.** The choice is remembered in the **browser** — `localStorage`,
per form, written and read only by the client, **never sent, never logged, never in a ballot or account record.** The voter
gets their memory; the record keeps its guarantee. **The two were never actually in conflict once the question "who needs to
hold this fact" was asked properly** — the system did not need it, only the person did.

**And the wording is nailed to a statement that already exists.** The interface says **there is no receipt**, so the line is
**"In this browser, you chose: …"** — not "your vote", not "your ballot". **A line that read like a record would contradict a
promise made two screens away**, and this project has already spent two rounds learning what happens when a sentence and the
system disagree.

**`M3` becomes 5**, because sign out withdraws "no account lifecycle" from the out-of-scope list — **the second time a
Customer request has removed an item from that list, and both times the removal is recorded rather than the list quietly
updated.**

---

## 044 — 1 December 2026 — the remembered choice cost the system nothing, and sign out proved itself by replay

**Two features, and both were checked against the property they could have broken rather than only against their own
behaviour.**

**`CR-D23` — the remembered choice.** `CR-13` lets the system record **which accounts** voted, never **which option**. So the
memory lives in the browser: per form, written and read by the client alone. **Proved rather than asserted:** a test walks
every `.js` under `src/server/src` and fails on `localStorage`/`remembered-choice`, the unlinkability tests are untouched,
and a network walk of the post-refresh reload carried **the label in none of four requests**. **The voter got their memory
and the record kept its guarantee** — the two were never in conflict once "who needs to hold this fact" was asked properly.

**`CR-D24` — sign out.** The important half is that it must **end the session on the server**, because **a control that says
"sign out" and leaves a live session is a lie**. Proved the only way that counts: **capture the cookie, sign out, replay it**
— `403 not_administrator` for the administrator's, `401 not_signed_in` for a voter's. **An old reference now resolves to no
requester**, which is the property, not the status code.

**A statement died because the product moved under it:** *"You stay signed in until you close the browser. There is no
sign-out."* It was true for four rounds and became false in one commit. **The sentence and its test were deleted together**,
because **a document that keeps a statement the system has outgrown is the same class of error as a screen that makes a
false claim** — and this project has had to fix that twice today already.

**Two counts that move together everywhere else diverge exactly once:** **seventeen operations, sixteen refusal codes**,
because sign out is not an entitlement decision and has no refusals. The check now says so in a comment, **so the next reader
does not "fix" the mismatch.**

**One limitation recorded rather than hidden:** after a reload the client cannot read its own sign-in state — there is no
session-state operation, by design — so the header shows **Sign in** while the cookie is live, and the cast card invites a
ballot the server would refuse. **The person is not misled about their vote**; **the header overstates how signed out they
are.** It is written down as the next defect instead of being left to be found.

**189 tests pass, the three checks pass, accessibility unchanged at 30 / 2 / 1.**

---

## 045 — 1 December 2026 — the recorded defect came back as a request, which is what recording it was for

**Five requests. The first is the limitation written into `docs/09` §8.15 one round ago — and the Customer has now met it.**

**`CR-D25`.** After a reload the header said **Sign in** while the cookie was live, and the cast card invited a ballot the
server would refuse. **I recorded it as the next defect instead of hiding it, and the next review asked for exactly that
fix.** That is the loop working: **a defect written down can be scheduled; a defect absorbed quietly comes back as "why is
this still broken" with no history and no owner.** The mechanism is **operation 18, `GET /api/session`**, and **it refuses
nobody** — which is why **eighteen operations and sixteen refusal codes are both correct.** The tidy "they should match"
change would break both, and the API document now says so.

**`CR-D27` is the one with a real correctness trap, and it is in the rounding.** A bar chart of vote shares looks like
decoration and is actually **arithmetic shown to a person as fact.** Three rules: *the percentage and the count are text* so
the picture is decoration; *the displayed percentages add to 100* with the remainder to the largest count; *a zero total shows
0% and 0 votes* rather than a division or an empty bar pretending to be data. **A results display whose parts do not sum to
the whole is a counting error presented as a fact**, and no one would ever catch it by looking at a bar.

**`CR-D29` needed a distinction the previous two passes had not made.** This is the third time the same question has been
asked — *fewer things on the screen* — and the three answers are now different and complete:

| pass | does | why it was not enough alone |
|---|---|---|
| notes audit (`CR-D8`) | **removes explanations** | leaves a screen where the same fact appears twice |
| guidance (`CR-D21`) | **adds orientation as structure** | adds something, removes nothing |
| this pass (`CR-D29`) | **removes repetition** | could only be seen once the other two were done |

**And the reason the third was needed is that the first two were right.** With the prose gone and the structure in, what
remained was **one fact stated twice** — a thing neither pass was looking for, because one was hunting words and the other
was hunting silence.

**`CR-D26`** keeps the remembered choice unmissable and alive past the form's close, and **keeps it in the browser** —
`CR-13` forbids the system holding it, and **the persuasive case for moving it does not outweigh a property the Customer
already accepted as a named limitation.** **`CR-D28`** fills the sign-out control.

**`M3` stays 5.** Operations reach **eighteen**; refusal codes stay **sixteen**.

---

## 046 — 1 December 2026 — the measurement caught an invisible focus ring, which is exactly what it is for

**`v0.9.0-rc.3`: operation 18, the result bars, the filled sign-out control, and the repetition pass.**

**The one that matters is not a feature.** `CR-D28` made the sign-out control **white-filled with navy text** — the Customer
asked for it and it looks right. The header's focus styling is a **white** ring. **A white ring on a white button is 1:1:
invisible.** The accessibility measurement failed **A3 and A21, 15 of 125 focus stops**, and named the control.

**No assertion would have found that.** The button existed, had the right label, sat in the right place, and answered a
keyboard user on Enter. **What it did not do was show where the focus was** — which is the difference between usable and
navigable for anyone who cannot see the cursor. The fix is a **two-tone ring**: a white 2 px gap and the structure-navy 3 px
outline outside it, so it reads **against the button's own white fill and against the deep-blue band**. Re-measured: 0
failures.

**This is the third time in this round of work that a measurement caught what an assertion could not** — the flags rendered
as letters, the settings screen stating a provider was absent while displaying it, and now a focus ring painted in the colour
of the thing it was painted on. **Each was invisible to every check that asks "does this element exist and say the right
thing".**

**And the result bars are arithmetic, so they are tested as arithmetic.** A percentage display whose parts do not sum to the
whole is **a counting error presented to a person as fact**, and nobody would spot it in a bar chart. The remainder goes to
the largest count; the unit tests pin normal, tied, zero and many-row distributions and assert the displayed integers sum to
exactly 100. **A zero total says `0%` and `(0 votes)`** — no division, no empty bar dressed as data.

**Operation 18 makes the count divergence permanent and correct: eighteen operations, sixteen refusal codes**, because
reading and ending a session are not entitlement decisions. **The tidy "they should match" change would break both.**

**194 tests pass, the three checks pass, accessibility 30 / 2 / 1 with zero focus-ring failures.**

---

## 047 — 1 December 2026 — the code goes into registration, and red stays the delete button's

**Four more. The second is the one worth recording, because it is a colour decision and this project has broken one of those
twice.**

**`CR-D30` closes a gap `CR-16` left open, and it is a limitation being *removed* rather than accepted.** `CR-16` made account
creation public and the Customer accepted that the phone is unverified — **as a limitation, not as a goal.** With the code
step in registration the account **does not exist until the number is proved**, using the **same code path** as sign-in:
`000000` while no provider is active, a texted random code when one is, **single-use and expiring**. **Two operations: 19
starts a pending registration, 14 changes to complete it.** The catalogue becomes **nineteen**, and **no new refusal code is
expected** — a wrong code reuses `wrong_sign_in_code`, a taken number is still `phone_taken` **before** a code is wasted.

**`CR-D31` brings the `000000` line back with a red reminder for the administrator, and the two subtleties matter more than the
feature.**

1. **The third-party warning does not come back.** `CR-D22` removed *"anyone who knows a phone number can sign in to it"*, and
   the Customer has asked for the **fact**, not the accusation. **What returns is that no provider is set — nothing about who
   could exploit it.** Restoring the stronger sentence would be **re-reading a removed disclosure into a new request**.
2. **Red is the delete button's colour, and this reminder is not destruction.** Two rounds ago **one accent doing five jobs
   merged titles with status badges**, and the fix was to make each colour mean one thing. **The same mistake with red would
   be worse**, because red is the one colour a person is supposed to read as "this cannot be undone". The reminder gets
   **its own attention colour**, and the delete confirmation keeps the only red.

**It is also the only line on a voter's screen addressed to the administrator** — acceptable because it is **instructional,
not a claim**, which is the line `FR-28` has always drawn: the interface may tell someone what to do; it may not tell them
something false about the system.

**`CR-D32`** puts the person's name in the header, and **`CR-D33`** seeds one **demo** form at first start — **specified
rather than implemented quietly**, because **a store that seeds itself is a behaviour an operator has to know about**, and a
seeded form named like a real election is the kind of thing that ends up in a demo labelled as real data.

---

## 048 — 1 December 2026 — sixty tests stopped describing the system, and that is what a fixture failure is

**`CR-D30` put the code step into registration.** Operation 14 stopped taking a name and a phone number and became a
completion step; operation 19 starts it. **Sixty-odd acceptance tests then failed, and every one of them was right to fail** —
they described a system that no longer exists. **A fixture is a claim about the system, and a fixture that still passes after
the behaviour changes was never checking the behaviour.**

**The migration is the work, and it is mostly one helper.** `createAccount` became two steps, so **sixty tests healed in one
place** — which is the argument for a shared helper that no one has to be told about. The tests that talk to the **screen**
needed more: `client-flow.register` now drives *name and phone → Send the code → code → Create my account*, because that is
what a person does.

**Three fixture changes are worth recording because they are stronger statements, not weaker ones.**

1. **`TST-32`'s column audit** now names **`pending_registration`** as a second place a phone number lives — **and says why it
   is not a regression: the row is deleted the moment the code is accepted.** The old assertion would now be false; the new
   one states the property that still holds.
2. **The delivery-count tests** had to learn that **registration issues a code**, so a fixture leaves one delivery behind. The
   record is cleared explicitly and the reason is in the helper, **because clearing it automatically would erase the very
   record some tests are about.**
3. **`TST-37`'s operation-14 probe** now runs the real two-step flow. A probe that sends a name and a number is **correctly
   rejected as an input error** — which proves the route exists and proves nothing about the operation.

**One check needed a real fix, not a fixture fix:** Check B's recording composition built the accounts service **without the
delivery binding** the composition root gives it, so operation 19 faulted. **A composition that differs from the real one is a
test of a different system**, and the failure was the only thing that revealed it.

**And one deliberate non-reversal:** `CR-D31` brought the `000000` **fact** back and `CR-D22`'s removal of the **third-party
warning** still stands. A test now asserts **both** — the fact present, the warning absent — because **"the warning came back"
would be the easiest wrong reading of the request.**

**200 tests pass; nineteen operations, sixteen refusal codes; accessibility 30 / 2 / 1.**

---

## 049 — 2 December 2026 — THE CUSTOMER ACCEPTED THE SYSTEM. `v1.0.0`.

**The Customer's words:** *"好这个项目ok了 我验收了"* — the project is acceptable; I have accepted it.

**This is the first acceptance in this project's life**, and it is the only thing that turns a version number into a
promise. `VERSIONS.md` says `1.0.0` is given **when a round is accepted**, and no round had been until now.

**What was accepted: `v0.9.0-rc.9` at commit `ad1f8e7`** — nineteen operations, seventeen refusal codes, eleven screens,
200 passing tests, both contract checks passing with recorded deliberate-violation runs, and an accessibility measurement
of 30 pass / 2 partial / 1 fail with the three findings the design itself records.

**What acceptance does NOT mean, and this is written down so nobody has to infer it:**

| accepted | not accepted |
|---|---|
| the delivered behaviour, as the Customer met it | that `A17`, `A12` and `A13` are fixed — they are the design's recorded findings |
| the two named limitations `T-2` and `T-17` | that the phone is verified, that a receipt exists, or that `T-19` (the stored provider token) is acceptable in a release build |
| the customer-removed disclosures (`CR-D22`, `CR-D31`) | that the interface should keep saying nothing about verification — **`CR-D22` carries the reversal condition** |

**The acceptance begins the contract's fulfilment phase**, which is what the Customer named next: *"后续合同履行bug修复"* — from
here, the work is **contract-consistent bug fixing**, not scope change. **A new feature now needs a change request; a defect
does not.**

**What is released as `1.0.0`:** everything that exists at `ad1f8e7`, plus the documentation corrections made in the same
commit as this entry. **Nothing about the code changes between `rc.9` and `1.0.0`.**

