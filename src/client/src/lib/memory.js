/**
 * The client's tab memory (`docs/10-ux-design.md` §3.4): what the server told this tab, and nothing
 * else. There is no operation to read the sign-in state, so the client remembers the sign-in responses
 * it was given, warns before replacing them, and corrects them on a refusal. It never stores a "voted"
 * flag, a receipt, a delivery-failure state or a pending code.
 */

import { reactive } from 'vue';

export const memory = reactive({
  adminSignedIn: false,
  voterSignedIn: false,
  voterMaskedPhone: null,
  /** The signed-in voter's own name (operation 18, CR-D32); null until read or after sign-in. */
  voterName: null,
  /** `{ maskedPhone, signInCode? }` while a voter sign-in is started and not yet completed. */
  startedSignIn: null,
  /** The route to return to after a sign-in that was requested from a screen. */
  returnTo: null,
  /** `{ callingCode, nationalNumber }` carried from S3 to S11 and back. */
  phonePrefill: null,
  /** The S10 problem context and a safe retry route, set by the screen that failed. */
  problemContext: null,
  problemRetry: null,
});

export function forgetAdministrator() {
  memory.adminSignedIn = false;
}

export function forgetVoter() {
  memory.voterSignedIn = false;
  memory.voterMaskedPhone = null;
  memory.voterName = null;
}

export function completeAdministratorSignIn() {
  memory.adminSignedIn = true;
  forgetVoter();
  memory.startedSignIn = null;
}

export function startedVoterSignIn({ maskedPhone, signInCode, providerStored }) {
  // Starting any sign-in replaces the previous sign-in for this browser session (§3.4 point 5).
  forgetAdministrator();
  forgetVoter();
  memory.startedSignIn = { maskedPhone, signInCode, providerStored };
}

export function completeVoterSignIn() {
  const started = memory.startedSignIn;
  memory.voterSignedIn = true;
  memory.voterMaskedPhone = started === null ? null : started.maskedPhone;
  memory.startedSignIn = null;
}

/** The name the server returned for this voter (operation 18), after sign-in or on restore. */
export function setVoterName(name) {
  memory.voterName = typeof name === 'string' && name.length > 0 ? name : null;
}

/**
 * Restore a session read from operation 18 on page load (CR-D25/CR-D32). This is the server's answer,
 * not a guess: the masked phone and the name are exactly what operation 18 returned.
 */
export function restoreVoterSignIn({ maskedPhone, name }) {
  memory.adminSignedIn = false;
  memory.voterSignedIn = true;
  memory.voterMaskedPhone = maskedPhone ?? null;
  memory.voterName = typeof name === 'string' && name.length > 0 ? name : null;
  memory.startedSignIn = null;
}

export function forgetStartedSignIn() {
  memory.startedSignIn = null;
}

/** Clear every client copy of a signed-in state after the server has ended the session (CR-D24). */
export function clearSignInMemory() {
  forgetAdministrator();
  forgetVoter();
  memory.startedSignIn = null;
  memory.returnTo = null;
}
