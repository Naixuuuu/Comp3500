/**
 * The route table: one route per delivered operation, nothing else.
 *
 * Each route parses the request into the operation's inputs, calls exactly one application
 * operation, and renders the result. No route decides a refusal, checks a phase, reads the store or
 * knows a delivery adapter: those decisions belong to the application and domain layers, so this
 * module is the thinnest possible mapping from the transport shape to the operations (ADR-5,
 * `docs/04-architecture.md` §2.1).
 *
 * The refusal codes are carried through unchanged (`{ "refusal": "<code>" }`) with one documented
 * status per code (C-4); a transport-level input error uses a different field and status (C-5). A
 * success body never contains a refusal field, and a refusal body never contains success fields
 * other than the optional session reference (which is carried in the cookie, not the body).
 *
 * The routes are documented in `docs/08-api.md`; that document is the register a route must be
 * added to in the same change (C-14).
 */

import {
  optionalStringArray,
  requireInstant,
  requireOptionLabels,
  requireString,
  TransportError,
} from './wire.js';
import { countRows, formList, formView } from './serialize.js';
import { createReleaseSignInStateSerializer } from './sign-in-state.js';

/**
 * The documented mapping from each stable refusal code to an HTTP status. The status is a
 * transport detail; the code is the contract. A code that is not in this table is a defect and is
 * surfaced as a system fault rather than given an invented status.
 */
export const REFUSAL_STATUS = Object.freeze({
  not_administrator: 403,
  wrong_credentials: 401,
  not_signed_in: 401,
  wrong_sign_in_code: 401,
  code_delivery_failed: 502,
  account_not_found: 404,
  form_not_found: 404,
  form_not_open: 409,
  form_closed: 409,
  invalid_option: 422,
  multiple_options: 422,
  already_voted: 409,
  form_has_ballots: 409,
  options_frozen: 409,
  phone_taken: 409,
  final_count_not_available: 409,
});

/**
 * Render one application result.
 *
 * @param {object} result the application operation's result
 * @param {number} successStatus
 * @param {(data: object) => object} render
 */
function respond(result, successStatus, render) {
  if (result.ok === true) {
    return { status: successStatus, body: render(result.data), sessionRef: result.sessionRef };
  }
  if (typeof result.refusal === 'string') {
    const status = REFUSAL_STATUS[result.refusal];
    if (status === undefined) {
      throw new Error(`the application returned an undocumented refusal code: ${result.refusal}`);
    }
    return { status, body: { refusal: result.refusal }, sessionRef: result.sessionRef };
  }
  if (typeof result.inputError === 'string') {
    // A referenced record for which the specification defines no refusal code. It is reported as a
    // transport-level input error, which C-5 requires to be distinguishable from all sixteen codes.
    throw new TransportError(
      404,
      result.inputError,
      'the referenced record does not exist or is not addressable by this operation',
    );
  }
  throw new Error('the application operation returned an unrecognised result');
}

/**
 * @param {object} operations the application operations assembled by the composition root
 * @param {object} [serializers]
 * @param {(data: object) => object} [serializers.signInState] the sign-in-state response shape
 *   selected by composition. The default is the release shape, which has no `pending_code` member,
 *   so a caller that does not decide gets the safe shape; the simulated composition passes the
 *   simulated shape explicitly (ADR-14).
 */
export function createRoutes(operations, { signInState: signInStateSerializer } = {}) {
  const signInState = signInStateSerializer ?? createReleaseSignInStateSerializer();
  return [
    {
      method: 'POST',
      pattern: '/api/administrator/sign-in',
      handle: async ({ body }) =>
        respond(
          await operations.identity.signInAdministrator({ secret: requireString(body, 'secret') }),
          200,
          (data) => data,
        ),
    },
    {
      method: 'POST',
      pattern: '/api/voter/sign-in/start',
      handle: async ({ body, sessionRef }) =>
        respond(
          await operations.identity.startVoterSignIn({
            sessionRef,
            phoneNumber: requireString(body, 'phone_number'),
          }),
          200,
          (data) => data,
        ),
    },
    {
      method: 'POST',
      pattern: '/api/voter/sign-in/complete',
      handle: async ({ body, sessionRef }) =>
        respond(
          await operations.identity.completeVoterSignIn({
            sessionRef,
            code: requireString(body, 'code'),
          }),
          200,
          (data) => data,
        ),
    },
    {
      method: 'GET',
      pattern: '/api/forms',
      handle: async () =>
        respond(await operations.forms.listVotingForms(), 200, (data) => formList(data.forms)),
    },
    {
      method: 'POST',
      pattern: '/api/forms',
      handle: async ({ body, sessionRef }) =>
        respond(
          await operations.forms.createVotingForm({
            sessionRef,
            name: requireString(body, 'name'),
            opensAt: requireInstant(body, 'opens_at'),
            closesAt: requireInstant(body, 'closes_at'),
          }),
          201,
          (data) => ({ form: formView(data.form) }),
        ),
    },
    {
      method: 'GET',
      pattern: '/api/forms/:form_ref',
      handle: async ({ params }) =>
        respond(await operations.forms.viewVotingForm({ formRef: params.form_ref }), 200, (data) => ({
          form: formView(data.form),
        })),
    },
    {
      method: 'PUT',
      pattern: '/api/forms/:form_ref/options',
      handle: async ({ body, params, sessionRef }) =>
        respond(
          await operations.forms.changeOptions({
            sessionRef,
            formRef: params.form_ref,
            labels: requireOptionLabels(body, 'options'),
          }),
          200,
          (data) => ({ form: formView(data.form) }),
        ),
    },
    {
      method: 'PUT',
      pattern: '/api/forms/:form_ref/closing-time',
      handle: async ({ body, params, sessionRef }) =>
        respond(
          await operations.forms.changeClosingTime({
            sessionRef,
            formRef: params.form_ref,
            closesAt: requireInstant(body, 'closes_at'),
          }),
          200,
          (data) => ({ form: formView(data.form) }),
        ),
    },
    {
      method: 'DELETE',
      pattern: '/api/forms/:form_ref',
      handle: async ({ params, sessionRef }) =>
        respond(
          await operations.forms.deleteVotingForm({ sessionRef, formRef: params.form_ref }),
          200,
          (data) => data,
        ),
    },
    {
      method: 'POST',
      pattern: '/api/forms/:form_ref/ballots',
      handle: async ({ body, params, sessionRef }) =>
        respond(
          await operations.balloting.castBallot({
            sessionRef,
            formRef: params.form_ref,
            optionRefs: optionalStringArray(body, 'option_refs'),
          }),
          201,
          (data) => data,
        ),
    },
    {
      method: 'GET',
      pattern: '/api/forms/:form_ref/live-count',
      handle: async ({ params, sessionRef }) =>
        respond(
          await operations.counts.liveCount({ sessionRef, formRef: params.form_ref }),
          200,
          (data) => ({
            form_ref: data.form_ref,
            phase: data.phase,
            count_available: data.count_available,
            counts: data.counts === null ? null : countRows(data.counts),
          }),
        ),
    },
    {
      method: 'GET',
      pattern: '/api/forms/:form_ref/final-count',
      handle: async ({ params, sessionRef }) =>
        respond(
          await operations.counts.finalCount({ sessionRef, formRef: params.form_ref }),
          200,
          (data) => ({
            form_ref: data.form_ref,
            phase: data.phase,
            counts: countRows(data.counts),
          }),
        ),
    },
    {
      method: 'POST',
      pattern: '/api/accounts',
      handle: async ({ body, sessionRef }) =>
        respond(
          await operations.accounts.createAccount({
            sessionRef,
            name: requireString(body, 'name'),
            phoneNumber: requireString(body, 'phone_number'),
          }),
          201,
          (data) => data,
        ),
    },
    {
      method: 'GET',
      pattern: '/api/failed-sign-ins',
      handle: async ({ sessionRef }) =>
        respond(await operations.identity.listFailedSignIns({ sessionRef }), 200, (data) => data),
    },
    {
      method: 'POST',
      pattern: '/api/failed-sign-ins/:sign_in_ref/reissue',
      handle: async ({ params, sessionRef }) =>
        respond(
          await operations.identity.reissueSignInCode({
            sessionRef,
            signInRef: params.sign_in_ref,
          }),
          200,
          (data) => data,
        ),
    },
    {
      method: 'GET',
      pattern: '/api/sign-in-state',
      // The caller's own state only; no request body, query parameter or subject reference is read
      // (ADR-13). The shape is the composition's choice: the release shape has no pending code.
      handle: async ({ sessionRef }) =>
        respond(await operations.identity.readSignInState({ sessionRef }), 200, signInState),
    },
  ];
}
