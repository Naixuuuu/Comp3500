# 07 — Software specification

| | |
|---|---|
| Document | The **software specification** — the technical annex to the contract, part B |
| Version | 1.5 — operation 19 (start a registration) and the changed operation 14 (complete by code), the name in operation 18, and the first-start demo seed, 1 December 2026; earlier: operation 18/17, `CR-D23`/`CR-D24`, `CR-16`, the calling-code selector and the delivery settings |
| Status | **Settled; amended for the accepted changes.** It states how the system that `docs/06-system-specification.md` describes is built. It supersedes the 1.0 draft, which had not been through the design group. A change to it is a change request. |
| Reads with | `docs/06-system-specification.md` (part A), `docs/04-architecture.md` (the architecture in full), `docs/05-data-model.md` (the data model in full), `decisions/ADR-001.md` … `ADR-013.md` |
| Prepared by | First draft: the project manager. Design-group review and corrections: `dg-design`. Gated by the project manager. |
| Authority | Where this document and `docs/04`/`docs/05` could be read differently, those documents govern. This one is the **index and the interface contract**; they are the reasoning. |

---

## 1. What the software specification consists of

| Part | Document | Covers |
|---|---|---|
| **The separation** | `docs/04-architecture.md` §1–§2 | eight parts, the one-way dependency rule, how Express is used |
| **The rules** | `docs/04-architecture.md` §3 | all 36 functional requirements and 5 non-functional requirements: the one deciding place and the second line for each |
| **The boundaries and the checks** | `docs/04-architecture.md` §4 | `B-1a`, `B-1b`, `B-2`, and `TST-37`/`TST-38` with their failure modes |
| **The records** | `docs/05-data-model.md` | the entities, keys, constraints, what is deliberately not stored, and the ordering/timing properties |
| **The decisions** | `decisions/ADR-001.md` … `ADR-012.md` | every architecturally significant choice, with its rejected alternative, trade-off, accepted risk and checkable reversal condition |
| **The interface** | this document §2–§3 | the nineteen operations and the response boundary |
| **The models** | `docs/diagrams/fig1…fig9` | context, use case, two sequences, class, states, activity, architecture |

**Twelve decision records, and each one carries a rejected alternative and a checkable reversal condition.**
That is not decoration: it is the only way a reader can tell a considered decision from a default.

---

## 2. The operation catalogue — nineteen operations

The catalogue is the design's command set, derived from the thirteen use cases and the functional
requirements. **It adds no capability**: every operation traces back to a use case and a requirement, and an
operation that could not is a defect.

| # | Operation | Actor / audience | Requirements |
|---|---|---|---|
| 1 | Administrator signs in | Anyone | `FR-8`; UC-1 |
| 2 | Voter sign-in start (phone number) | Anyone | `FR-23`, `FR-33`; UC-8 |
| 3 | Voter sign-in complete (sign-in code) | The started sign-in | `FR-24`, `FR-33`; UC-8 |
| 4 | Re-issue sign-in code after a delivery failure | Administrator | `FR-27`; UC-13 |
| 5 | List voting forms and select one | Anyone | `FR-1`; UC-3 step 1, UC-9 step 1 |
| 6 | View a voting form: options, phase, countdown | Anyone | `FR-2`, `FR-15`, `FR-16`; UC-9 |
| 7 | View the live count | Administrator while open | `FR-29`; UC-11 |
| 8 | View the final count | Any completed sign-in once closed | `FR-30`; UC-12 |
| 9 | Create a voting form | Administrator | `FR-9`; UC-2 |
| 10 | Change a voting form's options | Administrator, before opening | `FR-10`, `FR-11`; UC-4 |
| 11 | Change a voting form's closing time | Administrator, while not closed | `FR-20`, `FR-12`; UC-5 |
| 12 | Delete a voting form | Administrator | `FR-13`; UC-6 |
| 13 | Cast a ballot | Completed voter sign-in on an account | `FR-3`, `FR-4`, `FR-17`, `FR-18`, `FR-19`, `FR-21`, `FR-25`; UC-10 |
| 14 | Complete a registration (changed by CR-D30) | Anyone | `CR-16`; `CR-D30`; `FR-31`; UC-7 |
| 15 | Read the delivery settings | Administrator | `CR-D15`; `docs/10` §15.3 |
| 16 | Write the delivery settings | Administrator | `CR-D15`; `docs/10` §15.3 |
| 17 | Sign out | Anyone, with or without a session | `CR-D24`; `docs/10` §17.2 |
| 18 | Read the session | Anyone (anonymous is a successful answer) | `CR-D25`; `docs/10` §18.1 |
| 19 | Start a registration | Anyone | `CR-D30`; `docs/10` v3.6 |

**Operation 4's address.** The re-issue is addressed by the account's **canonical phone number** — the only addressable identifier the account record holds (a name and one number; CR-12), and the delivery address of the re-issued code. The administrator supplies `calling_code` and `national_number`; the system normalises them and exactly one current started voter sign-in for that account with a recorded delivery failure is the target; none, or more than one such failed sign-in, is a **transport-level input error**, changes nothing, and is not one of the sixteen refusal codes. This is the use added to `decisions/ADR-011.md` by Amendment 1: delivery addressing inside the sign-in/recovery step, not person identification or authorisation. It adds no operation for the re-issue beyond operation 4 and no failed-sign-in listing.

**The delivery settings and the default code.** Operations 15 and 16 (CR-D15) read and write the one stored provider row; they are administrator-only and their ordered refusal list is `not_administrator` alone. While **no provider is configured** the sign-in code is **`000000`**, is shown on the sign-in screen, and S12 states its own configuration state neutrally; when a provider is configured the code is random, is sent by text message, and is not shown. (The two sign-in disclosures were removed at the Customer's request by `CR-D22`; the behaviour did not change.) The token is stored (accepted limitation T-19, `decisions/ADR-013.md`) and is never returned by any operation.

**The recorded choice, sign out, the session read and registration.** The remembered choice (`CR-D23`) is client-only in `localStorage`; it adds no operation, table, column or audit entry. Operation 17 (`CR-D24`) ends the session on the server (`ended_at` on the stored sign-in) and clears the cookie; it is idempotent, public and has no refusals. Operation 18 (`CR-D25`) reads the caller's own session for the client to restore the header and memory after a refresh; since CR-D32 its voter answer also carries the account's own name. Operation 19 starts a registration and operation 14 completes it by code (CR-D30); the pending row is single-use and has no time expiry. The operation count is **nineteen**; the refusal-code vocabulary remains **sixteen**, because the public operations are not entitlement decisions and the registration operations reuse the existing codes.

**Phone input.** Operations 2, 4 and 14 take `calling_code` and `national_number`; the canonical form, mask and legacy migration are `decisions/ADR-011.md` Amendment 2 and `docs/05` §5.4.

**Operation 14 is public.** It completes a registration started by operation 19 (`CR-D30`); no administrator entitlement condition, and no new refusal code — `wrong_sign_in_code` and `phone_taken` are the existing vocabulary. The catalogue now has nineteen operations, and TST-37 reads the same operation list.

**First-start demo content (`CR-D33`).** A newly opened empty store contains one clearly labelled demo form with three sample options; the seed is idempotent, recorded in `docs/05` and `README.md`, and is not election data.

**Refusals are values, not exceptions.** Every operation returns a typed result: either a safe view model or a
refusal carrying one of the specification's codes. The edge does not catch business exceptions, because there
are none to catch — that is what makes the ordered refusal list checkable.

**The ordered refusal list is written for all nineteen operations** in `docs/04-architecture.md` §3.6. It is
authoritative: an operation that returns the right set of refusals in the wrong order has failed.

---

## 3. The interface contract

| | |
|---|---|
| **Transport** | HTTP over one Express application. One route table; one route per operation. |
| **Envelope** | JSON request and response bodies. |
| **Authentication** | An opaque sign-in reference carried in a cookie. The reference is opaque: it identifies a sign-in record, never an account. |
| **Authorisation** | The requester's sign-in state is resolved by the **identity part** from the opaque reference, once at the start of the operation, and the snapshot binds the operation. Where an operation has an entitlement condition, that condition is first in its ordered refusal list; where it does not, the operation's own first condition is first (`docs/04-architecture.md` §3.6). The state-to-code mapping is shared, not repeated per operation (`ADR-002`). |
| **Success** | The operation's safe view model. |
| **Refusal** | A typed refusal with a code from the specification's register, and a status the view maps from that code. |
| **Fabrication** | A refusal that the domain did not mint is a **fault, not a refusal**. The emitter verifies provenance before the view maps it (`ADR-006`). |
| **The response boundary** | **Views** map a typed result to an HTTP status and a body; a single terminal emitter is the only response writer. No handler writes a response directly, and the emitter verifies any refusal's provenance before the view maps it (`ADR-006`). |

**The safe view model is the privacy boundary.** A view model is built by the rule parts and carries only what
the operation is allowed to reveal. A phone number appears only as the domain's masked-phone value, which can
only be constructed by the domain's masking function and cannot be converted back (`ADR-007`).

---

## 4. The module structure

| Part | Provisional location | Responsibility | Forbidden |
|---|---|---|---|
| **HTTP edge** | `src/web/` | owning Express: the application, the route table, transport middleware, the terminal not-found handler and the error-handling middleware for unexpected faults; running the per-operation handler (request-shape validation, one operation call, provenance verification, view call, response emission); static files for a later browser client | no business rule, refusal decision, phase or entitlement check; no data access or transaction; no import of domain, persistence, ports or adapters; no second routing or dispatch mechanism; no interface wording invented here |
| **Views** | `src/views/` | the response representation: field whitelist, status mapping, serialisation of safe values, and the mode-gated sign-in-code field; server-rendered pages later, if the UX design asks, from the same safe view models | no business rule; no data access; no import of services, identity, domain, persistence, ports or adapters; no full phone number; no sign-in code in the release composition |
| **Identity and sign-in state** | `src/identity/` | administrator sign-in, voter sign-in start/complete, re-issue, the sign-in records, and resolving the requester's sign-in state for every operation; it owns the refusal order of the sign-in operations themselves | no voting-form, ballot, count or account-CRUD rule; no HTTP or Express; no rendering or response writing; no call back into the application services |
| **Application services** | `src/services/` | one operation per command: resolve the requester through identity first, apply the ordered rules, sample the clock once, open one transaction where it writes, call domain rules and persistence, return a typed result | no HTTP or Express objects; no storage-driver import or SQL; no rendering or response writing; no interface wording; no adapter implementation (port definitions only) |
| **Domain** | `src/model/domain/` | pure rules and values: phase, ballot-validation predicates and their order, count availability, the refusal-code vocabulary and minting capability, the masked-phone value, instant and nonce value types | no I/O at all: no store, clock read, randomness, delivery, Express, environment or logging; no text a person reads |
| **Persistence** | `src/model/persistence/` | the stored records and schema, constraints that always hold, repository reads and writes, the transaction runner, durability; the only part that imports the storage driver | no business rule, refusal decision or entitlement check; no HTTP or Express; reports facts and does not decide what they mean |
| **Ports and adapters** | `src/ports/`, `src/adapters/` | clock, random source, sign-in-code delivery and credential-verifier definitions and implementations, including the controllable clock, failing delivery adapter and the test adapters bound only by the test composition | no business rule; no HTTP or Express; no import of services, identity, views, edge or persistence; no customer-visible control |
| **Composition root** | `src/main.js`, `src/composition/` | building and binding the store, adapters, identity, services, views and edge; distributing the minting and verification functions; provisioning the administrator identity; starting the server | no business rule; no Express import; no adapter logic beyond construction and binding; not reachable through the delivered interface; a test-only binding never in the release configuration |

**Provisional location is provisional.** The dependency rule is the contract; the directory names are a
convention the implementation may adjust, provided `TST-38` still classifies every file into exactly one part.

---

## 5. The two checks the specification requires

| Check | Proves | Must be able to fail by |
|---|---|---|
| **`TST-37`** | the platform evidence for `C-3`: (a) the documented start command runs on Node.js, (b) Express is a declared runtime dependency, (c) every documented operation is registered on an Express route and answered through the Express application with no hand-rolled dispatch layer answering it instead, and (d) every documented operation is exercised | removing one documented operation's Express route registration and observing the check fail |
| **`TST-38` Check A** | `B-1a` and `B-2`, plus the static half of `B-1b` — the structural rules, including that only the emitter module contains response-writing calls | an edge importing persistence; a service importing Express; a handler containing a response-writing call; an unclassified file; a cycle |
| **`TST-38` Check B** | `B-1b` — refusal provenance and the single emission path, with the route manifest equal to the catalogue | a handler returning a hand-built refusal without provenance, which the emitter must reject and the check must classify as a **fault**; a catalogued operation missing from the manifest or answered outside the binder; a response built outside the one emitter |

**Each failing output is recorded, and the build restored.** This is not a formality: `C-4` is satisfied only
when those recorded negative runs exist. A check never observed to fail is a sentence with a filename.

---

## 6. Implementation obligations

The implementation must, and the verification group will check:

1. **Express is used, not merely permitted** — every operation is registered on an Express route and answered
   through the Express application. No hand-rolled dispatcher beneath it (`C-3`).
2. **One transaction per writing operation** — a read-only operation opens none; no writing operation writes
   across two transactions, and `BEGIN IMMEDIATE` precedes the first read inside its transaction.
3. **The single-ballot rule is decided by the constraint** — no pre-read; the insert's uniqueness rejection is
   the `already_voted` path (`ADR-003`).
4. **No stored phase and no stored count**; no voter-visible "has voted" state. The who-voted fact is the
   `FR-36` record's row, inserted once and never updated or deleted — it is not a display value and not derived.
5. **The two privacy-critical tables** (`recorded_ballot`, `account_right`) are `WITHOUT ROWID`; neither carries
   a time, sequence, counter or transaction identifier.
6. **No test-only control reachable through the delivered interface** — test arrangements are bound at
   composition (`ADR-009`).
7. **The ordered refusal lists** of all nineteen operations are `docs/04-architecture.md` §3.6 and are
   authoritative; the specification's seven precedence lists are preserved in them.

---

## 7. What the design leaves to implementation

These are **delivery choices, not unresolved design questions**. They are named here so that they cannot be
mistaken for gaps.

| Delegated choice | Constraint on it |
|---|---|
| the SQLite driver package | must expose a **synchronous** connection and real transactions |
| the Express major version and middleware set | transport-only middleware; no business rule in the pipeline |
| the exact operation paths and body shapes | the nineteen operations and their audiences are fixed; the paths are not |
| module file names | the dependency rule is the contract, not the directory names |
| the migration mechanism | a migration that adds an account value, time, sequence or row identifier to either privacy-critical record is not routine; it needs a new decision (ADR-004, ADR-008; `docs/05-data-model.md` §5.4) |
| how a transport-level input error is represented | it is **not** a specification refusal and changes nothing; it is a transport error only where the specification names no refusal, and it must never be used in place of an ordered refusal |

---

## 8. Traceability

`CR-n → FR-n → UC-n → TST-n`, recorded in `docs/02-specification.md` §7.1. Every one of the fifteen requirements
of record has a named evidence path; `CR-16` is the new public-registration requirement and is mapped to the
restated `FR-31`/UC-7 in `docs/04-architecture.md` §8; its source restatement in `docs/02`/`docs/03` is pending.
`CR-14` and `CR-15` are traced through the constraints `C-3` and `C-4` to `TST-37` and `TST-38` rather than
through a functional requirement, because they constrain the platform and the structure rather than the behaviour.

**This document does not restate the matrix.** A traceability matrix copied into a second document is a second
matrix that can disagree with the first, and the disagreement is always found by the person who has already
signed.
