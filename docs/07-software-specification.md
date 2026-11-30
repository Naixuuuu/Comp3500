# 07 — Software specification

| | |
|---|---|
| Document | The **software specification** — the technical annex to the contract, part B |
| Version | 1.0 — produced by the design phase's three passes and settled on 30 November 2026 |
| Status | **Settled.** It states how the system that `docs/06-system-specification.md` describes is built. A change to it is a change request. |
| Reads with | `docs/06-system-specification.md` (part A), `docs/04-architecture.md` (the architecture in full), `docs/05-data-model.md` (the data model in full), `decisions/ADR-001.md` … `ADR-012.md` |
| Prepared by | The design group; gated by the project manager |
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
| **The interface** | this document §2–§3 | the fourteen operations and the response boundary |
| **The models** | `docs/diagrams/fig1…fig8` | context, use case, two sequences, class, states, activity, architecture |

**Twelve decision records, and each one carries a rejected alternative and a checkable reversal condition.**
That is not decoration: it is the only way a reader can tell a considered decision from a default.

---

## 2. The operation catalogue — fourteen operations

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
| 7 | View the live count | Administrator, while open | `FR-29`; UC-11 |
| 8 | View the final count | Any completed sign-in, once closed | `FR-30`; UC-12 |
| 9 | Create a voting form | Administrator | `FR-9`; UC-2 |
| 10 | Change a voting form's options | Administrator, before opening | `FR-10`, `FR-11`; UC-4 |
| 11 | Change a voting form's closing time | Administrator, while not closed | `FR-20`, `FR-12`; UC-5 |
| 12 | Delete a voting form | Administrator | `FR-13`; UC-6 |
| 13 | Cast a ballot | A completed voter sign-in on an account | `FR-3`, `FR-4`, `FR-17`, `FR-18`, `FR-19`, `FR-21`, `FR-25`; UC-10 |
| 14 | Create a voter account | Administrator | `FR-31`; UC-7 |

**Refusals are values, not exceptions.** Every operation returns a typed result: either a safe view model or a
refusal carrying one of the specification's codes. The edge does not catch business exceptions, because there
are none to catch — that is what makes the ordered refusal list checkable.

**The ordered refusal list is written for all fourteen operations** in `docs/04-architecture.md` §3.6. It is
authoritative: an operation that returns the right set of refusals in the wrong order has failed.

---

## 3. The interface contract

| | |
|---|---|
| **Transport** | HTTP over one Express application. One route table; one route per operation. |
| **Envelope** | JSON request and response bodies. |
| **Authentication** | An opaque sign-in reference carried in a cookie. The reference is opaque: it identifies a sign-in record, never an account. |
| **Authorisation** | Decided by the **identity part**, once per operation, at the start. The first refusal condition of every operation is entitlement. |
| **Success** | The operation's safe view model. |
| **Refusal** | A typed refusal with a code from the specification's register, and a status the view maps from that code. |
| **Fabrication** | A refusal that the domain did not mint is a **fault, not a refusal**. The emitter verifies provenance before the view maps it (`ADR-006`). |
| **The response boundary** | **Views** are the only place a typed result becomes a status and a body. No handler writes a response directly; this is checked. |

**The safe view model is the privacy boundary.** A view model is built by the rule parts and carries only what
the operation is allowed to reveal. A phone number appears only as the domain's masked-phone value, which can
only be constructed by the domain's masking function and cannot be converted back (`ADR-007`).

---

## 4. The module structure

| Part | Provisional location | Responsibility | Forbidden |
|---|---|---|---|
| **HTTP edge** | `src/web/` | owning Express: the application, the route table, transport middleware, the terminal non-failure error handler; running the per-operation handler | holding any business rule |
| **Views** | `src/views/` | the one place a typed result becomes an HTTP status and a body | deciding a refusal code |
| **Identity** | `src/identity/` | sign-in state, both subjects, code generation and delivery, re-issue | owning a form or ballot rule |
| **Application services** | `src/services/` | one operation per command; resolve the requester first, apply the ordered rules, write in one transaction | importing Express |
| **Domain** | `src/model/domain/` | pure rules and values: phase, ballot predicates, refusal minting, masked phone | knowing the store or HTTP |
| **Persistence** | `src/model/persistence/` | stored records, constraints, repository reads and writes, transaction boundaries | knowing HTTP or a business rule |
| **Ports and adapters** | `src/ports/`, `src/adapters/` | clock, random source, code delivery, credential verifier | being selectable through the delivered interface |
| **Composition root** | `src/main.js`, `src/composition/` | building and binding everything; distributing the minting capability; choosing release or test | appearing below any other part |

**Provisional location is provisional.** The dependency rule is the contract; the directory names are a
convention the implementation may adjust, provided `TST-38` still classifies every file into exactly one part.

---

## 5. The two checks the specification requires

| Check | Proves | Must be able to fail by |
|---|---|---|
| **`TST-37`** | the platform evidence for `C-3` | removing one documented operation's Express route registration and observing the check fail |
| **`TST-38` Check A** | `B-1a` and `B-2` — the structural rules | an edge importing persistence; a service importing Express; a handler containing a response-writing call; an unclassified file; a cycle |
| **`TST-38` Check B** | `B-1b` — refusal provenance | a handler returning a hand-built refusal without provenance, which the emitter must reject and the check must classify as a **fault** |

**Each failing output is recorded, and the build restored.** This is not a formality: `C-4` is satisfied only
when those recorded negative runs exist. A check never observed to fail is a sentence with a filename.

---

## 6. Implementation obligations

The implementation must, and the verification group will check:

1. **Express is used, not merely permitted** — every operation is registered on an Express route and answered
   through the Express application. No hand-rolled dispatcher beneath it (`C-3`).
2. **One transaction per operation** — no operation writes across two transactions; `BEGIN IMMEDIATE` before
   the first read.
3. **The single-ballot rule is decided by the constraint** — no pre-read; the insert's uniqueness rejection is
   the `already_voted` path (`ADR-003`).
4. **No stored phase, no stored count, no stored "has voted" display** — derived, always.
5. **Every table `WITHOUT ROWID`** for the two privacy-critical records; no time, sequence, counter or
   transaction identifier on either.
6. **No test-only control reachable through the delivered interface** — test arrangements are bound at
   composition (`ADR-009`).
7. **The five refusal orders are the specification's orders** — for all fourteen operations.

---

## 7. What the design leaves to implementation

These are **delivery choices, not unresolved design questions**. They are named here so that they cannot be
mistaken for gaps.

| Delegated choice | Constraint on it |
|---|---|
| the SQLite driver package | must expose a **synchronous** connection and real transactions |
| the Express major version and middleware set | transport-only middleware; no business rule in the pipeline |
| the exact operation paths and body shapes | the fourteen operations and their audiences are fixed; the paths are not |
| module file names | the dependency rule is the contract, not the directory names |
| how a transport-level input error is represented | it settles to a specification refusal where the specification names one |

---

## 8. Traceability

`CR-n → FR-n → UC-n → TST-n`, recorded in `docs/02-specification.md` §7.1. Every one of the fourteen requirements
of record has a named evidence path; `CR-14` and `CR-15` are traced through the constraints `C-3` and `C-4` to
`TST-37` and `TST-38` rather than through a functional requirement, because they constrain the platform and the
structure rather than the behaviour.

**This document does not restate the matrix.** A traceability matrix copied into a second document is a second
matrix that can disagree with the first, and the disagreement is always found by the person who has already
signed.
