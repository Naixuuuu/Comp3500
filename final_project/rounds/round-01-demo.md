# Round 1 — prototype report

**Round:** 1 · **Date:** 30 November 2026 · **Prepared by:** Project Manager
**For:** Group Leader · **Third-party review:** Other Group Leader (`peer-reviewer`)
**Verdict requested:** accept / reject
**Artefact type:** **evolutionary prototype** (the one round whose output is a prototype — see `TEAM.md` §3)

## 1. What is working

| # | Demonstrable now | Evidence |
|---|---|---|
| 1 | A working election system with two-step sign-in, ballot casting, results and an administration screen | `legacy/server` + `legacy/web`, 31 tests passing |
| 2 | The customer's seven requirements are written down and measured against that system | `rounds/round-01.md` |
| 3 | A one-page explanation of how the team works | `SIMPLE-How-We-Work.pdf` |

## 2. What changed since the last round

First round. There was no previous artefact.

## 3. What is **not** working

| Not working | Effect on the round | Planned for |
|---|---|---|
| A live countdown (CR-5) | the customer's fifth requirement is unmet; the screen shows dates and a static hint | round 2 |
| Phone-based identity (CR-6) | no phone number anywhere; the one-time code was returned in the API response | round 2 |
| Everything was built **before** the requirements were stated | the system answers questions the customer never asked | round 2 rewrite |

## 4. Numbers, verified

| Fact | Value | How verified |
|---|---|---|
| Automated tests in the first implementation | 31 passing | `node --test` in `legacy/server` |
| Tracked files in the repository | 63 at that point | `git ls-files` |

## 5. Decisions the Group Leader must make

The project manager has none. The round is blocked on the **customer**, who is being asked five
design questions (D-1…D-5 in `rounds/round-01.md`).

## 6. Third-party review findings

*(to be entered by the Other Group Leader)*

## 7. Requested verdict

- [ ] Accept — the round may close and the next one start
- [ ] Reject — return to the design group with the reasons in §3 and §6

---

## Appendix — why this one is a prototype and the next ones are not

This round's output was built to **find out what the problem was**, before the customer had said
what they wanted. When the requirements arrived it was replaced rather than extended, and only its
reusable parts were carried forward. That is the defining behaviour of a prototype: it is built to
be learned from, and it may be thrown away.

Rounds 2 and 3 produce increments — slices of the system that will be **delivered**, not explored.
