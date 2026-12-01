# 08 — Interface reference: the delivered HTTP API

| | |
|---|---|
| Document | A6 — the interface reference: how to run the system, and the request and response of every delivered operation |
| Version | 1.9 — delivered with `v0.9.0-rc.3`: operation 19 (start a registration) takes the catalogue to **nineteen** while the refusal vocabulary stays at **sixteen**; operation 14 is changed to complete a registration by code; operation 18's voter answer gains the account's own `name`. Earlier: operation 18, operation 17, operations 15/16, the removed/reintroduced 000000 statement |
| Status | **Amended for the next round.** `TST-37` reads the operation list below and matches it against the Express route table. The browser client (`src/client/`, served at `/`) calls these operations and none other. |
| Prepared by | `dv-impl`, implementation (development group); amended by `dg-design` |
| Prepared for | `dv-verify` (TST-37, the platform check), `ca`, the Customer, and any later browser client |
| Input | `docs/07-software-specification.md` (the nineteen operations and the interface contract); `docs/04-architecture.md` §3.6 (the ordered refusal lists); `docs/05-data-model.md`; `ADR-001` … `ADR-013` |
| Date | 1 December 2026 |

---

## 1. Running the delivered system

The delivered system is the server package in `src/server/`. It is Node.js with Express (`CR-14`):
**one Express application serves the whole interface**, every operation in this document is registered
on one Express route, and every response is answered through the Express application. There is no
second HTTP surface and no hand-rolled dispatcher beneath Express.

### 1.1 Commands

Run from `src/server/`:

```sh
npm install                 # installs Express plus the build dev dependencies (Vue, Vite, the Vue plugin)
npm run provision-administrator   # the one out-of-band setup step, once per store (ADR-012)
npm start                   # the documented start command: builds the client (prestart), then node src/main.js
npm test                    # runs the repository's automated test tree
```

`npm start` prints the build version and the addresses, for example:

```
election server v0.5.0-alpha.1 listening on http://127.0.0.1:3000
browser client: http://127.0.0.1:3000/
api: http://127.0.0.1:3000/api/voting-forms
store: data/election.sqlite
delivery: settings; views: settings
delivery settings: stored in the store; edit them on the Delivery settings screen (S12).
no text-message provider is configured: the sign-in code is 000000 and is shown on the sign-in screen.
```

The default address is `http://127.0.0.1:3000`; a person opens that address for the browser client
(§1.4) and the nineteen operations are under `/api/`.

### 1.2 Environment

| Variable | Default (development — obviously not production) | Meaning |
|---|---|---|
| `ELECTION_STORE_PATH` | `data/election.sqlite` | The one SQLite database file. Created on first start. |
| `ELECTION_HOST` | `127.0.0.1` | Listener host. |
| `ELECTION_PORT` | `3000` | Listener port; `0` selects an ephemeral port (printed at start). |
| `ELECTION_ADMINISTRATOR_SECRET` | — | Required by `provision-administrator` only; never stored in plaintext and never printed. |
| `ELECTION_LEGACY_CALLING_CODE` | — | Required only when a pre-selector store contains free-text national numbers and the phone migration runs (ADR-011 Amendment 2). 1–3 digits; not an interface value and never printed. |
| `ELECTION_SMS_MESSAGE_TEMPLATE` | `Your sign-in code: {code}` | Optional message text for a configured provider; must contain `{code}`. |
| `ELECTION_SMS_ENDPOINT` | `https://api.twilio.com` | The text-message service endpoint. |

**The delivery settings are stored, not read from the environment.** Operations 15 and 16 read and
write the one `delivery_settings` row (`docs/10` §15.3; `CR-D15`): the mode, the provider account
identifier, the **auth token** and the sender. **The auth token is therefore data at rest in the same
SQLite file as the ballots** — accepted limitation `T-19`, decided in `ADR-013`, whose reversal
condition is that the release build must move the token out of the store or encrypt it. The
`ELECTION_SMS_*` provider variables of earlier builds are no longer the delivered configuration; the
message template and endpoint remain operator settings because the settings screen does not edit them.
`ELECTION_DELIVERY_MODE` is retained only so test compositions can select their binding; the delivered
server ignores it and reads the stored row.

The chosen text-message service is the delivery team's choice (`CR-10`; `docs/00-glossary.md`). Its
documented message-creation request is what the configured-provider adapter builds: an HTTP `POST` to
`/2010-04-01/Accounts/{AccountSid}/Messages.json`, HTTP Basic authentication, and the form-encoded
fields `To`, `From` and `Body`.

### 1.3 Operating conditions stated by the design

- **One process, one database file.** A second process must not open the store file (`ADR-008`;
  `docs/05-data-model.md` §5.3). No availability, backup or multi-process claim is made.
- **FR-22 holds while the release host clock is monotonic.** The design stores no closing fact, so a
  backwards clock adjustment can make a closed voting form return to the open phase. This is accepted
  limitation `T-17` (`ADR-008` amendment); it is not claimed away.
- **No provider stored, provider stored but inactive, or provider active (stored).** The mode and
  provider live in the `delivery_settings` row (operations 15/16). While **no provider is stored**,
  the sign-in code is the fixed **`000000`**, is shown and is disclosed as the unconfigured case. While
  a provider **is stored but the mode is simulated**, the code is still `000000` and is shown, but the
  response carries `provider_stored: true` and the screen says the provider is stored but inactive —
  the reason differs and must not be reported as "no provider". When a **provider is active** (mode
  `release`), the code is random, sent through the provider and **not shown**; the response of
  operation 2 has no code field. The code field is present in the response only in the two `000000`
  states (`ADR-007` as amended by `CR-D15`; `docs/10` §15.4.1). A provider is stored all-or-none:
  operation 16 refuses a write that would store only some of identifier/token/sender.
- **Account creation is public.** Operation 14 requires no administrator sign-in and returns
  `phone_taken` as its only requirement refusal (`CR-16`; ADR-012 amendment). A signed-in administrator
  or voter may call the same operation; the operation does not sign anyone in.
- **Phone input is a calling code plus a national number.** Operations 2, 4 and 14 take `calling_code`
  and `national_number`, normalise them to `+<calling-code><national-number>`, and match or store the
  canonical value; the phone migration of ADR-011 Amendment 2 runs at open when a pre-selector store is
  present.
- **The UX design already follows this amendment.** `docs/10` v2.0 designs the calling-code selector and
  the public S11 registration screen against this document; it keeps S8 (administrator-only create) only
  while a decision keeps that power. **This decision removes the administrator-only power** (ADR-012
  amendment): S8 is removed from the client, and public operation 14 is the single account-creation
  route. The client implementation still reflects the delivered v1.1 and is the implementer's work;
  `docs/10` and `src/` are not edited here.
- No browser client was delivered with the server round; the client round adds one (§1.4). It calls
  the operations in this document and adds none.

### 1.4 The browser client

The browser client is the separate artefact of `docs/10-ux-design.md` v2.0: a Vue 3 application built by
Vite into static files in `src/client/dist/`. `npm start` runs a **prestart build** (`scripts/build-client.mjs`,
which runs Vite from the server package's single dev-dependency tree) and then serves the built files. A
person opens `http://<host>:<port>/`; the edge serves the client from the same Express application and
origin, and the client calls the nineteen operations below at `/api/…` with the session cookie of §2.2.
A server-only copy (the recorded negative runs) has no client source: the prestart step reports that and
the server still starts, with no client assets.

- **The operation list is unchanged.** Serving the client adds **no route and no operation**: the
  static files are transport-level delivery by the edge (the middleware `web/client-assets.js` plus
  the terminal emitter), so the live Express route table is still exactly the nineteen operations in
  §3. A request under `/api/` is never served as a static file; an unknown `/api` path stays the
  transport `404 not_found` of §2.5.
- **Runtime dependencies stay at one.** Express is the only runtime dependency; Vue, Vite and the Vue
  plugin are dev dependencies whose output is static files. The server imports none of them.
- **The client calls only these operations.** It has no side channel and no server-rendered page.
  Operation 18 reads the session on load, so the client no longer has to guess a sign-in state that
  survives a refresh; the remembered choice (`CR-D23`) remains a browser `localStorage` fact and is
  not an operation.
- **Operation count and refusal-code count diverge, deliberately.** There are **nineteen** operations
  and **sixteen** refusal codes. Operations 14, 17, 18 and 19 are public: anonymous is a successful
  answer for the reads, and the two registration operations reuse the existing vocabulary, so none of
  them adds a refusal code. This is the same reason the counts first diverged at operation 14 and
  again at 17 and 18; it is stated here because the two numbers are not interchangeable.
- **The shell states the hierarchy, and the operations do not change.** Since `docs/10-ux-design.md`
  v3.0 §13, the header carries one control while signed out (**Sign in**, to voter sign-in) and only
  state text while signed in; since `CR-D18` the control is absent on the account path (S3, S4 and
  S11) because it would lead to the page already shown. The administrator entrance is a plain link
  inside S3, and each screen states its purpose in one sentence with at most one primary action. None
  of this changes an operation, a request shape, a response, a refusal or a route.
- **Flag images are build output, not a new route.** The calling-code list's seven flags are
  committed SVGs under `src/client/src/assets/flags/`, imported by `lib/phone.js`; Vite inlines them
  as data URLs in the built JavaScript, so the edge serves no new file type and no operation or route
  is added (`docs/10-ux-design.md` §14.5; `docs/07-modules.md` §14.3).
- **Routing is the client's.** The twelve screens are hash routes on the one page (`#/`,
  `#/form/<form_ref>`, `#/voter-sign-in`, `#/register` for public self-registration, …); an unknown
  hash renders the client's page-not-found screen. The server sees only `/` and the built asset paths.
- **The footer shows the build version** (the same `v0.6.0-beta.4` the server prints at start-up), so a
  screenshot names the build it came from.
- **The interface's wording is the UX design's.** These operations carry refusal codes, not sentences;
  the client maps each code to the exact message of `docs/10-ux-design.md` §7.7 and shows the honesty
  statements where that document puts them.

---

## 2. Conventions

### 2.1 Requests and responses

- Request and response bodies are JSON (`Content-Type: application/json`). A JSON body is required
  where a body is documented; an absent or non-object body is a transport input error.
- **Instants** are ISO-8601 UTC strings ending in `Z`, e.g. `2026-12-01T09:00:00.000Z`. They are
  stored as integer milliseconds since the Unix epoch; the string form is the interface form.
- **Opaque references** (`form_ref`, `option_ref`) are strings the system minted from its random
  source. They are not sequences, not derived from personal data, and carry no meaning.
- **No account reference is ever exposed.** An account is reached only by the identity operations.
- The phone number is shown only masked (`+************34`), never in full (`FR-33`). A request that
  takes a phone number takes `calling_code` and `national_number`, not free text (`ADR-011`
  Amendment 2).

### 2.2 The session cookie

A successful administrator sign-in and a voter sign-in start establish one opaque sign-in reference in
the session cookie:

```
Set-Cookie: election_session=<opaque-reference>; HttpOnly; SameSite=Lax; Path=/
```

The cookie is a session cookie (no expiry); the server resolves the reference on every request. The
cookie value is never an account or administrator identifier (`ADR-002`). Starting a new sign-in
replaces the previous one for that browser session. A voter sign-in start whose delivery failed still
sets the cookie, because the started sign-in is kept so the administrator can re-issue the code
(`FR-27`).

**Reading the session (operation 18, `CR-D25`).** `GET /api/session` resolves the cookie through the
same identity path as every other operation and reports `signed_in: false` for anonymous, a started
voter sign-in or an ended session; it reports `signed_in: true` with the subject for a completed
administrator or voter sign-in. It sets no cookie and changes nothing. This is the only read that lets
the client restore the header and the sign-in memory after a refresh; it returns at most the masked
phone, never the full number, an option, a ballot or a count.

**Ending the session (operation 17, `CR-D24`).** A successful sign-out sets `ended_at` on the stored
sign-in row and answers with the clearing header:

```
Set-Cookie: election_session=; Max-Age=0; HttpOnly; SameSite=Lax; Path=/
```

The server resolves an ended reference to **no requester at all**, so replaying the old cookie after
sign-out is anonymous: an authenticated read is refused with its normal first refusal (for example
`not_administrator`), and casting a ballot is refused as `not_signed_in`. Signing out is idempotent —
an absent, unknown or already-ended reference is the same successful no-op with the clearing header.

### 2.3 Refusals

A specified refusal is a value, not an exception. It changes nothing and is returned as:

```json
{ "refusal": "form_closed" }
```

with the status from the map below. The codes are the closed set of
`docs/02-specification.md` §3.0; the order in which an operation returns them is
`docs/04-architecture.md` §3.6 and is observable behaviour. Response bodies carry codes, not interface
wording: the wording a person reads is the UX design's.

| Refusal code | HTTP status | Condition |
|---|---|---|
| `not_administrator` | 403 | The operation requires a completed administrator sign-in and the requester lacks one. |
| `wrong_credentials` | 401 | The administrator sign-in secret does not match the provisioned verifier. |
| `not_signed_in` | 401 | The operation requires a completed voter sign-in and the requester lacks one. |
| `wrong_sign_in_code` | 401 | The presented code does not match the current code of that sign-in. |
| `code_delivery_failed` | 502 | The sign-in code could not be delivered; reported, recorded and re-issuable. |
| `account_not_found` | 404 | No account holds the canonical phone number presented. |
| `form_not_found` | 404 | The referenced voting form does not exist. |
| `form_not_open` | 409 | The ballot is attempted before the form's opening instant. |
| `form_closed` | 409 | The form is at or past its closing instant: no ballot, no change. |
| `invalid_option` | 422 | The ballot names no option, or an option not of that form. |
| `multiple_options` | 422 | The ballot names more than one distinct option. |
| `already_voted` | 409 | The account already cast a ballot on that form, or lost the simultaneous attempt. |
| `form_has_ballots` | 409 | The form holds at least one recorded ballot and cannot be deleted. |
| `options_frozen` | 409 | The form has opened, so its options cannot change. |
| `phone_taken` | 409 | The canonical phone number already belongs to another account. |
| `final_count_not_available` | 409 | The final count was requested before the form closed. |
| `closing_time_not_after_opening` | 409 | the new closing time is not after the voting form's stored opening time | `CR-D41`; operation 11 |

### 2.4 Transport-level input errors

An input error is **not** a specified refusal, changes nothing, and is never used in place of an
ordered refusal. It is returned as:

```json
{ "error": { "kind": "input_error", "detail": "body.opens_at" } }
```

with HTTP 400. `detail` names the request field (or a machine token for a semantic target problem).
The implementation validates, not normalises: values are passed on exactly as sent, and the only
conversion is the documented instant text.

Bounds of the transport validation: text fields are limited to 200 characters (references, phone
numbers) or 500 characters (names and option labels); the administrator secret and the sign-in code are
limited to 1000 characters; the request body is limited to the Express JSON default of 100 kB.

### 2.5 Unmatched routes and unexpected faults

```json
{ "error": { "kind": "not_found" } }   // 404: no documented operation matches the method and path
{ "error": { "kind": "fault" } }       // 500: unexpected fault, including a refusal without minted provenance
```

A refusal that the domain did not mint is a fault, not a refusal (`ADR-006`): it must not become a
response that looks like a decision.

---

## 3. The operation list

Nineteen operations (`docs/07-software-specification.md` §2), one Express route each. This table is the
operation list the platform check reads.

| # | Operation | Method | Path | Audience | Refusals |
|---|---|---|---|---|---|
| 1 | Administrator signs in | `POST` | `/api/administrator/sign-in` | Anyone | `wrong_credentials` |
| 2 | Voter sign-in start (phone number) | `POST` | `/api/voter/sign-in/start` | Anyone | `account_not_found`, `code_delivery_failed` |
| 3 | Voter sign-in complete (sign-in code) | `POST` | `/api/voter/sign-in/complete` | A started voter sign-in | `code_delivery_failed`, `wrong_sign_in_code` |
| 4 | Re-issue a sign-in code after a delivery failure | `POST` | `/api/administrator/sign-in-codes/reissue` | Administrator | `not_administrator` |
| 5 | List voting forms and select one | `GET` | `/api/voting-forms` | Anyone | — |
| 6 | View a voting form: options, phase, countdown | `GET` | `/api/voting-forms/:form_ref` | Anyone | `form_not_found` |
| 7 | View the live count | `GET` | `/api/voting-forms/:form_ref/live-count` | Administrator, while open | `not_administrator`, `form_not_found` |
| 8 | View the final count | `GET` | `/api/voting-forms/:form_ref/final-count` | Any completed sign-in, once closed | `not_signed_in`, `form_not_found`, `final_count_not_available` |
| 9 | Create a voting form | `POST` | `/api/voting-forms` | Administrator | `not_administrator` |
| 10 | Change a voting form's options | `PUT` | `/api/voting-forms/:form_ref/options` | Administrator, before opening | `not_administrator`, `form_not_found`, `form_closed`, `options_frozen` |
| 11 | Change a voting form's closing time | `PUT` | `/api/voting-forms/:form_ref/closing-time` | Administrator, while not closed | `not_administrator`, `form_not_found`, `form_closed` |
| 12 | Delete a voting form | `DELETE` | `/api/voting-forms/:form_ref` | Administrator | `not_administrator`, `form_not_found`, `form_has_ballots` |
| 13 | Cast a ballot | `POST` | `/api/voting-forms/:form_ref/ballots` | Completed voter sign-in on an account | `not_signed_in`, `form_not_found`, `form_not_open`, `form_closed`, `invalid_option`, `multiple_options`, `already_voted` |
| 14 | Complete a registration (changed) | `POST` | `/api/accounts` | Anyone | `wrong_sign_in_code` → `phone_taken` |
| 15 | Read the delivery settings | `GET` | `/api/administrator/delivery-settings` | Administrator | `not_administrator` |
| 16 | Write the delivery settings | `PUT` | `/api/administrator/delivery-settings` | Administrator | `not_administrator` |
| 17 | Sign out | `POST` | `/api/sign-out` | Anyone, with or without a session | None; idempotent |
| 18 | Read the session | `GET` | `/api/session` | Anyone | None; anonymous is a successful answer |
| 19 | Start a registration | `POST` | `/api/registration/start` | Anyone | `phone_taken` → `code_delivery_failed` |

**Operation 14 is public.** It has no administrator entitlement condition; its only requirement
refusal is `phone_taken` (CR-16; ADR-012 amendment). A signed-in administrator or voter gets the same
behaviour, and the operation does not sign the person in.

Each operation's refusal list in §4 is in the order the system returns them; the first applicable code
wins (`docs/04-architecture.md` §3.6).

---

## 4. The operations

### 4.1 Administrator signs in

`POST /api/administrator/sign-in` — `FR-8`, `UC-1`. Anyone may attempt it. This is a separate sign-in
from voter sign-in; a completed administrator sign-in is what entitles the requester to the
administrator-only operations.

**Request**

| Field | Type | Required | Notes |
|---|---|---|---|
| `secret` | string | yes | The administrator secret chosen at provisioning. |

**Success — 200**

```json
{ "signed_in": true, "subject": "administrator" }
```

Sets the session cookie. A person who was signed in has their previous sign-in replaced.

**Refusals**

| Code | Status | Condition |
|---|---|---|
| `wrong_credentials` | 401 | The secret does not match the provisioned verifier, or no administrator identity is provisioned. Nothing is signed in. |

**Transport input errors** — `body.secret`.

---

### 4.2 Voter sign-in start

`POST /api/voter/sign-in/start` — `FR-23`, `FR-33`, `FR-27`, `UC-8`. Anyone may attempt it. The voter
supplies the account's **calling code plus national number**; the identity part normalises them to the
canonical form `+<calling-code><national-number>` and matches that canonical text
(`ADR-011` Amendment 2). Free text is not accepted.

**Request**

| Field | Type | Required | Notes |
|---|---|---|---|
| `calling_code` | string | yes | 1–3 digits, no `+`; the selector's country calling code. |
| `national_number` | string | yes | 2–15 digits after removing spaces, hyphens, parentheses and dots; leading zeros are significant. |

**Success — 200, no provider stored (the default)**

```json
{
  "signed_in": false,
  "subject": "account",
  "masked_phone": "+************34",
  "sign_in_code": "000000",
  "provider_stored": false
}
```

The code is always `000000` in this state and the sign-in screen states plainly that anyone who knows
a phone number can sign in to it (`CR-D15`). It is recorded in the audit event on the simulated route
(`FR-23`).

**Success — 200, provider stored but mode simulated**

```json
{
  "signed_in": false,
  "subject": "account",
  "masked_phone": "+************34",
  "sign_in_code": "000000",
  "provider_stored": true
}
```

The code is still `000000`, but the reason is different: the provider settings are stored and the
stored mode is simulated. The screen says so — it must not claim that no provider is set while
provider values are stored (`docs/10` §15.4.1).

**Success — 200, provider active (mode release)**

```json
{ "signed_in": false, "subject": "account", "masked_phone": "+************34" }
```

The `sign_in_code` field is present only while the code is `000000` (`FR-23`/`FR-26`; `ADR-007` as
amended by `CR-D15`). When a provider is active a random code is sent by text message, the field is
absent from the response, and no plaintext code is stored. `provider_stored` is present only
alongside a shown code and says whether provider settings are stored but inactive. Starting a voter
sign-in is **not** a completed sign-in: a ballot still requires operation 3.

Sets the session cookie. The sign-in is `started` and has a current code (stored only as a digest)
until it is completed or re-issued.

**Refusals**

| Code | Status | Condition |
|---|---|---|
| `account_not_found` | 404 | No account holds the canonical phone number. No code is generated and no record is written. |
| `code_delivery_failed` | 502 | The sign-in code could not be delivered. The started sign-in and its audit event exist and the session cookie is set, so the administrator can re-issue (operation 4) and the voter can then complete. |

Order: `account_not_found` before `code_delivery_failed`.

**Transport input errors** — `body.calling_code`, `body.national_number`.

---

### 4.3 Voter sign-in complete

`POST /api/voter/sign-in/complete` — `FR-24`, `FR-25`, `UC-8`. Requires the session cookie of a started
voter sign-in.

**Request**

| Field | Type | Required | Notes |
|---|---|---|---|
| `code` | string | yes | The sign-in code the voter received. |

**Success — 200**

```json
{ "signed_in": true, "subject": "account" }
```

A correct code completes the sign-in once and is consumed. A second completion on the same completed
sign-in is an idempotent success (there is no second step to perform). The cookie is unchanged.

**Refusals**

| Code | Status | Condition |
|---|---|---|
| `code_delivery_failed` | 502 | The current sign-in carries a recorded delivery failure; the code the voter has cannot have arrived. Nothing is consumed. |
| `wrong_sign_in_code` | 401 | The code does not match the current code of that sign-in, or no started voter sign-in is presented. The sign-in stays started, so a correct code can still be presented. |

Order: `code_delivery_failed` before `wrong_sign_in_code`.

**Transport input errors** — `body.code`.

---

### 4.4 Re-issue a sign-in code after a delivery failure

`POST /api/administrator/sign-in-codes/reissue` — `FR-27`, `UC-13`. Administrator only. Recovery from a
recorded delivery failure: a new code is generated, delivered, and recorded; the previous code stops
matching.

The request addresses the failed sign-in by the **account's canonical phone number** — the only account
identifier the system stores, and the value the administrator supplied (or the self-registering person
supplied) when creating the account. The identity part resolves that account's recorded failure.
`ADR-011` Amendment 1 enumerates this delivery-related use of the phone number explicitly.

**Request**

| Field | Type | Required | Notes |
|---|---|---|---|
| `calling_code` | string | yes | 1–3 digits, no `+`. |
| `national_number` | string | yes | 2–15 digits after separator removal; leading zeros significant. |

**Success — 200**

```json
{ "reissued": true, "delivery_state": "delivered" }
```

`delivery_state` is `delivered` or `failed`: a re-issued delivery that fails is reported in this view
field, audited and still re-issuable, and is **not** a refusal — the ordered refusal list of this
operation contains only `not_administrator`, and the specification's closed seventeen codes are not
extended for a case it never wrote.

**Refusals**

| Code | Status | Condition |
|---|---|---|
| `not_administrator` | 403 | The requester is not a signed-in administrator. First, always. |

**Transport input errors — 400, nothing changed**

| `detail` | Condition |
|---|---|
| `reissue_target_account_not_found` | No account holds that canonical phone number. |
| `reissue_target_not_found` | The account has no current started voter sign-in with a recorded delivery failure. |
| `reissue_target_ambiguous` | The account has more than one such sign-in. The design stores no time or sequence to order them, so the system does not choose. |
| `reissue_target_no_longer_started` | The target stopped being a started voter sign-in before the re-issue committed. |

---

### 4.5 List voting forms

`GET /api/voting-forms` — `FR-1`, `UC-3`. Anyone. The list is in form-key order; the phase of each form
is computed at the operation's one sampled instant.

**Success — 200**

```json
{
  "forms": [
    {
      "form_ref": "3f2a…",
      "name": "Best option",
      "opens_at": "2026-12-01T08:59:00.000Z",
      "closes_at": "2026-12-01T09:01:00.000Z",
      "phase": "open"
    }
  ]
}
```

`phase` is `not_open`, `open` or `closed`. No refusal exists for this operation.

---

### 4.6 View a voting form

`GET /api/voting-forms/:form_ref` — `FR-2`, `FR-15`, `FR-16`, `UC-9`. Anyone.

**Success — 200**

```json
{
  "form": {
    "form_ref": "3f2a…",
    "name": "Best option",
    "opens_at": "2026-12-01T08:59:00.000Z",
    "closes_at": "2026-12-01T09:01:00.000Z",
    "phase": "open",
    "remaining_ms": 42000,
    "options": [
      { "option_ref": "a1b2…", "label": "Yes", "position": 0 },
      { "option_ref": "c3d4…", "label": "No", "position": 1 }
    ]
  }
}
```

`remaining_ms` is the interval to the closing instant, sampled once: `null` before opening (there is no
countdown value then, `FR-15`), `0` at or after the closing instant (the countdown reads zero at that
instant and never positive afterwards, `FR-16`), and the positive remaining interval while open.

**Refusals**

| Code | Status | Condition |
|---|---|---|
| `form_not_found` | 404 | No voting form has that reference. |

---

### 4.7 View the live count

`GET /api/voting-forms/:form_ref/live-count` — `FR-5`, `FR-29`, `UC-11`. Administrator only.

The counts are made from the recorded ballots (`FR-5`); no stored count exists. The live count exists
while the form is open. Outside the open phase there is no live count — the requirements define no
refusal for this case (specification gap `G-9`, UC-11 alternate flow A1), so the operation succeeds
with the phase and a null count rather than inventing a refusal.

**Success — 200, while open**

```json
{
  "form_ref": "3f2a…",
  "phase": "open",
  "count": {
    "options": [
      { "option_ref": "a1b2…", "label": "Yes", "count": 3 },
      { "option_ref": "c3d4…", "label": "No", "count": 1 }
    ]
  }
}
```

**Success — 200, not open or closed**

```json
{ "form_ref": "3f2a…", "phase": "not_open", "count": null }
```

**Refusals**

| Code | Status | Condition |
|---|---|---|
| `not_administrator` | 403 | The requester is not a signed-in administrator. First, always. |
| `form_not_found` | 404 | No voting form has that reference. |

---

### 4.8 View the final count

`GET /api/voting-forms/:form_ref/final-count` — `FR-5`, `FR-30`, `UC-12`. Any completed sign-in (a
voter, or an administrator — the administrator is a signed-in account for this purpose), once the form
has closed.

**Success — 200**

```json
{
  "form_ref": "3f2a…",
  "phase": "closed",
  "count": {
    "options": [
      { "option_ref": "a1b2…", "label": "Yes", "count": 3 },
      { "option_ref": "c3d4…", "label": "No", "count": 1 }
    ]
  }
}
```

**Refusals**

| Code | Status | Condition |
|---|---|---|
| `not_signed_in` | 401 | The requester has no completed sign-in (a started voter sign-in does not count). First, always. |
| `form_not_found` | 404 | No voting form has that reference. |
| `final_count_not_available` | 409 | The closing instant has not arrived. |

---

### 4.9 Create a voting form

`POST /api/voting-forms` — `FR-9`, `UC-2`. Administrator only.

**Request**

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | string | yes | The form's label; not unique (no requirement states a uniqueness rule). |
| `opens_at` | instant | yes | The opening instant. No operation changes it afterwards. |
| `closes_at` | instant | yes | The closing instant. A value at or before `opens_at` is accepted and produces a form that never opens (`G-6`; the requirements fix no rule). |
| `options` | string[] | no | Option labels in presentation order; defaults to an empty list. Positions are assigned from the array order. |

**Success — 201**

The created form in the same shape as §4.6's `form` object, including its options and computed phase.

**Refusals**

| Code | Status | Condition |
|---|---|---|
| `not_administrator` | 403 | The requester is not a signed-in administrator. |

**Transport input errors** — `body.name`, `body.opens_at`, `body.closes_at`, `body.options`.

---

### 4.10 Change a voting form's options

`PUT /api/voting-forms/:form_ref/options` — `FR-10`, `FR-11`, `FR-12`, `UC-4`. Administrator only. The
option set is replaced as a whole; positions are reassigned from the array order.

**Request**

| Field | Type | Required | Notes |
|---|---|---|---|
| `options` | string[] | yes | The complete new option set, in presentation order. An empty array is valid: a form with no options does not accept a ballot (`invalid_option`). |

**Success — 200** — the form in the same shape as §4.6's `form` object.

**Refusals, in this order**

| Code | Status | Condition |
|---|---|---|
| `not_administrator` | 403 | The requester is not a signed-in administrator. |
| `form_not_found` | 404 | No voting form has that reference. |
| `form_closed` | 409 | The closing instant has arrived or passed: no change. |
| `options_frozen` | 409 | The form has opened and has not closed: its options cannot change. |

**Transport input errors** — `params.form_ref`, `body.options`.

---

### 4.11 Change a voting form's closing time

`PUT /api/voting-forms/:form_ref/closing-time` — `FR-20`, `FR-12`, `UC-5`. Administrator only.

**Request**

| Field | Type | Required | Notes |
|---|---|---|---|
| `closes_at` | instant | yes | The new closing instant. It may be any instant; no constraint connects it to the opening instant. |

**Success — 200** — the form in the same shape as §4.6's `form` object, with the new closing instant,
phase and remaining interval.

**Refusals, in this order**

| Code | Status | Condition |
|---|---|---|
| `not_administrator` | 403 | The requester is not a signed-in administrator. |
| `form_not_found` | 404 | No voting form has that reference. |
| `form_closed` | 409 | The form is at or past its current closing instant: no change. |

**Transport input errors** — `params.form_ref`, `body.closes_at`.

---

### 4.12 Delete a voting form

`DELETE /api/voting-forms/:form_ref` — `FR-13`, `FR-7`, `UC-6`. Administrator only. The specification's
no-change-after-closing rule names the two change operations and not the delete, so a form with no
recorded ballots remains deletable after closing.

**Success — 200**

```json
{ "deleted": true }
```

**Refusals, in this order**

| Code | Status | Condition |
|---|---|---|
| `not_administrator` | 403 | The requester is not a signed-in administrator. |
| `form_not_found` | 404 | No voting form has that reference. |
| `form_has_ballots` | 409 | The form holds at least one recorded ballot; it is never deleted. |

---

### 4.13 Cast a ballot

`POST /api/voting-forms/:form_ref/ballots` — `FR-3`, `FR-4`, `FR-17`, `FR-18`, `FR-19`, `FR-21`,
`FR-25`, `UC-10`. Requires a completed voter sign-in on an account; the account comes from the resolved
sign-in, never from the request.

**Request**

| Field | Type | Required | Notes |
|---|---|---|---|
| `option_refs` | string[] | yes | The option reference(s) the ballot names. An empty array names no option. Naming the same option twice is treated as naming one option. |

**Success — 201**

```json
{ "recorded": true }
```

The ballot is recorded and the account is marked as having cast on that form in the same transaction;
the account cannot cast a second accepted ballot on that form (`FR-18`).

**Refusals, in this order**

| Code | Status | Condition |
|---|---|---|
| `not_signed_in` | 401 | No completed voter sign-in on an account (an administrator is not a voter; a started sign-in does not count). |
| `form_not_found` | 404 | No voting form has that reference. |
| `form_not_open` | 409 | The opening instant has not arrived. |
| `form_closed` | 409 | The closing instant has arrived or passed. |
| `invalid_option` | 422 | The ballot names no option, or an option that is not of that form (including an option of another form). |
| `multiple_options` | 422 | The ballot names more than one distinct option. |
| `already_voted` | 409 | The account already cast an accepted ballot on that form, or lost a simultaneous attempt to the one accepted ballot. |

**Transport input errors** — `params.form_ref`, `body.option_refs`.

---

### 4.14 Complete a registration (changed by CR-D30)

`POST /api/accounts` — `CR-16`, `CR-D30`, `FR-31` (restated for public creation), `FR-32`, `FR-33`,
`UC-7`. **Anyone** may attempt it; no administrator sign-in is required. **Changed by `CR-D30`:** it no
longer takes a name and phone number and creates the account immediately; it **completes a pending
registration** started by operation 19. The account exists only after this code check, holds the name
and the one canonical phone number from the pending row, and no other personal data (`FR-32`). No
account reference is exposed. Completion does **not** sign the person in.

**Request**

| Field | Type | Required | Notes |
|---|---|---|---|
| `registration_ref` | string | yes | The opaque reference operation 19 returned. |
| `code` | string | yes | The registration code; same code mechanism as voter sign-in (`000000` while no provider is active, a texted random code otherwise). |

**Success — 201**

```json
{ "account": { "name": "Ada", "masked_phone": "+************34" } }
```

The phone number is returned only as the domain's masked value (`FR-33`); the full number is never
returned by any operation. No session cookie is set and any existing sign-in is unchanged. The pending
registration row is deleted **in the same transaction as the account insert**, so a code completes at
most once; a second use answers `wrong_sign_in_code`.

**Refusals, in this order**

| Code | Status | Condition |
|---|---|---|
| `wrong_sign_in_code` | 401 | No pending registration for the reference, an already-consumed one, or the code does not match. A wrong code leaves the pending registration usable. |
| `phone_taken` | 409 | The registration was valid but an account for that canonical phone number appeared in the meantime. The pending row is consumed because it can never complete. |

**Transport input errors** — `body.registration_ref`, `body.code`.

---

### 4.15 Read the delivery settings

`GET /api/administrator/delivery-settings` — `CR-D15`, `docs/10` §15.3. **Administrator only.** Reads
the one `delivery_settings` row: the mode, the provider account identifier **masked**, whether an auth
token is **set**, the sender, whether a provider is configured, and which code behaviour follows. The
auth token is **never returned, in any form** (`T-19`, `ADR-013`).

**Request** — no body.

**Success — 200**

```json
{
  "settings": {
    "mode": "simulated",
    "provider_account_identifier_masked": null,
    "provider_auth_token_set": false,
    "sender": null,
    "provider_configured": false,
    "code_behaviour": "default_code_000000"
  }
}
```

`mode` is `simulated` or `release`; `code_behaviour` is `default_code_000000` or
`random_code_texted`; `provider_account_identifier_masked` keeps at most two leading and two trailing
characters and is `null` when none is stored; `provider_auth_token_set` is a boolean, never the value.

**Refusals, in this order**

| Code | Status | Condition |
|---|---|---|
| `not_administrator` | 403 | The requester has no completed administrator sign-in. |

---

### 4.16 Write the delivery settings

`PUT /api/administrator/delivery-settings` — `CR-D15`, `docs/10` §15.3. **Administrator only.** Writes
the one row and returns the same read model as 4.15. **The token is stored** (data at rest; `T-19`,
`ADR-013`) and is read back only as `provider_auth_token_set`.

**Request**

| Field | Type | Required | Notes |
|---|---|---|---|
| `mode` | string | yes | `simulated` or `release`. `release` needs a complete provider (below); a provider is stored all-or-none in either mode. |
| `provider_account_identifier` | string | no | The provider's account identifier. Omitted or empty **leaves the current value unchanged**; the response masks it. |
| `provider_auth_token` | string | no | The provider's auth token. Omitted or empty **leaves the current value unchanged**; it is never returned. |
| `sender` | string | no | The number or name the message comes from. Omitted or empty leaves the current value unchanged. |

**Success — 200** — the same body as 4.15.

**Refusals, in this order**

| Code | Status | Condition |
|---|---|---|
| `not_administrator` | 403 | The requester has no completed administrator sign-in. |

**Transport input errors** — `body.mode` when it is not one of the two values; `body.*.length` when a
value is too long; and `{ "error": { "kind": "input_error", "detail": "delivery_settings_incomplete_provider" } }`
(400) when `mode` is `release` and the merged row would not have a complete provider (account
identifier, token and sender). A rejected write changes nothing.

---

### 4.17 Sign out

`POST /api/sign-out` — `CR-D24`; `docs/10` §17.2. Ends the session of the presented cookie on the
server and clears the cookie.

**Request** — no body fields are required; an empty JSON object is accepted.

**Success — 200**

```json
{ "signed_in": false }
```

The response carries the clearing `Set-Cookie` header of §2.2. The row stays for its audit reference,
but its `ended_at` value makes it resolve to no requester, so the same reference can no longer
authenticate even if it is replayed. The operation is idempotent: no cookie, an unknown reference or
an already-ended reference produces the same successful body and clearing header. The client clears
its own memory and lands on S1 only after this success.

**Refusals** — none. Sign-out is not an entitlement decision; there is nothing to refuse.

---

### 4.18 Read the session

`GET /api/session` — `CR-D25`; `docs/10` §18.1. The client calls this once on load so a live cookie
survives a refresh in the interface, instead of the header claiming "Sign in" over a live session.

**Request** — no body, no path parameters. The session is the cookie of §2.2.

**Success — 200, anonymous (or a started voter sign-in, or an ended session)**

```json
{ "signed_in": false }
```

**Success — 200, administrator**

```json
{ "signed_in": true, "subject": "administrator" }
```

**Success — 200, completed voter**

```json
{ "signed_in": true, "subject": "account", "masked_phone": "+************82", "name": "Alice Example" }
```

The masked phone is the same representation operation 3 returns: never the full number. `name` is the
account's own name, which the voter typed at registration; it is added by `CR-D32` for the header and is
the only field this read adds. The response carries no option data, ballot data, count or administrator
secret. A started voter sign-in is not a signed-in session (`FR-25`), so it answers `signed_in: false`.

**Refusals** — none. This is not an entitlement decision; anonymous is a successful answer. The
refusal-code vocabulary remains sixteen even though this is operation eighteen (§1.4).

---

### 4.19 Start a registration

`POST /api/registration/start` — `CR-D30`, `docs/10` v3.6. **Anyone.** Begins the two-step registration:
it validates the name and the calling-code/national-number pair, refuses a phone that already belongs
to an account, asks the same code policy and delivery adapter as voter sign-in for a code, delivers it,
and stores one pending registration holding the name, canonical phone and **code digest only**. The
code appears in the response only on the simulated route; a provider-active delivery returns no code.

**Request**

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | string | yes | The voter's name as typed; it becomes the account's name only after completion. |
| `calling_code` | string | yes | 1–3 digits, no `+`. |
| `national_number` | string | yes | 2–15 digits after separator removal; leading zeros significant. The canonical value is what uniqueness applies to. |

**Success — 200**

```json
{
  "registration_ref": "<opaque-reference>",
  "masked_phone": "+************34",
  "sign_in_code": "000000",
  "provider_stored": false
}
```

`sign_in_code` is present only while the code is displayable (the simulated/unconfigured state, exactly
as operation 2). When a provider is active, the random code is texted and the field is absent.
`provider_stored` says whether provider settings are stored but inactive (the honest-copy case for the
`000000` statement and the administrator reminder); it is omitted in a substituted-adapter test
composition. Only the masked phone is returned.

**Pending registration lifetime and single use.** The row has **no time expiry**, the same rule as a
started sign-in (`ADR-010`): a newer start for the same canonical number supersedes the older pending
row, and a successful operation 14 deletes the row atomically with the account insert, so a code is
consumable once. A failed code check does not consume it. There is no pending-registration listing and
no operation to inspect one.

**Refusals, in this order**

| Code | Status | Condition |
|---|---|---|
| `phone_taken` | 409 | An account already holds that canonical phone number. |
| `code_delivery_failed` | 502 | The code could not be delivered. No pending registration is stored and the request changes nothing; the person can start again. |

**Transport input errors** — `body.name`, `body.calling_code`, `body.national_number`.

---

## 5. What this interface deliberately does not have

- **No operation that lists accounts, sessions or sign-ins.** Operation 18 answers only the caller's
  own session; it cannot enumerate anyone else, and there is no operation to read another person's
  state. The design's operation catalogue is exactly the nineteen above.
- No operation exposing the clock, the delivery mode, the delivery adapter, the store, the transaction
  boundary or the refusal capability: those are composition bindings and process operations, never
  routes (`ADR-009`). There is no lockout and no rate limiting (ADR-010).
- **No server-rendered pages**: the browser client of §1.4 is a static single-page client, and the
  views part remains the only server-side response representation. The client's page structure and
  screen wording are the UX design's, not the server views'.
- **No general schema-migration mechanism** is delivered: the schema is created at first open, and a store created by a different schema is not detected at open (`docs/05-data-model.md` §5.4 governs any later migration). The one exception is the **phone canonicalisation migration** of ADR-011 Amendment 2: a pre-selector store is converted at open before serving, using `ELECTION_LEGACY_CALLING_CODE` when a legacy national number needs a calling code (§1.2). It is not a general schema migration and adds no route.

---

**End of the interface reference.** It is read with `docs/07-software-specification.md` and
`docs/07-modules.md`.
