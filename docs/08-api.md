# 08 — API

| | |
|---|---|
| Document | A7 — the interface reference: every delivered operation, its authentication, its request and success shapes, and every refusal it can return |
| Version | 1.0 |
| Status | **Delivered with the server and client increments.** This is the concrete interface the tests are written from (C-18) and the register the interface audit checks (C-14). The browser client is delivered in `src/web/` and served by the same process (§5). |
| Prepared by | `dv-impl`, implementer, development group |
| Prepared for | `dv-verify` (construct every request the acceptance criteria describe), `dg-ux` (the client's interface boundary), `pm` and the reviewers (the A7 gate check) |
| Input | `docs/04-architecture.md` §2.7 (what may cross), §5 (the command surface), §8 (refusal codes and precedence); `docs/05-data-model.md`; `docs/02-specification.md` §3.0; `docs/03-use-cases.md`; `docs/09b-test-constraints.md` C-3 … C-5, C-13, C-14, C-17, C-18, C-20; `decisions/ADR-4.md` (the delivery boundary), `ADR-7.md` (the sign-in reference in a cookie) |
| Date | 30 November 2026 |

---

## 1. Scope and what this document is

This is the complete delivered HTTP surface of the server: sixteen operations, one per capability
the design fixes (`docs/04-architecture.md` §5.1) — the last being the sign-in-state read of
ADR-13/ADR-14 — plus the outbound text-message request the release delivery adapter produces, plus
the browser client the same process serves (§5). It states, for every operation, the method and
path, the authentication and audience, the request body with types, a success response with an
example, and **every refusal code**, with its HTTP status and the condition that triggers it.

It is not the UX design. The server returns facts and stable refusal codes; every sentence a person
reads is the client's, from the message table `docs/06-ux-design.md` will define. The codes here are
the contract between the two.

**Two rules that govern the whole surface.**

1. **The client is not trusted.** Every decision — sign-in, role, phase, option ownership, the
   single-ballot rule, the count audience — is made on the server. The only identity a request
   presents is the opaque sign-in reference in a session cookie; no request may name an account or
   an administrator.
2. **What never crosses.** No full phone number; no account identifier in a ballot request or
   response; no ballot reference, nonce or receipt; no who-voted record, per-account count or voting
   timeline; no sign-in code at release; no test control of time, delivery or transactions
   (`docs/04-architecture.md` §2.7).

---

## 2. Conventions

### 2.1 Transport

- **Base URL:** `http://<host>:<port>` — the release command listens on the configured host and
  port. All paths below are absolute.
- **Encoding:** request and success bodies are JSON (`Content-Type: application/json`). A request
  with no body may send `{}` or nothing.
- **Encoding of text:** UTF-8.
- **Response caching:** every response carries `Cache-Control: no-store`.
- **Cookies:** the session cookie is `election_session`. It is `HttpOnly`, `SameSite=Lax`,
  `Path=/`, and has **no expiry**: it lasts as long as the browser session, because ADR-7 adds no
  sign-in expiry. It is set by the two sign-in operations and, on a recorded delivery failure, by
  the voter sign-in start operation (so the voter's browser can complete the sign-in after the
  administrator's re-issue). A request presents it with the standard `Cookie` header.
- **One sign-in per browser session.** The cookie holds one sign-in reference. Starting or
  completing a new sign-in replaces the previous one; the voter sign-in and administrator sign-in
  are separate operations with separate outcomes.

### 2.2 Value formats

| Kind | Wire form | Example |
|---|---|---|
| Instant | ISO-8601 UTC text with a literal `Z`, milliseconds optional | `"2026-12-01T09:00:00.000Z"` |
| Opaque reference (`form_ref`, `option_ref`, `sign_in_ref`) | 32 lower-case hexadecimal characters | `"3f8c…"` (16 random bytes) |
| Phase | `"not_open"` \| `"open"` \| `"closed"` | `"open"` |
| `remaining_ms` | integer ≥ 0 while open or closed, `null` before opening | `5400000`, `0`, `null` |
| `count` | integer ≥ 0 | `0` |
| `masked_phone` | the stored text with every character except the last two replaced by `*` when the stored text is at least six characters; a value shorter than six characters is fully masked | `"******78"` |
| `subject` | `"administrator"` \| `"account"` | `"account"` |
| `delivery_state` | `"delivered"` \| `"failed"` | `"delivered"` |

The masking rule is the domain's masked-phone value type; the full number never appears in a
request or response. The countdown value follows the design's phase rule: **no countdown value
before the opening time** (FR-15), the positive interval while open, and **zero from the closing
instant** (AC-16.3, AC-16.4 — the closing instant is already `closed`, and the interface must not
omit the zero state; C-16).

### 2.3 The refusal channel

Every refusal returns the specification's code **verbatim** in one field (C-4):

```json
{ "refusal": "form_closed" }
```

The HTTP status is a documented transport detail; the code is the contract. No success body contains
the `refusal` field, and no layer renames, abbreviates, upper-cases or composes a code. The statuses
are:

| Code | Status | Meaning (`docs/02-specification.md` §3.0) |
|---|---|---|
| `not_administrator` | 403 | The operation requires a completed administrator sign-in; the requester does not have one. |
| `wrong_credentials` | 401 | The administrator sign-in credentials were not valid. |
| `not_signed_in` | 401 | The operation requires a completed voter sign-in on an account; the requester does not have one. |
| `wrong_sign_in_code` | 401 | The presented sign-in code does not match the current code for that sign-in. |
| `code_delivery_failed` | 502 | The sign-in code could not be delivered; the failure is recorded and recoverable by re-issue. |
| `account_not_found` | 404 | No account corresponds to the identification presented. |
| `form_not_found` | 404 | The voting form referenced does not exist. |
| `form_not_open` | 409 | The opening time has not arrived. |
| `form_closed` | 409 | The closing time has arrived or passed. |
| `invalid_option` | 422 | The ballot names no option, or an option not belonging to the voting form. |
| `multiple_options` | 422 | The ballot names more than one option. |
| `already_voted` | 409 | The account has already cast an accepted ballot on that voting form, or lost a simultaneous attempt. |
| `form_has_ballots` | 409 | The voting form holds at least one recorded ballot and cannot be deleted. |
| `options_frozen` | 409 | The form has opened, so its options cannot be changed. |
| `phone_taken` | 409 | The phone number already belongs to another account. |
| `final_count_not_available` | 409 | The final count was requested before the closing time. |

Where an operation has more than one refusal condition, the order in which they are checked is the
precedence of `docs/02-specification.md` §3.0 and is stated in each operation's refusal list below.
One policy per operation returns the first applicable code (`docs/07-modules.md` §4.5).

### 2.4 Transport-level errors (not refusals)

Input the operation cannot interpret, and requests that address nothing, are reported with a
different field and are distinguishable from all sixteen codes (C-5, `docs/04-architecture.md`
§5.3):

```json
{ "transport_error": "malformed_request", "message": "the \"closes_at\" field must be an ISO-8601 UTC instant such as 2026-12-01T09:00:00.000Z" }
```

| `transport_error` kind | Status | Condition |
|---|---|---|
| `malformed_request` | 400 | The body is not JSON, is not a JSON object, a required field is missing or has the wrong type, or an instant is not the documented ISO-8601 UTC form. |
| `body_too_large` | 413 | The request body exceeds the server's limit (1 MiB). |
| `unknown_route` | 404 | No delivered operation is addressed by the method and path. |
| `method_not_allowed` | 405 | The path exists but not for this method. |
| `unknown_sign_in_ref` | 404 | A re-issue addressed a sign-in reference that does not exist or is not a started voter sign-in. The specification defines no refusal code for this condition (`docs/04-architecture.md` §8), so it is a transport-level input error, not a new code. |
| `system_fault` | 500 | An unexpected failure. The message is a fixed sentence; the diagnostic is logged server-side. A system fault is never returned where a refusal is specified. |

A transport-level error means **nothing was recorded or changed**.

### 2.5 Authentication and audience

The server resolves the requester from the `election_session` cookie only. No `Authorization`
header, request field or query parameter names an account or an administrator.

| Requester state | How it arises | What it can do |
|---|---|---|
| No sign-in / unknown reference | no cookie, or a reference whose sign-in no longer exists | public operations, and the sign-in operations |
| Started voter sign-in | sign-in started, code not yet presented | the sign-in completion; nothing that needs a completed sign-in |
| Completed voter-account sign-in | code presented correctly | ballot casting, final count, public operations |
| Completed administrator sign-in | administrator secret accepted | administrator-only operations, final count, public operations |

A started sign-in grants nothing (FR-25, invariant I-11): a ballot attempt with it is
`not_signed_in`. A completed administrator sign-in is **not** a voter sign-in: a ballot attempt with
it is `not_signed_in`. There is no sign-out operation (ADR-7).

---

## 3. Operation summary

| # | Operation | Method | Path | Audience | Success | Refusals |
|---|---|---|---|---|---|---|
| 1 | Sign in as administrator | `POST` | `/api/administrator/sign-in` | Anyone | 200 | `wrong_credentials` |
| 2 | Start voter sign-in | `POST` | `/api/voter/sign-in/start` | Anyone | 200 | `account_not_found`, `code_delivery_failed` |
| 3 | Complete voter sign-in | `POST` | `/api/voter/sign-in/complete` | A started voter sign-in (cookie) | 200 | `code_delivery_failed`, `wrong_sign_in_code` |
| 4 | List voting forms | `GET` | `/api/forms` | Anyone | 200 | — |
| 5 | Create a voting form | `POST` | `/api/forms` | Administrator | 201 | `not_administrator` |
| 6 | View a voting form | `GET` | `/api/forms/{form_ref}` | Anyone | 200 | `form_not_found` |
| 7 | Replace a form's options | `PUT` | `/api/forms/{form_ref}/options` | Administrator | 200 | `not_administrator`, `form_not_found`, `form_closed`, `options_frozen` |
| 8 | Change a form's closing time | `PUT` | `/api/forms/{form_ref}/closing-time` | Administrator | 200 | `not_administrator`, `form_not_found`, `form_closed` |
| 9 | Delete a voting form | `DELETE` | `/api/forms/{form_ref}` | Administrator | 200 | `not_administrator`, `form_not_found`, `form_has_ballots` |
| 10 | Cast a ballot | `POST` | `/api/forms/{form_ref}/ballots` | Completed voter sign-in | 201 | `not_signed_in`, `form_not_found`, `form_not_open`, `form_closed`, `invalid_option`, `multiple_options`, `already_voted` |
| 11 | View the live count | `GET` | `/api/forms/{form_ref}/live-count` | Administrator | 200 | `not_administrator`, `form_not_found` |
| 12 | View the final count | `GET` | `/api/forms/{form_ref}/final-count` | Any completed sign-in | 200 | `not_signed_in`, `form_not_found`, `final_count_not_available` |
| 13 | Create a voter account | `POST` | `/api/accounts` | Administrator | 201 | `not_administrator`, `phone_taken` |
| 14 | List recorded delivery failures | `GET` | `/api/failed-sign-ins` | Administrator | 200 | `not_administrator` |
| 15 | Re-issue a sign-in code | `POST` | `/api/failed-sign-ins/{sign_in_ref}/reissue` | Administrator | 200 | `not_administrator`; transport `unknown_sign_in_ref` |
| 16 | Read the caller's own sign-in state | `GET` | `/api/sign-in-state` | Anyone; returns only the caller's own state | 200 | — (an unsigned request is a success shape reporting the unsigned state) |

Where a refusal list is written in precedence order, that order is the behaviour: only the first
applicable code is returned. Operation 16 is the navigation plumbing of ADR-13/ADR-14, not a
requirement-level capability; it changes nothing and accepts no parameter.

---

## 4. The operations

### 4.1 Sign in as administrator

**`POST /api/administrator/sign-in`** — FR-8, UC-1. Audience: anyone.

Request body:

| Field | Type | Required | Meaning |
|---|---|---|---|
| `secret` | string, non-empty | yes | The administrator secret provisioned out of band. |

```json
{ "secret": "the-provisioned-administrator-secret" }
```

Success — **200**, and a `Set-Cookie: election_session=<sign_in_ref>; Path=/; HttpOnly; SameSite=Lax`:

```json
{ "signed_in": true, "subject": "administrator" }
```

Refusals:
- `wrong_credentials` (401) — the secret does not match the provisioned verifier. No sign-in is
  created and no administrator entitlement is granted.

Transport: `malformed_request` when `secret` is missing or not a non-empty string.

### 4.2 Start voter sign-in

**`POST /api/voter/sign-in/start`** — FR-23, FR-33, UC-8. Audience: anyone.

Request body:

| Field | Type | Required | Meaning |
|---|---|---|---|
| `phone_number` | string, non-empty | yes | The phone number exactly as it is stored on the account (ADR-6: exact text, no trimming, no normalisation). |

```json
{ "phone_number": "+852 1234 5678" }
```

Success — **200**, and a `Set-Cookie` of the started sign-in reference:

```json
{
  "signed_in": false,
  "subject": "account",
  "masked_phone": "************78",
  "sign_in_code": "482913"
}
```

| Field | Meaning |
|---|---|
| `signed_in` | Always `false` at this step: the sign-in is not completed. |
| `subject` | Always `"account"`. |
| `masked_phone` | The account's phone number, masked (FR-33). |
| `sign_in_code` | **Present only when the simulated delivery adapter is bound** (FR-23: the code is shown on screen until release). At release the field is absent, because the release adapter does not return the code (FR-26). The voter's client renders it in the simulated composition and never at release. |

Refusals:
- `account_not_found` (404) — no account has that exact stored phone number. No sign-in code is
  generated and no session cookie is set (AC-23.3).
- `code_delivery_failed` (502) — the delivery port reported a failure. The failure is recorded in
  the audit trail (AC-27.1) and the started sign-in is recorded with the failed delivery outcome, so
  the administrator can re-issue it; **the session cookie is still set**, so the voter's browser is
  the one that can complete the sign-in with the re-issued code.

Transport: `malformed_request` when `phone_number` is missing or not a non-empty string.

### 4.3 Complete voter sign-in

**`POST /api/voter/sign-in/complete`** — FR-24, FR-33, UC-8. Audience: the session's started voter
sign-in (the cookie set by 4.2).

Request body:

| Field | Type | Required | Meaning |
|---|---|---|---|
| `code` | string, non-empty | yes | The sign-in code the voter received. |

```json
{ "code": "482913" }
```

Success — **200**:

```json
{ "signed_in": true, "subject": "account" }
```

The sign-in is completed and the account counts as signed in for the operations that require it
(FR-24). The presented code is consumed: the same code cannot complete a different sign-in, and a
code replaced by a re-issue no longer matches (ADR-7).

Refusals, in precedence order:
- `code_delivery_failed` (502) — the current sign-in has a recorded delivery failure, so no code was
  delivered to check. The failure is reported before the code check (FR-27, AC-27.1); the sign-in is
  not completed.
- `wrong_sign_in_code` (401) — the presented code does not match the current code for this sign-in,
  or the request carries no started voter sign-in at all (no code exists for it). The sign-in is not
  completed and the code is not consumed, so a correct code may still be presented (ADR-7).

A request whose sign-in is already completed returns success: there is no second step to perform
(the voter flow's form of UC-1 A1). This is an interpretation of the design documents, recorded in
`docs/07-modules.md`.

Transport: `malformed_request` when `code` is missing or not a non-empty string.

### 4.4 List voting forms

**`GET /api/forms`** — the selection route UC-3 step 1 and UC-9 step 1 assume
(`docs/04-architecture.md` §5.3). Audience: anyone; no sign-in is required.

Success — **200**:

```json
{
  "forms": [
    {
      "form_ref": "3f8c2a…",
      "name": "Best project award",
      "opens_at": "2026-12-01T09:00:00.000Z",
      "closes_at": "2026-12-01T17:00:00.000Z",
      "phase": "not_open"
    }
  ]
}
```

The list exposes the name, the two fixed instants and the phase — nothing beyond what FR-1, FR-9 and
FR-15 already allow. It carries no countdown value and no count; those are the form view and the two
count operations. There are no refusals; the order of the entries is not part of the contract.

### 4.5 Create a voting form

**`POST /api/forms`** — FR-9, UC-2. Audience: completed administrator sign-in.

Request body:

| Field | Type | Required | Meaning |
|---|---|---|---|
| `name` | string, non-empty | yes | The voting form's name. |
| `opens_at` | instant | yes | The opening time (ADR-3: a creation-time property; no operation changes it). |
| `closes_at` | instant | yes | The closing time. Any instant is accepted; the design invents no closing-time rule (gap G-6). |

```json
{
  "name": "Best project award",
  "opens_at": "2026-12-01T09:00:00.000Z",
  "closes_at": "2026-12-01T17:00:00.000Z"
}
```

Success — **201**:

```json
{
  "form": {
    "form_ref": "3f8c2a…",
    "name": "Best project award",
    "opens_at": "2026-12-01T09:00:00.000Z",
    "closes_at": "2026-12-01T17:00:00.000Z",
    "phase": "not_open",
    "remaining_ms": null,
    "options": []
  }
}
```

The form is created with no options (a zero-option form is permitted — gap G-7); the option set is
set through 4.7.

Refusals:
- `not_administrator` (403) — no completed administrator sign-in.

Transport: `malformed_request` for a missing/blank `name` or an instant that is not the documented
form.

### 4.6 View a voting form

**`GET /api/forms/{form_ref}`** — FR-2, FR-15, FR-16, UC-9. Audience: anyone; **no sign-in gate**
(C-15: the requirements do not restrict viewing).

Success — **200**:

```json
{
  "form": {
    "form_ref": "3f8c2a…",
    "name": "Best project award",
    "opens_at": "2026-12-01T09:00:00.000Z",
    "closes_at": "2026-12-01T17:00:00.000Z",
    "phase": "open",
    "remaining_ms": 5400000,
    "options": [
      { "option_ref": "a1b2c3…", "label": "Option one", "position": 0 },
      { "option_ref": "d4e5f6…", "label": "Option two", "position": 1 }
    ]
  }
}
```

`phase` and `remaining_ms` follow the phase rule: before opening the phase is `not_open` and
`remaining_ms` is `null` (no countdown value, FR-15); while open it is the positive remaining
interval sampled at the response (FR-16); at and after the closing instant the phase is `closed` and
`remaining_ms` is `0` (AC-16.3, AC-16.4). Options are returned with their presentation order. There is
no live count and no final count in this response; counts are separate operations (FR-29, FR-30).

Refusals:
- `form_not_found` (404) — no voting form has that reference.

### 4.7 Replace a voting form's options

**`PUT /api/forms/{form_ref}/options`** — FR-10, FR-11, FR-12, UC-4. Audience: completed
administrator sign-in.

Request body:

| Field | Type | Required | Meaning |
|---|---|---|---|
| `options` | array of `{ "label": string }` | yes | The complete new option set, in presentation order. It replaces the old set as a whole. An empty array is permitted (a zero-option form). |

```json
{ "options": [ { "label": "Option one" }, { "label": "Option two" } ] }
```

Success — **200**, with the form view (as in 4.6) showing the new option set and its new
`option_ref`s. Positions are assigned from the array order; labels need not be unique (gap G-11).

Refusals, in precedence order:
- `not_administrator` (403) — no completed administrator sign-in.
- `form_not_found` (404) — no voting form has that reference.
- `form_closed` (409) — the closing instant has arrived or passed; no change is allowed after
  closing (FR-12, FR-22).
- `options_frozen` (409) — the form has opened and has not closed; the options froze at the opening
  instant (FR-11).

Transport: `malformed_request` when `options` is not an array of objects with non-empty strings.

### 4.8 Change a voting form's closing time

**`PUT /api/forms/{form_ref}/closing-time`** — FR-20, FR-12, FR-22, UC-5. Audience: completed
administrator sign-in.

Request body:

| Field | Type | Required | Meaning |
|---|---|---|---|
| `closes_at` | instant | yes | The new closing time. Any instant is accepted — a time in the past closes the form immediately, and a time at or before the opening time yields a form that never opens; the design invents no refusal for these values (gap G-6). |

```json
{ "closes_at": "2026-12-01T18:00:00.000Z" }
```

Success — **200**, with the form view (as in 4.6) showing the changed closing time and the phase
computed from the same sampled instant used for the decision. The countdown and the instant at which
ballots stop being accepted both follow the changed value (FR-20).

Refusals, in precedence order:
- `not_administrator` (403) — no completed administrator sign-in.
- `form_not_found` (404) — no voting form has that reference.
- `form_closed` (409) — the closing instant has arrived or passed; the change is refused, which is
  what makes a closed voting form impossible to reopen (FR-22, AC-22.1).

`options_frozen` does not apply to this operation: changing the closing time is allowed while the
form is open.

Transport: `malformed_request` for an instant that is not the documented form.

### 4.9 Delete a voting form

**`DELETE /api/forms/{form_ref}`** — FR-13, FR-7, UC-6. Audience: completed administrator sign-in.
No request body.

Success — **200**:

```json
{ "deleted": true }
```

The form no longer exists; a later view returns `form_not_found`. Its options are removed with it;
no other voting form or recorded ballot changes. An open or closed form that holds **no recorded
ballots** may be deleted — the requirements protect only recorded ballots (FR-13 notes, ADR-10).

Refusals, in precedence order:
- `not_administrator` (403) — no completed administrator sign-in.
- `form_not_found` (404) — no voting form has that reference.
- `form_has_ballots` (409) — the form holds at least one recorded ballot; the deletion is refused and
  every record remains. A recorded ballot makes its form permanently undeletable (ADR-10).

A cast that races the deletion ends in one of the two outcomes FR-7 allows: the cast is recorded and
the deletion is refused `form_has_ballots`, or the deletion succeeds and the cast is refused
`form_not_found`. In neither outcome is an accepted ballot lost.

### 4.10 Cast a ballot

**`POST /api/forms/{form_ref}/ballots`** — FR-3, FR-4, FR-25, FR-17, FR-18, FR-19, FR-21, UC-10.
Audience: completed voter sign-in on an account. No account identifier is sent: the account comes only
from the sign-in reference in the cookie.

Request body:

| Field | Type | Required | Meaning |
|---|---|---|---|
| `option_refs` | array of strings | no; default `[]` | The option or options the ballot names. A well-formed array may name zero, one or more references; the server decides the refusal. A repeated reference to the same option names one option. |

```json
{ "option_refs": ["a1b2c3…"] }
```

A ballot naming no option (`{}` or `{ "option_refs": [] }`) reaches the operation and is refused
`invalid_option` (AC-4.3, C-5); a ballot naming two options is refused `multiple_options`
(AC-4.2).

Success — **201**:

```json
{ "recorded": true }
```

The recorded ballot is committed. The response is the confirmation fact only: it carries **no ballot
reference, no nonce and no receipt**, because a usable reference would be a value the voter could
pair with a ballot later (ADR-1; the requirements require no receipt, §6.4 of the specification).
The client renders the confirmation sentence from the UX message table.

Refusals, in the specification's precedence order:
1. `not_signed_in` (401) — the requester has no completed voter sign-in on an account. A started but
   incomplete sign-in and an administrator sign-in both produce this code (FR-25, AC-25.1,
   AC-25.2).
2. `form_not_found` (404) — no voting form has that reference.
3. `form_not_open` (409) — the sampled instant is before the opening time (FR-17).
4. `form_closed` (409) — the sampled instant is at or after the closing time, without any
   administrator action (FR-21, AC-21.1, AC-21.2). For a form whose closing time is at or before its
   opening time, `form_not_open` applies before the opening instant and `form_closed` from the
   closing instant.
5. `invalid_option` (422) — the ballot names no option, or any named option does not belong to that
   voting form (including an option of another form and a reference that does not exist) (FR-4,
   AC-4.1, AC-4.3).
6. `multiple_options` (422) — after the ownership check, the ballot names more than one distinct
   option (FR-4, AC-4.2).
7. `already_voted` (409) — the account has already cast an accepted ballot on that voting form. This
   is also the outcome for every attempt that loses a simultaneous race: exactly one ballot is
   recorded and every other attempt receives this code (FR-18, FR-19, AC-19.1, AC-19.2).

A refused ballot records nothing and changes no count.

### 4.11 View the live count

**`GET /api/forms/{form_ref}/live-count`** — FR-29, FR-5, UC-11. Audience: completed administrator
sign-in.

Success — **200**, while the form is open:

```json
{
  "form_ref": "3f8c2a…",
  "phase": "open",
  "count_available": true,
  "counts": [
    { "option_ref": "a1b2c3…", "label": "Option one", "count": 4 },
    { "option_ref": "d4e5f6…", "label": "Option two", "count": 0 }
  ]
}
```

The count is the per-option number of recorded ballots, computed at read time (ADR-11). Every option
of the form appears, in presentation order; an option with no ballots appears with `0`.

When the form is not open — before opening or after closing — the operation succeeds and reports that
no live count is available, because the requirements define no refusal for that state (the design's
answer to gap G-9, UC-11 A1):

```json
{ "form_ref": "3f8c2a…", "phase": "closed", "count_available": false, "counts": null }
```

Refusals:
- `not_administrator` (403) — the requester is not a completed administrator sign-in. A signed-in
  voter and an unauthenticated requester both receive this code (AC-29.2, AC-29.3).
- `form_not_found` (404) — no voting form has that reference.

### 4.12 View the final count

**`GET /api/forms/{form_ref}/final-count`** — FR-30, FR-5, UC-12. Audience: any completed sign-in —
voter account or administrator.

Success — **200**:

```json
{
  "form_ref": "3f8c2a…",
  "phase": "closed",
  "counts": [
    { "option_ref": "a1b2c3…", "label": "Option one", "count": 4 },
    { "option_ref": "d4e5f6…", "label": "Option two", "count": 1 }
  ]
}
```

The final count is the same per-option aggregate as the live count, from the recorded ballots
(ADR-11), available from the closing instant. It is not a stored value: it is recomputed and cannot
disagree with the ballots.

Refusals, in precedence order:
- `not_signed_in` (401) — no completed sign-in (account or administrator) (AC-30.3).
- `form_not_found` (404) — no voting form has that reference.
- `final_count_not_available` (409) — the form has not closed yet (AC-30.4); the closing instant
  itself already counts as closed.

### 4.13 Create a voter account

**`POST /api/accounts`** — FR-31, FR-32, FR-33, UC-7. Audience: completed administrator sign-in.

Request body:

| Field | Type | Required | Meaning |
|---|---|---|---|
| `name` | string, non-empty | yes | The voter's name. Names need not be unique (gap G-11). |
| `phone_number` | string, non-empty | yes | The account's one phone number, stored as the exact text supplied. There is no format rule and no normalisation (ADR-6, gap G-11). |

```json
{ "name": "Voter One", "phone_number": "+852 1234 5678" }
```

Success — **201**:

```json
{ "account": { "name": "Voter One", "masked_phone": "************78" } }
```

The response carries the masked phone number only; the full number never leaves the account and
delivery paths (FR-33). The generated account reference is not returned: no delivered operation takes
one, and a ballot request must never carry one (ADR-1).

Refusals, in precedence order:
- `not_administrator` (403) — no completed administrator sign-in. A voter with a completed sign-in
  and an unauthenticated requester both receive this code (AC-31.4).
- `phone_taken` (409) — another account already holds that exact phone number (AC-31.2). No account
  is created and the existing account is unchanged.

Transport: `malformed_request` when `name` or `phone_number` is missing or not a non-empty string.

### 4.14 List recorded delivery failures

**`GET /api/failed-sign-ins`** — FR-27, UC-13 step 1. Audience: completed administrator sign-in.

Success — **200**:

```json
{
  "failed_sign_ins": [
    {
      "sign_in_ref": "9a8b7c…",
      "account_name": "Voter One",
      "masked_phone": "************78"
    }
  ]
}
```

The list is built from started voter sign-ins whose most recent delivery failed, joined to the
account for the name and the masked phone number (data model §3.7). It is how the administrator
identifies the sign-in to re-issue (the use case leaves the identification to design). The sign-in
code is never shown — not now and not after a re-issue.

Refusals:
- `not_administrator` (403) — no completed administrator sign-in.

### 4.15 Re-issue a sign-in code

**`POST /api/failed-sign-ins/{sign_in_ref}/reissue`** — FR-27, UC-13. Audience: completed
administrator sign-in. No request body is required.

Success — **200**:

```json
{ "sign_in_ref": "9a8b7c…", "delivery_state": "delivered" }
```

A new sign-in code is generated for the account's phone number, handed to the configured delivery
route and recorded in the audit trail (AC-27.2). The previous code stops matching (ADR-7), so the
voter completes sign-in by presenting the new code. The operation's outcome reports the delivery
result:

| `delivery_state` | Meaning |
|---|---|
| `delivered` | The configured delivery route accepted the message; the voter can complete sign-in with the new code. |
| `failed` | The re-issued delivery also failed. The failure is recorded in the audit trail, the voter's completion reports `code_delivery_failed`, and the administrator may re-issue again (UC-13 A1). |

The response contains no sign-in code: the code is delivered by the configured route and is never
shown to the administrator (data model §3.7).

Refusals:
- `not_administrator` (403) — no completed administrator sign-in. No new code is generated.

Transport: `unknown_sign_in_ref` (404) — the reference does not exist or is not a started voter
sign-in. The specification fixes no refusal code for this condition, so it is not one of the sixteen
(architecture §8); no state changes.

### 4.16 Read the caller's own sign-in state

**`GET /api/sign-in-state`** — ADR-13, ADR-14; navigation plumbing for the client design (D-15; P-1,
P-11, P-12, P-14; S1-E4/E5, S2-E7/E9, S3). Audience: anyone; it returns **only the caller's own
state**, resolved from the `election_session` cookie. It accepts no query parameter, no request body
and no subject reference: another person's cookie can only report that cookie's own state. It changes
nothing and has no refusal codes.

**The response has two composition-dependent shapes.** The `pending_code` member exists **only when
the simulated delivery route is bound** (ADR-14); the release shape has no such member and the
release composition has no value, no member and no binding that could produce one.

**Simulated composition shape** (the `ELECTION_DELIVERY_ROUTE=simulated` route: the development and
pre-release composition):

```json
{
  "administrator": { "signed_in": false },
  "voter": {
    "state": "started",
    "masked_phone": "**********01",
    "delivery_state": "delivered"
  },
  "delivery_mode": "simulated",
  "pending_code": "482913"
}
```

**Release composition shape** (`ELECTION_DELIVERY_ROUTE=release` — no `pending_code` member):

```json
{
  "administrator": { "signed_in": false },
  "voter": {
    "state": "completed",
    "masked_phone": "**********01",
    "delivery_state": null
  },
  "delivery_mode": "release"
}
```

| Member | Meaning and rules |
|---|---|
| `administrator.signed_in` | Whether this browser's cookie resolves to a completed administrator sign-in. |
| `voter.state` | `"none"` (no voter sign-in), `"started"` (a code was generated, not yet presented) or `"completed"` (the correct code was presented). A `started` sign-in does not make the voter statement true for any other operation (FR-25). |
| `voter.masked_phone` | The masked phone number of the account concerned (FR-33; the full number never crosses). `null` when there is no voter sign-in. |
| `voter.delivery_state` | `"delivered"` or `"failed"` for the current sign-in code while the voter sign-in is `started`; `null` otherwise. |
| `delivery_mode` | `"simulated"` or `"release"` — the delivery route in force, so the client renders the honest copy after a reload. |
| `pending_code` | **Simulated composition only.** The current pending simulated sign-in code for the caller's own `started` voter sign-in, or `null` when no code is pending. Supplied by the simulated delivery adapter's transient memory (ADR-14), never stored, never returned for a completed sign-in, never returned to an administrator, and non-existent in the release shape. |

The read never returns the sign-in reference, an account reference, a ballot value or nonce, a count,
a full phone number, or any fact about another subject (architecture §2.7; invariants I-16 and I-17).
The shape is selected by the composition: the release shape is the default when no simulated
pending-code provider is bound, so a caller that does not decide gets the safe shape. The release
configuration check reports which shape is in force as `pendingCode: "none"` or
`pendingCode: "simulated"` (`node src/main.js --check-bindings`; C-19).

---

## 5. The served browser client

The same server process serves the browser client (`src/web/`), so one command runs the whole system.
Requests under `/api/` go to the sixteen operations above; every other GET is a static client file,
and an extensionless path is a client route for which the shell (`index.html`) is served so a deep
link such as `/forms/{form_ref}` works after a reload. The client renders the ten page templates of
`docs/06-ux-design.md` §2.1 from these operations; every decision remains on the server.

| Path | Served | Purpose |
|---|---|---|
| `/` | client shell; client route S1 | Voting forms list. |
| `/forms/{form_ref}` | client shell; client route S2 | Voting form view, ballot and counts. |
| `/sign-in` | client shell; client route S3 | Voter sign-in. |
| `/administrator/sign-in` | client shell; client route S4 | Administrator sign-in. |
| `/administrator/forms/new` | client shell; client route S5 | Create a voting form. |
| `/administrator/forms/{form_ref}/manage` | client shell; client route S6 | Manage a voting form. |
| `/administrator/forms/{form_ref}/delete` | client shell; client route S7 | Delete confirmation. |
| `/administrator/accounts/new` | client shell; client route S8 | Create a voter account. |
| `/administrator/delivery-failures` | client shell; client route S9 | Recorded delivery failures. |
| `/assets/boot.js` | generated | The boot binding: the client timer source (C-13 item 5). The release composition serves `{"timer":{"mode":"real"}}`; a test composition may serve a frozen timer so a browser script can observe the countdown at the render instant. This is a composition binding, not a customer control. |
| `/assets/app.js`, `/assets/pages-*.js`, `/assets/*.js`, `/assets/styles.css` | static | The client modules and stylesheet. |

**Machine-readable observation hooks (C-13, C-16).** The elements that show the values the
interface-evidenced criteria read carry documented `data-observation` attributes; the hooks observe
the same values the interface renders (no hidden test elements), and the release and test
compositions serve the same markup.

| Hook | Where | Attributes / text |
|---|---|---|
| Phase | S2 (also S6/S7) | `data-observation="phase"` with `data-phase` = `not_open` \| `open` \| `closed`. |
| Countdown | S2, open phase only | `data-observation="countdown"`, `data-served-remaining-ms` (the interval the server supplied for this render), `data-displayed-seconds` (the currently displayed value in whole seconds), `data-render-granularity-ms="1000"`; the element's text is the rendered `HH:MM:SS` / `D days, HH:MM:SS`. There is no countdown element before opening or after closing (FR-15, UX §4.1). |
| Counts | S2 live-count and final-count regions | `data-observation="counts"` on the table (`data-count-kind` = `live` \| `final`); each row `data-observation="count"` with `data-option-ref` and `data-count`, and the option label and number as text. |
| Masked phone | session bar, S2 review, S3, S8 success, S9 list | `data-observation="masked-phone"`; the element's text is the rendered masked value from the application (`*`-masked, last two characters visible; the design's bullet glyph is a typographic rendering of the same mask). |
| Pending simulated code | S3, simulated composition only | `data-observation="pending-code"`; text is the code from the sign-in-state read. Absent in the release composition. |
| Client timer configuration | every page | `window.__ELECTION_CLIENT_OBSERVATION__ = { timerMode, renderGranularityMs }`; `renderGranularityMs` is 1000. |

**Documented display contract.** Countdown display granularity is **one second** and the refresh
cadence is **1,000 ms** (`docs/06-ux-design.md` §4.1; FR-16 AC-16.1's "equals" holds at that
granularity). At the closing instant a page that was open shows `00:00:00` for at least one tick and
then performs one re-request of the same form view; the closed state itself carries no countdown
value (UX §4.1). Fixed times render as `D MMM YYYY, HH:MM:SS (Zone)` in the viewer's zone, with the
stored instant as ISO text behind the scenes. The client is dependency-free ES modules; the complete
message register is `src/web/assets/messages.js` (`docs/07-modules.md` §11).

**Routing and HTTP status.** The client is a browser application, not server-rendered pages: the
shell is served with 200 for every client route and the client renders S10 in place when a form
reference does not exist. `docs/06-ux-design.md` was written with server-rendered page statuses in a
few places (S10 "served with HTTP 404", S5/S7 "HTTP 303"); those are the one point where the UX
design assumes a page-rendering server that ADR-13's alternative A3 rejected. The delivered
architecture is the JSON server plus a browser client, so the status of the shell is not the status
of the object. This is recorded as a UX/architecture divergence for `ca`/`dg-ux`
(`docs/07-modules.md` §11.1).

---

## 6. The outbound text-message delivery request (release)

The release delivery adapter produces this request. The service is chosen by the delivery team under
constraint C-1; the chosen service interface is Twilio's documented Messages API (v2010-04-01). The
adapter confines the request shape to one module (`docs/07-modules.md` §6.5), and the offline
contract check (AC-26.2, TST-26) compares the captured request with this documented shape. Until
release the release adapter is not bound: the simulated adapter is used and this request is never
produced (FR-23, journal entry 005).

| Part | Value |
|---|---|
| Method | `POST` |
| URL | `{endpoint}/2010-04-01/Accounts/{accountSid}/Messages.json`, where `endpoint` defaults to `https://api.twilio.com` |
| `Authorization` | `Basic base64(accountSid:authToken)` |
| `Content-Type` | `application/x-www-form-urlencoded` |
| `Accept` | `application/json` |
| Body field `To` | The account's stored phone number — the delivery target (AC-23.2) |
| Body field `From` | The configured sending number |
| Body field `Body` | The configured message template with `{code}` replaced by the sign-in code |

Successful delivery is a 2xx response; any other status or a transport error is a delivery failure,
which the application reports (`code_delivery_failed`), records in the audit trail and lets the
administrator re-issue (FR-27). The adapter never returns the code to the interface (FR-26), and at
release the audit trail records no code value (FR-26, FR-28).

Configuration (environment) for the release route: `ELECTION_DELIVERY_ROUTE=release`,
`ELECTION_SMS_ACCOUNT_SID`, `ELECTION_SMS_AUTH_TOKEN`, `ELECTION_SMS_FROM`,
`ELECTION_SMS_MESSAGE_TEMPLATE` (with a `{code}` placeholder) and optionally
`ELECTION_SMS_ENDPOINT`. No secret has a default in source; a release run with a missing variable
fails at startup. The message wording is configuration because it belongs to the UX design, which
this increment does not have.

---

## 7. Deliberately absent operations

There is no route for any of these, and their absence is the design (`docs/04-architecture.md` §5.2,
ES-6, C-20):

| Absent | Why |
|---|---|
| Reading or setting the clock; forcing a delivery outcome; pausing or ordering a transaction; reading the store | Test arrangements are composition bindings, never interface capabilities (ADR-12, ES-6). A verifier that finds one has found a defect. |
| Signing out; session expiry; lockout; rate limiting | Not required; ADR-7 adds no timer and no sign-out. |
| Reading another subject's sign-in state, or a pending code for a sign-in the caller does not hold | The sign-in-state read (operation 16) is scoped to the caller's own cookie and accepts no subject input (ADR-13, ADR-14); another subject's state would be a scoping defect, not a capability. |
| A per-account "this account has already cast a ballot" state, even for the caller's own account | New customer-visible capability, not required; the who-voted record stays the guard inside the cast operation and `already_voted` is the specified statement (architecture §5.2, ES-5). |
| A pre-delete "this voting form holds recorded ballots" read | Not required; the delete protection is the `form_has_ballots` refusal at the attempt (architecture §5.2, ES-3). |
| Viewing voter accounts, a who-voted list, or any per-account record | Not required, and a correlation surface (ADR-1). The only account-related reads are the exact-text sign-in lookup and the masked recorded-failure list (administrator). |
| Changing or deleting an account, or changing a phone number | No account lifecycle (out of scope). |
| Creating, changing or deleting the administrator identity through the interface | ADR-8: the one identity is provisioned out of band by `src/provision-administrator.js`. |
| Changing a voting form's opening time, name or any other detail | The specification defines exactly two change operations: options and closing time (FR-12). |
| Editing or deleting a recorded ballot; a receipt or a voter-verifiable record | Not required (`docs/02-specification.md` §6.4); a receipt is a reserved concept and a scope addition. |
| Any count other than per voting form and per option | ADR-11: another cut would be a correlation channel and is not required. |
| A per-account count, a count history or a voting timeline | ADR-1, ADR-11. |
| Any client-side control of the clock, the delivery outcome or the transaction, or any client-side read of the stored records | The client is a browser application over this surface; ES-6 and C-20 apply to it as they do to the server routes. |
| Data export, backup, monitoring, multi-tenancy, localisation | Confirmed out of scope (`docs/01-requirements.md` §4.3). |

---

## 8. Register completeness

C-14 requires the interface register to be finite and complete, and C-18 requires it to be precise
enough to construct every request. Both are checkable against the implementation:

- The route table is `src/server/src/web/routes.js`; it contains exactly the sixteen operations of
  §3, and `REFUSAL_STATUS` contains exactly the sixteen codes of §2.3.
- Every refusal any operation can return is listed in that operation's refusal list. A code that
  appears in a response but not in this document is a defect; a route that appears in the route
  table but not here is a defect; a route or message added later must be added here in the same
  change.
- The sign-in-state read has **two documented shapes** (§4.16), and which one is in force is
  reported by the release configuration check (`pendingCode: "none"` or `"simulated"`). A release
  response with a `pending_code` member is a defect.
- Every success field the acceptance criteria read — instants, phase, `remaining_ms`, counts, option
  identities, masked phone number, delivery state, sign-in state, pending code — is documented above.
- The client's observation hooks and its display granularity and refresh cadence are documented in
  §5 (C-13 items 1–5).

The client-side message register — every message the interface shows, each with a stable message
identifier, which AC-28.1 and AC-33.1 quantify over — is `src/web/assets/messages.js`
(`docs/07-modules.md` §11.2), transcribed from `docs/06-ux-design.md` §4.2 and §5. The UX document
names the messages by code but does not carry message identifiers; the client register adds them, and
that is recorded as a gap for `dg-ux` to fold into the design document at the audit round.
