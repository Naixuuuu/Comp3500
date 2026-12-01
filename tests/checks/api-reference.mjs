/**
 * The parsed interface reference — `docs/08-api.md` is the register the checks compare the build
 * against. Shared by TST-37 and TST-38 Check B so both read the same document the same way.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

import { REPOSITORY_ROOT } from './support.mjs';

export const API_REFERENCE_PATH = join(REPOSITORY_ROOT, 'docs', '08-api.md');

export function readApiReference() {
  return readFileSync(API_REFERENCE_PATH, 'utf8');
}

function sectionBetween(text, startHeading, endHeading) {
  const start = text.indexOf(startHeading);
  assert.ok(start >= 0, `docs/08-api.md is missing the section '${startHeading}'`);
  const end = text.indexOf(endHeading, start + startHeading.length);
  assert.ok(end > start, `docs/08-api.md section '${startHeading}' is not terminated by '${endHeading}'`);
  return text.slice(start, end);
}

/** The seventeen documented operations, from `docs/08-api.md` §3. */
export function parseDocumentedOperations(apiReference) {
  const section = sectionBetween(apiReference, '## 3. The operation list', '## 4. The operations');
  const operations = [];
  for (const line of section.split(/\r?\n/)) {
    const match = /^\|\s*(\d+)\s*\|\s*([^|]*?)\s*\|\s*`([A-Z]+)`\s*\|\s*`([^`]+)`\s*\|.*\|\s*(.*?)\s*\|$/.exec(line);
    if (match === null) continue;
    const refusals = [...match[5].matchAll(/`([a-z_]+)`/g)].map((entry) => entry[1]);
    operations.push({
      number: Number(match[1]),
      name: match[2],
      method: match[3],
      path: match[4],
      refusals,
    });
  }
  // Seventeen operations, sixteen refusal codes: operation 17 (sign out) is not an entitlement decision
  // and introduces no new refusal. The two numbers are allowed to differ, and the check says so.
  assert.equal(operations.length, 17, `docs/08-api.md §3 must list seventeen operations; parsed ${operations.length}`);
  return operations;
}

/** The refusal-code → HTTP status map, from `docs/08-api.md` §2.3. */
export function parseRefusalStatuses(apiReference) {
  const section = sectionBetween(apiReference, '### 2.3 Refusals', '### 2.4 Transport-level input errors');
  const statuses = new Map();
  for (const line of section.split(/\r?\n/)) {
    const match = /^\|\s*`([a-z_]+)`\s*\|\s*(\d{3})\s*\|/.exec(line);
    if (match !== null) statuses.set(match[1], Number(match[2]));
  }
  assert.equal(statuses.size, 16, `docs/08-api.md §2.3 must list the sixteen refusal codes; parsed ${statuses.size}`);
  return statuses;
}

/** Each operation's documented success status, from the `**Success — NNN**` line in its §4 section. */
export function parseSuccessStatuses(apiReference, operations) {
  const successStatuses = new Map();
  for (let index = 0; index < operations.length; index += 1) {
    const heading = `### 4.${index + 1} `;
    const start = apiReference.indexOf(heading);
    assert.ok(start >= 0, `docs/08-api.md is missing the section for operation ${index + 1} ('${heading}')`);
    const nextHeading = index + 1 < operations.length ? `### 4.${index + 2} ` : '## 5. ';
    const end = apiReference.indexOf(nextHeading, start + heading.length);
    assert.ok(end > start, `docs/08-api.md section ${index + 1} is not terminated`);
    const section = apiReference.slice(start, end);
    const match = /Success\s*[—-]\s*(\d{3})/.exec(section);
    assert.ok(match !== null, `docs/08-api.md operation ${index + 1} does not state a success status`);
    successStatuses.set(operations[index].number, Number(match[1]));
  }
  return successStatuses;
}
