/**
 * Self-test for the negative-run recording harness.
 *
 * The contract requires the checks' failing runs to be recorded and committed. This test proves the
 * recording harness itself works before it is pointed at the delivered build: it builds a synthetic
 * passing tree, runs `record-negative-runs.mjs` against it, and asserts the recorded evidence is
 * PASS → three deliberate violations each failing on their expected rule → PASS again.
 *
 * A recorder that cannot record a failing run would produce a directory of green text — exactly the
 * failure mode C-4 is written against.
 */

import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { mkdirSync } from 'node:fs';

const CHECKS_DIR = dirname(fileURLToPath(import.meta.url));
const RECORDER = join(CHECKS_DIR, 'record-negative-runs.mjs');

/** The same minimal passing tree the Check A self-test uses. */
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
  const root = mkdtempSync(join(tmpdir(), 'negative-runs-fixture-'));
  for (const [relativePath, content] of Object.entries(tree)) {
    const full = join(root, ...relativePath.split('/'));
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, content, 'utf8');
  }
  return root;
}

test('record-negative-runs: records pass, three expected failures, then pass again', () => {
  const root = writeTree(PASSING_TREE);
  const output = mkdtempSync(join(tmpdir(), 'negative-runs-out-'));
  try {
    const result = spawnSync(process.execPath, [RECORDER, '--root', root, '--out', output], { encoding: 'utf8' });
    assert.equal(result.status, 0, `the recorder must succeed: ${result.stdout}${result.stderr}`);

    const files = readdirSync(output).sort();
    assert.ok(files.includes('check-a-0-pass-on-delivered.txt'), `missing pass evidence: ${files.join(', ')}`);
    assert.ok(files.includes('check-a-4-restored-pass.txt'), 'missing restored-pass evidence');
    assert.ok(files.includes('tst-37-1-removed-route.txt'), 'missing TST-37 negative-run evidence');
    assert.ok(files.includes('tst-38-check-b-1-fabricated-refusal.txt'), 'missing Check B negative-run evidence');
    assert.ok(files.includes('summary.json'), 'missing summary');

    const summary = JSON.parse(readFileSync(join(output, 'summary.json'), 'utf8'));
    assert.equal(summary.runs.length, 11, 'expected three baselines, five deliberate violations, three restored passes');
    assert.equal(summary.runs[0].exitCode, 0);
    assert.equal(summary.runs.at(-1).exitCode, 0);
    for (const step of ['check-a-1-edge-imports-persistence', 'check-a-2-service-imports-express', 'check-a-3-handler-writes-response', 'tst-37-1-removed-route', 'tst-38-check-b-1-fabricated-refusal']) {
      const run = summary.runs.find((entry) => entry.name === step);
      assert.ok(run !== undefined, `missing run ${step}`);
      assert.equal(run.exitCode, 1, `${step} must exit 1`);
      assert.equal(run.matched, true, `${step} must fail on its documented marker`);
    }

    // The failing evidence must contain an actual violation line, not just an exit code.
    const failing = readFileSync(join(output, 'check-a-2-service-imports-express.txt'), 'utf8');
    assert.match(failing, /\[R-EXPRESS\]/, 'the recorded failing output must show the R-EXPRESS violation');
    assert.match(failing, /RESULT: FAIL/);
    const removedRoute = readFileSync(join(output, 'tst-37-1-removed-route.txt'), 'utf8');
    assert.match(removedRoute, /docs\/08-api\.md disagree/, 'the TST-37 evidence must show the documented/route disagreement');
    const fabricated = readFileSync(join(output, 'tst-38-check-b-1-fabricated-refusal.txt'), 'utf8');
    assert.match(fabricated, /fault/, 'the Check B evidence must show the fabricated refusal classified as a fault');
  } finally {
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
    rmSync(output, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});
