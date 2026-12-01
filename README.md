# Election System — COMP 3500SEF group project

A web-based voting system: an administrator creates voting forms with options and a time window, voters sign in with a
phone number and a code, each account may cast **one ballot per form**, the live count is the administrator's to see
while a form is open, and the final count is any signed-in account's to see once it has closed.

Built as a Node.js + Express server with a plain browser client, and developed with a **deliberate
software-engineering process** by a team of human group members and AI agents. The repository is also the evidence base
for a research paper on whether that discipline pays off in AI-collaborative development, compared with handing the same
requirements to a single agent in one request.

**Current version: `v0.5.0-beta.1` — the round-1 prototype.** Feature complete and frozen for review. See
[`VERSIONS.md`](VERSIONS.md) for why it is not `1.0.0`.

> **What "prototype" means here.** This is the first end-to-end deliverable of the current cycle: a person can sign in,
> vote and see the result. It is **evolutionary rather than throwaway** — subsequent increments build on this baseline
> and the code is not discarded — but it is a **prototype** in the plain sense that it is the first thing anyone can
> actually use, and it is expected to change in response to what the customer and the reviewers say about it. The tag
> `prototype-1` marks exactly this commit, so the claim "this was the prototype" can be checked against the code.

---

## Quick start

**You need [Node.js](https://nodejs.org/) 24 or newer.** The server uses Node's built-in SQLite (`node:sqlite`), which
is why the requirement is 24 and not 18 or 20. **One command, `npm start`, does everything:** it builds the browser
client (Vue 3, bundled by Vite) and then serves the built client and the API from one process. The framework and the
build tool are **dev dependencies**; the built client is static files and Express remains the only runtime dependency.
No database server and no global tooling are required.

Check your version first:

```sh
node --version     # must be v24.0.0 or newer
```

### 1. Install the dependencies

```sh
cd src/server
npm install
```

There is exactly one runtime dependency: Express. Vue, Vite and the Vue plugin are development dependencies used only
to build the browser client.

### 2. Create the administrator account — once per store

```sh
ELECTION_ADMINISTRATOR_SECRET='choose-your-own-secret' npm run provision-administrator
```

This writes a single administrator identity into the store, with the secret stored only as a salted verifier. Run it
**once**; running it again replaces the identity. There is no interface for creating an administrator, by design.

> **Windows PowerShell:** `npm.ps1` may be blocked by the execution policy. Either use `npm.cmd` instead of `npm`, or
> run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` in the shell first. The same applies to the
> environment-variable syntax — in PowerShell:
> ```powershell
> $env:ELECTION_ADMINISTRATOR_SECRET='choose-your-own-secret'; npm.cmd run provision-administrator
> ```

### 3. Start it

```sh
npm start
```

You should see:

```
election server v0.6.0-beta.5 listening on http://127.0.0.1:3000
browser client: http://127.0.0.1:3000/
api: http://127.0.0.1:3000/api/voting-forms
store: …\data\election.sqlite
delivery: settings; views: settings
delivery settings: stored in the store; edit them on the Delivery settings screen (S12).
no text-message provider is configured: the sign-in code is 000000 and is shown on the sign-in screen.
```

`npm start` runs a `prestart` step that builds the client first; the output is the static client the server serves.

### 4. Open it

**<http://127.0.0.1:3000/>** — the client and the API are served on the same address by the same process.

The store starts empty. To try the whole thing in a couple of minutes:

1. sign in as administrator using the secret from step 2;
2. create a voting form with two or three options and a window that includes now;
3. **or** create your own account from **No account? Create your account** on the voter sign-in screen
   (the public self-registration route),
   then sign in with it (a voter does not need an administrator to create the account);
4. sign in as that voter (with no text-message provider configured the code is **000000**, shown on the screen; the code step states that no provider is set and carries the administrator instruction to configure it in Delivery settings);
5. cast a ballot, then try to cast a second one and watch it be refused.

> **One session at a time.** The browser holds one session cookie, so signing in as a voter replaces the administrator's
> sign-in and vice versa. That is deliberate, and the screens say so.

### Configuration

All configuration other than the delivery settings is environment variables. The defaults run a local prototype with no setup. **The delivery settings are stored in the application and edited by the administrator on the Delivery settings screen (S12), not from the environment.**

| Variable | Default | Meaning |
|---|---|---|
| `ELECTION_PORT` | `3000` | Listener port. `0` picks a free port and prints it. |
| `ELECTION_HOST` | `127.0.0.1` | Listener host. |
| `ELECTION_STORE_PATH` | `data/election.sqlite` | The one SQLite file. Created on first start. |
| `ELECTION_ADMINISTRATOR_SECRET` | — | Used only by `provision-administrator`. |
| `ELECTION_SMS_MESSAGE_TEMPLATE` | `Your sign-in code: {code}` | Optional message text used when a provider is configured. |
| `ELECTION_SMS_ENDPOINT` | `https://api.twilio.com` | The text-message service endpoint used when a provider is configured. |
| `ELECTION_LEGACY_CALLING_CODE` | — | Only for opening a store written before the country-code selector: the calling code given to legacy national numbers during the one-time phone migration. A store that cannot be migrated refuses to start and is left unchanged. |

**A secret is now stored in the application's database.** The text-message provider's account identifier, **auth token** and sender are stored in the one SQLite file (`delivery_settings`) so the administrator can edit them on the Delivery settings screen (S12). The interface never returns the token and masks the account identifier, but **the token is data at rest in the same file as the ballots**: anyone who obtains the database file obtains the credential. This is accepted limitation **T-19**, decided in `decisions/ADR-013.md`, and the release build must move the token out of the store or encrypt it. The administrator secret itself is still never stored in plaintext — only its salted verifier is.

**With no provider configured the sign-in code is `000000` and is shown on the sign-in screen**, with the plain statement "No text-message provider is set, so the code is 000000." and the red administrator instruction to set the text-message API in Delivery settings. The earlier third-party warning remains removed (`CR-D22`). When a provider is configured the code is random, sent by text message, and not shown.

---

## Running the tests

From the **repository root** (not from `src/server`):

```sh
node --test
```

From `src/server`, `npm test` runs the same suite. The verification record (`docs/09-verification.md`) names the
current count and state; this README does not restate it.

---

## Running the contract checks

Two checks exist because a signed contract requires evidence, not assertions. Both are also part of the test suite and
can be run directly:

```sh
node tests/checks/check-a-boundary.mjs                    # TST-38 Check A — the structural boundary
node --test tests/checks/tst-37-platform.test.js          # TST-37       — the platform / Express evidence
node --test tests/checks/tst-38-check-b.test.js           # TST-38 Check B — the behavioural boundary
```

### The evidence that they can fail

A check that has never been observed to fail is not evidence. Five deliberate violations are injected into a copy of the
build, each is caught, and each is recorded:

```sh
node tests/checks/record-negative-runs.mjs
```

It writes into `tests/checks/negative-runs/`: pass → injected violation fails with its real output → restored pass.

### Reproducing the screenshots

```sh
node tests/browser/capture-screens.mjs        # 16 screenshots + manifest
node tests/browser/measure-a11y.mjs           # the 33-check accessibility measurement
```

Both start the delivered server themselves and drive the delivered client in a real Chromium browser.

---

## What is in the repository

```
src/server/        the server — eight parts, nineteen operations, eleven tables
src/client/        the browser client — Vue 3, bundled by Vite; `npm start` builds it into `src/client/dist/`
tests/             unit, acceptance, boundary checks, browser measurements
docs/              the engineering documents
decisions/         12 architecture decision records, each with a rejected alternative
contract/          the specification negotiation and the contract terms
process/           the process itself: charter, journal, prompts, logs, round reports
process/review/    review material and the screenshot evidence packs
```

### What every document is for

[`DOCUMENTS.md`](DOCUMENTS.md) lists the whole repository's paperwork — every file, **what it is for**, who it is
for, and what state it is in — with a ten-minute reading path for a new reviewer. A printable copy is at
[`docs/Document-Index.pdf`](docs/Document-Index.pdf).

### The documents, in reading order

| Document | What it is |
|---|---|
| [`BRIEF.md`](BRIEF.md) | the course requirements this submission answers |
| [`docs/01-requirements.md`](docs/01-requirements.md) | the requirements of record — 14, frozen |
| [`docs/02-specification.md`](docs/02-specification.md) | 36 functional requirements, 73 acceptance criteria, 5 non-functional, 5 constraints |
| [`docs/03-use-cases.md`](docs/03-use-cases.md) | 13 use cases |
| [`docs/04-architecture.md`](docs/04-architecture.md) | the settled architecture and the permitted import edges |
| [`docs/05-data-model.md`](docs/05-data-model.md) | the eight records and what is deliberately not stored |
| [`docs/08-api.md`](docs/08-api.md) | the nineteen operations, their shapes and their refusal codes |
| [`docs/10-ux-design.md`](docs/10-ux-design.md) | the ten screens and the accessibility measurement |
| [`docs/09-verification.md`](docs/09-verification.md) | what was verified, how, and with what evidence |
| [`process/rounds/`](process/rounds/) | the round reports handed to the Group Leader |
| [`process/01-journal.md`](process/01-journal.md) | the running record, including the mistakes |

---

## The team and the process, drawn

![The organisation: who decides what](process/Organisation-Chart.png)

The team is not a formality in this project: **it decides who is allowed to answer which question.** Two tiers, and the
boundary between them is the whole design.

- **The group** — real people: the Group Leader, the Customer (who states the requirements and judges each round), and
  the Other Group Members, who take on the third-party review role.
- **The delivery team** — agents: a technical assistant on the customer's side, a project manager, a design group and a
  development group.

Four rules the chart exists to enforce, in order of how much they matter:

1. **The Group Leader never deals with the Project Manager** — one accountable interface, everything passes through the
   Customer.
2. **The reviewers are the group's own members** — the authors of the work are the agents, so an agent reviewing them
   would not be independent. The *role* is third-party, not the person.
3. **The technical assistant sits on the customer's side** — if the same side both proposes a technology and approves it,
   the approval is worth nothing.
4. **Only people accept a round** — an agent that both produces and approves its own work has not been checked.

| File | What it is |
|---|---|
| [`process/Organisation-Chart.pdf`](process/Organisation-Chart.pdf) | the full chart, A3 landscape, for printing or a slide |
| [`process/How-We-Build-It.pdf`](process/How-We-Build-It.pdf) | four pages: **the round** · **who does what** · **what a round has to produce** · **why the design phase iterates three times** |

Both are generated by the scripts in [`process/build/`](process/build/) rather than drawn by hand, so they cannot drift
from the process they describe.

## Known limitations

Stated plainly, because a reader should not take the system to protect more than it does. The full list with its effect
on a person is in the round report, [`process/rounds/round-02.md`](process/rounds/round-02.md) §5.

- **The phone number is not verified.** The sign-in code proves the code was typed correctly, not that the number
  belongs to the voter. The interface says so where the code is entered.
- **There is no receipt.** After casting, the interface states that there is no confirmation number and no record the
  voter can use to check the ballot later.
- **There is no "you have already voted" state.** No operation exposes one, so the page cannot tell you; the
  `already_voted` refusal is the only truth.
- **One way to find a form** — the list, or typing the address. (Accessibility check A17 fails on this.)
- **No mobile layout**, no session expiry, and no general migration mechanism (the one additive
  migration is the `sign_in.ended_at` column added in operation 17's build).
- **Sign out exists (operation 17).** It ends the session on the server and clears the cookie; the
  header shows it beside the signed-in state text. The "no sign-out" statement is gone.
- **The session survives a refresh (operation 18, `GET /api/session`).** The client reads the
  caller's own session on load and restores the signed-in header and memory, so a reload no longer
  shows Sign in over a live cookie. Anonymous is a successful answer; the operation has no refusal
  code, so there are **nineteen operations and seventeen refusal codes**. The voter answer now carries
  the account's own name, which the header shows (visually truncated when long).
- **Registration proves the phone first (operations 19 then 14).** S11 collects name and phone, sends
  a code, then creates the account only when the code is verified; the pending registration is
  single-use and has no time expiry, the same rule as a started sign-in.
- **When no text-message provider is active, the code step carries the plain `000000` statement and a
  red administrator instruction** to set the text-message API in Delivery settings. The third-party
  warning remains removed (`CR-D22`); the administrator tone is an attention colour, not the delete
  red or an error style.
- **A fresh store starts with one demo voting form** (`Demo: Student Union Election (sample data)`),
  seeded once and never re-created after deletion. It is demo content, not election data.
- **The remembered choice is this browser's, not a record.** After a cast, S2 says "In this
  browser, you chose: …" directly under the heading; it is `localStorage`, keyed by form, never sent
  to the server and never in the audit log. It survives a refresh and a closed form. Another device
  shows nothing, and clearing site data loses it.
- **A closed form shows a per-option result**, with a text percentage and count (and an aria-hidden
  bar); the whole percentages sum to 100 and the leading row is accented. No new operation.
- **Text messages are simulated until release**; no real handset has received a code.
- Two limitations were put to the Customer as named conditions and **accepted**: `T-2` (the stored records cannot be
  joined, but raw database-file internals could still reveal same-transaction grouping) and `T-17` (`FR-22`, a closed
  form cannot be reopened, holds only while the release clock is monotonic). Each has a reversal condition in
  [`decisions/ADR-004.md`](decisions/ADR-004.md) and [`decisions/ADR-008.md`](decisions/ADR-008.md).
- **The interface is not pretty.** It is plain, high contrast and keyboard-usable. The design specified structure and
  measured accessibility, not visual polish.

---

## Why the repository looks like this

The process artefacts are tracked alongside the code on purpose. A paper that claims "we followed a process" has to be
able to show the process: the prompts that were issued, the logs the agents kept, the decisions recorded **before** the
code was written, and the numbers taken while it was being built rather than reconstructed afterwards.

Requirements come from the customer (a member of the group) and are formalised by their own technical assistant, who is
independent of the delivery side. The design group turns each requirement into a design and, for every decision that
matters, records **the alternatives it rejected and a checkable condition for revisiting it** — a single option, but
never an unexamined one. The development group implements against the accepted design and writes tests alongside. A
quality gate closes each round: the project manager checks the artefacts, the customer accepts or rejects, and the
group's other members perform a third-party review. Every round's inputs, outputs, defects and decisions are recorded as
they happen.

### Not this repository's job

The paper's control condition — the same requirements handed to one agent in a single request — is run **last**, on a
separate branch, so that it cannot contaminate the process record of the main build. See
[`process/04-control-experiment.md`](process/04-control-experiment.md).
