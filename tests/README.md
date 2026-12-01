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

## Status of this round (v0.1.0)

- Whole suite: 178 tests, 178 pass — `node --test "tests/**/*.test.js"`.
- Acceptance: 72 API tests (one per acceptance criterion of `docs/02-specification.md` §3) plus 11 interface tests; all passing.
  The one acceptance criterion without a test is **AC-34.1**, which its requirement defines as
  inspection-only (`docs/02` §7.2 NE-1); it is listed as a gap in `docs/09-verification.md`, never
  silently skipped.
- Checks: 19 tests, including Check A's self-tests and the negative-run recorder's self-test; TST-37,
  Check A and Check B pass on the delivered tree (and on the Vue client build), and all three checks
  have recorded failing runs in `tests/checks/negative-runs/`.
- Interface: 11 tests in `tests/acceptance/tst-interface-client.test.js` drive the delivered Vue client
  in a real Chromium browser (Edge over the DevTools protocol) for the criteria whose evidence is the
  screen, plus public registration (CR-16) and the honesty statements at their point of use. `node tests/browser/measure-a11y.mjs` remeasures the 33 accessibility checks of
  `docs/10-ux-design.md` §8 and writes `tests/browser/evidence/`.

