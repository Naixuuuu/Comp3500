# Round 2 — prototype report

**Round:** 2 · **Date:** 30 November 2026 · **Prepared by:** Project Manager
**For:** Group Leader · **Third-party review:** Other Group Leader (`peer-reviewer`)
**Verdict requested:** accept / reject
**Artefact type:** **increment 1** of the deliverable (not a prototype — see `TEAM.md` §3)

## 1. What is working

| # | Demonstrable now | Evidence |
|---|---|---|
| 1 | Several ballot forms can exist, each with its own options | `POST /api/admin/forms`; seeded with two forms and five options |
| 2 | A ballot is recorded once per voter per form, enforced in one transaction | tests `C1`, `C2`, `C6` |
| 3 | Ballots are stored as ciphertext and carry no user id | test `C3`; the schema has no `user_id` column |
| 4 | An administrator can create, edit and delete forms and options | tests `D1`, `F1`–`F6` |
| 5 | The voting window is decided by a pure rule at an injected instant | 17 domain tests; exactly `closes_at` is already ended |
| 6 | A refused ballot is written to the audit trail with a reason code | test `C5` |
| 7 | One-time codes are stored as a keyed digest, never in clear | tests `A5`, `A6` |
| 8 | SMS goes through a documented provider contract with a test mode that spends no credit | 11 contract tests, offline |

## 2. What changed since the last round

| Area | Change | Why |
|---|---|---|
| Whole system | **replaced** by a rewrite in `app/`, from the customer's CR-1…CR-6 | the customer directed it; the first implementation predated the requirements |
| Structure | rules moved into `app/server/src/domain/` as pure functions | a boundary instant becomes a unit test instead of an HTTP accident |
| Countdown | window rule now pure, on an injected clock | CR-5 could not be implemented honestly on wall-clock-bound code |
| Results | published results restricted to closed forms **for every role** | D4 says a result is publishable only as a complete count |
| Refusals | audited after rollback | NF6 was unmet in round 1 |

## 3. What is **not** working

| Not working | Effect on the round | Planned for |
|---|---|---|
| No browser client at all | nothing can be demonstrated to a person; only the API works | round 3 |
| No account provisioning | accounts exist only from the seed; the report cannot claim the administrator creates them | round 3 |
| No UX documentation | the interface does not exist yet, so there is nothing to document | round 3 |
| No module or interface documentation | a marker cannot follow the design from the documents | round 4 |

## 4. Numbers, verified

| Fact | Value | How verified |
|---|---|---|
| Automated tests in `app/server` | 62 passing | `node --test` |
| Runtime dependencies of the server | 1 (`express`) | `app/server/package.json` |

## 5. Decisions the Group Leader must make

Two, both inherited from round 1 and still unanswered:

1. Does the countdown count to **opening** then to **closing** (current implementation), or only to
   one instant?
2. May an administrator change a window while a form is live? Current rule: yes, but never in a way
   that stops it accepting ballots, and every change is audited.

## 6. Third-party review findings

*(to be entered by the Other Group Leader)*

## 7. Requested verdict

- [ ] Accept — the round may close and the next one start
- [ ] Reject — return to the design group with the reasons in §3 and §6
