/**
 * The back control's destination (`docs/10-ux-design.md` §3.6).
 *
 * The one rule: return to the screen the person came from when that screen is known and usable,
 * otherwise to the screen's fixed parent. The label names the destination, so the person is never
 * surprised by where the control goes; the home screen is the root and has no back control.
 */

const LABELS = Object.freeze({
  home: 'Back to voting forms',
  form: 'Back to the voting form',
  voterSignIn: 'Back to sign in',
  administratorSignIn: 'Back to administrator sign-in',
  createForm: 'Back to create a voting form',
  manage: 'Back to managing this voting form',
  delete: 'Back to managing this voting form',
  createAccount: 'Back to create a voter account',
  reissue: 'Back to re-issue a sign-in code',
  register: 'Back to create your account',
  problem: 'Back to voting forms',
});

function destination(name, label, formRef) {
  return { name, label, formRef };
}

const PARENT = Object.freeze({
  form: 'home',
  voterSignIn: 'home',
  administratorSignIn: 'home',
  createForm: 'home',
  manage: 'form',
  delete: 'manage',
  createAccount: 'home',
  reissue: 'home',
  register: 'home',
  problem: 'home',
});

/** Is the previous screen usable as a "came from" for this screen? */
function cameFromTarget(current, previous) {
  if (previous === null) return null;
  const previousName = previous.name;
  if (previousName === 'problem') return null;
  if (current.name === 'voter-sign-in') {
    if (previousName === 'form') return destination('form', LABELS.form, previous.formRef);
    if (previousName === 'register') return destination('register', LABELS.register);
    return null;
  }
  if (current.name === 'administrator-sign-in') {
    if (previousName === 'voter-sign-in') return destination('voter-sign-in', LABELS.voterSignIn);
    if (previousName === 'form') return destination('form', LABELS.form, previous.formRef);
    if (previousName === 'manage') return destination('manage', LABELS.manage, previous.formRef);
    if (previousName === 'delete') return destination('delete', LABELS.delete, previous.formRef);
    if (previousName === 'create-form') return destination('create-form', LABELS.createForm);
    if (previousName === 'create-account') return destination('create-account', LABELS.createAccount);
    if (previousName === 'reissue-sign-in-code') return destination('reissue-sign-in-code', LABELS.reissue);
    return null;
  }
  if (current.name === 'register') {
    if (previousName === 'voter-sign-in') return destination('voter-sign-in', LABELS.voterSignIn);
    return null;
  }
  if (current.name === 'manage') {
    if (previousName === 'home') return destination('home', LABELS.home);
    if (previousName === 'form') return destination('form', LABELS.form, previous.formRef);
    return null;
  }
  return null;
}

/**
 * @returns {{name: string, label: string, formRef?: string} | null} null on the home screen.
 */
export function backTargetFor(current, previous) {
  if (current.name === 'home') return null;
  const from = cameFromTarget(current, previous);
  if (from !== null) return from;

  const parent = PARENT[current.name] ?? 'home';
  if (parent === 'home') return destination('home', LABELS.home);
  if (parent === 'form') {
    const formRef = current.formRef ?? (previous === null ? undefined : previous.formRef);
    return destination('form', LABELS.form, formRef);
  }
  if (parent === 'manage') {
    return destination('manage', LABELS.manage, current.formRef);
  }
  return destination('home', LABELS.home);
}

/**
 * Unsaved-edit protection (§3.6 rule 5): a screen with an editable form installs a guard; the back
 * control asks it first and shows the inline confirmation instead of silently discarding the edits.
 */
let backGuard = null;

export function setBackGuard(guard) {
  backGuard = guard;
}

export function clearBackGuard() {
  backGuard = null;
}

export function backIsAllowed() {
  return backGuard === null ? true : backGuard();
}
