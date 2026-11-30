/**
 * HTTP-level tests of the delivered interface: every one of the fourteen documented operations is
 * answered through the running Express application, with the documented success shapes and refusal
 * codes. These are the implementer's own tests; the acceptance suite and the platform checks are
 * `dv-verify`'s.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createControllableClock } from '../../src/server/src/adapters/clock.js';
import {
  startTestServer,
  httpCall,
  isoInstant,
  sessionReference,
  signInAsAdministrator,
} from './http-helpers.mjs';

const NOW = Date.UTC(2026, 11, 1, 9, 0, 0);

test('all fourteen operations are answered over HTTP, with the documented shapes', async () => {
  const clock = createControllableClock(NOW);
  const server = await startTestServer({ clock });
  try {
    const { base } = server;

    // 1. Administrator signs in (FR-8).
    const admin = await signInAsAdministrator(base);
    assert.equal(admin.call.status, 200);
    assert.deepEqual(admin.call.body, { signed_in: true, subject: 'administrator' });
    assert.match(admin.call.setCookie, /HttpOnly/);
    assert.match(admin.call.setCookie, /SameSite=Lax/);
    assert.match(admin.call.setCookie, /Path=\//);
    const adminRef = admin.sessionRef;

    // 9. Create a voting form, open now, with two options (FR-9, design-delegated creation shape).
    const created = await httpCall(base, 'POST', '/api/voting-forms', {
      sessionRef: adminRef,
      body: {
        name: 'Best option',
        opens_at: isoInstant(NOW - 60_000),
        closes_at: isoInstant(NOW + 60_000),
        options: ['Yes', 'No'],
      },
    });
    assert.equal(created.status, 201);
    const form = created.body.form;
    assert.equal(form.name, 'Best option');
    assert.equal(form.phase, 'open');
    assert.equal(form.options.length, 2);
    assert.ok(form.remaining_ms > 0);
    assert.match(form.opens_at, /Z$/);
    const formRef = form.form_ref;
    const optionRef = form.options[0].option_ref;

    // 5. List voting forms (FR-1).
    const listed = await httpCall(base, 'GET', '/api/voting-forms');
    assert.equal(listed.status, 200);
    assert.equal(listed.body.forms.length, 1);
    assert.equal(listed.body.forms[0].form_ref, formRef);
    assert.equal(listed.body.forms[0].phase, 'open');

    // 6. View the voting form: own options, own instants, phase and countdown (FR-2/15/16).
    const viewed = await httpCall(base, 'GET', `/api/voting-forms/${formRef}`);
    assert.equal(viewed.status, 200);
    assert.equal(viewed.body.form.form_ref, formRef);
    assert.deepEqual(
      viewed.body.form.options.map((option) => option.label),
      ['Yes', 'No'],
    );

    // 14. Create a voter account (FR-31/32/33).
    const account = await httpCall(base, 'POST', '/api/accounts', {
      sessionRef: adminRef,
      body: { name: 'Ada', phone_number: '+852 1234 5678' },
    });
    assert.equal(account.status, 201);
    assert.equal(account.body.account.name, 'Ada');
    assert.equal(account.body.account.masked_phone, '************78');
    assert.equal(account.text.includes('+852 1234 5678'), false, 'the full phone number must not cross');

    // 2. Start voter sign-in: exact phone text, masked value, simulated code shown (FR-23).
    const started = await httpCall(base, 'POST', '/api/voter/sign-in/start', {
      body: { phone_number: '+852 1234 5678' },
    });
    assert.equal(started.status, 200);
    assert.equal(started.body.signed_in, false);
    assert.equal(started.body.subject, 'account');
    assert.equal(started.body.masked_phone, '************78');
    assert.match(started.body.sign_in_code, /^[0-9]{6}$/);
    const voterRef = sessionReference(started);
    const code = started.body.sign_in_code;

    // 3. Complete voter sign-in: a wrong code first, then the right one (FR-24).
    const wrong = await httpCall(base, 'POST', '/api/voter/sign-in/complete', {
      sessionRef: voterRef,
      body: { code: '000000' },
    });
    assert.equal(wrong.status, 401);
    assert.deepEqual(wrong.body, { refusal: 'wrong_sign_in_code' });
    const completed = await httpCall(base, 'POST', '/api/voter/sign-in/complete', {
      sessionRef: voterRef,
      body: { code },
    });
    assert.equal(completed.status, 200);
    assert.deepEqual(completed.body, { signed_in: true, subject: 'account' });

    // 7. Live count: administrator only, while open (FR-29).
    const live = await httpCall(base, 'GET', `/api/voting-forms/${formRef}/live-count`, {
      sessionRef: adminRef,
    });
    assert.equal(live.status, 200);
    assert.equal(live.body.phase, 'open');
    assert.equal(live.body.count.options.length, 2);
    assert.deepEqual(
      live.body.count.options.map((option) => option.count),
      [0, 0],
    );

    // 8. Final count before closing is refused (FR-30).
    const early = await httpCall(base, 'GET', `/api/voting-forms/${formRef}/final-count`, {
      sessionRef: voterRef,
    });
    assert.equal(early.status, 409);
    assert.deepEqual(early.body, { refusal: 'final_count_not_available' });

    // 13. Cast a ballot, then the same account is refused already_voted (FR-3/4/18/19).
    const cast = await httpCall(base, 'POST', `/api/voting-forms/${formRef}/ballots`, {
      sessionRef: voterRef,
      body: { option_refs: [optionRef] },
    });
    assert.equal(cast.status, 201);
    assert.deepEqual(cast.body, { recorded: true });
    const duplicate = await httpCall(base, 'POST', `/api/voting-forms/${formRef}/ballots`, {
      sessionRef: voterRef,
      body: { option_refs: [optionRef] },
    });
    assert.equal(duplicate.status, 409);
    assert.deepEqual(duplicate.body, { refusal: 'already_voted' });

    const liveAfter = await httpCall(base, 'GET', `/api/voting-forms/${formRef}/live-count`, {
      sessionRef: adminRef,
    });
    assert.equal(liveAfter.body.count.options[0].count, 1);

    // The closing instant: the phase is closed, the countdown reads zero, the final count is shown
    // to a completed voter and no ballot is accepted any more (FR-16/21/30).
    clock.set(NOW + 60_000);
    const closed = await httpCall(base, 'GET', `/api/voting-forms/${formRef}`);
    assert.equal(closed.body.form.phase, 'closed');
    assert.equal(closed.body.form.remaining_ms, 0);
    const final = await httpCall(base, 'GET', `/api/voting-forms/${formRef}/final-count`, {
      sessionRef: voterRef,
    });
    assert.equal(final.status, 200);
    assert.equal(final.body.count.options[0].count, 1);
    const late = await httpCall(base, 'POST', `/api/voting-forms/${formRef}/ballots`, {
      sessionRef: voterRef,
      body: { option_refs: [optionRef] },
    });
    assert.equal(late.status, 409);
    assert.deepEqual(late.body, { refusal: 'form_closed' });

    // 10. Change options and 11. change the closing time are refused after closing (FR-12).
    const optionsAfterClosing = await httpCall(base, 'PUT', `/api/voting-forms/${formRef}/options`, {
      sessionRef: adminRef,
      body: { options: ['Maybe'] },
    });
    assert.equal(optionsAfterClosing.status, 409);
    assert.deepEqual(optionsAfterClosing.body, { refusal: 'form_closed' });
    const closingAfterClosing = await httpCall(
      base,
      'PUT',
      `/api/voting-forms/${formRef}/closing-time`,
      { sessionRef: adminRef, body: { closes_at: isoInstant(NOW + 120_000) } },
    );
    assert.equal(closingAfterClosing.status, 409);
    assert.deepEqual(closingAfterClosing.body, { refusal: 'form_closed' });

    // 12. Delete a form holding ballots is refused (FR-13).
    const deleteWithBallots = await httpCall(base, 'DELETE', `/api/voting-forms/${formRef}`, {
      sessionRef: adminRef,
    });
    assert.equal(deleteWithBallots.status, 409);
    assert.deepEqual(deleteWithBallots.body, { refusal: 'form_has_ballots' });

    // A second form: options change and closing-time change before opening, then deletion (FR-10/11/20/13).
    const future = await httpCall(base, 'POST', '/api/voting-forms', {
      sessionRef: adminRef,
      body: {
        name: 'Later',
        opens_at: isoInstant(NOW + 600_000),
        closes_at: isoInstant(NOW + 1_200_000),
        options: ['One'],
      },
    });
    assert.equal(future.status, 201);
    const futureRef = future.body.form.form_ref;
    assert.equal(future.body.form.phase, 'not_open');
    assert.equal(future.body.form.remaining_ms, null);
    const changedOptions = await httpCall(base, 'PUT', `/api/voting-forms/${futureRef}/options`, {
      sessionRef: adminRef,
      body: { options: ['Two', 'Three'] },
    });
    assert.equal(changedOptions.status, 200);
    assert.deepEqual(
      changedOptions.body.form.options.map((option) => option.label),
      ['Two', 'Three'],
    );
    const changedClosing = await httpCall(
      base,
      'PUT',
      `/api/voting-forms/${futureRef}/closing-time`,
      { sessionRef: adminRef, body: { closes_at: isoInstant(NOW + 900_000) } },
    );
    assert.equal(changedClosing.status, 200);
    assert.equal(changedClosing.body.form.closes_at, isoInstant(NOW + 900_000));
    const deleted = await httpCall(base, 'DELETE', `/api/voting-forms/${futureRef}`, {
      sessionRef: adminRef,
    });
    assert.equal(deleted.status, 200);
    assert.deepEqual(deleted.body, { deleted: true });
    const gone = await httpCall(base, 'GET', `/api/voting-forms/${futureRef}`);
    assert.equal(gone.status, 404);
    assert.deepEqual(gone.body, { refusal: 'form_not_found' });
  } finally {
    await server.stop();
  }
});

test('refusals come in the specification’s order, and every refusal carries the exact code', async () => {
  const clock = createControllableClock(NOW);
  const server = await startTestServer({ clock });
  try {
    const { base } = server;
    const admin = await signInAsAdministrator(base);

    // The first condition of every list is the entitlement state.
    const anonymousLive = await httpCall(base, 'GET', '/api/voting-forms/missing/live-count');
    assert.equal(anonymousLive.status, 403);
    assert.deepEqual(anonymousLive.body, { refusal: 'not_administrator' });

    const anonymousFinal = await httpCall(base, 'GET', '/api/voting-forms/missing/final-count');
    assert.equal(anonymousFinal.status, 401);
    assert.deepEqual(anonymousFinal.body, { refusal: 'not_signed_in' });

    const anonymousCast = await httpCall(base, 'POST', '/api/voting-forms/missing/ballots', {
      body: { option_refs: ['x'] },
    });
    assert.equal(anonymousCast.status, 401);
    assert.deepEqual(anonymousCast.body, { refusal: 'not_signed_in' });

    // A voter is not an administrator (FR-14/29/31).
    const form = await httpCall(base, 'POST', '/api/voting-forms', {
      sessionRef: admin.sessionRef,
      body: {
        name: 'Audience',
        opens_at: isoInstant(NOW - 60_000),
        closes_at: isoInstant(NOW + 60_000),
        options: ['A', 'B'],
      },
    });
    const formRef = form.body.form.form_ref;
    const [optionA, optionB] = form.body.form.options.map((option) => option.option_ref);
    await httpCall(base, 'POST', '/api/accounts', {
      sessionRef: admin.sessionRef,
      body: { name: 'Grace', phone_number: '555 2000' },
    });
    const start = await httpCall(base, 'POST', '/api/voter/sign-in/start', {
      body: { phone_number: '555 2000' },
    });
    const voterRef = sessionReference(start);
    await httpCall(base, 'POST', '/api/voter/sign-in/complete', {
      sessionRef: voterRef,
      body: { code: start.body.sign_in_code },
    });
    const voterLive = await httpCall(base, 'GET', `/api/voting-forms/${formRef}/live-count`, {
      sessionRef: voterRef,
    });
    assert.equal(voterLive.status, 403);
    assert.deepEqual(voterLive.body, { refusal: 'not_administrator' });
    const voterCreateForm = await httpCall(base, 'POST', '/api/voting-forms', {
      sessionRef: voterRef,
      body: { name: 'No', opens_at: isoInstant(NOW), closes_at: isoInstant(NOW + 1) },
    });
    assert.deepEqual(voterCreateForm.body, { refusal: 'not_administrator' });
    const voterDelete = await httpCall(base, 'DELETE', `/api/voting-forms/${formRef}`, {
      sessionRef: voterRef,
    });
    assert.deepEqual(voterDelete.body, { refusal: 'not_administrator' });
    const voterCreateAccount = await httpCall(base, 'POST', '/api/accounts', {
      sessionRef: voterRef,
      body: { name: 'X', phone_number: '555 3000' },
    });
    assert.deepEqual(voterCreateAccount.body, { refusal: 'not_administrator' });

    // An administrator is not a voter: a ballot needs a completed voter sign-in (FR-25).
    const adminCast = await httpCall(base, 'POST', `/api/voting-forms/${formRef}/ballots`, {
      sessionRef: admin.sessionRef,
      body: { option_refs: [optionA] },
    });
    assert.equal(adminCast.status, 401);
    assert.deepEqual(adminCast.body, { refusal: 'not_signed_in' });

    // Entitlement is first even when the form does not exist (form listing/viewing have no
    // entitlement condition, so their only refusal is form_not_found).
    const unknownForm = await httpCall(base, 'GET', '/api/voting-forms/missing');
    assert.deepEqual(unknownForm.body, { refusal: 'form_not_found' });

    // Ballot validation order: invalid_option before multiple_options, then already_voted last.
    const noOption = await httpCall(base, 'POST', `/api/voting-forms/${formRef}/ballots`, {
      sessionRef: voterRef,
      body: { option_refs: [] },
    });
    assert.equal(noOption.status, 422);
    assert.deepEqual(noOption.body, { refusal: 'invalid_option' });
    const foreignOption = await httpCall(base, 'POST', `/api/voting-forms/${formRef}/ballots`, {
      sessionRef: voterRef,
      body: { option_refs: ['not-an-option'] },
    });
    assert.deepEqual(foreignOption.body, { refusal: 'invalid_option' });
    const twoOptions = await httpCall(base, 'POST', `/api/voting-forms/${formRef}/ballots`, {
      sessionRef: voterRef,
      body: { option_refs: [optionA, optionB] },
    });
    assert.deepEqual(twoOptions.body, { refusal: 'multiple_options' });

    // Form-change order: form_not_found before form_closed/options_frozen.
    const missingOptions = await httpCall(base, 'PUT', '/api/voting-forms/missing/options', {
      sessionRef: admin.sessionRef,
      body: { options: ['X'] },
    });
    assert.deepEqual(missingOptions.body, { refusal: 'form_not_found' });
    const missingClosing = await httpCall(base, 'PUT', '/api/voting-forms/missing/closing-time', {
      sessionRef: admin.sessionRef,
      body: { closes_at: isoInstant(NOW) },
    });
    assert.deepEqual(missingClosing.body, { refusal: 'form_not_found' });

    // A form that has opened refuses an option change with options_frozen, not form_closed.
    const frozen = await httpCall(base, 'PUT', `/api/voting-forms/${formRef}/options`, {
      sessionRef: admin.sessionRef,
      body: { options: ['Only'] },
    });
    assert.equal(frozen.status, 409);
    assert.deepEqual(frozen.body, { refusal: 'options_frozen' });

    // A form before opening accepts an option change; a form whose closing instant is before its
    // opening instant never opens, and the phase function decides it (G-6 reading).
    const neverOpens = await httpCall(base, 'POST', '/api/voting-forms', {
      sessionRef: admin.sessionRef,
      body: {
        name: 'Never',
        opens_at: isoInstant(NOW + 10_000),
        closes_at: isoInstant(NOW + 5_000),
        options: ['A'],
      },
    });
    const neverRef = neverOpens.body.form.form_ref;
    const neverView = await httpCall(base, 'GET', `/api/voting-forms/${neverRef}`);
    assert.equal(neverView.body.form.phase, 'not_open');
    const neverCast = await httpCall(base, 'POST', `/api/voting-forms/${neverRef}/ballots`, {
      sessionRef: voterRef,
      body: { option_refs: [neverOpens.body.form.options[0].option_ref] },
    });
    assert.deepEqual(neverCast.body, { refusal: 'form_not_open' });
  } finally {
    await server.stop();
  }
});

test('transport-level input errors are not refusals: 400 with a machine-readable kind', async () => {
  const server = await startTestServer();
  try {
    const { base } = server;
    const missingName = await httpCall(base, 'POST', '/api/voting-forms', {
      body: { opens_at: isoInstant(NOW), closes_at: isoInstant(NOW + 1) },
    });
    assert.equal(missingName.status, 400);
    assert.equal(missingName.body.error.kind, 'input_error');
    assert.equal('refusal' in missingName.body, false);

    const malformedJson = await httpCall(base, 'POST', '/api/voter/sign-in/start', {
      rawBody: '{"phone_number":',
    });
    assert.equal(malformedJson.status, 400);
    assert.equal(malformedJson.body.error.kind, 'input_error');

    const badInstant = await httpCall(base, 'POST', '/api/voting-forms', {
      body: { name: 'X', opens_at: 'tomorrow', closes_at: isoInstant(NOW) },
    });
    assert.equal(badInstant.status, 400);
    assert.equal(badInstant.body.error.kind, 'input_error');

    const unknownRoute = await httpCall(base, 'DELETE', '/api/no-such-operation');
    assert.equal(unknownRoute.status, 404);
    assert.deepEqual(unknownRoute.body, { error: { kind: 'not_found' } });
  } finally {
    await server.stop();
  }
});
