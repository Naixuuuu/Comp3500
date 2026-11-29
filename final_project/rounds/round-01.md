# Round 1 — customer requirements

**Date:** 30 November 2026
**Customer:** the human student (requirements and verdicts are theirs)
**Project Manager:** `lead`
**Status:** awaiting customer evaluation

---

## 1. What the customer asked for (verbatim)

> 这个 vote system 的 user requirement：
> 1. 可以创建多个投票表单
> 2. 每个表单都可以为选项投票
> 3. 选票需要记录
> 4. 需要有管理员登陆界面 允许管理员对表单进行 CRUD 操作
> 5. 表单需要有倒计时功能
> 6. 同一个用户不可以投两次（可以验证手机号等）
> 7. 界面尽可能保持简洁

Restated in English, without adding anything the customer did not say:

| # | Requirement |
|---|---|
| **CR-1** | The system can hold **several ballot forms** (more than one election at a time). |
| **CR-2** | Each form presents **options**, and a voter chooses one. |
| **CR-3** | Every ballot **is recorded** (persisted, not just counted in memory). |
| **CR-4** | There is an **administrator login**, and the administrator can **create, read, update and delete** forms. |
| **CR-5** | A form shows a **countdown** (a live timer, not only a date). |
| **CR-6** | The same user **cannot vote twice**; identity may be checked by **phone number** or similar. |
| **CR-7** | The interface should be **as simple as possible**. |

These are the customer's requirements. They **replace the invented user stories** that the
customer analyst drafted in `team/user-stories.md`; that file stays only as background and is
marked as superseded below.

---

## 2. Gap analysis against the system as it stands

The system in `project_election/` was built before these requirements were stated. Measured
against the customer's own words:

| Req | Verdict | Evidence | What is missing |
|---|---|---|---|
| **CR-1** multiple forms | **Met** | `POST /api/admin/elections`; the list endpoint returns every election; the ballot screen shows several chips | — |
| **CR-2** options per form | **Met** | `candidates` table per election; radio selection; `POST /api/elections/:id/vote` | — |
| **CR-3** ballots recorded | **Met** | `ballots` table, AES-256-GCM ciphertext, receipt code, audit entry (T6, T8) | — |
| **CR-4** admin login + CRUD | **Met** | role `admin`; `AdminView.vue` creates, reads, edits and deletes elections and candidates (T16–T25) | — |
| **CR-5** countdown | **NOT MET** | the ballot shows the opening/closing **date-times** and a static hint ("in 6 days") — there is no ticking timer | a live countdown component, and behaviour when it reaches zero |
| **CR-6** one vote per user | **Partly met** | the rule is enforced atomically: `voter_roll` + the unique index `(election_id, voter_hash)`; T7a/T7b | **identity check by phone** does not exist. There is no phone field; the OTP is returned in the API response and printed on screen. Identity is a seeded voter ID. |
| **CR-7** simple interface | **Needs judgement** | five tabs (Ballot, Receipt, Results, Admin, Audit log), a flash banner, a window panel, stat cards | the customer must say what "simple" means; candidate simplifications are listed in §4 |

**Summary: 4 met, 1 not met (CR-5), 1 partly met (CR-6), 1 to be judged (CR-7).**

---

## 3. Decisions the customer must make

Each of these changes what gets built, so they are the customer's call, not the team's.

| # | Question | Options | Team's recommendation |
|---|---|---|---|
| **D-1** | Countdown target | (a) counts down to **opening** before it opens, then to **closing** while open · (b) one fixed target only | **(a)** — one component, both phases, and it matches what a voter needs at each moment |
| **D-2** | What happens at zero | (a) the screen re-checks with the server and disables voting · (b) only display, server decides anyway | **(a) and (b)**: the server is already authoritative; the client must not let someone click a stale button |
| **D-3** | Phone identity (CR-6) | (a) add a **phone number** to each user, send the OTP to it (simulated in the demo, code shown on screen and logged) · (b) keep the voter ID, document phone as future work | **(a)** — the customer explicitly asked for phone verification, and the demo can simulate delivery honestly |
| **D-4** | What "simple" means (CR-7) | (a) collapse to three screens: **Vote**, **Admin**, **Results**; move the audit log into Admin and merge the receipt into the vote result · (b) keep five tabs | **(a)** |
| **D-5** | Live partial counts | the audit established that auditors can read a running count, which contradicts D4 ("publishable only as a complete count for a closed session") | **restrict results to closed elections for every role**; an administrator who needs live turnout can read it from the Admin screen, which shows counts, not per-candidate votes |

---

## 4. What was produced this round

| Item | File | Note |
|---|---|---|
| This record | `final_project/rounds/round-01.md` | requirements, gap analysis, decisions |
| Simplified process explainer | `final_project/SIMPLE-How-We-Work.pdf` | one page, replaces the earlier two-page version |
| Team charter | `final_project/TEAM.md` | unchanged from the version built earlier this round |
| Customer analyst draft | `final_project/team/user-stories.md` | **superseded** by CR-1…CR-7 for requirement purposes; retained because its acceptance criteria are still useful evidence tests |
| Evidence review | `final_project/review/increment-01.md` | factual evidence per story; its verdicts are recommendations only |

## 5. Deliberately **not** built this round

No code was changed in this round. The requirements arrived after the implementation, so the
honest thing is to record the gap first and let the customer decide the five questions above
before touching the code.

## 6. Verdict required

The customer is asked to answer **D-1 … D-5** and to state whether this round is
**ACCEPTED** (the gap analysis is right, proceed to build) or **REJECTED** (with reasons).

On acceptance, Round 2 will deliver CR-5 (countdown), CR-6 (phone identity), CR-7
(simplified interface) and the D-5 correction, each with tests.
