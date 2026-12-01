/**
 * The remembered choice (CR-D23) is a browser fact: the client module writes and reads it in
 * localStorage keyed by the form reference, and no server source knows the word.
 */

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import { rememberedChoice, rememberChoice } from '../../src/client/src/lib/remembered-choice.js';

const PROJECT_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function installStorage() {
  const values = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => (values.has(key) ? values.get(key) : null),
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key),
      clear: () => values.clear(),
    },
  };
  return values;
}

test('remembered choice: per form, client-only, malformed values are no memory', () => {
  const values = installStorage();
  rememberChoice('form-a', 'Candidate A');
  rememberChoice('form-b', 'Candidate B');
  assert.equal(rememberedChoice('form-a'), 'Candidate A');
  assert.equal(rememberedChoice('form-b'), 'Candidate B');
  assert.equal(rememberedChoice('form-c'), null);
  assert.equal(values.size, 2);

  window.localStorage.setItem('election.remembered-choice.form-a', '{not json');
  assert.equal(rememberedChoice('form-a'), null);
  window.localStorage.setItem('election.remembered-choice.form-a', JSON.stringify({ label: '' }));
  assert.equal(rememberedChoice('form-a'), null);
  window.localStorage.setItem('election.remembered-choice.form-a', JSON.stringify({ other: 'x' }));
  assert.equal(rememberedChoice('form-a'), null);

  // A blocked storage must never break the vote.
  window.localStorage.setItem = () => {
    throw new Error('quota');
  };
  assert.doesNotThrow(() => rememberChoice('form-c', 'Candidate C'));
  delete globalThis.window;
});

test('remembered choice: no server source reads or writes the browser memory', () => {
  const root = join(PROJECT_ROOT, 'src', 'server', 'src');
  const files = [];
  function walk(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith('.js')) files.push(path);
    }
  }
  walk(root);
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    assert.equal(/localStorage|sessionStorage|remembered-choice|rememberedChoice/.test(source), false, file);
  }
});
