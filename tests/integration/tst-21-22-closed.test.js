/**
 * TST-21 and TST-22 — no ballot once the countdown reaches zero, and no reopening (CR-9; AC-21.1,
 * AC-21.2, AC-22.1, AC-22.2).
 *
 * Both criteria are about a state change with no administrator action: at the closing instant the
 * server decides from its one sampled instant, so the ballot is refused even though nothing else
 * happened. The assertions read the stored ballot count and the stored form row, not only the code.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { expectRefusal, expectSuccess } from '../helpers/http.js';
import {
  administrator,
  castBallot,
  createVotingForm,
  instantText,
  setOptions,
  signedInVoter,
} from '../helpers/seed.js';
import { ballotCountFromStore, snapshotStore, withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

test('TST-21/AC-21.1 and AC-21.2: no ballot at or after the closing instant, without administrator action', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const opensAt = now + 60_000;
    const closesAt = now + 120_000;
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt, closesAt });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    await admin.post('/api/accounts', { name: 'Voter One', phone_number: '+852 9000 1401' });
    await admin.post('/api/accounts', { name: 'Voter Two', phone_number: '+852 9000 1402' });
    context.clock.set(opensAt + 1000);
    const voterOne = await signedInVoter(context, '+852 9000 1401');
    const voterTwo = await signedInVoter(context, '+852 9000 1402');
    expectSuccess(await castBallot(voterOne, form.form_ref, [withOptions.options[0].option_ref]), 201);
    const countBefore = withStore(context.storePath, (database) => ballotCountFromStore(database, form.form_ref));

    // AC-21.1: the closing instant itself. No administrator action occurs between the observations;
    // only the controllable clock moves.
    context.clock.set(closesAt);
    expectRefusal(await castBallot(voterTwo, form.form_ref, [withOptions.options[1].option_ref]), 'form_closed');
    assert.equal(
      withStore(context.storePath, (database) => ballotCountFromStore(database, form.form_ref)),
      countBefore,
      'no ballot may be recorded at the closing instant',
    );

    // AC-21.2: after the closing instant.
    context.clock.set(closesAt + 1);
    expectRefusal(await castBallot(voterTwo, form.form_ref, [withOptions.options[1].option_ref]), 'form_closed');
    assert.equal(
      withStore(context.storePath, (database) => ballotCountFromStore(database, form.form_ref)),
      countBefore,
    );
  });
});

test('TST-22/AC-22.1 and AC-22.2: a closed form cannot be reopened by any delivered change', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const opensAt = now + 60_000;
    const closesAt = now + 120_000;
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt, closesAt });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    await admin.post('/api/accounts', { name: 'Voter', phone_number: '+852 9000 1403' });
    context.clock.set(closesAt + 1); // closed
    const voter = await signedInVoter(context, '+852 9000 1403');

    const before = snapshotStore(context.storePath);

    // AC-22.1: the operation that could reopen a form — changing its closing time to a future
    // instant — is refused, and the form still accepts no ballot.
    expectRefusal(
      await admin.put(`/api/forms/${form.form_ref}/closing-time`, { closes_at: instantText(now + 900_000) }),
      'form_closed',
    );
    const storedClose = withStore(context.storePath, (database) =>
      database.prepare('SELECT closes_at FROM voting_form WHERE form_ref = ?').get(form.form_ref).closes_at,
    );
    assert.equal(storedClose, closesAt, 'the refused change must not alter the stored closing time');
    expectRefusal(await castBallot(voter, form.form_ref, [withOptions.options[0].option_ref]), 'form_closed');

    // AC-22.2: every delivered change operation is refused and the form stays closed.
    expectRefusal(
      await admin.put(`/api/forms/${form.form_ref}/options`, { options: [{ label: 'Changed' }] }),
      'form_closed',
    );
    expectRefusal(
      await admin.put(`/api/forms/${form.form_ref}/closing-time`, { closes_at: instantText(now + 900_000) }),
      'form_closed',
    );
    expectRefusal(await castBallot(voter, form.form_ref, [withOptions.options[0].option_ref]), 'form_closed');

    const after = snapshotStore(context.storePath);
    assert.deepEqual(after, before, 'no refused change and no refused ballot may change the stored state');
  });
});
