# ADR-13 — How does the client learn the requester's own sign-in state?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** CR-13, CR-4; FR-23, FR-24, FR-25, FR-27; NFR-2; the client design `docs/06-ux-design.md` D-15 (P-1, P-11, P-12, P-14; S1-E4, S1-E5, S2-E7, S3); UX escalation ES-1
**Affects:** `app-identity` (a read operation), the `web` serializer and the interface surface in `docs/04-architecture.md` §5.1, the boundary list in §2.7, and the client increment. The data model is read, not changed.

## Context

The delivered client design puts the requester's own sign-in state in a session bar on every screen and uses it to choose several screen states: the administrator affordances on the selection list, the signed-out ballot region and the "casting as the account ending ••••42" line on a voting form, the already-signed-in state on the two sign-in screens, and the replacement warning that tells a person that starting one kind of sign-in will replace a completed sign-in of the other kind. The same state is the premise of the one-sign-in-per-browser-session model the client design assumes and escalates for confirmation (UX E-4, ES-1).

The delivered server holds that state in `sign_in` (subject kind, started/completed, delivery outcome) and resolves it from the opaque, `HttpOnly` session cookie on every request. But no delivered operation reports it: the sign-in operations establish the subject and return it once, and every other operation reveals it only by succeeding or by returning `not_administrator` / `not_signed_in`. After a page reload — the normal case for the client — the client cannot know its own state. It cannot read the cookie (deliberately `HttpOnly`), and it holds no response that still describes the state. The implementer escalated this rather than inventing an operation (`docs/07-modules.md` §10.1, `docs/08-api.md` §6).

Two constraints shape the decision. **CR-13 is not negotiable in either direction:** the operation must not become a way to learn who voted, and it must not create a value that pairs a recorded ballot with an account. **No capability the customer did not ask for:** the operation must change nothing, reveal nothing about any other subject, and be the smallest thing that makes the delivered client design truthful. "The session bar shows less" is a real alternative and is recorded as such below; it is the fallback if the gate refuses this read.

The session model is confirmed as part of this decision, because the read has to report a definite state: **one completed sign-in per browser session at a time.** The cookie carries one sign-in reference (ADR-7; `docs/05-data-model.md` §3.7); starting or completing a new sign-in replaces the previous one. The two statements in the session bar are therefore mutually exclusive in fact, and the client design's replacement warnings (P-14) stay as written.

## Options

### Chosen option — one read operation, scoped to the caller's own cookie, reporting only the caller's own state

1. **Operation.** `GET /api/sign-in-state` — a read (no state change, `Cache-Control: no-store`), audience: anyone. It accepts no parameters, no request body and no subject reference; the only identity it uses is the session cookie the browser already sends.
2. **Response.** Only the caller's own state:
   - whether a completed administrator sign-in is present on the cookie;
   - the voter sign-in state: `none`, `started` or `completed`, with the masked phone number of the account concerned and the delivery outcome of the current sign-in code (`delivered` or `failed`) where a voter sign-in exists;
   - the delivery mode in force (`simulated` or `release`), because the honest copy about the code differs and the client must render the right one after a reload;
   - the current pending **simulated** sign-in code, governed by ADR-14.
   It returns **no** sign-in reference (the cookie stays `HttpOnly` and is not repeated in a readable body), **no** account reference, **no** ballot reference or nonce, **no** count, and **no** fact about any other subject.
3. **One sign-in per browser session.** The read resolves the one sign-in reference the cookie carries. Under the confirmed model, at most one of "administrator signed in" and "voter signed in" is true; a started voter sign-in is not a completed sign-in and does not make the voter statement true.
4. **Why it is not a customer capability.** It performs no action, creates nothing, changes nothing, and returns only information the caller already possesses by holding the cookie: which sign-in this browser completed or started, the masked number of the account it is signed in to, and the delivery outcome of its own sign-in code. It is navigation plumbing of the same class as the selection list (XD-9): the use cases assume a page can be reached; the client design assumes a page can state the requester's own state. It is listed as a proposal for `ca` (architecture §12 XD-11) and is removed by the fallback if the gate rules it a new capability.
5. **The route is not a query surface.** It accepts no account, phone, sign-in or subject input; a request made with another person's cookie can only report that cookie's own state. The response is not cacheable and is never stored.

**CR-13 in one paragraph.** The read touches exactly two stored records: `sign_in` (to learn the subject kind, the started/completed state and the delivery outcome) and `account` (to return the masked phone number of the account the caller is signed in to or signing in to). It never reads `recorded_ballot` or `ballot_right`, never returns a ballot value, a nonce, a count or a voting timeline, and returns no value that could be joined to either record: there is no shared value between the response and the ballot records because the response describes the caller's own sign-in, not a ballot. It therefore cannot be a way to learn who voted, and it cannot be used to pair a recorded ballot with an account — it does not contain a ballot and does not contain any account other than the caller's own.

**What enforces it.** The application resolves the cookie through the sign-in store and takes no subject argument; the response serializer has a fixed shape; the read has no write path; the boundary list in `docs/04-architecture.md` §2.7 is amended to name both what the read may cross (the caller's own state, the masked phone number) and what it may not (the sign-in reference, any other subject's state); the interface tests and the boundary review check the absence of the forbidden members.

**What it costs.** One more operation on the surface and one more read on page loads. It exposes the caller's own masked phone number to the client's script — a value the screens render anyway — and it exposes the delivery mode; neither is personal data beyond what the client design already displays. It also gives the client a state it must not treat as an authority: the server still decides every operation, and the read does not shorten any check.

### Alternatives considered

**A1 — add no operation; the session bar shows less.** The client would render only the two sign-in links, with no signed-in state, no masked phone, no replacement warning, and no already-signed-in state; the selection list would show no administrator affordances, and the voting form would show the ballot control without knowing whether the person is signed in (the server refuses `not_signed_in` if not). *Rejected:* it makes the delivered client design unimplementable as written for several screens and leaves the most consequential state change — replacing a completed administrator sign-in when a voter sign-in is started — unannounced, so a person can silently lose the sign-in they were using. It also cannot render "casting as the account ending ••••42" after a reload, which the review state requires. It is the better answer on surface growth, and it is the **fallback** if the gate refuses the chosen read. Its advantage: no new operation at all.

**A2 — a client-readable display cookie, or client-held memory (a `sessionStorage` copy of the sign-in responses).** The server sets a second, script-readable cookie carrying the kind and masked phone at each sign-in, or the client remembers the responses it already received. *Rejected:* the state becomes a client-held copy that can be stale (another tab signs in; a replacement happens elsewhere), can be edited by the person's own script, and disappears on a new tab — the bar would sometimes be wrong rather than merely less. A display copy that can silently disagree with the server is worse than a read that cannot. Its advantage: no new operation and no server change.

**A3 — server-rendered pages: the server injects the session bar into the client shell.** The service would serve the client's pages and render the bar from the cookie it already resolves. *Rejected:* the delivered architecture is a JSON server with a separate browser client increment; making the server render the client shell moves the client into the server's presentation layer and changes the client increment's shape, for one bar. Its advantage: no new operation, and the bar is rendered from the same server authority as everything else.

**A4 — attach the sign-in state to every existing response.** Every success and refusal body carries a `sign_in` object, so the client always holds the state from its last call. *Rejected:* it changes every response shape in the register, including refusal bodies, and still leaves pages that make no call (the create-form and create-account pages on a direct load, the status page) without it; the register becomes harder to keep complete (C-14) for no gain over one read. Its advantage: no new operation.

## Named trade-off

**A truthful, buildable client design versus interface-surface growth.** The decision buys an honest session bar and buildable screen states with one read of the caller's own state; it sells a larger surface and one more request per page load. The surface is deliberately the smallest shape that answers the client design, and the refused largest version of it — any read of another subject's state, or a per-account voting fact — is named in the boundary list as a defect if it appears.

## Decision matrix

Weights are stated before the scores and sum to 100; the basis of each score follows the table.

| Criterion | Weight | Chosen | A1 shows less | A2 display cookie | A3 server-rendered shell | A4 response envelope | Why this weight |
|---|---|---|---|---|---|---|---|
| Truthfulness of the delivered client design (can the stated states be rendered correctly) | 35 | 5 | 2 | 2 | 5 | 4 | A bar that cannot tell the truth after a reload is the defect the decision exists to fix |
| No new customer capability | 25 | 3 | 5 | 4 | 5 | 4 | The operation does nothing and reveals only the caller's own state; it is still surface growth |
| CR-13 and boundary safety | 20 | 5 | 5 | 4 | 5 | 4 | The read must not become a linking path; a client-held copy widens the exposure with no authority behind it |
| Cost to build and keep complete | 20 | 4 | 5 | 3 | 1 | 2 | One read, one register row, one serializer shape; a server-rendered shell is a client-increment change |

**Weighted totals:** chosen 4.30; A1 3.95; A2 3.10; A3 4.20; A4 3.60.

**Basis of the scores.** *Truthfulness:* chosen 5 because the read answers the states after any reload; A1 2 because the states become links only; A2 2 because the copy can be stale or false; A3 5 because the server renders the bar; A4 4 because it answers only pages that make a call. *No new capability:* chosen 3 because the operation is new surface even though it changes nothing and is scoped to the caller; A1 5 because nothing is added; A2 4 because a cookie is not an operation but carries state; A3 5 because no operation is added; A4 4 because no operation is added but responses grow. *CR-13 and boundary safety:* chosen 5 because the read touches no ballot and no who-voted record; A1 5 by absence; A2 4 because a client-held masked phone and state can be read by page script; A3 5; A4 4. *Cost:* chosen 4 because it is one read and one register row; A1 5 because the client simply shows less; A2 3 because a second cookie must be kept in step on every sign-in; A3 1 because it changes the client increment and the server's presentation responsibilities; A4 2 because every response shape changes.

## Decision

**The client may read its own sign-in state through one read operation, `GET /api/sign-in-state`, which is scoped to the caller's cookie, accepts no subject input, changes nothing, returns only the caller's own sign-in state (with the masked phone number of the account concerned, the delivery outcome of its own sign-in code, and the delivery mode), and never returns the sign-in reference, an account reference, a ballot value, a count or any fact about another subject.** The session model is confirmed as one completed sign-in per browser session at a time.

## What the rejected alternatives do better

- **A1 costs no surface at all** and cannot be misused because it does not exist. The chosen option pays for the client design's truthfulness with an operation; if that price is judged too high at the gate, A1 is the fallback and the client's states are reduced rather than guessed.
- **A2 and A4 need no new operation,** and A4 needs no second cookie to keep in step; both are simpler in the short term. They lose because the state they provide is either stale (A2) or incomplete (A4), and a session bar that is sometimes wrong is worse than one that shows less.
- **A3 keeps the server as the only authority for the bar** and needs no new B2B surface; it loses on cost and on changing the client increment's shape.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **The gate or `ca` rules that the read is a new customer-visible capability** (not navigation plumbing). Then the fallback is A1: the client renders only the two sign-in links, the replacement warnings and already-signed-in states are dropped, and the affected client-design states are reduced by `dg-ux` — the client increment is not blocked by the refusal, it is built smaller.
2. **The read's response contains another subject's state, the sign-in reference, an account reference, a ballot value, a nonce, a count or a full phone number** (found by interface test, boundary review or inspection). The read is repaired; if the forbidden value cannot be removed while keeping the state truthful, the read is withdrawn and A1 applies.
3. **A read of a started sign-in belonging to another cookie can return that state** (found by a test with two cookies). This would be a scoping defect and is repaired immediately; it is not a design change.

## Consequences

### What becomes easier

- The client design's states (P-1, P-11, P-12, P-14; S1-E4/E5, S2-E7/E9, S3 pending state) are buildable and can be rendered truthfully after any reload, without the client guessing or lying.
- The replacement warning becomes possible again: a person starting a voter sign-in while an administrator sign-in is completed is told before the change, so the sign-in they were using is not silently lost.
- The session model is now recorded rather than assumed: one sign-in per browser session, one cookie, the bar's two statements are mutually exclusive.

### What becomes harder

- One more read per page load, and one more shape the serializer and the register must keep correct.
- The client must treat the read as a display hint only: every operation is still decided on the server, and the client must not, for example, hide a ballot control as a security measure — the `not_signed_in` refusal is the authority.
- The boundary list grows by one named exception; the review must confirm the read does not acquire a subject parameter or a per-account extension without a new ADR.

### Accepted risks

- **The read is surface growth for a non-requirement.** Plain consequence: the customer did not ask for a session bar, and the surface now has one operation that exists to render it; the alternative (A1) remains the fallback. Reported to `ca`; it is a proposal for the gate, not a requirement.
- **The caller's own masked phone number reaches client script.** Plain consequence: the client already renders that value; the read does not add a value the screens do not show, but it does make it available to any script on the page. No full number and no account reference cross.
- **A stale bar remains possible in a second tab.** Two tabs share the cookie but not their rendered pages; a sign-in replacement in one tab leaves the other tab's bar stale until it reloads. Plain consequence: the bar is a display of a read, not a subscription; the next request or reload corrects it. Reported to `ca` as a UX limitation, consistent with the no-sign-out, no-expiry design (ADR-7).
- **No rate limiting on the read.** Plain consequence: a caller can read its own state repeatedly; no other state is exposed; operational hardening is out of scope.
