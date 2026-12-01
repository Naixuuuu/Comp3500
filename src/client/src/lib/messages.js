/**
 * The interface's wording — the client's only source of sentences.
 *
 * The rules for what appears on the screen are `docs/10-ux-design.md` v3.0: §7 fixes the four honesty
 * requirements (the phone is not verified, the simulated code is on screen, the countdown is a display,
 * there is no receipt and no "already voted" state), §7.7 fixes every message, and §13.4 is the notes
 * audit — only the statements a requirement puts on the screen, plus the one merged phone helper,
 * survive. The client does not invent a message; a refusal code is never shown as a raw code.
 */

export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'unknown';

// --- one purpose sentence per screen (§13.3: the guidance is the layout, not more words) --------

export const PURPOSE = Object.freeze({
  home: 'Choose a voting form, then cast your ballot while it is open.',
  form: 'Cast your ballot while this voting form is open.',
  'voter-sign-in': 'Sign in with your account’s phone number; the code arrives on the next step.',
  'voter-sign-in-code': 'Enter the sign-in code to finish signing in.',
  'administrator-sign-in': 'Sign in as the administrator to create and manage voting forms.',
  'create-form': 'Create a voting form with a name, a window and its options.',
  manage: 'Change this voting form’s options or closing time, then save.',
  delete: 'Confirm the deletion; it cannot be undone.',
  'reissue-sign-in-code': 'Re-send a sign-in code for the account whose code did not arrive.',
  'delivery-settings': 'Read or change the text-message provider settings.',
  problem: 'Something went wrong; this page gets you back to the voting forms.',
  register: 'Create your account so you can sign in and cast a ballot.',
});

// --- honesty statements, at the points of use §7 and §14.2 fix --------------------------------

// CR-D22 removed the third-party warning from the 000000 disclosure. CR-D31 brings back the plain
// fact ("no provider is set, so the code is 000000") and adds an administrator instruction in a
// dedicated attention colour. The warning about what a third party could do remains removed.
// FR-28 is still met by making no verification claim at all.

export const DEFAULT_CODE_STATEMENT = 'No text-message provider is set, so the code is 000000.';
/** The stored-but-inactive configuration: a provider exists, but it is not the active route. */
export const STORED_INACTIVE_CODE_STATEMENT =
  'No text-message provider is active, so the code is 000000.';
export const ADMIN_ATTENTION = 'Administrator: set the text-message API in Delivery settings.';

/**
 * A truthful fallback for a test composition that binds a delivery adapter directly and shows a
 * random code. The delivered composition has only two states: the unconfigured `000000` (the
 * disclosure above) and a configured provider (no code on screen); this sentence is unreachable in
 * the delivered build and exists so a substituted-adapter composition cannot make the screen lie.
 */
export const SIMULATED_CODE_SHOWN =
  'This code is shown on the screen because delivery is simulated in this prototype. Anyone who can ' +
  'see this screen can complete this step.';

export const RELEASE_CODE_SENT =
  'A sign-in code has been sent as a text message to the phone number on the account.';

// CR-D24 removed the old "there is no sign-out" statement; a false statement is deleted, not softened.

export const COUNTDOWN_NOTE =
  // The second sentence, 'The server decides whether a ballot is accepted', was removed at the customer's
  // request. The first sentence still does FR-16's work: it says the countdown is a REPORT of what the
  // server sent, not a timer that grants or refuses. Removing both would leave a person free to believe
  // the number on the screen is what accepts the ballot.
  'The countdown shows the time remaining that the server reported when this page loaded.';

export const ONE_BALLOT_NOTE =
  'You can cast one ballot on this voting form. This page cannot show whether this account has ' +
  'already cast one; if it has, the system will refuse a second ballot.';

/**
 * CR-D38: shown in the ballot card when THIS BROWSER remembers a choice. It says "in this browser"
 * for the same reason the memory line does: the system holds no record, and a sentence that implied
 * one would contradict the no-receipt statement two lines below it.
 */
export const REMEMBERED_BALLOT_NOTE =
  'This browser remembers casting a ballot on this form. The option you chose is marked below.';

export const NO_RECEIPT =
  'There is no receipt and no confirmation number. The system keeps no record you can use to check ' +
  'this ballot later, and a cast ballot cannot be changed.';
export const SIGN_OUT_FAILED = 'The session could not be ended. Check the connection and try again.';
export const REMEMBERED_CHOICE = (label) => `In this browser, you chose: ${label}.`;
export const REMEMBERED_CHOICE_NONE =
  'In this browser, no choice is remembered for this form, so the chosen option cannot be shown.';

export const ADMIN_NO_RESET =
  'The administrator secret is set when the system is installed; there is no reset.';

/** The only phone helper left by §13.4: the part a person cannot infer from the control. */
export const PHONE_HELPER = 'Spaces, hyphens and brackets are ignored.';

export const LIVE_COUNT_NOTE = 'This count is a snapshot read when the panel loads.';
export const FINAL_COUNT_NOTE = 'This is the count of recorded ballots.';

export const THIRD_PERSON_HONESTY =
  'The system uses this number to deliver sign-in codes; it does not verify that the number belongs ' +
  'to the voter.';

// --- delivery settings (S12; operations 15/16; CR-D15) ---------------------------------------

export const DELIVERY_SETTINGS = Object.freeze({
  readFault:
    'The delivery settings could not be read. Reload the page and try again.',
  saveFault:
    'The request did not complete. We cannot tell whether the settings were saved. Reload the page ' +
    'to see their current state before trying again.',
  saved: 'Delivery settings saved.',
  incompleteProvider:
    'A text-message provider needs the provider account identifier, the auth token and the sender. ' +
    'Nothing was saved.',
  notAdministrator:
    'This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was changed.',
  configured:
    'A text-message provider is set: a random sign-in code is sent to the account phone number and ' +
    'is not shown on the screen.',
  // The customer removed the warnings on 1 December 2026 (CR-D22). The settings screen still states
  // WHICH of the three states the system is in, because that is configuration information an operator
  // needs to act on; it no longer states what a third party could do with it.
  unconfigured: 'Simulated: no text-message provider is configured.',
  storedInactive: 'Simulated: a provider is configured but not active.',
  modeNoProvider: 'Simulated — no provider configured',
  modeStoredInactive: 'Simulated — provider configured but not active',
  modeRelease: 'Text-message provider',
  tokenSet: 'Set',
  tokenNotSet: 'Not set',
  leaveTokenEmpty: 'Leave empty to keep the current token.',
  leaveIdentifierEmpty: 'Leave empty to keep the current provider account identifier.',
  maskedIdentifierNone: 'None',
});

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

/** The header's name form (CR-D32); the fallback above remains for a session without a name. */
export function signedInAsName(name) {
  return `You are signed in as ${name}.`;
}

export function accountCreatedThirdPerson(name, maskedPhone) {
  return `Account created: ${name}. The phone number, shown masked, is ${maskedPhone}.`;
}

export function accountCreatedOwn(maskedPhone) {
  return `Your account was created. The phone number, shown masked, is ${maskedPhone}. Now sign in with a sign-in code.`;
}

export function registrationCodeTo(maskedPhone) {
  return `Enter the code for the account being created with the phone number ending ${maskedPhone}.`;
}

export const RELEASE_REGISTRATION_CODE_SENT =
  'A code has been sent as a text message to the phone number on the account.';

export function closingTimeChanged(localTime, zone, phase) {
  return `Closing time changed to ${localTime} (${zone}). Voting on this form is now ${phase}.`;
}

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
  closing_time_not_after_opening:
    'The closing time must be after the opening time. Choose a later closing time and try again. ' +
    'Nothing was saved.',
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

export const MESSAGES = Object.freeze({
  signedInAdministrator: 'Signed in as administrator.',
  ballotRecorded: 'Your ballot was recorded.',
  votingFormCreated: 'Voting form created.',
  optionsChanged: 'Options changed.',
  votingFormDeleted: 'The voting form was deleted.',
  reissuedDelivered:
    'A new sign-in code was generated and delivered. Ask the voter to start the sign-in again if no ' +
    'code arrives.',
  reissuedFailed:
    'The new sign-in code could not be delivered either. The failure is recorded and the request can ' +
    'be repeated.',
});

// --- screen-local wordings --------------------------------------------------------------------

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
