/**
 * The recorded negative runs for TST-38 Check A (`docs/04-architecture.md` §4.3, §4.6).
 *
 * C-4 is satisfied only when the checks have been *observed to fail*. For every run this script:
 *   1. copies the delivered source tree to a temporary directory (the delivered `src/` is never
 *      edited — the injected violation lives only in the copy);
 *   2. injects exactly one deliberate boundary violation;
 *   3. runs the real CLI `check-a-boundary.mjs --root <copy>` and captures its stdout/stderr/exit code;
 *   4. asserts the run failed for the expected rule (a run that passes is a harness failure, not a
 *      passing check);
 *   5. removes the copy.
 * It also records the check passing on the delivered tree before and after the runs, so the evidence
 * is: PASS → deliberate violation → FAIL → tree restored → PASS.
 *
 * Usage:
 *   node tests/checks/record-negative-runs.mjs [--root <source-root>] [--out <evidence-dir>]
 *
 * Defaults: root = src/server/src (or src), out = tests/checks/negative-runs.
 */

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { deliveredSourceRoot, REPOSITORY_ROOT } from './support.mjs';

const CHECK = join(REPOSITORY_ROOT, 'tests', 'checks', 'check-a-boundary.mjs');
const DEFAULT_OUT = join(REPOSITORY_ROOT, 'tests', 'checks', 'negative-runs');

function parseArguments(argv) {
  const options = { root: undefined, out: DEFAULT_OUT };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--root') options.root = argv[++index];
    else if (argv[index] === '--out') options.out = argv[++index];
  }
  options.root = options.root === undefined ? deliveredSourceRoot() : resolve(options.root);
  options.out = resolve(options.out);
  return options;
}

function runCheck(root) {
  const result = spawnSync(process.execPath, [CHECK, '--root', root], { encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

function toPosix(path) {
  return path.split(sep).join('/');
}

/** Find the first file of a part in the delivered tree's classification, via a quick probe run. */
function classifyDelivered(root) {
  const probe = spawnSync(process.execPath, [CHECK, '--root', root, '--json'], { encoding: 'utf8' });
  try {
    const parsed = JSON.parse(probe.stdout);
    return { parts: parsed.parts, emitter: parsed.emitter, ok: parsed.ok };
  } catch {
    throw new Error(`the delivered tree could not be classified for the negative-run injections: ${probe.stdout}${probe.stderr}`);
  }
}

function firstFileOfPart(parts, part) {
  const files = parts[part] ?? [];
  if (files.length === 0) throw new Error(`the delivered tree has no file in part '${part}'; the injection cannot be built`);
  return files[0];
}

/**
 * The injections are *new files placed in a copied tree*, so no delivered source file is edited.
 * Each must make Check A fail on exactly the rule the contract names.
 */
function injections(parts) {
  const edgeDir = dirname(firstFileOfPart(parts, 'edge'));
  const persistenceFile = firstFileOfPart(parts, 'persistence');
  const serviceDir = dirname(firstFileOfPart(parts, 'services'));

  const fromEdgeToPersistence = toPosix(relative(edgeDir, persistenceFile));
  return [
    {
      name: 'check-a-1-edge-imports-persistence',
      rule: 'R-PART-EDGE',
      description: 'the edge imports the persistence module — B-1a fails',
      inject(root) {
        writeFileSync(
          join(root, ...edgeDir.split(sep), 'illegal-persistence-probe.js'),
          `// Deliberate boundary violation injected by record-negative-runs.mjs (B-1a).\n` +
            `import * as persistence from '${fromEdgeToPersistence.startsWith('.') ? fromEdgeToPersistence : `./${fromEdgeToPersistence}`}';\n` +
            `export const probe = persistence;\n`,
          'utf8',
        );
      },
    },
    {
      name: 'check-a-2-service-imports-express',
      rule: 'R-EXPRESS',
      description: 'an application service imports Express — B-2 fails',
      inject(root) {
        writeFileSync(
          join(root, ...serviceDir.split(sep), 'illegal-express-probe.js'),
          `// Deliberate boundary violation injected by record-negative-runs.mjs (B-2).\n` +
            `import express from 'express';\n` +
            `export const probe = express;\n`,
          'utf8',
        );
      },
    },
    {
      name: 'check-a-3-handler-writes-response',
      rule: 'R-EMITTER',
      description: 'a handler contains a response-writing call — the single-emission rule fails',
      inject(root) {
        writeFileSync(
          join(root, ...edgeDir.split(sep), 'illegal-handler-probe.js'),
          `// Deliberate boundary violation injected by record-negative-runs.mjs (single emitter).\n` +
            `export function illegalHandler(response) { response.json({ ok: true }); }\n`,
          'utf8',
        );
      },
    },
  ];
}

function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.root === undefined || !existsSync(options.root)) {
    console.error('record-negative-runs: the delivered source tree does not exist; nothing can be recorded');
    process.exit(2);
  }
  mkdirSync(options.out, { recursive: true });
  const classification = classifyDelivered(options.root);
  if (classification.ok !== true) {
    console.error('record-negative-runs: Check A already fails on the delivered tree; fix the build before recording negative runs');
    process.exit(2);
  }
  const runs = injections(classification.parts);
  const summary = [];

  // 1. The check passes on the delivered tree.
  const passing = runCheck(options.root);
  writeFileSync(join(options.out, 'check-a-0-pass-on-delivered.txt'), passing.stdout + passing.stderr, 'utf8');
  summary.push({ step: 'pass-on-delivered', command: `node tests/checks/check-a-boundary.mjs --root ${options.root}`, exitCode: passing.status, expected: '0 (PASS)' });
  if (passing.status !== 0) {
    console.error('record-negative-runs: the check must pass on the delivered tree before negative runs');
    process.exit(2);
  }

  // 2. Each deliberate violation, against a copy.
  for (const run of runs) {
    const copy = mkdtempSync(join(tmpdir(), `check-a-negative-${run.name}-`));
    try {
      cpSync(options.root, copy, { recursive: true });
      run.inject(copy);
      const failure = runCheck(copy);
      const evidence = `Command: node tests/checks/check-a-boundary.mjs --root <copy of delivered tree with: ${run.description}>\n\n${failure.stdout}${failure.stderr}`;
      writeFileSync(join(options.out, `${run.name}.txt`), evidence, 'utf8');
      const failedAsExpected = failure.status === 1 && failure.stdout.includes(`[${run.rule}]`);
      summary.push({
        step: run.name,
        command: `node tests/checks/check-a-boundary.mjs --root <copy>`,
        exitCode: failure.status,
        expected: `1 (FAIL on ${run.rule})`,
        matchedExpectedRule: failedAsExpected,
      });
      if (!failedAsExpected) {
        console.error(`record-negative-runs: '${run.name}' did not fail on ${run.rule}; the check is not falsifiable for this rule`);
        console.error(failure.stdout + failure.stderr);
        process.exit(2);
      }
    } finally {
      rmSync(copy, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
    }
  }

  // 3. The delivered tree passes again (the violation was in the copy only).
  const restored = runCheck(options.root);
  writeFileSync(join(options.out, 'check-a-4-restored-pass.txt'), restored.stdout + restored.stderr, 'utf8');
  summary.push({ step: 'restored-pass', command: `node tests/checks/check-a-boundary.mjs --root ${options.root}`, exitCode: restored.status, expected: '0 (PASS)' });
  if (restored.status !== 0) {
    console.error('record-negative-runs: the delivered tree does not pass after the negative runs; it was modified?');
    process.exit(2);
  }

  writeFileSync(
    join(options.out, 'check-a-summary.json'),
    JSON.stringify({ recordedAt: new Date().toISOString(), root: options.root, runs: summary }, null, 2),
    'utf8',
  );
  for (const entry of summary) {
    console.log(`${entry.step}: exit ${entry.exitCode} (expected ${entry.expected})`);
  }
  console.log(`recorded to ${options.out}`);
}

const invokedDirectly =
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) main();
