/**
 * The sixteen operation identities, in one place.
 *
 * A refusal carries its operation identity (ADR-006: "the code, the operation identity and an
 * unforgeable provenance marker"), and the HTTP edge's route catalogue needs the same names. Defining
 * them here rather than twice means a refusal can never name an operation the route table does not
 * have. It lives in the identity part because `docs/04-architecture.md` §2.3 lets every rule part and
 * the edge import identity, while the edge may not import the domain, persistence or ports — so this
 * is the only shared home that adds no edge to the permitted table.
 *
 * The names are identifiers, not interface wording: they are carried inside the system and in the
 * interface reference's operation table, never shown to a person.
 */

export const OPERATION = Object.freeze({
  ADMINISTRATOR_SIGN_IN: 'administrator-sign-in',
  VOTER_SIGN_IN_START: 'voter-sign-in-start',
  VOTER_SIGN_IN_COMPLETE: 'voter-sign-in-complete',
  REISSUE_SIGN_IN_CODE: 'reissue-sign-in-code',
  LIST_VOTING_FORMS: 'list-voting-forms',
  VIEW_VOTING_FORM: 'view-voting-form',
  VIEW_LIVE_COUNT: 'view-live-count',
  VIEW_FINAL_COUNT: 'view-final-count',
  CREATE_VOTING_FORM: 'create-voting-form',
  CHANGE_VOTING_FORM_OPTIONS: 'change-voting-form-options',
  CHANGE_VOTING_FORM_CLOSING_TIME: 'change-voting-form-closing-time',
  DELETE_VOTING_FORM: 'delete-voting-form',
  CAST_BALLOT: 'cast-ballot',
  CREATE_VOTER_ACCOUNT: 'create-voter-account',
  START_REGISTRATION: 'start-registration',
  VIEW_DELIVERY_SETTINGS: 'view-delivery-settings',
  UPDATE_DELIVERY_SETTINGS: 'update-delivery-settings',
  SIGN_OUT: 'sign-out',
  READ_SESSION: 'read-session',
});

/** The 16 refusal codes are the domain's closed vocabulary (`docs/02-specification.md` §3.0). */
