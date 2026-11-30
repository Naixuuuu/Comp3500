# ADR-3 — What decides that a voting form is open or closed, and what does the countdown target?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** CR-5, CR-8, CR-9; FR-15, FR-16, FR-17, FR-20, FR-21, FR-22; UC-4, UC-5, UC-9, UC-10
**Affects:** the domain phase policy, the application clock port, every operation on a voting form, the interface's countdown data, and the test seam for time (ADR-12)

## Context

The customer's decision is one countdown target, the closing time (journal entry 005, D-COUNTDOWN), and the countdown reaches zero at the closing instant (CR-5). From that instant no ballot is accepted, without the administrator doing anything (CR-9), and a closed voting form can never be reopened (journal entry 006, answer 1). The administrator may change the closing time while the form has not closed (CR-8); after it has closed every change is refused (FR-12, FR-22).

Three questions have to be settled together, and settling them separately is how drift starts:
1. **Which clock decides?** If the client decides, a wrong or changed client clock changes the outcome. If a scheduled job decides, a failed job accepts late ballots. If a stored "closed" flag decides, it can disagree with the stored closing time.
2. **What does the interface show, and when?** Before the opening time it states the phase and shows no countdown value (FR-15). While open it shows the remaining time at the moment it is shown, and the value changes as time passes (FR-16). At the closing time it reads zero (AC-16.3). After the closing time no positive remaining time is shown (AC-16.4). The specification leaves the display format and refresh cadence to design (gap G-5) and what else is shown after closing to UX (gap G-3).
3. **What happens with closing-time values the requirements do not constrain** — an instant in the past, or one earlier than the opening time (gap G-6)? The specification invents no rule and no refusal, so the design must not invent a new refusal code; it must define behaviour that follows from the phase rules already fixed.

The opening time is set at creation. No requirement asks for it to be changed, and no acceptance criterion depends on changing it; contract document 1 §3 item 4 leaves the setting and editing rules to design. The design therefore defines the opening time as a creation-time property and defines no operation that changes it. That is a decision to do less, not a hidden capability.

## Options

### Chosen option — the server is the single time authority; the phase is a function of two stored instants and one sampled instant

1. **Data.** A voting form stores two instants: its opening time and its closing time, both in UTC. Nothing else decides its phase. There is no closed flag, no scheduled job and no "is open" column that can drift.
2. **Phase rule.** One pure domain function takes the two instants and the server's sampled instant and returns exactly one phase: `not_open` when the sampled instant is before the opening time; `closed` when the sampled instant is at or after the closing time; `open` otherwise. This is the *only* definition of open, closed and not yet open in the system.
3. **Server decides at the instant.** Every operation on a voting form or a ballot samples the clock once through the application's clock port, passes the instant into the domain as a value, and uses that one instant for all of its phase decisions (the refusal precedence of `docs/02-specification.md` §3.0 is evaluated against this single sample). The client's clock is never consulted, and no request carries a client time that the server uses. A ballot attempt at or after the closing instant is refused `form_closed`; before the opening instant it is refused `form_not_open`; the refusal does not depend on any administrator action, because there is nothing to act on. A write that meets store contention restarts the whole transaction from the beginning — a fresh instant sample and a fresh read of the voting form — so a phase decision is never committed against a form that changed while the transaction was in progress.
4. **No reopening.** A change of closing time is a change operation, and every change is refused `form_closed` once the sampled instant is at or after the closing time (FR-12, FR-22). The only operation that could reopen a voting form is a closing-time change to a future instant, and it is refused. There is no other write that sets the closing time.
5. **Countdown presentation.** When a form is open, the application returns the phase and the remaining interval sampled at the response instant. The interface displays it and updates it from a monotonic local timer; the value shown is the remaining time at the moment shown, decreased by the elapsed interval, and it never shows a positive value after it has reached zero. The client's countdown is display only: reaching zero on a screen closes nothing, and sending a request after the closing instant is refused by the server whatever the screen shows. Before the opening time the interface states the phase and shows no countdown value; whether it also shows the fixed opening and closing times is left to UX (gap G-10 allows it, and no countdown value may appear).
6. **Degenerate values (gap G-6).** The system accepts whatever closing-time value the administrator supplies and invents no refusal for it, because the specification fixes no rule and no code. The phase rule handles the consequences consistently with the precedence already specified: if the closing time is at or before the opening time, the form is never open — before the opening time a ballot is refused `form_not_open` (the earlier condition in the precedence order), and at or after the closing time it is refused `form_closed`. A form with a closing time in the past is closed immediately. The administrator's change that made it so is a legitimate change under FR-20, and the form's state is a consequence of the phase rule, not a new behaviour.
7. **After closing.** The interface states the closed phase and shows no positive remaining time (AC-16.4); what wording it uses is UX's (gap G-3). The final count becomes available to any signed-in account (ADR-11).

**What enforces it.** The pure phase function is the single definition; the clock port is the single source of "now"; every phase decision receives the sampled instant as a parameter, so no code can read ambient time without the test clock noticing (the test arrangements of ADR-12 would fail). There is no closed flag to fall out of step, and no background job to fail. The domain layer is forbidden to read a clock at all (ADR-5).

**What it costs.** The server's clock is the only definition of the voting window. If the host clock is wrong, voting opens and closes at the wrong real-world instants, and the system has no external time attestation, no network time source and no way for a client to prove the server's time is right — all consistent with the confirmed scope, which excludes operational hardening (`docs/01-requirements.md` §4.3). The countdown displayed is a display derived from a server sample, so it can differ from the server's own reading by the display granularity and by the elapsed time since the response; it is not an authority.

### Alternatives considered

**C1 — the client decides, and the server trusts the client's timestamp.** The browser hides the ballot control when its own countdown reaches zero and sends its current time with the ballot. *Rejected:* a client clock can be wrong or deliberately changed, and the requirement's refusal must be observable from the server without trusting the requester; a client that never closes would keep sending ballots. The reason does not apply to the chosen option: the server never trusts a client time. C1 does better on responsiveness: it needs no server sample beyond the page load, and the countdown is naturally smooth.

**C2 — a scheduled closure job, or an explicit "close" operation, writes a closed flag into the store.** *Rejected:* the flag becomes a second authority that can disagree with the stored closing time; if the job does not run, ballots are accepted after the closing instant (violating FR-21), and if the flag is ever cleared a closed form could be reopened (violating FR-22). The reason does not apply to the chosen option: the chosen option has one authority and cannot reopen. C2 does better on inspection of stored state: a closed form would be visibly closed in the data, and no recomputation would be needed to know its phase.

**C3 — a two-phase countdown, counting to the opening time and then to the closing time.** *Rejected by the customer's decision*: the Customer chose one target, the closing time, and before the opening time the interface states the phase and runs no timer (journal entry 005, D-COUNTDOWN). The design does not re-open a customer decision. The reason does not apply to the chosen option. C3 does better on showing progress toward the opening moment, which the Customer explicitly did not want.

## Named trade-off

**Single-authority simplicity versus external time trust.** The decision buys one authority, one definition and no state that can drift; it sells any ability to correct a wrong clock or to prove the closing instant to a doubter. The requirements state no time source and no attestation, so the design takes the server clock as the definition and says so.

## Decision matrix

Weights are stated before the scores and sum to 100. Scores are 1–5; the basis of each score follows the table.

| Criterion | Weight | Chosen | C1 client decides | C2 closure flag | C3 two-phase | Why this weight |
|---|---|---|---|---|---|---|
| Correct decision at the boundary (FR-17, FR-21, FR-22) | 40 | 5 | 1 | 3 | 4 | The requirement is the boundary; one wrong acceptance after zero fails CR-9 |
| One authority, testable with a controlled clock (ES-2) | 25 | 5 | 1 | 2 | 4 | The tests need to control the notion of the current time; two authorities make that ambiguous |
| No new stored state that can drift | 20 | 5 | 4 | 2 | 4 | A flag/job is the classic source of "closed but accepting" defects |
| Simplicity and cost to build | 15 | 4 | 5 | 4 | 2 | The schedule is fixed and the requirement is small |

**Weighted totals:** chosen 4.85; C1 2.20; C2 2.70; C3 3.70.

**Basis of the scores.** *Boundary correctness:* chosen 5 because the server evaluates the sampled instant and the phase is a pure function; C1 1 because a wrong client clock decides; C2 3 because the flag is only right if the job runs and agrees; C3 4 because it still needs a server decision but adds a second boundary. *Single authority and testability:* chosen 5 because one clock port serves every phase and the test binds it; C1 1 because the client's clock is not the server's; C2 2 because the flag and the stored times are two authorities; C3 4 because the single closing target survives. *No drifting state:* chosen 5 because there is no flag; C1 4 because it adds no stored state but is wrong; C2 2 because the flag is exactly the drifting state; C3 4 because it is one target only. *Simplicity:* chosen 4 because a pure function and a clock port are small; C1 5 because it is trivial; C2 4 because a job is not hard but needs scheduling; C3 2 because the two-phase display and rules are the withdrawn design.

## Decision

**The opening and closing times stored on the voting form, evaluated against one instant sampled by the server through a clock port at the start of each operation, are the only definition of the phase; the countdown targets the closing time only, is display-only on the client, and a closed voting form cannot be reopened because every change after the closing instant is refused.**

## What the rejected alternatives do better

- **C1 is smoother and cheaper.** A client countdown needs no server sample and no round trip, and it responds instantly to the closing moment. The chosen option pays for correctness with a server-derived display.
- **C2 is inspectable.** A stored closed flag makes the state of a voting form visible in the data without recomputing it from a clock, and an auditor could see when it was set. The chosen option gives that up to avoid a second authority.
- **C3 shows progress to the opening moment,** which some voters might find helpful. The Customer explicitly chose one target, so the design does not take it.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **A ballot is accepted with a server-sampled instant at or after its voting form's closing time** in TST-21, TST-12, TST-17 or any acceptance run.
2. **A voting form accepts a ballot again after its closing time** in a later observation, or TST-22's attempt to reopen it is not refused with `form_closed`.
3. **A phase decision is made against a clock reading other than the one sampled at the start of the operation** (found in the module review, or by a controlled-clock test whose result depends on real elapsed time).

On 1 or 2, the fallback is C2 — a stored closure marker written by the same transaction that refuses the boundary — with the drift risk it adds. On 3, the defect is in the code path, not in the decision: it is fixed and TST-15, TST-16, TST-17, TST-20, TST-21 and TST-22 are re-run under a controlled clock.

## Consequences

### What becomes easier

- The phase has one definition and one source of time; the countdown, the refusals and the change protections cannot disagree.
- Tests can set a known opening or closing time through the ordinary administrator operations and then control the server's notion of the current time (ADR-12), so the boundary criteria are deterministic rather than timing-dependent.
- No background job exists to fail, monitor or explain.

### What becomes harder

- Every operation must thread the sampled instant down to the domain; a code path that forgets it and reads a clock would break the test control, which is a deliberate tripwire.
- The interface's countdown is an approximation of the server's remaining time (display granularity); the UX design must not present it as an authority.
- Degenerate closing times produce forms that never open (closing at or before opening) or close immediately (a past instant), and the interface must render those phases sensibly.

### Accepted risks

- **Server clock trust.** If the host clock is wrong, the window is wrong, and no one can prove otherwise from the system. Plain consequence: the voting window is only as good as the server clock, which is a stated out-of-scope operational boundary. Reported to `ca`; not a requirement gap because the customer stated no time source.
- **Countdown display is not the authority.** A client that ignores its own countdown, or a slow browser, can display a stale remaining time; the ballot is still refused correctly by the server. Plain consequence: a voter may see a countdown that appears positive and then be refused `form_closed` if their screen was stale. The UX design must handle this without claiming otherwise. Reported to `ca`.
- **Unconstrained closing-time values.** A closing time earlier than the opening time produces a voting form that never opens; nothing in the requirements forbids it and the design invents no new refusal, so an administrator can create a dead voting form. Plain consequence: an administrator error is not refused; the acceptance criteria test only granted changes (gap G-6). Reported to `ca`.
