# 4 System design

The design is organised around the rules that make a vote count, not the screens that operate them. A *form* is one contest with options and a voting window; a *ballot* is one recorded choice.

## 4.1 Domain rules first

The rules live in three modules under `app/server/src/domain/`. `window.js` decides when a form may accept a ballot and how much time is left; `eligibility.js` decides whether this voter may vote and whether the option belongs to the form; `tally.js` counts decrypted choices and reports any it cannot attribute. None of the three imports anything — no database handle, no HTTP object, no crypto primitive and no clock — because every decision is a function of values passed in, with `now` explicit where time matters.

That is what makes the rules testable at any instant. The domain tests never open a database: they build a form value, call the rules at a chosen instant and one millisecond either side of it, and assert the boundary directly ("exactly on closes_at the window is already ended"). A rule change is one module and one test.

## 4.2 The data model

Eight tables hold the data. `users` holds the account — unique username, name, phone, scrypt password hash, role (`voter` or `admin`), failure counter. `forms` holds the contest, its status (`draft`, `open`, `closed`) and the voting window. `options` holds one choice, foreign-keyed to its form. `roll` is keyed by `(form_id, user_id)` with a nullable `voted_at`. `ballots` holds the choice as three ciphertext columns, a per-form voter hash and a unique receipt. `audit` is the append-only trail; `sessions` holds server-side tokens; `otp` holds one-time challenges. Foreign keys are enforced, with cascading deletes.

The class model of the persistent entities shows the two decisions behind this schema: no association between a voter and a ballot, and "has voted" on the roll, not the user. The audit trail is the third deliberate choice: it has no foreign key to users or forms, so deleting an account cannot delete the record of what it did, and `audit.js` contains only insert and list statements.

## 4.3 Three load-bearing decisions

**A ballot carries no user id.** `ballots` has no `user_id` column; it stores `voter_hash`, an HMAC-SHA256 of the form id and the voter's username under `APP_KEY` (`crypto.js`). The hash detects a duplicate and, without the key, does not identify the voter, so a database dump alone does not tie a choice to a name. The API test asserts the column is absent and the value looks like a hash; anonymity itself no test can prove.

**The roll is keyed by form.** With key `(form_id, user_id)`, "once" means once per form — the only reading that works when several forms exist at once (CR-1), and what the customer asked for (CR-6). The roll is the enforcement point and the ballot is the evidence; a unique index on `(form_id, voter_hash)` is a second, database-level guard, so no service bug can write a second ballot. The administrator's form detail computes the invariant that ballots never exceed voters marked as voted, instead of trusting the writer.

**The window is a pure function on an injected clock.** `canAcceptVotes` combines two controls: the form's status must be `open`, and the clock must be inside `[opens_at, closes_at]`. Exactly `opens_at` is open; exactly `closes_at` is ended — the customer's rule that voting stops when the countdown reaches zero. The same phase value drives the form view's `remainingMs`: time to opening, then to closing. With `now` injected, both boundaries are unit tests, and the server re-evaluates the window on every ballot instead of trusting a client timer.

## 4.4 One transaction per ballot

`castBallot` runs in one `IMMEDIATE` transaction, and the sequence model of a cast follows this order. `BEGIN IMMEDIATE` takes the write lock before the first read, so the read-check-write sequence cannot interleave with another writer, and the unique index backs it at the database. Inside, the service reads the form and applies `canAcceptVotes`, reads the voter and the roll and calls `checkEligibility`, reads the options and calls `checkOption`, encrypts, inserts the ballot, sets `roll.voted_at` and writes the audit entry, then commits. Either both writes land or neither does. A refusal is audited after the rollback through `recordQuietly`, so it survives, and an audit failure cannot replace the refusal the voter receives.

## 4.5 The SMS transport boundary

The one-time password goes through `sendOtp`, which returns the same `{ok, id, error, mode}` shape for every transport, so callers never branch on it. `SMS_MODE` selects one of three: `mock`, the default, captures messages in memory (`captured()` exposes them), so tests can assert what would have been sent and an accidental run sends nothing; `textbelt_test` makes a real HTTPS call with the key suffixed `_test`, the provider's documented way to validate without spending quota; `textbelt` delivers, release only. A transport error returns `ok:false`; sign-in is then refused with `sms_failed` and audited rather than pretending the code arrived. The code is returned only in `mock` mode, and the contract test builds the request without sending it, checking the documented parameters and responses.

## 4.6 Two designs that were rejected

A **single flag on the user** was the first design recorded in the earlier architecture notes. It cannot work: "has voted" is a property of a relation to one form, not of the person, so a column on `users` cannot say which form was voted in, and one flag per form would be the roll with a worse name.

The **previous service-layer-per-feature structure** is the other rejected shape. In `legacy/server/src/services/` each feature owned its service and rules sat inside the functions that queried and transacted: casting checked the window and roll inline, counting did its own arithmetic after decryption, and the window check appeared twice. It worked, but the eligibility and counting rules were only exercisable through database-bound functions, and boundary tests used wall-clock-relative dates. The redesign keeps services as orchestrators and gives each decision one pure home.
