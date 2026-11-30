/**
 * The browser client — the ten screens of `docs/10-ux-design.md`, calling only the fourteen operations
 * of `docs/08-api.md`.
 *
 * There is no framework and no build step: this file is served as-is by the edge (`src/client/` is
 * outside the server's checked source tree). The design's screen list is the contract; the routing is
 * hash-based (one page, ten states), which keeps every route inside the browser and adds no server
 * route — the server route table is exactly the fourteen operations.
 *
 * A person's sign-in state is remembered in this tab's memory only, as §3.4 requires: there is no
 * operation that asks the server who the requester is, and the client must never invent a state. A
 * refusal always corrects the memory and is shown in the words the design fixes.
 */

import { classify, operations } from './api.js';
import * as M from './messages.js';

// ---------------------------------------------------------------------------------------------
// The tab's memory: what the server told this tab, and nothing else.
// ---------------------------------------------------------------------------------------------

const state = {
  adminSignedIn: false,
  voterSignedIn: false,
  voterMaskedPhone: null,
  startedSignIn: null,
  returnTo: null,
  problem: null,
};

const screenRoot = document.getElementById('screen');
const signInState = document.getElementById('sign-in-state');
const announcer = document.getElementById('announcer');

let renderToken = 0;
const timers = [];

function isCurrent(token) {
  return token === renderToken;
}

function clearTimers() {
  while (timers.length > 0) clearInterval(timers.pop());
}

// ---------------------------------------------------------------------------------------------
// DOM helpers. Text is always inserted as text nodes, never as markup.
// ---------------------------------------------------------------------------------------------

function el(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === null || value === false) continue;
    if (name === 'class') element.className = value;
    else if (name === 'text') element.textContent = value;
    else if (name.startsWith('on') && typeof value === 'function') {
      element.addEventListener(name.slice(2).toLowerCase(), value);
    } else if (value === true) element.setAttribute(name, '');
    else element.setAttribute(name, String(value));
  }
  for (const child of children) {
    if (child === undefined || child === null || child === false) continue;
    element.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return element;
}

function paragraph(text, className) {
  return el('p', className === undefined ? {} : { class: className }, text);
}

function heading(text, level = 'h1') {
  setTitle(text);
  return el(level, { text });
}

function setTitle(text) {
  document.title = `${text} — Voting system`;
}

function loading(text) {
  return el('p', { class: 'loading', text });
}

function announce(text) {
  announcer.textContent = '';
  window.setTimeout(() => {
    announcer.textContent = text;
  }, 20);
}

function messageElement(text, kind) {
  const role = kind === 'error' ? 'alert' : 'status';
  return el(
    'div',
    { class: `message message--${kind}`, role, tabindex: '-1' },
    paragraph(text),
  );
}

function addMessage(container, text, kind = 'error') {
  const message = messageElement(text, kind);
  container.append(message);
  if (kind === 'error') message.focus();
  else announce(text);
  return message;
}

function note(text) {
  return el('div', { class: 'panel panel--note' }, paragraph(text));
}

function adminSignInLink(returnHash) {
  const anchor = el('a', { href: '#/administrator-sign-in', text: 'Administrator sign-in' });
  anchor.addEventListener('click', (event) => {
    event.preventDefault();
    navigate('#/administrator-sign-in', { returnTo: returnHash });
  });
  return anchor;
}

function voterSignInLink(returnHash) {
  const anchor = el('a', { href: '#/voter-sign-in', text: 'Voter sign-in' });
  anchor.addEventListener('click', (event) => {
    event.preventDefault();
    navigate('#/voter-sign-in', { returnTo: returnHash });
  });
  return anchor;
}

function link(href, text, onClick) {
  const anchor = el('a', { href, text });
  if (onClick !== undefined) {
    anchor.addEventListener('click', (event) => {
      event.preventDefault();
      onClick();
    });
  }
  return anchor;
}

function currentHash() {
  return location.hash === '' || location.hash === '#' ? '#/' : location.hash;
}

function navigate(hash, { returnTo } = {}) {
  if (returnTo !== undefined) state.returnTo = returnTo;
  if (currentHash() === hash) render();
  else location.hash = hash;
}

function goProblem(caseName, info = {}) {
  state.problem = { caseName, ...info };
  navigate(`#/problem/${caseName}`);
}

// ---------------------------------------------------------------------------------------------
// Formatting: local time with the zone label, the countdown, the masked phone as returned.
// ---------------------------------------------------------------------------------------------

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'local time';

function localTime(isoInstant) {
  const date = new Date(isoInstant);
  if (Number.isNaN(date.getTime())) return { text: isoInstant, zone: timeZone };
  const text = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  return { text, zone: timeZone };
}

function localTimeText(isoInstant) {
  const formatted = localTime(isoInstant);
  return `${formatted.text} (${formatted.zone})`;
}

function localInputValue(isoInstant) {
  const date = new Date(isoInstant);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value) => String(value).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

function instantFromLocalInput(value) {
  if (typeof value !== 'string' || value.length === 0) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function formatRemaining(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value) => String(value).padStart(2, '0');
  const clock = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return days > 0 ? `${days} days, ${clock}` : clock;
}

const PHASE_WORD_LOWER = { not_open: 'not yet open', open: 'open', closed: 'closed' };

function phaseWord(phase) {
  // The API reports the phase in lower case (`not_open`); the message table keys it in upper case.
  // Looking the lower-case value up directly missed every time and the screen fell back to the raw
  // token, so a person read "Phase: not_open" where the design says "Not yet open".
  return M.PHASE[String(phase).toUpperCase()] ?? phase;
}

// ---------------------------------------------------------------------------------------------
// Shared field and option-editor helpers.
// ---------------------------------------------------------------------------------------------

function textField({
  id,
  label,
  type = 'text',
  value = '',
  helper,
  required = false,
  autocomplete,
  inputMode,
}) {
  const wrapper = el('div', { class: 'field' });
  wrapper.append(el('label', { for: id, text: label }));
  const attributes = { id, name: id, type, value };
  if (required) attributes.required = true;
  if (autocomplete !== undefined) attributes.autocomplete = autocomplete;
  if (inputMode !== undefined) attributes.inputmode = inputMode;
  const input = el('input', attributes);
  if (helper !== undefined) {
    const helperId = `${id}-helper`;
    input.setAttribute('aria-describedby', helperId);
    wrapper.append(el('p', { class: 'helper', id: helperId, text: helper }));
  }
  wrapper.append(input);
  return { wrapper, input };
}

/** An editable option-label list: add, remove, move up and move down, with labelled controls. */
function optionsEditor(initialLabels) {
  const labels = [...initialLabels];
  const list = el('ul', { class: 'option-editor' });
  let nextFocusIndex = null;

  function syncFromInputs() {
    list.querySelectorAll('input').forEach((input) => {
      const index = Number(input.dataset.index);
      if (Number.isInteger(index)) labels[index] = input.value;
    });
  }

  function renderList() {
    list.replaceChildren();
    labels.forEach((labelText, index) => {
      const inputId = `option-${index}`;
      const buttons = el('div', { class: 'option-buttons' });
      const up = el('button', {
        type: 'button',
        class: 'small',
        text: 'Move up',
        'aria-label': `Move option ${index + 1} up`,
        onClick: () => move(index, -1),
      });
      up.disabled = index === 0;
      const down = el('button', {
        type: 'button',
        class: 'small',
        text: 'Move down',
        'aria-label': `Move option ${index + 1} down`,
        onClick: () => move(index, 1),
      });
      down.disabled = index === labels.length - 1;
      buttons.append(
        up,
        down,
        el('button', {
          type: 'button',
          class: 'small',
          text: 'Remove',
          'aria-label': `Remove option ${index + 1}`,
          onClick: () => remove(index),
        }),
      );
      const row = el('li');
      row.append(
        el('label', { for: inputId, text: `Option ${index + 1}` }),
        el('input', {
          id: inputId,
          name: inputId,
          type: 'text',
          value: labelText,
          'data-index': index,
        }),
        buttons,
      );
      list.append(row);
    });
    if (nextFocusIndex !== null) {
      const target = list.querySelector(`input[data-index="${nextFocusIndex}"]`);
      nextFocusIndex = null;
      if (target !== null) target.focus();
    }
  }

  function move(index, delta) {
    syncFromInputs();
    const target = index + delta;
    if (target < 0 || target >= labels.length) return;
    const [entry] = labels.splice(index, 1);
    labels.splice(target, 0, entry);
    nextFocusIndex = target;
    renderList();
  }

  function remove(index) {
    syncFromInputs();
    labels.splice(index, 1);
    nextFocusIndex = Math.min(index, Math.max(0, labels.length - 1));
    renderList();
  }

  function add() {
    syncFromInputs();
    labels.push('');
    nextFocusIndex = labels.length - 1;
    renderList();
  }

  renderList();
  const addButton = el('button', { type: 'button', text: 'Add an option', onClick: add });
  const wrapper = el('div', { class: 'field' }, el('p', { class: 'helper', text: 'Options, in the order voters will see them. A voting form may be created with no options.' }), list, addButton);
  return {
    wrapper,
    labels() {
      syncFromInputs();
      return labels.map((labelText) => labelText);
    },
  };
}

// ---------------------------------------------------------------------------------------------
// The shell: header and routing.
// ---------------------------------------------------------------------------------------------

function renderHeader() {
  signInState.replaceChildren();
  if (state.adminSignedIn) {
    // The state sentence, plus the way to replace it. The UX design's one-sign-in-per-browser rule
    // and its replacement warnings assume a person can reach the other sign-in; leaving no route
    // would make the warning unreachable and force a reload (reported to the design owner).
    signInState.append(
      el('span', { text: 'Signed in as administrator' }),
      ' ',
      el('a', { href: '#/voter-sign-in', text: 'Voter sign-in' }),
    );
    return;
  }
  if (state.voterSignedIn) {
    signInState.append(
      el('span', { text: M.signedInAsAccount(state.voterMaskedPhone) }),
      ' ',
      el('a', { href: '#/administrator-sign-in', text: 'Administrator sign-in' }),
    );
    return;
  }
  signInState.append(
    el('a', { href: '#/voter-sign-in', text: 'Voter sign-in' }),
    ' ',
    el('a', { href: '#/administrator-sign-in', text: 'Administrator sign-in' }),
  );
}

function parseRoute() {
  const hash = currentHash();
  if (hash === '#/') return { name: 'home' };
  if (!hash.startsWith('#/')) return { name: 'unchanged' };
  const parts = hash.slice(2).split('/').filter((part) => part.length > 0);
  if (parts.length === 0) return { name: 'home' };
  if (parts[0] === 'form' && parts[1] !== undefined) {
    const ref = decodeURIComponent(parts[1]);
    if (parts.length === 2) return { name: 'form', ref };
    if (parts[2] === 'manage') return { name: 'manage', ref };
    if (parts[2] === 'delete') return { name: 'delete', ref };
    return { name: 'problem', caseName: 'page-not-found' };
  }
  if (parts.length === 1) {
    const simple = { 'voter-sign-in': 'voterSignIn', 'administrator-sign-in': 'administratorSignIn', 'create-form': 'createForm', 'create-account': 'createAccount', 'reissue-sign-in-code': 'reissue' };
    if (simple[parts[0]] !== undefined) return { name: simple[parts[0]] };
  }
  if (parts[0] === 'problem' && parts.length === 2) return { name: 'problem', caseName: parts[1] };
  return { name: 'problem', caseName: 'page-not-found' };
}

const screens = {
  home: screenHome,
  form: screenVotingForm,
  manage: screenManage,
  delete: screenDelete,
  voterSignIn: screenVoterSignIn,
  administratorSignIn: screenAdministratorSignIn,
  createForm: screenCreateForm,
  createAccount: screenCreateAccount,
  reissue: screenReissue,
  problem: screenProblem,
};

async function render() {
  const route = parseRoute();
  if (route.name === 'unchanged') return;
  clearTimers();
  const token = (renderToken += 1);
  renderHeader();
  screenRoot.replaceChildren();
  try {
    await screens[route.name](route, token);
  } catch {
    if (!isCurrent(token)) return;
    goProblem('fault');
    return;
  }
  if (!isCurrent(token)) return;
  const firstHeading = screenRoot.querySelector('h1');
  if (firstHeading !== null) {
    firstHeading.setAttribute('tabindex', '-1');
    firstHeading.focus();
  }
}

window.addEventListener('hashchange', () => {
  void render();
});

// The skip link is the first focusable element (bypass blocks, A22). It moves focus to the main
// region without becoming a route: the URL stays on the current screen.
const skipLink = document.querySelector('.skip-link');
skipLink.addEventListener('click', (event) => {
  event.preventDefault();
  const main = document.getElementById('main');
  main.focus();
  main.scrollIntoView();
});

// ---------------------------------------------------------------------------------------------
// S1 — Voting forms
// ---------------------------------------------------------------------------------------------

async function screenHome(_route, token) {
  screenRoot.append(heading('Voting forms'), loading('Loading voting forms…'));
  const result = classify(await operations.listVotingForms());
  if (!isCurrent(token)) return;
  screenRoot.replaceChildren(heading('Voting forms'));

  if (result.kind !== 'success') {
    addMessage(screenRoot, M.LOAD_FAILED, 'error');
    const retry = el('button', { type: 'button', class: 'primary', text: 'Try again', onClick: () => void render() });
    screenRoot.append(el('div', { class: 'actions' }, retry));
    return;
  }

  const forms = [...result.data.forms].sort((left, right) =>
    left.name.localeCompare(right.name, undefined, { sensitivity: 'base' }),
  );

  if (forms.length === 0) {
    screenRoot.append(paragraph('No voting forms have been created yet.'));
    if (state.adminSignedIn) {
      screenRoot.append(
        el('div', { class: 'actions' }, link('#/create-form', 'Create the first voting form')),
      );
    }
  } else {
    const list = el('ul', { class: 'form-list' });
    for (const form of forms) {
      const formHash = `#/form/${encodeURIComponent(form.form_ref)}`;
      const item = el('li');
      item.append(
        el('p', { class: 'form-name' }, el('a', { href: formHash, text: form.name })),
        paragraph(`Phase: ${phaseWord(form.phase)}`, 'form-meta'),
      );
      if (form.phase === 'open') {
        item.append(paragraph(`Closing time: ${localTimeText(form.closes_at)}`, 'form-meta'));
      }
      if (state.adminSignedIn) {
        item.append(
          el(
            'p',
            { class: 'form-actions' },
            el('a', { href: `#/form/${encodeURIComponent(form.form_ref)}/manage`, text: `Manage ${form.name}` }),
          ),
        );
      }
      list.append(item);
    }
    screenRoot.append(list);
  }

  if (state.adminSignedIn) {
    screenRoot.append(
      el('h2', { text: 'Administrator actions' }),
      el(
        'ul',
        {},
        el('li', {}, link('#/create-form', 'Create a voting form')),
        el('li', {}, link('#/create-account', 'Create a voter account')),
        el('li', {}, link('#/reissue-sign-in-code', 'Re-issue a sign-in code')),
      ),
    );
  }
}

// ---------------------------------------------------------------------------------------------
// S2 — Voting form
// ---------------------------------------------------------------------------------------------

async function screenVotingForm(route, token) {
  const formRef = route.ref;
  const screenHash = `#/form/${encodeURIComponent(formRef)}`;
  screenRoot.append(heading('Voting form'), loading('Loading the voting form…'));

  const first = classify(await operations.viewVotingForm(formRef));
  if (!isCurrent(token)) return;
  if (first.kind === 'refusal' && first.code === 'form_not_found') {
    goProblem('form-not-found', { context: 'read' });
    return;
  }
  if (first.kind !== 'success') {
    goProblem(first.kind === 'network' ? 'network' : 'fault', { retryHash: screenHash });
    return;
  }

  screenRoot.replaceChildren();
  let form = first.data.form;
  let countdownTimer;

  const h1 = el('h1');
  const notices = el('div', { class: 'notices' });
  const phaseRegion = el('section', { class: 'region' });
  const optionsRegion = el('section', { class: 'region' });
  const castRegion = el('section', { class: 'region' });
  const liveRegion = el('section', { class: 'region' });
  const finalRegion = el('section', { class: 'region' });
  const actions = el('div', { class: 'actions' });
  const page = el('div');
  page.append(h1, notices, phaseRegion, optionsRegion, castRegion, liveRegion, finalRegion, actions);
  screenRoot.append(page);

  function stopCountdown() {
    if (countdownTimer !== undefined) {
      clearInterval(countdownTimer);
      const index = timers.indexOf(countdownTimer);
      if (index >= 0) timers.splice(index, 1);
      countdownTimer = undefined;
    }
  }

  async function reloadForm() {
    const next = classify(await operations.viewVotingForm(formRef));
    if (!isCurrent(token)) return;
    if (next.kind === 'refusal' && next.code === 'form_not_found') {
      goProblem('form-not-found', { context: 'read' });
      return;
    }
    if (next.kind !== 'success') {
      addMessage(notices, next.kind === 'network' ? M.NETWORK : M.FAULT, 'error');
      return;
    }
    paint(next.data.form);
  }

  function paint(nextForm) {
    form = nextForm;
    stopCountdown();
    const title = `Voting form: ${form.name}`;
    h1.textContent = title;
    setTitle(title);

    // ---- phase and countdown ----
    const phase = el('section', {}, el('h2', { text: 'Phase' }));
    phase.append(
      paragraph(`Phase: ${phaseWord(form.phase)}`),
      paragraph(M.PHASE_STATEMENT[form.phase] ?? ''),
      el(
        'dl',
        { class: 'data-list' },
        el('dt', { text: 'Opening time' }),
        el('dd', { text: localTimeText(form.opens_at) }),
        el('dt', { text: 'Closing time' }),
        el('dd', { text: localTimeText(form.closes_at) }),
      ),
    );
    if (form.phase === 'open') {
      const countdownValue = el('span', { class: 'countdown-value', text: formatRemaining(form.remaining_ms) });
      countdownValue.setAttribute('aria-hidden', 'true');
      const countdown = el(
        'p',
        { class: 'countdown' },
        el('span', { class: 'countdown-label', text: 'Time remaining: ' }),
        countdownValue,
      );
      phase.append(countdown, note(M.COUNTDOWN_NOTE));
      const closingInstant = Date.now() + Math.max(0, form.remaining_ms);
      countdownTimer = setInterval(() => {
        const left = closingInstant - Date.now();
        countdownValue.textContent = formatRemaining(left);
        if (left <= 0) {
          stopCountdown();
          void reloadForm();
        }
      }, 1000);
      timers.push(countdownTimer);
    }
    phaseRegion.replaceChildren(phase);

    // ---- options ----
    const optionsTitle = el('h2', { text: 'Options' });
    optionsRegion.replaceChildren(optionsTitle);
    if (form.options.length === 0) {
      optionsRegion.append(paragraph('This voting form has no options.'));
    } else {
      const list = el('ul');
      for (const option of [...form.options].sort((left, right) => left.position - right.position)) {
        list.append(el('li', { text: option.label }));
      }
      optionsRegion.append(list);
    }

    // ---- cast ----
    castRegion.replaceChildren();
    if (form.phase === 'open') {
      castRegion.append(el('h2', { text: 'Cast a ballot' }));
      if (form.options.length === 0) {
        castRegion.append(paragraph('This voting form has no options, so no ballot can be cast on it.'));
      } else if (state.voterSignedIn) {
        const fieldset = el('fieldset', {}, el('legend', { text: 'Choose one option' }));
        for (const option of [...form.options].sort((left, right) => left.position - right.position)) {
          fieldset.append(
            el(
              'label',
              { class: 'option-choice', for: `ballot-option-${option.option_ref}` },
              el('input', {
                id: `ballot-option-${option.option_ref}`,
                name: 'ballot-option',
                type: 'radio',
                value: option.option_ref,
              }),
              el('span', { text: option.label }),
            ),
          );
        }
        const castButton = el('button', { type: 'button', class: 'primary', text: 'Cast ballot' });
        castButton.addEventListener('click', () => void castBallot(fieldset, castButton));
        castRegion.append(
          note(M.ONE_BALLOT_NOTE),
          fieldset,
          el('div', { class: 'actions' }, castButton),
        );
      } else {
        castRegion.append(
          paragraph('Sign in to cast a ballot.'),
          el('p', {}, voterSignInLink(screenHash)),
        );
      }
    } else if (form.phase === 'not_open') {
      castRegion.append(paragraph('No ballot can be cast before the opening time.'));
    } else {
      castRegion.append(paragraph('No ballot can be cast after the closing time.'));
    }

    // ---- live count (administrator, open phase only) ----
    liveRegion.replaceChildren();
    if (form.phase === 'open' && state.adminSignedIn) {
      void loadLiveCount();
    }

    // ---- final count (closed phase, any completed sign-in) ----
    finalRegion.replaceChildren();
    if (form.phase === 'closed') {
      if (state.voterSignedIn || state.adminSignedIn) {
        void loadFinalCount();
      } else {
        finalRegion.append(
          el('h2', { text: 'Final count' }),
          paragraph('Sign in to see the final count.'),
          el(
            'p',
            {},
            voterSignInLink(screenHash),
            document.createTextNode(' or '),
            adminSignInLink(screenHash),
          ),
        );
      }
    }

    // ---- page actions ----
    actions.replaceChildren(
      el('button', { type: 'button', text: 'Refresh this voting form', onClick: () => void reloadForm() }),
    );
    if (state.adminSignedIn) {
      actions.append(
        link(`#/form/${encodeURIComponent(formRef)}/manage`, 'Manage this voting form'),
      );
    }
  }

  async function castBallot(fieldset, castButton) {
    const chosen = fieldset.querySelector('input[name="ballot-option"]:checked');
    if (chosen === null) {
      addMessage(castRegion, M.CHOOSE_ONE_OPTION, 'error');
      return;
    }
    castButton.disabled = true;
    const result = classify(await operations.castBallot(formRef, [chosen.value]));
    if (!isCurrent(token)) return;
    castButton.disabled = false;

    if (result.kind === 'success') {
      castRegion.replaceChildren(
        el('h2', { text: 'Cast a ballot' }),
        el(
          'div',
          { class: 'panel panel--success', role: 'status' },
          paragraph(M.MESSAGES.ballotRecorded),
          paragraph(M.NO_RECEIPT),
          paragraph(M.ONE_BALLOT_NOTE),
        ),
      );
      announce(M.MESSAGES.ballotRecorded);
      return;
    }

    if (result.kind === 'refusal') {
      switch (result.code) {
        case 'already_voted':
          addMessage(castRegion, M.REFUSAL.already_voted, 'error');
          return;
        case 'not_signed_in':
          state.voterSignedIn = false;
          state.voterMaskedPhone = null;
          renderHeader();
          addMessage(castRegion, M.REFUSAL.not_signed_in_cast, 'error');
          castRegion.append(el('p', {}, voterSignInLink(screenHash)));
          return;
        case 'form_closed':
          addMessage(notices, M.REFUSAL.form_closed_cast, 'error');
          await reloadForm();
          return;
        case 'form_not_open':
          addMessage(notices, M.REFUSAL.form_not_open, 'error');
          await reloadForm();
          return;
        case 'form_not_found':
          goProblem('form-not-found', { context: 'cast' });
          return;
        case 'invalid_option':
          addMessage(castRegion, M.REFUSAL.invalid_option, 'error');
          return;
        case 'multiple_options':
          addMessage(castRegion, M.REFUSAL.multiple_options, 'error');
          return;
        default:
          addMessage(notices, M.FAULT, 'error');
          return;
      }
    }

    addMessage(notices, M.CAST_FAULT, 'error');
  }

  async function loadLiveCount() {
    liveRegion.replaceChildren(el('h2', { text: 'Live count' }), loading('Reading the live count…'));
    const result = classify(await operations.viewLiveCount(formRef));
    if (!isCurrent(token)) return;
    if (result.kind === 'success') {
      const body = result.data;
      liveRegion.replaceChildren(el('h2', { text: 'Live count' }));
      if (body.count === null) {
        liveRegion.append(paragraph(`There is no live count because voting on this form is not open (${phaseWord(body.phase)}).`));
      } else {
        const list = el('ul', { class: 'counts' });
        for (const option of body.count.options) {
          list.append(
            el(
              'li',
              {},
              el('span', { text: option.label }),
              el('span', { class: 'count-number', text: String(option.count) }),
            ),
          );
        }
        liveRegion.append(list);
      }
      liveRegion.append(note(M.LIVE_COUNT_NOTE));
      liveRegion.append(
        el('div', { class: 'actions' }, el('button', { type: 'button', text: 'Refresh the live count', onClick: () => void loadLiveCount() })),
      );
      return;
    }
    if (result.kind === 'refusal' && result.code === 'not_administrator') {
      state.adminSignedIn = false;
      renderHeader();
      liveRegion.replaceChildren(
        el('h2', { text: 'Live count' }),
        messageElement(M.REFUSAL.not_administrator_live_count, 'error'),
        el('p', {}, adminSignInLink(screenHash)),
      );
      return;
    }
    if (result.kind === 'refusal' && result.code === 'form_not_found') {
      goProblem('form-not-found', { context: 'read' });
      return;
    }
    liveRegion.replaceChildren(
      el('h2', { text: 'Live count' }),
      messageElement(M.FAULT, 'error'),
      el('div', { class: 'actions' }, el('button', { type: 'button', text: 'Try again', onClick: () => void loadLiveCount() })),
    );
  }

  async function loadFinalCount() {
    finalRegion.replaceChildren(el('h2', { text: 'Final count' }), loading('Reading the final count…'));
    const result = classify(await operations.viewFinalCount(formRef));
    if (!isCurrent(token)) return;
    if (result.kind === 'success') {
      const body = result.data;
      const list = el('ul', { class: 'counts' });
      for (const option of body.count.options) {
        list.append(
          el(
            'li',
            {},
            el('span', { text: option.label }),
            el('span', { class: 'count-number', text: String(option.count) }),
          ),
        );
      }
      finalRegion.replaceChildren(el('h2', { text: 'Final count' }), list, note(M.FINAL_COUNT_NOTE));
      return;
    }
    if (result.kind === 'refusal') {
      switch (result.code) {
        case 'not_signed_in':
          state.voterSignedIn = false;
          state.voterMaskedPhone = null;
          renderHeader();
          finalRegion.replaceChildren(
            el('h2', { text: 'Final count' }),
            messageElement(M.REFUSAL.not_signed_in_final_count, 'error'),
            el('p', {}, voterSignInLink(screenHash), document.createTextNode(' or '), adminSignInLink(screenHash)),
          );
          return;
        case 'final_count_not_available':
          finalRegion.replaceChildren(
            el('h2', { text: 'Final count' }),
            messageElement(M.REFUSAL.final_count_not_available, 'error'),
          );
          return;
        case 'form_not_found':
          goProblem('form-not-found', { context: 'read' });
          return;
        default:
          break;
      }
    }
    finalRegion.replaceChildren(
      el('h2', { text: 'Final count' }),
      messageElement(M.FAULT, 'error'),
      el('div', { class: 'actions' }, el('button', { type: 'button', text: 'Try again', onClick: () => void loadFinalCount() })),
    );
  }

  paint(form);
}

// ---------------------------------------------------------------------------------------------
// S3 — Voter sign-in
// ---------------------------------------------------------------------------------------------

function renderVoterSignInStepOne(token) {
  screenRoot.replaceChildren();
  screenRoot.append(heading('Voter sign-in'), el('h2', { text: 'Step 1: the phone number on your account' }));
  if (state.adminSignedIn) {
    addMessage(screenRoot, M.REPLACEMENT_ADMIN_TO_VOTER, 'warning');
  }
  const phone = textField({
    id: 'voter-phone',
    label: 'Phone number on your account',
    type: 'tel',
    helper:
      'Type the number exactly as it was entered when your account was created. The system compares it exactly, including spaces and symbols.',
    required: true,
    autocomplete: 'tel',
  });
  phone.input.setAttribute('autocomplete', 'tel');
  screenRoot.append(
    note(M.PHONE_NOT_VERIFIED),
    paragraph('If you reload or open a new tab, you may need to start the sign-in again.'),
    paragraph('Administrator sign-in and voter sign-in are separate. Signing in here replaces any sign-in in this browser.'),
  );
  // The field belongs inside the form, not beside it: a form submission is what Enter in a field
  // triggers, and a field outside the form cannot submit it.
  const form = el('form', {});
  const submit = el('button', { type: 'submit', class: 'primary', text: 'Start sign-in' });
  form.append(phone.wrapper, el('div', { class: 'actions' }, submit));
  screenRoot.append(form);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const value = phone.input.value;
    if (value.length === 0) {
      addMessage(screenRoot, M.INPUT_ERROR, 'error');
      return;
    }
    submit.disabled = true;
    const result = classify(await operations.startVoterSignIn(value));
    if (!isCurrent(token)) return;
    submit.disabled = false;
    if (result.kind === 'success') {
      state.adminSignedIn = false;
      state.voterSignedIn = false;
      state.startedSignIn = {
        maskedPhone: result.data.masked_phone,
        signInCode: result.data.sign_in_code,
      };
      renderHeader();
      void render();
      return;
    }
    if (result.kind === 'refusal') {
      if (result.code === 'account_not_found') addMessage(screenRoot, M.REFUSAL.account_not_found, 'error');
      else if (result.code === 'code_delivery_failed') addMessage(screenRoot, M.REFUSAL.code_delivery_failed, 'error');
      else addMessage(screenRoot, M.FAULT, 'error');
      return;
    }
    addMessage(screenRoot, result.kind === 'network' ? M.NETWORK : M.FAULT, 'error');
  });
  screenRoot.append(form, el('p', {}, 'Are you an administrator? ', adminSignInLink('#/')));
}

function renderVoterSignInStepTwo(token) {
  const started = state.startedSignIn;
  screenRoot.replaceChildren();
  screenRoot.append(heading('Voter sign-in'), el('h2', { text: 'Step 2: the sign-in code' }));
  screenRoot.append(paragraph(`Signing in to the account with the phone number ending ${started.maskedPhone}`));
  if (typeof started.signInCode === 'string' && started.signInCode.length > 0) {
    screenRoot.append(
      el('p', { class: 'code-box' }, `Sign-in code: ${started.signInCode}`),
      note(M.SIMULATED_CODE),
    );
  } else {
    screenRoot.append(paragraph(M.RELEASE_CODE_SENT));
  }
  const code = textField({ id: 'sign-in-code', label: 'Sign-in code', required: true, autocomplete: 'one-time-code' });
  code.input.setAttribute('autocomplete', 'one-time-code');
  screenRoot.append(
    note(M.PHONE_NOT_VERIFIED),
    note(M.NO_SIGN_OUT),
  );
  const startAgain = el('button', { type: 'button', text: 'Start again' });
  startAgain.addEventListener('click', () => {
    state.startedSignIn = null;
    void render();
  });
  // Same rule as step one: the field goes inside the form so Enter submits it.
  const form = el('form', {});
  const submit = el('button', { type: 'submit', class: 'primary', text: 'Complete sign-in' });
  form.append(code.wrapper, el('div', { class: 'actions' }, submit, startAgain));
  screenRoot.append(form);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const value = code.input.value;
    if (value.length === 0) {
      addMessage(screenRoot, M.INPUT_ERROR, 'error');
      return;
    }
    submit.disabled = true;
    const result = classify(await operations.completeVoterSignIn(value));
    if (!isCurrent(token)) return;
    submit.disabled = false;
    if (result.kind === 'success') {
      state.voterSignedIn = true;
      state.voterMaskedPhone = started.maskedPhone;
      state.startedSignIn = null;
      renderHeader();
      const continueHash = state.returnTo ?? '#/';
      state.returnTo = null;
      screenRoot.replaceChildren(
        heading('Voter sign-in'),
        el('div', { class: 'panel panel--success', role: 'status' }, paragraph(M.signedInAsAccount(started.maskedPhone))),
        el('div', { class: 'actions' }, link(continueHash, 'Continue')),
      );
      announce(M.signedInAsAccount(started.maskedPhone));
      return;
    }
    if (result.kind === 'refusal') {
      if (result.code === 'wrong_sign_in_code') addMessage(screenRoot, M.REFUSAL.wrong_sign_in_code, 'error');
      else if (result.code === 'code_delivery_failed') addMessage(screenRoot, M.REFUSAL.code_delivery_failed, 'error');
      else addMessage(screenRoot, M.FAULT, 'error');
      return;
    }
    addMessage(screenRoot, result.kind === 'network' ? M.NETWORK : M.FAULT, 'error');
  });
  screenRoot.append(form);
}

async function screenVoterSignIn(_route, token) {
  if (!isCurrent(token)) return;
  if (state.startedSignIn !== null) renderVoterSignInStepTwo(token);
  else renderVoterSignInStepOne(token);
}

// ---------------------------------------------------------------------------------------------
// S4 — Administrator sign-in
// ---------------------------------------------------------------------------------------------

async function screenAdministratorSignIn(_route, token) {
  if (state.adminSignedIn) {
    screenRoot.append(
      heading('Administrator sign-in'),
      el('div', { class: 'panel panel--success', role: 'status' }, paragraph('You are signed in as administrator.')),
      el('div', { class: 'actions' }, link(state.returnTo ?? '#/', 'Continue')),
    );
    return;
  }
  screenRoot.append(heading('Administrator sign-in'));
  if (state.voterSignedIn) addMessage(screenRoot, M.replacementVoterToAdmin(state.voterMaskedPhone), 'warning');
  screenRoot.append(
    paragraph(M.ADMIN_NO_RESET),
    paragraph('Administrator sign-in and voter sign-in are separate. Signing in here replaces any sign-in in this browser.'),
    paragraph(M.NO_SIGN_OUT),
  );
  const secret = textField({ id: 'administrator-secret', label: 'Administrator secret', type: 'password', required: true, autocomplete: 'current-password' });
  const form = el('form', {});
  const submit = el('button', { type: 'submit', class: 'primary', text: 'Sign in as administrator' });
  form.append(secret.wrapper, el('div', { class: 'actions' }, submit));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const value = secret.input.value;
    if (value.length === 0) {
      addMessage(screenRoot, M.INPUT_ERROR, 'error');
      return;
    }
    submit.disabled = true;
    const result = classify(await operations.signInAdministrator(value));
    if (!isCurrent(token)) return;
    submit.disabled = false;
    if (result.kind === 'success') {
      state.adminSignedIn = true;
      state.voterSignedIn = false;
      state.voterMaskedPhone = null;
      state.startedSignIn = null;
      renderHeader();
      const continueHash = state.returnTo ?? '#/';
      state.returnTo = null;
      screenRoot.replaceChildren(
        heading('Administrator sign-in'),
        el('div', { class: 'panel panel--success', role: 'status' }, paragraph(M.MESSAGES.signedInAdministrator)),
        el('div', { class: 'actions' }, link(continueHash, 'Continue')),
      );
      announce(M.MESSAGES.signedInAdministrator);
      return;
    }
    secret.input.value = '';
    if (result.kind === 'refusal' && result.code === 'wrong_credentials') addMessage(screenRoot, M.REFUSAL.wrong_credentials, 'error');
    else if (result.kind === 'network') addMessage(screenRoot, M.NETWORK, 'error');
    else if (result.kind === 'fault') addMessage(screenRoot, M.FAULT, 'error');
    else addMessage(screenRoot, M.FAULT, 'error');
  });
  screenRoot.append(form, el('p', {}, 'Are you a voter? ', voterSignInLink('#/')));
}

// ---------------------------------------------------------------------------------------------
// The administrator-sign-in prompt used by an administrator screen the client cannot show.
// ---------------------------------------------------------------------------------------------

function renderAdministratorPrompt(title, returnHash) {
  screenRoot.replaceChildren(
    heading(title),
    messageElement(M.REFUSAL.not_administrator, 'error'),
    el('p', {}, adminSignInLink(returnHash)),
  );
}

// ---------------------------------------------------------------------------------------------
// S5 — Create a voting form
// ---------------------------------------------------------------------------------------------

async function screenCreateForm(_route, token) {
  const screenHash = '#/create-form';
  if (!state.adminSignedIn) {
    renderAdministratorPrompt('Create a voting form', screenHash);
    return;
  }
  screenRoot.append(heading('Create a voting form'));
  const name = textField({
    id: 'form-name',
    label: 'Name',
    helper: 'The name is shown to voters. Names do not have to be unique.',
    required: true,
  });
  const opens = textField({
    id: 'form-opens-at',
    label: 'Opening time',
    type: 'datetime-local',
    helper: 'The voting form starts accepting ballots at this moment. It cannot be changed after creation.',
    required: true,
  });
  const closes = textField({
    id: 'form-closes-at',
    label: 'Closing time',
    type: 'datetime-local',
    helper:
      'The countdown runs to this moment. A closing time in the past closes the form as soon as it is created. A closing time at or before the opening time means the form never opens. The closing time can be changed later while the form has not closed.',
    required: true,
  });
  const options = optionsEditor([]);
  const form = el('form', {});
  const submit = el('button', { type: 'submit', class: 'primary', text: 'Create voting form' });
  form.append(
    name.wrapper,
    opens.wrapper,
    closes.wrapper,
    options.wrapper,
    el('div', { class: 'actions' }, submit, link('#/', 'Cancel and return to the voting forms')),
  );
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const nameValue = name.input.value;
    const opensValue = instantFromLocalInput(opens.input.value);
    const closesValue = instantFromLocalInput(closes.input.value);
    const labels = options.labels();
    if (nameValue.length === 0 || opensValue === undefined || closesValue === undefined || labels.some((labelText) => labelText.length === 0)) {
      addMessage(screenRoot, 'The system did not accept one of the values. Check the name, the times and the option labels.', 'error');
      return;
    }
    submit.disabled = true;
    const result = classify(
      await operations.createVotingForm({ name: nameValue, opensAt: opensValue, closesAt: closesValue, options: labels }),
    );
    if (!isCurrent(token)) return;
    submit.disabled = false;
    if (result.kind === 'success') {
      const created = result.data.form;
      screenRoot.replaceChildren(
        heading('Create a voting form'),
        el('div', { class: 'panel panel--success', role: 'status' }, paragraph(M.MESSAGES.votingFormCreated)),
        el(
          'dl',
          { class: 'data-list' },
          el('dt', { text: 'Name' }),
          el('dd', { text: created.name }),
          el('dt', { text: 'Phase' }),
          el('dd', { text: phaseWord(created.phase) }),
          el('dt', { text: 'Opening time' }),
          el('dd', { text: localTimeText(created.opens_at) }),
          el('dt', { text: 'Closing time' }),
          el('dd', { text: localTimeText(created.closes_at) }),
        ),
        el(
          'div',
          { class: 'actions' },
          link(`#/form/${encodeURIComponent(created.form_ref)}`, 'View this voting form'),
          link(`#/form/${encodeURIComponent(created.form_ref)}/manage`, 'Manage this voting form'),
        ),
      );
      announce(M.MESSAGES.votingFormCreated);
      return;
    }
    if (result.kind === 'refusal' && result.code === 'not_administrator') {
      state.adminSignedIn = false;
      renderHeader();
      addMessage(screenRoot, M.REFUSAL.not_administrator, 'error');
      screenRoot.append(el('p', {}, adminSignInLink(screenHash)));
      return;
    }
    if (result.kind === 'input_error') {
      addMessage(screenRoot, 'The system did not accept one of the values. Check the name, the times and the option labels.', 'error');
      return;
    }
    if (result.kind === 'network') {
      addMessage(screenRoot, M.NETWORK, 'error');
      return;
    }
    addMessage(screenRoot, 'The request did not complete. We cannot tell whether the voting form was created. Check the voting forms list before trying again.', 'error');
  });
  screenRoot.append(form);
}

// ---------------------------------------------------------------------------------------------
// S6 — Manage a voting form
// ---------------------------------------------------------------------------------------------

async function screenManage(route, token) {
  const formRef = route.ref;
  const screenHash = `#/form/${encodeURIComponent(formRef)}/manage`;
  if (!state.adminSignedIn) {
    renderAdministratorPrompt('Manage a voting form', screenHash);
    return;
  }
  screenRoot.append(heading('Manage a voting form'), loading('Loading the voting form…'));
  const first = classify(await operations.viewVotingForm(formRef));
  if (!isCurrent(token)) return;
  if (first.kind === 'refusal' && first.code === 'form_not_found') {
    goProblem('form-not-found', { context: 'change' });
    return;
  }
  if (first.kind !== 'success') {
    goProblem(first.kind === 'network' ? 'network' : 'fault', { retryHash: screenHash });
    return;
  }

  screenRoot.replaceChildren();
  let form = first.data.form;
  const h1 = el('h1');
  const notices = el('div', { class: 'notices' });
  const summaryRegion = el('section', { class: 'region' });
  const optionsRegion = el('section', { class: 'region' });
  const closingRegion = el('section', { class: 'region' });
  const deleteRegion = el('section', { class: 'region' });
  const page = el('div');
  page.append(h1, notices, summaryRegion, optionsRegion, closingRegion, deleteRegion);
  screenRoot.append(page);

  async function reloadForm(flash) {
    const next = classify(await operations.viewVotingForm(formRef));
    if (!isCurrent(token)) return;
    if (next.kind === 'refusal' && next.code === 'form_not_found') {
      goProblem('form-not-found', { context: 'change' });
      return;
    }
    if (next.kind !== 'success') {
      addMessage(notices, next.kind === 'network' ? M.NETWORK : M.FAULT, 'error');
      return;
    }
    paint(next.data.form, flash);
  }

  function paint(nextForm, flash) {
    form = nextForm;
    const title = `Manage: ${form.name}`;
    h1.textContent = title;
    setTitle(title);

    summaryRegion.replaceChildren(
      el('h2', { text: 'Voting form' }),
      paragraph(`Phase: ${phaseWord(form.phase)}`),
      el(
        'dl',
        { class: 'data-list' },
        el('dt', { text: 'Opening time' }),
        el('dd', { text: localTimeText(form.opens_at) }),
        el('dt', { text: 'Closing time' }),
        el('dd', { text: localTimeText(form.closes_at) }),
      ),
      paragraph('The name and the opening time cannot be changed.', 'helper'),
    );

    // ---- options ----
    optionsRegion.replaceChildren(el('h2', { text: 'Options' }));
    if (form.phase === 'not_open') {
      const editor = optionsEditor(form.options.map((option) => option.label));
      const save = el('button', { type: 'button', class: 'primary', text: 'Save options' });
      save.addEventListener('click', async () => {
        const labels = editor.labels();
        if (labels.some((labelText) => labelText.length === 0)) {
          addMessage(optionsRegion, M.INPUT_ERROR, 'error');
          return;
        }
        save.disabled = true;
        const result = classify(await operations.changeVotingFormOptions(formRef, labels));
        if (!isCurrent(token)) return;
        save.disabled = false;
        if (result.kind === 'success') {
          await reloadForm({ region: 'options', text: M.MESSAGES.optionsChanged, kind: 'success' });
          return;
        }
        if (result.kind === 'refusal') {
          if (result.code === 'not_administrator') {
            state.adminSignedIn = false;
            renderHeader();
            addMessage(notices, M.REFUSAL.not_administrator, 'error');
            notices.append(el('p', {}, adminSignInLink(screenHash)));
            return;
          }
          if (result.code === 'form_not_found') {
            goProblem('form-not-found', { context: 'change' });
            return;
          }
          if (result.code === 'form_closed') {
            addMessage(notices, M.REFUSAL.form_closed_options, 'error');
            await reloadForm();
            return;
          }
          if (result.code === 'options_frozen') {
            addMessage(notices, M.REFUSAL.options_frozen, 'error');
            await reloadForm();
            return;
          }
        }
        addMessage(notices, M.FAULT, 'error');
      });
      optionsRegion.append(editor.wrapper, el('div', { class: 'actions' }, save));
    } else if (form.phase === 'open') {
      optionsRegion.append(paragraph('Voting has started, so the options can no longer be changed.'));
      optionsRegion.append(optionReadOnly(form.options));
    } else {
      optionsRegion.append(paragraph('The voting form has closed, so its options can no longer be changed.'));
      optionsRegion.append(optionReadOnly(form.options));
    }

    // ---- closing time ----
    closingRegion.replaceChildren(el('h2', { text: 'Closing time' }));
    if (form.phase === 'closed') {
      closingRegion.append(
        paragraph(localTimeText(form.closes_at)),
        paragraph('The voting form has closed, so its closing time can no longer be changed.'),
      );
    } else {
      const closes = textField({
        id: 'manage-closes-at',
        label: 'Closing time',
        type: 'datetime-local',
        value: localInputValue(form.closes_at),
        helper:
          'The countdown and the moment ballots stop being accepted both follow this closing time. A closing time in the past closes the form immediately. To close the form now, set a closing time that has already passed: the system clock decides when the form closes. A closing time at or before the opening time means the form never opens.',
      });
      const save = el('button', { type: 'button', class: 'primary', text: 'Save closing time' });
      save.addEventListener('click', async () => {
        const closesValue = instantFromLocalInput(closes.input.value);
        if (closesValue === undefined) {
          addMessage(closingRegion, M.INPUT_ERROR, 'error');
          return;
        }
        save.disabled = true;
        const result = classify(await operations.changeVotingFormClosingTime(formRef, closesValue));
        if (!isCurrent(token)) return;
        save.disabled = false;
        if (result.kind === 'success') {
          const updated = result.data.form;
          const formatted = localTime(updated.closes_at);
          const text = M.closingTimeChanged(formatted.text, formatted.zone, PHASE_WORD_LOWER[updated.phase] ?? updated.phase);
          await reloadForm({ region: 'closing', text, kind: 'success' });
          return;
        }
        if (result.kind === 'refusal') {
          if (result.code === 'not_administrator') {
            state.adminSignedIn = false;
            renderHeader();
            addMessage(notices, M.REFUSAL.not_administrator, 'error');
            notices.append(el('p', {}, adminSignInLink(screenHash)));
            return;
          }
          if (result.code === 'form_not_found') {
            goProblem('form-not-found', { context: 'change' });
            return;
          }
          if (result.code === 'form_closed') {
            addMessage(notices, M.REFUSAL.form_closed_closing, 'error');
            await reloadForm();
            return;
          }
        }
        addMessage(notices, M.FAULT, 'error');
      });
      closingRegion.append(closes.wrapper, el('div', { class: 'actions' }, save));
    }

    // ---- delete ----
    deleteRegion.replaceChildren(
      el('h2', { text: 'Delete' }),
      el('p', {}, el('a', { href: `#/form/${encodeURIComponent(formRef)}/delete`, text: 'Delete this voting form…' })),
      paragraph('A voting form that holds recorded ballots cannot be deleted.', 'helper'),
    );

    if (flash !== undefined) {
      const target = flash.region === 'closing' ? closingRegion : optionsRegion;
      addMessage(target, flash.text, flash.kind);
    }
  }

  function optionReadOnly(options) {
    const list = el('ul');
    for (const option of [...options].sort((left, right) => left.position - right.position)) {
      list.append(el('li', { text: option.label }));
    }
    return list;
  }

  const actions = el(
    'div',
    { class: 'actions' },
    el('button', { type: 'button', text: 'Refresh', onClick: () => void reloadForm() }),
    link('#/form/' + encodeURIComponent(formRef), 'View this voting form'),
    link('#/', 'Voting forms'),
  );
  page.append(actions);
  paint(form);
}

// ---------------------------------------------------------------------------------------------
// S7 — Delete a voting form
// ---------------------------------------------------------------------------------------------

async function screenDelete(route, token) {
  const formRef = route.ref;
  const screenHash = `#/form/${encodeURIComponent(formRef)}/delete`;
  if (!state.adminSignedIn) {
    renderAdministratorPrompt('Delete a voting form', screenHash);
    return;
  }
  screenRoot.append(heading('Delete a voting form'), loading('Loading the voting form…'));
  const first = classify(await operations.viewVotingForm(formRef));
  if (!isCurrent(token)) return;
  if (first.kind === 'refusal' && first.code === 'form_not_found') {
    goProblem('form-not-found', { context: 'delete' });
    return;
  }
  if (first.kind !== 'success') {
    goProblem(first.kind === 'network' ? 'network' : 'fault', { retryHash: screenHash });
    return;
  }
  const form = first.data.form;
  const screenHashForForm = `#/form/${encodeURIComponent(formRef)}`;
  screenRoot.replaceChildren(heading('Delete this voting form?'));
  screenRoot.append(
    el(
      'dl',
      { class: 'data-list' },
      el('dt', { text: 'Name' }),
      el('dd', { text: form.name }),
      el('dt', { text: 'Phase' }),
      el('dd', { text: phaseWord(form.phase) }),
    ),
    paragraph('This cannot be undone. If the voting form holds recorded ballots, it cannot be deleted and every recorded ballot remains recorded.'),
  );
  const deleteButton = el('button', { type: 'button', class: 'danger', text: 'Delete the voting form' });
  deleteButton.addEventListener('click', async () => {
    deleteButton.disabled = true;
    const result = classify(await operations.deleteVotingForm(formRef));
    if (!isCurrent(token)) return;
    deleteButton.disabled = false;
    if (result.kind === 'success') {
      screenRoot.replaceChildren(
        heading('Delete a voting form'),
        el('div', { class: 'panel panel--success', role: 'status' }, paragraph(M.MESSAGES.votingFormDeleted)),
        el('div', { class: 'actions' }, link('#/', 'Back to the voting forms')),
      );
      announce(M.MESSAGES.votingFormDeleted);
      return;
    }
    if (result.kind === 'refusal') {
      if (result.code === 'form_has_ballots') {
        addMessage(screenRoot, M.REFUSAL.form_has_ballots, 'error');
        screenRoot.append(el('p', {}, link(screenHashForForm, 'View this voting form'), document.createTextNode(' or '), link(screenHash, 'return to manage it')));
        return;
      }
      if (result.code === 'not_administrator') {
        state.adminSignedIn = false;
        renderHeader();
        addMessage(screenRoot, M.REFUSAL.not_administrator, 'error');
        screenRoot.append(el('p', {}, adminSignInLink(screenHash)));
        return;
      }
      if (result.code === 'form_not_found') {
        goProblem('form-not-found', { context: 'delete' });
        return;
      }
    }
    if (result.kind === 'network') {
      addMessage(screenRoot, M.NETWORK, 'error');
      return;
    }
    addMessage(screenRoot, 'The request did not complete. We cannot tell whether the voting form was deleted. Check the voting forms list before trying again.', 'error');
  });
  screenRoot.append(
    el('div', { class: 'actions' }, deleteButton, link(screenHash, 'Cancel')),
  );
}

// ---------------------------------------------------------------------------------------------
// S8 — Create a voter account
// ---------------------------------------------------------------------------------------------

async function screenCreateAccount(_route, token) {
  const screenHash = '#/create-account';
  if (!state.adminSignedIn) {
    renderAdministratorPrompt('Create a voter account', screenHash);
    return;
  }
  screenRoot.append(heading('Create a voter account'));
  const name = textField({ id: 'account-name', label: 'Name', helper: 'Names do not have to be unique.', required: true, autocomplete: 'name' });
  const phone = textField({
    id: 'account-phone',
    label: 'Phone number',
    type: 'tel',
    helper: 'Enter the number exactly as it should be stored. The voter must type it exactly the same way to sign in; the system compares it exactly. Each phone number belongs to exactly one account.',
    required: true,
    autocomplete: 'tel',
  });
  screenRoot.append(
    note('The system uses this number to deliver sign-in codes. It does not verify that the number belongs to the voter. One phone number belongs to one account, but the system cannot tell whether two accounts belong to the same person.'),
  );
  const form = el('form', {});
  const submit = el('button', { type: 'submit', class: 'primary', text: 'Create account' });
  form.append(name.wrapper, phone.wrapper, el('div', { class: 'actions' }, submit));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const nameValue = name.input.value;
    const phoneValue = phone.input.value;
    if (nameValue.length === 0 || phoneValue.length === 0) {
      addMessage(screenRoot, 'The system did not accept one of the values. Check the name and the phone number.', 'error');
      return;
    }
    submit.disabled = true;
    const result = classify(await operations.createVoterAccount({ name: nameValue, phoneNumber: phoneValue }));
    if (!isCurrent(token)) return;
    submit.disabled = false;
    if (result.kind === 'success') {
      const account = result.data.account;
      name.input.value = '';
      phone.input.value = '';
      screenRoot.replaceChildren(
        heading('Create a voter account'),
        el('div', { class: 'panel panel--success', role: 'status' }, paragraph(M.accountCreated(account.name, account.masked_phone))),
        el('div', { class: 'actions' }, link('#/', 'Back to the voting forms')),
      );
      announce(M.accountCreated(account.name, account.masked_phone));
      return;
    }
    if (result.kind === 'refusal') {
      if (result.code === 'phone_taken') {
        phone.input.value = '';
        addMessage(screenRoot, M.REFUSAL.phone_taken, 'error');
        return;
      }
      if (result.code === 'not_administrator') {
        state.adminSignedIn = false;
        renderHeader();
        addMessage(screenRoot, M.REFUSAL.not_administrator, 'error');
        screenRoot.append(el('p', {}, adminSignInLink(screenHash)));
        return;
      }
    }
    if (result.kind === 'input_error') {
      addMessage(screenRoot, 'The system did not accept one of the values. Check the name and the phone number.', 'error');
      return;
    }
    if (result.kind === 'network') {
      addMessage(screenRoot, M.NETWORK, 'error');
      return;
    }
    addMessage(screenRoot, M.accountCreateFault(), 'error');
  });
  screenRoot.append(form);
}

// ---------------------------------------------------------------------------------------------
// S9 — Re-issue a sign-in code
// ---------------------------------------------------------------------------------------------

async function screenReissue(_route, token) {
  const screenHash = '#/reissue-sign-in-code';
  if (!state.adminSignedIn) {
    renderAdministratorPrompt('Re-issue a sign-in code', screenHash);
    return;
  }
  screenRoot.append(heading('Re-issue a sign-in code'));
  screenRoot.append(
    paragraph('Use this when a voter says the sign-in code did not arrive. There is no list of failed sign-ins: enter the phone number of the account whose sign-in failed, exactly as it was entered when the account was created. The new code is not shown to you.'),
    note('At release, the new code is sent as a text message. In this prototype, delivery is simulated: if the voter does not see a code, ask them to start the sign-in again so a code appears on their screen.'),
  );
  const phone = textField({ id: 'reissue-phone', label: 'Phone number on the account', type: 'tel', required: true, autocomplete: 'tel' });
  const form = el('form', {});
  const submit = el('button', { type: 'submit', class: 'primary', text: 'Re-issue the sign-in code' });
  form.append(phone.wrapper, el('div', { class: 'actions' }, submit));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const value = phone.input.value;
    if (value.length === 0) {
      addMessage(screenRoot, M.REISSUE_INPUT_ERROR, 'error');
      return;
    }
    submit.disabled = true;
    const result = classify(await operations.reissueSignInCode(value));
    if (!isCurrent(token)) return;
    submit.disabled = false;
    if (result.kind === 'success') {
      const delivered = result.data.delivery_state === 'delivered';
      addMessage(screenRoot, delivered ? M.MESSAGES.reissuedDelivered : M.MESSAGES.reissuedFailed, delivered ? 'success' : 'warning');
      return;
    }
    if (result.kind === 'refusal' && result.code === 'not_administrator') {
      state.adminSignedIn = false;
      renderHeader();
      addMessage(screenRoot, M.REFUSAL.not_administrator, 'error');
      screenRoot.append(el('p', {}, adminSignInLink(screenHash)));
      return;
    }
    if (result.kind === 'input_error') {
      const mapped = M.REISSUE_TARGET[result.detail];
      addMessage(screenRoot, mapped ?? M.REISSUE_INPUT_ERROR, 'error');
      return;
    }
    if (result.kind === 'network') {
      addMessage(screenRoot, M.NETWORK, 'error');
      return;
    }
    addMessage(screenRoot, 'The request did not complete. We cannot tell whether the code was re-issued. Reload the page before trying again.', 'error');
  });
  screenRoot.append(form);
}

// ---------------------------------------------------------------------------------------------
// S10 — Problem page
// ---------------------------------------------------------------------------------------------

async function screenProblem(route, _token) {
  const info = state.problem ?? {};
  state.problem = null;
  const caseName = info.caseName ?? route.caseName ?? 'page-not-found';
  const returnHash = info.retryHash;
  const showTryAgain = (hash) => el('p', {}, link(hash, 'Try again'));

  if (caseName === 'form-not-found') {
    const context = info.context;
    const extra =
      context === 'cast'
        ? ' No ballot was recorded.'
        : context === 'change' || context === 'delete'
          ? ' Nothing was changed.'
          : '';
    screenRoot.replaceChildren(
      heading('Voting form not found'),
      paragraph(M.MESSAGES.votingFormDoesNotExist + extra),
      el('div', { class: 'actions' }, link('#/', 'Back to the voting forms')),
    );
    return;
  }
  if (caseName === 'page-not-found') {
    screenRoot.replaceChildren(
      heading('Page not found'),
      paragraph(M.PAGE_NOT_FOUND),
      el('div', { class: 'actions' }, link('#/', 'Back to the voting forms')),
    );
    return;
  }
  if (caseName === 'network') {
    screenRoot.replaceChildren(
      heading('The system could not answer'),
      paragraph(M.NETWORK),
      el('div', { class: 'actions' }, returnHash !== undefined ? showTryAgain(returnHash) : document.createTextNode(''), link('#/', 'Back to the voting forms')),
    );
    return;
  }
  screenRoot.replaceChildren(
    heading('The system could not answer'),
    paragraph(M.FAULT),
    el('div', { class: 'actions' }, returnHash !== undefined ? showTryAgain(returnHash) : document.createTextNode(''), link('#/', 'Back to the voting forms')),
  );
}

// ---------------------------------------------------------------------------------------------
// Start: one page, ten screens as states; the skeleton's footer carries the guide to the screens.
// ---------------------------------------------------------------------------------------------

if (currentHash() !== location.hash) {
  history.replaceState(null, '', currentHash());
}
void render();
