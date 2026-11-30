# 04 — Architecture, pass 2 of 3: the revised proposal after the critique

| | |
|---|---|
| Document | A3 — architecture, **pass 2 of 3**: the proposal taken apart and revised; provisional, for pass 3 to settle |
| Version | 0.2 (pass 2) |
| Status | **Revised proposal, for pass 3.** This document answers every finding of `docs/04-architecture-pass2-critique.md` and restates the proposal in full, so it can be read without pass 1. It is still not the settled architecture; no decision record is written here. Pass 3 produces `docs/04-architecture.md`, `docs/05-data-model.md` and `decisions/ADR-n.md`, and must be able to answer "how would you know if someone broke this boundary?" |
| Prepared by | `dg-design`, architect, design group (author of pass 1; answering the independent critic) |
| Prepared for | pass 3 (`dg-design`), the project manager's pass gate, `dv-impl`, `dv-verify`, `dg-ux` |
| Platform | **Fixed by the Customer:** Node.js with the Express framework (`CR-14`; constraint C-3). How Express is used — routing, middleware, error handling, what sits beneath it — is the design's decision. |
| Architecture rule | **Fixed by the Customer:** name the separation, state the reason, record at least one rejected alternative, define a boundary that an executable check can fail (`CR-15`; constraint C-4). No pattern name is mandated (journal entry 014). |
| Input | `docs/04-architecture-pass1.md` v0.1; `docs/04-architecture-pass2-critique.md` v0.1 (11 findings: P2-01 … P2-11); `docs/01-requirements.md` v4; `docs/02-specification.md` v2.0; `docs/03-use-cases.md` v2; `docs/00-glossary.md` v5; `process/01-journal.md` entries 013–016 |
| Vocabulary | `docs/00-glossary.md` v5 is canonical. The record FR-36 permits is called **the FR-36 record** in this document; that is a pointer to the requirement's wording ("the record of which accounts have cast a ballot"), not a new product term. Pass 1's invented short name is withdrawn (P2-11). |
| Date | 30 November 2026 |

**What this pass is.** The independent critic found eleven faults, three of them blocking: the single-ballot guard's deciding step, a boundary check narrower than the boundary it claimed, and unlinkability that did not address order or timing. This document accepts ten findings outright and one in part, changes the proposal where the findings land, and hands pass 3 a new — shorter — list of weaknesses in the revision. §1 summarises what changed. §2 is the revised proposal in full. §3 answers every finding. §4 says what pass 1 got wrong in my own words. §5 writes the new weakest points for pass 3 to attack. §6 reports the residual document defects the critic rightly said pass 3 must not inherit.

---

## 1. What changed, and the answer count

**Findings answered: 10 accepted, 1 accepted in part, 0 refused.** The one partial acceptance is P2-03, where the missing mechanism and the self-contradiction are accepted but one overbroad sentence in the critique is refused with its quotation (§3, P2-03).

The material changes from pass 1:

1. **The single-ballot pre-read is gone (P2-01).** The cast operation no longer reads the FR-36 record first. It attempts the insert; the unique rejection is the `already_voted` path. The unique constraint is now the deciding step under every ordering the design permits; TST-19 needs no test-only transaction seam. This is the most important change in the pass.
2. **The boundary is restated as what is actually checkable, and gains a behavioural half (P2-02).** Data-access confinement is stated as an import rule (B-1a); refusal provenance is stated as a behavioural rule with a minting capability, a verifier at the edge and a negative run that fabricates a refusal (B-1b); the broad "must not read or write stored records" wording and the pass-1 §3.1 claims that used the check as proof of rule placement are withdrawn or narrowed.
3. **Unlinkability states an order-and-timing mechanism and a disclosed limitation (P2-03).** The stored records carry no order-bearing identifier and no time; the ballot is keyed by a random nonce and the FR-36 record by (form, account), so the stored order of each record is not cast order; the one transaction's internal apply order and the store engine's journals are not part of the stored-record surface and are stated as a limitation reported to `ca`, not silently deferred. The "inspection is a second line" sentence is corrected to "evidence".
4. **The identity part is declared (P2-04).** A separate part owns administrator sign-in, voter sign-in start/complete, the re-issue and the resolution of the requester's sign-in state. Every service operation resolves that state first, so the first refusal code in all seven precedence lists has a declared home; the cast sequence begins with `not_signed_in`.
5. **The masking rule has one home (P2-05).** The domain masked-phone value type is the only phone representation a rule part can return; the operation builds the safe view model with it; the view only whitelists and serialises; the contradictory statements are rewritten to say that.
6. **Ports and adapters are a declared part (P2-06)** with their own dependency rules and the layer-map classification the boundary check needs; the check now passes on a delivered build that contains the clock, random, delivery and credential adapters the test arrangements require.
7. **The separate controller part is dropped (P2-07).** No functional requirement forces it. The controller role is the HTTP edge's per-operation handler; the edge's existence is required by C-3, and its mapping work is transport work, not a claimed rule job.
8. **The platform evidence is restated in full (P2-08).** TST-37 now reproduces all four parts of C-3's evidence and runs against a named operation catalogue (the delivered interface reference when it exists, this document's catalogue until then).
9. **One part creates the Express application (P2-09).** The edge builds the application and the route table; the composition root starts the server and wires adapters and does not import Express; the root's Express exemption is removed from the check.
10. **The view whitelist includes the sign-in code with its mode rule (P2-10):** present only while the simulated delivery route is bound, absent from the release serialiser, never supplied by the release adapter.
11. **The invented record term is withdrawn (P2-11).** "The FR-36 record" is a pointer, not a term; the glossary gap is reported to `ca` rather than filled locally.

---

## 2. The revised proposal

### 2.1 The separation, named

**Layered MVC with an Express edge:** the Model–View–Controller separation the customer suggested, with an **application-service layer** between the controller role and the model, an explicit **identity and sign-in-state part**, the model split into a pure **domain** part and a **persistence** part, a declared **ports and adapters** part, and **Express confined to one HTTP edge**. The controller role is not a separate part: it is the edge's per-operation handler (§2.4, P2-07). A composition root wires the parts; requests do not flow through it.

The MVC names remain honest. The **model** is the domain rules plus the records; the **view** is the response representation; the **controller** is the edge's per-operation mapping. The application-service layer is added because the requirements force two kinds of work neither a classic controller nor a classic model can own: one observable refusal order that spans several records, and transactions that span several records (§2.7). The identity part is separate because the first condition of every refusal order is the requester's sign-in state, which has its own records, its own adapters and its own operations (§2.11).

### 2.2 The parts, responsibilities, and prohibitions

Locations are provisional; pass 3's module documentation fixes them.

| Part | Provisional location | It is responsible for | It is forbidden to do |
|---|---|---|---|
| **HTTP edge** | `src/web/` | Owning Express: creating the application, the route table, the middleware chain (JSON bodies, cookies, request context), the terminal not-found handler and the Express error-handling middleware; running the per-operation handler (the controller role: request-shape validation, one service or identity call, provenance check, view call, response emission); serving a later browser client's static files. It translates an Express request into a plain request context and passes only the opaque session reference and request data down. | No business rule; no refusal decision; no phase or entitlement check; no data access; no transaction; no import of the domain, persistence, ports or adapters; no second routing or dispatch mechanism under or beside Express (CR-14); no interface sentence invented here |
| **Views** | `src/views/` | The response representation: the single place that maps a typed operation result (success data or a verified refusal) to an HTTP status and a body, with a field whitelist; serialising safe values only. If the later UX design wants server-rendered pages, this part renders them from the same safe view models. | No business rule; no data access; no import of services, identity, domain, persistence, ports or adapters; no full phone number; no sign-in code in the release composition; no decision about who may see a count or whether a ballot is accepted |
| **Identity and sign-in state** | `src/identity/` | Administrator sign-in (credential verification); voter sign-in start (lookup by the account's phone number, code generation, delivery through the port, audit record); voter sign-in completion (code verification, sign-in state issued); re-issue after a delivery failure; and **resolving the requester's sign-in state** from the opaque session reference for every other operation. It owns the refusal order of the voter sign-in operation itself. | No voting-form, ballot, count or account-CRUD rule; no HTTP and no Express; no rendering and no response writing; no application-service import (it must not call back into them) |
| **Application services** | `src/services/` | One operation per command for forms, balloting, counts and accounts: asks identity for the requester state **first**; then applies the operation's refusal order, samples the clock once, opens one transaction where it writes, calls domain rules and persistence, maps store outcomes to refusal codes, and returns a typed result (safe view data or a minted refusal). | No Express or HTTP objects; no store driver import and no SQL; no rendering or response writing; no interface wording; no direct access to adapters (ports only) |
| **Domain** | `src/model/domain/` | Pure rules and values: the one phase function; ballot-validation predicates and their order; option-set rules; count-availability rules; the refusal-code vocabulary; the refusal **minting capability** and its verifier factory; the masked-phone value type; instant and nonce value types. | No I/O at all: no store, clock read, randomness, delivery, Express, environment, logging; no text a person reads |
| **Persistence** | `src/model/persistence/` | The stored records and the schema: record definitions; constraints that hold at all times (unique, referential, append-only); repository reads and writes; the transaction runner; durability. The only part that imports the storage driver. | No business rule, refusal decision or entitlement check; no HTTP/Express; reports facts (row, absent row, uniqueness rejection, referential rejection) and does not decide what they mean |
| **Ports and adapters** | `src/ports/` (definitions), `src/adapters/` (implementations) | The definitions of the external-effect ports (clock, random source, sign-in-code delivery, credential verifier) and their implementations: system clock, controllable test clock, random source, simulated delivery, release delivery, failing test delivery, credential verifier. Test-composition adapters live here and are bound only at composition. | No business rule; no HTTP/Express; no import of services, identity, views, edge or persistence; no customer-visible control |
| **Composition root** | `src/main.js`, `src/composition/` | Building the store, the adapters, the identity and service objects, the refusal capability distribution (minting to the rule parts, verification to the edge), the views and the edge; provisioning the administrator identity out of band; starting the server. It calls the edge's application factory; it does not import Express. | No business rule; no Express import; no adapter logic beyond construction and binding; not reachable through the delivered interface; a test-only binding never in the release configuration |

### 2.3 The dependency rule, and Figure 1

A module may import only along these edges. No upward edges, no cycles.

| From | May import | Why |
|---|---|---|
| HTTP edge | views, application services, identity | The edge's handler calls one operation and passes its result to the view; it does not call the model |
| Views | nothing project-specific | A view receives safe, plain data; it decides representation, not rules |
| Identity and sign-in state | domain, persistence, ports (definitions) | It reads and writes sign-in records, verifies codes, uses the clock/random/delivery ports |
| Application services | identity, domain, persistence, ports (definitions) | The operation resolves the requester first, then applies rules, records and transactions |
| Domain | nothing project-specific | Pure rules and values |
| Persistence | domain value types, the storage driver | Records hold values; persistence is the only part that imports the driver |
| Ports and adapters | domain value types, external libraries | Adapters implement external effects; they decide nothing |
| Composition root | every part; the adapter implementations | Wiring, capability distribution, start-up only; **not Express** (P2-09) |

**Figure 1 — the dependency structure.** Described as a node-and-edge list so it can be drawn without further decisions; it is a sketch in the charter's sense only in that it is not rendered here, and its content is exact. Nodes: *HTTP edge (Express)*; *Views*; *Application services*; *Identity and sign-in state*; *Domain*; *Persistence*; *Ports and adapters*; *Composition root*. Edges: HTTP edge → Views, Application services, Identity and sign-in state; Application services → Identity and sign-in state, Domain, Persistence, Ports and adapters; Identity and sign-in state → Domain, Persistence, Ports and adapters; Persistence → Domain; Ports and adapters → Domain; Composition root → every node. The HTTP edge has no edge to Domain, Persistence or Ports and adapters. The Domain has no outgoing edge. Identity and sign-in state has no edge to Application services.

### 2.4 How Express is used

1. **One Express application, one route table.** The edge's `createApp` factory creates the Express application and registers one route per operation in the catalogue (§2.5). Express's router is the only path-matching mechanism; there is no hand-written dispatcher, no custom matcher and no second HTTP server request handler beneath it. The composition root calls the factory and starts the server; it does not import Express (P2-09).
2. **Middleware is transport-only.** Body parsing, cookie parsing and a request-context middleware (diagnostics only) are Express middleware. No entitlement, phase, refusal or business rule is middleware; that is the rejected alternative of §2.14.2.
3. **Refusals are values, not exceptions.** An operation returns a typed result; the edge verifies a refusal's provenance (B-1b, §2.13) and the view maps it to a status and body. The Express error-handling middleware exists for unexpected faults and unmatched routes only; it is never the path by which a specified refusal is produced. A refusal must leave nothing changed, which the transaction result guarantees and a caught exception does not.
4. **The controller role is here.** The edge's per-operation handler is the controller of the MVC separation: it validates the request shape, obtains the opaque session reference, calls exactly one operation, verifies provenance, calls the view and emits the response. It is transport work, not a rule home (P2-07).
5. **What sits beneath Express** is the rest of the separation. Express sits on Node.js's HTTP server; that is the platform, not a second dispatch layer.
6. **Express major version and middleware set** are pass 3 decisions (CR-14 leaves both to design).

### 2.5 The operation catalogue

The catalogue is the design's command set, derived from the 13 use cases and the functional requirements. Pass 3's interface reference fixes exact paths and request shapes; until it exists, this list is the input to TST-37. The delivered TST-37 must run against the delivered interface reference and fail if a documented operation is missing from the Express route table.

| # | Operation | Actor / audience | Requirements |
|---|---|---|---|
| 1 | Administrator signs in | Anyone | FR-8; UC-1 |
| 2 | Voter sign-in start (phone number) | Anyone | FR-23, FR-33; UC-8 |
| 3 | Voter sign-in complete (sign-in code) | The started sign-in | FR-24, FR-33; UC-8 |
| 4 | Re-issue sign-in code after a delivery failure | Administrator | FR-27; UC-13 |
| 5 | List voting forms and select one | Anyone | FR-1; UC-3 step 1, UC-9 step 1 |
| 6 | View a voting form: options, phase, countdown | Anyone | FR-2, FR-15, FR-16; UC-9 |
| 7 | View the live count | Administrator while open | FR-29; UC-11 |
| 8 | View the final count | Any completed sign-in once closed | FR-30; UC-12 |
| 9 | Create a voting form | Administrator | FR-9; UC-2 |
| 10 | Change a voting form's options | Administrator, before opening | FR-10, FR-11; UC-4 |
| 11 | Change a voting form's closing time | Administrator, while not closed | FR-20, FR-12; UC-5 |
| 12 | Delete a voting form | Administrator | FR-13; UC-6 |
| 13 | Cast a ballot | Completed voter sign-in on an account | FR-3, FR-4, FR-17, FR-18, FR-19, FR-21, FR-25; UC-10 |
| 14 | Create a voter account | Administrator | FR-31; UC-7 |

The catalogue adds no capability: every operation traces to a use case and functional requirements, and no operation is listed that the use cases do not already require. It replaces pass 1's silence about the surface its platform check claimed to cover (P2-08).

### 2.6 The view boundary and the safe response

The customer has not fixed an interface shape, and the UX artefact is later. The view part is therefore defined as the **response-representation boundary**, and it works under either shape the UX design may choose (JSON operations now; static browser client served by the edge later; server-rendered pages later if the UX asks).

**What the view receives.** Only a **safe view model**, built by the operation that produced the result. The safe model contains: the operation outcome; a refusal code, when the result is a refusal (already provenance-checked by the edge); voting-form presentation data from the rules (name, options, phase, the one-sampled remaining interval); counts only when the count operation authorised them; and a **masked phone value** represented by the domain masked-phone value type, never the full phone number. The phone number is masked in the **domain value type**, constructed by the identity or application operation that reads an account; the view only serialises the value's masked form. There is no masking function in the view and no full phone number in a safe view model (P2-05).

**What the view decides.** The field whitelist, the status-code mapping, and the body representation. The whitelist includes the **sign-in code** with one mode rule: present only while the simulated delivery route is bound, absent from the release serialiser, and supplied only by the simulated delivery adapter. The release adapter does not return a plaintext code to the interface and the release response type has no code field, so a release build cannot show it (P2-10; FR-23, FR-26).

**What the view does not decide.** It never decides that a refusal is warranted, that a ballot is accepted, that a count may be shown, or that a form is open. Those are decided in the rule parts; the view renders the result it is given. If the UX design later asks for server-rendered pages, the same part renders them from the same safe view models.

### 2.7 Why this separation suits this problem

#### 2.7.1 The work the requirements demand, and the part that owns it

| Kind of work | Functional requirements that force it | The one part that owns it, and why no other part can |
|---|---|---|
| **The first condition of every refusal order: the requester's sign-in state** | FR-8, FR-14, FR-24, FR-25, FR-29, FR-30, FR-31 (entitlement); the first entries of the seven §3.0 lists | **Identity and sign-in state.** It owns the sign-in records, the credential verifier and the delivery port; resolving the requester is a read of identity state, and the operation that follows decides the code. Leaving this to the edge (resolve the cookie) or to each service (duplicate resolution) would put the first decision outside the part that owns the order (P2-04). |
| **The admission and refusal order of the other conditions** | FR-4, FR-9, FR-11, FR-12, FR-13, FR-17, FR-18, FR-21, FR-22 (and the later entries of the lists) | **Application services**, one operation per command, after identity resolution. The order spans identity state, a form record, phase, option ownership and prior-vote state; no single other part can see all of them. |
| **All-or-nothing transitions across records** | FR-3, FR-5, FR-6, FR-7, FR-18, FR-19, FR-20, FR-27; NFR-1, NFR-3 | **Application services** (one transaction per operation) over **persistence** (declarative constraints). No edge or controller role can own a transaction across the FR-36 record and the ballot; no domain function can write. |
| **Properties of the stored records, including absences and order** | FR-5, FR-32, FR-34, FR-35, FR-36; NFR-2, NFR-4 (part) | **Persistence** record definitions, with the domain masked-phone value for the one personal value that may leave. Only the record definition can make an absence or a non-ordering statement reviewable. |
| **Derived values and phase rules** | FR-1, FR-2, FR-10, FR-11, FR-12, FR-15, FR-16, FR-20, FR-21, FR-22, FR-29, FR-30 | **Domain** pure functions, called by services. One definition per rule is the only way the countdown, acceptance and change refusals cannot disagree at a boundary. |
| **What a response may contain, and honesty of text** | FR-15, FR-16 display; FR-23 display; FR-26 release mode; FR-28; FR-33; NFR-4 (part), NFR-5 | **Domain masked-phone value** (masking rule) + **views** (field whitelist, mode-gated code, status mapping); UX later owns wording. One representation boundary is auditable; masking cannot be repeated per operation. |
| **The platform surface and per-operation transport mapping** | CR-14 / C-3 | **HTTP edge.** The platform requirement is the reason the edge exists; per-operation mapping is transport work with no requirement of its own, so it is not a separate part (P2-07). |

The separation is not justified by "MVC is respectable". It is justified because the requirements put one order across several record types and one commit across several records, and because four properties of the stored records are absences that only a record definition can make true. Each of those has a named home above.

#### 2.7.2 The five non-functional requirements

| NFR | Where it can be true | Why not elsewhere |
|---|---|---|
| **NFR-1** — single-ballot integrity under concurrent attempts | Cast operation + the unique constraint on the FR-36 record, whose rejection is the `already_voted` path (§2.8) | A rule in the edge runs per request with no shared atomic step; a domain rule is pure and cannot mark anything; only the insert's uniqueness decides simultaneous attempts |
| **NFR-2** — ballot–account unlinkability, including order and timing | Persistence record definitions and keys (§2.9) plus the write signature (no account reaches the ballot write) | Only the records can carry or not carry an order; a service signature is the second condition |
| **NFR-3** — durability of recorded ballots | Persistence durable commit | No upper part holds authoritative ballot state |
| **NFR-4** — personal-data minimality and masking | Persistence: one phone field; domain masked-phone value; safe view models | The schema controls what is stored; the domain value controls what can leave a rule part; neither can do the other's job |
| **NFR-5** — honest presentation | Views and the UX message table; operations return codes, never claims | The domain has no sentences; per-operation wording would diverge; one representation boundary is auditable |

#### 2.7.3 The two fixed constraints

- **C-3 / CR-14** fixes Node.js and Express. The edge owns Express completely — application, route table, middleware and HTTP error handling — and no other part imports Express. The platform requirement is met by the part built for it, not hidden in a hand-rolled dispatch layer.
- **C-4 / CR-15** requires a checked boundary. The boundary of §2.13 has a static half (import confinement) and a **behavioural half** (refusal provenance) with two recorded negative runs, one of which breaks behaviour rather than an import. That is what pass 1 lacked (P2-02).

#### 2.7.4 Every rule's enforcement point, and its second line

The table covers all **36 functional requirements**, all **5 non-functional requirements**, and the two constraints that shape delivery (**C-3**, **C-4**). "Second line" means a runtime mechanism that holds when the first is wrong or bypassed; where none exists, the table says so and names the evidence instead — a test is evidence, never a second line.

| Rule | What must hold | The one place it is decided | Second line, or evidence where none exists |
|---|---|---|---|
| **FR-1** | Several voting forms coexist and stay independent | Persistence: one record set keyed by a form reference; every operation takes one form | Referential scoping of options, ballots and FR-36 records to their form; no global mutable state |
| **FR-2** | A voting form presents only its own options | Form-read operation reads options by form; the view serialises labels | The option record carries its form reference |
| **FR-3** | A ballot names one option of its form and is recorded | Cast operation: domain validation plus the transaction that writes the ballot | Schema: the ballot's option reference is constrained to its form |
| **FR-4** | No-option, foreign-option and multi-option ballots are refused and record nothing | Cast operation's ordered policy (via the domain predicates) | The transaction writes nothing on a refusal; the schema cannot store an invalid pairing |
| **FR-5** | Counts are made from the recorded ballots | Count operations: one aggregate read over the recorded ballots | No stored count exists; the view never computes one |
| **FR-6** | Recorded ballots survive a stop and start and closing | Persistence: a committed ballot is durable | Durable store; no authoritative in-memory ballot state; TST-6 |
| **FR-7** | An accepted ballot is never lost to a concurrent delete | Delete and cast operations, each one transaction; the delete counts ballots inside its transaction | Referential restrict rule between ballot and form |
| **FR-8** | An administrator can sign in | Identity part: credential verification; sign-in state issued on success | Credential verifier stored; entitlement read only from the sign-in state |
| **FR-9** | Administrator creates and views forms; missing form refused | Forms operation: write and read | Required values in the schema; one write/read path |
| **FR-10** | Options change before opening | Forms operation: phase check, then whole-set replacement in one transaction | One write path for the option set |
| **FR-11** | Options frozen once opened | Domain phase function, consulted by the forms operation | One write path for the option set; the refusal tests |
| **FR-12** | No change after closing | The same phase function in every form-change operation | One write path per change operation |
| **FR-13** | A form holding ballots cannot be deleted | Delete operation counts ballots in its transaction | Referential restrict rule |
| **FR-14** | Create/change/delete refused to a non-administrator | Service entitlement policy, first in the order, using identity resolution | One service operation per command; Check A proves the edge cannot import persistence; Check B proves refusals originate in rule parts. The order itself is tested by the refusal tests, not by a check |
| **FR-15** | Before opening, phase stated and no countdown value | Phase function; the operation passes phase to the view | One phase function; the view cannot compute a phase |
| **FR-16** | Countdown targets closing and reads zero at it | The same one-sampled instant; the view serialises the remaining interval; the client ticks it | One phase function; the client display is never the authority |
| **FR-17** | No ballot before opening | Cast operation: phase check before any write | The transaction writes nothing before the decision; TST-17 |
| **FR-18** | At most one ballot per account per form, sequential attempts | Cast operation: the FR-36-record insert's unique rejection is the `already_voted` path | Unique constraint on the FR-36 record's (form, account) key |
| **FR-19** | Simultaneous attempts still produce at most one ballot | The same insert's unique rejection — the deciding step under every ordering (§2.8) | **No independent runtime second line.** The unique constraint and all-or-nothing commit are the mechanism; TST-19 is the direct evidence, with the removal diagnostic of §2.8 |
| **FR-20** | A changed closing time is the countdown target and acceptance boundary | Forms operation writes the instant; every read samples the stored instant | One phase function reading the one stored instant; no cached closing time |
| **FR-21** | From the closing instant no ballot is accepted without administrator action | Cast operation samples the clock per request and checks the phase | One phase function; no stored closed flag |
| **FR-22** | A closed form cannot be reopened | Form-change operation refuses every change after closing | Only one write path sets the closing time |
| **FR-23** | Code generated for the account phone, shown until release, recorded | Identity operation; delivery port; audit record | Delivery adapter boundary (simulated/release); audit record |
| **FR-24** | Sign-in completes only on the correct code | Identity operation: digest check; sign-in state only on success | Sign-in state is the only thing entitlement reads |
| **FR-25** | A ballot requires a completed voter sign-in on an account | Cast operation: identity resolution first | Identity comes only from the opaque session reference; no request field names an account |
| **FR-26** | At release, real delivery and no code on screen | Delivery adapter; **and** the view's mode-gated whitelist has no code field in the release serialiser | TST-26; release adapter returns no plaintext |
| **FR-27** | Delivery failure reported, recorded, recoverable | Identity operation: typed outcome, audit record, administrator re-issue | Deterministic failing-adapter arrangement; audit record |
| **FR-28** | The system never presents the phone as verified | Views and the UX message table; operations return codes, never claims | Message audit (TST-28) |
| **FR-29** | Live count visible only to the administrator while open | Count operation: entitlement and phase checks before computing | One count producer; no other response carries a count |
| **FR-30** | Final count visible to a completed sign-in after closing | Count operation: entitlement and phase checks | Same count producer |
| **FR-31** | Account created with a unique phone number | Account operation: write; uniqueness outcome mapped to `phone_taken` | Unique constraint on the stored phone number |
| **FR-32** | Only a name and one phone number as personal data | Persistence schema: the account record's fields | Inspected record types (NE-3) |
| **FR-33** | Phone shown masked everywhere | Domain masked-phone value constructed by the reading operation; the safe view model carries only it; the view serialises it | The view has no full number and no masking function; only masked values can leave a rule part; TST-33 |
| **FR-34** | Phone used only inside the sign-in step | Persistence: one phone field; identity lookup and delivery only | Recorded inspection enumerating every use (NE-1) |
| **FR-35** | A recorded ballot carries no account-identifying value | Persistence ballot definition; the cast operation passes no account to the ballot write | TST-35 inspection; the record review in the data model (pass 3) |
| **FR-36** | The FR-36 record and the ballots cannot be correlated by value, order or timing | Persistence record definitions and keys: no pairing value, no order-bearing identifier, no time or sequence, no cast audit (§2.9) | The record definition is the second line (absence, not a test); TST-36 is the evidence; the engine-internal residual is a disclosed limitation (§2.9, reported to `ca`) |
| **NFR-1** | Single-ballot integrity under concurrent attempts | The same as FR-19: cast operation, unique rejection | No independent second line; TST-19 with the removal diagnostic |
| **NFR-2** | Ballot–account unlinkability including order and timing | The same as FR-35/FR-36: record definitions and keys | TST-35/TST-36; the disclosed engine limitation |
| **NFR-3** | Durability of recorded ballots | Persistence durable commit | TST-6; stop/start arrangement |
| **NFR-4** | Personal-data minimality and masking | Persistence: one phone field; domain masked-phone value | TST-32/TST-33; NE-3 inspection |
| **NFR-5** | Honest presentation of the phone step | Views and the UX message table; no claim elsewhere | TST-28 message audit |
| **C-3 (CR-14)** | Node.js with Express as the HTTP surface, no hand-rolled dispatch beneath it | The HTTP edge: one application, one route table, every operation registered and driven through Express | TST-37 with C-3's four evidence parts (§2.13.2); Check A's Express-confinement rule |
| **C-4 (CR-15)** | Named separation, stated reason, recorded rejected alternative, checkable boundary | This document and pass 3's settled architecture and records | TST-38: Check A (import-breach negative run) and Check B (forged-refusal negative run), §2.13 |

The evidence for each functional rule is the test the specification already assigns (`TST-1` … `TST-36` in order); the NFR rows share those tests as the specification records; `TST-37` and `TST-38` evidence C-3 and C-4. No test id is invented here and no test has run.

#### 2.7.5 What a flatter separation would lose

A classic active-record MVC (§2.14.1) would put each operation in charge of remembering the refusal order and the transaction; the requirements would then hold only as long as every new route remembered both. This separation puts the order in one operation per command, the commit in one transaction per operation, the absences in the record definitions, and the first condition in a declared identity part. It pays for that with parts and indirection, which is a real cost, argued in §2.14.1.

### 2.8 The single-ballot rule, revised (the P2-01 change)

**The enforcement point is the unique constraint on the FR-36 record, and the insert that the constraint rejects is the deciding step. There is no pre-read of the FR-36 record anywhere on the cast path.**

The operation, in order:

1. The edge handler validates the request shape and passes the opaque session reference, the voting-form reference and the named option(s) to the cast operation. No account value comes from the request.
2. The cast operation asks identity to resolve the requester from the session reference. If there is no completed voter sign-in on an account → `not_signed_in`.
3. The operation samples the clock once and opens one transaction. It reads the voting form; absent → `form_not_found`.
4. The domain decides the phase from the sampled instant: before opening → `form_not_open`; at or after closing → `form_closed`.
5. The domain validates the ballot: no option, or a foreign option → `invalid_option`; more than one (after the ownership check) → `multiple_options`.
6. The operation attempts to insert the **FR-36 record** for (voting form, account). The record's key is that pair, so a second insert for the same pair is rejected by the store. **A rejection here is mapped to `already_voted`**; the transaction rolls back and nothing was written.
7. Only after the insert succeeds does the operation insert the **recorded ballot** — voting form, option, and a random nonce. The ballot record has no account, no phone, no time and no sequence (§2.9).
8. Commit. Any other failure rolls back; a store-contention outcome restarts the whole operation from step 2 (fresh identity resolution, clock sample and form read), never from a stale intermediate read.

**Pseudocode for the operation:**

```
cast(sessionRef, formRef, optionRefs):
    requester = identity.resolveRequester(sessionRef)
    if requester is not completedVoterOnAccount: return refusal(not_signed_in)
    now = clock.sample()
    transaction:
        form = persistence.readForm(formRef)
        if form is absent:             return refusal(form_not_found)
        phase = domain.phase(form.opens_at, form.closes_at, now)
        if phase == not_open:          return refusal(form_not_open)
        if phase == closed:            return refusal(form_closed)
        decision = domain.validateBallot(optionRefs, form.options)
        if decision == invalid:        return refusal(invalid_option)
        if decision == multiple:       return refusal(multiple_options)
        inserted = persistence.insertFR36Record(formRef, requester.account)
        if inserted is duplicate:      return refusal(already_voted)   // the deciding step
        persistence.insertBallot(formRef, decision.option, random.nonce())
        commit
    return success(recorded)
```

**Why this is now the deciding step under every ordering.** In a serialised store the second attempt's insert runs after the first attempt's commit and is rejected by the constraint. With two open transactions the store's uniqueness check rejects the loser at commit. With a contention retry the retried operation re-runs from step 2 and its insert is rejected if the other attempt committed. There is no ordering in which a read can return `already_voted` before the constraint is consulted, because no such read exists.

**TST-19.** The test issues the attempts concurrently (both requests dispatched before either response is awaited), asserts exactly one accepted and every other refused `already_voted`, and a further attempt refused. **No test-only transaction seam is proposed for this test**; the arrangement pass 1 planned is removed. The test's removal diagnostic — drop the unique constraint and re-run — now fails for the right reason, because the second insert succeeds and a second ballot is recorded. The same diagnostic applies to the sequential TST-18, which now also exercises the constraint. The pass-3 decision record required by ES-1 records this enforcement point, the alternative (an account value on the ballot), the cost and the reversal condition.

**What this changes about the guard.** It is still one step deep: there is no independent runtime second line, and the design says so. What changed is that the one step is genuinely the step that decides, rather than a read that happens to run first under the design's own process model.

### 2.9 Order and timing against correlation (the P2-03 change)

`NFR-2` and FR-36 include **order and timing**, not only values (journal entry 009 rules the strict reading). The revised mechanism:

1. **No order-bearing identifier in either record.** The recorded ballot has no auto-increment identifier, no implicit row identifier exposed by any repository query, no creation time and no sequence. Its key is a random nonce, so its stored order is nonce order, not cast order. The FR-36 record has no auto-increment identifier, no time and no sequence; its key is (voting form, account), so its stored order is account-key order, not cast order.
2. **No stored time.** Neither record carries a time; the audit trail records sign-in-code delivery events, not ballot casts; no stored count, no history, no transaction identifier and no commit time is stored.
3. **The write order inside the one transaction is not a stored value.** The cast operation inserts the FR-36 record and then the ballot in one commit, but the records themselves carry no field that says which was inserted first; their stored order is determined by their keys, not by the insert sequence. The shared commit is not a value either record carries.
4. **The stored-record surface is defined, and the residual is disclosed.** The stored records are the records the data model defines and the inspection tests query; the store engine's internal journal, write-ahead log, page allocation and file metadata are **not** the records. Those artefacts can retain write order or commit timing, and no delivered code claims to control them (NFR-3's store is an embedded engine; the customer excluded operational hardening and cryptographic verifiability). This is stated as a **limitation reported to `ca`**, not deferred: the strict reading is met for the stored-record surface; the engine-internal residual is recorded for the customer and, if the customer requires it covered, the design changes.
5. **TST-36 checks the defined surface.** The correlation check runs over the declared values, the stored order of the defined records, and the absence of sequence/time values; the data model (pass 3) defines the inspection surface that the check uses, including the prohibition on selecting implicit identifiers.

**What is still not claimed.** The design does not claim that a person with raw access to the store engine's internal files cannot see that two writes committed together. It claims that the stored records cannot be correlated by their values, their stored order or any stored timing value, and it states the engine residual as a disclosed limitation for the customer — which is the only honest form of the strict reading at this layer (NE-4 says the test cannot prove an absence outside its inspection surface).

**The contradiction P2-03 found is resolved.** Inspection evidence is **evidence**, not a second line of defence. The second line for unlinkability, where one exists, is the record definition: no pairing value, no order-bearing identifier, no time. The evidence is TST-35 and TST-36. §2.7.4's distinction applies to this row as it does to all others.

### 2.10 Cast and delete at the same moment (FR-7)

Both are application operations, each one transaction. The delete operation counts the recorded ballots of the form inside its transaction and refuses `form_has_ballots` if any exist. Persistence additionally restricts deletion of a form while a recorded ballot references it, so a cast that commits in the window between a count and a delete causes the delete to fail rather than the ballot to disappear; if the deletion commits first, the cast's reference fails and the cast is refused `form_not_found`. Both outcomes are the two FR-7 allows. Under a run that serialises writing transactions, the delete's count is the deciding step and the outcomes are still allowed; the referential rule holds for any permitted interleaving and is the schema's guard, not evidence. The test issues a cast and a delete as concurrent requests and asserts that the observable outcome is one of the two allowed ones; it does not claim the referential rule was exercised. If a test-only seam is later judged necessary to exercise the FK path, it must be shown to be an interleaving the chosen runner can reach, as W-2 now says about seams generally.

### 2.11 Identity and the refusal order (the P2-04 change)

**Who decides the first code.** The identity part resolves the requester from the session reference; the application service turns that state into its operation's first refusal code. This splits the first condition into a read of identity state and a decision by the operation, both inside the rule parts. It is not split with the edge: the edge passes the opaque session reference and never resolves or inspects it.

| Operation | First code in the specification's order | Where the state comes from | Where the code is decided |
|---|---|---|---|
| Cast a ballot | `not_signed_in` | Identity resolution | Cast service, step 2 of §2.8 |
| Administrator changes a voting form | `not_administrator` | Identity resolution | Form-change operation |
| Administrator deletes a voting form | `not_administrator` | Identity resolution | Delete operation |
| Administrator views the live count | `not_administrator` | Identity resolution | Count operation |
| Final count | `not_signed_in` | Identity resolution | Count operation |
| Account creation | `not_administrator` | Identity resolution | Account operation |
| Voter sign-in | `account_not_found` | Identity operation's own lookup | Identity operation (then delivery, then code) |

The cast sequence in §2.8 begins with the first code; pass 1's sequence omitted it (P2-04). Every other operation's ordered list in pass 3's decision records will begin the same way. The sign-in state is mutable (a new sign-in replaces the previous one), so an operation resolves it once at its start; a replacement between resolution and commit does not change the operation's decision, which is the same one-sample rule the phase uses (pass 3 records it).

### 2.12 The five test arrangements (ES-2)

| Arrangement | Where it attaches now |
|---|---|
| Control of the system's current time | Clock port defined in ports, system and controllable adapters in adapters, injected at composition; the domain reads no clock |
| Known opening and closing times | Ordinary form-creation and closing-time-change operations; no test-only route |
| Deterministic sign-in-code delivery failure | Failing delivery adapter in the adapters part, bound only by the test composition; never reachable from the interface; never in the release configuration |
| Simultaneous ballot attempts, and a delete at the same moment as a cast | Concurrent requests; the unique constraint decides the duplicate case (§2.8); no test-only seam for TST-19; the cast/delete test asserts an allowed outcome and does not claim the FK rule was exercised |
| Stop and start with records preserved | Persistence durable store and a process restart; no authoritative in-memory ballot state |

No arrangement adds customer-visible behaviour (ES-6). The pause-point seam pass 1 proposed for TST-19 is removed; if any seam is later introduced, it must be a composition binding, absent from release, and shown to exercise an interleaving the chosen runner can reach.

### 2.13 The boundary made checkable (the P2-02 change)

#### 2.13.1 The boundary, stated as two prohibitions and one behavioural rule

- **B-1a — data access is confined to the rule parts.** Only the identity part, the application services and the persistence part itself may import the persistence modules (records, repositories and the transaction runner); the storage driver may be imported only by the persistence part. The edge, views, domain and ports/adapters may not import any of them, open a transaction or read/write a record. This is an import rule and is checked as one.
- **B-1b — every refusal emitted by a response was minted by a rule part.** The domain owns a **refusal minting capability**: refusals are values minted only by services and identity through that capability; the edge receives a **verify-only** function at composition; the view maps only a verified refusal to a status and body. A handler that builds its own refusal (a plain object with a code) cannot pass the edge's verifier, so the response is a fault, not a refusal.
- **B-2 — Express is an edge, not a core.** Express is imported only by the HTTP edge. The composition root does not import Express; no part beneath the edge imports it or knows HTTP request/response objects.

**What pass 1 got wrong, stated as the boundary now:** B-1a is narrower than pass 1's "must not read or write stored records" — it proves import confinement, not that a controller never reasons about data it receives. B-1b adds a behavioural claim that can fail; it proves that every emitted refusal originated in a rule part, not that a service's internal order is correct (pass 3's tests do that). The pass-1 §3.1 second-line claims that treated the boundary check as proof of rule placement are corrected in §2.7.4 to say what is actually proved.

#### 2.13.2 What the executable check does

**Check A — the structural half (import graph):**

1. Map every source file under `src/` to exactly one declared part; fail on a file that is unclassified or ambiguous (no hidden data-access helper).
2. Read every file's module imports statically and resolve relative specifiers; classify package imports.
3. Enforce the §2.3 edges and these rules: persistence modules (records, repositories, transaction runner) only by the identity part, the application services and the persistence part; the storage driver only by persistence; Express only by the edge; ports/adapters not imported by the edge or views; services and identity may import port definitions but not adapter implementations; no upward edge and no cycle; unresolved or non-literal dynamic imports fail closed.
4. Report each violation with file, line and rule; exit non-zero. A clean run reports the map and a pass.

**Check B — the behavioural half (refusal provenance):**

1. Build the application in the test composition with the verifier installed at the edge and the minting capability available only to services and identity.
2. Drive every operation in the catalogue through its refusals (the refusal conditions are enumerated in the specification's acceptance criteria; the check may reuse the acceptance-test scenarios) and assert that every refusal the response emits carries provenance accepted by the verifier.
3. **Negative run:** in a patched build, make one edge handler return a hand-built refusal (a plain object with a refusal code and no provenance) instead of an operation result; drive that operation; the verifier must reject it and the check must fail. Record the failing run; revert; record the pass.

**Check A's negative runs:** add a persistence import to an edge handler and see Check A fail; add an Express import to an application service and see Check A fail; revert. **Check B's negative run** is the one that makes the negative evidence behavioural rather than lexical; both are recorded for TST-38 (C-4 requires the failed run).

**TST-37 (platform evidence, the P2-08 change).** The delivered check reproduces C-3's evidence in full: (a) start the system with the documented command and assert it runs on Node.js; (b) assert Express is declared as a runtime dependency; (c) assert every documented operation is registered on an Express route and is answered through the Express application with no hand-rolled dispatch layer — registration alone is not the inference: the check also drives each operation through the running Express application; (d) exercise every documented operation and assert each is answered. The operation list is the delivered interface reference (`docs/08-api.md` when it exists), cross-checked against this document's catalogue; until the reference exists, the catalogue of §2.5 is the list. The C-3 row in §2.7.4 says exactly this and no longer conflates the import rule with the hand-rolled-dispatch prohibition.

#### 2.13.3 What the check cannot prove

- Check A proves import direction, not the internal order of an operation or the absence of a hollow service. Check B proves refusal provenance, not that a service's policy is correct in every detail; the acceptance tests do that.
- Check B depends on a single response-emission path. If a new route bypasses the verifier, the check does not see it unless the route is exercised and the bypass visible. Pass 3 must route response emission through one place and test it; this is a new weakest point (§5, N-1).
- No static check can prove the store engine does not retain order; §2.9 states the limitation and the data-model inspection surface, and pass 3 chooses the representation.
- These limits are stated rather than hidden; the boundary claim is now only as broad as the checks.

### 2.14 Rejected alternatives

#### 2.14.1 Primary alternative — classic active-record MVC, controllers calling model classes that own their own persistence

**How it would work.** Model classes carry their persistence: a voting-form model with find/create/change/delete methods talking to the store, an account model, a ballot model, an FR-36-record model. A controller (the Express route handler) checks the request, calls the model methods, and sends the response, perhaps through a view. It is the shape most people mean by "MVC".

**What it does better.** It has fewer parts and files; the four CRUD-shaped requirements (FR-9, FR-10, FR-13, FR-31) would be quick; the model methods would be reusable; nothing needs a service layer or an identity part; and it is the easiest shape to explain to the gate as the customer's first suggestion.

**Where it breaks against this problem.**

1. **The refusal order (§3.0) would have no single owner.** FR-4, FR-17, FR-18, FR-21 and FR-24 place the sign-in state, form existence, phase, option validity and prior-vote state in one observable order for one request. With controllers calling model methods, the order becomes the order of calls in each controller, repeated per operation; a model cannot see the sign-in state, and a controller that sees it cannot see the phase. The one function the tests can read would not exist.
2. **FR-19 / NFR-1 would have no transaction owner.** In the active-record shape the ballot insert and the FR-36-record insert are separate model saves; wrapping them in a transaction would force the controller to open it and know the store — making the controller a persistence layer and leaving the guard untested outside HTTP. Under the revision, the uniqueness rejection must be the deciding step; a two-save shape has no single step for a rejection to be attributed to.
3. **FR-7 would have no cross-record invariant owner.** Cast and delete touch different models; the protection is a property of the pair, and the active-record shape has no place to express "you cannot delete a form while a ballot refers to it" except in the delete method's own check, which races.
4. **FR-35 and FR-36 would be harder to keep true.** Associations invite the ballot model to relate to the account model; the record definition would be entangled with the framework's conveniences (generated identifiers, timestamps, lazy account references). The unlinkability requirement is an absence and an order rule, and the alternative has no single record definition to review for either.
5. **FR-32, FR-33 and FR-28 would spread out.** Models returning full records and controllers serialising them makes it easy for a response to carry a full phone number or a claim; there is no representation boundary, and no single masking home.
6. **Testing the rules would require HTTP or a live store.** Every refusal and every atomic transition would be tested through a controller and the database; a TST-19 arrangement would require a seam inside the controller.

**The specific reason it lost.** It has no part that owns a transaction across records and no part that owns the refusal order — the two requirements this system's integrity rests on — so it would satisfy each requirement locally and hold them only by convention. Its advantage is real (fewer parts, faster CRUD); the service layer is the price this problem pays for the two owners.

#### 2.14.2 Second alternative — business rules as an Express middleware pipeline

**How it would work.** Each rule is an Express middleware in a route's stack: verify sign-in, load the form, check the phase, validate the option, mark the account and record the ballot, send the response. Express's composition is the architecture; a route is the ordered list of rules.

**What it does better.** It is the most idiomatic Express use, reuses cross-cutting checks naturally, and needs no service layer or identity part. For the many operations that share the entitlement check, the pipeline is concise.

**The specific reason it lost.** The refusal order would become middleware registration order, which is invisible in the operation and easy to change; a new route could silently omit the step that attempts the FR-36 record (the guard FR-19 now rests on one insert), and a transaction would have to span middleware calls whose async boundaries and error paths make rollback unreliable. It also scatters response writing, so there is no single view boundary for FR-33, FR-26 and FR-28. Its advantage — idiomatic Express composition — is kept in this proposal for transport middleware only, never for rules.

#### 2.14.3 A third shape considered and dropped — application services each resolving the sign-in state themselves

Pass 1 effectively used an undeclared identity service; the alternative of letting each application service resolve the session itself (or of letting the edge resolve it) was dropped because it duplicates the first condition of every order, or moves the first decision outside the rule parts (P2-04). One declared identity part is the smaller, checkable answer.

### 2.15 Provisional, and deferred to pass 3

- **The storage engine, its record representation and the transaction runner.** The proposal assumes one durable store with declarative unique/referential constraints and one transaction per writing operation; the concrete engine, durability settings, isolation and the no-order-identifier representation are pass 3 decisions — and P2-03's mechanism must be demonstrated against the actual engine, not just stated.
- **The operation paths and request/response shapes.** The catalogue of §2.5 is fixed at design level; pass 3's interface documentation fixes paths and shapes, and TST-37 runs against it.
- **The refusal capability's exact module mechanics.** The mint/verify split, the forged-refusal diagnostic and the single emission path are pass 3's to specify and test.
- **Sign-in mechanics:** credential verifier construction, code generation and delivery, sign-in state storage, re-issue.
- **The FR-36 record's order-free representation and the data-model inspection surface** (pass 3; P2-03's limitation must be carried into the decision record).
- **Express major version and middleware set** (CR-14 leaves both to design).
- **The client and the UX shape**, later artefact; the view part supports JSON, a static client or server-rendered pages without changing the rule boundary.
- **The five test arrangements' concrete seams**, and the clock/adapters' implementation.
- **The glossary term for the FR-36 record**, if `ca` chooses to add one (P2-11).

---

## 3. Answers to the findings P2-01 … P2-11

Each finding has exactly one status. Where a finding is accepted, the change is named with the section it changed. Where part of a finding is refused, the critique's own sentence is quoted and answered with evidence.

### P2-01 — the single-ballot guard's stated enforcement point is not the step that decides

**Status: accepted.**

The critique is right on both halves: the pre-read was on the guard path, and under a store that serialises the two writing transactions the second attempt's read decides while the unique constraint is never consulted; the restart at step 2 re-runs the same read after the first commit. The planned pause point then manufactures the only interleaving in which the constraint could act. The quoted evidence — "A store-contention outcome restarts the whole transaction from step 2" — shows exactly the path the critique describes, and I do not dispute it.

**What changed.** The pre-read is removed. §2.8's operation attempts the FR-36-record insert after the phase and option decisions and maps the unique rejection to `already_voted`; the ballot insert follows in the same transaction. The constraint is now the deciding step under serial serialisation, under two open transactions and after a retry, because no read can return `already_voted`. TST-19 needs no seam; its removal diagnostic (drop the constraint; the second insert succeeds and a second ballot is recorded) now fails for the right reason. The FR-19 row, the §2.7.4 enforcement table, the test-arrangement table and the ES-1 decision-record obligation all carry the corrected enforcement point; pass 3 records it. The self-assessment W-2 that called this a test-seam question was under-called and is corrected in §4.

### P2-02 — the boundary is behavioural, the check is syntactic, and the negative run demonstrates the checker

**Status: accepted.**

The critique's evidence is sound: pass 1's §5.2 parsed imports while its §5.1 prohibited reading or writing records; its §3.1 FR-14 and FR-11 second lines used the check as proof of rule placement; and the negative run introduced an unused import, not a performed prohibition. The admission in §5.4 made the gap visible rather than closing it.

**What changed.** B-1 is split. **B-1a** is exactly the import rule the structural check proves (persistence, transaction runner and driver may be imported only by identity, services and persistence), and it is worded as that. **B-1b** is a behavioural rule with a mechanism: refusals are minted only by the domain capability held by services and identity; the edge gets a verify-only function; the view maps only verified refusals; a hand-built refusal makes the response a fault. The check has a structural half and a behavioural half, with two negative runs — one breaks an import, one fabricates a refusal and must be caught (§2.13). The pass-1 §3.1 second-line claims are reworded to what is actually proved: FR-14's second line is the single service operation plus the import confinement of B-1a, not a claim that the check proves the order; FR-11's second line is the single write path. The rule-placement claim that the check cannot support is withdrawn from §2.7.4/§2.13 and replaced by the honest statement in §2.13.3. This is represented by the `CR-15`/C-4 boundary and by TST-38's two recorded failing runs.

### P2-03 — unlinkability omits order and timing, and calls inspection evidence a second line

**Status: accepted in part.**

**Accepted:** pass 1 stated the value half of NFR-2 and omitted the order/timing mechanism the ruled strict reading requires; the one-transaction write does fix a write order that pass 1 never addressed; the stored records' declared-column claim was not a stored-record claim; and §3.4's "the design's second line here is the inspection evidence" plainly contradicts §3.6. All of that is corrected in §2.9: the records carry no order-bearing identifier and no time; the ballot's key is a random nonce and the FR-36 record's key is (form, account), so stored order is not cast order; the transaction's write order is not stored; the engine-internal residual is disclosed as a limitation reported to `ca`; and the evidence is called evidence, not a second line. The strict reading is no longer left to pass 3 without a mechanism and a disclosure.

**Part refused:** the sentence "any one-transaction guard inserts the two records in some order, so the order channel is a property of the one-transaction write itself, not of the field list" (P2-03, "What is wrong") is overbroad. The write has an order in time, but whether that order is carried by **the stored records** depends on the record representation: a record keyed by a random nonce and a record keyed by (form, account) do not store insertion order as a value or as their stored order, and no field says which was written first. The residual is the store engine's internal artefacts, which §2.9 names as outside the stored-record surface and as a disclosed limitation — that is the part the critique is right to force into writing, and it is now written. The critique's demand ("a stated mechanism … or a written accepted limitation") is accepted in full; only the stronger claim that a one-transaction write necessarily leaves an observable order in the records is refused, and the reason is the record representation this revision commits to and pass 3 must demonstrate against the actual engine.

### P2-04 — the first decision of the refusal order has no declared home; the cast sequence omits it

**Status: accepted.**

The findings are correct against pass 1: the enforcement table used an "identity service" that §1.2 did not declare; FR-25 said the sign-in is resolved by the edge/identity service without saying which; and §3.2 began at the form read, omitting `not_signed_in`, the first code in the ballot list.

**What changed.** **Identity and sign-in state is a declared part** (§2.2) with its own responsibilities, prohibitions and dependency rules, including in the layer map of §2.13. It owns the sign-in operations and resolves the requester state **inside** the rule parts; the edge passes only the opaque session reference and never resolves or inspects it. Every application operation begins with that resolution, and §2.11 tabulates the first code and its home for all seven precedence lists. §2.8's cast sequence now begins with `not_signed_in`. The decision-record obligation for pass 3 states each operation's ordered list across the identity/service split. The check's layer map includes the identity part, so a delivered build with identity files passes TST-38 and an undeclared directory fails.

### P2-05 — the masking rule has three incompatible homes

**Status: accepted.**

The quotations are accurate: the domain was given the masked-phone value type, the operation built the view model, the view was said to have "the one masking function", and §1.3 said the view receives a "safe view model" — three incompatible descriptions.

**What changed.** The masking rule has one home: the **domain masked-phone value type**. The operation that reads an account constructs the masked value; the safe view model contains only that value (representable as its masked string); the view only whitelists and serialises it and has no masking function and no access to a full number. There is no full phone number in a safe view model, so the §1.3 promise is true rather than contradicted. §2.2, §2.6 and the FR-33 row state this one way. TST-33 audits the representation; the full number remains only in persistence and in the identity lookup/delivery path (FR-34).

### P2-06 — ports and adapters are not declared, and the check cannot pass a build that contains them

**Status: accepted.**

The finding is correct: the proposal used ports and adapters as first-class modules but declared neither a part nor a location, and the layer-map completeness rule would fail the delivered build or force adapter code into a part whose responsibility excludes it.

**What changed.** **Ports and adapters is a declared part** (`src/ports/` definitions, `src/adapters/` implementations) with its own dependency rules: it may import domain values and external libraries, and may not import services, identity, views, edge or persistence. The edge and views may not import it; services and identity may import port definitions but not adapter implementations; the composition root constructs and binds adapters. The test composition's clock, failing delivery adapter and any restart arrangement are implementations in this part. §2.13's layer map classifies the part; the delivered build that contains the adapters now passes Check A, and the negative run's import rule covers the new part.

### P2-07 — the controller layer has no requirement-driven job

**Status: accepted.**

The critique's method is right: §2.1's six kinds of work name five parts and never the controllers, and §1.1 asserted "genuinely different kinds of work" for the controller without showing it. A part that survives because MVC has three letters is the decorative structure the customer's correction rejects.

**What changed.** The separate controller part is dropped. The controller role is the edge's per-operation handler: request-shape validation, one operation call, provenance verification, view call, response emission. Its existence is required by C-3, and its mapping work is transport work, not a rule job claimed in §2.7.1. The parts are eight, the MVC names remain honest (model, view, controller-role-in-edge), and §2.7.1 names the edge's work under the platform row rather than pretending a requirement forces a fourth layer. The check's layer map no longer has a controller part.

### P2-08 — the platform check is narrower than C-3's evidence, and the operation set is undefined

**Status: accepted.**

The finding is accurate against pass 1: C-3 has four evidence parts and §5.5 described only the start command and route registration; "answered through it" was inferred; and the operation set came from an artefact that does not exist at design time. The C-3 row also conflated the import rule with the hand-rolled-dispatch prohibition.

**What changed.** §2.13.2's TST-37 now reproduces C-3 (a)–(d): Node.js runtime assertion; Express declared as a runtime dependency; every documented operation registered on an Express route **and driven through the running Express application** with no hand-rolled dispatch beneath it; every documented operation exercised. The operation list is the delivered interface reference, cross-checked against §2.5's catalogue, which is defined at design time. The C-3 row in §2.7.4 states these four parts and keeps the import rule separate from the dispatch prohibition. Pass 3 writes the exact check; this pass fixes its scope.

### P2-09 — two parts each create the Express application

**Status: accepted.**

The quotation is exact: the edge "creat[es] the application" and the composition root "build[s] the Express application", while §5.2 exempted the root from the Express import rule. The finding is a real ownership contradiction, not a wording slip.

**What changed.** The edge builds the Express application and the route table; the composition root starts the server and wires adapters and parts, and **does not import Express**; the Express exemption for the composition root is removed from the dependency table and from Check A. §2.4 and §2.13 state the single arrangement, so the module documentation and TST-38 inherit one owner.

### P2-10 — the view whitelist omits the sign-in code and its mode

**Status: accepted.**

The finding is correct: the whitelist listed masked phone, refusal code, phase, countdown and counts, but not the one value whose crossing depends on the delivery mode, while FR-23 and FR-26 require opposite behaviours. Placing the release control only on the delivery adapter left the response boundary inconsistent with the proposal's own claim.

**What changed.** §2.6's view whitelist includes the sign-in code with one mode rule: present only while the simulated delivery route is bound, absent from the release serialiser, supplied only by the simulated delivery adapter. The release adapter does not return plaintext and the release response type has no code field. TST-26 checks the release serialisation as well as the adapter; the views row and §2.7.1 now describe the same whitelist.

### P2-11 — "the cast record" is a locally declared product term

**Status: accepted.**

The glossary's rule 1 forbids a second name for a concept and rule 7 requires a term to be added there before use; the proposal minted "cast record" in its header instead. The finding is right and the risk it names — drift into "who-voted record" and "voting record" — is the exact failure the glossary exists to prevent.

**What changed.** The invented term is withdrawn. This document uses "the FR-36 record" as an explicit pointer to FR-36's own wording ("the record of which accounts have cast a ballot"), and says at first use that it is a pointer, not a product term. The gap is reported to `ca` for the glossary (P2-11's remedy) and is not filled locally; pass 3 will use the glossary term if `ca` adds one, and otherwise FR-36's full phrase. The residual glossary defects of §6 are reported for the same reason.

---

## 4. What pass 1 got wrong, in my own words

These are not a summary of the findings; they are the judgement errors I made, stated plainly so pass 3 can see what changed and why.

1. **I put a pre-check on the guard path and then described the constraint as the guard.** I wrote that the read was "not the guard" while the operation returned `already_voted` from the read before the insert. The phrase was true of my intent and false of the code the design would produce. In the process model I myself assumed — one process, one store, one transaction per operation — the read is what decides, so the architecture would have recorded a guard the production path never used. I did not see this because I thought of the constraint as "the authority" and the read as "the friendly refusal"; in a serialised system the friendly refusal is the enforcement and the authority is decoration. **The fix is structural, not a better test seam**; the pre-read is gone and the unique rejection is the `already_voted` path.
2. **I offered a boundary check that was narrower than the boundary I named, and then used it as evidence.** I named a behavioural prohibition ("must not read or write stored records"), wrote an import checker, admitted in §5.4 it could not prove placement, and in the same document used the check as the reason no controller-side shortcut exists. That is the theatre the charter's §8 amendment was meant to prevent, produced by me rather than by an opponent. My self-assessment W-1 named half of it and then offered pass 2 a menu instead of withdrawing the claim. **The boundary is now split into what the import check proves (B-1a), a behavioural provenance rule with its own check and negative run (B-1b), and an Express confinement rule (B-2); the unsupported rule-placement claims are withdrawn.**
3. **I answered the value half of unlinkability and left order and timing to pass 3, while calling the evidence a second line.** I knew the strict reading was ruled; I wrote "no time and no sequence" about declared columns, did not say how the one transaction's write order or the store's implicit ordering are kept from an inspector, and then contradicted my own §3.6 by calling inspection evidence a second line. My W-3 named the schema gap but not the order channel, and not the masking contradiction I had created. **The mechanism and the engine-internal limitation are now stated (§2.9); the evidence is called evidence; the masking home is resolved (§2.6).**
4. **I let the MVC vocabulary create a part that no requirement forced.** I declared a controller part, could not put it in the table that justified the other parts, and asserted it was "genuinely different kinds of work" instead of showing it. **The part is dropped; the controller role is the edge's per-operation handler, and the edge's justification is C-3.**
5. **I used an undeclared part in my own enforcement table.** "Identity service" appears throughout pass 1's §3.1 while pass 1's §1.2 declared no such part, and my one written cast sequence omitted the first refusal code entirely. The part that supplies the first condition of every precedence list had no home. **Identity and sign-in state is now a declared part with its own rules, and every operation begins with it (§2.11, §2.8).**
6. **I left ports, adapters and the whole adapter set unclassified** while my own check required every file to be classified. My layer map could not have passed the delivered build. **Ports and adapters are now a declared part (§2.2, §2.6).**
7. **I left the view boundary describing three different homes for masking and omitted the sign-in code from the whitelist**, the one field whose crossing depends on the release mode. §2.6 now states one whitelist and one masking home.
8. **I let two parts own the Express application** and gave the composition root an Express exemption the edge contradicted. One owner now.
9. **I wrote a platform check narrower than the requirement's own evidence** and named an operation set that did not exist at design time. TST-37's scope is now C-3's four parts and §2.5's catalogue.
10. **I invented a product term** and put it in the header rather than reporting the glossary gap. The term is withdrawn and reported.

**On my own three weaknesses:** all three were under-called. **W-1** was not a limit to note but a claim I had made and could not support — it should have been blocking against the C-4 evidence, as the critic found. **W-2** was correct in direction and wrong about the fix: I framed it as "which test seam/isolation model", when the pre-read on the guard path made the constraint non-decisive under my own process model; the fix was a design change, and the seam question largely disappears with it (the seam itself is legitimate in principle where the production path can reach the interleaving, as the critic says). **W-3** was too generous by a severity band and by two concrete items: the one-transaction order channel, and the masking contradiction I had created. The fact that I was the softer judge of my own work is the reason pass 2 was not mine to perform alone, and I am not treating this pass as a substitute for pass 3's criticism of it.

---

## 5. The new weakest points, for pass 3 to attack

Pass 2 is provisional too. These are the parts of this revision I would attack if I were the next critic.

### N-1 — The behavioural boundary check rests on a single emission path and an unforgeable capability, neither of which is yet designed

**Why it is weak.** B-1b is only as strong as two assumptions: that **every** response is emitted through one path where the verifier runs, and that the minting capability cannot be reached from the edge. In JavaScript, a capability held as a function passed into services can be re-exported by a service module; a new route can be registered without the verifier; a view can be bypassed by a handler that writes directly to the response object; and the negative run fabricates one refusal on one route, which does not show the other thirteen. The check is behavioural for the operation it exercises and, for the rest, still an assertion.

**What pass 3 must decide.** The single response-emission path and how TST-38 proves every catalogue route goes through it; the exact mint/verify module mechanics and why the capability cannot leak through a service's exports; and whether the negative run should fabricate a refusal on more than one route (or on the shared emission path itself). If the capability cannot be made unforgeable enough to matter, the honest fallback is to narrow B-1b to the static rule that refusal-code factories may be imported only by rule parts, and say that the behavioural claim was not achievable.

### N-2 — The order-and-timing mechanism now depends on the store, and its residual limitation may not satisfy the ruled strict reading

**Why it is weak.** §2.9 states a mechanism for the stored records and a disclosed limitation for the engine's internal artefacts. The mechanism is only true if pass 3's chosen store and record representation actually behave as claimed — no implicit row identifiers exposed, key-based stored order, no transaction artefact in the records — and if the inspection surface the correlation test uses is the one the data model defines. If the chosen engine retains insertion order in an inspectable form (page allocation, journal, file layout a person could read), the strict reading is not met by the records, and the limitation may not be acceptable under journal entry 009's ruling. I have moved the risk, not removed it.

**What pass 3 must decide.** The actual engine and record definitions; a demonstration (not an assertion) that the defined inspection surface has no order or timing channel; the exact wording of the limitation and the decision record's accepted-risk and reversal condition; and whether `ca`/the customer must accept the limitation or the design must change. TST-36 must be able to fail on an order channel, not only on a value column.

### N-3 — The identity/service split of the first refusal condition may leave the "one order per operation" claim split in practice

**Why it is weak.** §2.11 gives the first condition to identity resolution and the code to the operation policy. That is a clean split on paper, but the claim that the architecture exists because "the refusal order has one owner" now has two owners for the first element. The sign-in state is mutable (a new sign-in replaces the previous one), and the operation resolves it before its transaction; a replacement between resolution and commit is not decided by the transaction. The seven precedence lists are asserted in pass 3's decision records, but only the ballot list has been written through in this document; the others are still rows in a table. If one operation turns identity state into a code differently from another, the observable order could differ and no check in this pass would catch it.

**What pass 3 must decide.** The exact ordered list for every operation, written once and reviewed against §3.0; the concurrency semantics of a sign-in replacement during an operation; and a test or inspection that the first-code mapping is shared rather than repeated. If it cannot be shared, the honest statement is that the first decision is a small, reviewed duplication, and the "one owner" claim must be narrowed to the remaining conditions.

---

## 6. Residual document defects reported, not edited

The critic is right that pass 3 must not inherit the glossary defect. These are reported to `ca`; this role does not edit the glossary, the specification or the requirements.

1. **`docs/00-glossary.md` — "Requirement of record" lists the twelve behavioural requirements and omits CR-14 and CR-15.** The row says "The requirements of record are CR-1 … CR-6, CR-8 … CR-11, CR-12 and CR-13". After requirements v4 there are fourteen; the row must include CR-14 and CR-15 (or say "the requirements of record in `docs/01-requirements.md` v4"). Pass 3's traceability uses the term and must not copy the twelve-item list.
2. **`docs/00-glossary.md` — "Frozen requirements" still says "M3 = 0".** `docs/01-requirements.md` v4 records M3 = 2 (CR-14 and CR-15 were added after a specification existed, journal entry 013). The row is stale.
3. **`docs/00-glossary.md` — no term for the record FR-36 permits.** If the project wants a short term for it (pass 1 invented one), `ca` must add it with its banned synonyms; until then FR-36's own phrase is used, and this document's "the FR-36 record" is a pointer only (P2-11).

The four pass-1 findings reported in pass 1's §7.2 (spec §1.1's "12 frozen requirements", the glossary header version, the contract's stale v3 references, the requirements' numbering paragraph) were reported and, per the critique, are fixed in the working tree; they are not repeated here as open items.

---

**End of pass 2.** The revised proposal is in §2; the eleven findings are answered one by one in §3; pass 1's errors are in §4; the new weaknesses are in §5. Pass 3 settles the architecture, the data model and the decision records, and must express every boundary as a check — the structural half of Check A, the behavioural half of Check B with its forged-refusal negative run, and TST-37's full C-3 evidence. The one finding I would stake this pass on is P2-01: the guard now decides at the unique constraint, and TST-19 fails if the constraint is removed.
