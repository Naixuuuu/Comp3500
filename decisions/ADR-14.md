# ADR-14 — How does the client obtain the pending simulated sign-in code after a re-issue?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** CR-10; FR-23, FR-27; ADR-4, ADR-7; UC-8, UC-13; the client design `docs/06-ux-design.md` D-12 (S3, S9)
**Affects:** `app-identity` (the sign-in state read of ADR-13), the simulated and release delivery adapters (a pending-code provider), the `web` serializer, the release configuration and its check, and the interface register

## Context

Until release, the sign-in code is delivered by the simulated transport: FR-23 requires it to be shown on the screen and recorded in the audit trail, and no text message is sent (journal entry 005, D-SMS). When delivery fails, FR-27 requires the administrator to re-issue the code and the voter to be able to complete sign-in with the new code. The client design renders the simulated code on the voter's sign-in screen (S3-E12) and tells the voter, after an administrator's re-issue, that the new code is on their screen (S9-E7).

The delivered surface has one operation that returns a code: the voter sign-in start, which creates a new sign-in. It does not return a code for an existing sign-in, so after a re-issue the voter's page shows a stale code — or, after a reload, no code at all — and the voter cannot present the re-issued code through the client (the API alone could present it if the value were known from elsewhere, but the delivered client cannot). The implementer escalated this rather than inventing a read (`docs/07-modules.md` §10.1, `docs/08-api.md` §6).

The release configuration must be prevented from exposing the code, and that is the harder half of the decision. At release the code is delivered as a text message by the paid service (FR-26), it is not shown on screen, and the system must not claim the phone is verified (FR-28). The delivered design already keeps the release composition free of the plaintext code after delivery: `sign_in` stores only a digest (`docs/05-data-model.md` §3.7), `audit_event.code_value` is recorded only in the simulated composition (`docs/05-data-model.md` §3.8; FR-26), and the release delivery adapter's contract never returns the code to the interface (ADR-4). The read must not create a new place where the code can be kept or returned.

CR-13 is not engaged by this code in either direction: a sign-in code is a credential for a voter's own sign-in, not a ballot value and not an account-to-ballot pairing. It is not stored on, derived from, or written to a recorded ballot or the who-voted record, and the read returns nothing about a ballot. The code must still never become another subject's credential: it is returned only to the browser that holds that sign-in's cookie.

## Options

### Chosen option — a simulated-only member of the sign-in-state read, supplied by the delivery adapter that delivered the code

1. **Where the client gets it.** The sign-in-state read of ADR-13 has one member, `pending_code`. It is present only when the simulated delivery route is bound; the same response carries the delivery mode (`simulated` or `release`) so the client renders the right copy after a reload without guessing.
2. **What supplies it.** The simulated delivery adapter keeps the current code it delivered for each started voter sign-in (in memory, keyed by the sign-in reference it was handed; it replaces the code on a re-issue and clears it when the sign-in completes). The application asks a `pending_code_provider` port for it only while the read's voter state is `started`. The code is not copied into a second stored record: the audit event remains the recorded copy FR-23 requires, and the client read is a view of the transport's own delivery.
3. **Who can read it.** Only a caller whose cookie resolves to that started voter sign-in. The read accepts no sign-in reference, no account reference and no parameter; an administrator's cookie resolves to an administrator subject, not a started voter sign-in, so the administrator cannot obtain a voter's code (the data model's list is explicit that the code is never shown to the administrator, §3.7). A second browser cannot present another browser's cookie. The code is not returned after the sign-in completes, and it is not returned for a sign-in that is not started.
4. **The release composition cannot expose it.** Three properties, each checkable:
   - **No value exists.** At release the plaintext code lives only in the delivery adapter for the duration of the outbound request and is not returned to the application, not stored in `sign_in` (only a digest) and not in `audit_event` (FR-26). A release-composition response therefore has no code value to serialise.
   - **No member exists.** The release serializer's sign-in-state shape has no `pending_code` member; the simulated one does. The interface register (`docs/08-api.md`, C-14) states both shapes, and the release configuration check confirms which one is bound.
   - **No binding exists.** The `pending_code_provider` port is bound by the simulated composition only; the release composition binds no provider that can return a plaintext code. The release run is started with the release delivery route, and a missing release configuration fails at start-up (ADR-4, `docs/08-api.md` §5.5).
5. **Not persisted.** A process restart loses the simulated adapter's pending-code memory; the `sign_in` digest still verifies the code the voter was given, but the client cannot re-display it. The voter can start sign-in again (which generates a new code), and no requirement covers a pending code across a restart. This is recorded as a limitation, not hidden.
6. **What it is not.** It is not a "resend code" capability for the voter: only the administrator re-issues (UC-13; S3 actions say so). It is not a way to read the audit trail; it reads the delivery adapter's own transient copy. It is not a receipt or a ballot value; it is the same sign-in credential the screen shows until release.

**What enforces it.** The composition decides whether the member exists; the serializer has two declared shapes; the release adapter's contract never returns the code; the `sign_in` and `audit_event` records contain no release plaintext (data model §3.7, §3.8); and the release configuration check (TST-26's configuration review, C-14) plus the interface tests confirm the absence.

**What it costs.** The simulated adapter holds a plaintext credential in memory until it is replaced or the sign-in completes — the same copy the screen already shows, and the same value the audit trail records until release. The response shape becomes composition-dependent (one member present only in the simulated composition), which the register must state; the client must render the simulated panel from the read rather than from the start response alone. The code is not available across a restart.

### Alternatives considered

**B1 — the administrator's re-issue response returns the new code.** *Rejected:* the administrator would see the voter's credential, which the data model and the client design forbid (the list says the code is never shown to the administrator, §3.7; S9-E4 says "The code is not shown to you"). It also does not help the voter's browser, which is a different browser from the administrator's. Its advantage: no new read member and no new view on the voter's side — one response would carry it.

**B2 — no read: after a re-issue the voter restarts sign-in, which shows a new code.** *Rejected:* the re-issued code could then never be presented, so FR-27 AC-27.2's "the voter can complete sign-in by presenting the new sign-in code" would fail in the simulated composition and the administrator's re-issue would be decorative; the delivered client design would also be unable to show S9-E7's promise. Its advantage: no new surface at all.

**B3 — store the current plaintext code on `sign_in` and expose it through the read.** *Rejected:* it creates a stored plaintext credential that outlives delivery, including at release unless a second rule forbids it, and it contradicts the data model's deliberate absence of a stored code value (§3.7) and FR-26's release rule. Its advantage: it survives a restart and needs no simulated-adapter memory.

**B4 — a separate simulated-only route, `GET /api/voter/sign-in/pending-code`.** *Rejected:* the client still needs the sign-in-state read (ADR-13) to render the code state and the bar, so this is a second surface addition for the same page state; the code member would be structural on one route, but the release-absence property is already carried by the member's absence and the configuration check. Its advantage is real and is the fallback: a route that does not exist in the release composition has nothing to leak, so B4 is the safer shape if the member's gating is ever found to be unsound.

## Named trade-off

**FR-27 recoverability in the simulated composition versus a plaintext credential held in memory and a composition-dependent response shape.** The decision buys the only way the delivered client can honour the re-issue promise until release; it sells a transient plaintext copy and one more conditional member in the interface register. The release side pays nothing: it has no code to expose.

## Decision matrix

Weights are stated before the scores and sum to 100; the basis of each score follows the table.

| Criterion | Weight | Chosen | B1 admin response | B2 restart flow | B3 stored plaintext | B4 separate route | Why this weight |
|---|---|---|---|---|---|---|---|
| The release composition can never return the code | 35 | 5 | 2 | 5 | 2 | 5 | It is the constraint the customer's honesty rule and FR-26 put on this decision |
| FR-27 recoverability in the simulated composition | 30 | 5 | 1 | 1 | 5 | 5 | The re-issue must let the voter complete sign-in; otherwise FR-27 is not delivered |
| Only the caller's own sign-in can read it | 20 | 5 | 1 | 5 | 5 | 5 | It is a credential; it must not cross to another subject |
| Surface cost | 15 | 4 | 5 | 5 | 3 | 3 | The member adds one field to one read; the separate route adds one operation |

**Weighted totals:** chosen 4.85; B1 1.60; B2 3.80; B3 3.65; B4 4.70.

**Basis of the scores.** *Release never returns it:* chosen 5 because no release plaintext exists and no release member is serialised, checked by configuration; B1 2 because the administrator's response would carry the code (a different exposure) and B3 2 because it stores plaintext for release too; B2 5 and B4 5 by absence. *Recoverability:* chosen 5 because the client re-reads the current code; B1 1 because the voter's browser is not the administrator's; B2 1 because the re-issued code can never be presented; B3 5 and B4 5 because they return it. *Caller scoping:* chosen 5, B4 5 and B3 5 because each is cookie-scoped; B1 1 because the administrator sees it; B2 5 by absence. *Surface:* chosen 4 because it adds one member to one read; B1 5 and B2 5 because nothing is added; B3 3 because it stores and serves a new value; B4 3 because it adds a second operation.

## Decision

**The client obtains the current pending simulated sign-in code from the `pending_code` member of the sign-in-state read (ADR-13), which is present only in the simulated composition, is supplied by the delivery adapter that delivered that code, is read only for the caller's own started voter sign-in, is never shown to the administrator, is never stored as a plaintext value, and does not exist at all in the release composition.**

## What the rejected alternatives do better

- **B2 adds no surface and no plaintext copy.** It would be the right answer if the re-issued code did not have to reach the voter's screen; the chosen option pays for FR-27's recoverability.
- **B3 and B4 are more robust.** B3 survives a restart; B4 makes the release absence structural (a route that does not exist rather than a member that is omitted). The chosen option pays for keeping one operation instead of two and no second stored credential; B4 is the fallback if the member's gating is found to be unsound.
- **B1 is a single response and no new read member.** It loses because it shows the voter's credential to the administrator, which the design forbids, and because it does not reach the voter's browser.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **A release-composition response contains a pending code value, or the release serializer has a `pending_code` member, or the `pending_code_provider` port is bound in the release composition** (TST-26's configuration review, the C-14 register check, or an interface test).
2. **The code is returned to a caller whose cookie is not the started voter sign-in concerned, to an administrator, or after the sign-in completes** (found by a test with two cookies and with an administrator cookie).
3. **The simulated composition cannot display the re-issued code to the voter's own browser** — the adapter cannot retain the pending code, or the read does not return it while the sign-in is started — so the simulated re-issue path of FR-27 (TST-27) cannot be completed through the client.

On 1 or 2, the member is withdrawn or repaired; if the property cannot be kept with the member, the fallback is B4 — a separate simulated-only route whose absence at release is structural. On 3, the fallback is also B4, with the simulated adapter's pending-code provider moving behind the separate route; B2 is the last resort and would be reported as an FR-27 evidence gap, not hidden.

## Consequences

### What becomes easier

- The simulated composition becomes complete: a voter's browser that reloads, or whose page was open across an administrator's re-issue, can show the current code and complete sign-in — the promise S9-E7 makes is kept.
- The release composition is simpler than the simulated one: it has no pending-code member, no provider binding and no plaintext after delivery, so the release path cannot accidentally show a code.
- The code never becomes a stored value: the audit trail remains the recorded copy until release (FR-23), and the read is a view of the transport's delivery.

### What becomes harder

- The interface register must carry two sign-in-state shapes (simulated and release), and the client must render the simulated panel from the read rather than from the start response alone.
- The simulated delivery adapter gains retention state (the pending code) that the release adapter does not have; the simulated adapter must clear it on completion and replace it on re-issue.
- A process restart loses the pending display; the voter starts again. The test arrangements and the demo notes must not claim otherwise.

### Accepted risks

- **A plaintext credential in simulated memory.** Plain consequence: until release, the simulated adapter holds the code it delivered, exactly as the screen shows it and the audit trail records it; a process memory dump would reveal it, and in the simulated composition it is already on the screen. Reported to `ca`; it is the mechanism of the simulated delivery, not a new exposure.
- **A composition-dependent response shape.** Plain consequence: the interface's sign-in-state read has one member in the simulated composition and not in the release one; the register states both, and the configuration check confirms which is bound. A reviewer who expects one fixed shape can see the reason and the check.
- **Pending display lost on restart.** Plain consequence: after a restart the voter may need to start sign-in again; the sign-in digest still verifies the earlier code, and no requirement covers pending codes across a restart. Reported to `ca` as a limitation.
- **The read is a second way to see the code.** Plain consequence: the same browser already has the code on screen until release; the read does not widen who can see it (cookie-scoped) but it is a second route to the same value, and the interface tests must assert the scoping. Reported to `ca`.
