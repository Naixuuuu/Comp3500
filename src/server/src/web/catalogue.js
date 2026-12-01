/**
 * The operation catalogue of the HTTP edge: one descriptor per documented operation, in the order of
 * `docs/07-software-specification.md` §2, and the only route table (`docs/04-architecture.md` §2.5).
 *
 * The edge registers exactly one Express route per descriptor through the one binder (ADR-006). The
 * table is data, not dispatch: every entry names the service object and method the binder calls, the
 * request shape the edge validates, and the path and method. `docs/08-api.md` documents the same
 * sixteen operations; TST-37 reads that document and matches it against this table's routes.
 */

import { OPERATION } from '../identity/operations.js';

export const OPERATION_CATALOGUE = Object.freeze(
  [
    {
      operation: OPERATION.ADMINISTRATOR_SIGN_IN,
      method: 'POST',
      path: '/api/administrator/sign-in',
      request: 'administratorSignIn',
      invoke: { part: 'identity', action: 'signInAdministrator' },
    },
    {
      operation: OPERATION.VOTER_SIGN_IN_START,
      method: 'POST',
      path: '/api/voter/sign-in/start',
      request: 'voterSignInStart',
      invoke: { part: 'identity', action: 'startVoterSignIn' },
    },
    {
      operation: OPERATION.VOTER_SIGN_IN_COMPLETE,
      method: 'POST',
      path: '/api/voter/sign-in/complete',
      request: 'voterSignInComplete',
      invoke: { part: 'identity', action: 'completeVoterSignIn' },
    },
    {
      operation: OPERATION.REISSUE_SIGN_IN_CODE,
      method: 'POST',
      path: '/api/administrator/sign-in-codes/reissue',
      request: 'reissueSignInCode',
      invoke: { part: 'identity', action: 'reissueSignInCode' },
    },
    {
      operation: OPERATION.LIST_VOTING_FORMS,
      method: 'GET',
      path: '/api/voting-forms',
      request: 'listVotingForms',
      invoke: { part: 'forms', action: 'listVotingForms' },
    },
    {
      operation: OPERATION.VIEW_VOTING_FORM,
      method: 'GET',
      path: '/api/voting-forms/:form_ref',
      request: 'viewVotingForm',
      invoke: { part: 'forms', action: 'viewVotingForm' },
    },
    {
      operation: OPERATION.VIEW_LIVE_COUNT,
      method: 'GET',
      path: '/api/voting-forms/:form_ref/live-count',
      request: 'viewLiveCount',
      invoke: { part: 'counts', action: 'viewLiveCount' },
    },
    {
      operation: OPERATION.VIEW_FINAL_COUNT,
      method: 'GET',
      path: '/api/voting-forms/:form_ref/final-count',
      request: 'viewFinalCount',
      invoke: { part: 'counts', action: 'viewFinalCount' },
    },
    {
      operation: OPERATION.CREATE_VOTING_FORM,
      method: 'POST',
      path: '/api/voting-forms',
      request: 'createVotingForm',
      invoke: { part: 'forms', action: 'createVotingForm' },
    },
    {
      operation: OPERATION.CHANGE_VOTING_FORM_OPTIONS,
      method: 'PUT',
      path: '/api/voting-forms/:form_ref/options',
      request: 'changeVotingFormOptions',
      invoke: { part: 'forms', action: 'changeVotingFormOptions' },
    },
    {
      operation: OPERATION.CHANGE_VOTING_FORM_CLOSING_TIME,
      method: 'PUT',
      path: '/api/voting-forms/:form_ref/closing-time',
      request: 'changeVotingFormClosingTime',
      invoke: { part: 'forms', action: 'changeVotingFormClosingTime' },
    },
    {
      operation: OPERATION.DELETE_VOTING_FORM,
      method: 'DELETE',
      path: '/api/voting-forms/:form_ref',
      request: 'deleteVotingForm',
      invoke: { part: 'forms', action: 'deleteVotingForm' },
    },
    {
      operation: OPERATION.CAST_BALLOT,
      method: 'POST',
      path: '/api/voting-forms/:form_ref/ballots',
      request: 'castBallot',
      invoke: { part: 'balloting', action: 'castBallot' },
    },
    {
      operation: OPERATION.CREATE_VOTER_ACCOUNT,
      method: 'POST',
      path: '/api/accounts',
      request: 'createVoterAccount',
      invoke: { part: 'accounts', action: 'createVoterAccount' },
    },
    {
      operation: OPERATION.VIEW_DELIVERY_SETTINGS,
      method: 'GET',
      path: '/api/administrator/delivery-settings',
      request: 'viewDeliverySettings',
      invoke: { part: 'deliverySettings', action: 'readDeliverySettings' },
    },
    {
      operation: OPERATION.UPDATE_DELIVERY_SETTINGS,
      method: 'PUT',
      path: '/api/administrator/delivery-settings',
      request: 'updateDeliverySettings',
      invoke: { part: 'deliverySettings', action: 'updateDeliverySettings' },
    },
    {
      operation: OPERATION.SIGN_OUT,
      method: 'POST',
      path: '/api/sign-out',
      request: 'signOut',
      invoke: { part: 'identity', action: 'signOut' },
    },
    {
      operation: OPERATION.READ_SESSION,
      method: 'GET',
      path: '/api/session',
      request: 'readSession',
      invoke: { part: 'identity', action: 'readSession' },
    },
    {
      operation: OPERATION.START_REGISTRATION,
      method: 'POST',
      path: '/api/registration/start',
      request: 'startRegistration',
      invoke: { part: 'accounts', action: 'startRegistration' },
    },
  ].map((descriptor) => Object.freeze(descriptor)),
);
