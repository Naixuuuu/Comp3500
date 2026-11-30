# ADR-8 — Is administrator sign-in separate from voter sign-in, and how is the first administrator identity created?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** CR-4; FR-8, FR-14, FR-31; UC-1, UC-7; contract document 1 §3 items 1, 2 and 3; gap G-8
**Affects:** the identity module, the administrator data definition, the account creation operation, every administrator-only operation, and the interface's entry screens

## Context

CR-4 requires that an administrator can sign in as administrator and that a completed administrator sign-in is what entitles the person to the administrator-only operations. The shape of administrator sign-in is a design matter: a separate administrator-only sign-in, or one sign-in that recognises administrators (`docs/01-requirements.md` CR-4). How the first administrator identity is created, and whether there is one or several, are also design matters (contract document 1 §3 items 1 and 2). Whether voter accounts are created through the interface or by another route is a design choice too (item 3; specification §1.4).

Two facts constrain the shape. A voter's credential is a sign-in code delivered to a phone number, because that is what CR-10 describes; an administrator's credential cannot be a sign-in code to a phone number, because no requirement gives the administrator a phone number and adding one would be a new personal value. So the two sign-ins have genuinely different credential mechanisms and different refusal codes (`wrong_credentials` for the administrator, `wrong_sign_in_code`/`account_not_found` for the voter). A shared sign-in that "recognises" administrators would have to decide which mechanism to use from the entry and would blur the entitlement boundary the specification's refusals depend on.

The role-overlap gap G-8 also needs an answer at this level: the requirements do not say whether an administrator may also hold a voter account and cast a ballot. The design must not forbid what the requirements do not forbid, and it must not quietly assert that an administrator is a voter.

## Options

### Chosen option — separate administrator sign-in, one administrator identity provisioned out of band, account creation through the administrator interface

1. **Separate sign-in surfaces.** The interface has an administrator sign-in and a voter sign-in. Administrator sign-in takes a credential (an administrator secret) and returns `wrong_credentials` on failure; voter sign-in uses the phone number and the sign-in code (ADR-6). A completed administrator sign-in marks the sign-in as an administrator subject; a completed voter sign-in marks it as an account subject. No sign-in is both.
2. **Exactly one administrator identity.** The system holds one administrator identity, provisioned when the system is installed. Provisioning is an out-of-band setup step run by the operator — not an interface operation, not a route, not a screen — which writes a salted, deliberately slow verifier of the chosen secret. The plaintext secret is never stored. There is no interface operation that creates, edits or deletes an administrator identity; administrator account lifecycle is out of scope.
3. **Administrator entitlement comes only from the administrator subject.** Every administrator-only operation checks the sign-in's subject kind; a voter subject and an unauthenticated requester both receive `not_administrator` (`docs/02-specification.md` §3.0).
4. **An administrator is not a voter.** A ballot requires a completed voter sign-in on an account (FR-25); an administrator subject does not satisfy that. The system stores no link between the administrator identity and any account.
5. **Role overlap is neither required nor forbidden.** Because no link is stored, a person may hold an administrator secret and also hold a voter account; they sign in separately to each. The system does not prevent it (nothing in the requirements forbids it) and does not model it (gap G-8 is answered by the absence of a link, not by a rule).
6. **Account creation is an administrator-only interface operation.** The administrator creates accounts with a name and one phone number through the interface (UC-7), receives `not_administrator` if not signed in as administrator, and `phone_taken` if the number is not free; the interface shows the number masked. This answers contract document 1 §3 item 3 in favour of the interface, because UC-7 describes the administrator doing it and the delivery needs a verifiable route for TST-31.
7. **Where the first administrator secret comes from.** The setup step is documented in the run instructions (a charter/definition-of-done obligation for the delivered system's README); the design does not create an interface for it, and no acceptance criterion depends on it. It is the operator's deployment act, like starting the process.

**What enforces it.** The subject kind on the sign-in state is set by the sign-in operation that completed, never by a request field; every administrator-only application operation checks it before doing anything, in the precedence position the specification fixes (`not_administrator` first). The administrator data definition has exactly one row and one credential verifier, and no application operation writes it after provisioning, so a second administrator cannot be created through the delivered code. The ballot operation requires an account subject, so an administrator subject cannot cast.

**What it costs.** Two sign-in surfaces to design and to explain; one administrator as an operational single point of failure, with no password reset (account lifecycle is out of scope); and the out-of-band provisioning step is a deployment obligation that the run instructions must get right. The interface has one more entry than a "one sign-in" design.

### Alternatives considered

**H1 — one sign-in that recognises administrators.** The single entry takes a value and decides whether it is an administrator secret or a voter's phone number and code. *Rejected:* the two mechanisms have different second steps and different refusal registers, so the shared entry would either reveal which kind of identity a value is (an enumeration channel) or run both mechanisms on every attempt; and the entitlement boundary would depend on a branch inside one flow rather than on the subject kind of a completed sign-in. The reason does not apply to the chosen option, whose subject kind is fixed by which sign-in completed. H1 does better on surface size: one entry screen and one explanation for the person using it.

**H2 — several administrators, created through the interface.** *Rejected:* the requirements ask for an administrator, not for administrator management; creating administrators is a customer-visible capability and an account lifecycle that the confirmed out-of-scope list excludes (`docs/01-requirements.md` §4.3), so it would need a change request. The reason does not apply to the chosen option: it adds no capability. H2 does better on operational resilience: losing one administrator's secret would not put the administrator side out of action, and two people could share the load.

**H3 — an administrator as a flagged voter account.** An account carries an "administrator" flag; signing in as that account grants administrator entitlement. *Rejected:* it would give the administrator a voter account's personal data (a phone number) that CR-12 allows only for voters, blur the two subject kinds the refusal codes rely on, and make it possible for an administrator to be a voter by construction — a role-overlap answer the requirements did not ask for. The reason does not apply to the chosen option, whose administrator identity is not an account. H3 does better on setup simplicity: account creation already exists, so no separate provisioning step would be needed.

## Named trade-off

**Entitlement clarity and a single subject kind versus surface size and operator resilience.** The decision buys one clear boundary between the two kinds of sign-in and no way for a voter subject to reach an administrator operation; it sells a second entry screen and a single administrator whose secret cannot be recovered in-system.

## Decision matrix

Weights are stated before the scores and sum to 100; the basis of each score follows the table.

| Criterion | Weight | Chosen | H1 one sign-in | H2 several administrators | H3 flagged account | Why this weight |
|---|---|---|---|---|---|---|
| Entitlement isolation (FR-14, FR-29, FR-31) | 35 | 5 | 2 | 4 | 2 | The administrator boundary is what the refusals test; a leak here fails many criteria |
| Refusal clarity (`wrong_credentials`, `not_administrator`) | 25 | 5 | 3 | 4 | 2 | The codes are fixed by the specification and must map to one completed sign-in |
| Setup and operational simplicity | 20 | 3 | 5 | 2 | 4 | The schedule and the release run both need this to be small |
| Operator resilience | 20 | 2 | 3 | 5 | 3 | A single administrator with no reset is a real risk; it is not a requirement, but it costs the customer |

**Weighted totals:** chosen 4.00; H1 3.05; H2 3.80; H3 2.60.

**Basis of the scores.** *Entitlement isolation:* chosen 5 because the subject kind is set by the sign-in that completed and checked first; H1 2 because a shared entry blurs the kind; H2 4 because several administrators do not weaken the boundary; H3 2 because an account can be both voter and administrator by construction. *Refusal clarity:* chosen 5 because each sign-in produces its own code; H1 3 because the shared flow must decide which code applies; H2 4 because the codes are unchanged; H3 2 because the same sign-in would be refused as a voter or granted as an administrator depending on a flag. *Setup simplicity:* chosen 3 because of the provisioning step; H1 5; H2 2 because each administrator is a setup act; H3 4 because it reuses account creation. *Operator resilience:* chosen 2 because one secret with no reset is a single point of failure; H1 3 and H3 3 because recovery is no easier; H2 5 because several administrators survive one loss.

## Decision

**Administrator sign-in is separate from voter sign-in; the system holds exactly one administrator identity, provisioned out of band with a salted verifier and never created or changed through the interface; administrator entitlement comes only from a completed administrator sign-in; and voter accounts are created by an administrator through the interface.** The administrator identity and any voter account held by the same person are not linked, which is the design's answer to gap G-8: neither required nor forbidden.

## What the rejected alternatives do better

- **H1 has one entry screen and one explanation.** For a small system that is easier for the person using it and for the UX design to lay out; the chosen option pays for the entitlement boundary with a second surface.
- **H2 is operationally resilient.** If the one administrator's secret is lost, H2's design would let another administrator recover the work; the chosen option has no in-system recovery, so the customer carries a real operational risk.
- **H3 needs no new setup mechanism** because accounts already exist, and it would let an administrator hold an account in the ordinary way. The chosen option gives that up to keep the two subject kinds distinct.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **An administrator-only operation is reached by a voter subject or an unauthenticated requester without `not_administrator`** (TST-14, TST-29 or TST-31 fails).
2. **A second administrator can be created through the delivered interface,** or an administrator identity can be changed after provisioning (found by inspection of the operation surface in `docs/04-architecture.md` §5, or by a review of the provisioning path).
3. **The customer requests either several administrators or an account lifecycle for the administrator through a change request,** or the accepted operational risk of a single administrator with no reset is recorded as unacceptable by `ca`.

On 1, the defect is repaired and the boundary re-tested. On 2, the extra operation is removed. On 3, the fallback is H2 with the access-control and account-lifecycle work it implies, which is a change under the contract before it is built.

## Consequences

### What becomes easier

- The entitlement check has exactly one input — the subject kind of the completed sign-in — so the refusal precedence is simple and the tests have one thing to assert.
- A voter account cannot accidentally become an administrator and an administrator cannot accidentally be treated as a voter; the two are different subject kinds, not flags.
- One administrator identity with no lifecycle keeps the setup and the data model small and avoids a customer-visible capability the requirements do not ask for.

### What becomes harder

- There are two entry surfaces and two sign-in stories to present; the UX design must make clear which one a person needs.
- The provisioning step is an operator act the run instructions must explain, and getting it wrong blocks the administrator side.
- There is no in-system recovery for the administrator secret, and no second administrator to cover.

### Accepted risks

- **One administrator, no reset.** Plain consequence: if the secret is lost, the administrator side is unavailable until the operator re-provisions out of band; there is no recovery feature because account lifecycle is out of scope. Reported to `ca`; the contract already excludes account lifecycle, but the design states the operational consequence plainly.
- **Out-of-band provisioning is a deployment dependency.** Plain consequence: the delivered system cannot be administered until the operator completes the setup step; the run instructions carry it and no acceptance criterion covers it. Reported to `ca`.
- **Role overlap is invisible.** Plain consequence: a person who is both administrator and voter signs in twice and the system does not know the two are the same; that is the honest answer to gap G-8, not a guarantee that an administrator cannot vote. Reported to `ca`.
