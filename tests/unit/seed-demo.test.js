/**
 * CR-D33: the first-start demo form is seeded once, is never re-created after deletion, and is never
 * added to a store that already has forms.
 */

import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';

import { createStore } from '../../src/server/src/model/persistence/database.js';
import { inspect, withTemporaryDirectory } from './helpers.mjs';

test('seed: a fresh store gets two labelled demo forms, options, and sample results', async () => {
  await withTemporaryDirectory(async (directory) => {
    const store = createStore({ path: join(directory, 'store.sqlite') });
    try {
      const forms = inspect(store, 'SELECT form_ref, name FROM voting_form');
      // CR-D33, revised: two demo forms, because a visitor has two questions - what does voting look
      // like, and what does a result look like. The second is closed and carries sample ballots.
      assert.equal(forms.length, 2);
      assert.deepEqual(forms.map((f) => f.form_ref).sort(), ['demo-form-results-v1', 'demo-form-v1']);
      for (const form of forms) assert.match(form.name, /^Demo: .*\(sample data/);
      assert.equal(inspect(store, 'SELECT option_ref FROM option').length, 6);
      const ballots = inspect(store, 'SELECT form_ref FROM recorded_ballot');
      assert.equal(ballots.length, 6, 'the sample result carries six ballots');
      assert.ok(ballots.every((ballot) => ballot.form_ref === 'demo-form-results-v1'));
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
      // The other demo form is untouched; the deleted one is not re-created.
      assert.equal(inspect(reopened, 'SELECT COUNT(*) AS count FROM voting_form')[0].count, 1);
      assert.equal(inspect(reopened, "SELECT seed_key FROM seed_marker WHERE seed_key = 'demo-form-v1'").length, 1);
    } finally {
      reopened.close();
    }
  });
});
