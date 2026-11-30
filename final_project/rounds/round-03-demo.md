# Round 3 — prototype report

**Round:** 3 · **Date:** 30 November 2026 · **Prepared by:** Project Manager
**For:** Group Leader · **Third-party review:** Other Group Leader (`peer-reviewer`)
**Verdict requested:** accept / reject
**Artefact type:** **increment 2** (not a prototype — see `TEAM.md` §3)

## 1. What is working

Hand this round to the Group Leader with a browser and they can do all of the following unaided.

| # | Demonstrable now | Evidence |
|---|---|---|
| 1 | Sign in with a username, a password and a one-time code sent to the registered phone | `01-login.png`, `02-one-time-code.png`; tests `A1`–`A6` |
| 2 | See every form with a **live ticking countdown** to the next boundary | `03-vote-countdown.png`; the countdown is driven by the server's `remainingMs` |
| 3 | Cast one ballot and receive a receipt; the same account cannot cast a second | `04-receipt.png`; tests `C1`, `C2`, `C6` |
| 4 | Read published results for closed forms only, with turnout and an invariant check | `05-results.png`; tests `E1`–`E4` |
| 5 | As an administrator, create, edit and delete forms and options | `06-admin-forms.png`; tests `D1`, `F1`–`F6` |
| 6 | As an administrator, **edit the countdown window**, including while the form is live | `07-admin-window-editor.png` — the walkthrough changes the closing time and re-reads it, and the audit trail shows `form.updated … window`; tests `D2`, `F8` |
| 7 | As an administrator, read **live per-option counts** that no voter can see | `08-admin-live-count.png` — the section is scrolled into view after the counts are read; test `E3` |
| 8 | As an administrator, read the append-only audit trail | `09-admin-audit.png` |
| 9 | Create an account for a new voter, with a validated phone number and automatic enrolment | tests `A7`–`A10` |
| 10 | Use the whole thing in English | dates rendered by the client are pinned to `en-GB`; the native `datetime-local` controls still follow the browser locale, so the editor shows `11/29/2026 03:38 PM` while the text around it reads `29 Nov 2026, 01:14`. That inconsistency is recorded, not hidden. |

## 2. What changed since the last round

| Area | Change | Why |
|---|---|---|
| Client | Vue 3 client delivered: sign-in, vote with countdown, results, administration | the API alone is not a demonstrable system |
| Capability | account provisioning added (`POST /api/admin/users`) | the round-2 report said accounts could not be created |
| Rule | `canAcceptVotes` now routes through `timeRemaining` | the claim that one function feeds both the countdown and the decision is now literally true |
| Presentation | dates pinned to `en-GB` in the client helpers | every screenshot rendered Chinese dates on this machine; the report is English-only |
| Reuse | `datetime.js` carried over from the first implementation, only the phase names changed | component-level reuse, as the evolution chapter claims |

## 3. What is **not** working

| Not working | Effect on the round | Planned for |
|---|---|---|
| No UX documentation | the interface exists but is undocumented, so its choices are assertions rather than principles | round 4 |
| No module or interface documentation | a marker reading only the documents cannot follow the design | round 4 |
| No software specification document for the rebuilt system | the requirements chapter exists, but the formal specification does not | round 4 |
| No use case model for the rebuilt system | the diagram in `report/src/figures/` still shows the **first** implementation's actors | round 4 |
| Phone identity is simulated | the demo transports never send a real text; no identity proofing | accepted limitation, to be stated |
| Live counts are not protected against an administrator's own key holder | the ciphertext is decryptable by whoever holds `APP_KEY` | accepted trade-off, pending the customer's decision |

## 4. Numbers, verified

| Fact | Value | How verified |
|---|---|---|
| Automated tests in `app/server` | 62 passing | `node --test` |
| Browser screenshots produced by the walkthrough | 9 | `node scripts/ui-check.js` |
| Client build size | ~95 kB (34.85 kB gzip) | `vite build` |

## 5. Decisions the Group Leader must make

1. **The ballot linkability trade-off.** A deterministic per-form voter hash lets whoever holds the
   key and the database link a ballot to its voter. The alternative — a random salt per ballot —
   removes linkability but also removes the database-level duplicate guard.
2. Whether the two countdown defaults (count to opening, then to closing; window editable while
   live but never so as to stop voting) are acceptable as implemented.

## 6. Third-party review findings

*(to be entered by the Other Group Leader)*

## 6a. Evidence defect found and repaired

The first run of the browser walkthrough produced `06`, `07` and `08` from essentially the same
screen: `07` was **byte-identical** to `06`, and `08` differed only in the scrollbar column. The
walkthrough never changed the window and never read the live count, so rows 6 and 7 above cited
evidence that did not exist.

Found by the UX review, which hashed the images and pixel-diffed them. The walkthrough now edits the
closing time, asserts that the value actually changed, and scrolls the live-count section into view
before capturing; the three screenshots are now distinct, and the audit trail in `08` records the
window edit that `07` performed. This paragraph stays in the report on purpose: a round report that
suppresses its own failed evidence is worth nothing.

## 7. Requested verdict

- [ ] Accept — the round may close and the next one start
- [ ] Reject — return to the design group with the reasons in §3 and §6
