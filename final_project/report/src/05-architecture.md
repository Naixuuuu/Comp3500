# 5 Architecture

The server is one Express process of four layers, each calling only what is beneath it, and the layered view is drawn for this section.

## 5.1 The layers and their prohibitions

- **Routes** (`src/routes/`, wired in `src/index.js`) parse the request, apply the guard, call one service and pass errors to the error middleware. They contain no rule decision, SQL, crypto or clock read; the modules import only Express, the services and the auth middleware.
- **Services** (`src/services/`) query through `db.js`, call the domain for decisions, own the transaction boundary and write audit entries. They must not restate a rule the domain decides: `voteService` calls `canAcceptVotes`, `checkEligibility` and `checkOption` rather than comparing fields.
- **Domain** (`src/domain/`) decides from values passed in, `now` included. It must not import the database, HTTP, crypto or the system clock, and it imports nothing at all.
- **Data** (`src/db.js`) holds the schema, the connection, the `inTransaction` primitive and the demo seed. It must not decide eligibility, window or ordering.

The service layer has two downward dependencies, not one: decisions come from the domain and storage from `db.js`, so no rule hides a query. `index.js` serves the API and, when built, the client bundle, so there is no cross-origin configuration; the administrator guard is mounted in `routes/admin.js` itself, where a route added later cannot miss it.

## 5.2 Where the security-critical assets live

`APP_KEY` is defined in `config.js` and imported only by `crypto.js`; ciphertext is the only form a choice takes in the database, written and read only by `encrypt` and `decrypt`. Plaintext choices exist only inside `castBallot` and the two decryption paths, which reduce them to counts; no endpoint returns an option id or label from a ballot — the receipt lookup returns only whether it was recorded, the form title and the time. Passwords are salted scrypt hashes compared in constant time; one-time passwords expire after five minutes and are single use; phone numbers are masked before leaving the process. The assets sit in the inner layers: a compromised client gains the powers of the signed-in user, not the stored ballots.

## 5.3 Trade-offs accepted

- **Single writer.** One SQLite writer and `BEGIN IMMEDIATE` serialise writes — the simplest way to hold the single-vote rule — but a second node would contend for the lock; the duplicate rule itself is expressed by the unique index.
- **Trusted key holder.** The key lives in the process, with an obvious development fallback that a deployment must override; whoever holds `APP_KEY` and the database can decrypt ballots and recompute the per-form hashes, so anonymity is protected against a database leak, not against the key holder.
- **Refusals audited after the rollback.** A crash between the two loses that entry; writing it inside would roll it back with the refusal.
- **SMS proven offline.** Tests never send a real text: the mock is the default and the contract test checks the documented shapes. Real delivery is release-only.
- **Residual rules in services.** Form lifecycle transitions and title and label validation remain in `formService`, so the layer rule is a design intention, not a universal invariant.

## 5.4 Reuse, at two levels

The stack reuses four libraries: Express for the HTTP server, Vue 3 for the browser client (as in the previous increment), and the Node built-ins `node:crypto` and `node:sqlite`. Everything specific to voting — the rules, the schema, the transaction, the validation — is hand-written.

Component-level reuse from `legacy/` is more substantial. The crypto module carried forward: `legacy/server/src/crypto.js` and `app/server/src/crypto.js` use the same scrypt password format, HMAC voter hash, AES-256-GCM construction and misread-proof receipt alphabet. The `inTransaction` pattern carried forward, as did the administrator's create-with-options, open/close and edit-until-closed shape. One decision was changed rather than copied: the earlier window counted exactly `closes_at` as inside, where the rewrite ends it, because the customer's countdown makes zero decisive. This is not *integration and configuration*, which assembles an off-the-shelf system and delivers the assembly. Here the delivered system is our own, built from general-purpose libraries plus components from our own earlier increment, which is reuse at library and component level (Lecture 7, p.42).
