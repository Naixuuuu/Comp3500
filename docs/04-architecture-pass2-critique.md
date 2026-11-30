# 04 — Architecture, pass 2 of 3: the independent critique

| | |
|---|---|
| Document | A3 — architecture, **pass 2 of 3**: the independent critique of the pass-1 proposal |
| Version | 0.1 (pass 2) |
| Status | **Critique, for pass 3 to answer.** I did not write pass 1 and I have no stake in it. This document is the pass-2 deliverable required by journal entry 014: the proposal taken apart, and at least one thing found wrong with it. Where a finding stands, the revision belongs to `dg-design`; I have edited nothing else. |
| Prepared by | `design-critic`, the independent pass-2 critic (not a member of the design group; no part in pass 1) |
| Prepared for | `dg-design` (pass 3), the project manager's pass gate |
| Input | `docs/04-architecture-pass1.md` v0.1 (the proposal under attack); `docs/02-specification.md` v2.0 (36 functional requirements, 5 non-functional requirements, constraints C-1 … C-5, §3.0 refusal precedence); `docs/01-requirements.md` v4 (14 requirements of record); `docs/03-use-cases.md` v2; `docs/00-glossary.md` v5; `process/01-journal.md` entries 013–016 |
| Date | 30 November 2026 |

**How I read it.** I took the specification, not the proposal's summary of it, as the yardstick. Every finding below names the proposal's section and a short quotation, so the proposer can check the reading against the text. A finding without a pointer would be an opinion; none is given without one. Where I state what the specification requires I cite the requirement, the acceptance criterion or the constraint; where I state what the proposal says I name its section.

---

## 1. What the proposal gets right

Short, and only the load-bearing parts.

1. **The reason for the service layer is argued from this project's requirements, not from general practice.** §2.1 identifies the two pressures the requirements keep applying — one observable refusal order, and one all-or-nothing transition across records — and shows that neither a classic controller nor a classic model can own them without becoming something else. That is the strongest part of the document, and it is the argument §4.1's rejection has to beat.
2. **The rejected alternative is not a straw man.** §4.1 describes classic active-record MVC fairly, states what it does better (fewer parts and files, the four CRUD-shaped requirements quick, easiest to explain to the gate as the shape the customer first floated), and then gives six requirement-specific break points. The reason it lost — no layer that owns a transaction across records and no layer that owns the refusal order — is specific to this problem.
3. **The absences are put in the right place for review.** The ballot that carries no account, the separate who-voted record that carries no ballot, and the "no third record of a cast" rule are properties of stored records, and §2.1/§3.4 put them in the persistence record definitions where an inspector can look for an absence. That is the right home for FR-35/FR-36 even though the definitions themselves are pass 3.
4. **The single-ballot section is honest about being one step deep.** §3.2 says there is "nothing independent" backing the guard, that the unique constraint is the only mechanism, and that TST-19 is mandatory. The proposal does not pretend a second line it does not have, and §3.6's distinction between a runtime second line and evidence is the right distinction for the gate to use.
5. **The refusal order is at least assigned to a part.** §1.2 gives the application services "the refusal order of `docs/02-specification.md` §3.0 for each operation", and §3.1 repeats it per requirement. That is the right place for it; the findings below are about whether the assignment is complete and evidential, not about whether the place is plausible.

Two notes before the findings, so they are not mistaken for approval or omission. (a) §7.2 reports four defects in other documents; I checked them against the versions the proposal cites and they were real there, and the working tree now carries fixes for all four, so I do not count them as design findings. (b) One residual cross-document defect is *not* pass 1's to fix but pass 3 must not inherit it: the glossary's "Requirement of record" row still lists the twelve behavioural requirements and omits `CR-14` and `CR-15`, and its "Frozen requirements" row still says `M3 = 0`; neither is true after the third statement (journal entries 013 and 014). Pass 3's traceability will use the term "requirement of record" and should not copy the twelve-item definition.

---

## 2. Findings

### P2-01 — The single-ballot guard's stated enforcement point is not the step that decides, and TST-19's arrangement manufactures the only case in which it can

**What the proposal says.** §3.2 keeps a read of the cast record before the insert: "The service reads the cast record for (voting form, account). If it exists, it returns `already_voted` and writes nothing. This read is a readable refusal, **not the guard**" (step 3). The insert follows at step 4, and "The declarative unique constraint on the cast record inside the transaction is the enforcement point" ("What enforces it"); the §3.1 FR-19 row says "the schema unique constraint decides the loser". To make TST-19 meaningful, §3.2 proposes "a test-only pause point between step 3 and step 4", because two simultaneous attempts can both pass the read.

**What is wrong.** The pre-read is on the guard path, and in the most likely production ordering it is the thing that decides. If the store serialises the two writing transactions — the natural arrangement for one process with one durable store and one transaction per operation — the second attempt's step 3 runs after the first attempt commits, sees the cast record, and returns `already_voted`. The unique constraint is never consulted. The same is true after a contention restart: step 6 says "A store-contention outcome restarts the whole transaction from step 2; it never resumes from the stale read of step 3", but restarting at step 2 re-executes the read at step 3, which now sees the committed mark. So the stated enforcement point is not on the deciding path in exactly the case the proposal's own process model makes ordinary. The pause point creates the only interleaving in which both attempts pass the read; it requires two concurrently open transactions in one process, which is a property of the transaction runner that §7.1 reserves for pass 3 ("the concrete engine, durability settings and transaction isolation are pass 3 decisions"). The test is therefore not evidence that production uses the constraint; it is evidence that the constraint works when the test forces the one arrangement in which the read is skipped. Remove the constraint and keep step 3, and a serialised TST-19 still passes.

**Pointer.** §3.2 steps 3, 4 and 6 and "What enforces it"; §3.5 "Simultaneous ballot attempts, and a delete at the same moment as a cast"; §7.1 "The storage engine and transaction runner".

**Why it matters.** FR-19 and NFR-1 are mandatory, TST-19 is the only independent evidence (ES-1, and the specification's ES-1 records that the duplicate guard is one step deep on CR-13's cost), and the proposal's own §6 (W-2) says the arrangement "has to be honest". If the test passes through the read, it cannot distinguish a build with the constraint from one without it, and CR-13's reversal condition — a second ballot accepted in testing — is harder to trigger, not easier, because the guard the design claims is never exercised. The ADR that ES-1 requires would also record the wrong enforcement point.

**What would be true if I am right.** A build that keeps step 3 and drops the unique constraint would pass TST-19 as long as the two attempts are serialised, and would only fail when the pause point and a transaction runner permitting two open transactions are both present. A build that removes step 3, attempts the cast-record insert as the first guard step, maps the uniqueness rejection to `already_voted`, and keeps the ballot insert in the same transaction makes the constraint the deciding step under every ordering: TST-19 then needs no test-only seam, removing the constraint makes the test fail for the right reason, and the W-2 removal diagnostic actually distinguishes a guard from a pre-check.

**Severity.** BLOCKING.

---

### P2-02 — The boundary offered to C-4 is a data-access prohibition, but the check can only test imports; the negative run demonstrates the checker, not the boundary

**What the proposal says.** §5.1 defines **B-1**: "The Express edge, controllers and views must not read or write stored records, open or commit a transaction, or import the persistence part or the storage driver." §5.2 makes the executable check "Read every source file's module imports by static parsing" and apply import rules and a layer map. §5.3's negative run is planned as "introduce one prohibited import in a controller (for example an import of the persistence repository), run the check and record the failure". §2.4 says the separation buys "the ability for a reviewer and an executable check to see where each rule lives". §5.4 then concedes: "The check proves the dependency direction, not the placement of behaviour."

**What is wrong.** B-1's prohibition is behavioural; the check's evidence is lexical. A controller that receives raw facts from a service and chooses the refusal code itself performs the work the separation exists to prevent, and every import stays legal — the proposal's own W-1 says so. The negative run inherits the same problem: it introduces an import, not a proved instance of the prohibited work. An unused prohibited import fails the check while the system's behaviour is unchanged, and a behavioural breach with no import change passes it. C-4's evidence standard is "an executable check ... that fails when the prohibited kind of work is performed at the boundary"; the proposed check fails when a forbidden import is present. The two are not the same claim, and the gap is bigger than an unavoidable limit of static analysis: the proposal also uses the check as the reason its rule placement is enforceable (§3.1 FR-14 second line, "the boundary check forbids controllers from reaching the store, so no controller-side shortcut exists"; FR-11, "boundary check keeps the write below the service"), and those second-line claims are unsupported by an import check.

**Pointer.** §5.1 "B-1 — data access is a service-layer privilege"; §5.2 "Read every source file's module imports by static parsing"; §5.3 "introduce one prohibited import in a controller"; §5.4 "The check proves the dependency direction, not the placement of behaviour"; §2.4 "an executable check to see where each rule lives"; specification C-4 evidence (2).

**Why it matters.** CR-15/C-4 is a customer requirement with its own recorded evidence, and the architecture's central reason is that the refusal order has one owner. The check the proposal offers cannot show that the owner is doing the work; a gate that reads §5.2 and §5.4 together will see a boundary narrower than the one named. A negative run that can "fail correctly" on an unused import does not show that the boundary matters — it shows that the checker was built.

**What would be true if I am right.** A passing build with one refusal decision moved from a service into a controller; a passing build with a service forwarding raw records and the controller deciding; a TST-38 that fails on an unused import and passes on a controller that decides `already_voted`. The cheap remedy is a behavioural check: make the typed refusal result constructible only inside the services and the domain (a private construction or a module-private token), keep it readable by controllers and views, and assert on the response path that every refusal carries service/domain provenance; a controller that fabricates one fails. Alternatively, a static check that the refusal-code vocabulary appears only in the parts allowed to produce it. Both can fail and can be demonstrated in the negative run. If the group prefers to keep the import check, then B-1 must be redefined as the import rule it actually tests, the behavioural wording dropped, and the §3.1 second-line claims withdrawn; the proposal cannot have both the broader claim and the narrower check.

**Severity.** BLOCKING.

---

### P2-03 — Unlinkability: the proposal removes the value half of its own NFR-2 target and leaves the order half to nothing, while its own write sequence creates an order channel

**What the proposal says.** §2.2's NFR-2 target is "No stored value pairs a ballot with its account, including by order or timing"; its mechanism column is "Persistence record definitions (absence of account, time and sequence values) + the service signatures that write them". §3.4 says the ballot "has no account or phone value, no value computed from either, no time and no sequence", and the cast record "has no time and no sequence"; §3.1's FR-36 row says "neither record carries a pairing value, a time or a sequence, and no audit event records a cast". §3.2 steps 4 and 5 write the cast record and then the ballot in one transaction.

**What is wrong.** The mechanism answers the value half of the target and not the order half. Omitting time and sequence *columns* does not remove a store's implicit row identifier, its insertion order or its physical layout; those are order values carried by the stored records, and the proposal's own one-transaction write attaches the two records to each other in a fixed order. The point does not depend on which record is written first: any one-transaction guard inserts the two records in some order, so the order channel is a property of the one-transaction write itself, not of the field list. The specification rules the strict reading: "neither the stored values nor their order or timing may correlate the two records, and the CR-13 decision record must state how order and timing are kept from correlating and must carry a test" (FR-36 Notes; journal entry 009). The proposal does not state how, and it cannot leave this entirely to pass 3 because §3.2's guard fixes an order for the two inserts. Calling "The design's second line here is the inspection evidence" (§3.4) also contradicts the proposal's own §3.6: "A test is not a second line of defence."

**Pointer.** §2.2 NFR-2 row "including by order or timing"; §3.4 items 1–2 and the closing sentence; §3.2 steps 4–5; §3.6 "A test is not a second line of defence"; FR-36 Notes (strict reading ruled in journal entry 009).

**Why it matters.** NFR-2 and FR-36 carry a customer-delegated decision and a ruled reading. The proposal says the records "carry no ... sequence", which is true of declared columns and not yet true of the stored records; the most natural order channel between exactly the two records that must not correlate is the write order the guard's own sequence imposes. A pass-3 data model can still fix this, but only if pass 3 knows it must contradict §3.2/§3.4 rather than inherit them.

**What would be true if I am right.** A pass-3 record definition whose inspection — not only a query over declared columns — can read a ballot's position relative to its cast record (an implicit identifier, insertion order, or a shared transaction artefact); TST-36's correlation check over declared values passes while the order channel remains; the claim "neither record carries ... a sequence" is true of the schema and false of the storage. The remedy is a stated mechanism (a record representation with no order-bearing identifier and an order-observable layout, or a store design that does not retain the two inserts' order) or a written accepted limitation with the customer; the strict reading does not permit an unstated deferral.

**Severity.** BLOCKING.

---

### P2-04 — The refusal order's first decision has no declared home: the "identity service" is used as a part but is not one of the seven, and the one concrete cast sequence omits the first code

**What the proposal says.** §3.1 makes "Identity service" the deciding place for administrator credentials (FR-8), the sign-in code (FR-23, FR-24), the delivery outcome and re-issue (FR-27) and the phone lookup/delivery (FR-34); §3.4 says the phone number "is read only by the identity service". §1.2 declares exactly seven parts and no identity part; §1.3's dependency table has no identity service; §5.2's layer map requires every source file to belong to "exactly one declared part from §1.2". §3.2 step 1 has the controller pass "the sign-in state resolved from the cookie", and §3.1 FR-25 says the identity "comes only from the sign-in cookie resolved by the edge/identity service".

**What is wrong.** The part that supplies the first condition in every one of the seven precedence lists — directly as `account_not_found` in the voter sign-in list, and as the sign-in state that decides `not_administrator`/`not_signed_in` in the other six — is named in the enforcement table but not declared in the separation or the checkable map. Its files have no declared home: a new directory makes the check fail on the delivered build (contradicting C-4's "it passes on the delivered build"), and filing them under `src/services/` leaves the dependency table silent about sibling-service imports, the sign-in state and its repository, and the proposal's "one application service per command" claim needing an exception it never states. The sign-in state is "resolved from the cookie" before the service call by the edge or the controller, or by an identity service the part map does not declare; in the first two cases the first input of the order is decided outside the part that owns the order, and in the third the part is undeclared. The one stepwise cast sequence (§3.2) also begins at form read and phase/option decisions: it never checks `not_signed_in`, which the specification's ballot list places first.

**Pointer.** §1.2 parts table; §1.3 dependency table; §3.1 FR-8 "Identity service: credential verification"; FR-25 "resolved by the edge/identity service"; §3.2 step 1 "the sign-in state resolved from the cookie"; §5.2 "exactly one declared part"; specification §3.0 ballot precedence.

**Why it matters.** The refusal order is the architecture's reason for the service layer, it is observable, and the tests assert it; six of seven lists begin with an entitlement refusal and the seventh begins with the account lookup. A design cannot claim the order lives in one service operation per command while the first condition's home is undeclared and the one written sequence omits it.

**What would be true if I am right.** An identity module set that the layer map must either classify as one of the seven or fail; a cast request with no sign-in in which the form read happens before the entitlement decision when implemented from §3.2 rather than from the FR-25 row. Pass 3 must declare the identity operations as services (or as a declared part with its own dependency rules and check rule), state whether the sign-in state is resolved by the edge as an authenticated context or by a service and why that is not an entitlement decision, and put the entitlement check first in every operation's ordered list, including §3.2's.

**Severity.** ADVISORY.

---

### P2-05 — The masking rule has three incompatible homes, and the view cannot both be given a "safe view model" and be the place where the full phone number is removed

**What the proposal says.** §2.1: the response contents belong to the view boundary, "so there is one place where the full phone number is removed". §3.1 FR-33: "View boundary: the one masking function; only the masked value leaves". But §1.2's views row says the view builds the body "from the service result, selecting the fields that may cross (masked phone number only, ...)", §1.3 says the view "is given a safe view model", §1.2 gives the domain "the masked-phone value type", and §1.2 has the controller map "the service's typed result to a view model".

**What is wrong.** The masking rule has three possible homes — the domain value type, the service when it builds the safe view model, and the view's masking function — and the proposal states incompatible things about the view. If the view removes the full number, it must receive it, contradicting §1.3's "safe view model" and making the view a second place that touches full personal data. If the service/domain removes it, §2.1 and §3.1's "one masking function in the view" are false. The controller's "view model" adds a step without saying whether it carries the full or the masked value. The check cannot see any of this; §5.4 itself says "a controller could pass a full value straight to the edge if the edge serialised it — the edge's own code is not covered by an import rule."

**Pointer.** §1.2 views row and domain row ("the masked-phone value type"); §1.3 views "it is given a safe view model"; §2.1 "one place where the full phone number is removed"; §3.1 FR-33 "the one masking function"; §5.4 "a controller could pass a full value straight to the edge".

**Why it matters.** FR-33 and NFR-4 require one enforcement point for masking and a single place TST-33 can audit; the proposal says there is one and describes three. A view that receives a full account value violates the dependency rule's promise and widens the personal-data surface the check cannot cover; a view that receives only a masked value makes the "one place where the full phone number is removed" and "the one masking function" statements false.

**What would be true if I am right.** A build in which the controller passes the full account record to a view that masks it and the layer check passes; or a build in which the service returns the masked value and the view merely serialises it, with §2.1/§3.1's "one masking function in the view" false. The defensible home is the domain masked-phone value type, constructed by the service before the view: the rule is pure, the service already reads the account, and the view then does only the field whitelist and serialisation — which is what "given a safe view model" says. Whichever way pass 3 chooses, §2.1, §1.2's views row, §1.3 and §3.1 FR-33 must be made to say the same thing.

**Severity.** ADVISORY.

---

### P2-06 — Ports and adapters are not among the seven parts, and the check's completeness rule cannot pass a build that contains them

**What the proposal says.** §1.2's composition root binds "ports to adapters chosen by configuration (clock, random source, sign-in-code delivery, store)"; §1.3 lets services import "ports (clock, random source, delivery)"; §3.5 uses "a test-composition adapter"; §5.2 defines seven declared parts and says the check "fails if a source file belongs to none, to more than one, or to a directory the map does not declare".

**What is wrong.** Ports and adapters are used as first-class modules but are not one of the seven parts and have no declared location. Their files must live under `src/`; if they are given a directory of their own, the check fails; if they are filed under services, the dependency rule ("services may import the model") says nothing about ports or external providers and the service layer now contains I/O adapters; if under persistence, the delivery adapter is misfiled; if "beside" `src/main.js` as part of the composition root, the root stops being "wiring only" and its "the only place allowed to import every part" becomes the only place that also contains adapter code. As written, the check cannot pass on the delivered build that contains the adapters the five test arrangements require.

**Pointer.** §1.2 composition-root row; §1.3 services row; §3.5 "The delivery port's adapters"; §5.2 step 1 "exactly one declared part"; §5.2 "services may import the model".

**Why it matters.** C-4's evidence requires the check to pass on the delivered build, and ES-2's test arrangements depend on the clock, delivery and store adapters existing. An unclassified module set makes TST-38 fail before its negative run, or forces a part to be named for convenience and then contradict its stated responsibility.

**What would be true if I am right.** An adapter under a directory the layer map does not declare makes TST-38 fail; or the adapter is filed under services/persistence and the dependency rules then permit an I/O adapter in a part whose responsibility excludes it. Pass 3 must add a ports/adapters classification (or a declared part with explicit rules) to the layer map and the dependency table before TST-38 can be claimed to pass.

**Severity.** ADVISORY.

---

### P2-07 — The controller layer has no requirement-driven job; the proposal's own method does not produce it

**What the proposal says.** §2.1 presents "the work the 36 functional requirements demand" as six kinds of work and names the part where each can be true: the application service twice, the persistence model, the domain model, the view boundary and the Express edge. No row names the controllers. §2.4 summarises the same structure without controllers. §1.1 nevertheless claims "the model, the view and the controller are genuinely different kinds of work here".

**What is wrong.** The proposal's stated method is to argue the separation from the requirements, not from general practice, and by that method no requirement forces a controller. Its work — shape validation, one service call, result-to-status mapping — is either transport work the edge already owns or a short mapping. The claim in §1.1 is asserted, not shown; and the controller is exactly the part where W-1's hollow-service failure would live, so the extra part creates the risk it is supposed to prevent. The table justifies five of the seven parts (the service appears twice); the composition root is at least explicitly declared not to be a layer; the controller is declared a part and is absent from the argument that justifies the others.

**Pointer.** §2.1 table (six rows, no controller); §2.4; §1.1 "genuinely different kinds of work".

**Why it matters.** CR-15 requires a separation chosen for a reason. A part that survives because "MVC" is in the name is the decorative structure journal entry 014 says the customer does not want; the gate will read §2.1 and ask why the controller is absent from the table that justifies the other parts.

**What would be true if I am right.** Removing the controllers and letting the edge call one service and one view per route would change no requirement's enforcement point and lose no specified evidence; the only losses are unit tests the specification does not require. Either the proposal names a requirement-driven controller job (with a reason the edge must not own it), or it drops the part and keeps six.

**Severity.** ADVISORY.

---

### P2-08 — The platform check is narrower than C-3's evidence; the architecture uses Express but does not define the operation surface its own check enumerates

**What the proposal says.** §5.5: "TST-37 starts the delivered system with its documented command, enumerates the routes registered on the Express application, and asserts that every operation in the interface reference is registered through Express and answered through it." The §3.1 C-3 row calls this the route-registration check and adds "the boundary check in §5 forbids Express below the edge".

**What is wrong.** C-3's evidence has four parts: the Node.js runtime assertion; Express declared as a runtime dependency; every documented operation registered on an Express route and answered through the Express application with no hand-rolled dispatch layer; and every documented operation exercised. The proposal's check describes the start command and route registration/answering, but not the Node.js assertion or the declared dependency, and "answered through it" is inferred from registration rather than tested — an Express route whose handler calls a hand-rolled dispatcher would still be registered. The operation set comes from `docs/08-api.md`, an implementation artefact that does not exist at design time, so the architecture does not define the surface it claims to cover. The C-3 row's second line also conflates two prohibitions: the boundary check forbids *imports of Express* below the edge, while C-3 forbids a *hand-rolled dispatch layer beneath Express*, which need not import Express at all.

**Pointer.** §5.5; §3.1 C-3 row; specification C-3 evidence (a)–(d) and CR-14.

**Why it matters.** CR-14/C-3 is a customer requirement. The proposal's structure is compatible with Express, but the evidence it describes is not the evidence the requirement asks for, and pass 3 will inherit the narrowing if it treats §5.5 as the check design.

**What would be true if I am right.** A delivered TST-37 that asserts route registration and a start command but never the Node.js runtime or the declared dependency; a route table that enumerates per-operation paths while the actual request dispatch beneath Express is hand-rolled inside the handlers, which registration cannot see; a check that cannot state which operation set it covers until the interface reference exists. Pass 3 must reproduce C-3's evidence in full in the TST-37 description and name the operation catalogue (or name `docs/08-api.md` as its input and require the check to run against it).

**Severity.** ADVISORY.

---

### P2-09 — Two parts each create the Express application, and the dependency rules permit both

**What the proposal says.** §1.2's HTTP edge is "Owning Express: creating the application, the route table, the middleware chain". §1.2's composition root is "Building the Express application and the store". §1.4 says "`src/web/app.js` creates the Express application". §5.2's rule says "Express may be imported only by the edge and the composition root".

**What is wrong.** Two parts are each responsible for creating the application, and §1.4 puts it in the edge. If the edge builds it, the root's Express import exemption is unnecessary and the root's "Building the Express application" is wrong; if the root builds it, the edge's "creating the application" is wrong and the edge no longer owns the platform. The check's rule permits both arrangements, so the boundary check cannot settle it. This is more than a wording slip: the composition root is "the only place allowed to import every part", is not reachable through the interface, and is the place where an untested second construction of the platform could hide.

**Pointer.** §1.2 edge and composition-root rows; §1.4 item 1 "`src/web/app.js` creates the Express application"; §5.2 Express rule.

**Why it matters.** The dependency map and B-2's exemption describe one arrangement while §1.4 describes another; pass 3's module documentation and TST-38 would inherit a contradiction, and the reader of §1.2 cannot tell which part owns the platform.

**What would be true if I am right.** Two modules in the delivered tree both import Express and both construct an application, or one imports Express for no reason. The fix is a small decision: the edge builds the Express application and the route table, the root starts the server and wires adapters, and the root's Express exemption is removed from §5.2.

**Severity.** ADVISORY.

---

### P2-10 — The view's field whitelist omits the sign-in code, the one response value whose crossing depends on the delivery mode

**What the proposal says.** §1.2's views select "the fields that may cross (masked phone number only, refusal code, phase, countdown interval, counts)"; §1.5 repeats that the view decides "what a response may contain (field whitelist, masked phone number, refusal code, phase and countdown fields, counts)". §2.1, however, lists among the response-content work "the simulated code is shown until release" (FR-23 display). FR-23 requires the code shown on screen until release; FR-26 requires it not shown at release; §3.1's FR-26 row places the release control on the adapter: "release adapter returns no code to the interface".

**What is wrong.** The same value whose crossing changes with delivery mode — the sign-in code — is absent from both field whitelists. If the view does not carry it, the simulated screen cannot show it (FR-23); if it crosses outside the whitelist, the "one representation boundary" claim is false. The release-mode prohibition is placed on the delivery adapter, which is a mechanism but not the response boundary the proposal says decides what crosses; the release serialiser should not have the field at all. §2.1 and §1.2/§1.5 therefore describe different whitelists.

**Pointer.** §1.2 views row; §1.5 "the view part decides what a response may contain (field whitelist ...)"; §2.1 "the simulated code is shown until release"; §3.1 FR-26 "release adapter returns no code to the interface"; FR-23 and FR-26.

**Why it matters.** FR-23 and FR-26 are display requirements with opposite modes; the response boundary is where the mode should be enforced; an omission here is the one-field leak the view part exists to prevent, and TST-26's release check depends on the code not reaching the interface.

**What would be true if I am right.** A release build whose view serialiser still carries a code field that the adapter empties, with TST-26 passing on the adapter alone; or a simulated build where the code is emitted by the controller's mapping rather than the view, leaving two representation paths. Pass 3 must add the sign-in code to the whitelist with its mode rule — present only when the simulated delivery route is bound, absent from the release serialiser — or state that the delivery adapter owns the display and amend §1.2/§1.5's claim that the view decides what crosses.

**Severity.** ADVISORY.

---

### P2-11 — "The cast record" is a new term for a product record, declared in the proposal rather than in the glossary

**What the proposal says.** The header table: "This document shortens 'the record of which accounts have cast a ballot' — the separate record FR-36 permits — to **the cast record**; it is that record and nothing else." The term is used throughout §3.1, §3.2, §3.4 and §5.

**What is wrong.** The glossary is canonical, and its rule 1 says "One concept, one term. Use the canonical term exactly as written. Do not introduce a second name for the same concept"; rule 7 says a term is added only where the concept is decided and must be added "here" — in the glossary — in the same round. FR-36's record has no glossary term; the design introduces one locally and has not had it added. "Cast record" also sits next to "cast a ballot" and "recorded ballot", which the proposal must keep distinct (the ballot is the ballot; the cast record is the who-voted mark). The charter's definition of done requires terminology to match the glossary.

**Pointer.** Header table "Vocabulary"; glossary rules 1 and 7; glossary "Ballot linkability" row; FR-36.

**Why it matters.** A new term in the design document will spread to the data model, the ADRs and the interface documentation; the glossary is the project's defence against two names for one concept, and pass 3 cannot cite a term that does not exist in it. The proposal is otherwise careful with terminology, which makes this the one place where it knowingly departs from the canonical vocabulary.

**What would be true if I am right.** A pass-3 document uses "cast record" while another calls the same record "the who-voted record" or "the voting record" — the drift rule 1 exists to prevent. `ca` should add the term with its banned synonyms before pass 3, or the design should use FR-36's phrase; the proposal should report the term to `ca` rather than declare it locally.

**Severity.** ADVISORY.

---

## 3. The three weaknesses the proposal named against itself

The proposal wrote `W-1`, `W-2` and `W-3` in §6. The self-assessment is not a floor; each is judged here against the findings above.

### W-1 — too generous to itself (under-called)

W-1's description of the mechanism is right: a dependency check is not a behaviour check, and a controller can decide a refusal with every import legal. But it frames the consequence as a limit of static checking and offers pass 2 a menu — narrow the claim or add a behavioural check — as if the proposal had not already used the check as evidence for the rule placement. It has: §2.4 says the check lets a reader "see where each rule lives", and §3.1's FR-14 and FR-11 rows treat the boundary check as the reason no controller-side shortcut exists. So the weakness is not only that the check cannot prove placement; it is that the proposal claims it does. W-1 is also under-called in its proposed narrowing: "no data access above the service layer" is still a behavioural claim an import check cannot prove, because a controller can act on raw records a service returned. The honest narrow claim is the import rule the check actually tests, and adopting it requires withdrawing the rule-placement claims. **Under-called by about one severity band: this should be a BLOCKING finding against the C-4 evidence (P2-02), not a pass-2 choice between optional refinements.**

### W-2 — correct in direction, under-called on the mechanism, slightly too harsh on the seam

The risk W-2 names is real and worth stating: the proposal has not chosen the isolation model, and a test-only pause can make TST-19 pass without the production path being able to fail. But W-2 misses the mechanism that actually decides: §3.2's step 3 pre-read returns `already_voted` in exactly the serialised case a single-process durable store is likely to produce, so the question is not only "what isolation model" but "why is a pre-check on the guard path at all". Removing the read and letting the cast-record insert's uniqueness rejection be the `already_voted` path makes the constraint decisive under every ordering and makes the W-2 removal diagnostic meaningful (P2-01). W-2 is also slightly too harsh on the seam itself: ES-6 permits a test-only composition binding, and a deterministic pause that exercises an interleaving the production path can genuinely reach is legitimate test engineering — the fault is that the proposal has not shown the production path can reach it, and that the test does not need it once the pre-read is gone. **Under-called by one design change (drop the pre-read); over-called by one sentence (the implication that a test-only pause is illegitimate in principle).**

### W-3 — too generous to itself (under-called)

W-3 is right that the data model is pass 3 and that record definitions and response types do not yet exist. But it under-calls by treating as undecided two things pass 1 has already decided badly. First, the one-transaction write of the cast record and the ballot fixes an order, whichever order pass 3 chooses, and that order is the channel the ruled strict reading covers; the proposal's mechanism column answers only the value half of its own NFR-2 target ("including by order or timing"), and §3.4's records are "no time and no sequence" only as declared columns (P2-03). Second, the masking rule already has three incompatible homes, so W-3's "pass 2 should decide whether one of those owns it" understates it: the proposal must retract one of its own statements rather than fill a blank (P2-05). W-3 also calls inspection evidence "the design's second line" in §3.4, which §3.6 says a test is not, overstating the unlinkability evidence by one category. It is not too harsh anywhere. **Under-called by a severity band (it should be BLOCKING for NFR-2) and by two concrete items: the order channel and the masking contradiction.**

---

## 4. What I could not assess, and why

- **The storage engine and transaction runner.** §7.1 leaves "the concrete engine, durability settings and transaction isolation" to pass 3. I assessed the guard's logic under both a serialising runner and a concurrently-transacting one; I cannot confirm which the design will choose, so the pause point's implementability and the exact form of P2-01's remedy are pass-3 decisions. P2-01 holds under either choice because it is about which step decides, not about which store.
- **The interface shape.** `docs/06-ux-design.md` does not exist yet, so I cannot assess the view boundary's fit for FR-16 (displayed countdown), FR-23/FR-26 (code display/release), FR-28/NFR-5 (message audit) or FR-33/NFR-4 (masking) in the chosen UI. P2-05 and P2-10 are about the proposal's internal consistency, not about the final interface.
- **The operation catalogue.** The interface reference (`docs/08-api.md`) is an implementation artefact (charter §4, A7) and does not exist. I cannot check that "every documented operation" in TST-37 corresponds to the use cases, or that the route table can enumerate the way §5.5 assumes; that is why P2-08 is about evidence scope, not about the delivered route set.
- **The Express version and route-table enumeration.** §7.1 leaves the version and middleware to pass 3, so I cannot assess whether the enumeration mechanism TST-37 relies on is available in the chosen version.
- **The five test arrangements' concrete seams.** §3.5 states where each attaches; pass 3 fixes the switches. I cannot assess whether the clock port, the failing delivery adapter and the restart arrangement are implementable in the test composition; that is why the W-2 judgement is about the logic of the arrangements, not their code.
- **The decision records.** `decisions/ADR-n.md` is pass 3's deliverable, and ES-1's ADR (CR-13's decision, alternative, cost and reversal condition) does not exist yet. I cannot assess the reversal condition or the decision matrix; P2-01 and P2-03 are about what the ADR must be able to say.
- **C-1 and C-2.** The text-message delivery service choice/documentation/test script and the accessibility measurement are imposed on delivery and on the design (the UX artefact carries the evidence) respectively; they are outside the structural proposal. I read the proposal's delivery-boundary paragraphs but did not assess C-1/C-2 evidence here.
- **The previous round.** The voided round-1 design is archived and was not used as evidence; this critique is against pass 1 only. Where the proposal repeats an idea from the voided design I have no way to tell, and it does not matter for whether the idea is right.

---

## 5. The one finding I would stake my credibility on

**P2-01.** The proposal says the unique constraint on the cast record is the enforcement point of the single-ballot rule, but its own step 3 returns `already_voted` before the constraint is reached, and the only arrangement the proposal arranges for the constraint to be reached is a test-only pause that forces two open transactions. On a single-process store that serialises writes — the natural way to keep one durable store consistent — the read decides and the constraint is never exercised, so TST-19 can pass for the wrong reason, CR-13's reversal condition cannot be observed, and the architecture records a guard the production path does not use. The fix is not a better seam: it is to remove the pre-read from the guard path and let the cast-record insert's uniqueness rejection be the `already_voted` path. If I am wrong about this, the reason will be that the read can never see the other attempt's commit before the insert — and the proposal's own step 6 (restart at step 2) shows a path on which it can.

---

**End of pass 2 critique.** Per journal entry 016, `dg-design` answers every finding in writing and refuses one only by saying why it does not apply; pass 3 carries the ones that stand.
