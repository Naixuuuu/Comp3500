/**
 * The recorded negative runs required by C-3 and C-4 (`docs/04-architecture.md` §4.6).
 *
 * A boundary check that has never been observed to fail is a sentence with a filename. This script
 * produces the observation for every check:
 *
 *   1. the check passes on the delivered tree;
 *   2. one deliberate violation is injected into a **copy** of the delivered tree (the delivered
 *      `src/` is never edited);
 *   3. the check runs against the copy and must fail with the expected marker in its real output;
 *   4. the copy is removed and the check passes on the delivered tree again.
 *
 * Recorded artefacts (stdout + stderr, committed): `tests/checks/negative-runs/`
 *
 * Usage:
 *   node tests/checks/record-negative-runs.mjs [--out <evidence-dir>]
 */

import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { REPOSITORY_ROOT } from './support.mjs';

const CHECK_A = join(REPOSITORY_ROOT, 'tests', 'checks', 'check-a-boundary.mjs');
const TST_37_TEST = join(REPOSITORY_ROOT, 'tests', 'checks', 'tst-37-platform.test.js');
const CHECK_B_TEST = join(REPOSITORY_ROOT, 'tests', 'checks', 'tst-38-check-b.test.js');
const DEFAULT_OUT = join(REPOSITORY_ROOT, 'tests', 'checks', 'negative-runs');
const REPO_SERVER = join(REPOSITORY_ROOT, 'src', 'server');
const SOURCE_ROOT = join(REPO_SERVER, 'src');
const SECRET = 'negative-run-administrator-secret';

function parseArguments(argv) {
  const options = { out: DEFAULT_OUT, root: undefined, checkAOnly: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--out') options.out = resolve(argv[++index]);
    else if (argv[index] === '--root') options.root = resolve(argv[++index]);
    else if (argv[index] === '--check-a-only') options.checkAOnly = true;
  }
  options.root = options.root ?? SOURCE_ROOT;
  return options;
}

function runNode(args, environment = {}) {
  // A nested `node --test` must not inherit the parent runner's context: inherited
  // NODE_TEST_CONTEXT makes the child emit the serialized event stream instead of its report.
  const baseEnvironment = { ...process.env };
  delete baseEnvironment.NODE_TEST_CONTEXT;
  const result = spawnSync(process.execPath, args, {
    cwd: REPOSITORY_ROOT,
    env: { ...baseEnvironment, ...environment },
    encoding: 'utf8',
    timeout: 180_000,
  });
  return {
    status: result.status,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    timedOut: result.error?.code === 'ETIMEDOUT',
  };
}

function runCheckA(root) {
  const result = spawnSync(process.execPath, [CHECK_A, '--root', root], { encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

/** Copy the delivered server to a scratch directory; the copy shares the installed dependencies. */
function copyServer(destinationName) {
  const parent = mkdtempSync(join(tmpdir(), `negative-run-${destinationName}-`));
  const copy = join(parent, 'server');
  cpSync(REPO_SERVER, copy, {
    recursive: true,
    filter(source) {
      const isNodeModules = source.split(/[\\/]/).includes('node_modules');
      return !isNodeModules;
    },
  });
  try {
    symlinkSync(join(REPO_SERVER, 'node_modules'), join(copy, 'node_modules'), 'junction');
  } catch {
    cpSync(join(REPO_SERVER, 'node_modules'), join(copy, 'node_modules'), { recursive: true });
  }
  return { parent, copy };
}

function copySourceRoot(sourceRoot, destinationName) {
  const parent = mkdtempSync(join(tmpdir(), `negative-run-${destinationName}-`));
  const copy = join(parent, 'server');
  cpSync(sourceRoot, join(copy, 'src'), { recursive: true });
  return { parent, copy };
}

function removeCopy(parent) {
  rmSync(parent, { recursive: true, force: true, maxRetries: 20, retryDelay: 150 });
}

// ---------------------------------------------------------------------------------------------
// Injectable violations. Each edits a *copy*; each is the exact break §4.6 names.
// ---------------------------------------------------------------------------------------------

function injectEdgeImportsPersistence(copy) {
  const persistenceDir = join(copy, 'src', 'model', 'persistence');
  const persistenceFile = readdirFiles(persistenceDir)[0];
  const target = `../model/persistence/${persistenceFile}`;
  writeFileSync(
    join(copy, 'src', 'web', 'illegal-persistence-probe.js'),
    `// Deliberate B-1a violation injected by record-negative-runs.mjs.\nimport * as persistence from '${target.split(sep).join('/')}';\nexport const probe = persistence;\n`,
    'utf8',
  );
}

function injectServiceImportsExpress(copy) {
  writeFileSync(
    join(copy, 'src', 'services', 'illegal-express-probe.js'),
    `// Deliberate B-2 violation injected by record-negative-runs.mjs.\nimport express from 'express';\nexport const probe = express;\n`,
    'utf8',
  );
}

function injectHandlerWritesResponse(copy) {
  writeFileSync(
    join(copy, 'src', 'web', 'illegal-handler-probe.js'),
    `// Deliberate single-emitter violation injected by record-negative-runs.mjs.\nexport function illegalHandler(response) { response.json({ ok: true }); }\n`,
    'utf8',
  );
}

/** Remove one documented operation's route registration from the copy's catalogue. */
function injectRemovedRoute(copy) {
  const cataloguePath = join(copy, 'src', 'web', 'catalogue.js');
  const lines = readFileSync(cataloguePath, 'utf8').split(/\r?\n/);
  const marker = lines.findIndex((line) => line.includes('OPERATION.CREATE_VOTER_ACCOUNT'));
  if (marker === -1) throw new Error('the catalogue does not contain the operation to remove');
  let start = marker;
  while (start > 0 && !/^\s*\{\s*$/.test(lines[start])) start -= 1;
  let end = marker;
  while (end < lines.length && !/^\s*\},\s*$/.test(lines[end])) end += 1;
  if (start >= marker || end <= marker) throw new Error('the catalogue descriptor boundaries could not be found');
  lines.splice(start, end - start + 1);
  writeFileSync(cataloguePath, lines.join('\n'), 'utf8');
  return 'removed the route registration of operation 14 (create a voter account)';
}

/** Make a delivered handler fabricate a refusal with no provenance. */
function injectFabricatedRefusal(copy) {
  const formsPath = join(copy, 'src', 'services', 'forms.js');
  const source = readFileSync(formsPath, 'utf8');
  const marker = source.indexOf('function viewVotingForm');
  if (marker === -1) throw new Error('the delivered viewVotingForm operation was not found to patch');
  // Skip the destructured parameter list before locating the function body's opening brace.
  const parametersEnd = source.indexOf(')', marker);
  const brace = parametersEnd === -1 ? -1 : source.indexOf('{', parametersEnd + 1);
  if (brace === -1) throw new Error('the viewVotingForm body was not found');
  const injected =
    '{ // Deliberate B-1b violation injected by record-negative-runs.mjs: a hand-built refusal.\n' +
    "    return { kind: 'refusal', code: 'form_closed', operation: OPERATION.VIEW_VOTING_FORM };";
  writeFileSync(formsPath, source.slice(0, brace) + injected + source.slice(brace + 1), 'utf8');
  return 'viewVotingForm now returns a hand-built refusal';
}

function readdirFiles(directory) {
  return readdirSync(directory).filter((name) => name.endsWith('.js'));
}

// ---------------------------------------------------------------------------------------------
// The runs
// ---------------------------------------------------------------------------------------------

function writeEvidence(directory, name, header, result) {
  const text = [
    `# ${name}`,
    '',
    `Command: ${header.command}`,
    `Violation: ${header.violation}`,
    `Expected: exit code 1 with '${header.expectedMarker}' in the output`,
    `Observed: exit code ${result.status}${result.timedOut ? ' (timed out)' : ''}`,
    '',
    '--- stdout ---',
    result.stdout.trimEnd(),
    result.stderr.trim() === '' ? '' : '--- stderr ---',
    result.stderr.trimEnd(),
    '',
  ].join('\n');
  writeFileSync(join(directory, `${name}.txt`), text, 'utf8');
}

function main() {
  const options = parseArguments(process.argv.slice(2));
  mkdirSync(options.out, { recursive: true });
  const summary = [];
  const record = (entry) => {
    summary.push(entry);
    console.log(`${entry.name}: exit ${entry.exitCode} (expected ${entry.expected})`);
  };

  // ---- 0. The checks pass on the delivered tree ---------------------------------------------
  const sourceRoot = options.root;
  const baselineA = runCheckA(sourceRoot);
  writeFileSync(join(options.out, 'check-a-0-pass-on-delivered.txt'), baselineA.stdout + baselineA.stderr, 'utf8');
  record({ name: 'check-a-0-pass-on-delivered', command: `node tests/checks/check-a-boundary.mjs --root ${sourceRoot}`, exitCode: baselineA.status, expected: '0' });
  if (baselineA.status !== 0) throw new Error('Check A does not pass on the delivered tree; negative runs cannot be recorded');

  if (!options.checkAOnly) {
    const baseline37 = runNode([TST_37_TEST.replace(REPOSITORY_ROOT + sep, '')]);
    writeFileSync(join(options.out, 'tst-37-0-pass-on-delivered.txt'), baseline37.stdout + baseline37.stderr, 'utf8');
    record({ name: 'tst-37-0-pass-on-delivered', command: 'node --test tests/checks/tst-37-platform.test.js', exitCode: baseline37.status, expected: '0' });
    if (baseline37.status !== 0) throw new Error('TST-37 does not pass on the delivered tree; negative runs cannot be recorded');

    const baselineB = runNode([CHECK_B_TEST.replace(REPOSITORY_ROOT + sep, '')]);
    writeFileSync(join(options.out, 'tst-38-check-b-0-pass-on-delivered.txt'), baselineB.stdout + baselineB.stderr, 'utf8');
    record({ name: 'tst-38-check-b-0-pass-on-delivered', command: 'node --test tests/checks/tst-38-check-b.test.js', exitCode: baselineB.status, expected: '0' });
    if (baselineB.status !== 0) throw new Error('TST-38 Check B does not pass on the delivered tree; negative runs cannot be recorded');
  }

  // ---- Check A: three structural violations -------------------------------------------------
  const checkAInjections = [
    { name: 'check-a-1-edge-imports-persistence', rule: 'R-PART-EDGE', inject: injectEdgeImportsPersistence, violation: 'the edge imports the persistence module (B-1a)' },
    { name: 'check-a-2-service-imports-express', rule: 'R-EXPRESS', inject: injectServiceImportsExpress, violation: 'an application service imports Express (B-2)' },
    { name: 'check-a-3-handler-writes-response', rule: 'R-EMITTER', inject: injectHandlerWritesResponse, violation: 'a handler contains a response-writing call (single emission)' },
  ];
  for (const injection of checkAInjections) {
    const copy = copySourceRoot(sourceRoot, injection.name);
    try {
      injection.inject(copy.copy);
      const result = runCheckA(join(copy.copy, 'src'));
      writeEvidence(options.out, injection.name, {
        command: `node tests/checks/check-a-boundary.mjs --root <copy of delivered src with: ${injection.violation}>`,
        violation: injection.violation,
        expectedMarker: `[${injection.rule}]`,
      }, result);
      const failedAsExpected = result.status === 1 && result.stdout.includes(`[${injection.rule}]`);
      record({ name: injection.name, command: 'node tests/checks/check-a-boundary.mjs --root <copy>', exitCode: result.status, expected: `1 with ${injection.rule}`, matched: failedAsExpected });
      if (!failedAsExpected) throw new Error(`${injection.name} did not fail on ${injection.rule}: ${result.stdout}${result.stderr}`);
    } finally {
      removeCopy(copy.parent);
    }
  }

  if (!options.checkAOnly) {
    // ---- TST-37: one documented operation's route registration removed -------------------------
    {
      const copy = copyServer('tst-37-removed-route');
      try {
        const description = injectRemovedRoute(copy.copy);
        const result = runNode([TST_37_TEST.replace(REPOSITORY_ROOT + sep, '')], { ELECTION_CHECK_SERVER_ROOT: copy.copy });
        writeEvidence(options.out, 'tst-37-1-removed-route', {
          command: 'ELECTION_CHECK_SERVER_ROOT=<copy> node --test tests/checks/tst-37-platform.test.js',
          violation: description,
          expectedMarker: 'docs/08-api.md disagree',
        }, result);
        const failedAsExpected = result.status !== 0 && (result.stdout + result.stderr).includes('docs/08-api.md disagree');
        record({ name: 'tst-37-1-removed-route', command: 'ELECTION_CHECK_SERVER_ROOT=<copy> node --test tests/checks/tst-37-platform.test.js', exitCode: result.status, expected: '1 with documented/route disagreement', matched: failedAsExpected });
        if (!failedAsExpected) throw new Error(`tst-37-1 did not fail as expected: ${result.stdout}${result.stderr}`);
      } finally {
        removeCopy(copy.parent);
      }
    }

    // ---- Check B: a fabricated refusal --------------------------------------------------------
    {
      const copy = copyServer('check-b-fabricated-refusal');
      try {
        const description = injectFabricatedRefusal(copy.copy);
        const result = runNode([CHECK_B_TEST.replace(REPOSITORY_ROOT + sep, '')], { ELECTION_CHECK_SERVER_ROOT: copy.copy });
        writeEvidence(options.out, 'tst-38-check-b-1-fabricated-refusal', {
          command: 'ELECTION_CHECK_SERVER_ROOT=<copy> node --test tests/checks/tst-38-check-b.test.js',
          violation: description,
          expectedMarker: 'fault',
        }, result);
        const combined = result.stdout + result.stderr;
        const failedAsExpected = result.status !== 0 && combined.includes('fault');
        record({ name: 'tst-38-check-b-1-fabricated-refusal', command: 'ELECTION_CHECK_SERVER_ROOT=<copy> node --test tests/checks/tst-38-check-b.test.js', exitCode: result.status, expected: '1 with fault classification', matched: failedAsExpected });
        if (!failedAsExpected) throw new Error(`tst-38-check-b-1 did not fail as expected: ${combined}`);
      } finally {
        removeCopy(copy.parent);
      }
    }

  }

  // ---- Restored: all three checks pass again on the delivered tree ---------------------------
  const restoredA = runCheckA(sourceRoot);
  writeFileSync(join(options.out, 'check-a-4-restored-pass.txt'), restoredA.stdout + restoredA.stderr, 'utf8');
  record({ name: 'check-a-4-restored-pass', command: `node tests/checks/check-a-boundary.mjs --root ${sourceRoot}`, exitCode: restoredA.status, expected: '0' });
  let restored37;
  let restoredB;
  if (!options.checkAOnly) {
    restored37 = runNode([TST_37_TEST.replace(REPOSITORY_ROOT + sep, '')]);
    writeFileSync(join(options.out, 'tst-37-2-restored-pass.txt'), restored37.stdout + restored37.stderr, 'utf8');
    restoredB = runNode([CHECK_B_TEST.replace(REPOSITORY_ROOT + sep, '')]);
    writeFileSync(join(options.out, 'tst-38-check-b-2-restored-pass.txt'), restoredB.stdout + restoredB.stderr, 'utf8');
    record({ name: 'tst-37-2-restored-pass', command: 'node --test tests/checks/tst-37-platform.test.js', exitCode: restored37.status, expected: '0' });
    record({ name: 'tst-38-check-b-2-restored-pass', command: 'node --test tests/checks/tst-38-check-b.test.js', exitCode: restoredB.status, expected: '0' });
  }
  if (restoredA.status !== 0 || (restored37 !== undefined && restored37.status !== 0) || (restoredB !== undefined && restoredB.status !== 0)) {
    throw new Error('a check does not pass again after the negative runs; the delivered tree was modified');
  }

  writeFileSync(
    join(options.out, 'summary.json'),
    JSON.stringify({ recordedAt: new Date().toISOString(), deliveredSourceRoot: sourceRoot, mode: options.checkAOnly ? 'check-a-only' : 'full', runs: summary }, null, 2),
    'utf8',
  );
  console.log(`recorded to ${options.out}`);
}

main();
