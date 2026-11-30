/**
 * Harness smoke test.
 *
 * This test is not an acceptance criterion; it proves the harness can do the four things every
 * other test needs: start the composition, provision the administrator out-of-band, hold a session
 * cookie, and read the store directly while the server is running. If the harness is broken, this
 * fails before the acceptance tests do, so a red suite is not misread.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rowCount, tableNames, withStore } from './helpers/store.js';
import { administrator, createAccount, createVotingForm, setOptions, signedInVoter } from './helpers/seed.js';
import { withSystem } from './helpers/system.js';

test('harness: system starts, provisioning works, a session works and the store is readable', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, {
      name: 'Smoke form',
      opensAt: now + 60_000,
      closesAt: now + 3_600_000,
    });
    const changed = await setOptions(admin, form.form_ref, ['One', 'Two']);
    assert.equal(changed.options.length, 2);
    context.clock.set(now + 61_000);

    await createAccount(admin, 'Smoke Voter', '+852 9000 1234');
    const voter = await signedInVoter(context, '+852 9000 1234');
    const cast = await voter.post(`/api/forms/${form.form_ref}/ballots`, {
      option_refs: [changed.options[0].option_ref],
    });
    assert.equal(cast.status, 201);

    const stored = withStore(context.storePath, (database) => ({
      tables: tableNames(database).sort(),
      ballots: rowCount(database, 'recorded_ballot'),
      rights: rowCount(database, 'ballot_right'),
    }));
    assert.equal(stored.ballots, 1, 'one ballot must be stored');
    assert.equal(stored.rights, 1, 'one who-voted row must be stored');
    assert.ok(stored.tables.includes('recorded_ballot'));
    assert.ok(stored.tables.includes('ballot_right'));
  });
});
