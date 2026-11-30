# Log — `dv-impl`, implementer, development group

Append-only. One entry per working session, in the format of `../README.md`.

---

## 2026-11-30 — server implementation for the first increment

**Scope of this increment.** The browser client is a later increment: `docs/06-ux-design.md` is
being written by `dg-ux` and does not exist yet. This round therefore builds the server, its
module and interface documentation, and a runnable command. No `src/web` client, no HTML and no
client framework is written, guessed or scaffolded.

**Read before writing code.** `process/prompts/dv-impl.md`, `docs/04-architecture.md`,
`docs/05-data-model.md`, `docs/02-specification.md`, `docs/03-use-cases.md`,
`decisions/ADR-1.md` … `ADR-12.md`, `docs/09b-test-constraints.md`, `process/01-journal.md`
entries 005–009, `process/00-charter.md` §6, and the glossary.

**Engine probes run before choosing the store use (recorded commands, not claims).**

1. `node:sqlite` is present in the delivered runtime (Node 24.20.0) and `WITHOUT ROWID` tables
   reject `SELECT rowid` with `no such column: rowid`; this is what makes the "no implicit
   sequence on a recorded ballot or a who-voted record" property of `docs/09b-test-constraints.md`
   C-8 checkable rather than a promise.
2. A second connection to the same store file, opened while another transaction is paused after
   its reads, gets `errcode 517` (`SQLITE_BUSY_SNAPSHOT`) at its first write when WAL journaling
   is on, so the transaction-retry rule of ADR-2 resolves the race through the unique constraint.
   Probed with two `DatabaseSync` connections, `BEGIN`, reads, then writes in both orders.
3. Read-only `DatabaseSync(path, { readOnly: true })` reads a WAL store while the writer is
   connected, which is the direct inspection path C-8 requires.

**Design decisions made at implementation level (not design changes).**

- **Zero runtime dependencies.** The brief permits at most one (`express`); none is needed —
  `node:http` covers the routing surface and keeps the deliverable install-free. Recorded in
  `docs/07-modules.md`.
- **Store: `node:sqlite` in WAL mode, one connection per operation.** A pausable transaction
  (C-11) needs two transactions open at once, which one `DatabaseSync` connection cannot hold. WAL
  also means a reader does not block the first released writer, which is what makes the chosen
  release order in TST-7 produce the outcome the test expects.
- **`recorded_ballot` and `ballot_right` are `WITHOUT ROWID`.** An ordinary SQLite table carries
  an implicit monotonically increasing `rowid`, which is exactly the cast-order sequence value
  that AC-36.2 forbids. The primary keys are the natural keys the data model fixes. All eight
  record types are `WITHOUT ROWID` so no stored record carries an implicit ordinal.
- **Insert-only records are enforced by `BEFORE UPDATE`/`BEFORE DELETE` triggers** that
  `RAISE(ABORT)` — the "mechanism is the implementation's choice" requirement of data model §3.3,
  §3.4 and §3.8.
- **The store is always a file.** `docs/09b-test-constraints.md` C-8 requires direct read-only
  inspection of the same engine and file, and C-11 needs concurrent connections. SQLite's
  `:memory:` database is private to one connection, so the "fresh store per test" arrangement is
  provided as a unique temporary file (C-10 explicitly allows a temporary file). A true
  `:memory:` mode is therefore not offered; this is recorded as a deviation and escalated in the
  session report.

**Design points the documents do not settle, and the interpretation taken (also in
`docs/07-modules.md` and `docs/08-api.md` where they are observable).**

- **Completing voter sign-in with no started sign-in in the session.** The 16-code register has
  no code for it. The code presented cannot match any generated code, so the operation returns
  `wrong_sign_in_code`; no new code is invented.
- **Completing voter sign-in for an already completed sign-in.** Treated as already signed in
  (the `A1 — already signed in` shape of UC-1, applied to the voter flow). No refusal, no second
  sign-in created.
- **A ballot naming two references to the same option.** "More than one option" is read as more
  than one *distinct* option; `[a, a]` names option `a` and is accepted, `[a, b]` is
  `multiple_options`.
- **Re-issue with an unknown or non-re-issuable sign-in reference.** The specification defines no
  refusal code for it; the operation reports a documented transport-level input error
  (`input_error`, status 404), no state changes. The ordinary path is the recorded-failure list.
- **The admin's recorded-failure list exposes the opaque `sign_in_ref`** because the re-issue
  operation must be addressable. That reference is also the session reference the voter's cookie
  holds; the requirements place trust in the operator and exclude operational hardening, so this is
  recorded as an observation for `dg-design`/`ca` rather than changed.
- **The countdown value before opening, while open, and after closing.** `remaining_ms` is `null`
  before opening (FR-15: no countdown value), the positive remaining interval while open, and `0`
  from the closing instant (AC-16.3 and AC-16.4; ADR-3 makes that instant `closed`). The
  asymmetry is deliberate: FR-15 forbids a value before opening, C-16 forbids omitting the zero
  state at and after closing.
- **Masking rule.** Keep the last two characters of the stored text visible and replace every
  other character with `*`; a value shorter than five characters is fully masked. FR-33 leaves the
  shape of the mask to design.
- **`code_delivery_failed` is returned by the sign-in start operation** when the delivery port
  reports a failure; the started sign-in is still recorded with `delivery_state = failed` and its
  session cookie set, so the administrator can re-issue and the voter can complete with the new
  code. On completion a recorded delivery failure is reported first, before the code check, per
  the voter-sign-in precedence.
- **Re-issue delivering the new code is a success outcome with `delivery_state`.** The re-issue
  refusal register contains only `not_administrator`; a failed re-issued delivery is reported in
  the operation's outcome (`delivery_state: "failed"`) and in the audit trail, and the voter's
  completion reports `code_delivery_failed`.
- **The outbound text-message request shape** is the delivery team's choice under C-1. The chosen
  service interface is Twilio's documented Messages API (v2010-04-01); the request shape is
  documented in `docs/08-api.md` and the provider is confined to one adapter. The message body is
  a configuration template (`ELECTION_SMS_MESSAGE_TEMPLATE`, `{code}` placeholder) and is not
  hard-coded, because message wording belongs to `docs/06-ux-design.md`, which this round does not
  have. This is a design silence recorded for the next increment.

**Escalations to record in the final report (not blocking this increment).**

- `docs/09b-test-constraints.md` cites `docs/09-verification.md` as its companion; that file does
  not exist in the tree. It is `dv-verify`'s artefact and not mine to write; the constraint file
  is still usable (it is self-contained) but the cross-reference does not resolve.
- C-10's "the default integration store is in memory" is met only in the sense of a temporary
  file; a true in-memory store cannot satisfy C-11's concurrent paused transactions or C-8's file
  inspection. This is a limit of the engine, not a choice to weaken the arrangement.
- C-13 and C-14's rendered-interface items (display hooks, freezable client timer, UX message
  register) are client-side artefacts of the later increment. The server provides the
  machine-readable values they observe (`phase`, `remaining_ms`, counts, masked phone) and the
  API surface register in `docs/08-api.md`; the rendered-message register is `dg-ux`'s.
