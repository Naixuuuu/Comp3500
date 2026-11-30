/**
 * Self-test for TST-38 Check A's structural checker.
 *
 * This proves the checker itself can fail — before the delivered `src/` exists, and independently of
 * it. Each fixture is a synthetic source tree containing one deliberate violation; the check must
 * report the expected rule and fail. The positive fixture must pass. These are the checker's own
 * tests, not the recorded negative runs for the contract: those are produced against the delivered
 * build (a copy with one injected violation) and recorded with their output.
 *
 * A check that cannot fail is not a check. This file is how Check A demonstrates that it can fail
 * before anyone relies on it.
 */

import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

import { runCheckA } from './check-a-boundary.mjs';

/** A minimal passing tree: the eight parts, one emitter, only permitted edges. */
const PASSING_TREE = {
  'model/domain/phase.js': 'export function phaseOf(now, opensAt) { return now < opensAt ? "not_open" : "open"; }\n',
  'model/persistence/db.js': "import { DatabaseSync } from 'node:sqlite';\nimport { phaseOf } from '../domain/phase.js';\nexport const open = () => new DatabaseSync(':memory:');\nexport { phaseOf };\n",
  'ports/clock.js': 'export const CLOCK_PORT = "clock";\n',
  'adapters/clock.js': "import { CLOCK_PORT } from '../ports/clock.js';\nexport const clock = () => ({ kind: 'system', now: () => Date.now() });\nvoid CLOCK_PORT;\n",
  'identity/session.js': "import { phaseOf } from '../model/domain/phase.js';\nimport { open } from '../model/persistence/db.js';\nimport { CLOCK_PORT } from '../ports/clock.js';\nexport const resolve = () => ({ phaseOf, open, CLOCK_PORT });\n",
  'services/forms.js': "import { resolve } from '../identity/session.js';\nexport const list = () => resolve();\n",
  'views/view.js': 'export const render = (status, body) => ({ status, body });\n',
  'web/emitter.js': "import { render } from '../views/view.js';\nexport function emitResult(res, result) { const { status, body } = render(result.status, result.body); res.status(status).json(body); }\n",
  'web/app.js': "import express from 'express';\nimport { list } from '../services/forms.js';\nimport { emitResult } from './emitter.js';\nexport function createApp() { const app = express(); app.get('/api/forms', (req, res) => emitResult(res, { status: 200, body: list() })); return app; }\n",
  'composition/compose.js': "import { createApp } from '../web/app.js';\nimport { clock } from '../adapters/clock.js';\nexport const compose = () => ({ app: createApp(), clock: clock() });\n",
  'main.js': "import { compose } from './composition/compose.js';\nexport const main = () => compose();\n",
};

function writeTree(tree) {
  const root = mkdtempSync(join(tmpdir(), 'check-a-fixture-'));
  for (const [relativePath, content] of Object.entries(tree)) {
    const full = join(root, relativePath.split('/').join(join.sep ?? '/'));
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content, 'utf8');
  }
  return root;
}

function withFixture(overrides, assertion) {
  const root = writeTree({ ...PASSING_TREE, ...overrides });
  try {
    const result = runCheckA({ root });
    assertion(result, root);
  } finally {
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
}

function expectViolation(overrides, rule) {
  withFixture(overrides, (result) => {
    assert.equal(result.ok, false, `the fixture must fail the check; rules seen: ${result.violations.map((v) => v.rule)}`);
    assert.ok(
      result.violations.some((violation) => violation.rule === rule),
      `expected a ${rule} violation; got ${JSON.stringify(result.violations)}`,
    );
  });
}

test('Check A: the minimal passing tree passes, with exactly one emitter in the edge', () => {
  withFixture({}, (result) => {
    assert.equal(result.ok, true, `expected no violations; got ${JSON.stringify(result.violations)}`);
    assert.equal(result.emitter, 'web/emitter.js');
    assert.equal(result.responseWriters.length, 1);
    assert.ok(result.parts.edge.includes('web/app.js'));
    assert.ok(result.parts.domain.includes('model/domain/phase.js'));
  });
});

test('Check A fails when the edge imports the persistence module (B-1a)', () => {
  expectViolation(
    { 'web/handlers.js': "import { open } from '../model/persistence/db.js';\nexport const h = () => open();\n" },
    'R-PART-EDGE',
  );
});

test('Check A fails when an application service imports Express (B-2)', () => {
  expectViolation(
    { 'services/bad.js': "import express from 'express';\nexport const app = () => express();\n" },
    'R-EXPRESS',
  );
});

test('Check A fails when a second module contains a response-writing call (single emission)', () => {
  expectViolation(
    { 'web/handlers.js': "export function handler(res) { res.json({ ok: true }); }\n" },
    'R-EMITTER',
  );
});

test('Check A fails when no module writes a response (the edge could not answer)', () => {
  withFixture({ 'web/emitter.js': 'export function emitResult() { return undefined; }\n' }, (result) => {
    assert.equal(result.ok, false);
    assert.ok(result.violations.some((violation) => violation.rule === 'R-EMITTER-MISSING'), JSON.stringify(result.violations));
  });
});

test('Check A fails on a file that matches no declared part', () => {
  expectViolation({ 'misc/helpers.js': 'export const helper = 1;\n' }, 'R-UNCLASSIFIED');
});

test('Check A fails on an unresolved relative import (fail closed)', () => {
  expectViolation(
    { 'services/bad.js': "import { missing } from './does-not-exist.js';\nexport const m = missing;\n" },
    'R-UNRESOLVED-IMPORT',
  );
});

test('Check A fails on a dynamic import whose target is not a literal (fail closed)', () => {
  expectViolation(
    { 'services/dyn.js': "const name = './forms.js';\nexport const load = () => import(name);\n" },
    'R-DYNAMIC-IMPORT',
  );
});

test('Check A fails when the views import a project module outside the views part', () => {
  expectViolation(
    { 'views/bad.js': "import { phaseOf } from '../model/domain/phase.js';\nexport const p = phaseOf;\n" },
    'R-PART-EDGE',
  );
});

test('Check A fails when the domain imports a Node built-in (the domain is pure)', () => {
  expectViolation(
    { 'model/domain/bad.js': "import { createHash } from 'node:crypto';\nexport const hash = createHash;\n" },
    'R-BUILTIN-IMPORT',
  );
});

test('Check A fails when the storage driver is imported outside persistence (B-1a)', () => {
  expectViolation(
    { 'services/store.js': "import { DatabaseSync } from 'node:sqlite';\nexport const Database = DatabaseSync;\n" },
    'R-STORAGE-DRIVER',
  );
});

test('Check A fails when the composition root imports Express (B-2)', () => {
  expectViolation(
    { 'composition/bad.js': "import express from 'express';\nexport const make = () => express();\n" },
    'R-EXPRESS',
  );
});

test('Check A fails when an application service imports an adapter implementation instead of a port', () => {
  expectViolation(
    { 'services/adapter-user.js': "import { clock } from '../adapters/clock.js';\nexport const c = clock;\n" },
    'R-ADAPTER-IMPORT',
  );
});

test('Check A fails when the views import a port definition', () => {
  expectViolation(
    { 'views/port-user.js': "import { CLOCK_PORT } from '../ports/clock.js';\nexport const p = CLOCK_PORT;\n" },
    'R-PORT-IMPORT',
  );
});

test('scan robustness: an import-looking string or comment is not treated as an import', () => {
  withFixture(
    {
      'views/messages.js': [
        '// import { evil } from "../model/persistence/db.js";',
        'export const text = "import { evil } from \'../model/persistence/db.js\'";',
        'export const block = `import x from "y"`;',
      ].join('\n'),
    },
    (result) => {
      assert.equal(result.ok, true, `a string or comment must not be parsed as an import: ${JSON.stringify(result.violations)}`);
    },
  );
});
