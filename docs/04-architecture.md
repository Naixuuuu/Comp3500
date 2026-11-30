# 04 — Architecture

| | |
|---|---|
| Document | A3 — the architecture: the structural view, where each invariant lives, the decision summaries, the rejected designs and the accepted trade-offs |
| Version | 1.0 |
| Status | **For implementation, verification and the round gate.** The single design, examined against its alternatives under the amended single-option rule (`process/00-charter.md` §8; journal entry 004). |
| Prepared by | `dg-design`, architect, design group |
| Prepared for | `dv-impl` (implementation), `dv-verify` (test arrangements and evidence), `dg-ux` (the interface boundary), `pm` (the gate) |
| Input | `docs/02-specification.md` v1.0; `docs/03-use-cases.md` v1.0; `docs/01-requirements.md` v3 (FROZEN); `docs/00-glossary.md` v4; `process/01-journal.md` entries 004–009; `process/00-charter.md` §4, §5, §8; `contract/02-contract-terms.md` §3, §4.2 |
| Decision records | `decisions/ADR-1.md` … `decisions/ADR-14.md`; the data definitions are in `docs/05-data-model.md` |
| Vocabulary | `docs/00-glossary.md`. This document uses its canonical terms; where a Customer quotation appears it is in the Customer's wording, and the prose around it is canonical. |
| Date | 30 November 2026 |

---

## 1. Purpose, and how to read this document

### 1.1 What this document is

This is the structural design the development group builds against. It says what the parts are, what each part may depend on, what each part is forbidden to do, where each invariant is enforced and what enforces it a second time, which decisions were taken (with their detail in `decisions/`), which designs were rejected and why, and what the accepted trade-offs cost. It also answers, explicitly, the six design obligations the specification records as ES-1 … ES-6 and the design matters it records as gaps G-3 … G-11.

It is not a second specification. It adds no customer-visible behaviour. Where the requirements and this design appear to disagree, the disagreement is listed in §12 and reported in `process/logs/dg-design/log.md` — the design does not settle it by itself where a customer or `ca` ruling is needed.

### 1.2 The single design and its evaluation

The charter requires one design per architecturally significant decision, with the alternatives recorded and a checkable reversal condition (charter §8, amended by the customer in journal entry 004). This document presents that one design. Its evaluation is not in a separate "second option": it is in the fourteen decision records, each of which names at least one rejected alternative, states what the rejected alternative does better, gives a weighted matrix with the weights fixed before the scores, and names an observable condition under which the design would be reversed. `process/03-metrics.md` measure M5 counts decisions recorded with a rejected alternative and a checkable reversal condition; every ADR in `decisions/` is written to that measure.

### 1.3 What each part of the document is for

| Reader | Sections that matter first |
|---|---|
| `dv-impl` | §2 (structure and dependency rules), §3 (invariants and their enforcement), §5 (the command surface), §8 (refusal codes and precedence), §13 (traceability), `docs/05-data-model.md` |
| `dv-verify` | §3 (what the second lines are), §6 and §7 (the five test arrangements and ES-1 … ES-6), §8 (codes to assert), §13 (test ids) |
| `dg-ux` | §2.7 (the interface boundary — what may cross to the client and what may not), §5 (capabilities and deliberate absences), §11 (gaps G-3, G-5, G-10) |
| `pm` and `ca` | §4 (decision summaries), §10 (accepted trade-offs), §12 (points of tension) |

---

## 2. Structural view

### 2.1 The layers and their dependency rule

The design has four layers and a composition root. The dependency rule is a rule about imports: a module may import only from the layers it is allowed to depend on, and the module review checks it (charter §4 artefact A7 requires the module documentation to state purpose, rationale, implementation and interface; this section adds the dependency statement to that requirement).

| Layer | Components | Responsibility | May depend on | Forbidden to do |
|---|---|---|---|---|
| **Presentation** | `web` | Accept a request, resolve the sign-in reference from the session-scoped cookie, call one application operation, render the result or the refusal, render the countdown data, carry the refusal code through unchanged | Application layer only; the value shapes the application returns | No business rule; no direct store access; no direct delivery; no clock; no refusal decision; no interface text invented in the layer (wording belongs to `docs/06-ux-design.md`); never send an account identifier, a ballot reference or a full phone number to the client |
| **Application** | `app-identity`, `app-accounts`, `app-forms`, `app-balloting`, `app-counts` | One operation per use-case step: authorise the requester, open the transaction, sample the clock, ask the domain for decisions, call repositories and ports, commit, map store outcomes to the specification's refusal codes; the sign-in-state read of ADR-13 and ADR-14 is an application read | Domain; the ports it defines (repositories, clock, delivery, pending-code provider, random source, transaction observer) | No store access except through its repositories; no direct text-message call except through the delivery port; no clock read except through the clock port; no rendering; no SQL; no provider specifics |
| **Domain** | `domain` | Pure rules and values: the phase function, ballot validation and the refusal precedence, the option-set rules, live/final availability, the refusal-code vocabulary, the masked-phone value type, the identifier and instant value types | Nothing (language value types only) | **No store, no clock, no randomness, no identifiers, no delivery, no transport, no framework, no environment, no logging, no interface text** (ADR-5 states the full list) |
| **Infrastructure** | `store`, `clock`, `random`, `delivery-simulated`, `delivery-release`, `delivery-failing`, `sign-in-store`, `pending-code-simulated` | Implement the ports: relational repositories with transaction and constraint semantics, the system clock, the random source, the delivery adapters and the simulated adapter's pending-code view, session state storage | Domain and application port definitions | No business rule; no refusal decision; no phase decision; no entitlement check; no interface text; must report facts (rows, delivery outcomes, unique/foreign-key rejections), never decide what they mean |
| **Composition root** | `main` and the provisioning command | The only place that sees every layer: bind ports to adapters from the deployment configuration, including the test bindings of ADR-12; provision the administrator identity out of band | Every layer and every adapter | No business rule; not reachable through the delivered interface; no test binding in the release configuration |

### 2.2 Components and the use cases they serve

| Component | Layer | Responsibility in one paragraph | Requirements and use cases |
|---|---|---|---|
| `web` | Presentation | The HTTP interface and the rendered pages: the voter view of a voting form and its countdown, the ballot control, the voter sign-in screens, the administrator screens for forms, accounts, live and final counts and the re-issue list, and the message rendering that maps a refusal code to UX wording | FR-1, FR-2, FR-9, FR-15, FR-16, FR-24, FR-25, FR-29, FR-30, FR-33; UC-1 … UC-13 |
| `app-identity` | Application | Voter sign-in start (account lookup by phone number, code generation through the random source, delivery through the port), voter sign-in completion (code check, sign-in subject issued), administrator sign-in, the administrator's re-issue operation, and the sign-in-state read that renders the caller's own state (ADR-13) and the pending simulated code (ADR-14) | FR-8, FR-23, FR-24, FR-25, FR-27, FR-28; UC-1, UC-8, UC-13; ADR-4, ADR-6, ADR-7, ADR-8, ADR-13, ADR-14 |
| `app-accounts` | Application | Administrator-only account creation with one name and one phone number; the uniqueness check and the `phone_taken` refusal; the masked-phone value is what leaves the layer | FR-31, FR-32, FR-33; UC-7; ADR-8 |
| `app-forms` | Application | Administrator-only creation, viewing, option-set change (only before opening), closing-time change (only while not closed), deletion (only when no recorded ballots); the phase rules for every form operation; the deletion transaction of ADR-10 | FR-1, FR-9, FR-10, FR-11, FR-12, FR-13, FR-20, FR-22; UC-2, UC-3, UC-4, UC-5, UC-6; ADR-3, ADR-10 |
| `app-balloting` | Application | The one cast operation: the refusal precedence, the single transaction, the who-voted insert, the recorded-ballot insert, the code mapping and the retry rule | FR-3, FR-4, FR-5, FR-7, FR-17, FR-18, FR-19, FR-21, FR-25; UC-10; ADR-1, ADR-2, ADR-10 |
| `app-counts` | Application | The one count computation: per-option aggregate from recorded ballots; the live-count authorisation (administrator, while open) and the final-count authorisation (any signed-in account, after closing) | FR-5, FR-29, FR-30; UC-11, UC-12; ADR-11 |
| `domain` | Domain | The rules and value types: `phase(opening, closing, now)`, ballot validation and precedence, option-set rules, count availability, refusal codes, masked phone, identifiers, instants | All CRs; the rules that the application and presentation must not duplicate |
| `store` | Infrastructure | Repositories over the relational store, the transaction runner, and the reporting of constraint outcomes to the application | ADR-1, ADR-2, ADR-9, ADR-10, ADR-11 |
| `clock` | Infrastructure | The clock port's release implementation (the system clock) | ADR-3, ADR-12 |
| `random` | Infrastructure | The random source for ballot nonces and opaque identifiers (a cryptographically secure source, not derived from anything personal) | ADR-1, ADR-9 |
| `delivery-*` | Infrastructure | The three delivery adapters of ADR-4: simulated (until release), release (the chosen service), failing (test composition only) | FR-23, FR-26, FR-27; ADR-4, ADR-12 |
| `sign-in-store` | Infrastructure | The sign-in state: the pending voter sign-in and its current code digest, the completed sign-in subject, the administrator credential verifier, the delivery outcome | FR-23, FR-24, FR-27; ADR-7, ADR-8 |
| `main` / provisioning | Composition | Bind ports to adapters from configuration; provision the one administrator identity out of band; nothing reachable through the delivered interface | CR-4; ADR-8, ADR-9, ADR-12 |

**Is anything in this table a public capability?** No. The component names are internal. The capabilities the interface exposes are listed in §5 and each one traces to a use case or a requirement; nothing else is built.

### 2.3 The dependency rule and how it is enforced

1. **Imports.** Presentation imports application only. Application imports domain and its own port definitions. Domain imports nothing project-specific. Infrastructure imports domain and application port definitions. Only the composition root imports adapters.
2. **The write surface.** Only `app-balloting` writes a recorded ballot or a who-voted record; only `app-forms` writes a voting form and its options; only `app-accounts` writes an account; only `app-identity` writes sign-in state and audit events. No repository is exposed to presentation, so no route can reach the store without going through an application operation.
3. **The absence of an ambient clock.** The domain cannot read a clock; the application reads only the clock port. A controlled-clock test (ADR-12) fails if any phase decision escapes the port, which is a deliberate tripwire.
4. **The absence of a delivery call outside the port.** The identity module never names a provider; only `delivery-*` does.
5. **The review checklist.** The module review checks: the imports; that each refusal code is produced by an application operation through a domain decision; that no business rule exists in presentation or infrastructure; that no account identifier is passed to a recorded-ballot repository; and that no test-only binding is reachable from a route.

### 2.4 Figure 1 — the dependency structure

The figure is specified as a node-and-edge list so it can be drawn without further decisions; it is a **sketch** in the charter's sense only in that it is not rendered here, and its content is exact. Nodes are the components of §2.2. Edges are "may depend on".

| From | Edges to | Edge meaning |
|---|---|---|
| `web` | `app-identity`, `app-accounts`, `app-forms`, `app-balloting`, `app-counts` | presentation calls application operations only |
| `app-identity` | `domain`, clock port, delivery port, pending-code provider port, random port, `sign-in-store` port, audit port | application calls domain rules and the ports it owns |
| `app-accounts` | `domain`, account repository port, random port | as above |
| `app-forms` | `domain`, form repository port, ballot repository port (count only), clock port, transaction observer port | as above |
| `app-balloting` | `domain`, ballot repository port, who-voted repository port, clock port, random port, transaction observer port | as above |
| `app-counts` | `domain`, ballot repository port (aggregate read only), clock port | as above |
| all application components | `domain` | the rules |
| `domain` | — | no project edge; language value types only |
| `store` | domain and application port definitions | implements repositories and the transaction runner |
| `clock`, `random`, `delivery-*`, `sign-in-store`, `pending-code-simulated` | domain and application port definitions | implement ports |
| `main` / provisioning | every layer and every adapter | composition and provisioning only |

No edge runs upwards: presentation is never called by application, application is never called by domain or infrastructure, domain is never called by presentation directly, and no adapter is imported outside the composition root.

### 2.5 Runtime view — casting a ballot

This is the safety-critical path. It is written as the order the implementation must preserve; the refusal precedence in it is the one in `docs/02-specification.md` §3.0, and the transaction rule is ADR-2.

1. The browser sends the voting form reference and the option or options named, carrying the sign-in cookie. It sends **no account identifier**; the account can only come from the completed voter sign-in.
2. `web` calls the `app-balloting` cast operation with the sign-in reference, the voting form reference and the named options.
3. The application resolves the sign-in. If there is no completed voter sign-in on an account, it returns `not_signed_in` and writes nothing.
4. The application opens one transaction, samples the clock once, and passes the instant, the sign-in's account and the request values to the operation.
5. The repository reads the voting form. Absent → `form_not_found`.
6. The domain decides the phase from the sampled instant. Before the opening time → `form_not_open`; at or after the closing time → `form_closed`.
7. The domain validates the ballot: no option named, or any named option not belonging to that voting form → `invalid_option`; more than one option named (after the previous check) → `multiple_options`.
8. The repository reads the who-voted record for (voting form, account). Present → `already_voted`.
9. The repository inserts the who-voted record for (voting form, account); the record's primary key rejects a second row. A rejection is translated to `already_voted` (the attempt lost a simultaneous race) and the transaction ends.
10. The repository inserts the recorded ballot — voting form, option, and a random nonce from the random port. Any failure aborts the transaction, so neither row exists.
11. Commit. A store-contention outcome restarts the whole transaction from step 4; it never resumes from the pre-check of the failed attempt.
12. On success the application returns the recorded outcome. `web` renders the confirmation message from the UX message table. The response carries **no ballot reference and no receipt**; the confirmation is a message, not evidence the voter can use later (FR-3 and the accepted limitation in `docs/02-specification.md` §6.4).

**Why this order matters.** Steps 3–8 produce the readable refusal; steps 9–11 are the only guarantee. The pre-check in step 8 is not the guard (ADR-2); the constraint in step 9 is. The whole path is one transaction so an accepted outcome cannot exist without the record.

### 2.6 Runtime view — viewing a voting form, its countdown and a count

1. `web` calls the application's form view operation with the voting form reference and the sign-in reference (which may be absent).
2. The application samples the clock once and reads the voting form and its options.
3. The domain returns the phase. Before the opening time: the interface states the phase and shows no countdown value; it may show the fixed opening and closing times (gap G-10) but no countdown. While open: the interface receives the remaining interval to the closing time sampled at the response and updates it locally from a monotonic timer; it never shows a positive value after zero. At or after closing: the closed phase and no positive remaining time.
4. Counts are separate reads. The live count is available only to a completed administrator sign-in while the form is open (FR-29); the final count only to any completed sign-in once the closing time has passed (FR-30: "signed in" is read as a completed sign-in of either kind, because AC-30.2 requires the administrator to see it — see XD-10 in §12); a voter request for the live count is refused `not_administrator` and a request for the final count before closing is refused `final_count_not_available`. The count itself is always the per-option aggregate from recorded ballots (ADR-11).
5. **The sign-in-state read (ADR-13, ADR-14) comes before these states on the client.** The client reads the caller's own sign-in state to render the session bar, the signed-out or signed-in ballot region, the administrator affordances, the already-signed-in state and the replacement warning; on the voter sign-in screen it reads the started voter sign-in and, in the simulated composition only, the current pending code. The read is a display input: it never changes a decision, and the application still authorises every operation from the cookie (I-6, I-11, I-16, I-17).

### 2.7 The interface boundary — what may cross to the client, and what may never cross

The client is not trusted; it may ask, and it may render, but every decision is made on the server. The boundary is the place where the unlinkability and personal-data decisions become checks.

| May cross to the client | Why it is allowed |
|---|---|
| An opaque session-scoped sign-in reference in a cookie | It is the only identity the client presents; the server resolves it and never trusts a client-supplied account identifier |
| The voting form's name, options, opening and closing times, and phase | Required to present the form (FR-2, FR-9, FR-15, FR-16) |
| The remaining interval to the closing time while the form is open | Required by FR-16; it is a display value derived from a server sample |
| A masked phone number | Required by FR-33; the full number never leaves the account and delivery paths |
| The refusal code, verbatim | Required so that the tests and the UX map messages to codes (`docs/02-specification.md` §3.0) |
| The live count, only to a completed administrator sign-in, while the form is open | Required by FR-29 |
| The final count, only to a completed sign-in (of either kind), once the closing time has passed | Required by FR-30; AC-30.2 requires the administrator to see it (XD-10) |
| The caller's own sign-in state: which sign-in this browser has completed or started, the masked phone number of the account concerned, and the delivery outcome of its own sign-in code | Navigation plumbing for the client design's session bar and screen states (ADR-13); it is the caller's own state, not another subject's |
| The simulated sign-in code, only in the simulated composition and only for the caller's own started voter sign-in | Required by FR-23 until release and by FR-27's re-issue recovery (ADR-14); the release composition contains no code value and no code-returning member (ADR-4, ADR-14) |
| The delivery mode in force (simulated or release) | The client must render the honest copy about the code after a reload (ADR-13); it is configuration, not personal data |
| The confirmation message "the ballot was recorded" | A message, not a receipt; it carries nothing the voter could use later |

| Never crosses to the client | Why |
|---|---|
| The full phone number, in any response or message | FR-33; the only consumer of the full number is the delivery adapter |
| Any account identifier in a ballot request or a ballot response | The account comes from the sign-in only (ADR-1, ADR-2) |
| Any ballot reference, nonce or receipt token | No receipt is required; a ballot reference would be a value the voter could later use to pair (ADR-1) |
| Any per-account count, count history, voting timeline or list of who voted | These would be correlation channels (ADR-1, ADR-11) |
| The sign-in code at release, in any response, screen or audit value | FR-26, FR-28; the release adapter does not return it, the release serializer has no member for it and no release plaintext is stored (ADR-14) |
| The sign-in reference itself, in any response body | The reference is the bearer credential; it stays `HttpOnly` in the cookie and the sign-in-state read does not repeat it (ADR-13) |
| Another subject's sign-in state, sign-in code, or a pending code for a sign-in the caller does not hold | The read is scoped to the caller's own cookie and accepts no subject input (ADR-13, ADR-14); this would be a scoping defect |
| A per-account "this account has already cast a ballot" state, even for the caller's own account | It reads the who-voted record for display; the record is the guard inside the cast operation, and `already_voted` is the specified statement (ES-5; §5.2) |
| The stored records themselves | The inspection tests inspect the store directly; the interface exposes none of it |
| Any test-only control (time, delivery mode, transaction pause) | ES-6 and ADR-12; the test seams are composition bindings |

**One completed sign-in per browser session.** The cookie carries one sign-in reference (ADR-7; `docs/05-data-model.md` §3.7); starting or completing a new sign-in replaces the previous one. The sign-in-state read therefore reports at most one subject, and the client design's two session-bar statements are mutually exclusive in fact. This is the session model the client design assumes and escalates (UX E-4/ES-1); this document confirms it.

---

## 3. Where the invariants live

Each invariant has an enforcement point and, where one exists, a second line of defence. A "second line" is a mechanism that holds when the first is wrong or bypassed; where the design has none, the table says so rather than inventing one. That is the honest form of the E-1 cost CR-13 records.

| # | Invariant | Source | Enforcement point (first line) | Second line of defence | Evidence |
|---|---|---|---|---|---|
| **I-1** | A ballot names exactly one option, and that option belongs to the voting form it is cast on; a ballot that does not is refused | FR-2, FR-3, FR-4; CR-2 | The domain's ballot validation in the cast operation, in the specified precedence: none or foreign → `invalid_option`; more than one (after the ownership check) → `multiple_options` | The stored ballot's option reference is a composite reference to an option that belongs to the same voting form, so the store cannot hold a ballot naming another form's option even if the validation is bypassed (ADR-10's constraint set) | TST-2, TST-3, TST-4 |
| **I-2** | Every accepted ballot is recorded, durably, and is the only source of counts | FR-3, FR-5, FR-6; CR-3; NFR-3 | The cast transaction commits the ballot or the operation returns a refusal; "accepted" is reported only after the commit. Counts are read as aggregates of recorded ballots | The store's durable commit; the stop/start test; the deliberate absence of any stored count (ADR-11), so a count cannot disagree with the ballots | TST-3, TST-5, TST-6 |
| **I-3** | An accepted ballot is never lost to a deletion of its voting form | FR-7, FR-13; CR-3, CR-4; ES-3 | The delete transaction counts the recorded ballots and refuses `form_has_ballots`; the cast transaction and the delete transaction each hold their check and their write in one transaction | The store's restrict rule on the ballot's voting-form reference (ADR-10): the deletion cannot commit while a ballot references the form, and the cast cannot commit against a deleted form | TST-7, TST-13 |
| **I-4** | One account casts at most one ballot on a given voting form, including simultaneous attempts | FR-18, FR-19; CR-6; NFR-1; ES-1 | The unique (voting form, account) who-voted record inserted in the same transaction as the ballot; a losing attempt commits nothing and is refused `already_voted` (ADR-2) | **None that is independent.** The pre-check is not a second line (both attempts pass it). The backstops are the declarative constraint itself, the transaction rollback, the single write path, and the mandatory TST-19. This is the cost CR-13 records and the design states rather than hides. | TST-18, TST-19 |
| **I-5** | A recorded ballot cannot be tied to its account by value, order or timing, and the who-voted record does not show which ballot an account cast | FR-35, FR-36; CR-13; NFR-2; ES-4 | The data definitions: the ballot holds the voting form, the option and a random nonce; the who-voted record holds the voting form and the account; neither holds a time, a sequence or a shared value, and no cast event is recorded (ADR-1) | The inspection tests TST-35 and TST-36; the schema review rule that no future column may add a pairing, time or sequence value; the removal of any join key so the pairing cannot be expressed in code | TST-35, TST-36 |
| **I-6** | Administrator-only operations are refused without a completed administrator sign-in | FR-8, FR-14, FR-29, FR-31; CR-4, CR-11 | The application checks the sign-in subject kind first, before any other condition, for every administrator-only operation; a voter subject and an unauthenticated requester both receive `not_administrator` | One application operation per administrator capability, with no route able to reach a repository directly (ADR-5); the subject kind is set only by a completed administrator sign-in, never by a request field (ADR-8) | TST-8, TST-14, TST-29, TST-31 |
| **I-7** | The live count is available only to the administrator while the form is open; the final count only to a completed sign-in (of either kind) once it has closed | FR-29, FR-30; CR-11; XD-10 | The application authorises the audience and the phase before computing; the count operation returns nothing for the wrong audience or phase | Counts are produced by one read-only operation from the recorded ballots (ADR-11), so no other response can contain a count; the presentation carries counts only from that operation | TST-29, TST-30 |
| **I-8** | No ballot before the opening time or at or after the closing time; options freeze at opening; no change after closing; a closed form cannot be reopened | FR-11, FR-12, FR-17, FR-21, FR-22; CR-4, CR-5, CR-8, CR-9 | The pure phase function, evaluated from the one instant sampled at the start of each operation, inside the operation's transaction (ADR-3) | One write path per form operation; every closing-time change goes through the change operation and is refused `form_closed` once closed; the controlled-clock tests (ADR-12) would expose an operation that read time elsewhere; a write that meets store contention restarts its transaction from the beginning, re-sampling the instant and re-reading the voting form | TST-11, TST-12, TST-17, TST-21, TST-22 |
| **I-9** | Each account has exactly one phone number, and each phone number belongs to exactly one account | FR-31; CR-12 | The account data definition holds one phone number, and the store enforces uniqueness on the exact stored text (ADR-6 records the exact-text decision) | The application's pre-check produces `phone_taken`; the transaction maps a uniqueness rejection to the same refusal (ADR-9) | TST-31 |
| **I-10** | The only personal data held about a voter is a name and one phone number; every interface shows the phone number masked | FR-32, FR-33; CR-12; NFR-4 | The account data definition has only those two personal fields; the masked-phone value type is the only phone representation the application returns (ADR-5) | The recorded inspection of stored record types (NE-3) and the message audit TST-33; no other record type stores an account's personal data (the delivery record references the account, not a second copy of the number) | TST-32, TST-33; NE-3 inspection |
| **I-11** | A ballot requires a completed voter sign-in on an account | FR-24, FR-25; CR-10 | The cast operation requires an account subject, and an account subject is created only by the correct sign-in code (FR-24); a started but incomplete sign-in does not count | The cast request carries no account identifier, so the sign-in reference is the only identity route and cannot be bypassed by sending an account | TST-24, TST-25 |
| **I-12** | A delivery failure is reported, recorded and recoverable by re-issue, and never silently blocks a voter | FR-27; CR-10 | The delivery port returns a typed outcome; the application records the failure in the audit trail and reports `code_delivery_failed`; the administrator's re-issue generates and delivers a new code and records the re-issue | The deterministic failing adapter (ADR-4, ADR-12) exercises the path in TST-27; the re-issue is available only to a completed administrator sign-in | TST-27 |
| **I-13** | The system never presents the phone as verified | FR-28; NFR-5 | The delivery adapter decides whether a code is displayed (simulated yes, release no) and the interface text comes from the UX message table; no application or domain value describes the phone as verified | The message audit TST-28 covers every message the interface defines; the release configuration check confirms no simulated path is bound | TST-28 |
| **I-14** | Refusal codes and their precedence are exactly the specification's | `docs/02-specification.md` §3.0; the FRs that name each code | One domain policy per operation returns the ordered decisions; the application maps them to the stable codes; presentation carries a code through unchanged | The tests per acceptance criterion assert the exact code; the review checklist compares each operation's order with §3.0; no new code is introduced by any layer | The TST ids of the affected FRs, asserted per criterion |
| **I-15** | No test-only capability is reachable through the delivered interface | ES-6; ADR-12 | The test seams are composition bindings; the release configuration binds only release adapters | The release configuration check (TST-26's configuration review) and the interface inspection; a route that controls time or delivery would fail the review | TST-26 and the configuration review |
| **I-16** | The sign-in-state read reveals only the caller's own sign-in state; it never returns another subject's state, the sign-in reference, an account reference, a ballot value, a count or a full phone number | ADR-13; CR-13, CR-12; FR-33 | The application resolves the cookie and takes no subject argument; the read touches only `sign_in` and the account's masked phone number; the response serializer has a fixed shape | The boundary list in §2.7 names the forbidden members; the interface tests and the boundary review check them; the read has no write path | Interface tests and the boundary review (the new operations are to be named by `dv-verify` in `docs/09-verification.md`) |
| **I-17** | The pending simulated sign-in code is supplied only in the simulated composition, only for the caller's own started voter sign-in, never at release, never to an administrator and never after the sign-in completes | ADR-14; FR-26, FR-28; ADR-4 | The `pending_code` member is serialised only when the simulated composition binds the pending-code provider; the application asks it only for a started voter sign-in and only from the caller's cookie | The release serializer has no such member; the release delivery adapter returns no plaintext and no release plaintext is stored; the release configuration and register check (TST-26, C-14) confirm the binding | TST-26's configuration review, the register check and the re-issue tests (TST-24, TST-27) |

**The one-step warning, stated where the implementer will see it.** I-4 has no independent runtime second line. If a future change splits the cast transaction, opens a second write path or drops the unique constraint, the single-ballot rule is gone and the records cannot prove it afterwards. The module documentation for `app-balloting` must say this in the same words, and TST-19 must be kept in the mandatory set.

---

## 4. Decision summaries

One paragraph per decision record; `decisions/ADR-n.md` holds the detail, the alternatives, the matrix and the risks.

### ADR-1 — recorded-ballot unlinkability (CR-13)

**Decision.** A recorded ballot is (voting form, option, random nonce); the who-voted record is (voting form, account); neither carries a time, a sequence or a shared value, and no cast event is recorded. **Rejected for:** storing an account reference on the ballot (pairs every ballot), a deterministic per-form token on both records (pairs by equality), and cryptographic credentials (out of scope, and unable to change raw-storage access). **Reversal:** a second ballot from one account accepted, or TST-36 finding any pairing value, time or sequence.

### ADR-2 — the single atomic step for the single-ballot rule (CR-6, FR-19, ES-1)

**Decision.** One transaction inserts the unique (voting form, account) who-voted record and then the recorded ballot; the store's constraint decides every simultaneous attempt, the pre-check is only for a readable refusal, and a losing attempt commits nothing. **Rejected for:** pre-check only (races), an in-process lock (holds in memory, not data), and the account on the ballot (fails ADR-1). **Reversal:** two recorded ballots for one account and form in TST-19/TST-18, or any second write path to either record.

### ADR-3 — the voting window and the countdown target (CR-5, CR-8, CR-9)

**Decision.** The opening and closing times, evaluated against one server-sampled instant per operation, are the only definition of the phase; the countdown targets the closing time only and is display-only on the client; a closed form cannot be reopened because every change after closing is refused. **Rejected for:** the client deciding (untrusted clock), a scheduled closure flag (a second authority that can fail), and the two-phase countdown (the customer chose one target). **Reversal:** a ballot accepted at or after its closing instant, or a closed form accepting a ballot again.

### ADR-4 — the text-message delivery boundary (CR-10, C-1)

**Decision.** Delivery is a port with declared outcomes, implemented by a simulated adapter (until release), a release adapter (the chosen service; never displays the code) and a test-only failing adapter, selected only at composition. **Rejected for:** inline provider calls (simulate/release and honesty become branches in the flow), one adapter with a mode flag (the rejection and display code share a component), and mocking the provider transport in tests (a mock is not the documented request). **Reversal:** a release configuration shows a code or binds the simulated adapter; the failing adapter is reachable in release.

### ADR-5 — layering and the pure domain (all CRs)

**Decision.** Presentation over application over a pure domain, with infrastructure implementing ports; only the composition root sees every adapter; the domain has no store, clock, randomness, delivery, transport, framework, environment, logging or interface text. **Rejected for:** active-record MVC (rules and writes merge), route handlers with inline store access (rules repeat), and hexagonal ports with an ambient clock (defeats the controlled-clock tests). **Reversal:** more than one write path for the guarded records, or a required criterion that cannot be tested without editing the rules.

### ADR-6 — how a voter identifies their account (gap G-1, CR-12, FR-34)

**Decision.** The voter types the phone number stored on the account, matched as exact text with no format rule; the journal entry 009 ruling places this within the sign-in step, and FR-34's uses are enumerated rather than denied. **Rejected for:** a name (not unique), an issued account reference (new stored data), and a new personal value such as an email address (forbidden). **Reversal:** the gate refuses the route, or the FR-34 inspection finds an unlisted use.

### ADR-7 — how long a sign-in and a sign-in code last (contract proposal 5)

**Decision.** A code is valid until used or replaced by a re-issue; a completed sign-in lasts as long as the browser session; there is no timer, no sign-out, no lockout and no rate limiting. **Rejected for:** timed code and sign-in (new failure modes and refusals the register does not contain), and timed code only (same problem, one timer). **Reversal:** a replaced or consumed code completes a sign-in, a ballot is accepted without a completed sign-in, or the customer requests a bounded lifetime through a change request.

### ADR-8 — administrator sign-in, the first administrator, and account creation (CR-4)

**Decision.** Administrator sign-in is separate from voter sign-in; exactly one administrator identity is provisioned out of band with a salted verifier and no in-system creation or change; administrator entitlement comes only from a completed administrator sign-in; accounts are created by an administrator through the interface; the administrator identity and any voter account held by the same person are not linked (gap G-8 answered by absence of a link). **Rejected for:** one shared sign-in (blurred entitlement), several administrators in the interface (a capability and a lifecycle out of scope), and a flagged account (mixes personal data and entitlement). **Reversal:** an administrator operation reached without `not_administrator` being cleared, or a second administrator creatable through the interface.

### ADR-9 — the store and the transaction boundary (CR-3, FR-6, ADR-2, ADR-10)

**Decision.** One durable relational database embedded in the single server process, with enforced uniqueness and foreign keys; one transaction per writing use case containing both its check and its write; the concrete engine is an implementation choice that must meet the stated properties. **Rejected for:** in-memory with a snapshot (loses accepted ballots), application-written files (re-inventing atomicity and constraints), and a document store without constraints (moves the second line into code). **Reversal:** an accepted ballot lost across stop and start, or a required constraint not enforced in the delivered configuration.

### ADR-10 — concurrent cast and delete safety (FR-7, ES-3)

**Decision.** The deletion transaction counts the ballots and the store's restrict rule refuses the deletion if a cast commits in the interval; the cast in the same race is refused `form_not_found` when the deletion wins; both outcomes are the requirement's allowed ones. **Rejected for:** count-only (loses a ballot), soft delete (the form would still exist), and an application lock (not a data guarantee). **Reversal:** TST-7 produces an accepted ballot absent from the records, or any path deletes a form holding ballots.

### ADR-11 — counts are made from the recorded ballots (CR-11, FR-5)

**Decision.** Every live and final count is a per-option aggregate computed from recorded ballots at read time; no count, running total, cache or count table is stored; no cut other than per voting form and per option is exposed. **Rejected for:** running totals and cached counts (a second source of truth that can disagree with the ballots). **Reversal:** a count differs from the ballots, or a cut other than per form and per option is exposed.

### ADR-12 — the five test arrangements (ES-2, ES-6)

**Decision.** The five arrangements are composition bindings — a controllable clock, ordinary operations for known times, a failing delivery adapter, concurrent requests with a test-only transaction observer, and a durable store that survives a stop and start — none reachable through the delivered interface; the release composition contains none of them. **Rejected for:** no seams (time and delivery uncontrolled, overlap hoped for), test-only interface endpoints (customer-visible capability), and direct record manipulation (bypasses the operations under test). **Reversal:** an arrangement becomes reachable through the interface, a required criterion can no longer be exercised deterministically, or the release composition cannot be shown to contain only release adapters.

### ADR-13 — the client reads the requester's own sign-in state (client design D-15)

**Decision.** The client reads its own sign-in state through one read operation, `GET /api/sign-in-state`, scoped to the caller's cookie, accepting no subject input and changing nothing; it returns the caller's own completed/started state, the masked phone number of the account concerned, the delivery outcome of its own sign-in code and the delivery mode, and never the sign-in reference, an account reference, a ballot value, a count or another subject's state. It confirms one completed sign-in per browser session. **Rejected for:** no operation (the session bar shows less; the delivered client states cannot be rendered truthfully), a client-held display copy (stale or false), a server-rendered client shell (changes the client increment's shape) and a state field on every response (all shapes change and some pages still lack it). **Reversal:** the gate rules it a new capability (fallback: the bar shows less), or the response ever contains a forbidden value or another cookie's state.

### ADR-14 — the pending simulated code is a simulated-only member of that read (FR-23, FR-27)

**Decision.** The client obtains the current pending simulated sign-in code from the `pending_code` member of the sign-in-state read; it is present only in the simulated composition, supplied by the delivery adapter that delivered the code, readable only by the caller's own started voter sign-in, never shown to the administrator, never stored as a plaintext value, and does not exist at all in the release composition. **Rejected for:** the administrator's re-issue response (shows the voter's credential), the restart flow (the re-issued code could never be presented), a stored plaintext code on `sign_in` (a stored credential and a release exposure), and a separate simulated-only route (a second surface addition for the same page state; retained as the fallback because its release absence is structural). **Reversal:** a release response ever contains a code, the member reaches the wrong caller or an administrator, or the simulated re-issue cannot be completed through the client (fallback: the separate simulated-only route).

---

## 5. The command surface, and the capabilities deliberately absent

### 5.1 What the interface exposes

Each capability is a use case or a requirement, except the last row, which is the navigation plumbing the delivered client design needs; there is nothing else. "Audience" is enforced in the application layer (I-6, I-7), not in the navigation, and the plumbing read is not an authority for any operation.

| Capability | Audience | Requirements and use case | Refusals it can return |
|---|---|---|---|
| Sign in as administrator | Anyone | FR-8; UC-1 | `wrong_credentials` |
| Sign in as a voter: start (phone number) and complete (sign-in code) | Anyone | FR-23, FR-24, FR-33; UC-8 | `account_not_found`, `code_delivery_failed`, `wrong_sign_in_code` |
| Create, view, change options of, change closing time of, and delete a voting form | Administrator (create/change/delete); view is not restricted by the requirements | FR-9, FR-10, FR-20, FR-13; UC-2, UC-3, UC-4, UC-5, UC-6 | `not_administrator`, `form_not_found`, `form_closed`, `options_frozen`, `form_has_ballots` |
| List the voting forms and select one | Anyone (the requirements do not restrict viewing) | UC-3 step 1 and UC-9 step 1 assume a voting form is selected; FR-1, FR-9, FR-15 | `form_not_found` when a selected voting form does not exist |
| View a voting form's options, phase and countdown | Anyone (the requirements do not restrict viewing; UC-9 preconditions do not include sign-in) | FR-2, FR-15, FR-16; UC-9 | `form_not_found` |
| Cast a ballot | A completed voter sign-in on an account | FR-3, FR-4, FR-25; UC-10 | the ballot precedence in §8 |
| View the live count | Administrator, while the form is open | FR-29; UC-11 | `not_administrator`, `form_not_found` |
| View the final count | Any completed sign-in (an administrator sign-in or a voter sign-in), once the form has closed | FR-30, AC-30.2; UC-12; XD-10 | `not_signed_in`, `form_not_found`, `final_count_not_available` |
| Create a voter account | Administrator | FR-31; UC-7 | `not_administrator`, `phone_taken` |
| Re-issue a sign-in code after a recorded delivery failure | Administrator | FR-27; UC-13 | `not_administrator` |
| Read the requester's own sign-in state (and, in the simulated composition, the current pending simulated sign-in code) | Anyone; returns only the caller's own state | Navigation plumbing for the client design (D-15; P-1, P-11, P-12, P-14; S1-E4/E5, S2-E7/E9, S3); FR-23, FR-27; ADR-13, ADR-14 | No refusal codes: an unsigned request returns the unsigned state; the `pending_code` member is supplied only in the simulated composition |

**The two additions are navigation plumbing, not requirement-level capabilities.** The sign-in-state read performs no action, changes nothing and returns only the caller's own state (the information the caller already holds by holding the cookie); the pending-code member is the simulated transport's display mechanism for FR-23 and FR-27, and does not exist in the release composition. The design flags both for `ca` (XD-11, XD-12); if the gate rules the read a new customer-visible capability, ADR-13's fallback is the reduced session bar ("shows less"), and the client increment is built smaller rather than blocked.

### 5.2 What is deliberately not built

| Not built | Why |
|---|---|
| Editing or deleting an individual recorded ballot | No operation on a recorded ballot is required (`docs/02-specification.md` §6.4); adding one is a scope change |
| A receipt or a voter-verifiable record | Not required; a receipt is a reserved concept (`docs/00-glossary.md` §4) and a scope addition |
| Sign-out, sign-in expiry, lockout, rate limiting | Not required; operational hardening is out of scope (ADR-7) |
| Changing or deleting an account; changing a phone number | No account lifecycle (confirmed out of scope) |
| Creating or changing an administrator identity through the interface | ADR-8; account lifecycle out of scope |
| Changing a voting form's opening time | No requirement defines it; the opening time is a creation-time property (ADR-3) |
| Any other change to a voting form (name, other details) | The specification defines exactly two change operations: options and closing time (FR-12) |
| Deleting a voting form that holds a recorded ballot | FR-13, and it can never become possible (ADR-10) |
| Viewing voter accounts, a who-voted list, or any per-account record | Not required, and a who-voted list beyond the failure list would be a correlation surface (ADR-1) |
| A per-account or per-time count of any kind | Not required, and it would be a correlation channel (ADR-11) |
| Any customer-visible test control | ES-6; ADR-12 |
| Reading another subject's sign-in state or pending code, or the sign-in reference itself in a response | The read is scoped to the caller's own cookie and accepts no subject input (ADR-13, ADR-14); another subject's state would be a boundary defect |
| A per-account "this account has already cast a ballot" state, even for the signed-in account | New customer-visible capability, not required; the who-voted record stays the guard inside the cast operation and `already_voted` is the specified statement (ES-5) |
| A pre-delete "this voting form holds recorded ballots" read | Not required; the delete protection is the `form_has_ballots` refusal at the attempt, and the fact is not needed before it (ES-3) |
| Data export, backup, monitoring, multi-tenancy, localisation, mobile layout | Confirmed out of scope (`docs/01-requirements.md` §4.3) |

### 5.3 The operations whose interface the specification does not fully describe

**The selection route.** The use cases assume a person can select a voting form (UC-3 step 1, UC-9 step 1), but no requirement states a listing view. The design provides a list of the voting forms with their names and phases, reachable by anyone, as the route by which the required view and the counting operations are reached. It exposes nothing beyond what FR-1, FR-9 and FR-15 already allow (the names, the phases and, once opened, the countdown data), and no acceptance criterion asserts the list's content. It is recorded in §12 as an interpretation for `ca`.

**The sign-in-state read and its pending-code member.** The client design assumes every screen can state the requester's own sign-in state (D-15) and that the voter sign-in screen can show a re-issued simulated code after a reload (D-12); neither is a use case, and the specification does not describe an operation for either. ADR-13 and ADR-14 record the decision: one read operation, scoped to the caller's own cookie, that changes nothing and returns only the caller's own state; the pending simulated code is a member of that read, present only in the simulated composition. Both are classified as navigation/simulated-transport plumbing and flagged for `ca` (§12 XD-11, XD-12); the client design's session-bar states are reduced if the gate refuses the read (ADR-13's fallback).

**Creation and change input.** Creation of a voting form needs a name, an opening time and a closing time; creation of an account needs a name and a phone number; a closing-time change needs an instant. The specification does not fix refusal codes for malformed input to these operations (it fixes the refusal register for the requirement-level conditions). The design therefore treats input that cannot be parsed as the operation's data — a missing name, a malformed instant — as a **transport-level input error**: the request is rejected before the operation, no state changes, and it carries a transport error that is not one of the sixteen stable refusal codes. This adds no requirement-level refusal and no capability, but it is an interpretation the specification does not state; it is listed in §12 for `ca`.

---

## 6. The phone number's uses (ES-5)

The specification requires the phone number's uses to be enumerated, because FR-34 is evidenced only by inspection (ES-5; NE-1). The enumeration is:

1. **Stored** as the account's single phone number.
2. **Typed by the voter** to identify the account at the start of voter sign-in, matched as exact text (ADR-6; journal entry 009 ruling).
3. **Compared** to enforce one account per phone number (FR-31; the store's uniqueness on the exact text).
4. **Used as the delivery target** of the sign-in code (FR-23) and of a re-issued code (FR-27), through the delivery port.
5. **Displayed** only in masked form wherever an interface shows it (FR-33), including the caller's own sign-in-state read (ADR-13).

There is no other use. In particular the number is not compared as a prefix or a fragment, is not used as a search key for any other operation, is not stored on a recorded ballot or on the who-voted record, is not included in a count, and is not copied into the audit trail (the delivery record stores the account reference, from which the account's one stored number is resolved for the AC-23.2 inspection). This enumeration is the object the FR-34 inspection checks; it is a closed list, and a future use not on it is a defect against `docs/05-data-model.md` §5.

---

## 7. The specification's escalations, answered (ES-1 … ES-6)

### ES-1 — The duplicate guard is one step deep

**Answer.** It is one step, by construction, and the step is the transaction of ADR-2: the unique (voting form, account) who-voted record and the recorded ballot commit together, and the store's constraint decides simultaneous attempts. It is made correct by putting the guard in the data (a declarative unique constraint) rather than in a read or a process lock, and by keeping exactly one write path. It is tested by TST-19 with the arrangement of ADR-12: two attempts are held after both have passed the pre-check, released together, and the test asserts one recorded ballot, the other attempt `already_voted`, and a further attempt also `already_voted`. The alternative (an account reference on the ballot) and the cost are in ADR-1 and ADR-2, and the reversal condition CR-13 names is repeated in ADR-1.

### ES-2 — The five test arrangements

| # | Arrangement the specification requires | How the design provides it | Test ids it serves | Customer-visible? |
|---|---|---|---|---|
| 1 | Control of the system's notion of the current time | The clock port, bound to the system clock in release and to a controllable clock in the test composition; every phase decision uses the sampled instant, and the domain cannot read a clock (ADR-3, ADR-5, ADR-12) | TST-15, TST-16, TST-17, TST-20, TST-21, TST-22 | No — no route sets or reads the clock |
| 2 | Known opening and closing times for a voting form | The ordinary creation operation takes both instants, and the ordinary change operation changes the closing time (FR-9, FR-20); the test drives the delivered operations, not the columns (ADR-3, ADR-12) | TST-15, TST-16, TST-17, TST-20, TST-21 | No — it is the requirement's own capability |
| 3 | Deterministic sign-in-code delivery failure | The delivery port and the test-only failing adapter, bound at composition (ADR-4, ADR-12) | TST-27 | No — not reachable through the interface |
| 4 | Simultaneous ballot attempts, and a delete at the same moment as a cast | Concurrent requests against the one server, plus a test-only transaction observer that can hold two operations after their pre-checks and before their first writes (ADR-2, ADR-10, ADR-12) | TST-7, TST-19 | No — the observer is a composition binding |
| 5 | A stop and start with the stored records preserved | The durable store and the single-process run model; the test stops and starts the process against the same store (ADR-9, ADR-12) | TST-6 | No — it is a process operation, not a capability |

If any arrangement cannot be provided, the affected criteria are reported as untested, not hidden (`docs/02-specification.md` §7.2). The design provides all five; arrangement 4 is the one most likely to be got wrong in implementation, which is why the observer's pause point is part of the module documentation.

### ES-3 — The deletion and the cast must be safe against each other

**Answer.** ADR-10: the delete transaction counts the ballots and refuses `form_has_ballots`; the store's restrict rule is the second line, and the cast loses with `form_not_found` if the deletion wins. The test arrangement is arrangement 4 above; TST-7 asserts that the outcome is one of the two allowed and that no accepted ballot is absent from the records.

### ES-4 — The who-voted record and the recorded ballots must not be correlatable

**Answer.** ADR-1: the data definitions carry no pairing value, no time and no sequence, the ballot's key is a random nonce, the who-voted record's key is (voting form, account), and no cast event or receipt exists. `docs/05-data-model.md` §5 states the deliberate absences so that a future column is a design change, and TST-36 performs the correlation check the specification describes.

### ES-5 — The phone number's uses must be enumerated

**Answer.** §6 above enumerates the five uses and states there is no other. The enumeration is the object of the FR-34 inspection (NE-1), not a test claim.

### ES-6 — The design must not add customer-visible behaviour for a test arrangement

**Answer.** Every arrangement is a composition binding or a process operation; none is a route, request field, screen or administrator operation. The release configuration check (TST-26's configuration review) confirms that the release composition binds only release adapters, uses the system clock and contains no transaction pause. §5.2 lists the capabilities deliberately absent, and §12 records the input-validation and selection-route interpretations this design had to make.

---

## 8. Refusal codes and where they are produced

The codes are the specification's (`docs/02-specification.md` §3.0); the order is part of the observable behaviour. One domain policy per operation returns the decisions in this order, and the application maps them to the codes; no layer introduces a code.

| Operation | Order in which the conditions are checked | Where |
|---|---|---|
| Cast a ballot | `not_signed_in` → `form_not_found` → `form_not_open` → `form_closed` → `invalid_option` → `multiple_options` → `already_voted` | `app-balloting` + `domain` (ADR-2, ADR-3) |
| Administrator changes a voting form | `not_administrator` → `form_not_found` → `form_closed` → `options_frozen` | `app-forms` + `domain` (ADR-3) |
| Administrator deletes a voting form | `not_administrator` → `form_not_found` → `form_has_ballots` | `app-forms` (ADR-10) |
| Voter sign-in | `account_not_found` → `code_delivery_failed` → `wrong_sign_in_code` | `app-identity` (ADR-4, ADR-6, ADR-7) |
| Administrator sign-in | `wrong_credentials` (on a failed credential) | `app-identity` (ADR-8) |
| Account creation | `not_administrator` → `phone_taken` | `app-accounts` (ADR-8, ADR-9) |
| Final count | `not_signed_in` → `form_not_found` → `final_count_not_available` | `app-counts` (ADR-11) |
| Live count | `not_administrator` → `form_not_found` | `app-counts` (ADR-11) |
| Re-issue a sign-in code | `not_administrator`; the operation is normally reached from the recorded-failure list, and a re-issue for a sign-in without a recorded failure is the same operation rather than a new refusal (the specification defines no code for it) | `app-identity` (ADR-4, ADR-7) |
| Read the requester's own sign-in state | No refusal codes: an unsigned request is a success shape reporting the unsigned state. The read cannot produce a requirement-level refusal; its `pending_code` member is present only in the simulated composition | `app-identity` (ADR-13, ADR-14) |

**The two notes that keep the table honest.**

1. The precedence is asserted by the tests that the affected FRs name; the domain policy's order is the single place a change could break it, and the review checklist compares it with §3.0.
2. A store constraint failure is mapped to the same code the pre-check would have produced (`already_voted`, `phone_taken`, `form_has_ballots`, `form_not_found`); a failure that cannot be mapped is a system fault, not a refusal, and TST-7, TST-19 and TST-31 exercise the mappings.

---

## 9. Rejected designs

Each of these was considered as a whole design and rejected for the reason given. They are not module alternatives; they are shapes the system could have taken.

**R-1 — the deterministic per-voting-form voter token.** Both records would carry a one-way value derived from the account and the voting form, so the who-voted record could be matched to the ballot without storing the account in the ballot. This is the most tempting design because it is small and it makes the duplicate check easy. It is rejected because equality is the pairing: the value that lets the system match the two records is the value an inspector uses, so the strict reading of CR-13 (journal entry 009, G-2) fails. ADR-1 records it as alternative A2.

**R-2 — the account reference on the ballot.** The ballot stores the account (or the phone number) and a unique constraint enforces the single-ballot rule directly. It is the cleanest duplicate design and the reason it loses is one sentence of CR-13: the records would show how every account voted. It is retained as the reversal fallback for ADR-1 and ADR-2, because if the one-step guard ever fails, this is what restores it.

**R-3 — the client as the time authority.** The client counts down and tells the server what time it thinks it is; the server trusts it. Small, fast and wrong: a client clock can be changed and a client can be written to ignore its countdown, and the requirement's refusal must be observable at the server (FR-21). ADR-3 records it as alternative C1.

**R-4 — the stored closed flag and the closure job.** A closure job (or an administrator action) marks a voting form closed. It makes closure visible in the data, which is attractive for auditing, but it introduces a second authority that can disagree with the stored closing time, and a failed job accepts ballots after the closing instant (FR-21). ADR-3 records it as C2.

**R-5 — the stored running count.** Each ballot increments a per-option counter. It makes the live count cheap, but it is a second copy of information that FR-5 says is made from the ballots, and any drift — a crash, a bug, a repair — is a requirement failure. ADR-11 records it as K1.

**R-6 — the in-memory store with a periodic snapshot.** Fast, simple to reset for tests, and unable to satisfy FR-6 when the snapshot lags: a voter can be told a ballot was recorded and lose it in a crash. ADR-9 records it as I1.

**R-7 — one sign-in that recognises administrators.** One entry, one flow, one screen. It blurs the two subject kinds that every administrator refusal depends on, and the two credential mechanisms (a secret versus a code to a phone number) have different second steps. ADR-8 records it as H1.

**R-8 — test-only interface controls.** A route that sets the clock or forces a delivery failure would make the tests simple to write, and it would be customer-visible behaviour added to satisfy a test — exactly what ES-6 forbids. ADR-12 records it as L2.

**R-9 — cryptographic anonymous credentials and a verifiable count.** This is the design that would address an operator with raw storage access, which ADR-1 explicitly does not. It is rejected on scope: the customer confirmed no cryptographic verifiability, no auditor and no key holder, and the remaining schedule does not carry it. It is recorded because a reader should see that the design knows what it is not.

---

## 10. Accepted trade-offs, including the uncomfortable ones

These are the consequences the design accepts deliberately. Each is stated in plain language; the ones with a customer-visible consequence are escalated to `ca` in the round evidence pack (the escalation list is in `process/logs/dg-design/log.md`).

| # | Trade-off | What the design gives up | Plain-language consequence | Where recorded |
|---|---|---|---|---|
| T-1 | Unlinkability over auditability | No record can tie a ballot to an account; no voting timeline; no dispute resolution; no receipt | "Whoever runs the system can see the counts but cannot work out how each account voted; the system cannot help resolve a dispute about a specific account's ballot, and a voter who mis-selects cannot correct it." | ADR-1 |
| T-2 | One-step duplicate guard | No independent runtime second line; the guard lives in one transaction | "If the one step is wrong, a second ballot can be accepted and the records cannot prove it afterwards; the concurrency test is the direct evidence." | ADR-1, ADR-2, CR-13 |
| T-3 | The server's clock is the definition of the window | No external time attestation; a wrong host clock makes the window wrong | "The voting window is only as good as the server's clock; the system cannot prove the closing instant to anyone." | ADR-3 |
| T-4 | Counts are computed, never stored | Every count read scans the form's recorded ballots | "A count is exact by construction but costs a read each time; no performance target is claimed." | ADR-11 |
| T-5 | Single process, single store | No availability, redundancy, failover or backup in the delivered code | "If the process or the machine stops, the system is unavailable; the records live in one file and losing it loses the voting records." | ADR-9 |
| T-6 | One administrator, provisioned out of band, with no reset | No in-system recovery, no second administrator, no account lifecycle | "If the administrator secret is lost, the administrator side is unavailable until the operator re-provisions; there is no reset feature." | ADR-8 |
| T-7 | Exact-text phone matching, no format rule | A legitimate voter can be refused `account_not_found` for a spacing difference | "The administrator and the voter must type the number the same way; the design does not decide which differences are harmless, because the specification forbids inventing a format rule." | ADR-6, gap G-11 |
| T-8 | The phone number is used to identify the account at sign-in | FR-34's "only to deliver" is met only under the journal entry 009 reading | "The number has a second use at sign-in; the ruling says that is within the sign-in step, and the design enumerates the uses rather than denying them." | ADR-6, §6 |
| T-9 | No sign-in or code expiry | A shown code stays usable until used or replaced; a browser stays signed in | "Anyone who sees a code can use it until it is used or re-issued; a browser left open remains signed in." | ADR-7 |
| T-10 | Some evidence comes from the test composition | The clock, delivery adapter and concurrency observer are substituted in those runs | "Some criteria are proved with a test configuration rather than the release wiring; the release configuration check is what covers the difference." | ADR-12 |
| T-11 | Ballots are permanent and forms holding them are immortal | No correction, no cleanup, no removal of an erroneous voting form | "A recorded ballot can never be deleted or amended, and a voting form that holds one can never be deleted; the requirements ask for exactly that protection, and it has no undo." | ADR-1, ADR-10 |
| T-12 | A voting form can be created that never opens | Closing at or before opening is accepted because no refusal rule exists | "An administrator can create, or change, a form that never opens; the design refuses nothing the specification does not name." | ADR-3, gap G-6 |
| T-13 | The interface can show fixed times before opening | Allowed by gap G-10; no countdown value | "Before a form opens, the screen may show when it opens and closes; it may not show a countdown." | ADR-3 |
| T-14 | The client can read its own sign-in state | One more read on page loads; the surface grows by one operation that the customer never asked for | "The client shows the person which sign-in this browser has completed; the read performs no action and reveals nothing about anyone else. If the gate refuses it, the client shows only the sign-in links and the states that depend on the bar are reduced." | ADR-13 |
| T-15 | The simulated composition holds and re-serves the pending sign-in code | A plaintext credential in the simulated adapter's memory until it is replaced or used; one composition-dependent member in the response | "Until release, the code the screen already shows can also be re-read by the same browser after a re-issue; at release there is no code value to expose. A restart loses the pending display but not the sign-in itself." | ADR-14 |

---

## 11. The design matters and gaps, answered (G-3 … G-11)

The specification records these as design matters or gaps, not as open questions for the customer; the design group answers them here and in the ADRs.

| Gap | Question | Design answer |
|---|---|---|
| G-3 | What does the interface show after the closing time? | The application reports the closed phase and no positive remaining time (AC-16.4); the exact wording and layout are UX's (`docs/06-ux-design.md`). The final count becomes available to a signed-in account (ADR-11). |
| G-4 | Who is told about a delivery failure? | The voter sees `code_delivery_failed` and is not left in silence (FR-27); the administrator sees the sign-in in the recorded-failure list (identified by the account's name and masked phone number) and can re-issue it (UC-13). The audit trail records the failure. |
| G-5 | Must the countdown update without a reload? | Yes: the application returns the remaining interval sampled at the response, and the interface updates it locally from a monotonic timer without a reload; display granularity is UX's (ADR-3). |
| G-6 | What closing-time values may the administrator set? | Any instant. No format rule and no refusal is invented; the phase rule handles a past instant (closed immediately) and a closing time at or before the opening time (the form is never open; the ballot precedence returns `form_not_open` before opening and `form_closed` from the closing instant). |
| G-7 | May a voting form be created with no options? | Yes. No minimum is invented; a zero-option form never presents an option, so every ballot on it is refused `invalid_option` (FR-4). |
| G-8 | May an administrator also hold a voter account? | Neither required nor forbidden. The administrator identity and voter accounts are separate records with no link; a person may hold both and signs in separately. The system does not model the overlap (ADR-8). |
| G-9 | Live count requested while the form is not open | The live-count operation returns a count only while the form is open; before opening the administrator sees the phase and no count (no refusal, as UC-11 A1 states), and after closing the administrator sees the final count through the final-count operation. A voter or unauthenticated request is refused `not_administrator` first, per the precedence. |
| G-10 | May opening and closing times be shown as fixed timestamps before opening? | Yes, the fixed times may be shown; no countdown value may be shown (FR-15). The choice of whether to show them is UX's. |
| G-11 | Must account names be unique? What is a phone number's format? | Names need not be unique and the design adds no uniqueness rule. The phone number has no format rule; it is stored as the exact text supplied, uniqueness is exact-text uniqueness, and sign-in matches exact text (ADR-6; §12 records the tension this creates). |
| FR-2 note, UC-9 note | Are a voting form's options shown before it opens, or after it closes? | Viewing a voting form is not restricted by the requirements (UC-9's preconditions do not include sign-in or the open phase), so the design presents the voting form's options with its phase whenever the form exists. Before the opening time no countdown value is shown; after the closing time no positive remaining time is shown and the live count is not returned to a non-administrator. |

---

## 12. Points where the specification and this design are in tension

These are reported, not resolved by the design. `process/logs/dg-design/log.md` lists them for `pm` and `ca`; the design does not edit the specification or the requirements.

| # | Point | Where the design had to interpret | What `ca` should do |
|---|---|---|---|
| XD-1 | FR-34 says the phone number is "used only to deliver the account's sign-in code"; the journal entry 009 ruling makes the phone number the sign-in identifier, and the design follows the ruling | The design enumerates the uses and places identification at sign-in within the sign-in step, as the ruling does (§6, ADR-6). If the literal reading of FR-34 is the authoritative one, the design has a use it cannot account for | Confirm that the journal entry 009 reading is the one acceptance will apply; otherwise the identification route needs a change request |
| XD-2 | FR-16 says the countdown "equals the closing time minus the current time at the moment shown"; the display format is a design matter (G-5) | The design shows the remaining interval sampled at the server and updates it locally; the value is equal at the display granularity, which is UX's, not to the microsecond | Confirm that "equals" is understood at the display granularity the UX design fixes, and that the server sample is the reference |
| XD-3 | AC-23.2 says the recorded delivery attempt's target is the phone number of the account; FR-32 limits the personal data to one name and one phone number | The design records the account reference in the audit trail and resolves the account's one stored phone number for the inspection, rather than storing a second copy of the number (ADR-4, `docs/05-data-model.md` §5) | Confirm whether the inspection resolves the reference or requires the number to be stored literally in the delivery record |
| XD-4 | Creation of a voting form and of an account needs inputs; the specification fixes no refusal code for malformed creation input | The design treats malformed input as a transport-level input error before the operation, with no state change and no new refusal code (§5.3) | Confirm that a transport input error is acceptable and is not a customer-visible behaviour needing the change procedure |
| XD-5 | G-6 leaves closing-time values unconstrained; a closing time at or before the opening time produces a form that never opens | The design accepts the value and lets the phase rule decide, because inventing a refusal would add a code the specification does not contain (§11, G-6) | Confirm that a voting form that never opens is an acceptable consequence of an administrator's unconstrained change, or add a rule by change request |
| XD-6 | The charter §4 artefact table's A3 gate check still says "at least one decision recorded with **two** options and a named trade-off", while charter §8 was amended to one option with recorded alternatives and a checkable reversal condition (journal entry 004) | The design follows the amended §8 (one option, mandatory alternatives, checkable reversal), as the design prompt and the journal's ruling on X-3 require | `pm` should correct charter §4's A3 row so the gate check and §8 agree; otherwise a gate run against the stale row fails a compliant design |
| XD-7 | The design prompt and the contract name the decision records as `decisions/ADR-n.md`, while the ADR template is stored at `process/decisions/ADR-000-template.md` | The design puts the records at `decisions/ADR-1.md` … as the deliverable names them, and follows the template's content and heading structure | `pm` should decide whether the template moves to `decisions/` or the path in the prompt/contract is corrected; the content is unaffected |
| XD-8 | FR-34's acceptance criterion is inspection-only (`untested`, §7.2 NE-1) and the design can only make the inspection possible; no test demonstrates it | The design provides a closed enumeration (§6) as the inspection's target | Confirm that the recorded inspection of the enumeration is the evidence the gate accepts, per the contract's evidence standard |
| XD-9 | The use cases assume a voting form can be selected (UC-3 step 1, UC-9 step 1), but no requirement states a listing view | The design provides a list of the voting forms with their names and phases, reachable by anyone, as the selection route (§5.3); it exposes only what FR-1, FR-9 and FR-15 already allow | Confirm that the selection list is plumbing implied by the use cases, not a new customer-visible capability |
| XD-10 | FR-30's statement says the final count is shown to "any signed-in account", its AC-30.2 requires that the administrator sees it, and ADR-8 makes the administrator's sign-in a different subject kind from an account's | The design reads "any completed sign-in" for the final count: an administrator sign-in or a voter sign-in; the application authorises either and refuses `not_signed_in` when there is none (§5.1; §2.6 step 4) | Confirm the final-count audience reading; if ADR-8's separation is meant to bar an administrator, AC-30.2 would need a change, not the design |
| XD-11 | The sign-in-state read (ADR-13) is not a requirement and not a use case; the client design needs it on every screen | The design classifies it as navigation plumbing, not a requirement-level capability: it changes nothing, is cookie-scoped to the caller, and returns only the caller's own state (§5.1, §2.7; ADR-13) | Confirm that a read of the caller's own sign-in state is plumbing, not a new customer-visible capability; if not, ADR-13's fallback is the reduced session bar |
| XD-12 | The pending simulated sign-in code member (ADR-14) is a new interface member, present only in the simulated composition | The design classifies it as the simulated transport's display mechanism for FR-23 and FR-27; it is cookie-scoped to the caller's own started sign-in and does not exist in the release composition (ADR-14) | Confirm the classification; the fallback is a separate simulated-only route whose absence at release is structural |
| XD-13 | FR-33 says every interface that shows a phone number shows it masked; the administrator must type the full number into the account-creation input, and a refusal after `phone_taken` may leave it in the input | The design reads FR-33 as governing displayed stored numbers, not the live value a person is typing; clearing the field (the client design's choice) is conservative but not compelled (ES-4) | Confirm the reading; no design change is needed either way |

---

## 13. Traceability

The specification's traceability matrix (`docs/02-specification.md` §7.1) leaves the ADR column for this document. The chain is `CR → FR → UC → ADR → TST` (charter §5). `CR-7` is the withdrawal: it has no FR, no UC, no ADR and no test, and the gap stays visible.

| CR | FR | UC | ADR | TST |
|---|---|---|---|---|
| CR-1 | FR-1 | UC-2, UC-3, UC-9 | ADR-9 | TST-1 |
| CR-2 | FR-2, FR-3, FR-4 | UC-9, UC-10 | ADR-1, ADR-5, ADR-9 | TST-2, TST-3, TST-4 |
| CR-3 | FR-5, FR-6, FR-7 | UC-6, UC-10, UC-11, UC-12 | ADR-1, ADR-9, ADR-10, ADR-11 | TST-5, TST-6, TST-7 |
| CR-4 | FR-8, FR-9, FR-10, FR-11, FR-12, FR-13, FR-14 | UC-1, UC-2, UC-3, UC-4, UC-5, UC-6 | ADR-3, ADR-8, ADR-9, ADR-10 | TST-8, TST-9, TST-10, TST-11, TST-12, TST-13, TST-14 |
| CR-5 | FR-15, FR-16, FR-17 | UC-9, UC-10 | ADR-3, ADR-12 | TST-15, TST-16, TST-17 |
| CR-6 | FR-18, FR-19 | UC-10 | ADR-1, ADR-2, ADR-9, ADR-12 | TST-18, TST-19 |
| CR-7 | — (withdrawn) | — | — | — |
| CR-8 | FR-20 (with FR-12) | UC-4, UC-5 | ADR-3 | TST-20 (with TST-12) |
| CR-9 | FR-21, FR-22 | UC-4, UC-5, UC-10 | ADR-3 | TST-21, TST-22 |
| CR-10 | FR-23, FR-24, FR-25, FR-26, FR-27, FR-28 | UC-8, UC-10, UC-13 | ADR-4, ADR-6, ADR-7, ADR-12 | TST-23, TST-24, TST-25, TST-26, TST-27, TST-28 |
| CR-11 | FR-29, FR-30 | UC-11, UC-12 | ADR-8, ADR-11 | TST-29, TST-30 |
| CR-12 | FR-31, FR-32, FR-33, FR-34 | UC-7, UC-8 | ADR-5, ADR-6, ADR-8, ADR-9 | TST-31, TST-32, TST-33; FR-34 inspection (no test) |
| CR-13 | FR-35, FR-36 | UC-10 | ADR-1, ADR-2, ADR-9 | TST-35, TST-36, with TST-19 shared |

**Cross-cutting decisions.** ADR-5 (layering) and ADR-12 (test arrangements) are not traced to one CR because they constrain every requirement's implementation and evidence; they appear in the rows whose invariants they protect, and their own obligations are ES-2 and ES-6. ADR-13 and ADR-14 support the delivered client design and the FR-23/FR-27 sign-in flows; they add no requirement and no use case, and they are recorded as navigation/simulated-transport plumbing for the gate (XD-11, XD-12).

**What this table does not claim.** It does not claim that any test exists or has run. `TST-n` names the test the verification group will implement; `docs/09-verification.md` is where the verification group records what was implemented and what was not (`process/prompts/dv-verify.md`; contract §4.2).

---

**End of the architecture.** The decisions it summarises are in `decisions/ADR-1.md` … `decisions/ADR-14.md`; the data definitions are in `docs/05-data-model.md`; the tensions and escalations in §12 are reported in `process/logs/dg-design/log.md`.
