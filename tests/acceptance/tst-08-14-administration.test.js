/**
 * Acceptance tests for CR-4 (`docs/02-specification.md` §3.4): administrator sign-in and the
 * administrator-only operations of creating, viewing, changing and deleting voting forms, and every
 * refusal that protects them. One test per acceptance criterion, named by its test id and criterion.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  administrator,
  ballotCount,
  castBallot,
  changeClosingTime,
  changeOptions,
  createAccount,
  createForm,
  deleteForm,
  expectRefusal,
  expectSuccess,
  seedForm,
  signedInVoter,
  storeRows,
  viewForm,
  withAcceptanceContext,
  BASE_INSTANT,
} from './support/harness.mjs';

test('TST-8 — AC-8.1: a valid administrator sign-in grants the administrator-only operations', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = await administrator(context);
    const form = await createForm(admin, {
      name: 'Admin form',
      opensAt: BASE_INSTANT + 60_000,
      closesAt: BASE_INSTANT + 3_600_000,
      optionLabels: ['One'],
    });
    assert.equal(form.name, 'Admin form');
  });
});

test('TST-8 — AC-8.2: invalid credentials are refused wrong_credentials and grant nothing', async () => {
  await withAcceptanceContext({}, async (context) => {
    const client = context.client();
    expectRefusal(await client.post('/api/administrator/sign-in', { secret: 'wrong' }), 'wrong_credentials');
    expectRefusal(
      await client.post('/api/voting-forms', {
        name: 'Refused',
        opens_at: new Date(BASE_INSTANT + 60_000).toISOString(),
        closes_at: new Date(BASE_INSTANT + 3_600_000).toISOString(),
      }),
      'not_administrator',
    );
    assert.equal(storeRows(context.storePath, 'voting_form').length, 0);
  });
});

test('TST-9 — AC-9.1: creating a form does not replace, hide or change another form', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = await administrator(context);
    const first = await createForm(admin, { name: 'First', opensAt: BASE_INSTANT + 60_000, closesAt: BASE_INSTANT + 3_600_000, optionLabels: ['A'] });
    const second = await createForm(admin, { name: 'Second', opensAt: BASE_INSTANT + 120_000, closesAt: BASE_INSTANT + 3_600_000, optionLabels: ['B'] });
    assert.notEqual(first.form_ref, second.form_ref);
    const forms = (await admin.get('/api/voting-forms')).body.forms;
    assert.equal(forms.length, 2);
    assert.deepEqual(new Set(forms.map((form) => form.name)), new Set(['First', 'Second']));
    const firstAgain = (await viewForm(admin, first.form_ref)).body.form;
    assert.deepEqual(firstAgain.options.map((option) => option.label), ['A']);
  });
});

test('TST-9 — AC-9.2: a viewed form carries its own options, opening time and closing time', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = await administrator(context);
    const created = await createForm(admin, {
      name: 'Own form',
      opensAt: BASE_INSTANT + 60_000,
      closesAt: BASE_INSTANT + 3_600_000,
      optionLabels: ['One', 'Two'],
    });
    const viewed = (await viewForm(admin, created.form_ref)).body.form;
    assert.deepEqual(viewed.options.map((option) => option.label), ['One', 'Two']);
    assert.equal(viewed.opens_at, new Date(BASE_INSTANT + 60_000).toISOString());
    assert.equal(viewed.closes_at, new Date(BASE_INSTANT + 3_600_000).toISOString());
  });
});

test('TST-9 — AC-9.3: viewing a reference that names no form is refused form_not_found', async () => {
  await withAcceptanceContext({}, async (context) => {
    const admin = await administrator(context);
    expectRefusal(await viewForm(admin, '0123456789abcdef0123456789abcdef'), 'form_not_found');
  });
});

test('TST-10 — AC-10.1: before opening, changing options adds, removes and replaces them', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form } = await seedForm(context, { labels: ['One', 'Two'] });
    const changed = await changeOptions(admin, form.form_ref, ['Two changed', 'Three']);
    assert.deepEqual(changed.options.map((option) => option.label), ['Two changed', 'Three']);
    const viewed = (await viewForm(admin, form.form_ref)).body.form;
    assert.deepEqual(viewed.options.map((option) => option.label), ['Two changed', 'Three']);
  });
});

test('TST-11 — AC-11.1: once opened, changing options is refused options_frozen and they stay', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    context.clock.set(opensAt + 1000);
    expectRefusal(await admin.put(`/api/voting-forms/${form.form_ref}/options`, { options: ['Changed'] }), 'options_frozen');
    const viewed = (await viewForm(admin, form.form_ref)).body.form;
    assert.deepEqual(viewed.options.map((option) => option.label), ['One', 'Two']);
  });
});

test('TST-12 — AC-12.1: after closing, both change operations are refused form_closed and it is unchanged', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, closesAt } = await seedForm(context, { labels: ['One', 'Two'] });
    context.clock.set(closesAt + 10_000);
    expectRefusal(await admin.put(`/api/voting-forms/${form.form_ref}/options`, { options: ['Changed'] }), 'form_closed');
    expectRefusal(
      await admin.put(`/api/voting-forms/${form.form_ref}/closing-time`, { closes_at: new Date(closesAt + 600_000).toISOString() }),
      'form_closed',
    );
    const viewed = (await viewForm(admin, form.form_ref)).body.form;
    assert.deepEqual(viewed.options.map((option) => option.label), ['One', 'Two']);
    assert.equal(viewed.closes_at, new Date(closesAt).toISOString());
  });
});

test('TST-12 — AC-12.2: after closing, a cast is refused form_closed and no ballot is recorded', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, closesAt } = await seedForm(context, { labels: ['One', 'Two'] });
    await createAccount(admin, 'Voter Closed', '+852 9000 2001');
    const voter = await signedInVoter(context, '+852 9000 2001');
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    context.clock.set(closesAt + 10_000);
    expectRefusal(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 'form_closed');
    assert.equal(ballotCount(context.storePath, form.form_ref), 0);
  });
});

test('TST-13 — AC-13.1: deleting a ballot-free form removes it and leaves other forms and ballots alone', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form } = await seedForm(context, { labels: ['One'] });
    const { form: other, opensAt } = await seedForm(context, { admin, labels: ['Other'] });
    expectSuccess(await deleteForm(admin, form.form_ref), 200);
    expectRefusal(await viewForm(admin, form.form_ref), 'form_not_found');
    const forms = (await admin.get('/api/voting-forms')).body.forms;
    assert.ok(!forms.some((listed) => listed.form_ref === form.form_ref));
    assert.ok(forms.some((listed) => listed.form_ref === other.form_ref));
    context.clock.set(opensAt + 1000);
    expectSuccess(await viewForm(admin, other.form_ref), 200);
  });
});

test('TST-13 — AC-13.2: deleting a ballot-bearing form is refused and every ballot remains recorded', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    await createAccount(admin, 'Voter Thirteen', '+852 9000 2002');
    const voter = await signedInVoter(context, '+852 9000 2002');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    expectSuccess(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 201);
    expectRefusal(await deleteForm(admin, form.form_ref), 'form_has_ballots');
    expectSuccess(await viewForm(admin, form.form_ref), 200);
    assert.equal(ballotCount(context.storePath, form.form_ref), 1);
  });
});

test('TST-14 — AC-14.1: creating a form while not an administrator is refused and creates nothing', async () => {
  await withAcceptanceContext({}, async (context) => {
    const anonymous = context.client();
    expectRefusal(
      await anonymous.post('/api/voting-forms', {
        name: 'Refused',
        opens_at: new Date(BASE_INSTANT + 60_000).toISOString(),
        closes_at: new Date(BASE_INSTANT + 3_600_000).toISOString(),
      }),
      'not_administrator',
    );
    assert.equal(storeRows(context.storePath, 'voting_form').length, 0);
  });
});

test('TST-14 — AC-14.2: changing a form while not an administrator is refused and leaves it unchanged', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form } = await seedForm(context, { labels: ['One', 'Two'] });
    const anonymous = context.client();
    expectRefusal(await anonymous.put(`/api/voting-forms/${form.form_ref}/options`, { options: ['Changed'] }), 'not_administrator');
    expectRefusal(
      await anonymous.put(`/api/voting-forms/${form.form_ref}/closing-time`, { closes_at: new Date(BASE_INSTANT + 7_200_000).toISOString() }),
      'not_administrator',
    );
    const viewed = (await viewForm(anonymous, form.form_ref)).body.form;
    assert.deepEqual(viewed.options.map((option) => option.label), ['One', 'Two']);
  });
});

test('TST-14 — AC-14.3: deleting a form while not an administrator is refused and it still exists', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form } = await seedForm(context, { labels: ['One'] });
    const anonymous = context.client();
    expectRefusal(await anonymous.delete(`/api/voting-forms/${form.form_ref}`), 'not_administrator');
    expectSuccess(await viewForm(anonymous, form.form_ref), 200);
  });
});
