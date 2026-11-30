# The election server

The server for the COMP 3500SEF voting system: the deliverable of `dv-impl` for the first
increment. The browser client is a later increment (`docs/06-ux-design.md` is the design it will be
built against; this round does not build it), so this package contains the HTTP interface, the
application and domain layers, the store, the adapters and the composition root — and no client.

- **Runtime:** Node 24 or later (`node:sqlite` and the built-in test runner need it).
- **Runtime dependencies:** none. The brief permits one (`express`); it is not needed, because
  `node:http` covers the routing surface, and a zero-dependency deliverable needs no install step.
- **Store:** one SQLite file per installation, opened by the single server process.
- **Module and interface documentation:** `docs/07-modules.md` and `docs/08-api.md` at the
  repository root.

## Layout

```
package.json             start / test / provisioning scripts
src/main.js              the runnable release command
src/provision-administrator.js  the out-of-band administrator provisioning command
src/domain/              pure rules and value types (no store, no clock, no transport)
src/application/         the operations, ports and the transaction retry rule
src/infrastructure/      store, clock, random, delivery, observer adapters
src/web/                 the HTTP server, routes and wire formats
src/composition/         configuration, the programmatic entry point and the release factory
```

## Commands (from `src/server/`)

```sh
# 1. Provision the one administrator identity into the store. No secret is shipped; supply one.
ELECTION_ADMINISTRATOR_SECRET='choose-a-secret' node src/provision-administrator.js

# 2. Start the server. Prints the binding report and the listening address.
ELECTION_STORE_PATH='data/election.sqlite' ELECTION_HTTP_PORT=3000 node src/main.js

# 3. Check which bindings the release configuration would use, without listening or opening the store.
node src/main.js --check-bindings

# 4. Run the automated test suite. `dv-verify` owns tests/; the tests do not exist in this increment.
node --test ../../tests
```

`npm start`, `npm run provision-administrator`, `npm run check-bindings` and `npm test` run the
same four commands.

## Configuration

All configuration comes from the environment. The development defaults are visibly not production.

| Variable | Default | Meaning |
|---|---|---|
| `ELECTION_STORE_PATH` | `data/election.sqlite` | The SQLite store file. Relative paths resolve against the working directory. |
| `ELECTION_HTTP_HOST` | `127.0.0.1` | The listening address. |
| `ELECTION_HTTP_PORT` | `3000` | The listening port. `0` asks the operating system for a free port. |
| `ELECTION_DELIVERY_ROUTE` | `simulated` | `simulated` until release, `release` at release (FR-23, FR-26). |
| `ELECTION_SMS_ACCOUNT_SID` | — required at release | The text-message service's account identifier. |
| `ELECTION_SMS_AUTH_TOKEN` | — required at release | The text-message service's authentication token. No default; never in source. |
| `ELECTION_SMS_FROM` | — required at release | The sending number the service documents. |
| `ELECTION_SMS_MESSAGE_TEMPLATE` | — required at release | The message wording with a `{code}` placeholder. Wording belongs to the UX design, so it is configuration, not source. |
| `ELECTION_SMS_ENDPOINT` | `https://api.twilio.com` | The service endpoint; the request shape is documented in `docs/08-api.md`. |
| `ELECTION_ADMINISTRATOR_SECRET` | — required for provisioning | The administrator secret, read only by `src/provision-administrator.js`. |

## Operating model

- **One process, one store.** The delivered run instructions assume one server process per store
  file (ADR-9). Stopping the process and starting it again against the same path preserves every
  record; there is no reset, no migration step and no backup in the delivered code (both out of
  scope, and stated as such in the design).
- **The store is the delivered SQLite file.** For the inspection criteria, open it read-only with
  `node:sqlite` (`new DatabaseSync(path, { readOnly: true })`) — the same engine and file the
  server uses. The schema is in `src/infrastructure/store/schema.js`; `recorded_ballot` and
  `ballot_right` are `WITHOUT ROWID`, so the engine carries no implicit ordinal on them.
- **The test composition is programmatic.** A harness imports `startSystem` from
  `src/composition/create-system.js`, supplies `store.path` and optionally a controllable clock,
  a failing delivery adapter, a random source or a pausable transaction observer, and receives the
  running system with handles to the bound adapters, a binding report, and `start`/`stop`
  operations. See `docs/07-modules.md` §9 for where each arrangement of
  `docs/09b-test-constraints.md` is provided.
- **Seams are not reachable through the interface.** No route reads or sets the clock, selects a
  delivery outcome, pauses a transaction or inspects the store.
