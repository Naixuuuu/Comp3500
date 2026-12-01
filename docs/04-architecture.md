# 04 — Architecture (settled)

| | |
|---|---|
| Document | A3 — the settled architecture: the separation, where every rule is enforced, the two checks, the rejected alternatives and the accepted trade-offs |
| Version | 1.5 — operation 19 (start a registration), the changed operation 14 (complete a registration), the name in operation 18, and the first-start demo seed, 1 December 2026; earlier: rc.2 session/results work, operations 17/18, T-17, public account creation, canonical phone, delivery settings |
| Status | **Settled; amended for the accepted changes.** Supersedes `docs/04-architecture-pass1.md` and `docs/04-architecture-pass2.md`. This is the architecture the development group builds against and the gate checks against C-4. There is no fourth pass; anything this document does not settle is either an implementation choice delegated in §9 or an accepted limitation in §6. |
| Prepared by | `dg-design`, architect, design group |
| Prepared for | `dv-impl` (implementation), `dv-verify` (the two checks and the acceptance tests), `dg-ux` (the interface boundary), `pm` and the reviewers (the A3/C-4 gate) |
| Input | `docs/01-requirements.md` v5 (15 requirements, frozen; CR-16 added by the 1 December ruling); `docs/02-specification.md` v2.0 (36 functional requirements, 5 non-functional requirements, C-1 … C-5; its FR-31 statement is pending restatement for CR-16 — see §8); `docs/03-use-cases.md` v2 (13 use cases; UC-7 actor restatement pending); `docs/00-glossary.md` v5; `process/01-journal.md` entries 005–016; contract document 2 §3, §4.2; `docs/04-architecture-pass1.md`; `docs/04-architecture-pass2-critique.md`; `docs/04-architecture-pass2.md` |
| Platform | **Fixed by the Customer:** Node.js with the Express framework (`CR-14`; constraint C-3). Express is a declared runtime dependency and the HTTP surface is Express's. |
| Architecture rule | **Fixed by the Customer:** name the separation, state the reason, record at least one rejected alternative, define a checkable boundary (`CR-15`; constraint C-4). No pattern name is mandated (journal entry 014). |
| Decision records | `decisions/ADR-001.md` … `decisions/ADR-013.md`; the data definitions are in `docs/05-data-model.md` |
| Vocabulary | `docs/00-glossary.md` v5 is canonical. The record FR-36 permits is called **the FR-36 record** in this document; that is a pointer to FR-36's wording, "the record of which accounts have cast a ballot", not a new product term (the glossary has no term for it; if `ca` adds one, use it). |
| Date | 1 December 2026 |

---

## 1. What this document is

### 1.1 A settled architecture, readable alone

This document is the design of record. It states the parts of the system, what each may depend on and is forbidden to do, where every rule the specification makes is decided and what backs it up, the ordered refusal rules, the boundary that C-4 requires and the two executable checks, the rejected alternatives, the accepted trade-offs and limitations, and the traceability from requirement to decision to test. A reader who has read neither pass document can work from this document and `docs/05-data-model.md`.

It does not restate the requirements or the specification. Where it needs the requirement, it cites the `FR-n`, `NFR-n`, `CR-n` or constraint and states only the design consequence. It makes no customer-visible decision that is not traceable to a requirement: the one route that is a proposal (voter identification by phone number) is marked as such.

### 1.2 The three passes, and what changed

The customer required at least three design iterations (journal entry 014; process note page 4). The record is:

- **Pass 1** — a structural proposal: a layered MVC shape with a service layer, a controller part, an undeclared "identity service", masking spread across three places, and a **pre-read** of the FR-36 record on the single-ballot guard path. It named the active-record MVC as the rejected alternative and wrote its own three weakest points.
- **Pass 2** — an independent critic found eleven faults, three blocking, and judged all three self-declared weaknesses under-called. Pass 2 revised the proposal: it removed the pre-read (the unique constraint became the deciding step), split the boundary into B-1a/B-1b/B-2 and added a behavioural refusal-provenance check, declared an identity part, gave masking one home, declared the ports-and-adapters part, dropped the separate controller part, restored the full C-3 platform evidence, and stated order/timing mechanism and limitation.
- **Pass 3 — this document** — settles the above, resolves the three weaknesses pass 2 handed forward (§1.3), and adds the concrete representation decisions (ADR-008), the ordered refusal rules for every operation, and the two checks defined precisely enough to build. There is no next pass.

The design decisions the settlement rests on are in `decisions/ADR-001.md` … `ADR-013.md`. Every one names a rejected alternative with the reason it lost, a named trade-off, an accepted risk in plain language, and a checkable reversal condition.

### 1.3 The three weaknesses pass 2 handed forward, and how pass 3 resolves them

| Weakness | Resolution |
|---|---|
| **N-1 — the behavioural check rested on a single emission path and an unforgeable capability, neither designed.** | **Resolved by design, not narrowed.** Every catalogued operation is registered through one binder that records it in a route manifest; handlers receive a plain context and never a response object; one terminal emitter is the only response writer; it verifies refusal provenance before the view maps the code. Check A adds the static rule that only the emitter module contains response-writing calls; Check B asserts manifest completeness and route-stack equality, verifies every emitted refusal through a recording verifier, asserts the view/verifier were used for every driven response, and fails on a fabricated refusal (ADR-006; §4). **Residual risk carried:** a service could re-export its minting function, and Check B proves provenance only for the scenarios it drives; both are in ADR-006's accepted risks and §6. The boundary was kept behavioural because the static-only fallback would not evidence C-4's rule-placement property. |
| **N-2 — the order/timing answer depended on an unspecified store.** | **Resolved by choosing the representation and stating the limit.** ADR-008 chooses embedded SQLite, one synchronous connection, rollback journal with full sync, and `WITHOUT ROWID` tables for the recorded ballot and the FR-36 record, keyed by a random nonce and (form, account); no time, sequence, counter or selectable row identifier is stored. The records' stored order is key order, not cast order; no cast is audited; no count is stored. TST-36 gains order-channel assertions and a negative fixture (§3.3): a variant schema with an order-bearing column or an exposed row identifier must make TST-36 fail. **The one thing the representation does not guarantee is disclosed, not hidden:** raw forensic examination of the database file's internals — page allocation, the rollback journal during a transaction, temporary files and OS metadata — could in principle reveal that one ballot and one FR-36 row were written together. That is a limitation reported to `ca` with its consequence in plain language (§6, T-2), and CR-13's reversal condition applies if the customer will not accept it. |
| **N-3 — the first refusal condition could split across two parts.** | **Resolved by one declared owner and one written order.** The identity part resolves the requester's sign-in state from the opaque reference; every operation resolves it once at its start and a shared policy maps the state to the first refusal code; a concurrent sign-in replacement binds only future operations (ADR-002, §3.5). The full ordered refusal list for all nineteen operations is written in §3.6, including the operations the specification's seven lists do not name separately. The residual — a replacement during an in-flight operation — is an accepted risk with its plain consequence in ADR-002 and §6 (T-8). |

### 1.4 How to read the document

| Reader | Read first |
|---|---|
| `dv-impl` | §2 (parts, dependencies, Express use, catalogue, views), §3 (invariants and the single-ballot path), §3.6 (ordered refusals), §4 (the checks the implementation must keep passing), `docs/05-data-model.md` |
| `dv-verify` | §3.2–§3.3 (what TST-18/19 and TST-35/36 must exercise), §3.6 (the codes to assert), §4 (TST-37/38 definitions, failure modes and negative runs), §8 (test ids) |
| `dg-ux` | §2.2, §2.6 (the response boundary: what may cross, what may not), §3.6 (codes), §6 (customer-visible limitations) |
| `pm`, `ca`, reviewers | §1.2–§1.3 (what settled), §2.7 (why this shape), §5 (rejected alternatives), §6 (accepted trade-offs and limitations), §8 (traceability) |

---

## 2. The structural view

### 2.1 The separation, named

**Layered MVC with an Express edge.** The Model–View–Controller separation the customer suggested, made explicit and checkable:

- the **model** is the domain rules plus the persistence records;
- the **view** is the response-representation boundary;
- the **controller** is the HTTP edge's per-operation handler;
- an **application-service layer** sits between the controller role and the model because the requirements force two kinds of work neither a classic controller nor a classic model can own: one observable refusal order that spans several record types, and transactions that span several records;
- an **identity and sign-in-state part** owns the first condition of every refusal order, the sign-in operations and the sign-in records;
- a **ports-and-adapters part** isolates the clock, random source, delivery and credential verification, because the test arrangements (ES-2) must substitute them without touching the rules;
- a **composition root** wires everything and starts the server, and is not a request path.

The separation is named because C-4 requires it and because a reader needs the vocabulary; the pattern name is not an acceptance criterion (journal entry 014).

### 2.2 The parts, responsibilities and prohibitions

Locations are provisional in the sense that the module documentation fixes the exact file names; the part boundaries and their rules are settled.

| Part | Provisional location | Responsible for | Forbidden to do |
|---|---|---|---|
| **HTTP edge** | `src/web/` | Owning Express: creating the application, the route table, the transport middleware chain (JSON bodies, cookies, request context), the terminal not-found handler and the Express error-handling middleware; running the per-operation handler (the controller role: request-shape validation, one operation call, refusal-provenance verification, view call, response emission); static files for a later browser client. Translates an Express request into a plain request context and passes only the opaque sign-in reference and request data down. | No business rule; no refusal decision; no phase or entitlement check; no data access; no transaction; no import of the domain, persistence, ports or adapters; no second routing or dispatch mechanism under or beside Express; no interface sentence invented here |
| **Views** | `src/views/` | The response representation: the single place that maps a typed operation result (safe view model or verified refusal) to an HTTP status and a body, with a field whitelist; serialising safe values only; the mode-gated sign-in-code field. If the later UX design asks for server-rendered pages, renders them from the same safe view models. | No business rule; no data access; no import of services, identity, domain, persistence, ports or adapters; no full phone number; no sign-in code in the release composition; no decision about who may see a count or whether a ballot is accepted |
| **Identity and sign-in state** | `src/identity/` | Administrator sign-in (credential verification); voter sign-in start (lookup by the account's phone number, code generation, delivery through the port, audit record); voter sign-in completion (code verification, sign-in state issued); re-issue after a delivery failure; and resolving the requester's sign-in state from the opaque sign-in reference for every operation. It owns the refusal order of the voter sign-in operations themselves. | No voting-form, ballot, count or account-CRUD rule; no HTTP and no Express; no rendering or response writing; no import of the application services (it must not call back into them) |
| **Application services** | `src/services/` | One operation per command for forms, balloting, counts and accounts: resolve the requester through identity first; apply the operation's refusal order; sample the clock once; open one transaction where it writes; call domain rules and persistence; map store outcomes to refusal codes; return a typed result (safe view data or a minted refusal). | No Express or HTTP objects; no storage-driver import and no SQL; no rendering or response writing; no interface wording; no direct access to adapter implementations (port definitions only) |
| **Domain** | `src/model/domain/` | Pure rules and values: the one phase function; ballot-validation predicates and their order; option-set and count-availability rules; the refusal-code vocabulary; the refusal **minting capability** and its verifier factory; the masked-phone value type; instant and nonce value types. | No I/O at all: no store, clock read, randomness, delivery, Express, environment, logging; no text a person reads |
| **Persistence** | `src/model/persistence/` | The stored records and schema: record definitions, constraints that always hold (unique, referential, append-only), repository reads and writes, the transaction runner, durability. The only part that imports the storage driver. | No business rule, refusal decision or entitlement check; no HTTP or Express; reports facts (a row, an absent row, a uniqueness rejection, a referential rejection) and does not decide what they mean |
| **Ports and adapters** | `src/ports/` (definitions), `src/adapters/` (implementations) | Definitions of the clock, random-source, sign-in-code delivery and credential-verifier ports, and their implementations: system clock, controllable test clock, random source, simulated delivery, release delivery, failing test delivery, credential verifier. Test adapters are bound only by the test composition. | No business rule; no HTTP or Express; no import of services, identity, views, edge or persistence; no customer-visible control |
| **Composition root** | `src/main.js`, `src/composition/` | Building the store, adapters, identity and service objects, the refusal capability distribution (minting to the rule parts, verification to the edge), the views and the edge; provisioning the administrator identity out of band; starting the server. Calls the edge's application factory; does not import Express. | No business rule; no Express import; no adapter logic beyond construction and binding; not reachable through the delivered interface; a test-only binding never in the release configuration |

### 2.3 The dependency rule, and Figure 1

A module may import only along these edges. No upward edge and no cycle.

| From | May import | Why |
|---|---|---|
| HTTP edge | views, application services, identity | Calls one operation, passes the result to the view; does not call the model |
| Views | nothing project-specific | Receives safe, plain data; decides representation, not rules |
| Identity and sign-in state | domain, persistence, port definitions | Reads and writes sign-in records, verifies codes, uses clock/random/delivery ports |
| Application services | identity, domain, persistence, port definitions | Resolves the requester first, then applies rules, records and transactions |
| Domain | nothing project-specific | Pure rules and values |
| Persistence | domain value types, the storage driver | Records hold values; persistence is the only driver importer |
| Ports and adapters | domain value types, external libraries | Implements external effects; decides nothing |
| Composition root | every part; adapter implementations | Wiring, capability distribution and start-up only; **not Express** |

**Figure 1 — the dependency structure.** Described as a node-and-edge list so it can be drawn without further decisions; it is a sketch in the charter's sense only in that it is not rendered here, and its content is exact. Nodes: *HTTP edge (Express)*; *Views*; *Application services*; *Identity and sign-in state*; *Domain*; *Persistence*; *Ports and adapters*; *Composition root*. Edges: HTTP edge → Views, Application services, Identity and sign-in state; Application services → Identity and sign-in state, Domain, Persistence, Ports and adapters; Identity and sign-in state → Domain, Persistence, Ports and adapters; Persistence → Domain; Ports and adapters → Domain; Composition root → every node. The HTTP edge has no edge to Domain, Persistence or Ports and adapters. The Domain has no outgoing edge. Identity and sign-in state has no edge to Application services.

### 2.4 How Express is used

1. **One application, one route table.** `createApp` in the edge creates the Express application and registers one route per operation in the catalogue (§2.5). Express's router is the only path-matching mechanism; no hand-written dispatcher, custom matcher or second HTTP server request handler exists beneath or beside it. The composition root calls the factory and starts the server; it does not import Express.
2. **Middleware is transport-only.** Body parsing, cookie parsing and a request-context middleware for diagnostics. No entitlement, phase, refusal or business rule is middleware; middleware registration order must never be the refusal order.
3. **Refusals are values, not exceptions.** An operation returns a typed result; the edge verifies a refusal's provenance (ADR-006); the view maps it to a status and body. The Express error-handling middleware exists for unexpected faults and unmatched routes only and is never the path by which a specified refusal is produced.
4. **The controller role is in the edge.** The per-operation handler validates the request shape, obtains the opaque sign-in reference, calls exactly one operation, has the result's refusal provenance verified, calls the view and emits the response through the one emitter. It is transport work; no functional requirement forces a separate controller part, and pass 2 removed pass 1's part for that reason.
5. **Express version and middleware set** are recorded in the module documentation; they are not requirements (C-5). The current maintained Express major is the default, and the release/build record pins the exact version.
6. **What sits beneath Express** is the rest of the separation. Express sits on Node.js's HTTP server; that is the platform, not a second dispatch layer.

### 2.5 The operation catalogue

The catalogue is the design's command set, derived from the 13 use cases and the functional requirements. It adds no capability; every operation traces to a use case and requirements. `docs/08-api.md` (delivery) fixes the exact paths and request/response shapes; TST-37 runs against that reference and this catalogue.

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
| 14 | Complete a registration (changed by CR-D30) | Anyone | CR-16; CR-D30; FR-31; UC-7 |
| 15 | Read the delivery settings | Administrator | CR-D15; docs/10 §15.3 |
| 16 | Write the delivery settings | Administrator | CR-D15; docs/10 §15.3 |
| 17 | Sign out | Anyone, with or without a session | CR-D24; docs/10 §17.2 |
| 18 | Read the session | Anyone (anonymous is a successful answer) | CR-D25; docs/10 §18.1 |
| 19 | Start a registration | Anyone | CR-D30; docs/10 v3.6 |

**Operation 4's address.** The re-issue is addressed by the account's **canonical phone number**: the account record holds a name and one number and nothing else (CR-12), and no list operation or sign-in-reference exposure exists. The number is the delivery address of the re-issued code. With exactly one current started voter sign-in for that account that has a recorded delivery failure, the re-issue targets it; with none, or with more than one such failed sign-in, the request is a **transport-level input error** (not one of the specification's sixteen refusal codes, and no state changes) rather than choosing between failures. This is the added use enumerated in Amendment 1 to `decisions/ADR-011.md`; it is delivery addressing inside the sign-in/recovery step, not a person-identification or authorisation use.

**Phone input and canonical storage.** Operations 2, 4 and 14 take a `calling_code` and a `national_number`, not free text. The rule parts normalise them to the canonical form `+<calling-code><national-number>` (the identity part on sign-in and re-issue, the account service on creation) and every lookup or write compares that form; the `UNIQUE` constraint is on the canonical value. The mask is `+` plus twelve `*` plus the last two national digits (`+************34`); the full canonical value is never returned. A store created by the pre-selector build is converted once at open by the ADR-011 Amendment 2 migration (`docs/05` §5.4); if a value cannot be converted the server refuses to start rather than serving a partly matched store. **Operation 14 is public after CR-16: anyone may create an account, there is no administrator entitlement on this operation, and its ordered refusal list is `phone_taken` only.**

**Delivery settings (operations 15 and 16, CR-D15).** The two operations are administrator-only and their ordered refusal list is `not_administrator` alone; a malformed body is a transport-level input error, and a `release` write without a complete provider is the documented transport-level input error `delivery_settings_incomplete_provider` (nothing is written). They read and write the single `delivery_settings` row (`docs/10` §15.3): mode, provider account identifier, **auth token** and sender. The token is stored and is therefore data at rest in the same SQLite file as the ballots — accepted limitation **T-19**, decided in **ADR-013**, whose reversal condition is that the release build must move the token out of the store or encrypt it. The read view masks the identifier and returns only whether a token is set; the token is never returned in any form.

### 2.6 The view boundary and the safe response

The UX design is a later artefact; the customer has fixed no interface shape. The view part is therefore defined as the **response-representation boundary**, and it works under either shape the UX may choose: JSON operations now, a static browser client served by the edge later, or server-rendered pages later.

**What the view receives.** Only a **safe view model**, built by the operation that produced the result: the outcome; a refusal code for a verified refusal; presentation data from the rules (form name, options, phase, the one-sampled remaining interval); counts only when the count operation authorised them; and a **masked-phone value** (the domain value type, ADR-007), never the full phone number. The full number exists only in the account record and the identity lookup/delivery path.

**What the view decides.** The field whitelist, the status-code mapping and the body representation. The whitelist includes the **sign-in code** with one stored-mode rule: present only while no provider is configured (`000000`), absent when a provider is configured, and supplied only by the unconfigured delivery path when the operation's safe view model carries it. The configured-provider adapter returns no plaintext, and the view has no code field for that state (`CR-D15`; ADR-007; FR-23, FR-26).

**What the view does not decide.** It never decides that a refusal is warranted, that a ballot is accepted, that a count may be shown or that a form is open. It renders the result it is given. The interface wording belongs to the UX design; the view guarantees the fields and the mode rule.

### 2.7 Why this separation suits this problem

#### 2.7.1 The work the requirements force, and the part that owns it

| Kind of work | Functional requirements that force it | The one part that owns it, and why no other part can |
|---|---|---|
| **The first condition of every refusal order** | FR-8, FR-14, FR-24, FR-25, FR-29, FR-30, FR-31 (entitlement); the first entries of the seven §3.0 lists | **Identity and sign-in state.** It owns the sign-in records, the credential verifier and the delivery port; resolving the requester is a read of identity state, and the operation that follows decides the code. Leaving this to the edge (resolve the cookie) or to each service (duplicate resolution) would put the first decision outside the part that owns the order (ADR-002). |
| **The admission and refusal order of the other conditions** | FR-4, FR-9, FR-11, FR-12, FR-13, FR-17, FR-18, FR-21, FR-22 (and the later entries of the lists) | **Application services**, one operation per command, after identity resolution. The order spans identity state, a form record, phase, option ownership and prior-vote state; no other single part can see all of them. |
| **All-or-nothing transitions across records** | FR-3, FR-5, FR-6, FR-7, FR-18, FR-19, FR-20, FR-27; NFR-1, NFR-3 | **Application services** (one transaction per operation) over **persistence** (declarative constraints). No edge or controller can own a transaction across the FR-36 record and the ballot; no domain function can write. |
| **Properties of the stored records, including absences and order** | FR-5, FR-32, FR-34, FR-35, FR-36; NFR-2, NFR-4 (part) | **Persistence** record definitions, with the domain masked-phone value for the one personal value that may leave. Only the record definition can make an absence or a non-ordering statement reviewable. |
| **Derived values and phase rules** | FR-1, FR-2, FR-10, FR-11, FR-12, FR-15, FR-16, FR-20, FR-21, FR-22, FR-29, FR-30 | **Domain** pure functions called by services. One definition per rule is the only way the countdown, acceptance and change refusals cannot disagree at a boundary. |
| **What a response may contain and honesty of text** | FR-15, FR-16 display; FR-23 display; FR-26 release mode; FR-28; FR-33; NFR-4 (part), NFR-5 | **Domain masked-phone value** (masking rule) + **views** (field whitelist, mode-gated code, status mapping); the UX design owns wording. One representation boundary is auditable; masking cannot be repeated per operation. |
| **The platform surface and per-operation transport mapping** | CR-14 / C-3 | **HTTP edge.** The platform requirement is why the edge exists; per-operation mapping is transport work with no requirement of its own, so it is not a separate part. |

#### 2.7.2 The five non-functional requirements

| NFR | Where it can be true | Why not elsewhere |
|---|---|---|
| **NFR-1** — single-ballot integrity under concurrent attempts | Cast operation + the unique constraint on the FR-36 record, whose rejection is the `already_voted` path (§3.2) | A rule in the edge runs per request with no shared atomic step; a domain rule is pure and cannot mark anything; only the insert's uniqueness decides simultaneous attempts |
| **NFR-2** — ballot–account unlinkability including order and timing | Persistence record definitions and keys (§3.3, ADR-004) plus the write signature (no account reaches the ballot write) | Only the records can carry or not carry an order; a service signature is the second condition |
| **NFR-3** — durability of recorded ballots | Persistence durable commit (ADR-008) | No upper part holds authoritative ballot state |
| **NFR-4** — personal-data minimality and masking | Persistence: one phone field; domain masked-phone value; safe view models (ADR-007) | The schema controls what is stored; the domain value controls what can leave a rule part; neither can do the other's job |
| **NFR-5** — honest presentation | Views and the UX message table; operations return codes, never claims | The domain has no sentences; per-operation wording would diverge; one representation boundary is auditable |

#### 2.7.3 The two fixed constraints

- **C-3 / CR-14** fixes Node.js and Express. The edge owns Express completely — application, route table, middleware and HTTP error handling — and no other part imports Express. TST-37 reproduces C-3's four evidence parts (§4.2).
- **C-4 / CR-15** requires a checked boundary. The boundary of §4 has a static half (B-1a, B-2) and a behavioural half (B-1b) with three recorded negative runs, one of which fabricates a refusal rather than an import. That is what makes the boundary an enforcement rather than a description.

#### 2.7.4 What a flatter separation would lose

A classic active-record MVC (§5.1) would put each operation in charge of remembering the refusal order and the transaction; the requirements would hold only while every new route remembered both. This separation puts the order in one operation per command, the commit in one transaction per operation, the absences in the record definitions, and the first condition in a declared identity part. It pays with parts and indirection; that price is argued and accepted in §5.1 and §6.

---

## 3. Where every rule is enforced

### 3.1 The enforcement table

The table covers all **36 functional requirements**, all **5 non-functional requirements**, and the two constraints that shape delivery (**C-3**, **C-4**). "Second line" means a runtime mechanism that holds when the first is wrong or bypassed; where none exists, the table says so and names the evidence — a test is evidence, never a second line.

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
| **FR-14** | Create/change/delete refused to a non-administrator | Service entitlement policy, first in the order, using identity resolution | One service operation per command; Check A proves the edge cannot import persistence; Check B proves refusals originate in rule parts; the order itself is tested by the refusal tests |
| **FR-15** | Before opening, phase stated and no countdown value | Phase function; the operation passes phase to the view | One phase function; the view cannot compute a phase |
| **FR-16** | Countdown targets closing and reads zero at it | The same one-sampled instant; the view serialises the remaining interval; the client ticks it | One phase function; the client display is never the authority |
| **FR-17** | No ballot before opening | Cast operation: phase check before any write | The transaction writes nothing before the decision; TST-17 |
| **FR-18** | At most one ballot per account per form, sequential attempts | Cast operation: the FR-36-record insert's unique rejection is the `already_voted` path | Unique constraint on the FR-36 record's (form, account) key |
| **FR-19** | Simultaneous attempts still produce at most one ballot | The same insert's unique rejection — the deciding step under every ordering (§3.2) | **No independent runtime second line.** The unique constraint and all-or-nothing commit are the mechanism; TST-19 is the direct evidence, with the removal diagnostic |
| **FR-20** | A changed closing time is the countdown target and acceptance boundary | Forms operation writes the instant; every read samples the stored instant | One phase function reading the one stored instant; no cached closing time |
| **FR-21** | From the closing instant no ballot is accepted without administrator action | Cast operation samples the clock per request and checks the phase | One phase function; no stored closed flag |
| **FR-22** | A closed form cannot be reopened **while the release clock is monotonic** (accepted limitation T-17) | Form-change operation refuses every change after closing; the phase is derived from the sampled clock and no closing fact is stored | Only one write path sets the closing time; a backward clock adjustment can reopen the form — see §3.6 and T-17 |
| **FR-23** | Code generated for the account phone, shown until release, recorded | Identity operation; delivery port; audit record | Delivery adapter boundary (simulated/release); audit record |
| **FR-24** | Sign-in completes only on the correct code | Identity operation: digest check; sign-in state only on success | Sign-in state is the only thing entitlement reads |
| **FR-25** | A ballot requires a completed voter sign-in on an account | Cast operation: identity resolution first | Identity comes only from the opaque sign-in reference; no request field names an account |
| **FR-26** | At release, real delivery and no code on screen | Delivery adapter; and the view's mode-gated whitelist has no code field in the release serialiser | TST-26; release adapter returns no plaintext |
| **FR-27** | Delivery failure reported, recorded, recoverable | Identity operation: typed outcome, audit record, administrator re-issue addressed by the account's canonical phone number (ADR-011 Amendments 1 and 2) | Deterministic failing-adapter arrangement; audit record; TST-27 two-failure ambiguity run |
| **FR-28** | The system never presents the phone as verified | Views and the UX message table; operations return codes, never claims | Message audit (TST-28) |
| **FR-29** | Live count visible only to the administrator while open | Count operation: entitlement and phase checks before computing | One count producer; no other response carries a count |
| **FR-30** | Final count visible to a completed sign-in after closing | Count operation: entitlement and phase checks | Same count producer |
| **FR-31** | Account created with a unique canonical phone number | Public account operation: write; uniqueness outcome mapped to `phone_taken`; no entitlement check (CR-16) | Unique constraint on the stored canonical phone number |
| **FR-32** | Only a name and one phone number as personal data | Persistence schema: the account record's fields | Inspected record types (NE-3) |
| **FR-33** | Phone shown masked everywhere | Domain masked-phone value constructed by the reading operation; safe view model carries only it; the view serialises it | The view has no full number and no masking function; only masked values can leave a rule part; TST-33 |
| **FR-34** | Phone used only inside the sign-in step | Persistence: one phone field; identity lookup and delivery only | Recorded inspection enumerating every use (NE-1) |
| **FR-35** | A recorded ballot carries no account-identifying value | Persistence ballot definition; the cast operation passes no account to the ballot write | TST-35 inspection; the record review in `docs/05-data-model.md` |
| **FR-36** | The FR-36 record and the ballots cannot be correlated by value, order or timing | Persistence record definitions and keys: no pairing value, no order-bearing identifier, no time or sequence, no cast audit (§3.3) | The record definition is the second line (absence, not a test); TST-36 is the evidence; the engine-internal residual is a disclosed limitation (§6, T-2) |
| **NFR-1** | Single-ballot integrity under concurrent attempts | The same as FR-19: cast operation, unique rejection | No independent second line; TST-19 with the removal diagnostic |
| **NFR-2** | Ballot–account unlinkability including order and timing | The same as FR-35/FR-36: record definitions and keys | TST-35/TST-36; the disclosed engine limitation |
| **NFR-3** | Durability of recorded ballots | Persistence durable commit | TST-6; stop/start arrangement |
| **NFR-4** | Personal-data minimality and masking | Persistence: one phone field; domain masked-phone value | TST-32/TST-33; NE-3 inspection |
| **NFR-5** | Honest presentation of the phone step | Views and the UX message table; no claim elsewhere | TST-28 message audit |
| **C-3 (CR-14)** | Node.js with Express as the HTTP surface, no hand-rolled dispatch beneath it | The HTTP edge: one application, one route table, every operation registered and driven through Express | TST-37 with C-3's four evidence parts (§4.2); Check A's Express-confinement rule |
| **C-4 (CR-15)** | Named separation, stated reason, recorded rejected alternative, checkable boundary | This document, the decision records, and the two checks | TST-38 Check A (import breach) and Check B (forged refusal), with the recorded negative runs of §4.6 |

### 3.2 The single-ballot rule (FR-18, FR-19; NFR-1)

**The enforcement point is the unique constraint on the FR-36 record, and the insert that the constraint rejects is the deciding step. There is no read of the FR-36 record anywhere on the cast path.**

The operation:

1. The edge handler validates the request shape and passes the opaque sign-in reference, the form reference and the named option(s). No account value comes from the request.
2. The cast operation resolves the requester through identity. No completed voter sign-in on an account → `not_signed_in`.
3. Sample the clock once; open the transaction; read the voting form. Absent → `form_not_found`.
4. Domain phase decision from the sampled instant: before opening → `form_not_open`; at or after closing → `form_closed`.
5. Domain ballot validation: no option or a foreign option → `invalid_option`; more than one after the ownership check → `multiple_options`.
6. Attempt to insert the **FR-36 record** for (form, account). The store rejects a second row for the pair; the rejection is mapped to `already_voted` and the transaction rolls back with nothing written.
7. Insert the recorded ballot: form, option, random nonce (ADR-004). No account, phone, time or sequence.
8. Commit. Any other failure rolls back; a store-contention outcome restarts the whole operation from step 2, never from a stale intermediate read.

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

**Why it is the deciding step under every permitted ordering.** In a serialised store the second attempt's insert runs after the first commit and is rejected by the constraint. With two open transactions the store's uniqueness check rejects the loser at commit. After a contention retry the operation re-runs from step 2 and its insert is rejected if the other attempt committed. No read can return `already_voted` before the constraint is consulted, because no such read exists.

**Evidence and the removal diagnostic.** TST-18 (sequential) and TST-19 (concurrent) both exercise the constraint. The removal diagnostic — drop the unique constraint in a test build and re-run TST-19 — **must fail**: the second insert succeeds and a second ballot is recorded. That failure is the evidence that the constraint is the guard. There is no test-only transaction seam; the test issues the attempts as concurrent requests.

**What is not claimed.** The guard is one step deep and has no independent runtime second line. If the constraint is dropped, or a second write path is added, the rule is gone and the records cannot prove it afterwards. This is CR-13's recorded cost; the ADR-003 reversal condition and the module review are the guards.

### 3.3 Unlinkability, including order and timing (FR-35, FR-36; NFR-2)

**The record definitions.** A recorded ballot holds exactly the voting form reference, the option reference and a random 128-bit ballot nonce. The FR-36 record holds exactly the voting form reference and the account reference. Neither record holds an account/phone/derived value on the ballot side, or a ballot value on the FR-36 side, or a time, a sequence, a counter, a transaction identifier or a stored count. No audit event records a ballot cast.

**The representation that carries the order/timing answer.** Both records are `WITHOUT ROWID` SQLite tables (ADR-008). The recorded ballot's key is (form reference, ballot nonce), the FR-36 record's key is (form reference, account reference). The stored order of either record is therefore key order — nonce order or account-reference order — not the order in which records were written or cast. No implicit row identifier is selectable from either table. The one transaction's internal write order is not a stored value: neither record has a field that says which was written first, and the shared commit is not stored.

**The inspection surface.** TST-35 and TST-36 inspect the two record types through the documented inspection queries (`docs/05-data-model.md` §6): the declared columns only, no `rowid`, no ordering expression over a non-key value. The records are the stored-record surface the requirement's test can see.

**Guaranteed by the representation.**

- No pairing value between the two records; no account-identifying or account-derived value on a ballot; no ballot value on the FR-36 record.
- No time, sequence, counter or transaction identifier in either record; no cast event in the audit trail; no stored count.
- No implicit row identifier selectable from either record.
- The stored order returned for either record type is its key order, which is unrelated to cast order.

**Not guaranteed, and stated as a limitation.** The store engine's internal artefacts — the database file's page allocation and free-list layout, the rollback journal that exists during a transaction, temporary files, and operating-system file metadata — can retain information about when and in what order rows were written. They are not the records and cannot be read through the defined inspection surface, but a person with raw access to the files and tools to read the engine's internals could in principle observe that one ballot row and one FR-36 row were written together and pair that account with that option for that cast. **The design does not claim to prevent this; it discloses it as an accepted limitation reported to `ca`** (§6, T-2; ADR-004). If the customer requires the strict reading to cover engine-internal artefacts, the representation must change and that is a new decision.

**What TST-36 asserts, including the order channel.** TST-36 is not a column-presence check. It asserts:

1. the record definitions contain exactly the declared columns — no account/phone/derived value on a ballot, no ballot value on the FR-36 record, no time/sequence/counter/transaction column on either;
2. `SELECT rowid` (and the engine's equivalent implicit identifier) fails or is unavailable on both tables, and the tables are declared `WITHOUT ROWID`;
3. no audit event kind records a cast, and no stored count or count history exists;
4. a correlation check over every declared value, every derived value, every sequence value and every time value in the two records finds no pairing;
5. the stored order of each record type, as returned by the defined inspection, is key order and shares no order value with the other record type — so no pairing by order;
6. **negative fixture:** build a copy of the schema with an order channel deliberately introduced — an `inserted_at` column, or a row identifier exposed — and run assertions 1–5; they must fail. The failing run is recorded. This is what makes TST-36 capable of failing on an order channel rather than only on a column.

**The strict-reading sentence.** The stored records cannot be correlated by their values, their stored order or any stored timing value; the residual is the engine's raw artefacts, disclosed. The customer's strict reading (journal entry 009) is met for the records the system defines and the tests inspect; the disclosed residual is the only honest boundary at this layer (NE-4 records that the test cannot prove an absence outside its inspection surface).

### 3.4 Cast and delete at the same moment (FR-7)

Both are application operations, each one transaction. The delete counts the recorded ballots of the form inside its transaction and refuses `form_has_ballots` if any exist. Persistence additionally restricts deletion while a recorded ballot references the form (foreign-key restrict), so a cast that commits in the window between a count and a delete causes the delete's write to fail rather than the ballot to disappear; if the deletion commits first, the cast's reference fails and the cast is refused `form_not_found`. Both outcomes are the two FR-7 allows. Under the single-writer transaction model (ADR-008) the delete's count is normally the deciding step and the referential rule is the schema's second line; the test issues a cast and a delete as concurrent requests and asserts **one of the two allowed outcomes**, without claiming the FK path was exercised. If a test-only seam is later judged necessary to exercise the FK path, it must be a composition binding, absent from release, and shown to exercise an interleaving the chosen runner can reach — never a route.

### 3.5 The first refusal condition and concurrency semantics (N-3)

The identity part resolves the requester's sign-in state from the opaque reference; the application service turns that state into the operation's first refusal code through one shared policy; and the resolution is a **snapshot at the start of the operation** that binds the whole operation. A concurrent sign-in replacement affects future operations only; it neither cancels nor changes an operation already under way (ADR-002). The sign-in mutations themselves are single transactions, so a replacement cannot half-apply. Every operation therefore has one first-decider: the identity part supplies the state, the service maps it through the shared policy, and no other part resolves or inspects the sign-in reference. The seven precedence lists and the operations not named separately in them are written out in §3.6.

**The accepted consequence.** A person who replaces their sign-in while a ballot operation is already running may have that operation decided under the old sign-in. The requirements state no rule for concurrent replacement; the snapshot is the simplest defensible semantics, and it is recorded as an accepted risk with its plain consequence in ADR-002 and §6 (T-8).

### 3.6 The ordered refusal rules for every operation

The codes are the specification's seventeen stable codes (`docs/02-specification.md` §3.0): sixteen from the specification and `closing_time_not_after_opening` added by `CR-D41`. The order is the specification's precedence where it gives one; where it does not name an operation separately, the operation's list uses the codes that apply, in the same order. **A transport-level input error** (a malformed request body, a missing field, an instant that cannot be parsed, a re-issue addressed by a phone number that matches no current started voter sign-in with a recorded delivery failure or matches more than one such sign-in) is not one of the sixteen refusal codes, changes nothing, and is recorded in the interface reference; it is listed here so it is not confused with a requirement refusal.

| Operation | Ordered refusals |
|---|---|
| 1. Administrator signs in | `wrong_credentials` (only requirement refusal; malformed request is a transport-level input error) |
| 2. Voter sign-in start | `account_not_found` → `code_delivery_failed`. A delivery failure at start is reported with `code_delivery_failed` and recorded; the started sign-in is kept so the administrator can re-issue (FR-27) |
| 3. Voter sign-in complete | `code_delivery_failed` → `wrong_sign_in_code`. No started voter sign-in, or a code that does not match, is `wrong_sign_in_code` (no code exists to match); the code is not consumed by a wrong presentation |
| 4. Re-issue sign-in code | `not_administrator`. The request names the account's canonical phone number: exactly one current started voter sign-in for that account with a recorded delivery failure is the target; none or more than one such sign-in is a transport-level input error, not a requirement refusal, and no state changes (ADR-011 Amendments 1 and 2, use (f)) |
| 5. List voting forms | None (no requirement refusal; transport malformed request only) |
| 6. View a voting form | `form_not_found` |
| 7. View the live count | `not_administrator` → `form_not_found` |
| 8. View the final count | `not_signed_in` → `form_not_found` → `final_count_not_available`. The audience is any completed sign-in (a voter sign-in or an administrator sign-in), because AC-30.2 requires the administrator to see it |
| 9. Create a voting form | `not_administrator` (malformed request is a transport-level input error) |
| 10. Change a voting form's options | `not_administrator` → `form_not_found` → `form_closed` → `options_frozen` |
| 11. Change a voting form's closing time | `not_administrator` → `form_not_found` → `form_closed`. The specification's change list also names `options_frozen`; that code is the condition of an option change (FR-11) and cannot apply here, because FR-20 allows a closing-time change after opening while the form is not closed. This is a stated reading of the list, not a new code |
| 12. Delete a voting form | `not_administrator` → `form_not_found` → `form_has_ballots` |
| 13. Cast a ballot | `not_signed_in` → `form_not_found` → `form_not_open` → `form_closed` → `invalid_option` → `multiple_options` → `already_voted` |
| 14. Complete a registration | `wrong_sign_in_code` → `phone_taken`. A wrong code does not consume the pending registration; a valid registration whose number was taken in the race is consumed and refused |
| 15. Read the delivery settings | `not_administrator` (malformed request is a transport-level input error) |
| 16. Write the delivery settings | `not_administrator`. A complete provider is required for `release`; an incomplete merge is the transport-level input error `delivery_settings_incomplete_provider`, not a requirement refusal, and changes nothing |
| 17. Sign out | None. Idempotent: no cookie, an unknown reference and an already-ended reference are the same successful no-op with the clearing `Set-Cookie`; the stored row is ended, never deleted |
| 18. Read the session | None. Anonymous, a started voter sign-in and an ended session are all the successful answer `signed_in: false`; a completed administrator/voter answers `signed_in: true` with the subject, the own name and at most the masked phone |
| 19. Start a registration | `phone_taken` → `code_delivery_failed`. A delivery failure stores no pending row; the person can start again |

The first code of each list that has one is decided by the shared identity policy (ADR-002); the later codes are decided by the operation's service policy using domain predicates; the persistence part supplies facts (absent row, duplicate key, referential rejection) and the service maps them to the codes above. A store rejection that is not one of these mapped conditions is a system fault, not a refusal.

**FR-22 and a backwards clock (accepted limitation T-17).** The phase is a function of the sampled clock, and the design stores no closing fact. This is deliberate — a stored phase would be a second source of truth — but it has one consequence that must be stated rather than assumed: **FR-22 is met only while the release clock used for phase decisions does not move backwards.** If an operator sets that clock back after `closes_at`, the same phase function returns `open`, and the form can accept ballots again. No source states that the release clock is monotonic. This is recorded as accepted limitation **T-17** in §6, decided in the Amendment to `decisions/ADR-008.md`, reported to `ca`, and put to the Customer with the wording in `docs/06-system-specification.md` §9. The normal TST-22 run tests AC-22.1/AC-22.2 with a monotonic controllable clock. The **TST-22 clock-reversal limitation run** moves the controllable clock backwards after closing and records the reopening and the failing FR-22 assertion as the limitation evidence; the run can fail for the right reason, and it is not counted as a passing acceptance criterion. Option B (a stored insert-only closing fact) would remove the observed case but adds a latch/write path and interacts with the rule that a refusal changes nothing; it is the reversal path if the Customer refuses T-17, not an unstated implementation here.

**Note on `code_delivery_failed`.** This code is an error the requirements require to be recorded (FR-27: the failure is reported and recorded, and the administrator can re-issue), not a §3.0 "refused with nothing changed" outcome. The design returns it when a delivery attempt fails — at voter sign-in start, and at completion while the current sign-in carries a recorded failure — and the started sign-in and its audit event exist so the administrator can re-issue and the voter can later complete with the new code. Every other code in the lists is a refusal in the §3.0 sense: nothing is recorded or changed.

### 3.7 The five test arrangements (ES-2)

| Arrangement | How it is provided |
|---|---|
| Control of the system's current time | Clock port (ports part), system-clock adapter for release, controllable-clock adapter for the test composition, injected at composition; the domain reads no clock. The control is also used for the FR-22 limitation run, which moves the clock backwards after closing (TST-22) |
| A voting form with known opening and closing times | The ordinary creation and closing-time-change operations; no test-only route and no direct store write |
| Deterministic sign-in-code delivery failure | Failing delivery adapter in the ports-and-adapters part, bound only by the test composition; never reachable from the interface; never in the release configuration |
| Simultaneous ballot attempts, and a delete at the same moment as a cast | Concurrent requests; the unique constraint decides the duplicate case (§3.2) with no seam; the cast/delete test asserts one of FR-7's two allowed outcomes |
| A stop and start with records preserved | The durable store (ADR-008) and a restarted process against the same file; no authoritative in-memory ballot state |

No arrangement adds customer-visible behaviour (ES-6): every one is a composition binding or a process operation, and the release configuration contains none of the test adapters. If any arrangement is later found insufficient, the affected criteria are reported untested rather than making a control reachable from the interface (ADR-009).

### 3.8 What a second line is, and what it is not

A test is not a second line of defence. The enforcement table distinguishes a runtime mechanism (a schema constraint, a single write path, a durable commit, a unique key) from evidence (a test id or an inspection). Where the design claims a second line, it is a mechanism that holds independently of the code path; where it claims none — FR-19 — it says so. This is the distinction CR-13 makes when it records that the duplicate guard is one step deep.

---

## 4. The boundary and the two executable checks

### 4.1 The boundary for C-4

- **B-1a — data access is confined to the rule parts.** Only the identity part, the application services and the persistence part itself may import the persistence modules (records, repositories and the transaction runner); the storage driver may be imported only by the persistence part. The edge, views, domain and ports/adapters may not import any of them, open a transaction, or read or write a record.
- **B-1b — every refusal emitted by a response was decided by a rule part.** The domain owns a **refusal minting capability**: refusals are values minted only by the application services and the identity part through that capability. The edge receives a **verify-only** function at composition; a single terminal emitter verifies provenance before the view maps the code to a response. A handler that builds its own refusal (a plain object with a code) cannot pass the verifier, so the response is a fault, not a refusal. Every catalogued operation is registered through one binder that records it in a route manifest; handlers receive a plain context and never a response object; the emitter is the only response writer.
- **B-2 — Express is an edge, not a core.** Express is imported only by the HTTP edge. The composition root does not import Express; no part beneath the edge imports it or knows HTTP request/response objects.

The boundary is a prohibition on layers, as C-4 requires, and it is enforced by two checks: TST-38's structural half (B-1a, B-2) and behavioural half (B-1b). TST-37 evidences C-3's platform requirement.

### 4.2 TST-37 — the platform conformance check (C-3 / CR-14)

**What it does.** An executable check in the delivered tree starts the system with the documented command and inspects the running system, the dependency declaration, the Express application and the delivered interface reference.

**What it asserts (C-3 a–d).**

1. **Runs on Node.js.** The documented start command launches the system on a Node.js runtime (the runtime version is read from the process and recorded).
2. **Express is a declared runtime dependency.** The dependency declaration lists Express as a runtime dependency at the installed version.
3. **Every documented operation is registered on an Express route and answered through the Express application, with no hand-rolled dispatch layer answering it instead.** The check reads the delivered interface reference (`docs/08-api.md`) as the operation list, enumerates the routes registered on the Express application, matches each documented operation to exactly one Express route, and — separately from registration — issues each operation through the running server and asserts it is answered. A request intercepted by a custom HTTP handler outside the Express route stack fails the check.
4. **Every operation in the interface reference is answered.** Each documented operation is exercised (success or a specified refusal is an answer; an unregistered or unreachable operation is not).

**What makes it fail.** Express absent from the dependency declaration or not installed; the documented start command failing; an operation documented in `docs/08-api.md` not registered on the Express route stack; a documented operation answered by code outside the Express route stack; a documented operation not answered at all; the runtime not Node.js.

**Recorded negative run.** In a test build, one documented operation's route registration is removed; TST-37 must fail on "every documented operation is answered" and on the route match for that operation; the failing output is recorded; the route is restored and the check passes again. (If a second dispatch path can be introduced cheaply in the delivered build — for example a pre-Express request handler that answers one path — that variant is recorded too; the removal run is the mandatory one.)

### 4.3 TST-38 Check A — the structural boundary check (B-1a, B-2)

**What it does.** A static check over the delivered source tree, without starting the server, using the layer map and a module-import parser.

**What it asserts.**

1. **Layer map completeness.** Every source file under `src/` is classified into exactly one declared part (edge, views, identity, application services, domain, persistence, ports/adapters, composition root). A file that is unclassified or ambiguous fails.
2. **Import parsing and resolution.** Every module import is read statically; relative imports are resolved to files under `src/`; package imports are classified; an import that cannot be resolved statically, or a dynamic import whose target is not a literal, fails closed.
3. **The dependency rule and its permissions.** No import runs against the edges of §2.3; no cycle across parts; Express may be imported only by the edge; the persistence modules and the transaction runner only by identity, application services and persistence; the storage driver only by persistence; port definitions only by identity and application services (never adapter implementations); ports/adapters are not imported by the edge or views; the composition root imports no Express.
4. **Single emission path (static half).** Only the emitter module within the edge contains HTTP response-writing calls (send/JSON/end/head/status-setting); handlers and every other module contain none; handlers do not import Express.

**Pseudocode for Check A:**

```
checkA(sourceTree, layerMap, rules):
    files = every file under src/
    for file in files:
        parts = layerMap.classify(file)          # fail if none or >1
    graph = parse imports of every file; resolve relative specifiers
    if any import unresolved or dynamically computed: fail (fail closed)
    for each edge in graph:
        if edge not permitted by rules.parts: fail(file, line, rule)
    if cycle between parts: fail
    if response-writing call outside emit module: fail
    if express imported outside edge: fail
    report every violation with file, line, rule; exit 1 on any violation
```

**What makes it fail.** A file outside the layer map; a controller/handler importing persistence or the storage driver; an application service importing Express; any module outside the edge importing Express; a view importing services, identity, domain, persistence, ports or adapters; a service importing an adapter implementation instead of a port definition; a cycle; an unresolved or dynamic import; a response-writing call outside the emitter module; the composition root importing Express; a test adapter imported by production code.

**Recorded negative runs.** Three, each recorded with its failing output and then reverted: (1) the edge imports the persistence module — B-1a fails; (2) an application service imports Express — B-2 fails; (3) a handler contains a response-writing call — the single-emission rule fails.

### 4.4 TST-38 Check B — the behavioural boundary check (B-1b)

**What it does.** A behavioural check that builds the application through the seam that exists — **`createApp({ operations, views, verifyRefusal })`**, assembled from the delivered part factories — with a **recording verifier** and a **recording view**, drives every operation through it, and inspects what the parts were asked to do. `createSystem` wires its own views and verify capability and exposes no injection point; the seam `createApp` takes is the one the check uses, and the delivered emitter's rejection of an unminted refusal is proved by the fabrication probe rather than by the recording.

**What it asserts.**

1. **Manifest completeness and no stray routes.** The route manifest produced by `createApp` covers every operation in the catalogue exactly once; the Express route stack contains no route outside the manifest; every registered handler was created by the binder.
2. **Provenance on every emitted refusal.** Drive every operation through at least one success and every refusal condition the specification's acceptance criteria name for it (the check may reuse the acceptance-test scenarios). For every response that carries a refusal, the recording verifier must show that the refusal was verified and carried a valid provenance marker minted by the rule-part capability. A response carrying a refusal that never reached the verifier fails.
3. **The single emission path was used.** The recording view and verifier must show that every driven response was built by the view and, for refusals, passed through the verifier. A response produced without them fails.
4. **Forged-refusal negative run.** In a patched build, one handler returns a hand-built value with `kind: refusal` and a valid-looking code but no provenance. The emitter must reject it as a fault (a system fault, not a specification refusal), the fabricated code must not be emitted as a refusal, and Check B must fail.

**Pseudocode for Check B:**

```
checkB(system, catalogue, interfaceReference):
    app, manifest = createApp({operations, views, verify: recordingVerifier})
    register expected operations = catalogue ⊕ interfaceReference      # fail on mismatch
    if manifest.operations != expected: fail("manifest mismatch")
    if expressRouteStack(app) != manifest.routes: fail("stray or missing route")
    for each operation in expected:
        drive at least one success and every refusal condition named for it
        for each response:
            assert it was rendered by recordingView
            if response is refusal:
                assert recordingVerifier.verified(response.refusal) == true
                assert response.refusal.code in specification codes
    negativeRun: patch one handler to return fabricated refusal
        drive that operation
        assert emitter classified it as fault, not as a refusal
        assert checkB fails; record the failing output; revert
```

**What makes it fail.** A catalogued operation missing from the route manifest or registered outside the binder; a route outside the manifest; a response carrying a refusal that the verifier never saw; a response built without the view; a hand-built refusal being emitted as a specification refusal; a refusal code outside the specification's sixteen stable codes; a catalogue/interface-reference mismatch.

**Recorded negative run.** The forged-refusal patch above, with its failing output recorded and reverted. This is the behavioural half of C-4's required negative evidence; the static negative runs of §4.3 are the structural half.

### 4.5 TST-37 and TST-38 together: the C-3 and C-4 evidence

C-4 requires the architecture and records (this document; ADR-001 … ADR-013) **and** TST-38: an executable check that passes on the delivered build and whose checkability is demonstrated by a recorded failing run. The settlement supplies: the named separation and reason (§2), the rejected alternatives (§5), the boundary definitions (§4.1), and TST-38's two halves with four recorded failing runs (§4.3–§4.4, §4.6). TST-37 separately evidences C-3.

### 4.6 The recorded negative runs (required for the gate)

| Check | Deliberate break | Expected result |
|---|---|---|
| TST-37 | Remove one documented operation's Express route registration | Check fails: the operation is not matched to a route and is not answered |
| TST-38 Check A | Edge imports the persistence module | Check A fails on B-1a |
| TST-38 Check A | An application service imports Express | Check A fails on B-2 |
| TST-38 Check A | A handler contains a response-writing call | Check A fails on the single-emission rule |
| TST-38 Check B | A handler returns a fabricated refusal without provenance | Check B fails; the emitter classifies it as a fault, not a refusal |

Each run is recorded with its command and failing output in the round's evidence pack, and the build is restored to a passing state afterwards. A check that cannot produce its failing run is not evidence and C-4 is not met.

### 4.7 What the checks cannot prove

- **Check A proves import direction,** not the internal order of an operation or the correctness of a service's policy; the acceptance tests prove behaviour.
- **Check B proves refusal provenance** for the operation and refusal conditions it drives; a refusal path not exercised is not proven, and a service could still be a thin pass-through for successful outcomes. The acceptance tests and the module review remain the guard.
- **Check B depends on the single emission path.** The binder/manifest and the sole-emitter rule make a bypass fail the check, but a response path added outside the binder is detected only if the manifest or route stack disagrees; the module review covers generated or dynamic code.
- **No static check can prove** that the store engine does not retain order in its raw files; §3.3 states the limitation and the inspection surface, and ADR-004's reversal condition applies if the customer will not accept it.
- These limits are stated rather than hidden: the boundary claim is only as broad as the checks.

---

## 5. Rejected alternatives

Each is described with what it does better; the detail and the decision matrices are in the ADRs.

**5.1 Classic active-record MVC.** Controllers call model classes that own their persistence. It has no part that owns a transaction across records and no part that owns the observable refusal order; FR-19/NFR-1 and the seven precedence lists would hold only by convention. It is smaller and faster for the CRUD-shaped requirements, which is why it was the serious alternative (ADR-001).

**5.2 Business rules as an Express middleware pipeline.** The refusal order would become middleware registration order; a route could omit the FR-36 guard step; the transaction would span async middleware boundaries; responses would be written from several places, leaving no single view boundary (ADR-001, ADR-005).

**5.3 A separate controller part outside the edge (pass 1).** No functional requirement forces it; its job is transport mapping, which the edge can own. It is better for testing the mapping without HTTP, but it made the MVC name carry a part with no requirement-driven job (ADR-005).

**5.4 A pre-read of the FR-36 record on the guard path (pass 1).** The read, not the unique constraint, decides under the design's own serialised process model, so the architecture would have claimed a guard the production path never used and TST-19 would have passed only with a manufactured interleaving. It is simpler and more legible; that is why it survived into pass 1 (ADR-003).

**5.5 An account reference or a deterministic per-form token on the ballot.** An account reference pairs every ballot with its account (FR-35 fails); a per-form token is a value that matches between the two records, so the correlation check finds the pairing even though the raw account is hidden. Both would make the duplicate rule directly inspectable (ADR-004).

**5.6 The value-only unlinkability rule (pass 1).** It addresses columns but not order or timing, which the strict reading includes. It is cheaper — no `WITHOUT ROWID` representation, no inspection surface, no limitation to disclose (ADR-004).

**5.7 A static-only boundary (the pass-2 fallback).** Keeping only B-1a/B-2 and withdrawing the behavioural claim would be simple and certainly true, but C-4 asks for a boundary that a check can exercise and fail when the prohibited kind of work is performed; a purely structural check proves imports, not that refusals are decided in the rule parts (ADR-006).

**5.8 Masking in the view (pass 1).** It puts the full phone number into the representation part, and pass 1 left the rule in three incompatible places. It keeps the domain free of presentation and lets the mask follow the UX design (ADR-007).

**5.9 An in-memory store with a snapshot, or application-written files.** A snapshot can lose the most recently accepted ballots (FR-6/NFR-3); the single-ballot transaction would be lost on a crash; files re-implement atomicity and constraints in application code. Both are simpler and need no database dependency (ADR-008).

**5.10 WAL mode or a pooled asynchronous connection.** WAL retains persistent side files whose contents can hold write order and commit timing, for a concurrency the single process does not need; a pooled asynchronous connection allows statements of one transaction to interleave with another request unless carefully scoped, reintroducing the risk the single-ballot guard removes (ADR-008).

**5.11 Test-only interface controls (a clock route, a delivery-failure route, a pause endpoint).** They make tests easy but are customer-visible capabilities added for a test, forbidden by ES-6; a time-control route is also a security and scope addition (ADR-009).

**5.12 Time-limited sign-in and code, and a shared or multi-administrator sign-in.** A timer adds a failure mode and a refusal the requirements do not define; a shared sign-in blurs the subject boundary every administrator refusal depends on; several administrators in the interface is a capability and account lifecycle the requirements do not ask for (ADR-010, ADR-012).

---

## 6. Accepted trade-offs and limitations

Each is a deliberate consequence, in plain language, with where it is recorded and who was told. The customer-visible ones are reported to `ca`.

| # | Trade-off or limitation | Plain-language consequence | Recorded; told |
|---|---|---|---|
| T-1 | Unlinkability over auditability | "Whoever runs the system can see the counts but cannot work out how each account voted. The system cannot resolve a dispute about a specific account's ballot, cannot produce a receipt, and cannot show a voting timeline." | ADR-004; `ca` |
| T-2 | The engine-internal residual (N-2) | "The records cannot pair a ballot with an account. Someone who takes a copy of the database file and examines the storage engine's internal structures rather than the records might see that one ballot and one account's who-voted row were written together, and so pair that account with that option for that cast. The delivered system does not prevent that on this platform; the customer must accept it at the gate or require a different representation." | ADR-004, ADR-008; `ca` — **the one limitation that most needs the customer's attention** |
| T-3 | The single-ballot guard is one step deep | "If the unique constraint is dropped or a second write path is added, a second ballot can be accepted and the records cannot prove it afterwards. TST-19 and its removal diagnostic are the direct evidence." | ADR-003, CR-13; `ca` |
| T-4 | Small-electorate inference | "If exactly one ballot exists on a voting form, the only voter's choice is identifiable by elimination; an administrator watching the live count while a voter acts can correlate by observation. No stored record creates this." | ADR-004; `ca` |
| T-5 | The server clock is the time authority | "The voting window is only as good as the server's clock; the system cannot prove the closing instant to anyone and has no external time attestation." | ADR-008/§3.2; `ca` |
| T-6 | Single process, one file, no availability or backup | "If the process or the machine stops, the system is unavailable; a lost disk is lost voting records. The delivered system has no redundancy or backup; the confirmed boundary excludes them." | ADR-008; `ca` |
| T-7 | Masked phone numbers are still personal data; a full number passes through memory for delivery | "Every interface shows a masked number, and the full number never appears in a response; the full value exists only in the account record and the delivery path." | ADR-007; `ca` |
| T-8 | A sign-in replacement during an in-flight operation does not change that operation's decision | "A person who replaces their sign-in while a ballot operation is already running may still have that ballot decided under the old sign-in. The requirements state no rule; the snapshot is the simplest defensible semantics." | ADR-002; `ca` |
| T-9 | Phone canonicalisation and legacy-store migration | "A phone number is entered as a calling code plus a national number and stored in one canonical form; a number that cannot be canonicalised is refused, and a legacy free-text store must be converted with the operator's calling code or the server will not start. The canonical form is textual and does not reinterpret a country's trunk prefix or leading zeros." | ADR-011 Amendments 1 and 2; `ca` |
| T-10 | The phone number identifies the account at sign-in | "FR-34's 'used only to deliver' is met only under the journal ruling; the design enumerates the uses rather than denying them. The route is a proposal the customer may refuse." | ADR-011; `ca` |
| T-11 | A shown code is valid until used or replaced; a browser left open stays signed in until Sign out is used | "Anyone who sees a code can use it until it is used or re-issued; a browser left open remains signed in until Sign out (operation 17) ends the session; there is no expiry, lockout or rate limiting." | ADR-010; `ca` |
| T-12 | One administrator, provisioned out of band, no reset | "If the administrator secret is lost, the administrator side is unavailable until the operator re-provisions; there is no reset feature and no second administrator." | ADR-012; `ca` |
| T-13 | Some evidence comes from test composition bindings | "Some criteria are proved with a substituted clock or delivery adapter rather than the release wiring; the release configuration check and TST-37 cover the release build." | ADR-009; `ca` |
| T-14 | The behavioural check's residual risks (N-1) | "The boundary check proves refusals come from the rule parts for the scenarios it drives; a service could still be a thin pass-through for successes, and the minting function must never be exported. The static rules and the module review cover the accident cases." | ADR-006; `ca` |
| T-15 | Ballots are permanent; forms holding them are immortal; no correction or receipt | "A recorded ballot cannot be deleted or amended, and a form holding one can never be deleted; there is no undo and no receipt." | ADR-004, ADR-008; `ca` |
| T-16 | Masking is a domain value and the response shape is mode-dependent | "The domain knows what a mask is, and the response has a code field only while no provider is configured; both are reviewable and tested. Masking the provider account identifier is a second, separate mask rule." | ADR-007, CR-D15; internal/`ca` |
| T-17 | FR-22 is conditional on a monotonic release clock | "FR-22 holds only while the server clock used for phase decisions does not move backwards. If an operator sets the clock back after the closing time, the form can accept ballots again. The delivered design stores no closing fact; the alternative is a representation change (ADR-008 Option B)." | ADR-008 amendment; `ca` — the Customer must accept it at the gate or require Option B |
| T-18 | Open self-registration with unverified phone numbers | "Anyone can create any number of accounts by supplying different phone numbers, and each account can cast one ballot per voting form. The administrator is no longer a human gate on who has an account; the number of accounts is unbounded. The Customer accepted this knowingly in CR-16; the design does not remove it." | CR-16; ADR-012 amendment; `ca` |
| T-19 | The text-message auth token is stored in the same database file as the ballots | "The provider's account identifier and auth token are stored so the administrator can edit them in the application. Anyone who obtains the database file obtains the third-party credential as well as the ballot data; the file that must be protected for ballot secrecy now also holds a credential. The interface never returns the token and masks the identifier, but that does not protect the file. The release build must move the token out of the store or encrypt it." | CR-D15; ADR-013; `ca` — must be accepted at the gate or the reversal condition applied |

---

## 7. The decision records

| ADR | Decision | Rejected alternative (best) | Checkable reversal condition (summary) |
|---|---|---|---|
| **ADR-001** | Layered MVC with an Express edge, application services, identity part, domain, persistence, ports/adapters and composition root | Active-record MVC | TST-38 cannot classify/enforce the delivered build, or an operation's order/transaction must live outside the rule parts, or a second guarded write path exists |
| **ADR-002** | Identity part resolves the sign-in state once per operation; one shared first-code policy; snapshot semantics | Each service resolves the session itself | Two operations return different first codes for the same state, or the first condition is decided outside identity/services, or a tested requirement fails on the snapshot semantics |
| **ADR-003** | The FR-36 record's unique-rejection insert is the `already_voted` path; no pre-read; one transaction | Pre-read plus constraint | Two ballots accepted; or the removal diagnostic does not fail; or a pre-read reappears; or a second write path exists |
| **ADR-004** | No pairing/order/timing value in either record; random nonce and account keys; `WITHOUT ROWID`; disclosed engine limitation | Per-form derived token | TST-36 finds a pairing or an order channel; a forbidden column/identifier appears; or the customer rejects the engine limitation |
| **ADR-005** | Express is the only HTTP edge; one app/route table; transport middleware only; refusals as values; composition root no Express | Separate controller part outside the edge | TST-37 fails; an operation is answered outside the Express route stack; Express is imported outside the edge |
| **ADR-006** | Refusal minting capability, binder/manifest and one emitter; Check A static plus Check B behavioural with a forged-refusal negative run | Static-only boundary (narrow B-1b) | A forged refusal passes; an operation bypasses the binder/emitter; a response writer exists outside the emitter; the forged-refusal negative run does not fail |
| **ADR-007** | Masking in the domain masked-phone value; safe view models; mode-gated code field | Masking in the view | A full phone appears in a response; a release response shows a code; two mask shapes are produced |
| **ADR-008** | Embedded SQLite, one synchronous connection, rollback journal with full sync, `WITHOUT ROWID` records, no store clock; amendment: FR-22 is conditional on a monotonic release clock (T-17) | WAL or pooled async connection | A ballot is lost across a clean stop/start; a required constraint is not enforced; the order-channel assertions cannot pass; multi-process or engine-limitation acceptance fails; or the Customer refuses T-17 and Option B is required |
| **ADR-009** | Test arrangements as composition bindings; no test-only interface controls; no seam for TST-19 | Test-only interface controls | An arrangement becomes interface-reachable; a required criterion cannot be exercised; the release config check fails; TST-19's removal diagnostic does not fail |
| **ADR-010** | Code valid until used/replaced; sign-in lasts for the browser session; no timers, no lockout; sign out is operation 17 (`CR-D24`) | Time-limited code and sign-in | A replaced/consumed code completes a sign-in; a ballot without a completed sign-in is accepted; a bounded lifetime is requested; a sign-in survives the browser session; a signed-out cookie still authenticates |
| **ADR-011** | Voter identifies by calling code plus national number, normalised to canonical text and matched exactly; uses enumerated; re-issue use added by Amendment 1 | Issued account reference | The gate refuses the route; the FR-34 inspection finds an unlisted use; a canonicalisation or migration failure is a defect the Customer will not accept; or the Customer requires typed storage (ADR-011 Amendments 1 and 2) |
| **ADR-012** | Separate administrator sign-in; one administrator provisioned out of band; account creation is public operation 14; no subject link | Several administrators through the interface | An administrator-only operation is reached without `not_administrator`; a second administrator is creatable; the Customer requires administrator-only creation or the gated self-registration variant; provisioning is not performable (ADR-012 amendment) |
| **ADR-013** | The delivery provider account identifier and auth token are stored in the one SQLite file so the administrator can edit them (CR-D15); the interface masks the identifier and never returns the token; limitation T-19 accepted | Token in the environment only, or encrypted with an operator key | The release build must move the token out of the store or encrypt it; or the Customer refuses T-19; or the token is found in any operation response |

---

## 8. Traceability

The chain is `CR → FR → UC → ADR → TST` (charter §5). CR-14 and CR-15 take the constraint branch (`CR → constraint → test`); the other thirteen take the behavioural branch. All 36 functional requirements appear below; `CR-7` is the withdrawal and has no row content.

| CR | FR | UC | ADR | TST |
|---|---|---|---|---|
| CR-1 | FR-1 | UC-2, UC-3, UC-9 | ADR-001, ADR-008 | TST-1 |
| CR-2 | FR-2, FR-3, FR-4 | UC-9, UC-10 | ADR-001, ADR-003, ADR-004, ADR-008 | TST-2, TST-3, TST-4 |
| CR-3 | FR-5, FR-6, FR-7 | UC-6, UC-10, UC-11, UC-12 | ADR-001, ADR-003, ADR-008, ADR-009 | TST-5, TST-6, TST-7 |
| CR-4 | FR-8, FR-9, FR-10, FR-11, FR-12, FR-13, FR-14 | UC-1, UC-2, UC-3, UC-4, UC-5, UC-6 | ADR-001, ADR-002, ADR-005, ADR-008, ADR-009, ADR-012 | TST-8, TST-9, TST-10, TST-11, TST-12, TST-13, TST-14 |
| CR-5 | FR-15, FR-16, FR-17 | UC-9, UC-10 | ADR-001, ADR-002, ADR-008, ADR-009 | TST-15, TST-16, TST-17 |
| CR-6 | FR-18, FR-19 | UC-10 | ADR-003, ADR-008, ADR-009 | TST-18, TST-19 |
| CR-7 | — (withdrawn) | — | — | — |
| CR-8 | FR-20 (with FR-12) | UC-4, UC-5 | ADR-001, ADR-008 | TST-20 (with TST-12) |
| CR-9 | FR-21, FR-22 | UC-4, UC-5, UC-10 | ADR-001, ADR-008 | TST-21, TST-22 |
| CR-10 | FR-23, FR-24, FR-25, FR-26, FR-27, FR-28 | UC-8, UC-10, UC-13 | ADR-005, ADR-006, ADR-007, ADR-009, ADR-010, ADR-011 | TST-23, TST-24, TST-25, TST-26, TST-27, TST-28 |
| CR-11 | FR-29, FR-30 | UC-11, UC-12 | ADR-002, ADR-008 | TST-29, TST-30 |
| CR-12 | FR-31, FR-32, FR-33, FR-34 | UC-7, UC-8 | ADR-007, ADR-011, ADR-012 | TST-31, TST-32, TST-33; FR-34 inspection |
| CR-13 | FR-35, FR-36 | UC-10 | ADR-003, ADR-004, ADR-008 | TST-35, TST-36, with TST-19 shared |
| CR-14 | — constraint C-3 | — | ADR-005 | TST-37 |
| CR-15 | — constraint C-4 | — | ADR-001, ADR-006 | TST-38 |
| CR-16 | FR-31 (restated for public registration; docs/02 v2.0 still carries the old administrator-only statement — see the note below) | UC-7 (actor restatement pending in docs/03) | ADR-011, ADR-012 | TST-31 (restated), TST-37 operation list |

**Source restatements still owed by their owners.** `docs/02` FR-31/AC-31.4 and `docs/03` UC-7 still describe account creation as administrator-only; `src/` still implements the delivered v1.1 administrator-only operation. `docs/10` v2.0 already designs the public registration screen and keeps S8 only while a decision keeps the administrator's power; this decision removes that power, so the client rebuild drops S8. Those source documents and the implementation are not edited here (they are outside this decision's edit scope); the design record above is the requirement until they are restated. `TST-31`'s old expectation of `not_administrator` on account creation is superseded by CR-16 and must be restated with FR-31.

**What this table does not claim.** It does not claim any test exists or has run. `TST-n` names the test the verification group implements; `docs/09-verification.md` records what was implemented. The TST-38 negative runs and TST-37's run are required evidence in the round pack.

---

## 9. Implementation obligations and delegated implementation choices

**Obligations of the implementation and verification phases (settled here, not open design):**

1. **The records and representation of `docs/05-data-model.md`**, including `WITHOUT ROWID`, the declared columns, the constraints, the append-only rules and the inspection surface; a migration that changes any of these is a decision change (ADR-004, ADR-008).
2. **The single cast transaction** exactly as §3.2: no pre-read of the FR-36 record, the unique rejection mapped to `already_voted`, one transaction, restart-from-the-start on contention. TST-18/TST-19 and the removal diagnostic are the evidence.
3. **The one-way dependency rule and the boundaries B-1a/B-1b/B-2**, with TST-38 Check A and Check B implemented and their four negative runs recorded (§4.3–§4.6).
4. **The platform evidence:** TST-37 implemented against `docs/08-api.md` and its failure run recorded.
5. **The ordered refusal rules of §3.6**, with the first code from identity and the later codes from each operation's service policy; a transport-level input error is not a refusal code.
6. **The five test arrangements** as composition bindings (ADR-009); no test control through the interface.
7. **The masking and mode rules** (ADR-007; §2.6), and the sign-in lifetime and identification decisions (ADR-010, ADR-011).
8. **The administrator provisioning step and the separate administrator sign-in** (ADR-012).
9. **The T-17 limitation and the release clock:** no implementation may claim FR-22 unconditionally; the release run instructions must state the monotonic-clock operating condition, and the TST-22 clock-reversal limitation run must record the reopening and the failing FR-22 assertion as limitation evidence (ADR-008 amendment).
10. **Public registration and the canonical phone form:** operation 14 has no entitlement condition and no `not_administrator` refusal (CR-16; ADR-012 amendment); since CR-D30 it is the **code-completing** half of a two-step registration and its refusals are `wrong_sign_in_code` → `phone_taken`; operations 2, 4 and 19 take a calling code and national number and use the canonical form, mask and legacy migration of ADR-011 Amendment 2 (`docs/05` §5.4); `docs/02` FR-31, `docs/03` UC-7 and `src/` are outside this document's edit scope and must be restated by their owners; `docs/10` v2.0 already designs the public route and must drop its conditional S8 now that this decision removes the administrator-only power. TST-31 is restated for the public operation. (TST-37's operation list has since grown to eighteen; see items 12 and 13.)
11. **The delivery settings and the stored token (CR-D15):** operations 15 and 16, the `delivery_settings` table, the `000000` code with its interface disclosure (the disclosure itself was later removed by `CR-D22`; the code behaviour is unchanged), and the accepted limitation T-19 / `ADR-013` reversal condition (release must move the token out of the store or encrypt it). `docs/08` §4.15–4.16 fixes the shapes.
12. **Sign out and the remembered choice (`CR-D23`, `CR-D24`):** operation 17 (`POST /api/sign-out`, no refusals, idempotent) ends the stored sign-in on the server by setting `ended_at`, so a replayed cookie resolves to no requester, and clears the cookie. The remembered choice is **client-only** in `localStorage`, keyed by form reference, and no server operation, table, column or audit entry knows it; `CR-13`/`ADR-004` remain untouched. `docs/08` §4.17 fixes the operation shape.
13. **Read the session (operation 18, `CR-D25`) and the header name (`CR-D32`):** `GET /api/session`, no refusals; anonymous is a successful answer. This is the client's one read that restores the signed-in header and memory after a refresh; for a voter it returns the subject, the account's own name (added by CR-D32) and at most the masked phone, never option, ballot, count or full-phone data. The operation count is **eighteen** at this point and the refusal-code count stays **sixteen**.
14. **Two-step registration (operation 19 and changed operation 14, `CR-D30`):** operation 19 starts a registration — pending row with name, canonical phone and code digest, same code/delivery mechanism as sign-in, `phone_taken` and `code_delivery_failed`; operation 14 now takes `registration_ref` + `code`, checks `wrong_sign_in_code` then `phone_taken`, creates the account and deletes the pending row in one transaction. No new refusal codes; the account exists only after the code, and creation does not sign in. Pending rows have no time expiry (same rule as a started sign-in), are superseded by a newer start for the same number and are single-use. The operation count is **nineteen**, the refusal-code count remains **sixteen**; TST-37's equality now carries nineteen.
15. **First-start demo content (`CR-D33`):** the store seeds one clearly labelled demo form with three sample options when it is first opened empty; a `seed_marker` row survives deletion, so the demo is never re-created and a store that already had forms is never joined by it. The seed is demo content, not election data, and is recorded in `docs/05` and `README.md`.

**Delegated implementation choices (not design questions; recorded in the module documentation):** the concrete SQLite driver package that provides synchronous transaction control and `WITHOUT ROWID`; the exact Express major version and minimal middleware set; the exact operation paths and request/response shapes in `docs/08-api.md`; the module and file names within the declared parts; the exact transport-level input-error representation (which is not one of the sixteen stable refusal codes); and the concrete mechanics of the one-time legacy-phone migration within the rule in `docs/05` §5.4. These are implementation decisions under the settled design; they are not open questions, and none may change a decision record's chosen option without a new ADR.

---

**End of the settled architecture.** It is read with `docs/05-data-model.md` and `decisions/ADR-001.md` … `ADR-013.md`. The gate checks C-3 through TST-37, C-4 through this document, the decision records and TST-38's two halves, and the accepted limitations of §6 through the customer's acceptance at the round gate.
