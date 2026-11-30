/**
 * TST-38 Check A as a test — the structural boundary check over the delivered source tree
 * (B-1a, B-2, and the static half of B-1b; `docs/04-architecture.md` §4.3).
 *
 * Fails closed: if the delivered source tree is absent, or the checker finds any violation, this
 * test fails with the checker's report. It never skips. The recorded negative runs for the gate are
 * produced separately (`tests/checks/record-negative-runs.mjs`) against a copy of this same tree
 * with one deliberate violation injected, because the delivered `src/` is never edited.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { runCheckA } from './check-a-boundary.mjs';
import { deliveredSourceRoot } from './support.mjs';

test('TST-38 Check A: the delivered source tree respects the boundary (B-1a, B-2, single emitter)', () => {
  const root = deliveredSourceRoot();
  assert.ok(
    root !== undefined,
    'TST-38 Check A: the delivered source tree does not exist (looked for src/server/src and src); the check cannot pass on absent code',
  );
  const result = runCheckA({ root });
  if (!result.ok) {
    const report = result.violations
      .map((violation) => `[${violation.rule}] ${violation.file}:${violation.line} — ${violation.message}`)
      .join('\n');
    assert.fail(`TST-38 Check A found ${result.violations.length} boundary violation(s) in ${root}:\n${report}`);
  }
  assert.ok(result.files > 0, 'the check must classify at least one source file; zero files would be a vacuous pass');
  assert.equal(typeof result.emitter, 'string', 'exactly one response-writing emitter must be found');
  assert.ok(result.parts.edge?.length > 0, 'the edge part must contain at least one file');
  assert.ok(result.parts.services?.length > 0, 'the application services part must contain at least one file');
  assert.ok(result.parts.persistence?.length > 0, 'the persistence part must contain at least one file');
  assert.ok(result.parts.views?.length > 0, 'the views part must contain at least one file');
  assert.ok(result.parts.domain?.length > 0, 'the domain part must contain at least one file');
  assert.ok(result.parts.identity?.length > 0, 'the identity part must contain at least one file');
  assert.ok(result.parts['ports-adapters']?.length > 0, 'the ports/adapters part must contain at least one file');
  assert.ok(result.parts.composition?.length > 0, 'the composition root must contain at least one file');
  console.log(
    `TST-38 Check A PASS — ${result.files} files, emitter=${result.emitter}, parts=${JSON.stringify(Object.fromEntries(Object.entries(result.parts).map(([part, files]) => [part, files.length])))}`,
  );
});
