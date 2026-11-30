# The verification suite

Owned by `dv-verify`. It has two halves, and they prove different things.

## Half 1 — the C-3 and C-4 checks (`tests/checks/`)

| Check | Command | Proves |
|---|---|---|
| `TST-37` | `node --test tests/checks/tst-37-platform.test.js` | Express is a declared, installed runtime dependency; the documented start command runs on Node.js; every operation in the delivered interface reference is registered on the Express application and answered through it; no hand-rolled dispatcher answers a documented operation |
| `TST-38 Check A` | `node --test tests/checks/tst-38-check-a.test.js` | the structural boundary: eight parts, permitted import edges, Express only in the edge, persistence/storage-driver confinement, ports/adapters rules, exactly one response-writing emitter |
| `TST-38 Check B` | `node --test tests/checks/tst-38-check-b.test.js` | the behavioural boundary: the route manifest equals the catalogue, every emitted refusal was verified with minted provenance, every response went through the single emitter, and a fabricated refusal becomes a fault and fails the check |

`TST-38 Check A` is also a CLI so the recorded negative runs can point it at a copy of the delivered
tree:

```sh
node tests/checks/check-a-boundary.mjs --root src/server/src        # PASS = exit 0
node tests/checks/check-a-boundary.mjs --root <copy-with-violation> # FAIL = exit 1
```

The checker's own self-tests (`check-a-boundary-self-test.test.js`, `negative-runs-self-test.test.js`)
prove it can fail on each violation class. That is not the contract's negative-run evidence: the
recorded runs are produced against a copy of the *delivered build* by

```sh
node tests/checks/record-negative-runs.mjs
```

which writes `tests/checks/negative-runs/` — pass on the delivered tree, one failing run per
deliberate violation, then pass again with the tree untouched.

## Half 2 — the acceptance suite (`tests/acceptance/`)

One test per acceptance criterion of `docs/02-specification.md` §3, named for the criterion's test id
and acceptance-criterion number so a reader can find it. The suite drives the delivered HTTP
interface; it does not call application operations directly.

```sh
node --test "tests/acceptance/*.test.js"
node --test "tests/**/*.test.js"      # everything
```

Every test must be able to fail. The check for that is not a promise: the acceptance tests assert on
state (stored records, exact refusal codes, counts compared with the store) rather than on responses
alone, and the two platform checks have recorded failing runs.

## Evidence

`docs/09-verification.md` is the strategy and coverage record. `process/logs/dv-verify/log.md` is the
session log. The recorded commands and their output for this round are in
`tests/checks/negative-runs/` and in the log entry that cites them.
