/**
 * HTTP-level tests of the delivered interface: all documented operations are answered through the
 * running Express application, with the documented success shapes and refusal codes. Registration is
 * two operations since CR-D30; operation 14 consumes a pending registration with its code.
 *
 * These are the implementer's own tests; the acceptance suite and the platform checks are
 * `dv-verify`'s.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createControllableClock } from '../../src/server/src/adapters/clock.js';
import {
  createVoterAccount,
  startTestServer,
  httpCall,
  isoInstant,
  sessionReference,
  signInAsAdministrator,
} from './http-helpers.mjs';

const NOW = Date.UTC(2026, 11, 1, 9, 0, 0);
const PHONE = { calling_code: '852', national_number: '9123 4567' };
const MASKED = '+************67';

test('the documented operations are answered over HTTP, with the documented shapes', async () => {
  const clock = createControllableClock(NOW);
  const server = await startTestServer({ clock });
  try {
    const { base } = server;

    // 1. Administrator signs in (FR-8).
    const admin = await signInAsAdministrator(base);
    assert.equal(admin.call.status, 200);
    assert.deepEqual(admin.call.body, { signed_in: true, subject: 'administrator' });
    assert.match(admin.call.setCookie, /HttpOnly/);
    const adminRef = admin.sessionRef;

    // 9. Create a voting form, open now.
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
    assert.equal(form.phase, 'open');
    assert.equal(form.options.length, 2);
    const formRef = form.form_ref;
    const optionRef = form.options[0].option_ref;

    // 5 and 6. The store opens with TWO demo forms (CR-D33); the created form is the third.
    const listed = await httpCall(base, 'GET', '/api/voting-forms');
    assert.equal(listed.status, 200);
    assert.equal(listed.body.forms.length, 3);
    const listedForm = listed.body.forms.find((entry) => entry.form_ref === formRef);
    assert.equal(listedForm.phase, 'open');
    const viewed = await httpCall(base, 'GET', `/api/voting-forms/${formRef}`);
    assert.equal(viewed.status, 200);
    assert.deepEqual(viewed.body.form.options.map((option) => option.label), ['Yes', 'No']);

    // 14. Complete a registration — public since CR-16.
    const account = await createVoterAccount(base, { name: 'Ada', nationalNumber: PHONE.national_number });
    assert.equal(account.start.status, 200);
    assert.equal(account.complete.status, 201);
    assert.equal(account.complete.body.account.name, 'Ada');
    assert.equal(account.complete.body.account.masked_phone, MASKED);
    assert.equal(account.complete.text.includes('+85291234567'), false, 'the full canonical number must not cross');
    assert.equal(account.complete.text.includes('9123'), false);

    // 2. Start voter sign-in with the calling code and national number.
    const started = await httpCall(base, 'POST', '/api/voter/sign-in/start', { body: PHONE });
    assert.equal(started.status, 200);
    assert.equal(started.body.signed_in, false);
    assert.equal(started.body.masked_phone, MASKED);
    assert.match(started.body.sign_in_code, /^[0-9]{6}$/);
    const voterRef = sessionReference(started);
    const code = started.body.sign_in_code;

    // 3. Complete voter sign-in.
    const wrong = await httpCall(base, 'POST', '/api/voter/sign-in/complete', {
      sessionRef: voterRef,
      body: { code: '999999' },
    });
    assert.equal(wrong.status, 401);
    assert.deepEqual(wrong.body, { refusal: 'wrong_sign_in_code' });
    const completed = await httpCall(base, 'POST', '/api/voter/sign-in/complete', {
      sessionRef: voterRef,
      body: { code },
    });
    assert.equal(completed.status, 200);
    assert.deepEqual(completed.body, { signed_in: true, subject: 'account' });

    // 7. Live count (administrator, open).
    const live = await httpCall(base, 'GET', `/api/voting-forms/${formRef}/live-count`, { sessionRef: adminRef });
    assert.equal(live.status, 200);
    assert.equal(live.body.count.options.length, 2);
    assert.deepEqual(live.body.count.options.map((option) => option.count), [0, 0]);

    // 8. Final count is not available before closing.
    const early = await httpCall(base, 'GET', `/api/voting-forms/${formRef}/final-count`, { sessionRef: voterRef });
    assert.equal(early.status, 409);
    assert.deepEqual(early.body, { refusal: 'final_count_not_available' });

    // 13. Cast and duplicate.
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

    // Closing.
    clock.set(NOW + 60_000);
    const closed = await httpCall(base, 'GET', `/api/voting-forms/${formRef}`);
    assert.equal(closed.body.form.phase, 'closed');
    assert.equal(closed.body.form.remaining_ms, 0);
    const final = await httpCall(base, 'GET', `/api/voting-forms/${formRef}/final-count`, { sessionRef: voterRef });
    assert.equal(final.status, 200);
    assert.equal(final.body.count.options[0].count, 1);
    const late = await httpCall(base, 'POST', `/api/voting-forms/${formRef}/ballots`, {
      sessionRef: voterRef,
      body: { option_refs: [optionRef] },
    });
    assert.deepEqual(late.body, { refusal: 'form_closed' });

    // 10 and 11 after closing.
    const optionsAfterClosing = await httpCall(base, 'PUT', `/api/voting-forms/${formRef}/options`, {
      sessionRef: adminRef,
      body: { options: ['Maybe'] },
    });
    assert.deepEqual(optionsAfterClosing.body, { refusal: 'form_closed' });
    const closingAfterClosing = await httpCall(base, 'PUT', `/api/voting-forms/${formRef}/closing-time`, {
      sessionRef: adminRef,
      body: { closes_at: isoInstant(NOW + 120_000) },
    });
    assert.deepEqual(closingAfterClosing.body, { refusal: 'form_closed' });

    // 12. Delete a form holding ballots is refused.
    const deleteWithBallots = await httpCall(base, 'DELETE', `/api/voting-forms/${formRef}`, { sessionRef: adminRef });
    assert.deepEqual(deleteWithBallots.body, { refusal: 'form_has_ballots' });

    // A second form: change options/closing, delete.
    const future = await httpCall(base, 'POST', '/api/voting-forms', {
      sessionRef: adminRef,
      body: {
        name: 'Later',
        opens_at: isoInstant(NOW + 600_000),
        closes_at: isoInstant(NOW + 1_200_000),
        options: ['One'],
      },
    });
    const futureRef = future.body.form.form_ref;
    assert.equal(future.body.form.phase, 'not_open');
    assert.equal(future.body.form.remaining_ms, null);
    const changedOptions = await httpCall(base, 'PUT', `/api/voting-forms/${futureRef}/options`, {
      sessionRef: adminRef,
      body: { options: ['Two', 'Three'] },
    });
    assert.equal(changedOptions.status, 200);
    const changedClosing = await httpCall(base, 'PUT', `/api/voting-forms/${futureRef}/closing-time`, {
      sessionRef: adminRef,
      body: { closes_at: isoInstant(NOW + 900_000) },
    });
    assert.equal(changedClosing.status, 200);
    const deleted = await httpCall(base, 'DELETE', `/api/voting-forms/${futureRef}`, { sessionRef: adminRef });
    assert.equal(deleted.status, 200);
    assert.deepEqual(deleted.body, { deleted: true });
    const gone = await httpCall(base, 'GET', `/api/voting-forms/${futureRef}`);
    assert.deepEqual(gone.body, { refusal: 'form_not_found' });
  } finally {
    await server.stop();
  }
});

test('refusals come in the specification’s order, and registration is public', async () => {
  const clock = createControllableClock(NOW);
  const server = await startTestServer({ clock });
  try {
    const { base } = server;
    const admin = await signInAsAdministrator(base);

    // Registration is public: an anonymous requester starts and completes one; no not_administrator.
    const anonymousAccount = await createVoterAccount(base, { name: 'Public', nationalNumber: '9000 0001' });
    assert.equal(anonymousAccount.start.status, 200);
    assert.equal(anonymousAccount.complete.status, 201);
    assert.equal(anonymousAccount.complete.body.account.masked_phone, '+************01');
    const duplicate = await httpCall(base, 'POST', '/api/registration/start', {
      body: { name: 'Duplicate', calling_code: '852', national_number: '90000001' },
    });
    assert.equal(duplicate.status, 409);
    assert.deepEqual(duplicate.body, { refusal: 'phone_taken' });

    // A signed-in administrator uses the same public registration operations.
    await createVoterAccount(base, { name: 'AdminCreated', nationalNumber: '9000 0002' });

    // The first condition of the administrator lists is still the entitlement state.
    const anonymousCreate = await httpCall(base, 'POST', '/api/voting-forms', {
      body: { name: 'No', opens_at: isoInstant(NOW), closes_at: isoInstant(NOW + 1) },
    });
    assert.equal(anonymousCreate.status, 403);
    assert.deepEqual(anonymousCreate.body, { refusal: 'not_administrator' });
    const anonymousLive = await httpCall(base, 'GET', '/api/voting-forms/missing/live-count');
    assert.deepEqual(anonymousLive.body, { refusal: 'not_administrator' });
    // CR-D36: the final count is public once the form has closed, so an anonymous caller is NOT
    // refused for entitlement -- the missing form is the first thing it meets, which is the order.
    const anonymousFinal = await httpCall(base, 'GET', '/api/voting-forms/missing/final-count');
    assert.equal(anonymousFinal.status, 404);
    assert.deepEqual(anonymousFinal.body, { refusal: 'form_not_found' });
    const anonymousCast = await httpCall(base, 'POST', '/api/voting-forms/missing/ballots', {
      body: { option_refs: ['x'] },
    });
    assert.deepEqual(anonymousCast.body, { refusal: 'not_signed_in' });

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
    await createVoterAccount(base, { name: 'Grace', nationalNumber: '5552 0000' });
    const start = await httpCall(base, 'POST', '/api/voter/sign-in/start', {
      body: { calling_code: '852', national_number: '5552 0000' },
    });
    const voterRef = sessionReference(start);
    await httpCall(base, 'POST', '/api/voter/sign-in/complete', {
      sessionRef: voterRef,
      body: { code: start.body.sign_in_code },
    });

    // A voter subject is refused the administrator-only operations.
    const voterLive = await httpCall(base, 'GET', `/api/voting-forms/${formRef}/live-count`, {
      sessionRef: voterRef,
    });
    assert.deepEqual(voterLive.body, { refusal: 'not_administrator' });
    const voterCreateForm = await httpCall(base, 'POST', '/api/voting-forms', {
      sessionRef: voterRef,
      body: { name: 'No', opens_at: isoInstant(NOW), closes_at: isoInstant(NOW + 1) },
    });
    assert.deepEqual(voterCreateForm.body, { refusal: 'not_administrator' });
    const voterDelete = await httpCall(base, 'DELETE', `/api/voting-forms/${formRef}`, { sessionRef: voterRef });
    assert.deepEqual(voterDelete.body, { refusal: 'not_administrator' });
    const voterReissue = await httpCall(base, 'POST', '/api/administrator/sign-in-codes/reissue', {
      sessionRef: voterRef,
      body: { calling_code: '852', national_number: '5552 0000' },
    });
    assert.deepEqual(voterReissue.body, { refusal: 'not_administrator' });

    // An administrator is not a voter.
    const adminCast = await httpCall(base, 'POST', `/api/voting-forms/${formRef}/ballots`, {
      sessionRef: admin.sessionRef,
      body: { option_refs: [optionA] },
    });
    assert.deepEqual(adminCast.body, { refusal: 'not_signed_in' });

    // Ballot validation order: invalid_option before multiple_options, then already_voted last.
    const noOption = await httpCall(base, 'POST', `/api/voting-forms/${formRef}/ballots`, {
      sessionRef: voterRef,
      body: { option_refs: [] },
    });
    assert.equal(noOption.status, 422);
    assert.deepEqual(noOption.body, { refusal: 'invalid_option' });
    const twoOptions = await httpCall(base, 'POST', `/api/voting-forms/${formRef}/ballots`, {
      sessionRef: voterRef,
      body: { option_refs: [optionA, optionB] },
    });
    assert.deepEqual(twoOptions.body, { refusal: 'multiple_options' });

    // A form that has opened refuses an option change with options_frozen (not form_closed).
    const frozen = await httpCall(base, 'PUT', `/api/voting-forms/${formRef}/options`, {
      sessionRef: admin.sessionRef,
      body: { options: ['Only'] },
    });
    assert.deepEqual(frozen.body, { refusal: 'options_frozen' });

    // Missing forms are refused with form_not_found.
    const missingOptions = await httpCall(base, 'PUT', '/api/voting-forms/missing/options', {
      sessionRef: admin.sessionRef,
      body: { options: ['X'] },
    });
    assert.deepEqual(missingOptions.body, { refusal: 'form_not_found' });
  } finally {
    await server.stop();
  }
});

test('transport-level input errors are not refusals, and the phone shape is the amended one', async () => {
  const server = await startTestServer();
  try {
    const { base } = server;
    const missingName = await httpCall(base, 'POST', '/api/voting-forms', {
      body: { opens_at: isoInstant(NOW), closes_at: isoInstant(NOW + 1) },
    });
    assert.equal(missingName.status, 400);
    assert.equal(missingName.body.error.kind, 'input_error');

    const oldFreeText = await httpCall(base, 'POST', '/api/voter/sign-in/start', {
      body: { phone_number: '+852 9123 4567' },
    });
    assert.equal(oldFreeText.status, 400);
    assert.equal(oldFreeText.body.error.kind, 'input_error');
    assert.equal(oldFreeText.body.error.detail, 'body.calling_code');

    const badNational = await httpCall(base, 'POST', '/api/voter/sign-in/start', {
      body: { calling_code: '852', national_number: 'abc' },
    });
    assert.equal(badNational.status, 400);
    assert.equal(badNational.body.error.detail, 'body.national_number');

    const badCalling = await httpCall(base, 'POST', '/api/registration/start', {
      body: { name: 'X', calling_code: '1234', national_number: '123456' },
    });
    assert.equal(badCalling.status, 400);
    assert.equal(badCalling.body.error.detail, 'body.calling_code');

    const malformedJson = await httpCall(base, 'POST', '/api/voter/sign-in/start', {
      rawBody: '{"calling_code":',
    });
    assert.equal(malformedJson.status, 400);
    assert.equal(malformedJson.body.error.kind, 'input_error');

    const unknownRoute = await httpCall(base, 'DELETE', '/api/no-such-operation');
    assert.equal(unknownRoute.status, 404);
    assert.deepEqual(unknownRoute.body, { error: { kind: 'not_found' } });
  } finally {
    await server.stop();
  }
});
