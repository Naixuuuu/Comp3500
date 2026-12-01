/**
 * The interface's wording — the client's only source of sentences.
 *
 * Every string is taken from `docs/10-ux-design.md` v2.0 §3–§7: the message table in §7.7 (including the
 * seven messages amended to carry a next step), the screen-local wording of §4, and the honesty
 * statements whose exact place §7.8 fixes. The client does not invent a message; a refusal code is
 * never shown as a raw code to the person.
 */

export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'unknown';

export const FOOTER =
  'Prototype: text-message delivery is simulated until release; the phone number is not verified; ' +
  'casting a ballot gives no receipt.';

// --- honesty statements (placed by the screens, never footer-only) ---------------------------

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

export const REGISTRATION_HONESTY =
  'The system does not verify that the phone number belongs to you. When you sign in, it checks the ' +
  'code, not who owns the phone. Anyone can create an account with any phone number, and the system ' +
  'cannot tell whether two accounts belong to the same person.';

export const REGISTRATION_ONE_ACCOUNT = 'One phone number belongs to one account.';

// --- generic failures ------------------------------------------------------------------------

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

export const PAGE_NOT_FOUND = 'That page does not exist. Go back to the voting forms list.';

export const FORM_NOT_FOUND = 'This voting form does not exist. It may have been deleted. Go back to the voting forms list.';

export const INPUT_ERROR = 'The system did not accept one of the values. Check the fields and try again.';

export const PHASE = Object.freeze({
  not_open: 'Not yet open',
  open: 'Open for voting',
  closed: 'Closed',
});

export const PHASE_STATEMENT = Object.freeze({
  not_open: 'Voting on this form has not opened yet.',
  open: 'Voting on this form is open.',
  closed: 'Voting on this form has closed.',
});

export const PHASE_LOWER = Object.freeze({
  not_open: 'not yet open',
  open: 'open',
  closed: 'closed',
});

export const REPLACEMENT_ADMIN_TO_VOTER =
  'You are signed in as administrator in this browser. Signing in as a voter will replace that sign-in.';

export function replacementVoterToAdmin(maskedPhone) {
  return `You are signed in to the account ending ${maskedPhone} in this browser. Signing in as administrator will replace that sign-in.`;
}

export function signedInAsAccount(maskedPhone) {
  return `You are signed in to the account ending ${maskedPhone}.`;
}

export function accountCreatedThirdPerson(name, maskedPhone) {
  return `Account created: ${name}. The phone number, shown masked, is ${maskedPhone}.`;
}

export function accountCreatedOwn(maskedPhone) {
  return `Your account was created. The phone number, shown masked, is ${maskedPhone}. Now sign in with a sign-in code.`;
}

export function closingTimeChanged(localTime, zone, phase) {
  return `Closing time changed to ${localTime} (${zone}). Voting on this form is now ${phase}.`;
}

/** The phone input helpers (§3.7). The client does not add a format rule of its own. */
export const PHONE_GROUP_HELPER =
  'Choose the calling code, then type the national number. Spaces, hyphens, brackets and dots are ' +
  'ignored; leading zeros are significant. The system matches the number in its stored form.';
export const NATIONAL_NUMBER_HELPER =
  'The part after the calling code, for example 9123 4567. Spaces, hyphens, brackets and dots are ' +
  'ignored; leading zeros are significant.';

// --- refusals (§7.7) -------------------------------------------------------------------------

export const REFUSAL = Object.freeze({
  not_administrator:
    'This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was changed.',
  not_administrator_live_count:
    'The live count is only available to a signed-in administrator. Sign in as administrator.',
  wrong_credentials:
    'That administrator secret is not correct. Nothing was signed in. Check the secret and try again; ' +
    'it is set when the system is installed and has no reset.',
  not_signed_in_cast: 'You are not signed in to an account. Sign in to cast a ballot.',
  not_signed_in_final_count: 'Sign in to see the final count.',
  wrong_sign_in_code:
    'That sign-in code is not correct. If you have not started the sign-in in this browser, start it again.',
  code_delivery_failed:
    'The sign-in code could not be delivered. The system has recorded the failure and the ' +
    'administrator can re-issue the code. Start the sign-in again; if it fails again, ask the administrator.',
  form_not_found: FORM_NOT_FOUND,
  form_not_open:
    'Voting on this form has not opened yet. No ballot was cast. Wait until the opening time; this ' +
    'page shows the countdown when it opens.',
  form_closed_cast:
    'Voting on this form has closed. No ballot was cast. Reload the form to see its closed state.',
  form_closed_options:
    'The voting form has closed, so its options cannot be changed. Nothing was changed. Re-read the ' +
    'form to see its closed state.',
  form_closed_closing:
    'The voting form has closed, so its closing time cannot be changed. Nothing was changed. Re-read ' +
    'the form to see its closed state.',
  invalid_option:
    "The ballot was not accepted because the option was not one of this voting form's options. No " +
    'ballot was recorded. Reload the form and try again.',
  multiple_options:
    'The ballot was not accepted because it named more than one option. No ballot was recorded. ' +
    'Choose exactly one option and try again.',
  already_voted:
    'This account has already cast a ballot on this voting form. Only one ballot per account is ' +
    'allowed on each voting form. No second ballot was recorded. You can see the final count after ' +
    'the voting form closes.',
  form_has_ballots:
    'This voting form holds recorded ballots, so it cannot be deleted. Recorded ballots are ' +
    'permanent, and nothing was deleted. No further action is possible for this form.',
  options_frozen:
    'Voting has started, so the options can no longer be changed. Nothing was changed. The options ' +
    'stay as they are when voting starts.',
  phone_taken_admin:
    'That phone number already belongs to another account. The account was not created. Enter a ' +
    'different phone number.',
  phone_taken_public: 'That phone number already belongs to an account. Sign in with it instead.',
  final_count_not_available:
    'The final count is not available until voting on this form has stopped. Check again after the ' +
    'closing time.',
});

/** `account_not_found` echoes the person's own two values and offers the registration route (§3.7). */
export function accountNotFound(callingCode, nationalNumber) {
  return (
    `No account matches the calling code +${callingCode} and the national number ${nationalNumber}. ` +
    'Check the calling code and the number. If you have no account, create one.'
  );
}

export const CHOOSE_ONE_OPTION = 'Choose one option first.';

export const REISSUE_TARGET = Object.freeze({
  reissue_target_account_not_found:
    'No account has that calling code and national number. Check both and enter them as they were ' +
    'stored when the account was created.',
  reissue_target_not_found:
    'That account has no failed sign-in waiting for a new code. The voter should start the sign-in again.',
  reissue_target_ambiguous:
    'That account has more than one failed sign-in and the system cannot tell which one is meant. ' +
    'Nothing was changed. Ask the voter to start the sign-in again so that only one failed sign-in remains.',
  reissue_target_no_longer_started:
    'That sign-in was completed or replaced before the code was re-issued. Nothing was changed.',
});

export const REISSUE_INPUT_ERROR =
  'The system did not accept the request. Check the calling code and the national number and try again.';

export const REGISTER_DEFENSIVE_NOT_ADMINISTRATOR =
  'Your account could not be created. The system refused the request unexpectedly. Try again; if it ' +
  'keeps happening, report it.';

export const REGISTER_INPUT_ERROR =
  'The system did not accept one of the values. Check the name, the calling code and the national number.';

export function registerFault() {
  return (
    'The request did not complete. We cannot tell whether the account was created. Try again with ' +
    'the same number: if the account was created, the number will be refused as already in use, ' +
    'which means it exists — then sign in.'
  );
}

export const THIRD_PERSON_HONESTY =
  'The system uses this number to deliver sign-in codes. It does not verify that the number belongs ' +
  'to the voter. One phone number belongs to one account, but the system cannot tell whether two ' +
  'accounts belong to the same person.';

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
});

// --- screen-local wordings (from the S-sections of §4) --------------------------------------

export const SCREEN = Object.freeze({
  createFormInput: 'The system did not accept one of the values. Check the name, the times and the option labels.',
  createFormFault:
    'The request did not complete. We cannot tell whether the voting form was created. Check the ' +
    'voting forms list before trying again.',
  manageFault:
    'The request did not complete. We cannot tell whether the change was saved. Reload the form to ' +
    'see its current state before trying again.',
  deleteFault:
    'The request did not complete. We cannot tell whether the voting form was deleted. Check the ' +
    'voting forms list before trying again.',
  adminAccountInput: 'The system did not accept one of the values. Check the name and the phone number.',
  adminAccountFault:
    'The request did not complete. We cannot tell whether the account was created. Try again with ' +
    'the same number; if the account exists, the same phone number will be refused as already in use.',
  reissueFault:
    'The request did not complete. We cannot tell whether the code was re-issued. Reload the page ' +
    'before trying again.',
  unsavedChanges: 'You have unsaved changes. Leave without saving?',
  leave: 'Leave',
  stay: 'Stay',
  countdownZero:
    'The countdown has reached zero. Reload to check whether voting is still open.',
});

export function retryableFormNotFound(extra = '') {
  return FORM_NOT_FOUND + extra;
}
