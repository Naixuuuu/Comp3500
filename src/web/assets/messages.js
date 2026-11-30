/**
 * The client's message register.
 *
 * Every user-visible string the client shows lives here, with a stable identifier, so the message
 * audit (TST-28, C-14) has a finite object to check and a message added later is a visible change in
 * one file. The refusal messages are transcribed exactly from `docs/06-ux-design.md` §4.2 (the
 * stable code is the mapping key); the honesty copy is transcribed exactly from §5.2 and §5.3; the
 * phase messages from the P-4 pattern. The wording is the UX design's and must not be paraphrased
 * here — a different sentence in this file is a defect against the design.
 *
 * This module is pure data (no DOM, no imports) so a test can import it in Node.
 */

/** The refusal table of `docs/06-ux-design.md` §4.2. Key: code + context. */
export const REFUSAL_MESSAGES = Object.freeze({
  not_administrator: Object.freeze({
    id: 'refusal.not_administrator',
    // Shown at the top of the affected region, with the entries kept (the sign-in link opens in a
    // new tab so the entries on the page are not lost).
    text: 'You are not signed in as administrator, so nothing was changed. Sign in as administrator and then try again.',
  }),
  wrong_credentials: Object.freeze({
    id: 'refusal.wrong_credentials',
    text: 'That administrator secret is not correct. The sign-in was not completed.',
  }),
  not_signed_in: Object.freeze({
    ballot: Object.freeze({
      id: 'refusal.not_signed_in.ballot',
      text: 'You are not signed in to an account, so no ballot was cast. Sign in to vote and then try again.',
    }),
    final_count: Object.freeze({
      id: 'refusal.not_signed_in.final_count',
      text: 'You are not signed in, so the final count is not shown. Sign in to see it.',
    }),
  }),
  wrong_sign_in_code: Object.freeze({
    id: 'refusal.wrong_sign_in_code',
    text: 'That sign-in code is not correct. Your sign-in is not complete. Check the code and try again.',
  }),
  code_delivery_failed: Object.freeze({
    simulated: Object.freeze({
      id: 'refusal.code_delivery_failed.simulated',
      text: 'The sign-in code could not be delivered. Your sign-in is not complete. Tell the administrator so they can re-issue the code; when it is re-issued, reload this page to see the new code.',
    }),
    release: Object.freeze({
      id: 'refusal.code_delivery_failed.release',
      text: 'The sign-in code could not be delivered. Your sign-in is not complete. Tell the administrator so they can re-issue the code; when it is re-issued, a new text message will arrive.',
    }),
  }),
  account_not_found: Object.freeze({
    id: 'refusal.account_not_found',
    text: 'No account matches that phone number. Your sign-in was not started. Type the number exactly as it was entered for your account, including spaces and symbols.',
  }),
  form_not_found: Object.freeze({
    id: 'refusal.form_not_found',
    text: 'No voting form with that reference exists. It may have been deleted. Nothing was changed.',
    // Appended when the refusal follows a ballot attempt (§4.2).
    ballot_suffix: ' No ballot was recorded.',
  }),
  form_not_open: Object.freeze({
    id: 'refusal.form_not_open',
    // {opening_time} and {zone} are substituted at render time from the form's opening instant.
    template: 'This voting form is not open yet, so no ballot was cast. It opens at {opening_time} ({zone}).',
  }),
  form_closed: Object.freeze({
    ballot: Object.freeze({
      id: 'refusal.form_closed.ballot',
      text: 'Voting on this voting form has closed, so no ballot was cast. No ballot can be cast after the closing time.',
    }),
    closing_time: Object.freeze({
      id: 'refusal.form_closed.closing_time',
      text: 'This voting form has closed. Its closing time cannot be changed, and it cannot be reopened for voting. Nothing was changed.',
    }),
    options: Object.freeze({
      id: 'refusal.form_closed.options',
      text: 'This voting form has closed. Its options cannot be changed. Nothing was changed.',
    }),
  }),
  invalid_option: Object.freeze({
    id: 'refusal.invalid_option',
    text: 'A ballot must name exactly one option of this voting form. No ballot was recorded. Choose one option and try again.',
  }),
  multiple_options: Object.freeze({
    id: 'refusal.multiple_options',
    text: 'A ballot can name only one option. No ballot was recorded. Choose exactly one option and try again.',
  }),
  already_voted: Object.freeze({
    id: 'refusal.already_voted',
    text: 'This account has already cast a ballot on this voting form. Only one ballot per account is allowed on each voting form, so no second ballot was recorded.',
  }),
  form_has_ballots: Object.freeze({
    id: 'refusal.form_has_ballots',
    text: 'This voting form holds recorded ballots, so it cannot be deleted. Recorded ballots are permanent, and a voting form that holds one can never be deleted. Nothing was deleted.',
  }),
  options_frozen: Object.freeze({
    id: 'refusal.options_frozen',
    text: 'This voting form has opened, so its options can no longer be changed. Nothing was changed.',
  }),
  phone_taken: Object.freeze({
    id: 'refusal.phone_taken',
    text: 'That phone number already belongs to an account. The account was not created. Each phone number belongs to exactly one account; enter a different number.',
  }),
  final_count_not_available: Object.freeze({
    id: 'refusal.final_count_not_available',
    text: 'The final count is not available while voting on this voting form is still in progress. It becomes available after the closing time. No count is shown.',
  }),
});

/** The phase statements of the P-4 pattern. */
export const PHASE_MESSAGES = Object.freeze({
  not_open: Object.freeze({ id: 'phase.not_open', text: 'Not yet open for voting.' }),
  open: Object.freeze({ id: 'phase.open', text: 'Open for voting.' }),
  closed: Object.freeze({
    id: 'phase.closed',
    text: 'Voting on this voting form has closed.',
    cannot_reopen: 'A closed voting form cannot be reopened for voting.',
  }),
});

/** The honesty copy of `docs/06-ux-design.md` §5.2 and §5.3. Every occurrence of a verification
 * word is inside a negation; the message audit (NE-5) checks exactly that. */
export const HONESTY = Object.freeze({
  heading: 'What this sign-in step does and does not prove.',
  simulated: Object.freeze([
    'Until release, the sign-in code is not sent as a text message. It is shown on this screen and recorded in the audit trail, so the step can be demonstrated without a real phone.',
    'Anyone who can see this screen can complete the step. Entering the code shows that the code was entered correctly; it does not prove that the phone number belongs to you.',
  ]),
  release: Object.freeze([
    'A sign-in code is sent as a text message to the phone number on the account. Entering it shows that you can read the code; it does not prove that the phone number belongs to you.',
  ]),
  codePanelNote:
    'Shown on screen because delivery is simulated until release. Anyone who can see this screen can complete this step.',
  accountCreationNote:
    'The system uses this number to deliver sign-in codes. It does not verify that the number belongs to the voter. One phone number belongs to one account, but the system cannot tell whether two accounts belong to the same person.',
});

/** The session bar (P-1 / §4.6). The masked number is appended as its own hook element. */
export const SESSION_BAR = Object.freeze({
  administratorLabel: 'Administrator:',
  voterLabel: 'Voter:',
  notSignedIn: 'not signed in',
  signedInAdministrator: 'signed in',
  signedInVoterPrefix: 'signed in to the account ending ',
  administratorSignInLink: 'Administrator sign-in',
  voterSignInLink: 'Voter sign-in',
});

/** Loading labels (P-8 / §4.4). */
export const LOADING = Object.freeze({
  votingForms: 'Loading voting forms…',
  votingForm: 'Loading the voting form…',
  liveCount: 'Loading the live count…',
  finalCount: 'Loading the final count…',
  deliveryFailures: 'Loading delivery failures…',
  startingSignIn: 'Starting sign-in…',
  completingSignIn: 'Completing sign-in…',
  castingBallot: 'Casting ballot…',
  creatingVotingForm: 'Creating voting form…',
  savingOptions: 'Saving options…',
  savingClosingTime: 'Saving closing time…',
  deletingVotingForm: 'Deleting voting form…',
  creatingAccount: 'Creating account…',
  reissuingCode: 'Re-issuing sign-in code…',
  checkingVotingForm: 'Checking the voting form…',
});

/** Empty states (§4.4). */
export const EMPTY = Object.freeze({
  formsAnyone: 'No voting forms have been created yet. The administrator creates them.',
  formsAdministrator: 'No voting forms have been created yet. Create the first voting form.',
  deliveryFailures: 'No sign-in code deliveries have failed.',
  deliveryFailuresHint: 'Failed deliveries appear here so you can re-issue the code.',
  optionsEditor: 'No options yet. A voting form with no options cannot accept any ballot.',
  optionsView: 'This voting form has no options.',
  noBallotOptions:
    'This voting form has no options, so no ballot can be cast on it.',
});

/** Transport-failure and unknown-outcome copy (§4.4 / P-10). */
export const TRANSPORT = Object.freeze({
  forms: 'The voting forms could not be loaded. Reload to try again.',
  votingForm: 'This voting form could not be loaded. Reload to try again.',
  liveCount: 'The live count could not be loaded. Retry.',
  liveCountStale: 'The live count could not be refreshed. The numbers shown may be out of date.',
  finalCount: 'The final count could not be loaded. Error. Retry.',
  deliveryFailures: 'The delivery failures could not be loaded. Reload to try again.',
  sessionState: 'Your sign-in state could not be loaded. Reload to try again.',
  generic: 'The request did not complete.',
  castBallotUnknown:
    'The request did not complete, so we cannot say whether your ballot was recorded. Cast again: if the first attempt was recorded, the system will refuse the second with “already voted” and record nothing more.',
  createAccountUnknown:
    'The request did not complete, so the account may or may not have been created. Try again with the same details: if it was created, the same phone number will be refused as already in use, which shows that it exists.',
  createFormUnknown:
    'The request did not complete, so the voting form may or may not have been created. Look at the voting form list before trying again.',
  saveOptionsUnknown:
    'The request did not complete, so the change may or may not have been saved. Reload this voting form to see its saved state before trying again.',
  saveClosingTimeUnknown:
    'The request did not complete, so the change may or may not have been saved. Reload this voting form to see its saved state before trying again.',
  deleteFormUnknown:
    'The request did not complete, so we cannot say whether the voting form was deleted. Look at the voting form list.',
  reissueUnknown:
    'The request did not complete, so we cannot say whether the code was re-issued. Reload this list: if the entry is gone, the delivery succeeded.',
  countdownCheckFailed:
    'The countdown has reached zero. Reload this page to check whether the voting form is still open.',
  retry: 'Retry',
  reload: 'Reload',
});

/** Input errors that are transport-level, not refusal codes (§5.3 of the architecture). */
export const INPUT_ERRORS = Object.freeze({
  name: 'Enter a name.',
  openingTime: 'Enter an opening time.',
  closingTime: 'Enter a closing time.',
  phone: 'Enter a phone number.',
  secret: 'Enter the administrator secret.',
  code: 'Enter the sign-in code.',
  optionLabel: 'Every option needs a label. Remove the empty option or give it a label.',
});

/** The status template S10. */
export const STATUS_PAGE = Object.freeze({
  formNotFoundTitle: 'Voting form not found',
  pageNotFoundTitle: 'Page not found',
  formNotFound: 'No voting form with that reference exists. It may have been deleted. Nothing was changed.',
  pageNotFound: 'That page does not exist. Nothing was changed.',
  backToForms: 'Back to voting forms',
});

export const CONFIRMATION = Object.freeze({
  recorded: 'Your ballot was recorded.',
  permanence: 'A recorded ballot cannot be changed or removed. There is no confirmation code to save.',
  finalCountLater: 'You can see the final count after the voting form closes.',
  backToForms: 'Back to voting forms',
  viewThisForm: 'View this voting form',
});

/** The confirmation of UC-10 step 6 is a message, not a receipt: it carries nothing to keep. */
export const CAST_REVIEW = Object.freeze({
  heading: 'Review your ballot',
  aboutToCast: 'You are about to cast a ballot for: ',
  permanence: 'Casting a ballot records it permanently. It cannot be changed or removed after it is cast.',
  castingAsPrefix: 'Casting as the account ending ',
  cast: 'Cast ballot',
  changeSelection: 'Change selection',
  chooseOne: 'Choose one option',
  chooseInstruction: 'Choose one option to continue.',
  review: 'Review your ballot',
  signInToVote: 'Sign in to cast a ballot on this voting form.',
});
