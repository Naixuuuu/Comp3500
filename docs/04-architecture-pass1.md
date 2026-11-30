# 04 — Architecture, pass 1 of 3: the structural proposal

| | |
|---|---|
| Document | A3 — architecture, **pass 1 of 3**: the structural proposal, provisional |
| Version | 0.1 (pass 1) |
| Status | **Proposal, for pass 2 to attack.** This is not the settled architecture. No decision record is written in this pass. The design prompt and journal entry 014 require three passes, each changing the previous one; this document is expected to be contradicted, and `docs/04-architecture.md` and `decisions/ADR-n.md` are pass 3's deliverables. |
| Prepared by | `dg-design`, architect, design group |
| Prepared for | pass 2 (`dg-design`), then `dv-impl`, `dv-verify`, `dg-ux` and the round gate |
| Platform | **Fixed by the Customer, not a design choice:** Node.js with the Express framework (`CR-14`; constraint C-3). How Express is used — routing, middleware, error handling, what sits beneath it — is the design's decision. |
| Architecture rule | **Fixed by the Customer:** the separation is named, the reason stated, at least one rejected alternative recorded with its reason, and at least one boundary expressed as an executable check that can fail (`CR-15`; constraint C-4). No pattern name is mandated (journal entry 014). |
| Input | `docs/01-requirements.md` v4 (14 requirements, frozen); `docs/02-specification.md` v2.0 (36 functional requirements, 5 non-functional requirements, constraints C-1 … C-5); `docs/03-use-cases.md` v2 (13 use cases, revalidated); `docs/00-glossary.md` v4; `process/01-journal.md` entries 013, 014 and 015; `process/prompts/dg-design.md`; `process/How-We-Build-It.pdf` page 4 (the three iteration passes) |
| Vocabulary | `docs/00-glossary.md` is canonical and is used unchanged. This document shortens "the record of which accounts have cast a ballot" — the separate record FR-36 permits — to **the cast record**; it is that record and nothing else. |
| Date | 30 November 2026 |

**How to read this pass.** §1 proposes the separation. §2 argues why it suits *this* problem, from the 36 functional requirements and the 5 non-functional requirements rather than from general practice. §3 says where every rule is decided and what backs it up. §4 records the alternatives considered and why each lost. §5 defines the boundary this proposal intends to make checkable, what the check would do, and what would make it fail. §6 writes down the three weakest points in the proposal itself, for pass 2 to attack. §7 lists what pass 1 deliberately leaves provisional and the defects found in the documents read. Nothing here is settled; a reader who disagrees should read §6 first.

---

## 1. The separation proposed

### 1.1 Name of the separation

**Layered MVC**: Model–View–Controller with an **application-service layer** inserted between the controller and the model, and **Express confined to an HTTP edge**. The model is itself split into two parts that answer different questions: a pure domain part (rules and values) and a persistence part (records, schema, transactions). A composition root wires the parts together; it is not a layer that requests flow through.

The customer suggested MVC and then corrected the record to say that MVC is not mandated (journal entry 014). This proposal keeps the MVC vocabulary because the model, the view and the controller are genuinely different kinds of work here, and it adds one part — the application-service layer — because the requirements force work that neither a classic controller nor a classic model can own: a refusal order that spans several records, and transactions that span several records. The reason is argued in §2; the alternative that would have done without the service layer is in §4.1.

### 1.2 The parts, what each is responsible for, and what each is forbidden to do

The locations are **provisional directory names**, proposed so that the boundary in §5 can be stated against something concrete; pass 3 fixes the module documentation.

| Part | Provisional location | It is responsible for | It is forbidden to do |
|---|---|---|---|
| **HTTP edge** | `src/web/` | Owning Express: creating the application, the route table, the middleware chain (JSON bodies, cookies, request context), the terminal not-found handler, the Express error-handling middleware, and static delivery of a later browser client. It translates an Express request into a plain request context and a controller's returned result into an HTTP response. | No business rule; no refusal decision; no phase check; no entitlement check; no data access; no transaction; no store import; no second routing or dispatch mechanism under or beside Express (CR-14); no interface sentence invented here |
| **Controllers** | `src/controllers/` | One per documented operation. Validating the *shape* of the request (present, well formed), calling exactly one application service, and mapping the service's typed result to a view model plus an HTTP status and refusal code. | No data access; no transaction; no rule, no refusal order and no phase decision of its own; no Express request or response objects and no Express import; no store import; no interface wording beyond mapping a code to the view |
| **Views** | `src/views/` | The response representation: building the body from the service result, selecting the fields that may cross (masked phone number only, refusal code, phase, countdown interval, counts), and serialising it. If the later UX design asks for server-rendered pages, this part renders them from the same view models. | No business rule; no data access; no service import; no full phone number or account value in any response; no decision about who may see a count or whether a ballot is accepted |
| **Application services** | `src/services/` | The use-case operations: the entitlement check, the refusal order of `docs/02-specification.md` §3.0 for each operation, the one clock sample per operation, the transaction scope, the orchestration of domain rules and repository reads/writes, the mapping of a store outcome to a refusal code, and the retry/contention rule where one is needed. It returns a typed result — a success view model or a refusal code — and never an HTTP object, a response body or a sentence. | No Express import and no knowledge of HTTP; no store driver import and no SQL; no rendering; no interface wording; no direct response writing |
| **Domain model** | `src/model/domain/` | The pure rules and values: the one phase function (not open / open / closed from two instants and one sampled instant), ballot validation predicates and the order in which its refusals are decided, option-set rules, the count-availability rules, the refusal-code vocabulary, the masked-phone value type, the instant and nonce value types. | No I/O at all: no store, no clock read, no randomness, no delivery, no Express, no environment, no logging; no text a person reads |
| **Persistence model** | `src/model/persistence/` | The stored records and the schema: the record definitions, the constraints that hold at all times (unique, referential, append-only), the repository reads and writes, the transaction runner, and the durability of a committed record. It is the only part that imports the storage driver. | No business rule, no refusal decision, no entitlement check, no HTTP, no Express; it reports facts (a row, an absent row, a uniqueness rejection, a referential rejection) and does not decide what they mean |
| **Composition root** | `src/main.js` (with wiring beside it) | Building the Express application and the store; binding ports to adapters chosen by configuration (clock, random source, sign-in-code delivery, store); provisioning the administrator identity out of band; starting the server. It is the only place allowed to import every part. | No business rule; not reachable through the delivered interface; a test-only binding is never in the release configuration |

### 1.3 The dependency rule, and Figure 1

A module may import only along the edges below. There are no upward edges and no cycles.

| From | May import | Why |
|---|---|---|
| HTTP edge | controllers | The edge calls operation handlers; it does not call services or the model |
| Controllers | services, views | Each controller calls one service and maps its result through a view |
| Views | nothing project-specific except presentation helpers inside `src/views/` | A view must not import a rule or a record; it is given a safe view model |
| Services | domain model, persistence repositories and transaction runner, ports (clock, random source, delivery) | The service is the only part that composes a rule with a read or a write, and the only part that opens a transaction |
| Domain model | nothing project-specific | Pure rules and values |
| Persistence model | domain value types (instants, identifiers, nonces) and the storage driver | Records hold values; the persistence part is the only importer of the driver |
| Composition root | every part and every adapter | Wiring only |

**Figure 1 — the dependency structure.** The figure is specified as a node-and-edge list, so it can be drawn without further decisions; it is a **sketch in the charter's sense only in that it is not rendered here**, and its content is exact. Nodes: *HTTP edge (Express)*, *Controllers*, *Views*, *Application services*, *Domain model*, *Persistence model*, *Composition root*. Edges (all one-way, downward in this list): HTTP edge → Controllers; Controllers → Services; Controllers → Views; Services → Domain model; Services → Persistence model; Persistence model → Domain model; Composition root → every node. The HTTP edge has no edge to Services, Domain or Persistence; the Persistence model has no edge to Services or to the edge; the Domain model has no outgoing edge.

### 1.4 How Express is used

The platform is fixed, so Express is not chosen around the design; the design is shaped so that Express does what it is good at and nothing else:

1. **One Express application, one route table.** `src/web/app.js` creates the Express application; `src/web/routes.js` registers one route per documented operation, in one place. The Express router is the only path-matching mechanism: there is no hand-written dispatcher, no custom matcher and no second HTTP server handler beneath it. TST-37 can enumerate the Express route table and show that every documented operation is registered through it.
2. **Middleware does transport work only.** Body parsing, cookie parsing and a request-context middleware (request identity for diagnostics) are Express middleware. No business rule, entitlement check or phase rule is middleware; putting those in middleware is the rejected alternative in §4.2.
3. **Refusals are values, not exceptions.** A service returns a typed result; the controller maps a refusal code to the response. The Express error-handling middleware exists for unexpected faults and for a request that reached no route; it must never be the path by which a specified refusal is produced. This matters because a refusal must leave nothing changed, and a transaction result is the reliable guarantee of that, while a caught exception is not.
4. **What sits beneath Express** is the rest of the separation (§1.2). Express itself sits on Node.js's HTTP server; that is the platform, not a second dispatch layer.
5. **Express version and middleware set** are a design decision for pass 3, not this pass.

### 1.5 Where the view is in an HTTP service

The customer has not fixed an interface shape, and the UX artefact is produced after the architecture. This proposal therefore defines the view part as **the response-representation boundary**, which is true under either shape the UX design may choose:

- today, the server's operations produce JSON view models; the view part builds them from the service outcome and serialises them;
- if the UX design asks for a browser client served by this server, the client's assets are static files served by the Express edge and the server-side view part remains the response representation for the operations the client calls;
- if the UX design asks for server-rendered pages, the same view part renders them from the same view models.

In all three shapes, the view part decides **what a response may contain** (field whitelist, masked phone number, refusal code, phase and countdown fields, counts) and never decides **whether** something is allowed or **what the rule is**. The interface wording itself belongs to the UX artefact (`docs/06-ux-design.md`, a later deliverable); what this part guarantees is that the server has one representation boundary instead of each controller writing its own body.

### 1.6 Why MVC is still a fair name

The model is the rules and the records; the view is the response representation; the controller is the per-operation mapping. The service layer is the one addition to the shape the customer suggested, and it is added for a requirement-driven reason (§2), not for taste. The customer's correction says a pattern name is not required; the name is used because it is the clearest description of the parts, not because it is an acceptance criterion.

---

## 2. Why this separation suits this problem

### 2.1 The work the 36 functional requirements demand, and where each kind must live

The requirements are not 36 independent handlers. Read together, they demand six kinds of work, and each kind has a different natural owner. The separation exists to give each kind exactly one home.

| Kind of work the requirements force | Functional requirements that force it | Why it must live where the proposal puts it |
|---|---|---|
| **Admission and refusal order.** A request is admitted or refused in a fixed order that mixes entitlement, existence, phase, option validity and prior-vote state. The order is observable; the tests assert it. | FR-4, FR-8, FR-9, FR-11, FR-12, FR-13, FR-14, FR-17, FR-18, FR-21, FR-22, FR-24, FR-25, FR-29, FR-30, FR-31 | The order spans the sign-in state, a stored voting form, two stored records and a pure rule; a controller cannot own it without becoming the business layer, and a model cannot own it without knowing the sign-in state and the refusal codes. It belongs to one **application-service operation per command**, where it can be read in one function and exercised without HTTP. |
| **All-or-nothing transitions across records.** The single-ballot rule marks an account on a voting form and records a ballot in one commit; deletion and casting must not lose a ballot to each other. | FR-3, FR-5, FR-6, FR-7, FR-18, FR-19, FR-20, FR-27; NFR-1, NFR-3 | Only a layer that owns both the rule and the transaction can make these true. That is the application service (one transaction per operation) over a persistence part whose constraints are declarative (the uniqueness and referential rules are the second line, §3). |
| **Properties of the stored records, including absences.** A ballot carries no account value; the cast record carries no ballot value, time or sequence; counts are made from the recorded ballots; the only personal data is a name and one phone number. | FR-5, FR-32, FR-34, FR-35, FR-36; NFR-2, NFR-4 (part) | These are properties of *what is stored*, not of a request path. Only the persistence model can make them true and inspectable; only the model can be reviewed once and keep them true when new operations are added. A separate record definition and schema is the only place an absence can be proved. |
| **Derived values and phase rules.** The countdown, the open and closed phase, the freezing of options, the availability of a count and the count itself are derived from stored values and one clock sample; several requirements must agree on them. | FR-1, FR-2, FR-10, FR-11, FR-12, FR-15, FR-16, FR-20, FR-21, FR-22, FR-29, FR-30 | One pure domain function per rule, called by the services, is the only way several operations cannot disagree. If the countdown, the ballot acceptance and the change refusals each computed the phase, they would eventually differ at a boundary; the tests at the closing instant would then fail for a reason no one can locate. |
| **What a response may contain, and honesty of its text.** Every interface shows a masked phone number; no interface claims the phone is verified; the simulated code is shown until release. | FR-15, FR-16, FR-23 (display), FR-28, FR-33; NFR-4 (part), NFR-5 | This is presentation work, not a rule about records. It belongs to the view boundary, so there is one place where the full phone number is removed and one place where the honesty of interface text can be audited. If it sat in controllers, each operation would repeat it and one would eventually omit it. |
| **The platform surface itself.** The system must run on Node.js with Express, and the HTTP surface must be Express's, not a hand-rolled dispatcher's. | CR-14 / C-3 | The Express edge is the only part that may import Express. Everything beneath it is testable without HTTP, and no second routing mechanism exists for the platform requirement to be satisfied only nominally. |

### 2.2 The five non-functional requirements, and the one place each can be true

| NFR | What it demands | The part where it can be true | Why no other part can make it true |
|---|---|---|---|
| **NFR-1** — single-ballot integrity under concurrent attempts | Any number of simultaneous attempts by one account on one voting form yields at most one recorded ballot, the rest refused `already_voted` | Application-service cast operation + persistence unique constraint (§3.2) | A rule in a controller would run per request with no shared atomic step; a rule only in a domain function would be pure and could not mark anything; only one transaction over one uniqueness constraint can decide simultaneous attempts |
| **NFR-2** — ballot–account unlinkability | No stored value pairs a ballot with its account, including by order or timing | Persistence record definitions (absence of account, time and sequence values) + the service signatures that write them (§3.4) | Only the stored-record definition can make an absence; a service that never passes the account to the ballot write is the second condition |
| **NFR-3** — durability of recorded ballots | A ballot present before a stop and start is present after | Persistence (durable commit) | No upper part may hold authoritative ballot state; the edge, controllers and services hold only request-scoped state |
| **NFR-4** — personal-data minimality and masking | One name and one phone number per account; every interface shows the phone masked | Persistence schema (one phone column) + view boundary (masking) | The schema controls what is stored; the view controls what is shown; neither can do the other's job |
| **NFR-5** — honest presentation of the phone step | No message claims the phone is verified; the step is described as a sign-in-code check | View boundary, with the UX message table as the text source | A rule in the domain would be a claim not a sentence; a controller would repeat wording; one representation boundary is auditable |

### 2.3 The two fixed constraints shaped the edge, not the core

- **C-3 / CR-14** fixes Node.js and Express. The proposal accepts that and makes Express the **edge**: it owns routing, middleware and HTTP error handling, and nothing beneath it imports Express. That is what makes the platform requirement and the separation compatible instead of one being satisfied by hiding the other.
- **C-4 / CR-15** requires the separation to be chosen, recorded with a rejected alternative, and enforceable by a check. The dependency rule in §1.3 is deliberately the kind of rule a program can check (§5): it is about imports between named parts, not about a directory aesthetic. The check is the subject of pass 3's TST-38; pass 1 states what it will do and what would make it fail.

### 2.4 What this buys that a flatter design would not

The short answer is that the requirements keep making the same two demands — **one order** and **one commit** — across many operations. A flatter design (classic MVC with active-record models, §4.1) puts each operation in charge of remembering the order and the commit; the requirements would then be true only as long as every new controller remembered both. This separation puts the order in one service operation per command and the commit in one transaction per operation, and puts the record-level properties in one schema. It costs parts and indirection (a real cost, §4.1), and it buys the ability for a reviewer and an executable check to see where each rule lives.

---

## 3. Where each invariant is enforced

### 3.1 Every rule the specification makes: the one place, and the second line

The table covers all **36 functional requirements**, all **5 non-functional requirements**, and the two constraints that shape delivery (**C-3**, **C-4**). "Second line" means a runtime mechanism that still holds when the first is wrong or bypassed; where none exists, the table says so rather than inventing one, and names the evidence instead.

| Rule | What must hold | The one place it is decided | Second line of defence, or evidence where none exists |
|---|---|---|---|
| **FR-1** | Several voting forms coexist and stay independent | Persistence: one record set keyed by a form reference; every service operation takes one form | Referential scoping: options, ballots and cast records all reference their form; no global mutable state |
| **FR-2** | A voting form presents only its own options | Form-read service: options fetched by form reference; view maps labels | The option record carries its form reference (referential constraint) |
| **FR-3** | A ballot names one option of its form and is recorded | Cast service one transaction: validates then writes the ballot with its form and option | Schema: the ballot's option reference is constrained to belong to the same form |
| **FR-4** | A ballot with no option, a foreign option or several options is refused and records nothing | Cast service policy, in the §3.0 order, using domain predicates | The schema cannot store an invalid form–option pairing; a refusal ends the transaction before any write |
| **FR-5** | Every count is made from the recorded ballots | Count service: one aggregate query over the recorded ballots | No stored count exists anywhere; the view receives the aggregate, never computes it |
| **FR-6** | Recorded ballots survive a stop and start and remain after closing | Persistence: a committed ballot is durable | Durable store with all records on disk; no in-memory authoritative ballot state; TST-6 is the evidence |
| **FR-7** | An accepted ballot is never lost to a concurrent deletion | Cast service and delete service, each one transaction; the delete counts recorded ballots inside its transaction | Schema: a form cannot be deleted while a recorded ballot references it; the cast against a deleted form fails (referential rule) |
| **FR-8** | An administrator can sign in as administrator | Identity service: credential verification; sign-in state issued on success | Credential verifier stored (salted, slow); entitlement read only from the sign-in state |
| **FR-9** | An administrator creates and views forms; a missing form is refused | Form service: write/read; refusal code mapping | Schema: required values present; one read path |
| **FR-10** | Options can change before opening | Form service: one transaction that replaces the whole option set after the phase check | The transaction and one write path; no second route writes options |
| **FR-11** | Options cannot change once the form has opened | Domain phase function, consulted by the form service before the write | One write path for the option set; boundary check keeps the write below the service |
| **FR-12** | No change after the closing time | The same phase function, consulted by every form-change operation | One write path per change operation; the tests at the closing instant |
| **FR-13** | A form holding recorded ballots cannot be deleted | Delete service: count inside the delete transaction, refuse `form_has_ballots` | Schema: the restrict rule between recorded ballot and voting form |
| **FR-14** | Create, change and delete are refused to a non-administrator | Service entitlement policy, first in the §3.0 order | Every administrator operation goes through a service; the boundary check forbids controllers from reaching the store, so no controller-side shortcut exists |
| **FR-15** | Before opening, the phase is stated and no countdown value is shown | Service supplies the phase from the sampled instant; view renders it | One domain phase function; the view cannot compute a phase of its own |
| **FR-16** | While open, the countdown targets the closing time and reads zero at it | Service supplies phase and remaining interval from the one sampled instant; view renders and the client ticks it | One domain phase function; the client display is never the authority |
| **FR-17** | No ballot before the opening time | Cast service: phase check before the write | Same phase function; refusal ends the transaction before a write |
| **FR-18** | One account casts at most one ballot on one form (sequential attempts) | Cast service: reads the cast record, inserts it and the ballot in one transaction | Schema: unique constraint on (form, account) in the cast record |
| **FR-19** | Simultaneous attempts still produce at most one recorded ballot | The same one transaction; the schema unique constraint decides the loser | **No independent runtime second line exists.** The unique constraint and all-or-nothing commit are the mechanism; TST-19, with a test arrangement that makes the attempts genuinely simultaneous, is the direct evidence (§3.2) |
| **FR-20** | A changed closing time is the countdown target and the acceptance boundary | Form-change service writes the instant; every read samples the stored instant | One phase function reading the one stored instant; no cached closing time |
| **FR-21** | From the closing time no ballot is accepted without administrator action | Cast service samples the clock on every request and checks the phase | One phase function; no stored "closed" flag that could disagree with the stored instant |
| **FR-22** | A closed form cannot be reopened | Form-change service refuses **every** change after the closing time | Only one write path sets the closing time; no other operation writes it |
| **FR-23** | A sign-in code is generated for the account phone, shown on screen until release, and recorded | Identity service generates the code; the delivery port delivers it by the configured route; audit records it | Delivery adapter boundary (simulated/release); audit record; TST-23 |
| **FR-24** | Sign-in completes only when the correct code is presented | Identity service: code digest check; sign-in state issued only on success | Sign-in state is the only thing entitlement reads; a wrong code does not change it |
| **FR-25** | A ballot requires a completed voter sign-in on an account | Cast service: entitlement check from the sign-in state first | The identity comes only from the sign-in cookie resolved by the edge/identity service; no request field names an account |
| **FR-26** | At release, real delivery is used and the code is not shown | Delivery adapter chosen only at composition; release adapter returns no code to the interface | Release configuration check (TST-26) and the adapter boundary |
| **FR-27** | A delivery failure is reported, recorded and recoverable by re-issue | Identity service: typed delivery outcome, audit record, administrator re-issue operation | Deterministic failing-adapter arrangement for the test; audit record; TST-27 |
| **FR-28** | The system never presents the phone as verified | View boundary and the UX message table; services return codes, not claims | Message audit (TST-28) over every message the interface defines |
| **FR-29** | The live count is visible only to the administrator while the form is open | Count service: entitlement and phase checks before computing | One count producer; no other response carries a count |
| **FR-30** | The final count is visible to a signed-in account after closing | Count service: sign-in state and phase checks | Same count producer; the refusal codes come from the same policy |
| **FR-31** | An administrator creates an account with a unique phone number | Account service: write; uniqueness outcome mapped to `phone_taken` | Schema: unique constraint on the stored phone number |
| **FR-32** | The only personal data held is a name and one phone number | Persistence schema: the account record's fields | Inspected set of record types; no other record type holds voter personal data (NE-3) |
| **FR-33** | Every interface shows the phone number masked | View boundary: the one masking function; only the masked value leaves | Single response-representation path; TST-33 |
| **FR-34** | The phone number is used only within the sign-in step (identification and delivery) | Persistence: the one phone field on the account; identity service: lookup and delivery only | Recorded inspection enumerating every use (NE-1) |
| **FR-35** | A recorded ballot carries no account-identifying value | Persistence: the ballot record's definition (no account, phone or derived value); cast service: the ballot write is given no account value | TST-35 inspection; the record review in the data model (pass 3) |
| **FR-36** | The cast record and the ballots cannot be correlated by value, order or timing | Persistence: neither record carries a pairing value, a time or a sequence, and no audit event records a cast | TST-36 correlation check; the schema-review rule that no future column may add one |
| **NFR-1** | Single-ballot integrity under concurrent attempts | Same as FR-19: cast service one transaction + cast-record unique constraint | No independent runtime second line; TST-19 is mandatory evidence |
| **NFR-2** | Ballot–account unlinkability | Same as FR-35 and FR-36: the persistence record definitions and no cast audit | TST-35 and TST-36; the review rule |
| **NFR-3** | Durability of recorded ballots | Persistence: durable commit | TST-6; the stop/start arrangement (§3.5) |
| **NFR-4** | Personal-data minimality and masking | Persistence: one phone number column; view: masking | TST-32, TST-33, NE-3 inspection |
| **NFR-5** | Honest presentation of the phone step | View boundary and the UX message table; no claim anywhere else | TST-28 message audit |
| **C-3 (CR-14)** | Node.js with Express as the HTTP surface, no hand-rolled dispatcher beneath it | The Express edge: one application, one route table, all operations registered through Express | TST-37 route-registration check; the boundary check in §5 forbids Express below the edge |
| **C-4 (CR-15)** | Named separation, stated reason, recorded rejected alternative, checkable boundary | This document (pass 1) and the settled architecture and records (pass 3) | TST-38: the executable boundary check of §5, with a recorded negative run in which the boundary is deliberately broken and the check fails |

**The test ids are the ones the specification already names.** The evidence for each functional rule is the test the specification assigns to its functional requirement (`docs/02-specification.md` §7.1): `TST-1` … `TST-36` for FR-1 … FR-36 in order; `TST-37` for C-3 and `TST-38` for C-4. The NFR rows share those tests exactly as the specification records (NFR-1 with TST-19 and TST-18, NFR-2 with TST-35 and TST-36, NFR-3 with TST-6, NFR-4 with TST-32 and TST-33, NFR-5 with TST-28). This pass invents no test id and claims no test has run.

### 3.2 The single-ballot rule (FR-18, FR-19; NFR-1) in detail

This is the requirement most likely to be quietly weakened, because the recorded ballot carries no account (FR-35), so the stored ballots cannot themselves refuse a second one. The design puts the guard in one step:

1. The request reaches the controller; the controller calls **one** cast service operation with the form reference, the named option(s) and the sign-in state resolved from the cookie. No account value comes from the request.
2. The service opens **one transaction** through the persistence transaction runner, samples the clock **once**, reads the voting form and asks the domain for the phase and option decisions in the §3.0 order.
3. The service reads the **cast record** for (voting form, account). If it exists, it returns `already_voted` and writes nothing. This read is a readable refusal, **not the guard**: two simultaneous attempts can both pass it.
4. The service inserts the **cast record** for (voting form, account). The persistence schema makes that pair unique: a second insert for the same pair is rejected by the store itself.
5. Only after step 4 succeeds does the service insert the **recorded ballot** — voting form, option, and a random nonce. The ballot record has no account, no phone, no time and no sequence (§3.4).
6. The transaction commits. If any step fails, it rolls back and neither record exists; a uniqueness rejection at step 4 is mapped to `already_voted`, a losing simultaneous attempt. A store-contention outcome restarts the whole transaction from step 2; it never resumes from the stale read of step 3.
7. The service returns a typed result; the controller maps it to the response through the view; the view carries no ballot reference (there is none to carry).

**What enforces it.** The declarative unique constraint on the cast record inside the transaction is the enforcement point; the transaction boundary is what makes the guard sufficient, because the ballot and the mark cannot be separated. **What backs it up:** nothing independent — and the design says so. The read in step 3 is a convenience, the rollback is part of the same mechanism, and the only independent evidence is TST-19, which is mandatory. The test arrangement must make two attempts genuinely simultaneous, not merely consecutive: on a single-process server the design intends a test-only pause point between step 3 and step 4 (a composition binding, not a customer-visible operation), so that both attempts pass the read and reach the uniqueness constraint. §6 records why this is one of the weakest parts of the proposal and what pass 2 should attack.

### 3.3 Cast and delete at the same moment (FR-7; ES-3)

Both operations are application-service operations, each one transaction. The delete service counts the recorded ballots of the form **inside** the delete transaction and refuses `form_has_ballots` if any exist. The persistence schema additionally restricts deletion of a form while a recorded ballot references it, so a cast that commits in the window between the count and the delete causes the delete's write to fail rather than the ballot to disappear. If the deletion commits first, the cast's insert references a form that no longer exists and the cast is refused `form_not_found`. Both outcomes are the ones FR-7 allows. The test arrangement for the "same moment" case attaches to the same pause point as §3.2.

### 3.4 Unlinkability and personal data: the records, and the seams around them

The proposal does not yet fix the data model (that is pass 3), but the structural claims are these:

1. **The recorded ballot** holds the voting form, the option and a random nonce, and nothing else. It has no account or phone value, no value computed from either, no time and no sequence.
2. **The cast record** holds the voting form and the account, and nothing else. It has no ballot value, no nonce, no option, no time and no sequence.
3. **No third record of a cast exists.** The audit trail is for sign-in-code delivery events, not for ballots.
4. **The cast service's ballot write takes no account value at all.** This is a structural seam: the service call that writes the ballot cannot carry the account even by accident, because the persistence function's inputs do not include one.
5. **The view boundary never emits a ballot value or an account value**, and the full phone number is removed there; the phone number is stored only on the account and is read only by the identity service for identification and delivery (FR-34).

The design's second line here is the inspection evidence the specification already names: TST-35 and TST-36 for the records, and the recorded inspection for the phone number's uses (NE-1). A future column that adds a pairing, time or sequence value is a change to the decision record, not a migration.

### 3.5 The five test arrangements (ES-2) and where each attaches

| Arrangement the specification needs | Where this proposal attaches it |
|---|---|
| Control of the system's notion of the current time | A clock port owned by the services, bound at composition: the system clock in release, a controllable clock in the test composition. The domain never reads a clock. |
| A way to give a voting form a known opening and closing time | The ordinary form-creation and closing-time-change operations; no test-only route. The tests drive the delivered operations. |
| A way to make sign-in-code delivery fail deterministically | The delivery port's adapters; a test-composition adapter fails a chosen delivery. It is never reachable through the interface and never in the release configuration. |
| Simultaneous ballot attempts, and a delete at the same moment as a cast | Real concurrent requests plus the test-only pause point between the cast record's read and its insert (§3.2); the delete arrangement uses the same seam. |
| A stop and start with the stored records preserved | The durable store and a process restart against the same store; no authoritative in-memory ballot state. |

Pass 2 should attack the pause point in particular: a test seam that does not exist in the release path is a design decision (ES-6 allows it only if it is not customer-visible), but if the seam makes the test pass without the production path being able to fail, TST-19 is not evidence.

### 3.6 What a second line is here, and what it is not

A test is not a second line of defence. The table in §3.1 distinguishes a runtime mechanism (a schema constraint, a single write path, a durable commit) from evidence (a test id or inspection). Where the proposal claims a second line, it is a mechanism that holds independently of the code path; where it claims none — FR-19 — it says so. This distinction is the same one CR-13 makes when it records that the duplicate guard is one step deep.

---

## 4. Rejected alternatives

### 4.1 Primary alternative — classic active-record MVC, with the controller calling model classes that own their own persistence

**How it would work.** Models are classes with the storage built in: a voting-form model with find/create/change/delete methods that talk to the store, an account model, a ballot model, and a cast-record model. A controller (an Express route handler) checks the request, calls the relevant model methods, and sends the response, perhaps through a view. This is the shape most people mean by "MVC", and it would satisfy the customer's first suggestion (before the correction) without adding a fifth part. It is the closest real alternative to this proposal, not a straw man.

**What it does better.** It has fewer parts and fewer files; a small application can be understood end to end in one sitting. The four CRUD-shaped requirements (FR-9, FR-10, FR-13, FR-31) would be quick, and the model methods would be reusable. The customer explicitly floated MVC, so it is also the easiest shape to explain to the gate. Its cost advantage is real; this proposal pays a service layer and a composition root that the alternative would not need.

**Where it breaks against this problem.** Each of the following is a requirement this proposal is built around, not a general design preference:

1. **The refusal order (§3.0) would have no single owner.** FR-4, FR-17, FR-18, FR-21 and FR-24 put entitlement, form existence, phase, option validity and prior-vote state into one observable order for a single request. With controllers calling model methods, the order becomes the order of the calls in the controller, repeated per operation; a model-level refusal cannot see the sign-in state, and a sign-in check in the controller cannot see the phase. The one function the tests could read would not exist, and the observable order could differ between operations.
2. **FR-19 / NFR-1 would have no transaction owner.** The active-record shape makes each model save its own statement. The single ballot and the cast-record mark would be two saves; wrapping them in a transaction would force the controller to open the transaction and know the store — making the controller a persistence layer and leaving the guard untested outside HTTP.
3. **FR-7 would have no cross-record invariant owner.** Cast and delete touch different models; the protection is a property of the pair, and the active-record shape has no place to express "you cannot delete a form while a ballot refers to it" except in the delete method's own check, which races.
4. **FR-35 and FR-36 would be harder to keep true.** Active-record associations invite the ballot model to relate to the account model; even with discipline, the record's definition would be entangled with the persistence framework's conveniences (generated identifiers, timestamps, lazy account references). The unlinkability requirement is an **absence**, and the alternative has no single record definition to review for absence.
5. **FR-32, FR-33 and FR-28 would be spread out.** Models returning full records and controllers serialising them makes it easy for a response to carry a full phone number (FR-33) or a claim about the phone (FR-28); there is no representation boundary to whitelist fields, and no one place to audit the words.
6. **Testing the rules would require HTTP or a live store.** Every acceptance criterion about a refusal or an atomic transition would be tested through a controller and the database; a TST-19 arrangement would require inventing a seam inside the controller.

**The specific reason it lost.** It has no layer that owns a transaction across records, and no layer that owns the refusal order — the two requirements that this system's integrity rests on (FR-19/NFR-1 and §3.0) — so it would satisfy each requirement locally and hold them only by convention. The reason is not that it has fewer layers: the proposal's extra layers are justified by those two owners, and the alternative's simplicity is the thing this proposal deliberately pays for.

### 4.2 Second alternative — business rules as an Express middleware pipeline

**How it would work.** Each rule is an Express middleware function in a route's stack: verify the sign-in, load the voting form, check the phase, validate the option, check the cast record, record the ballot and mark the account, and send the response. Express's composition is the architecture; a route is the ordered list of rules.

**What it does better.** It is the most idiomatic Express use, reuses cross-cutting checks naturally, and needs no service layer or controller classes. For the many operations that share the entitlement check, the pipeline would be concise.

**The specific reason it lost.** The refusal order would become middleware registration order, which is invisible in the operation and easy to change; a new route could silently omit the cast-record check (the one guard FR-19 rests on), and the transaction would have to span middleware calls whose async boundaries and error paths make rollback unreliable. It also scatters response writing: each middleware could send a refusal, so there is no single view boundary for FR-33 and FR-28. Its advantage — idiomatic Express composition — is kept in this proposal for transport middleware only, never for rules.

---

## 5. The boundary I intend to make checkable

### 5.1 The boundary

**B-1 — data access is a service-layer privilege.** The Express edge, controllers and views must not read or write stored records, open or commit a transaction, or import the persistence part or the storage driver. Data access happens in the application services (through the persistence part) and in the persistence part itself.

**B-2 — Express is an edge, not a core.** Express may be imported only by the HTTP edge and the composition root. Controllers, services, views and the model must not import Express and must not receive Express request or response objects.

Together they express one property: **the parts that decide rules cannot reach the records directly, and the parts that decide rules do not know the HTTP framework.** That is the boundary this proposal offers to `CR-15`/C-4. It is a prohibition on two layers, not a description of a directory layout.

### 5.2 What the check would do

An executable boundary check (TST-38; the file name is pass 3's decision, proposed as `tests/architecture/layers.test.js`) would run in the delivered tree, without starting the server, and do the following:

1. **Define the layer map.** Every source file under `src/` is assigned to exactly one declared part from §1.2 (edge, controllers, views, services, domain model, persistence model, composition root). The check fails if a source file belongs to none, to more than one, or to a directory the map does not declare. This prevents hiding data access in an unclassified helper.
2. **Read every source file's module imports** by static parsing, without executing the application. It resolves relative imports to files under `src/` and classifies package imports by name.
3. **Apply the rules**:
   - the persistence part may be imported only by services and the composition root;
   - the storage driver may be imported only by the persistence part and the composition root;
   - the transaction runner may be imported only by services (and the composition root for wiring, if wiring needs it);
   - Express may be imported only by the edge and the composition root;
   - the edge may import only controllers; controllers may import services and views; services may import the model; the persistence part may import the domain part and the storage driver; the domain part imports nothing project-specific;
   - no import may run against the dependency direction in §1.3, and no cycle across parts is allowed;
   - an import that cannot be resolved statically, or a dynamic import whose target is not a literal, makes the check **fail** rather than be skipped (fail closed).
4. **Report** each violation with file, line and the rule broken, and exit non-zero. A clean run reports the layer map and a pass.

### 5.3 What would make the check fail, and the negative run

The check fails on any of these, and each is a real way someone could break the boundary:

| Deliberate break | Rule that catches it |
|---|---|
| A controller imports the persistence repository to save a ballot itself | B-1 |
| A controller imports the storage driver and runs a statement | B-1, driver rule |
| A service imports Express to read the HTTP request body | B-2 |
| A middleware function contains a phase check or a cast-record check | it must live outside the edge, so importing the model or the persistence part from the edge fails B-1 (and the layer map) |
| A view imports the services to decide whether a count may be shown | view rule |
| A new helper file in `src/utils/` reads the store and is imported by controllers | layer-map completeness fails first, then B-1 |
| An import target is computed at run time so the static parse cannot see it | fail-closed rule |

**The negative run** (required by C-4 for TST-38) is planned as: (1) run the check on the delivered build and record a pass; (2) introduce one prohibited import in a controller (for example an import of the persistence repository), run the check and record the failure with its file and rule; (3) introduce a second prohibited import in a service (Express), run and record; (4) revert both, run and record the pass again. The four recordings go in the round's evidence pack. The check is therefore not a directory listing: moving a file into a differently named folder does not help, because the layer map and the resolved imports still have to satisfy the rules, and an unresolved import fails.

### 5.4 What the check cannot prove

The check proves the **dependency direction**, not the placement of behaviour. It cannot see that:

- a controller maps codes honestly rather than deciding a refusal;
- a service contains a real rule rather than forwarding a raw record to a controller that then decides;
- a view is the only place a full phone number could appear (a controller could pass a full value straight to the edge if the edge serialised it — the edge's own code is not covered by an import rule);
- the boundary is kept in code that is generated or loaded from outside `src/`.

These limits are real and are recorded in §6 as one of the three weakest points. The check is still worth having because it rules out the failure mode that is most likely and most damaging: a new route or controller reaching the store directly and by-passing the transaction, the refusal order and the uniqueness guard. Pass 2 should decide whether a second, behavioural check is needed (for example a runtime assertion that every operation's response passes through the view part) and whether that second check can fail meaningfully.

### 5.5 The platform half: TST-37

C-3 requires the HTTP surface to be Express's, not a hand-rolled dispatcher's. The proposal makes this checkable the same way: TST-37 starts the delivered system with its documented command, enumerates the routes registered on the Express application, and asserts that every operation in the interface reference is registered through Express and answered through it. A second custom dispatcher would either fail that enumeration or be visible as a route bypassing the Express route table. Pass 3 makes this check concrete; pass 1 records it as the platform half of the same enforcement idea.

---

## 6. What pass 2 should attack — the three weakest points of this proposal

These are written by this pass, not discovered by pass 2. Pass 2 must find at least one thing wrong with pass 1; the list below is the material most likely to produce that finding, but it is not a substitute for pass 2's own criticism.

### W-1 — The boundary check is a dependency check, not a behaviour check

**Why it is weak.** The check in §5 can pass a design in which the service layer is a hollow pass-through: a controller could receive raw facts from a service and decide the refusal code itself, and every import would still be legal (the controller imports only services and views; the branch that decides `already_voted` is not an import). Similarly, a "service" could be a thin forwarding module and the real orchestration could live in a controller that only calls imported functions. The check cannot distinguish *where a decision is made* from *which module a call goes through*, and the layer map is only as honest as the directory names.

**What would show it.** Take a passing build and move one refusal decision from a service into a controller without changing any import — the check still passes, and the boundary claim is false. Or write a deliberately hollow service (returns the store facts) and a controller that decides refusals, and see the check pass.

**What pass 2 should decide.** Whether to narrow the boundary claim (for example to the one boundary the check can actually prove: "no data access above the service layer"), or to add a behavioural check (a runtime path assertion that every refusal code is produced inside a service; a response-shape check that only the view writes a body), or to accept the narrower claim and say so. Pass 2 should also attack whether the layer map itself can be gamed by renaming directories.

### W-2 — The single-ballot guard's atomic step under a Node.js single-process server

**Why it is weak.** The guard in §3.2 is one transaction plus a unique constraint, and the proposal does not yet say **how the transaction runner keeps one transaction's statements from being interleaved with another request's** on a single-process event loop. If the storage driver is synchronous, the event loop serialises handlers and the concurrency test may not genuinely exercise the uniqueness constraint; if the driver is asynchronous, a transaction can be interleaved or a connection can be shared unless the runner is explicitly a unit of work. The test-only pause point in §3.5 may make TST-19 pass by arranging an interleaving the production path never produces, or may be the only thing that makes the constraint run at all. CR-13's cost is that this is the one step; the proposal has no independent second line, so the arrangement has to be honest.

**What would show it.** Remove the unique constraint and run TST-19 with the pause point: if the test still passes, the test is not testing the guard. Run two simultaneous requests without the pause point on the intended store and see whether the guard is exercised at all. Inspect the transaction runner: is there any asynchronous suspension between the cast-record read and the commit that could admit another request?

**What pass 2 should decide.** The transaction-isolation model (single writer and a transaction that is not interleaved, or a queue, or synchronous statements), whether the pause-point seam is legitimate under ES-6, and whether TST-19 can fail for the right reason. If it cannot, the honest conclusion is that the guard is untested, not that it works.

### W-3 — Unlinkability and personal data are asserted here but not yet designed

**Why it is weak.** §3.4 states the structural claims (no account on the ballot, no pairing, no cast audit, the cast service's ballot write takes no account), but the actual record definitions and response types are pass 3. A pass that says "the schema makes it impossible" without yet having a schema is provisional by definition. Two specific risks: the persistence layer's conveniences could reintroduce a generated identifier, a creation time or an account association on the ballot or cast record, which the strict reading of CR-13 forbids (journal entry 009; FR-35/36); and the view boundary's promise about masked phone numbers depends on a response type that does not exist yet — a controller could pass a full account record to a view that serialises it, and no import rule would notice.

**What would show it.** Write the provisional record definitions and the response shapes; then ask of each field whether an inspector could pair a ballot with an account by value, order or timing, and whether any interface could show the full phone number. Walk the cast operation's call chain with the actual signatures and check that no account value reaches the ballot write.

**What pass 2 should decide.** The provisional record definitions and the service signatures for the cast, delete and count operations; the response field whitelist for the view; and where the masking rule lives — the proposal currently lists a masked-phone value type in the domain part but leaves the actual masking of responses to the view part, and pass 2 should decide whether one of those owns it. If the schema cannot make the absences structural, the whole NFR-2 claim moves.

---

## 7. What pass 1 deliberately leaves provisional, and what it found in the documents

### 7.1 Provisional by design

These are pass 3's subjects, recorded here so pass 2 attacks them rather than assuming they are settled:

- **The storage engine and transaction runner.** The proposal assumes a single-process, durable store with declarative unique and referential constraints and one transaction per writing operation; the concrete engine, durability settings and transaction isolation are pass 3 decisions.
- **Sign-in mechanics.** How the administrator's credential is verified (a stored verifier), how a voter sign-in code is generated, checked and re-issued, and how the sign-in state is held are pass 3 decisions.
- **The unlinkability records.** The ballot and cast-record definitions, the random nonce, the absence of time and sequence values, and the correlation-test arrangement are pass 3 decisions.
- **The delivery boundary.** Simulated versus release delivery, the failing adapter for the test arrangement, and the release configuration check are pass 3 decisions.
- **Express version and middleware set.** A pass 3 decision (CR-14 leaves both to design).
- **The client and the UX shape.** The UX artefact is later; the view part is defined so that JSON, a static browser client, or server-rendered pages can all use it without changing the rule boundary.
- **The five test arrangements in detail.** §3.5 says where each attaches; the concrete seams are pass 3 decisions and pass 2's targets.

### 7.2 Defects found while reading (reported, not edited)

These are in documents this role must not change; they are reported to the project manager and `ca`.

- **`docs/02-specification.md` §1.1 still says "the 12 frozen requirements".** The requirements are v4 with **14** requirements of record; the header table and §7.1 are correct, but the opening sentence of §1.1 was not updated in revision 2. A reader who trusts the sentence would trace 12. (Line 28 of the file.)
- **`docs/00-glossary.md` still names requirements v3 in its header and version row**, although rule 5 has been amended to allow the customer's platform constraint. The glossary's version table says "aligned with the frozen requirements (`docs/01-requirements.md` v3)", and it has no term for the platform or architecture constraint (the specification itself reports this as X-6). The rules used in this document are the amended rule 5; the header should be brought to v4.
- **`contract/02-contract-terms.md` is only partly realigned to requirements v4.** Its scope table now has CR-14 and CR-15 rows, but its header, its requirements-input row, its "requirement of record" definition and its acceptance-procedure item 1 still say v3 and M1 = 12 / CR-12 … CR-13. `contract/01-specification-negotiation.md` likewise still cites v3 in places. The contract is not this role's document; the specification reports the same gap as X-5.
- **`docs/01-requirements.md` §2 "Numbering" attributes the fourteen requirements to the statement and to CR-12 … CR-13 only**, without saying where CR-14 and CR-15 come from in that paragraph, although the header and §2 note do. It is a wording gap, not a missing requirement.

---

**End of pass 1.** This document is a proposal, not the architecture: pass 2 must contradict it, and pass 3 produces `docs/04-architecture.md`, `docs/05-data-model.md` and the decision records, with every boundary expressed as a check. The rejected alternative to beat is the classic active-record MVC of §4.1, and the boundary offered for `CR-15` is the dependency-direction check of §5, whose value depends on §6's first weakness being answered.
