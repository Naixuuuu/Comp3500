# ADR-5 — What are the layers, what may each depend on, and what is the domain layer forbidden to touch?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** FR-5, FR-7, FR-18, FR-19, FR-21, FR-24, FR-25, FR-29, FR-30; ES-1, ES-2, ES-3, ES-6; the whole specification
**Affects:** every module, the composition root, the test seams, and the review checklist for the module documentation

## Context

Two of the invariants in this design are unforgiving. The duplicate guard is one transactional step (ADR-1, ADR-2) and the deletion/cast race is another (ADR-10). Time is a server-decided value that tests must control (ADR-3, ADR-12). Unlinkability is an absence that a future convenience must not fill (ADR-1). Those properties do not survive a codebase where any code can write to the store, read the ambient clock, call the text-message service, or decide its own refusal wording. They need a structure in which the dangerous operations have exactly one home and the rules are decided in a place with no side effects.

The question is also about testability, because the specification's five test arrangements (ES-2) are not optional: a design that cannot control time, force a delivery failure, or arrange simultaneous attempts makes required acceptance criteria untestable. A structure that reads the clock or sends messages directly from the business rules cannot offer those seams without editing the rules.

The system is small. That is precisely why the structure must be stated: with a small system, an "obvious" shortcut (a route handler that calls the store directly) is always available, and every such shortcut is a way around the invariants.

## Options

### Chosen option — four layers and a composition root, with a pure domain and ports for every effect

The structural view, with the detailed dependency table, is `docs/04-architecture.md` §2. The rule in one paragraph:

- **Presentation (`web`)** may depend on the **application** layer only. It parses requests, resolves the requester's sign-in from the cookie, calls one application operation, and renders the result or the refusal code. It contains no business rule and no data access.
- **Application** may depend on the **domain** and on the **ports it defines** (clock, delivery, persistence repositories, random source, session). It orchestrates one use case per operation: authorise the requester, open the transaction, sample the clock, ask the domain for decisions, call repositories, commit, map operation outcomes to refusal codes.
- **Domain** depends on **nothing** except the language's value types. It holds the pure rules: the phase function (ADR-3), the ballot validation and its refusal precedence, the single-option rule, the option-set rules for a voting form, the count and live/final availability rules, the refusal-code vocabulary, the masked-phone value type, and the value definitions. It receives the sampled instant, random nonces and opaque identifiers as values.
- **Infrastructure** may depend on domain and application port definitions and implements them: the relational-store repositories (ADR-9), the system clock adapter, the random source adapter, the delivery adapters (ADR-4), the session store. It reports facts (rows, delivery outcomes); it decides nothing.
- **Composition root** is the only place allowed to see every layer and every adapter. It binds the ports to the adapters selected by configuration, including the test bindings of ADR-12.

**What the domain layer is forbidden to touch.** This list is the heart of the decision and is checked in the module review:

1. **No store access** — no repository, no query, no transaction. It cannot read or write a recorded ballot, a who-voted record, an account or a voting form. It receives the data it needs as values.
2. **No ambient time** — no clock read, no "now" from the language runtime, no database time function. Every phase decision uses the instant passed in.
3. **No randomness or identifier generation** — no random source, no auto-generated identifier, no nonce. The application obtains them from ports and passes them as values; this keeps the domain deterministic and keeps the unlinkability property of the nonce an explicit property of the composition, not an accident.
4. **No delivery or messaging** — it never calls the text-message port, and it knows nothing about simulated versus release delivery.
5. **No transport concepts** — no HTTP status, no cookie, no request, no response object, no rendering, no interface text. It returns decisions and refusal codes as values; the wording of every message belongs to the UX design.
6. **No framework, configuration or environment access** — nothing from the web framework, the store, or the deployment environment.
7. **No logging, no audit, no files, no network.**
8. **No personal-data decision that the interface can bypass** — the full phone number is not part of the domain's return values except to the delivery port; the masked phone value type is the only phone representation presentation can obtain (FR-33).

**What enforces it.** The dependency rule is enforced by the module layout and the composition root (a module may import only from the layers it is allowed to see, and the module review checks the imports); by the test bindings of ADR-12, which fail if any rule reads ambient time, randomness or the store; and by the module documentation, which must state each module's allowed imports (charter §4 artefact A7). A review checklist in `docs/04-architecture.md` §2.3 states the checks.

**What it costs.** The system has more layers than its size suggests. A change to one refusal message touches presentation; a change to one rule needs the application and the domain; the store cannot be used from a quick route handler even when it seems harmless. The layering is paid for by the two integrity invariants and the test arrangements, and that is the trade.

### Alternatives considered

**E1 — framework-style model–view–controller with active records.** Every entity has a save operation and the route handlers use the models directly. *Rejected:* the domain objects would write to the store, so a rule and a write are no longer separable; the duplicate guard would need a transaction that encloses two saves, and every future save becomes a way around it; the clock and the delivery service would be read and called where they are needed, so the test bindings would have to patch globals. The reason does not apply to the chosen option: its effects are ports, and the transaction is one application operation. E1 does better on simplicity: fewer concepts, no composition root, and a codebase a reviewer can read end to end in one sitting.

**E2 — route handlers with inline store access and the rules repeated where needed.** The two-layer shape that a small prototype often has. *Rejected:* the balloting rules would exist in more than one place, the transaction would be written by hand in a handler, and the test seams would be ad hoc; the unlinkability absence would depend on every handler being written carefully. The reason does not apply to the chosen option, which has one home for each rule. E2 does better on build cost: it is the cheapest shape for a fixed schedule and it avoids the port indirection entirely.

**E3 — hexagonal ports with an ambient clock service.** A layered design, but the domain may consult a clock service directly because it is convenient. *Rejected:* an ambient clock defeats the controlled-clock test arrangement (ES-2 arrangement 1) and makes the boundary criteria non-deterministic; if the domain may read a clock, it will, and the tests cannot tell an accidental read from an intended one. The reason does not apply to the chosen option, whose domain receives the instant as a value. E3 does better on ergonomics: a rule that needs the time does not have to pass it around, and the code reads more naturally.

## Named trade-off

**Enforceability and testability versus size and directness.** The design buys one home for each dangerous rule, deterministic tests for time and delivery failure, and an unlinkability absence that is visible in the structure. It sells the directness of a small codebase: more types, a composition root, and a rule that is not where a newcomer would first look.

## Decision matrix

Weights are stated before the scores and sum to 100; the basis of each score follows the table.

| Criterion | Weight | Chosen | E1 active record | E2 handlers with inline store access | E3 ports with ambient clock | Why this weight |
|---|---|---|---|---|---|---|
| Enforceability of the transactional and absence invariants (ADR-1, ADR-2, ADR-10) | 40 | 5 | 2 | 1 | 3 | These are the requirements most expensive to reverse; structure is what keeps them true |
| Testability with the required arrangements (ES-2) | 25 | 5 | 2 | 1 | 1 | Without the seams, required criteria become untested, not merely hard |
| Isolation of a change (one rule, one place) | 20 | 4 | 3 | 2 | 4 | The system will change during the rounds; the schedule rewards changes that stay local |
| Simplicity and build cost | 15 | 2 | 4 | 5 | 4 | The schedule is close; this is the criterion the chosen option pays with |

**Weighted totals:** chosen 4.35; E1 2.50; E2 1.80; E3 2.85.

**Basis of the scores.** *Enforceability:* chosen 5 because the write paths and the rules have exactly one home and the domain cannot write; E1 2 because entities save themselves and rules sit next to persistence; E2 1 because the rules are repeated wherever a handler needs them; E3 3 because the ports exist but an ambient clock is a hole in the determinism that the rules rely on. *Testability:* chosen 5 because time, randomness, delivery and store are ports and the test bindings replace them; E1 2 because globals must be patched; E2 1 because there is nothing to bind; E3 1 because the ambient clock is exactly what the tests cannot control. *Change isolation:* chosen 4 because a rule is one function and a message is one view; E1 3 because models and views are separate but rules leak; E2 2 because rules are repeated; E3 4 because it is layered. *Simplicity:* chosen 2 because four layers and a composition root for a small system is real overhead; E1 4; E2 5; E3 4.

## Decision

**The system is four layers — presentation over application over a pure domain, with infrastructure implementing ports defined by the application — and only the composition root sees every adapter; the domain may touch no store, no clock, no random source, no delivery, no transport, no framework, and may not produce interface text.**

## What the rejected alternatives do better

- **E1 is simpler and more direct.** It has fewer moving parts, no composition root, and a newcomer can follow a request from route to store. The chosen option pays for enforceability with that simplicity.
- **E2 is the cheapest possible shape** for a fixed schedule and a small system; it has no indirection at all. The chosen option is rejected there only because the invariants and the test arrangements cannot be kept in that shape.
- **E3 is more natural to write.** Rules that need the time get it; the code reads as ordinary code rather than as a chain of passed values. The chosen option gives up that ergonomics for deterministic tests.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **More than one code path can write a recorded ballot, a who-voted record or a voting form outside the single application operation for that use case** (found by inspection of the write surface in `docs/04-architecture.md` §3).
2. **A required acceptance criterion cannot be tested with the controlled clock or the failing delivery adapter without changing the domain or presentation code** (found when TST-15, TST-16, TST-17, TST-20, TST-21, TST-22 or TST-27 is written).
3. **The delivered code contains a business rule in presentation or infrastructure** — a refusal decision, a phase decision, a duplicate check or an entitlement check outside the application and domain layers (found in the module review, or by a refusal that a store adapter returns).

On 1 or 3, the layering is the defect to repair; if it cannot be repaired inside the round, the design has failed. On 2, the fallback is E3's port shape without the ambient clock: a narrower seam at the one rule that needs it, recorded as a new ADR that supersedes this one.

## Consequences

### What becomes easier

- Each dangerous rule has one home, so a review can be scoped: the balloting module and the composition root are where the integrity guarantees live.
- The five required test arrangements are bindings, not code changes (ADR-12), which is what makes ES-2 answerable.
- FR-33's masking is structural: presentation can only obtain the masked-phone value type, so a new screen cannot accidentally render the full number.
- A refusal code is produced in one place and carried unchanged to the client, so the precedence order in `docs/02-specification.md` §3.0 can be checked against one function per operation.

### What becomes harder

- More modules and more indirection for a small system; each operation threads values (the instant, identifiers, the requester) through the layers.
- The composition root is a single point where configuration mistakes matter, and it must be reviewed with the release check.
- Module documentation has to state allowed imports, which is work the charter's artefact A7 requires anyway.

### Accepted risks

- **Complexity for the size of the system.** Plain consequence: more files and more to read than the feature set suggests; a reviewer may see over-engineering. The trade is recorded here so it is an argued decision, not an accident. Reported to `ca` because the customer should know the delivery traded simplicity for enforceability.
- **The dependency rule is enforced by review, not by a compiler.** Plain consequence: a future change could import across a layer and no build would fail; the module review and the rule in this ADR are the guard, and the test bindings catch the dangerous kinds (ambient time, direct delivery) only where a test exercises them.
- **The composition root can bind a test adapter in a release build.** Plain consequence: the release check (TST-26 and the configuration review) is the guard; no type prevents it. Recorded with ADR-12's risks.
