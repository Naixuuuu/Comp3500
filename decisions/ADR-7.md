# ADR-7 — How long does a sign-in last, and how long does a sign-in code remain valid?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** CR-10; FR-23, FR-24, FR-25, FR-27; contract document 1 §3 item 5; UC-8, UC-10, UC-13
**Affects:** the identity module, the sign-in data definitions, the sign-in-code re-issue path, and the response shapes that report `not_signed_in`

## Context

The contract lists, as a delivery-team proposal and not a customer decision, "session and sign-in-code validity periods (how long a sign-in lasts, how long a code is valid)" (`contract/01-specification-negotiation.md` §3 item 5). The specification states no validity period and invents none; it says only that a wrong sign-in code does not complete sign-in (FR-24), that a ballot needs a completed voter sign-in (FR-25), and that a delivery failure can be recovered by a re-issued code (FR-27).

The design therefore has to decide two lifetimes. The requirement register offers no refusal code for "the sign-in expired" or "the code expired"; the nearest code is `not_signed_in` for an incomplete sign-in and `wrong_sign_in_code` for a code that does not match. Adding a new refusal would be a customer-visible behaviour not in `docs/02-specification.md` §3.0, and a time-based expiry would be a new failure mode that no acceptance criterion describes. The requirements exclude account lifecycle and operational hardening (`docs/01-requirements.md` §4.3), so no security claim about session duration is being made either way.

The question matters because a choice here creates behaviour the customer has not asked for. The simplest decision that answers the contract item is to define the lifetimes as "until something the requirements already describe ends them".

## Options

### Chosen option — no timers; a code is single-use until replaced, and a sign-in lasts for the browser session

1. **A sign-in code lives until it is used or replaced.** One code is current for a sign-in at a time. A successful presentation of the correct code consumes it and completes the sign-in (FR-24). The administrator's re-issue (FR-27) replaces it; from that moment the previous code no longer matches, so presenting it is refused `wrong_sign_in_code`. A wrong presentation does not consume the code, so the voter may try again — the requirement says a wrong code does not complete sign-in, and nothing says it must destroy the attempt.
2. **No time-based expiry of a sign-in code.** The system stores no validity end for a code. There is no new refusal and no clock dependency in the sign-in step beyond the phase rules of other operations.
3. **A completed sign-in lasts while the browser session that holds it lasts.** The interface receives an opaque sign-in reference in a session-scoped cookie (no persistent expiry date). The server keeps the sign-in state; the browser discards the cookie when its session ends. There is no server-side idle timeout and no absolute sign-in lifetime, so there is no "your sign-in expired" behaviour to explain or to test.
4. **Ending a sign-in.** There is no sign-out capability in the delivered interface: the requirements name no such use case, and adding one would be a customer-visible capability not in scope. A sign-in ends when the browser session ends; an administrator's sign-in and a voter's sign-in are independent.
5. **No other timer.** No account lockout, no attempt counter with a delay and no rate limiting: those are operational hardening, confirmed out of scope (`docs/01-requirements.md` §4.3).

**What enforces it.** The sign-in state is server-held and keyed by an opaque cookie reference; every operation that needs a completed sign-in resolves the reference server-side (never an account identifier sent by the client), so an incomplete or replaced sign-in cannot be presented as complete. A re-issue replaces the stored code digest in the same sign-in record, so the old code cannot match after the replacement. The application never consults a time source for sign-in validity, so there is no expiry path that could be wrong.

**What it costs.** A code shown on a screen remains usable for as long as it is not used or replaced, and a browser left open stays signed in. Both are consistent with the accepted limitation that the phone is not verified and that operational hardening is out of scope, but they must be stated plainly rather than implied. The contract's item 5 is answered by a lifetime that is defined by events the requirements already name, not by a number the design invented.

### Alternatives considered

**G1 — time-limited code and time-limited sign-in.** A code valid for a few minutes and a sign-in valid for a fixed period, both measured by the server clock. *Rejected:* it introduces a failure mode no acceptance criterion describes — a voter who is slow, or whose screen was showing the code, is refused and told to start again — and a behaviour the customer never asked for; it would need either a new refusal code (customer-visible change) or the reuse of `wrong_sign_in_code` for a code that was right when issued. The reason does not apply to the chosen option, which has no timer to be wrong. G1 does better on exposure: a code that leaks is useful only for its window, and a stolen browser session ages out.

**G2 — time-limited code, no sign-in limit.** The code expires after a configured window; once sign-in completes it lasts for the browser session. *Rejected:* it still adds a failure mode and a clock dependency to the sign-in step for a benefit the requirements do not ask for and no test evidences. The reason does not apply to the chosen option. G2 does better than G1 on scope: it adds one timer, not two, and the sign-in behaviour stays as described.

## Named trade-off

**No invented behaviour and no new refusal versus exposure time.** The decision buys an answer to the contract's validity question that adds nothing to the requirements; it sells any protection that a short lifetime would give a leaked code or a left-open browser. The accepted limitation is the same one the customer already accepted for the simulated code: the phone is not verified and anyone who can see the screen can complete the step.

## Decision matrix

Weights are stated before the scores and sum to 100; the basis of each score follows the table.

| Criterion | Weight | Chosen | G1 timed code and sign-in | G2 timed code only | Why this weight |
|---|---|---|---|---|---|
| No behaviour beyond the requirements and no new refusal | 35 | 5 | 2 | 3 | Every customer-visible behaviour needs scope; a timeout is a failure mode not described anywhere |
| Exposure window | 20 | 2 | 5 | 4 | A real quality attribute, but the customer accepted the simulated-code exposure |
| Testability and determinism | 25 | 5 | 3 | 3 | The design already has a controllable clock, but an untested timeout is extra risk |
| Simplicity and cost | 20 | 5 | 3 | 4 | The schedule is fixed; two lifetimes need two code paths and two test stories |

**Weighted totals:** chosen 4.20; G1 3.05; G2 3.40.

**Basis of the scores.** *No invented behaviour:* chosen 5 because no new outcome exists; G1 2 because two timeouts create refusals the specification does not define; G2 3 because one. *Exposure:* chosen 2 because a code and a browser session live until used or closed; G1 5 because both are bounded; G2 4 because the code is bounded. *Testability:* chosen 5 because no timer exists; G1 3 and G2 3 because the clock port can drive the expiry but the resulting refusal is not in the register and an untested path is added. *Simplicity:* chosen 5 because there is nothing to implement; G1 3 because two lifetimes and their messages; G2 4 because one.

## Decision

**A sign-in code is valid until it is used or replaced by a re-issue, with no timer; a completed sign-in lasts as long as the browser session that holds it, with no server-side expiry; and the system adds no sign-out, lockout or rate-limiting capability.**

## What the rejected alternatives do better

- **G1 bounds exposure.** A leaked code and a left-open browser both age out; the chosen option makes a leaked code valid until used or replaced, which is a real weakness if the screen is observed.
- **G2 adds only one timer** and keeps the sign-in behaviour out of it, so it is a smaller version of G1's benefit. The chosen option gives up that benefit because no requirement asks for it and no test would evidence it.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **A sign-in code that a re-issue has replaced completes a sign-in,** or a consumed code completes a second sign-in (TST-24 or TST-27 extended to the replaced/consumed case).
2. **A ballot is accepted from a person whose sign-in was never completed** (TST-25 fails), which would mean the sign-in state is being accepted without the code check.
3. **The customer requests a bounded sign-in or code lifetime through a change request**, or `ca` records that the exposure is a customer-visible defect that must be limited.

On 1 or 2, the defect is in the sign-in state handling and is repaired; if it cannot be repaired inside the round, the design fails and the fallback is G2's explicit expiry with the new refusal recorded as a change. On 3, the change request is the route: G2 with the clock port of ADR-12 is the smallest implementation, and the new refusal outcome must be added through the contract's change procedure before it is built.

## Consequences

### What becomes easier

- The contract's validity item is answered without adding a single new outcome to the refusal register; a reviewer can check that there is no expiry path to get wrong.
- The identity module has no dependency on time for sign-in, so the controlled clock is used only where the specification already needs it (the voting window).
- Re-issue is simple: the same sign-in record gets a new code, and the old one stops matching.

### What becomes harder

- A code displayed on screen is usable for longer; the UX design must not imply a countdown for the code, because none exists.
- A browser left open stays signed in; nothing in the delivered interface ends it early, and the customer must understand that as part of the accepted limitation.
- The exact lifetime question ("how long") is answered by events, not by a duration, so a reader who expects a number will find a definition instead; that is deliberate and stated here.

### Accepted risks

- **Unbounded exposure of a shown code.** Plain consequence: anyone who sees the screen can use the code until it is used or replaced; this is the same class of limitation the customer accepted for simulated delivery, extended in time. Reported to `ca`.
- **Unbounded browser sign-in.** Plain consequence: a shared or unattended browser remains signed in; there is no sign-out and no idle timeout. The customer confirmed no operational hardening in the delivered code. Reported to `ca`.
- **No protection against repeated wrong codes.** Plain consequence: an attempt can be repeated without delay; rate limiting is out of the delivered scope. Reported to `ca`.
