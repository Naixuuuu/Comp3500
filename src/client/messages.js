/**
 * The interface's wording — the client's only source of sentences.
 *
 * Every string here is taken from `docs/10-ux-design.md` §4 and §7.7, or is the screen-local wording
 * that document fixes for a named state. The client calls these constants and functions; it does not
 * invent a message. Refusal codes are never shown as codes: the person sees the message this module
 * returns. The same module is the register the message audit (TST-28) reads.
 */

export const FOOTER =
  'Prototype: text-message delivery is simulated until release; the phone number is not verified; ' +
  'casting a ballot gives no receipt.';

export const PHONE_NOT_VERIFIED =
  'This step checks the sign-in code. It does not verify that the phone number belongs to you.';

export const SIMULATED_CODE =
  'This code is shown on the screen because delivery is simulated in this prototype. Anyone who can ' +
  'see this screen can complete this step.';

export const RELEASE_CODE_SENT =
  'A sign-in code has been sent as a text message to the phone number on the account. Enter it below.';

export const NO_SIGN_OUT = 'You stay signed in until you close the browser. There is no sign-out.';

export const ADMIN_NO_RESET =
  'The administrator secret is set when the system is installed. There is no reset; if it is lost, ' +
  'the person who installed the system must set it again.';

export const COUNTDOWN_NOTE =
  'The countdown shows the time remaining that the server reported when this page loaded. The server ' +
  'decides whether a ballot is accepted.';

export const ONE_BALLOT_NOTE =
  'You can cast one ballot on this voting form. This page cannot show whether this account has ' +
  'already cast one; if it has, the system will refuse a second ballot.';

export const NO_RECEIPT =
  'There is no receipt and no confirmation number. The system keeps no record you can use to check ' +
  'this ballot later, and a cast ballot cannot be changed.';

export const LIVE_COUNT_NOTE =
  'These counts are read from the system when the panel loads or when you refresh them; they do not ' +
  'update by themselves.';

export const FINAL_COUNT_NOTE = "These are the system's counts of recorded ballots.";

export const FAULT =
  'The system hit an unexpected error. We cannot tell whether the action was applied. Reload the ' +
  'page or go back to the voting forms list before trying again.';

export const NETWORK = 'The system could not be reached. Check the connection and try again.';

export const CAST_FAULT =
  'The request did not complete. We cannot tell whether the ballot was recorded. If you try again, ' +
  'the system will refuse a second ballot when one was already recorded.';

export const COUNTDOWN_ZERO =
  'The countdown has reached zero. Reload to check whether voting is still open.';

export const LOAD_FAILED = 'The voting forms could not be loaded. Try again.';

export const PAGE_NOT_FOUND = 'That page does not exist.';

export const FORM_NOT_FOUND = 'This voting form does not exist. It may have been deleted.';

export const PHASE = Object.freeze({
  NOT_OPEN: 'Not yet open',
  OPEN: 'Open for voting',
  CLOSED: 'Closed',
});

export const PHASE_STATEMENT = Object.freeze({
  not_open: 'Voting on this form has not opened yet.',
  open: 'Voting on this form is open.',
  closed: 'Voting on this form has closed.',
});

export const REPLACEMENT_ADMIN_TO_VOTER =
  'You are signed in as administrator in this browser. Signing in as a voter will replace that sign-in.';

export function replacementVoterToAdmin(maskedPhone) {
  return `You are signed in to the account ending ${maskedPhone} in this browser. Signing in as administrator will replace that sign-in.`;
}

export function signedInAsAccount(maskedPhone) {
  return `You are signed in to the account ending ${maskedPhone}.`;
}

export function accountCreated(name, maskedPhone) {
  return `Account created: ${name}. The phone number, shown masked, is ${maskedPhone}.`;
}

export function accountCreateFault() {
  return (
    'The request did not complete. We cannot tell whether the account was created. Check with the ' +
    'voter before trying again; if the account exists, the same phone number will be refused as ' +
    'already in use.'
  );
}

export function closingTimeChanged(localTime, zone, phase) {
  return `Closing time changed to ${localTime} (${zone}). Voting on this form is now ${phase}.`;
}

export const REFUSAL = Object.freeze({
  not_administrator:
    'This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was changed.',
  not_administrator_live_count:
    'The live count is only available to a signed-in administrator. Sign in as administrator.',
  wrong_credentials: 'That administrator secret is not correct. Nothing was signed in.',
  not_signed_in_cast: 'You are not signed in to an account. Sign in to cast a ballot.',
  not_signed_in_final_count: 'Sign in to see the final count.',
  wrong_sign_in_code:
    'That sign-in code is not correct. If you have not started the sign-in in this browser, start it again.',
  code_delivery_failed:
    'The sign-in code could not be delivered. The system has recorded the failure and the ' +
    'administrator can re-issue the code. Start the sign-in again; if it fails again, ask the administrator.',
  account_not_found:
    'No account has that exact phone number. Check the number and type it exactly as it was entered ' +
    'for your account.',
  form_not_found: FORM_NOT_FOUND,
  form_not_open: 'Voting on this form has not opened yet. No ballot was cast.',
  form_closed_cast: 'Voting on this form has closed. No ballot was cast.',
  form_closed_options:
    'The voting form has closed, so its options can no longer be changed. Nothing was changed.',
  form_closed_closing:
    'The voting form has closed, so its closing time can no longer be changed. Nothing was changed.',
  invalid_option:
    "The ballot was not accepted because the option was not one of this voting form's options. No " +
    'ballot was recorded. Reload the form and try again.',
  multiple_options:
    'The ballot was not accepted because it named more than one option. No ballot was recorded.',
  already_voted:
    'This account has already cast a ballot on this voting form. Only one ballot per account is ' +
    'allowed on each voting form. No second ballot was recorded.',
  form_has_ballots:
    'This voting form holds recorded ballots, so it cannot be deleted. Recorded ballots are ' +
    'permanent, and nothing was deleted.',
  options_frozen: 'Voting has started, so the options can no longer be changed. Nothing was changed.',
  phone_taken:
    'That phone number already belongs to another account. The account was not created. Enter a ' +
    'different phone number.',
  final_count_not_available:
    'The final count is not available until voting on this form has stopped. Check again after the ' +
    'closing time.',
});

export const CHOOSE_ONE_OPTION = 'Choose one option first.';

export const REISSUE_TARGET = Object.freeze({
  reissue_target_account_not_found:
    'No account has that exact phone number. Check the number and type it exactly as it was entered ' +
    'when the account was created.',
  reissue_target_not_found:
    'That account has no failed sign-in waiting for a new code. The voter should start the sign-in again.',
  reissue_target_ambiguous:
    'That account has more than one failed sign-in and the system cannot tell which one is meant. ' +
    'Nothing was changed. Ask the voter to start the sign-in again so that only one failed sign-in remains.',
  reissue_target_no_longer_started:
    'That sign-in was completed or replaced before the code was re-issued. Nothing was changed.',
});

export const INPUT_ERROR = 'The system did not accept one of the values. Check the fields and try again.';

export const REISSUE_INPUT_ERROR = 'The system did not accept the request. Check the phone number and try again.';

export const MESSAGES = Object.freeze({
  signedInAdministrator: 'Signed in as administrator.',
  ballotRecorded: 'Your ballot was recorded.',
  votingFormCreated: 'Voting form created.',
  optionsChanged: 'Options changed.',
  votingFormDeleted: 'The voting form was deleted.',
  reissuedDelivered:
    'A new sign-in code was generated and delivered. At release it arrives as a text message; in ' +
    'this prototype, ask the voter to start the sign-in again if no code appears.',
  reissuedFailed:
    'The new sign-in code could not be delivered either. The failure is recorded and the request can ' +
    'be repeated. Nothing else changed.',
  votingFormDoesNotExist: 'This voting form does not exist. It may have been deleted.',
  pageNotExist: 'That page does not exist.',
});
