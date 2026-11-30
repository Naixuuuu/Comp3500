/**
 * TST-44 — the delivered surface is closed (C-14, C-18; AC-12.1/AC-22.2 over the delivered surface,
 * AC-33.1 over every response).
 *
 * The finite registers are the operation register of `docs/08-api.md` §3 and the status register of
 * §2.3, transcribed in `tests/helpers/register.js`. This test compares the implementation's route
 * table and status map with the transcription (not with themselves), exercises every delivered
 * operation, and fails on:
 *   - a route that is not in the register, or a documented operation with no route;
 *   - a refusal code returned by an operation but not in that operation's documented refusal set;
 *   - a documented status that differs from the implementation's status map;
 *   - a delivered change operation escaping the closed-form rule;
 *   - the full phone number appearing in any response.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { REFUSAL_STATUS, createRoutes } from '../../src/server/src/web/routes.js';
import { Client, expectRefusal, expectSuccess } from '../helpers/http.js';
import {
  DELIVERED_OPERATIONS,
  DOCUMENTED_STATUS,
  OPERATIONS,
  PENDING_REGISTER_OPERATIONS,
  REFUSAL_CODES,
  changeOperationPaths,
  readDoc,
} from '../helpers/register.js';
import {
  administrator,
  castBallot,
  createAccount,
  createVotingForm,
  finalCount,
  instantText,
  liveCount,
  setOptions,
  signInAdministrator,
  signedInVoter,
  startVoterSignIn,
  viewVotingForm,
} from '../helpers/seed.js';
import { withSystem } from '../helpers/system.js';

function routeKey(route) {
  return `${route.method} ${route.pattern}`;
}

test('TST-44: the route table and status map match the delivered register', () => {
  const routes = createRoutes({});
  assert.equal(
    routes.length,
    DELIVERED_OPERATIONS.length,
    'the number of delivered routes must equal the documented register plus the operations pending documentation',
  );
  const deliveredKeys = routes.map(routeKey).sort();
  const documentedKeys = DELIVERED_OPERATIONS.map((operation) => `${operation.method} ${operation.path}`).sort();
  assert.deepEqual(deliveredKeys, documentedKeys, 'the delivered routes must be exactly the registered operations');

  // An operation that is delivered but not yet documented must be documented by the decision record
  // that created it, and must not silently stay in both lists once the documentation catches up.
  const apiRegister = readDoc('docs/08-api.md');
  for (const pending of PENDING_REGISTER_OPERATIONS) {
    const decisionRecord = readDoc(pending.decisionRecord);
    assert.ok(
      decisionRecord.includes(pending.decisionRecordMentions),
      `${pending.method} ${pending.path} is pending documentation but ${pending.decisionRecord} does not document it`,
    );
    assert.equal(
      apiRegister.includes(pending.path),
      false,
      `${pending.method} ${pending.path} is now in docs/08-api.md; move it from PENDING_REGISTER_OPERATIONS into OPERATIONS`,
    );
  }

  // The documented register itself is complete against C-14: every operation has a route and a
  // success status; the route-level tests exercise every one of them.
  for (const operation of OPERATIONS) {
    assert.ok(deliveredKeys.includes(`${operation.method} ${operation.path}`), `${operation.path} must have a route`);
  }

  // The two change operations of the specification: options and closing time. Deletion is not a
  // change (FR-13); a third change operation would have to be registered and is checked below.
  const changeRoutes = DELIVERED_OPERATIONS.filter((operation) => operation.method === 'PUT');
  assert.equal(changeRoutes.length, 2, 'the specification defines exactly two change operations');

  assert.deepEqual(Object.keys(REFUSAL_STATUS).sort(), [...REFUSAL_CODES].sort(), 'the status map must cover exactly the sixteen codes');
  for (const code of REFUSAL_CODES) {
    assert.equal(REFUSAL_STATUS[code], DOCUMENTED_STATUS[code], `the documented status of ${code} must match`);
  }
  // Every documented refusal code is reachable from at least one registered operation; a code that
  // no operation can return would be a register inconsistency.
  for (const code of REFUSAL_CODES) {
    assert.ok(
      OPERATIONS.some((operation) => operation.refusals.includes(code)),
      `the code ${code} is documented but no operation declares it`,
    );
  }
});

test('TST-44: every delivered operation is exercised; refusals are declared and the full phone never crosses', async () => {
  await withSystem({}, async (context) => {
    const fullPhone = '+852 9000 4401';
    const maskedPhone = '************01';
    const now = context.clock.read();
    const admin = context.client();
    const recorded = [];
    const record = (id, response) => {
      recorded.push({ id, response });
      return response;
    };

    // 1. Sign in as administrator.
    record(1, expectSuccess(await admin.post('/api/administrator/sign-in', { secret: context.adminSecret }), 200));
    // 13. Create a voter account.
    record(13, expectSuccess(await admin.post('/api/accounts', { name: 'Voter', phone_number: fullPhone }), 201));
    // 5. Create a voting form (options can only be set before it opens).
    const form = record(5, await admin.post('/api/forms', {
      name: 'Surface form',
      opens_at: instantText(now + 60_000),
      closes_at: instantText(now + 600_000),
    })).body.form;
    // 7. Replace its options.
    record(7, expectSuccess(await admin.put(`/api/forms/${form.form_ref}/options`, { options: [{ label: 'One' }, { label: 'Two' }] }), 200));
    // 8. Change its closing time.
    record(8, expectSuccess(await admin.put(`/api/forms/${form.form_ref}/closing-time`, { closes_at: instantText(now + 600_000) }), 200));
    // 4 and 6. List and view (anonymous: viewing is not restricted).
    record(4, expectSuccess(await context.client().get('/api/forms'), 200));
    record(6, expectSuccess(await viewVotingForm(context.client(), form.form_ref), 200));
    // 2 and 3. Start and complete voter sign-in (the code is shown on screen until release).
    const voter = context.client();
    const started = record(2, expectSuccess(await voter.post('/api/voter/sign-in/start', { phone_number: fullPhone }), 200));
    assert.equal(started.body.masked_phone, maskedPhone);
    record(3, expectSuccess(await voter.post('/api/voter/sign-in/complete', { code: started.body.sign_in_code }), 200));

    // 10. Cast a ballot; also record the refusal for an anonymous cast.
    context.clock.set(now + 70_000);
    const view = expectSuccess(await viewVotingForm(context.client(), form.form_ref), 200).body.form;
    record(10, expectSuccess(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 201));
    record(10, await castBallot(context.client(), form.form_ref, [view.options[0].option_ref]));

    // 11. Live count (administrator); 12. Final count refused while open, then read after closing.
    record(11, expectSuccess(await liveCount(admin, form.form_ref), 200));
    record(12, await finalCount(voter, form.form_ref));
    context.clock.set(now + 600_000);
    record(12, expectSuccess(await finalCount(voter, form.form_ref), 200));

    // 9. Delete an empty form (the form above holds a ballot, so a second one is made and deleted).
    const empty = await createVotingForm(admin, { name: 'Empty', opensAt: now + 60_000, closesAt: now + 600_000 });
    record(9, expectSuccess(await admin.delete(`/api/forms/${empty.form_ref}`), 200));

    // 14 and 15. Recorded-failure list and a re-issue: start a second sign-in and re-issue it.
    record(14, expectSuccess(await admin.get('/api/failed-sign-ins'), 200));
    const secondSignIn = context.client();
    const startedAgain = expectSuccess(await secondSignIn.post('/api/voter/sign-in/start', { phone_number: fullPhone }), 200);
    const signInRef = secondSignIn.cookie.slice('election_session='.length);
    record(15, expectSuccess(await admin.post(`/api/failed-sign-ins/${signInRef}/reissue`), 200));
    assert.equal(typeof startedAgain.body.sign_in_code, 'string');

    // Check every recorded response against the register.
    for (const { id, response } of recorded) {
      const operation = OPERATIONS.find((candidate) => candidate.id === id);
      assert.ok(operation, `an exercised operation has no register entry: ${id}`);
      if (response.body?.refusal !== undefined) {
        const code = response.body.refusal;
        assert.ok(REFUSAL_CODES.includes(code), `operation ${id} returned an undocumented code ${code}`);
        assert.ok(operation.refusals.includes(code), `operation ${id} returned ${code}, which its register entry does not declare`);
        assert.equal(response.status, DOCUMENTED_STATUS[code]);
      } else if (response.status !== operation.success) {
        assert.fail(`operation ${id} returned ${response.status} without a refusal: ${response.text}`);
      }
    }

    // The full phone number never crosses the interface on any response this test collected.
    const responses = [...admin.history, ...voter.history];
    for (const response of responses) {
      assert.ok(!response.text.includes(fullPhone), `a response contains the full phone number: ${response.text}`);
    }
  });
});

test('TST-44: every delivered change operation on a closed form is refused form_closed', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 120_000 });
    await setOptions(admin, form.form_ref, ['One', 'Two']);
    context.clock.set(now + 130_000); // closed

    for (const change of changeOperationPaths(form.form_ref)) {
      const response = await admin.call(change.method, change.path, { options: [{ label: 'X' }], closes_at: instantText(now + 900_000) });
      expectRefusal(response, 'form_closed');
    }

    // No other delivered change operation exists: a register check, and the specification's own
    // "exactly two change operations" (docs/08-api.md §6, docs/05-data-model.md §9).
    assert.deepEqual(
      OPERATIONS.filter((operation) => operation.method === 'PUT').map((operation) => operation.path).sort(),
      ['/api/forms/:form_ref/closing-time', '/api/forms/:form_ref/options'].sort(),
    );
    const message = readDoc('docs/06-ux-design.md');
    assert.match(message, /form_closed/, 'the UX register must contain the form_closed messages the surface shows');
  });
});
