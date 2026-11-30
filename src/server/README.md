# The election system: server and browser client

The delivered system for the COMP 3500SEF voting application: the server and the browser client, in
one process and one command. The client is the interface `docs/06-ux-design.md` specifies; the JSON
API is `docs/08-api.md`; the module documentation is `docs/07-modules.md` at the repository root.

- **Runtime:** Node 24 or later (`node:sqlite` and the built-in test runner need it).
- **Runtime dependencies:** none. The brief permits one (`express`); it is not needed, because
  `node:http` covers the routing surface and the client is native ES modules and the DOM. No install
  step, no build step and no framework.
- **Store:** one SQLite file per installation, opened by the single server process.
- **One command runs everything:** `node src/main.js` starts the server, the JSON API and the client;
  open the printed address in a browser.

## Layout

```
package.json                    start / test / provisioning scripts
src/main.js                     the runnable release command (server + client)
src/provision-administrator.js  the out-of-band administrator provisioning command
src/domain/                     pure rules and value types (no store, no clock, no transport)
src/application/                the operations, ports and the transaction retry rule
src/infrastructure/             store, clock, random, delivery, observer, pending-code adapters
src/web/                        the server's presentation layer: HTTP API, routes, wire formats,
                                static serving of the browser client
src/composition/                configuration, the programmatic entry point and the release factory
```

The browser client is at the repository root in `src/web/` (shell, stylesheet and the client modules
under `src/web/assets/`), and the server serves it from there; `ELECTION_CLIENT_DIR` can point
elsewhere. The two `src/web` directories are different things: the one inside `src/server/` is the
server's presentation layer, and `src/web/` is the browser client.

## Commands (from `src/server/`)

```sh
# 1. Provision the one administrator identity into the store. No secret is shipped; supply one.
ELECTION_ADMINISTRATOR_SECRET='choose-a-secret' node src/provision-administrator.js

# 2. Start the whole system. Prints the binding report and the address to open in a browser.
ELECTION_STORE_PATH='data/election.sqlite' ELECTION_HTTP_PORT=3000 node src/main.js

# 3. Check which bindings the release configuration would use, without listening or opening the store.
node src/main.js --check-bindings

# 4. Run the automated test suite (owned by dv-verify; tests/ lives at the repository root).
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
| `ELECTION_CLIENT_DIR` | the delivered `src/web/` | The browser client directory the server serves. |
| `ELECTION_DELIVERY_ROUTE` | `simulated` | `simulated` until release, `release` at release (FR-23, FR-26). |
| `ELECTION_SMS_ACCOUNT_SID` | — required at release | The text-message service's account identifier. |
| `ELECTION_SMS_AUTH_TOKEN` | — required at release | The text-message service's authentication token. No default; never in source. |
| `ELECTION_SMS_FROM` | — required at release | The sending number the service documents. |
| `ELECTION_SMS_MESSAGE_TEMPLATE` | — required at release | The message wording with a `{code}` placeholder. Wording belongs to the UX design, so it is configuration, not source. |
| `ELECTION_SMS_ENDPOINT` | `https://api.twilio.com` | The service endpoint; the request shape is documented in `docs/08-api.md`. |
| `ELECTION_ADMINISTRATOR_SECRET` | — required for provisioning | The administrator secret, read only by `src/provision-administrator.js`. |

## Operating model

- **One process, one store.** One server process per store file (ADR-9). The process serves the JSON
  API and the client; stopping it and starting it again against the same path preserves every record.
  There is no reset, no migration step and no backup in the delivered code (both out of scope, and
  stated as such in the design).
- **The client has no build step.** Requests under `/api/` go to the sixteen documented operations;
  everything else is the client. An extensionless path is a client route, so a deep link such as
  `/forms/{form_ref}` works on reload. The client's timer source is a composition binding served in
  `/assets/boot.js`: the real timer in the release composition, a frozen timer only in a test
  composition.
- **The store is the delivered SQLite file.** For the inspection criteria, open it read-only with
  `node:sqlite` (`new DatabaseSync(path, { readOnly: true })`) — the same engine and file the server
  uses. The schema is in `src/infrastructure/store/schema.js`; `recorded_ballot` and `ballot_right`
  are `WITHOUT ROWID`, so the engine carries no implicit ordinal on them.
- **The test composition is programmatic.** A harness imports `startSystem` from
  `src/composition/create-system.js`, supplies `store.path` and optionally a controllable clock, a
  failing delivery adapter, a random source, a pausable transaction observer or a frozen client
  timer, and receives the running system with handles to the bound adapters, a binding report, and
  `start`/`stop` operations. See `docs/07-modules.md` §9 for where each arrangement of
  `docs/09b-test-constraints.md` is provided.
- **Seams are not reachable through the interface.** No route and no screen reads or sets the clock,
  selects a delivery outcome, pauses a transaction or inspects the store.
