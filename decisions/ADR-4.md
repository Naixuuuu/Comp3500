# ADR-4 — How is the text-message delivery kept a replaceable boundary between simulated, failing and release delivery?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** CR-10; FR-23, FR-26, FR-27, FR-28; C-1; UC-8, UC-13
**Affects:** the identity module's use of the delivery port, the three delivery adapters, the audit trail, the release configuration, and the release check TST-26

## Context

The sign-in code must be delivered in two different ways. Until release, delivery is simulated: the code is shown on the screen and recorded in the audit trail, and no text message is sent (FR-23; journal entry 005, D-SMS). At release, the code is delivered as a real text message by the paid text-message delivery service, following that service's documentation, and the code is not shown on screen (FR-26; C-1). A delivery failure must be reported, recorded, and recoverable by the administrator re-issuing the code (FR-27), and the requirement's test needs a way to make delivery fail deterministically (TST-27; §7.2). The system must never describe the phone as verified (FR-28), and in simulated mode the code is deliberately shown — which is the customer's accepted limitation.

These behaviours are different in kind: one writes to a screen and the audit trail, one calls a paid external service with documentation to conform to, one must fail on demand. If they live in the sign-in logic, every one of those differences becomes a conditional inside the identity module, and the honesty requirement (FR-28) becomes a conditional in a template. The test arrangement for a deterministic failure would require editing the code under test.

The service itself is chosen by the delivery team (C-1; contract document 1 §3 item 9). The design deliberately does not name a service: the boundary is what the architecture fixes, and the service is an implementation choice recorded with the request shape used for TST-26.

## Options

### Chosen option — a delivery port owned by the application, with three adapters selected at composition only

1. **The port.** The identity module asks a delivery port to deliver a sign-in code to an account's phone number for a sign-in. The port returns one of two outcomes: delivered, or delivery failed (with a reason category) — never a mixture, and it never returns the code to the interface on the release path.
2. **Three adapters.**
   - **Simulated adapter** (the default until release): records the sign-in event with the code in the audit trail (FR-23), returns delivered, and makes the code available to the sign-in view so it can be shown on screen. It sends nothing anywhere.
   - **Release adapter**: shapes the request exactly as the chosen service's documentation requires, sends it, and maps the service's response to delivered or failed. It never returns the code to the interface for display; the code is recorded in the audit trail only as required for the delivery event, not as a screen value.
   - **Failing adapter** (test composition only): configured to fail a chosen delivery attempt deterministically, so TST-27 can exercise the failure path and the administrator's re-issue.
3. **Selected at composition, not by request.** The adapter is bound where the application is assembled, from the deployment configuration; no interface request, account, form or administrator operation can choose it. The release configuration binds the release adapter; the delivered test configuration binds the simulated or failing adapter as needed. There is no route that toggles the mode.
4. **Failure is an event, not an exception.** A failed delivery is recorded in the audit trail and reported to the voter with `code_delivery_failed` (FR-27); the administrator's re-issue operation generates a new sign-in code for the same sign-in and asks the port again, through whichever adapter the composition bound, and records the re-issue in the audit trail. The audit trail contains the delivery attempt's account reference (from which the target phone number of that account is resolved for AC-23.2), not a second copy of the phone number (FR-32; see `docs/05-data-model.md` §5).
5. **Honesty follows from the boundary.** Whether the code is shown is a property of the adapter, not of a template conditional: the simulated adapter exposes it for display, the release adapter does not. FR-28's message audit (TST-28) therefore has one place to check, and the release/TST-26 configuration check has one place to confirm.

**What enforces it.** The port is owned by the application layer; the identity module has no reference to a provider, a URL, or a screen. The domain never sees delivery at all (ADR-5). The adapter in force is visible in the composition configuration and checked by the release check TST-26. The failing adapter is not part of the release composition at all, so no release configuration can be made to fail deliveries by accident.

**What it costs.** One more indirection in a flow the requirements make central; a configuration risk (the wrong adapter in a release build) that is not caught by the type system; and the release adapter is only offline-contract-tested until release (the first real message is exercised at release, NE-2 in `docs/02-specification.md` §7.2). The boundary also means the provider's request shape is confined to one adapter, which is a cost the interface documentation must carry.

### Alternatives considered

**D1 — call the service inline in the sign-in operation.** The identity module branches on a configuration flag: if simulated, show the code; else call the service. *Rejected:* the simulate/release branch, the screen-showing behaviour and the provider call all end up in the business flow, so the honesty of FR-28 and the failure reporting of FR-27 are conditions scattered through the identity module; the deterministic-failure arrangement for TST-27 would require editing the module under test. The reason does not apply to the chosen option, which has no mode branch in the identity module. D1 does better on smallness: one less type and one less file, and no composition to explain.

**D2 — one adapter with a mode flag inside it.** A single delivery component reads the mode from configuration and either shows/records the code or calls the provider. *Rejected:* the mode-dependent code and the provider call stay in the same component, so a release build can be configured to a state that displays rather than sends; the check "the release configuration does not show the code" becomes a check inside the component that also has the showing path. The reason does not apply to the chosen option: separate adapters make the release path contain no showing code at all. D2 does better on change cost: adding the real service changes one component, not the composition; and it avoids a third adapter for the failing test.

**D3 — mock the provider's transport in tests instead of a port.** The sign-in module calls the release service; tests intercept the network layer. *Rejected:* the tests would exercise a mock of a request shape that is not shown to conform to the provider's documentation, so a passing suite could coexist with a wrong request (the C-1 problem), and the deterministic-failure arrangement would test the mock's interception rather than the delivered failure path. The reason does not apply to the chosen option, which tests the delivered port and its release adapter's documented request. D3 does better on fidelity to release: the production call path is exercised end to end except for the network.

## Named trade-off

**Testability and honest simulated/release separation versus closeness to the release wiring.** The boundary buys a deterministic failure path, a testable release check, and an honesty rule that cannot be conditionalised into the business flow. It sells some fidelity: the tests exercise the port, not the paid service, and the first real message is not seen until release.

## Decision matrix

Weights are stated before the scores and sum to 100; the basis of each score follows the table.

| Criterion | Weight | Chosen | D1 inline | D2 mode flag | D3 transport mock | Why this weight |
|---|---|---|---|---|---|---|
| Deterministic failure testing (TST-27) | 30 | 5 | 1 | 4 | 2 | The specification names this as a test arrangement; without it the criterion is untested |
| Honest simulated/release separation (FR-23, FR-26, FR-28) | 30 | 5 | 2 | 3 | 2 | Whether the code is shown is a customer-visible behaviour and an honesty requirement |
| Provider change cost | 20 | 4 | 2 | 4 | 5 | The service is chosen late and the request shape may change; the boundary confines that |
| Simplicity | 20 | 3 | 5 | 4 | 4 | The schedule is close; an unnecessary indirection is a real cost |

**Weighted totals:** chosen 4.40; D1 2.30; D2 3.70; D3 3.00.

**Basis of the scores.** *Failure testing:* chosen 5 because a failing adapter makes TST-27 deterministic without touching the module under test; D1 1 because the branch itself must be edited or mocked; D2 4 because a mode value selects failure; D3 2 because it tests interception, not the delivered failure path. *Honesty separation:* chosen 5 because the release adapter contains no showing behaviour; D1 2 because showing is a conditional in the flow; D2 3 because the flag is inside the component that also sends; D3 2 because the production path is mocked and the shown/not-shown decision is untested. *Provider change cost:* chosen 4 because only the release adapter changes; D1 2 because the call is inline; D2 4 because one component; D3 5 because the mock is the provider contract. *Simplicity:* chosen 3 because there are three small adapters; D1 5; D2 4; D3 4.

## Decision

**Sign-in code delivery is a port with declared outcomes (delivered, delivery failed), implemented by a simulated adapter, a release adapter and a test-only failing adapter, selected only at composition from deployment configuration; the identity module never knows which one it has, and the release path contains no code that displays the sign-in code.**

## What the rejected alternatives do better

- **D1 is smaller and more direct.** It has one code path to read and no configuration-to-adapter mapping to get wrong; for a small system that is a real advantage.
- **D2 keeps the provider-specific change in one component** and avoids a test-only adapter by reusing the mode flag; that is less machinery than the chosen option.
- **D3 exercises the release call path end to end,** which is the closest a test can get to the real delivery before release. The chosen option gives that up.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **A release configuration displays a sign-in code on screen, or hands it to a simulated adapter instead of the release adapter** (TST-26 fails, or the release configuration check finds the simulated adapter bound).
2. **The failing adapter is reachable in the release composition**, or a request through the delivered interface can change the delivery mode.
3. **TST-27 cannot make a delivery fail deterministically** through the failing adapter, so the failure and re-issue criteria are untested.

On 1 or 2, the composition rules are the defect; the boundary is kept and the release check is tightened. On 3, the fallback is D2 — a single adapter with an explicit failure mode — which keeps the port but moves the choice inside one component.

## Consequences

### What becomes easier

- The failure path, the re-issue path and the release configuration are each one binding away, and TST-27 and TST-26 can be written against the delivered port.
- FR-28's honesty check has one object to audit: the simulated path shows the code, the release path cannot.
- The paid service is confined to one adapter, so the choice of service and the request shape stay where C-1 puts them, and a change of service does not touch sign-in.

### What becomes harder

- The composition must be correct; a wrong binding is a release failure with no compile-time protection, so TST-26 and the configuration check are mandatory.
- The audit trail's delivery record holds the account reference rather than a copy of the phone number; AC-23.2's inspection resolves it (`docs/05-data-model.md` §5 states why).
- The provider's request shape must be recorded in the interface documentation before TST-26 can pass.

### Accepted risks

- **The wrong adapter in a release build.** Plain consequence: the paid service would be unused, or the code would be shown, and only the configuration check and TST-26 catch it. Reported to `ca`; the release check is part of the round evidence.
- **The release adapter is not exercised against the real service before release.** The deliverable proves the request conforms to the documentation offline; the first real message is at release (NE-2). Plain consequence: a provider documentation difference could appear only at release, which is the customer's accepted limitation (C-1; `docs/01-requirements.md` §4.2). Reported to `ca`.
- **The delivery record identifies the target by account reference.** Plain consequence: an inspector resolves the account's phone number rather than reading a stored copy; if `ca` or the customer requires the number to be literally present in the delivery record, that is a data-minimality question and a small change to the record, not a change to this decision.
