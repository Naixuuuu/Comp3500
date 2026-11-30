# 4 HTTP API Reference

This document is the interface reference for the server in `app/server`. It is copied from the routes and services: for every endpoint it gives the method, path, authentication and role, request body, successful response, and every error code the endpoint can return. Where this document and the code disagree, the code is right.

**Endpoint count.** Twenty-three endpoints: four under `/api/auth`, three under `/api/forms`, one under `/api/receipt`, one under `/api/results`, thirteen under `/api/admin`, and one under `/api/health`. The static client and the generic 404/error handling are described in §4.8; they are HTTP behaviour rather than endpoints of their own.

**Test identifiers.** Test identifiers are qualified by file, because the same letter and number occur in two test files (`C1` is both an API test and an SMS contract test). `api.test.js` IDs are used in this document; `sms.contract.test.js` tests the provider protocol, not these endpoints.

---

## 4.1 Conventions

**Transport.** The server is an Express 4 application (Node.js, ES modules) listening on `PORT` (default `3000`). It speaks plain HTTP; TLS is a deployment concern and is not configured in this project. Requests and responses are JSON except for the built client's static files. Request bodies are parsed by `express.json()` with Express's default body limit (not configured here), and only for requests that have a body.

**Same origin, no CORS.** The Express process serves both the API and, when `app/web/dist` has been built, the client, so every call from the client is same-origin. No CORS headers are emitted, no cookies are used, and there is no CSRF token because there is no ambient credential — the bearer token is held in memory by the client. In development the Vite server proxies `/api` to this server (`app/web/vite.config.js`).

**Authentication.** A session token is obtained from `POST /api/auth/verify` and sent on every authenticated request as:

```
Authorization: Bearer <token>
```

Tokens are opaque 64-character hex strings stored server-side in the `sessions` table, valid for 30 minutes from issue, and revoked by deleting the row (`POST /api/auth/logout`). There is no refresh token and no "remember me". A missing, unknown, or expired token produces `401 not_authenticated`; an expired token row is deleted when it is looked up.

**Roles.** An account's role is `voter` or `admin` (`users.role` constraint). Any authenticated user may use the voter-facing endpoints; only `admin` may use `/api/admin/**`. The administrator is not a separate login — it is a role on the same account.

**Status codes.** `200` for a successful read or update; `201` for creation (`POST` form, option, user and ballot); the error statuses below otherwise.

**Error body.** Every failure produced by the application has the shape:

```json
{ "error": "<stable_code>", "message": "<human-readable sentence>" }
```

The `error` field is stable and is what the client inspects; `message` is for a person. A request to an unknown path, or with an unsupported method on a known path, returns `404 {"error":"not_found","path":"<request path>"}`. A body that is not valid JSON returns `400 {"error":"bad_json"}`. Any other unexpected exception is logged by the server and returns `500 {"error":"internal_error"}` — without a message, so internals are not leaked.

**Path parameters.** All `:id` parameters are strings in the route and are converted with `Number(...)` where they are used as a number. A non-numeric id therefore looks like a missing row in most endpoints (`404 form_not_found`), but `POST /api/forms/:id/vote` reports it as `400 missing_fields` because the service validates the converted ids before the lookup.

**Trailing slashes.** Express's default strict routing is off, so `/api/forms/` and `/api/forms` reach the same route.

**No versioning, no pagination, no rate limiting, no idempotency keys.** The API has no `/v1` prefix, list endpoints return every row (forms, options, users), and nothing throttles repeated requests. `GET /api/admin/audit` is the only endpoint with a result limit (§4.6).

**Common to many endpoints.** In the tables below, these are listed only where they can actually occur, but they are defined once here:

| Status | `error` | When |
|---|---|---|
| 401 | `not_authenticated` | On a route marked *session* or *administrator*: no `Authorization` header, no `Bearer ` prefix, unknown token, or expired token. |
| 403 | `forbidden_role` | On a route marked *administrator*: the session is valid but the account's role is not `admin`. |
| 400 | `bad_json` | A `POST`/`PATCH` body that `express.json()` cannot parse. |
| 404 | `not_found` | Unknown path or unsupported method; body includes `path`. |
| 500 | `internal_error` | An unexpected exception, including a database constraint the service did not pre-check and an unknown `SMS_MODE` (see §4.2.1). |

### 4.1.1 Endpoint summary

| # | Method | Path | Auth | Purpose | Tested by |
|---|---|---|---|---|---|
| 1 | POST | `/api/auth/request-otp` | none | Start sign-in: password → SMS code | `api.test.js A1, A2, A5, A6` |
| 2 | POST | `/api/auth/verify` | none | Finish sign-in: code → session token | `api.test.js A3, A6, A7` |
| 3 | POST | `/api/auth/logout` | session | Revoke the current session | **none** |
| 4 | GET | `/api/auth/me` | session | The signed-in account | **none** |
| 5 | GET | `/api/forms` | session | List forms with phase and remaining time | `api.test.js B1, A4` |
| 6 | GET | `/api/forms/:id` | session | One form, its options, whether this user may vote | `api.test.js B2, C1, C6, D3, D4` |
| 7 | POST | `/api/forms/:id/vote` | session | Cast one ballot | `api.test.js C1, C2, C5, C6, D3, D4` |
| 8 | GET | `/api/receipt/:code` | **none (public by design)** | Confirm a ballot was recorded | `api.test.js C4` |
| 9 | GET | `/api/results/:id` | session | Published tally of a closed form | `api.test.js E1, E2, E4` |
| 10 | GET | `/api/admin/forms/:id` | administrator | Administrator's view of one form | **none** |
| 11 | POST | `/api/admin/forms` | administrator | Create a draft form | `api.test.js D1, C6, F5, F6, F8` |
| 12 | PATCH | `/api/admin/forms/:id` | administrator | Edit title, note or window | `api.test.js D2, F3, F8` |
| 13 | DELETE | `/api/admin/forms/:id` | administrator | Delete a form that holds no ballots | `api.test.js F4, F5` |
| 14 | POST | `/api/admin/forms/:id/options` | administrator | Add an option to a draft form | `api.test.js D1, C6, F2` |
| 15 | PATCH | `/api/admin/options/:id` | administrator | Edit an option of a draft form | **none** |
| 16 | DELETE | `/api/admin/options/:id` | administrator | Remove an option from a draft form | **none** |
| 17 | POST | `/api/admin/forms/:id/open` | administrator | Move the session `draft → open` | `api.test.js D1, D3, D4, C6, F6` |
| 18 | POST | `/api/admin/forms/:id/close` | administrator | Move the session `open → closed` | **none** |
| 19 | GET | `/api/admin/forms/:id/live` | administrator | Live per-option counts | `api.test.js E3` |
| 20 | GET | `/api/admin/users` | administrator | List accounts | **none** |
| 21 | POST | `/api/admin/users` | administrator | Provision an account | `api.test.js A7, A8, A9, A10` |
| 22 | GET | `/api/admin/audit` | administrator | Recent audit entries | `api.test.js C5` |
| 23 | GET | `/api/health` | none | Liveness probe | **none** |

Fifteen endpoints are covered by the automated suite; eight are not — they are marked **none** above and discussed in §4.9.

---

## 4.2 Authentication — `/api/auth`

### 4.2.1 `POST /api/auth/request-otp`

**Authentication:** none. **Role:** any.

**Request:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `username` | string | yes | The account's unique username |
| `password` | string | yes | The account password |

**Success `200`:**

```json
{
  "challengeId": "3f9c0a…64 hex characters",
  "sentTo": "+85291****01",
  "expiresAt": "2026-11-30T10:05:00.000Z",
  "devCode": "123456"
}
```

`challengeId` is the 64-hex challenge identifier; `sentTo` is the account's phone number **masked**; `expiresAt` is the challenge expiry (five minutes). `devCode` is present **only when `SMS_MODE=mock`** — it is the code the mock transport captured, shown so the demo and the browser script can complete a sign-in. With either real transport the field is absent.

**Errors:**

| Status | `error` | When |
|---|---|---|
| 400 | `missing_fields` | `username` or `password` missing or empty. |
| 401 | `invalid_credentials` | The username is unknown **or** the password is wrong — deliberately the same code and message, so the endpoint is not an account-enumeration oracle (the audit trail distinguishes them). |
| 403 | `account_locked` | `users.failed_attempts` has reached `OTP_MAX_ATTEMPTS` (five). The counter is reset by any successful password check and incremented by a wrong password or a wrong code. |
| 502 | `sms_failed` | The transport returned `ok:false` (provider error, out of quota, or a network failure wrapped by `sms/index.js`). The challenge row has already been written and is left in place. |
| 400 | `bad_json` | Malformed JSON body. |
| 500 | `internal_error` | e.g. `SMS_MODE` is not one of the three known modes; `sendMessage` throws a plain error and the request fails as unexpected. |

**Notes.** A successful password check resets the failure counter before the code is issued. The code is stored as a keyed HMAC-SHA-256 digest, never in clear. Every issued challenge writes an `auth.otp_sent` audit entry, including the masked destination and the transport mode (and the failure if there was one); an unknown username, a locked account and a bad password write `auth.unknown_user`, `auth.locked` and `auth.bad_password` respectively and do not reach the send.

**Tested by:** `api.test.js A1` (masked number, exactly one captured message, six-digit code), `A2` (identical 401 for unknown user and wrong password), `A5` (stored value is a keyed digest), `A6` (the flow still verifies). Every other API test uses it through `signIn`.

### 4.2.2 `POST /api/auth/verify`

**Authentication:** none. **Role:** any.

**Request:**

| Field | Type | Required |
|---|---|---|
| `challengeId` | string | yes |
| `code` | string | yes (six digits) |

**Success `200`:**

```json
{
  "token": "a1b2c3…64 hex characters",
  "user": { "username": "alice", "name": "Alice Chan", "role": "voter" }
}
```

**Errors:**

| Status | `error` | When |
|---|---|---|
| 400 | `missing_fields` | `challengeId` or `code` missing/empty. |
| 401 | `unknown_challenge` | No challenge row with that id. |
| 401 | `challenge_used` | The challenge was already consumed — including after a previous wrong code, which burns it. |
| 401 | `challenge_expired` | Past the five-minute expiry. |
| 401 | `invalid_otp` | The digest of the supplied code does not match. The challenge is burned and the failure counter incremented. |
| 400 | `bad_json` | Malformed JSON body. |
| 500 | `internal_error` | Unexpected (e.g. a session insert failure). |

**Notes.** On success the challenge is marked consumed and a session row inserted in one transaction; the token lifetime is 30 minutes. This step does **not** re-check the lockout counter — a correct code on a live challenge signs in even if wrong passwords have raised the counter, because the challenge could only exist if the password step succeeded. An `auth.signed_in` audit entry is written.

**Tested by:** `api.test.js A3` (a wrong code gives `invalid_otp`, and the challenge then gives `challenge_used`), `A6`, `A7`.

### 4.2.3 `POST /api/auth/logout`

**Authentication:** session token. **Role:** any.

**Request:** no body.

**Success `200`:**

```json
{ "ok": true }
```

**Errors:**

| Status | `error` | When |
|---|---|---|
| 401 | `not_authenticated` | No/unknown/expired token. |
| 500 | `internal_error` | Unexpected. |

**Notes.** The session row is deleted, so the token stops working immediately. Calling it twice fails the second time with `401` because the token no longer exists. An `auth.signed_out` audit entry is written quietly.

**Tested by:** **no automated test.** The browser script clicks "Sign out", but that is not part of the suite.

### 4.2.4 `GET /api/auth/me`

**Authentication:** session token. **Role:** any.

**Success `200`:**

```json
{
  "user": { "username": "alice", "name": "Alice Chan", "role": "voter", "phone": "+85291****01" }
}
```

The phone number is masked; this endpoint never returns the full number.

**Errors:**

| Status | `error` | When |
|---|---|---|
| 401 | `not_authenticated` | No/unknown/expired token. |
| 404 | `user_not_found` | The session resolved but the user row is gone — defensive; sessions cascade when a user is deleted, so this should be unreachable. |
| 500 | `internal_error` | Unexpected. |

**Tested by:** **no automated test.**

---

## 4.3 Forms — `/api/forms`

### 4.3.1 `GET /api/forms`

**Authentication:** session token. **Role:** any.

**Success `200`:** `{ "forms": FormView[] }`, where `FormView` is:

| Field | Type | Notes |
|---|---|---|
| `id` | number | |
| `title` | string | |
| `note` | string | may be empty |
| `status` | `'draft' \| 'open' \| 'closed'` | the administrative session |
| `opensAt` | ISO string | |
| `closesAt` | ISO string | |
| `phase` | `'not_started' \| 'open' \| 'ended'` | derived from the window; exactly `closes_at` is `ended` |
| `remainingMs` | number | milliseconds to the next boundary; `0` once ended |

Example element:

```json
{
  "id": 1,
  "title": "Student Union President 2027",
  "note": "One option per voter.",
  "status": "open",
  "opensAt": "2026-11-29T10:00:00.000Z",
  "closesAt": "2026-12-06T10:00:00.000Z",
  "phase": "open",
  "remainingMs": 518400000
}
```

**Errors:** 401 `not_authenticated`; 500 `internal_error`.

**Tested by:** `api.test.js B1` (every entry has a valid phase and a numeric `remainingMs`), `A4` (401).

### 4.3.2 `GET /api/forms/:id`

**Authentication:** session token. **Role:** any.

**Success `200`:** `FormView` plus:

| Field | Type | Notes |
|---|---|---|
| `options` | `OptionView[]` | `{ id, label, detail }`, ordered by id |
| `hasVoted` | boolean | this account's roll row has `voted_at` set |
| `canVote` | boolean | `true` only when `blockedBy` is `null` |
| `blockedBy` | `null \| 'not_eligible' \| 'form_not_open' \| 'voting_not_started' \| 'voting_ended' \| 'already_voted'` | the first reason in that precedence order: not on the roll, then the window/status refusal, then already voted |

Example:

```json
{
  "id": 1, "title": "Student Union President 2027", "note": "",
  "status": "open",
  "opensAt": "2026-11-29T10:00:00.000Z", "closesAt": "2026-12-06T10:00:00.000Z",
  "phase": "open", "remainingMs": 518400000,
  "options": [{ "id": 1, "label": "Chan Ka-yan", "detail": "Unity Slate" }],
  "hasVoted": false, "canVote": true, "blockedBy": null
}
```

**Errors:**

| Status | `error` | When |
|---|---|---|
| 401 | `not_authenticated` | No/unknown/expired token. |
| 404 | `form_not_found` | No form with that id (including a non-numeric id). |
| 403 | `not_eligible` | The signed-in username has no `users` row — defensive; unreachable in practice. |
| 500 | `internal_error` | Unexpected. |

**Notes.** The server decides `canVote`; the client never combines `status`, `phase` and `hasVoted` itself. `remainingMs` comes from the same rule that decides `canVote` (`timeRemaining` in `domain/window.js`), so the countdown and the ballot decision cannot disagree at the boundary.

**Tested by:** `api.test.js B2` (a seeded open form is votable, three options), `C1` (after voting: `hasVoted`, `canVote: false`, `blockedBy: 'already_voted'`), `D3` (`voting_ended`), `D4` (`voting_not_started`), `C6` (used to fetch the option ids).

### 4.3.3 `POST /api/forms/:id/vote`

**Authentication:** session token. **Role:** any (an administrator may vote if they are on the roll).

**Request:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `optionId` | number | yes | A numeric string is accepted (`Number()` is applied); the option must belong to the form |

**Success `201`:**

```json
{
  "receipt": "ABCDE-FGHJK",
  "castAt": "2026-11-30T10:00:00.000Z",
  "formTitle": "Student Union President 2027"
}
```

The receipt is ten characters from an alphabet without `I`, `O`, `0` or `1`, in `ABCDE-FGHJK` form, and is unique. `castAt` is the instant used for the ballot and the roll row.

**Errors:**

| Status | `error` | When |
|---|---|---|
| 400 | `missing_fields` | `formId` or `optionId` does not convert to an integer (e.g. a non-numeric `:id` or a missing `optionId`). Checked before the transaction. |
| 400 | `option_not_in_form` | The option does not belong to this form. |
| 401 | `not_authenticated` | No/unknown/expired token. |
| 403 | `not_eligible` | The session's user row is missing — defensive. |
| 404 | `form_not_found` | No form with that id. |
| 409 | `form_not_open` | The form's status is not `open` (draft or closed). |
| 409 | `voting_not_started` | Status is open but the clock is before `opens_at`. |
| 409 | `voting_ended` | Status is open but the clock is at or after `closes_at` (the countdown-zero rule). |
| 409 | `not_eligible` | The voter is not on this form's roll. |
| 409 | `already_voted` | This account's roll row for this form already has `voted_at`. |
| 400 | `bad_json` | Malformed JSON body. |
| 500 | `internal_error` | A database failure; a duplicate that somehow defeats both the check and the unique index would surface here rather than as a second ballot. |

**Notes.** The whole decision runs inside one `BEGIN IMMEDIATE` transaction: read the form, apply `canAcceptVotes`, read the voter and the roll, apply `checkEligibility`, read the options, apply `checkOption`, encrypt, insert the ballot, set `roll.voted_at`, write the `vote.accepted` audit entry. A refusal rolls the transaction back and is then recorded as a `vote.refused` audit entry with its reason code — after the rollback, so that the entry survives, and quietly, so that an audit failure never replaces the error the voter receives. The ballot row stores a per-form HMAC of the username and the ciphertext only; it has no `user_id` column. A second concurrent request is refused by the transaction and, independently, by the unique index on `(form_id, voter_hash)`.

**Tested by:** `api.test.js C1` (201, receipt format, right consumed), `C2` (second vote 409 `already_voted`), `C3` (ciphertext and no user id in the row), `C5` (refusal in the audit trail), `C6` (two simultaneous requests produce one acceptance and one 409), `D3`/`D4` (ended and not-started refusals).

---

## 4.4 Receipt — `/api/receipt`

### 4.4.1 `GET /api/receipt/:code`

**Authentication: none — deliberately.** This endpoint is unauthenticated so that a voter can confirm a ballot was recorded after their session has expired or after they sign in on another device. It returns only whether the code exists and which form it belongs to; it never returns the chosen option, the label, the voter hash or the voter. `:code` is trimmed and upper-cased before lookup.

**Success `200` (a recorded ballot):**

```json
{
  "recorded": true,
  "formTitle": "Student Union President 2027",
  "castAt": "2026-11-30T10:00:00.000Z"
}
```

**Success `200` (no such code):**

```json
{ "recorded": false }
```

**Errors:**

| Status | `error` | When |
|---|---|---|
| 500 | `internal_error` | Unexpected database failure. |

A well-formed request to this endpoint always returns 200, including for an unknown or malformed code — an unknown code is a normal answer, not an error.

**Notes.** There is no rate limiting on this endpoint. The code space is large enough that enumeration is impractical, and the only information an enumeration would confirm is that some receipt exists; the design accepts the unauthenticated surface because a receipt that cannot be checked after sign-out is worth little. This is the only intentionally public non-auth endpoint in the API.

**Tested by:** `api.test.js C4` (a real receipt returns `recorded: true` and no `optionId`/`label`; an unknown code returns `recorded: false`).

---

## 4.5 Results — `/api/results`

### 4.5.1 `GET /api/results/:id`

**Authentication:** session token. **Role:** any — but only for a **closed** form.

**Success `200`:**

```json
{
  "form": {
    "id": 2, "title": "Faculty Representative 2026", "status": "closed",
    "opensAt": "2026-11-16T10:00:00.000Z", "closesAt": "2026-11-23T10:00:00.000Z"
  },
  "rows": [
    { "optionId": 4, "label": "Tam Ho-yin", "votes": 2, "share": 66.7 },
    { "optionId": 5, "label": "Yip Man-ki", "votes": 1, "share": 33.3 }
  ],
  "totalCounted": 3,
  "ballotsRecorded": 3,
  "undecryptable": 0,
  "decryptFailures": 0,
  "votersOnRoll": 4,
  "votersVoted": 3,
  "turnoutPercent": 75,
  "invariantHolds": true
}
```

`rows` are ordered by votes descending, then by option id. `share` is a percentage to one decimal. `undecryptable` counts ballots whose authentication tag failed; `decryptFailures` counts decrypted choices naming an option that is not on the form. `invariantHolds` is `totalCounted + undecryptable + decryptFailures <= votersVoted`, computed on every read rather than trusted.

**Errors:**

| Status | `error` | When |
|---|---|---|
| 401 | `not_authenticated` | No/unknown/expired token. |
| 404 | `form_not_found` | No form with that id. |
| 403 | `results_not_published` | The form's status is not `closed`. This applies to **every** role, including administrators — live counts have their own administrator-only endpoint (§4.6.10). |
| 500 | `internal_error` | Unexpected. |

**Notes.** The read is audited as `results.viewed`. The closed-only rule is what makes the endpoint safe to show to a voter; it is the reason the administration screen has a separate live endpoint. A form is published at the moment its status changes to `closed`, not when its window passes — a form can be `open` past its window (the window rule refuses ballots, but results stay unpublished until the session is closed).

**Tested by:** `api.test.js E1` (voter refused while open), `E2` (administrator refused while open), `E4` (closed form publishes rows, totals add up, invariant holds).

---

## 4.6 Administration — `/api/admin`

Every endpoint in this section requires a valid session **and** the `admin` role. The guard is mounted on the router in `routes/admin.js`, so it cannot be omitted by a new route in that file. Every endpoint below can return the three route-level errors — `401 not_authenticated`, `403 forbidden_role`, and (for endpoints with a body) `400 bad_json`, `500 internal_error` — in addition to the endpoint-specific errors listed; those rows are not repeated in each table.

### 4.6.1 `GET /api/admin/forms/:id`

**Success `200`:** `AdminDetail` — `FormView` plus:

| Field | Type | Notes |
|---|---|---|
| `options` | `OptionView[]` | |
| `votersOnRoll` | number | roll rows for this form |
| `votersVoted` | number | roll rows with `voted_at` set |
| `ballots` | number | ballot rows for this form |
| `invariantHolds` | boolean | `ballots <= votersVoted`, computed on read |

**Endpoint-specific errors:** `404 form_not_found`.

**Notes.** This is the only endpoint that returns the administrator detail directly; the other administration endpoints return the same shape after a write. No automated test calls this route, although the service function it uses is exercised indirectly by every write endpoint's response.

**Tested by:** **no automated test.**

### 4.6.2 `POST /api/admin/forms`

**Request:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | string | yes | 3–120 characters after trimming |
| `note` | string | no | trimmed; may be empty |
| `opensAt` | ISO date-time string | yes | parsed by `Date.parse` |
| `closesAt` | ISO date-time string | yes | must be strictly after `opensAt` |

**Success `201`:** `AdminDetail` for the new form (status `draft`, no options yet).

**Endpoint-specific errors:**

| Status | `error` | When |
|---|---|---|
| 400 | `invalid_title` | Title missing, shorter than 3 or longer than 120 characters. Checked before the window. |
| 400 | `invalid_dates` | Either date missing or unparsable, or `closesAt <= opensAt`. |

**Notes.** Every existing account is enrolled on the new form's roll inside the same transaction, so the roll can be inspected before the session opens. The creation is audited as `form.created` with the number of accounts enrolled.

**Tested by:** `api.test.js D1` (created as draft), `C6`, `F5`, `F6`, `F8` (each creates a form), plus the invalid-date case indirectly through the service.

### 4.6.3 `PATCH /api/admin/forms/:id`

**Request:** any subset of the form fields:

| Field | Type | Notes |
|---|---|---|
| `title` | string | if omitted, the current title is kept |
| `note` | string | if omitted, the current note is kept |
| `opensAt` | ISO string | if omitted, the current value is kept |
| `closesAt` | ISO string | if omitted, the current value is kept |

**Success `200`:** `AdminDetail` for the edited form.

**Endpoint-specific errors:**

| Status | `error` | When |
|---|---|---|
| 400 | `invalid_title` | A supplied title fails the length rule. |
| 400 | `invalid_dates` | The resulting window is not strictly ordered (including when a `null` is supplied). |
| 404 | `form_not_found` | No form with that id. |
| 409 | `form_closed` | The form's status is `closed`: a published result must keep describing the question that was asked. |
| 409 | `window_would_stop_voting` | The form's status is `open` and the resulting window would not accept a ballot now — i.e. the new `opensAt` is in the future, or the new `closesAt` is not in the future. Ending a session is the open/close endpoints, not a window edit. |

**Notes.** The four fields are merged with the current values and written together; the audit entry `form.updated` names which of `title`, `note`, `window` changed (or `no change`). A draft form may have any strictly ordered window, including one in the past; the live-form guard applies only while `status` is `open`. Shortening an open form's window to a future instant is allowed.

**Tested by:** `api.test.js D2` (window edit on an open form), `F3` (closed form refused), `F8` (the three live-window cases: past close refused, future open refused, future shortening allowed).

### 4.6.4 `DELETE /api/admin/forms/:id`

**Success `200`:**

```json
{ "ok": true, "deletedId": 7 }
```

**Endpoint-specific errors:**

| Status | `error` | When |
|---|---|---|
| 404 | `form_not_found` | No form with that id. |
| 409 | `form_has_ballots` | The form has one or more ballot rows: they are evidence and deleting the form would destroy them. |

**Notes.** On success the form's option and roll rows are deleted explicitly and then the form row; an `form.deleted` audit entry is written. A form with no ballots can be deleted in any status. This is CR-4's "delete" restricted by the record-protection rule.

**Tested by:** `api.test.js F4` (refused with ballots), `F5` (empty form deleted and gone from the list).

### 4.6.5 `POST /api/admin/forms/:id/options`

**Request:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `label` | string | yes | at least 2 characters after trimming |
| `detail` | string | no | trimmed; may be empty |

**Success `201`:** `AdminDetail` for the form, with the new option in `options`.

**Endpoint-specific errors:**

| Status | `error` | When |
|---|---|---|
| 400 | `invalid_label` | The label is shorter than 2 characters (checked before the form lookup). |
| 404 | `form_not_found` | No form with that id. |
| 409 | `options_locked` | The form's status is not `draft`; editing the option list after opening would change what existing votes mean. |
| 409 | `duplicate_option` | Another option on the same form already has exactly that label. |

**Notes.** Audited as `option.added`. Option order is by id.

**Tested by:** `api.test.js D1` (two options added), `C6`, `F2` (adding to an open form gives `options_locked`).

### 4.6.6 `PATCH /api/admin/options/:id`

**Request:** any subset of `{ label?: string, detail?: string }`; omitted fields keep their current values.

**Success `200`:** `AdminDetail` for the option's parent form.

**Endpoint-specific errors:**

| Status | `error` | When |
|---|---|---|
| 400 | `invalid_label` | A supplied label is shorter than 2 characters. Checked after the option lookup and after the `options_locked` check. |
| 404 | `option_not_found` | No option with that id. |
| 409 | `options_locked` | The parent form's status is not `draft`. |

**Notes.** Unlike `POST .../options`, this endpoint does **not** check for a duplicate label; two options can be made to share a label through an edit. The status is checked before the label, so an invalid label on a non-draft form returns `options_locked`, not `invalid_label`. The parent form's detail is returned because the client needs the refreshed list.

**Tested by:** **no automated test**, and no client view calls it (`api.updateOption` is unused).

### 4.6.7 `DELETE /api/admin/options/:id`

**Success `200`:** `AdminDetail` for the option's parent form.

**Endpoint-specific errors:**

| Status | `error` | When |
|---|---|---|
| 404 | `option_not_found` | No option with that id. |
| 409 | `options_locked` | The parent form's status is not `draft`. |

**Notes.** The option row is deleted; existing ballots are unaffected because they store a label and option id inside the encrypted payload. The client's administration screen exposes only removal, not editing, and asks for confirmation in the browser.

**Tested by:** **no automated test.**

### 4.6.8 `POST /api/admin/forms/:id/open`

**Request:** no body.

**Success `200`:** `AdminDetail` with `status: "open"`.

**Endpoint-specific errors:**

| Status | `error` | When |
|---|---|---|
| 404 | `form_not_found` | No form with that id. |
| 409 | `invalid_transition` | The form is not in `draft` (only `draft → open` is allowed). Checked before the option count. |
| 409 | `not_enough_options` | The form has fewer than two options. |

**Notes.** Opening does not change the window; a form can be open while its window is in the future or already past, in which case `canAcceptVotes` still refuses ballots with `voting_not_started` or `voting_ended`. Audited as `form.open`.

**Tested by:** `api.test.js D1` (opened successfully), `D3`/`D4` (opened despite past/future windows), `F6` (`not_enough_options`).

### 4.6.9 `POST /api/admin/forms/:id/close`

**Request:** no body.

**Success `200`:** `AdminDetail` with `status: "closed"`.

**Endpoint-specific errors:**

| Status | `error` | When |
|---|---|---|
| 404 | `form_not_found` | No form with that id. |
| 409 | `invalid_transition` | The form is not `open` (only `open → closed` is allowed; a closed form cannot be reopened). |

**Notes.** Closing is what makes the result publishable at `GET /api/results/:id`. It cannot be undone: `closed` has no outgoing transition. Audited as `form.closed`.

**Tested by:** **no automated test.** No test closes a form through the API; the tests use the seeded closed form or the window rule instead.

### 4.6.10 `GET /api/admin/forms/:id/live`

**Success `200`:**

```json
{
  "formId": 1,
  "status": "open",
  "phase": "open",
  "live": true,
  "counts": [
    { "optionId": 1, "label": "Chan Ka-yan", "votes": 3 },
    { "optionId": 2, "label": "Leung Wai-ming", "votes": 1 }
  ],
  "totalBallots": 4,
  "decryptFailures": 0
}
```

**Endpoint-specific errors:** `404 form_not_found`.

**Notes.** This is the only endpoint that returns per-option counts before a form closes, and it is administrator-only by design (the customer's live-counting rule); `GET /api/results/:id` stays closed-only for every role. Decryption failures are counted, not dropped. The read is not audited.

**Tested by:** `api.test.js E3` (a voter is refused with `forbidden_role`; an administrator receives `live: true` and one count per option).

### 4.6.11 `GET /api/admin/users`

**Success `200`:**

```json
{
  "users": [
    { "id": 1, "username": "admin", "name": "Site Administrator", "phone": "+85291230000", "role": "admin" },
    { "id": 2, "username": "alice", "name": "Alice Chan", "phone": "+85291230001", "role": "voter" }
  ]
}
```

**Endpoint-specific errors:** none beyond the route-level errors.

**Notes.** This endpoint returns phone numbers **in full** to the administrator — every voter-facing response masks them. The administrator needs the number only to confirm which account owns which phone; the exposure is deliberate but is the one place a full number leaves the server. Ordered by id.

**Tested by:** **no automated test.**

### 4.6.12 `POST /api/admin/users`

**Request:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `username` | string | yes | lower-cased, then must match `^[a-z0-9._-]{3,32}$` |
| `name` | string | yes | at least 2 characters after trimming |
| `phone` | string | yes | international form `^\+[1-9]\d{6,14}$` |
| `role` | `'voter' \| 'admin'` | no | defaults to `'voter'` |

**Success `201`:**

```json
{
  "id": 9,
  "username": "dora",
  "name": "Dora Yip",
  "role": "voter",
  "tempPassword": "welcome-a1b2c3d4",
  "enrolledOn": 2
}
```

`tempPassword` is returned once so the administrator can hand it to the account holder; `enrolledOn` is the number of open or draft forms the account was enrolled on.

**Endpoint-specific errors:**

| Status | `error` | When |
|---|---|---|
| 400 | `invalid_username` | Fails the pattern above. |
| 400 | `invalid_name` | Shorter than 2 characters. |
| 400 | `invalid_phone` | Not in international form. |
| 400 | `invalid_role` | Role is neither `voter` nor `admin`. |
| 409 | `username_taken` | An account with that username exists. |
| 409 | `phone_taken` | An account with that phone number exists (also protected by the unique column). |

**Notes.** There is deliberately no self-registration; this endpoint is the only way an account comes into being. A new account is enrolled on every form whose status is not `closed` (draft and open forms), so it is entitled as soon as a form opens. Two weaknesses are visible in this interface: the temporary password is generated with `Math.random` rather than a cryptographic source, and **no endpoint changes a password**, so the temporary password is the permanent one until the database is edited by hand. Audited as `user.created`.

**Tested by:** `api.test.js A7` (provisioned account signs in with the temporary password), `A8` (duplicate username and phone refused), `A9` (malformed phone refused), `A10` (a voter cannot provision).

### 4.6.13 `GET /api/admin/audit`

**Query parameter:** `limit` — optional. `auditTrail` computes `Math.min(Number(limit) || 200, 500)`: a missing or non-numeric value gives 200; values above 500 are capped at 500; a value of `0` falls back to 200. A **negative** value is passed through to SQLite, where a negative `LIMIT` means "no limit", so `?limit=-1` returns every entry.

**Success `200`:**

```json
{
  "entries": [
    {
      "id": 42,
      "actor": "alice",
      "action": "vote.accepted",
      "detail": "form 1, receipt ABCDE-FGHJK",
      "at": "2026-11-30T10:00:00.000Z"
    }
  ]
}
```

Entries are newest first.

**Endpoint-specific errors:** none beyond the route-level errors.

**Notes.** The trail is append-only: there is no API to edit or delete an entry. Actions currently written include `auth.unknown_user`, `auth.locked`, `auth.bad_password`, `auth.otp_sent`, `auth.bad_otp`, `auth.signed_in`, `auth.signed_out`, `vote.accepted`, `vote.refused`, `form.created`, `form.updated`, `form.open`, `form.closed`, `form.deleted`, `option.added`, `option.updated`, `option.deleted`, `user.created`, `results.viewed` and `seed`.

**Tested by:** `api.test.js C5` (a `vote.refused` entry is present with its reason); no test asserts the limit handling.

---

## 4.7 Health — `/api/health`

### 4.7.1 `GET /api/health`

**Authentication:** none.

**Success `200`:**

```json
{ "ok": true }
```

**Errors:** none expected; the handler does not touch the database, so it answers even if a query would fail. It does not prove the database is usable.

**Tested by:** **no automated test.**

---

## 4.8 Static client and generic HTTP behaviour

These are not endpoints with their own handlers, but they are part of the HTTP surface and are therefore documented.

| Behaviour | When | Response |
|---|---|---|
| Built client | `app/web/dist/index.html` exists when the server starts: `express.static` serves the build | The client's `index.html` at `/`, assets under `/assets/...` |
| SPA fallback | Same condition; any `GET` path that is not under `/api/` and is not a static file | `index.html` (200) |
| No client build | `app/web/dist/index.html` is absent | `GET /` falls through to the 404 |
| Unknown path or method | Any method on any unmatched path, **or** under `/api/` when only the SPA fallback remains | `404 {"error":"not_found","path":"<request path>"}` |
| Malformed JSON body | `POST`/`PATCH` whose body is not valid JSON | `400 {"error":"bad_json"}` |
| Unexpected exception | Any handler that throws a non-`AppError`, or a middleware failure | `500 {"error":"internal_error"}` (the error is logged server-side) |

The SPA fallback skips `/api/` paths, so an unknown API path never returns HTML. There is no `OPTIONS` handler and no CORS preflight support; a cross-origin browser request would fail at the browser.

---

## 4.9 Coverage and interface notes

**Eight endpoints have no automated test:** `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/health`, `GET /api/admin/forms/:id`, `PATCH /api/admin/options/:id`, `DELETE /api/admin/options/:id`, `POST /api/admin/forms/:id/close`, and `GET /api/admin/users`. The service functions they call are correspondingly untested: `authService.logout`, `authService.me`, `formService.listUsers`, `formService.updateOption`, `formService.deleteOption`, and the `closed` branch of `formService.setStatus`. The generic HTTP behaviour in §4.8 (404, `bad_json`, `internal_error`, static/SPA fallback) is also untested. The interface descriptions above were derived from those functions and routes directly.

**Client methods with no caller.** The client's `api` object defines `me()` and `updateOption()`, but no view calls either; there is also a `getToken()` export that nothing imports. These are dead interface in `app/web/src/api.js` and should be removed or wired to a screen (there is no user-management or option-editing screen, although the endpoints exist).

**Server interface with no caller.** `services/reportService.js` re-exports `audit` (`export { audit }`) and nothing imports it. `sms/index.js` exports `captured` and `resetCaptured` that only the tests use. `db.js` exports `closeDb` that only the test teardown uses. These are deliberate seams except the re-export, which is dead.

**Missing script reference.** `app/server/package.json` defines `"sms:live": "node scripts/sms-live-check.js"`, and both `sms/textbelt.js` and `sms.contract.test.js` mention that script, but `app/server/scripts/sms-live-check.js` does not exist. Running `npm run sms:live` fails; the reference should be restored or removed.

**What this API does not offer.** No pagination on any list endpoint; no filtering or sorting parameters (the order is fixed by the service); no rate limiting or lock-out at the HTTP layer beyond the account-level failure counter; no request id or structured logging of requests; no CORS; no versioning; no conditional requests; no bulk operations. These are acceptable for the single-deployment scope of the project and are listed so the interface is not mistaken for a larger one.
