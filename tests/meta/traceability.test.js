/**
 * Suite traceability meta-test — every designed acceptance criterion is exercised by a test, and the
 * one inspection-only criterion is recorded as such.
 *
 * This is the check that keeps M13 honest at the level of the suite itself: it reads the test design
 * table from `docs/09-verification.md`, and for every acceptance criterion whose row carries a test
 * id it requires that id to appear in a test file and, for every row that carries none, it requires
 * the row to be the recorded inspection-only criterion (AC-34.1). A criterion silently dropped from
 * the suite, or a test deleted without updating the design, fails here.
 *
 * It is not an acceptance test; it is the suite's own completeness check (charter §4 artefact A6).
 */

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { PROJECT_ROOT } from '../helpers/register.js';

const TESTS_ROOT = join(PROJECT_ROOT, 'tests');

function testSourceFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...testSourceFiles(path));
    else if (entry.name.endsWith('.js') && !entry.name.startsWith('.')) files.push(path);
  }
  return files;
}

test('suite traceability: every designed criterion has a test; only AC-34.1 has none', () => {
  const design = readFileSync(join(PROJECT_ROOT, 'docs', '09-verification.md'), 'utf8');
  const rows = design
    .split(/\r?\n/)
    .map((line) => /^\| (AC-\d+\.\d+) \| (.*)$/.exec(line))
    .filter((match) => match !== null)
    .map((match) => ({ criterion: match[1], row: match[2] }));

  assert.equal(rows.length, 73, 'the design table must have one row per acceptance criterion');
  const designed = rows.filter(({ row }) => /TST-\d+/.test(row)).map(({ criterion }) => criterion);
  const undesigned = rows.filter(({ row }) => !/TST-\d+/.test(row)).map(({ criterion }) => criterion);
  assert.equal(designed.length, 72, '72 criteria carry a designed test');
  assert.deepEqual(undesigned, ['AC-34.1'], 'AC-34.1 is the recorded inspection-only criterion');

  // The inspection for AC-34.1 must exist as a deliverable.
  const inspectionDirectory = readdirSync(join(TESTS_ROOT, 'inspection')).join('\n');
  assert.match(inspectionDirectory, /ins-1-phone-uses\.test\.js/, 'the AC-34.1 inspection (INS-1) must exist');

  const suiteSource = testSourceFiles(TESTS_ROOT)
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');

  const missing = designed.filter((criterion) => !suiteSource.includes(criterion));
  assert.deepEqual(missing, [], `designed criteria with no test in the suite: ${missing.join(', ')}`);

  // The inverse direction: every AC id mentioned in a test is a criterion of the design table.
  const mentioned = new Set(suiteSource.match(/AC-\d+\.\d+/g) ?? []);
  const known = new Set(rows.map(({ criterion }) => criterion));
  const unknown = [...mentioned].filter((criterion) => !known.has(criterion));
  assert.deepEqual(unknown, [], `tests mention criteria that are not in the design: ${unknown.join(', ')}`);

  console.log(
    `suite traceability: designed=${designed.length} undesigned=${undesigned.join(',')} mentioned=${mentioned.size} testFiles=${testSourceFiles(TESTS_ROOT).length}`,
  );
});

test('suite traceability: every requirement of record is traced to a test in the suite (M4)', () => {
  const design = readFileSync(join(PROJECT_ROOT, 'docs', '09-verification.md'), 'utf8');
  // The CR → FR → test matrix in §9.1 only: the §3.1 coverage summary also has CR rows, and reading
  // both would double-count the matrix.
  const matrixStart = design.indexOf('### 9.1 CR → FR → test');
  const matrixEnd = design.indexOf('### 9.2');
  assert.ok(matrixStart >= 0 && matrixEnd > matrixStart, 'the CR → FR → test matrix section must be found');
  const matrixSection = design.slice(matrixStart, matrixEnd);
  const matrixRows = matrixSection
    .split(/\r?\n/)
    .map((line) => /^\| (CR-\d+) \| (.*)$/.exec(line))
    .filter((match) => match !== null)
    .map((match) => ({ requirement: match[1], row: match[2] }));

  const suiteSource = testSourceFiles(TESTS_ROOT)
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');

  const requirementsOfRecord = matrixRows.filter(({ requirement }) => requirement !== 'CR-7');
  assert.equal(requirementsOfRecord.length, 12, 'the matrix must have one row per requirement of record');
  const traced = [];
  for (const { requirement, row } of requirementsOfRecord) {
    const testIds = [...new Set(row.match(/TST-\d+/g) ?? [])];
    assert.ok(testIds.length >= 1, `the requirement ${requirement} has no test id in the matrix`);
    for (const testId of testIds) {
      assert.ok(suiteSource.includes(testId), `${requirement} is traced to ${testId}, which is not in the suite`);
    }
    traced.push(requirement);
  }
  // CR-7 must stay a visible gap, not acquire a test.
  const cr7 = matrixRows.find(({ requirement }) => requirement === 'CR-7');
  assert.ok(cr7, 'the withdrawal row must remain visible');
  assert.equal(cr7.row.includes('TST-'), false, 'CR-7 is withdrawn and has no test');
  console.log(`M4 traceability: crTraced=${traced.length}/${requirementsOfRecord.length} (M1=12)`);
});
