/**
 * CR-D33: the first-start demo form is seeded once, is never re-created after deletion, and is never
 * added to a store that already has forms.
 */

import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';

import { createStore } from '../../src/server/src/model/persistence/database.js';
import { inspect, withTemporaryDirectory } from './helpers.mjs';

test('seed: a fresh store gets one clearly labelled demo form and three options', async () => {
  await withTemporaryDirectory(async (directory) => {
    const store = createStore({ path: join(directory, 'store.sqlite') });
    try {
      const forms = inspect(store, 'SELECT form_ref, name FROM voting_form');
      assert.equal(forms.length, 1);
      assert.equal(forms[0].form_ref, 'demo-form-v1');
      assert.match(forms[0].name, /^Demo: .*\(sample data\)$/);
      assert.equal(inspect(store, 'SELECT option_ref FROM option').length, 3);
    } finally {
      store.close();
    }
  });
});

test('seed: a deleted demo form is never re-created', async () => {
  await withTemporaryDirectory(async (directory) => {
    const path = join(directory, 'store.sqlite');
    const first = createStore({ path });
    first.repositories.form.delete('demo-form-v1');
    first.close();
    const reopened = createStore({ path });
    try {
      assert.equal(inspect(reopened, 'SELECT COUNT(*) AS count FROM voting_form')[0].count, 0);
      assert.equal(inspect(reopened, "SELECT seed_key FROM seed_marker WHERE seed_key = 'demo-form-v1'").length, 1);
    } finally {
      reopened.close();
    }
  });
});
