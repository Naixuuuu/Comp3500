/**
 * Acceptance tests for CR-5..CR-9 (`docs/02-specification.md` §3.5–§3.9): the opening and closing
 * phases, the countdown, the refusal that keeps a ballot out before opening and after closing, the
 * single-ballot rule, its concurrent case, and changing a closing time. One test per acceptance
 * criterion, named by its test id and criterion.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ballotCount,
  castBallot,
  changeClosingTime,
  createAccount,
  expectRefusal,
  expectSuccess,
  seedForm,
  signedInVoter,
  viewForm,
  withAcceptanceContext,
} from './support/harness.mjs';

async function voterFor(context, admin, phone) {
  await createAccount(admin, `Voter ${phone.slice(-4)}`, phone);
  return signedInVoter(context, phone);
}

test('TST-15 — AC-15.1: before opening, the form states not yet open and presents no countdown value', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form } = await seedForm(context, { labels: ['One'] });
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    assert.equal(view.phase, 'not_open');
    assert.equal(view.remaining_ms, null);
  });
});

test('TST-16 — AC-16.1: for an open form the time remaining equals closing time minus current time', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form, opensAt, closesAt } = await seedForm(context, { labels: ['One'] });
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    assert.equal(view.phase, 'open');
    assert.equal(view.remaining_ms, closesAt - context.clock.read());
  });
});

test('TST-16 — AC-16.2: two observations separated by a known interval differ by exactly that interval', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form, opensAt } = await seedForm(context, { labels: ['One'] });
    context.clock.set(opensAt + 1000);
    const first = (await viewForm(context.client(), form.form_ref)).body.form.remaining_ms;
    context.clock.advance(5000);
    const second = (await viewForm(context.client(), form.form_ref)).body.form.remaining_ms;
    assert.equal(first - second, 5000);
  });
});

test('TST-16 — AC-16.3: at the closing time the countdown reads zero', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form, closesAt } = await seedForm(context, { labels: ['One'] });
    context.clock.set(closesAt);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    assert.equal(view.remaining_ms, 0);
    assert.ok(view.remaining_ms <= 0);
  });
});

test('TST-16 — AC-16.4: after the closing time no positive time remaining is shown', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form, closesAt } = await seedForm(context, { labels: ['One'] });
    context.clock.set(closesAt + 60_000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    assert.equal(view.phase, 'closed');
    assert.ok(!(view.remaining_ms > 0));
  });
});

test('TST-17 — AC-17.1: a ballot before the opening time is refused form_not_open and not recorded', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form } = await seedForm(context, { labels: ['One', 'Two'] });
    const voter = await voterFor(context, admin, '+852 9000 3001');
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    assert.equal(view.phase, 'not_open');
    expectRefusal(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 'form_not_open');
    assert.equal(ballotCount(context.storePath, form.form_ref), 0);
  });
});

test('TST-18 — AC-18.1: a second ballot on the same form is refused already_voted and the count is unchanged', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    const voter = await voterFor(context, admin, '+852 9000 3002');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    expectSuccess(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 201);
    expectRefusal(await castBallot(voter, form.form_ref, [view.options[1].option_ref]), 'already_voted');
    assert.equal(ballotCount(context.storePath, form.form_ref), 1);
  });
});

test('TST-18 — AC-18.2: an account may vote once on each of two different open forms', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form: first, opensAt } = await seedForm(context, { labels: ['First'] });
    const { form: second } = await seedForm(context, { admin, labels: ['Second'] });
    const voter = await voterFor(context, admin, '+852 9000 3003');
    context.clock.set(opensAt + 1000);
    const firstView = (await viewForm(context.client(), first.form_ref)).body.form;
    const secondView = (await viewForm(context.client(), second.form_ref)).body.form;
    expectSuccess(await castBallot(voter, first.form_ref, [firstView.options[0].option_ref]), 201);
    expectSuccess(await castBallot(voter, second.form_ref, [secondView.options[0].option_ref]), 201);
    assert.equal(ballotCount(context.storePath, first.form_ref), 1);
    assert.equal(ballotCount(context.storePath, second.form_ref), 1);
  });
});

test('TST-19 — AC-19.1: simultaneous ballot attempts by one account accept exactly one', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    const voter = await voterFor(context, admin, '+852 9000 3004');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    const before = ballotCount(context.storePath, form.form_ref);
    const responses = await Promise.all([
      castBallot(voter, form.form_ref, [view.options[0].option_ref]),
      castBallot(voter, form.form_ref, [view.options[1].option_ref]),
    ]);
    const accepted = responses.filter((response) => response.status === 201);
    const refused = responses.filter((response) => response.body?.refusal === 'already_voted');
    assert.equal(accepted.length, 1, `exactly one attempt must be accepted: ${JSON.stringify(responses.map((response) => response.text))}`);
    assert.equal(refused.length, 1);
    assert.equal(ballotCount(context.storePath, form.form_ref), before + 1);
  });
});

test('TST-19 — AC-19.2: after the concurrent attempts, a further ballot is refused already_voted', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    const voter = await voterFor(context, admin, '+852 9000 3005');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    await Promise.all([
      castBallot(voter, form.form_ref, [view.options[0].option_ref]),
      castBallot(voter, form.form_ref, [view.options[1].option_ref]),
    ]);
    expectRefusal(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 'already_voted');
    assert.equal(ballotCount(context.storePath, form.form_ref), 1);
  });
});

test('TST-20 — AC-20.1: changing the closing time moves the countdown and the acceptance boundary', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    const voter = await voterFor(context, admin, '+852 9000 3006');
    context.clock.set(opensAt + 1000);
    const changedClose = context.clock.read() + 600_000;
    await changeClosingTime(admin, form.form_ref, changedClose);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    assert.equal(view.closes_at, new Date(changedClose).toISOString());
    assert.equal(view.remaining_ms, changedClose - context.clock.read());
    expectSuccess(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 201);
    context.clock.set(changedClose);
    expectRefusal(await castBallot(voter, form.form_ref, [view.options[1].option_ref]), 'form_closed');
    assert.equal(ballotCount(context.storePath, form.form_ref), 1);
  });
});

test('TST-20 — AC-20.2: before opening, the changed closing time is the countdown target and the stop boundary', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
    const changedClose = opensAt + 600_000;
    await changeClosingTime(admin, form.form_ref, changedClose);
    const before = (await viewForm(context.client(), form.form_ref)).body.form;
    assert.equal(before.phase, 'not_open');
    context.clock.set(opensAt + 1000);
    const open = (await viewForm(context.client(), form.form_ref)).body.form;
    assert.equal(open.remaining_ms, changedClose - context.clock.read());
    assert.equal(open.closes_at, new Date(changedClose).toISOString());
    context.clock.set(changedClose);
    await createAccount(admin, 'Voter Twenty', '+852 9000 3007');
    const voter = await signedInVoter(context, '+852 9000 3007');
    expectRefusal(await castBallot(voter, form.form_ref, [open.options[0].option_ref]), 'form_closed');
    assert.equal(ballotCount(context.storePath, form.form_ref), 0);
  });
});

test('TST-21 — AC-21.1: a ballot at the closing time is refused form_closed', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt, closesAt } = await seedForm(context, { labels: ['One', 'Two'] });
    const voter = await voterFor(context, admin, '+852 9000 3008');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    expectSuccess(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 201);
    const before = ballotCount(context.storePath, form.form_ref);
    context.clock.set(closesAt);
    const otherVoter = await voterFor(context, admin, '+852 9000 3009');
    const otherView = (await viewForm(context.client(), form.form_ref)).body.form;
    expectRefusal(await castBallot(otherVoter, form.form_ref, [otherView.options[1].option_ref]), 'form_closed');
    assert.equal(ballotCount(context.storePath, form.form_ref), before);
  });
});

test('TST-21 — AC-21.2: after the closing time a cast is refused form_closed and nothing is recorded', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, opensAt, closesAt } = await seedForm(context, { labels: ['One', 'Two'] });
    const voter = await voterFor(context, admin, '+852 9000 3010');
    context.clock.set(opensAt + 1000);
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    context.clock.set(closesAt + 60_000);
    expectRefusal(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 'form_closed');
    assert.equal(ballotCount(context.storePath, form.form_ref), 0);
  });
});

test('TST-22 — AC-22.1: changing the closing time after closing cannot reopen the form', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, closesAt } = await seedForm(context, { labels: ['One', 'Two'] });
    context.clock.set(closesAt + 60_000);
    expectRefusal(
      await admin.put(`/api/voting-forms/${form.form_ref}/closing-time`, {
        closes_at: new Date(context.clock.read() + 600_000).toISOString(),
      }),
      'form_closed',
    );
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    assert.equal(view.closes_at, new Date(closesAt).toISOString());
    await createAccount(admin, 'Voter Twenty Two', '+852 9000 3011');
    const voter = await signedInVoter(context, '+852 9000 3011');
    expectRefusal(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 'form_closed');
  });
});

test('TST-22 — AC-22.2: after closing every change operation is refused and a later cast is still refused', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { admin, form, closesAt } = await seedForm(context, { labels: ['One', 'Two'] });
    context.clock.set(closesAt + 60_000);
    expectRefusal(await admin.put(`/api/voting-forms/${form.form_ref}/options`, { options: ['Changed'] }), 'form_closed');
    expectRefusal(
      await admin.put(`/api/voting-forms/${form.form_ref}/closing-time`, { closes_at: new Date(closesAt + 600_000).toISOString() }),
      'form_closed',
    );
    await createAccount(admin, 'Voter Twenty Three', '+852 9000 3012');
    const voter = await signedInVoter(context, '+852 9000 3012');
    const view = (await viewForm(context.client(), form.form_ref)).body.form;
    expectRefusal(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 'form_closed');
    assert.equal(view.phase, 'closed');
  });
});
