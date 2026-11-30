/**
 * Shared UI helpers: the fixed patterns of `docs/06-ux-design.md` §3.2 that every screen reuses.
 *
 * The rules that matter most are the refusal rules of §4.2 (they answer the archived attempt's
 * 352-pixel failure): a refusal is placed in the region that was submitted, immediately before the
 * causing control; focus moves to it; it carries `role="alert"`; it is associated with the control
 * through `aria-describedby`; the message states what happened, what did not happen and what to do
 * next; and the caller keeps every valid typed value except the two stated exceptions.
 */

import { el } from './dom.js';
import { formatInstant, formatInstantWithZone } from './format.js';
import {
  HONESTY,
  PHASE_MESSAGES,
  REFUSAL_MESSAGES,
  SESSION_BAR,
  STATUS_PAGE,
} from './messages.js';

let regionSequence = 0;

function nextRegionId() {
  regionSequence += 1;
  return `region-${regionSequence}`;
}

/** The message text for a refusal code and its screen context. */
export function refusalText(code, context, substitutions = {}) {
  const entry = REFUSAL_MESSAGES[code];
  if (entry === undefined) return undefined;
  const selected =
    context !== undefined && entry[context] !== undefined ? entry[context] : entry;
  if (typeof selected.template === 'string') {
    return selected.template
      .replace('{opening_time}', substitutions.openingTime ?? '')
      .replace('{zone}', substitutions.zone ?? '');
  }
  return selected.text;
}

/** The stable message identifier for a refusal code and context (C-14). */
export function refusalMessageId(code, context) {
  const entry = REFUSAL_MESSAGES[code];
  const selected = context !== undefined && entry?.[context] !== undefined ? entry[context] : entry;
  return selected?.id;
}

/**
 * A refusal region. Call it immediately before the control/region it belongs to; call
 * `attachRefusal` for the control association and focus.
 */
export function refusalRegion({ code, context, substitutions, extraSuffix, control, id }) {
  const message = refusalText(code, context, substitutions);
  const region = el('div', {
    class: 'region-refusal',
    id: id ?? nextRegionId(),
    attrs: { role: 'alert', tabindex: '-1', 'data-refusal-code': code, 'data-message-id': refusalMessageId(code, context) },
  });
  region.append(el('p', { class: 'region-refusal__message', text: `${message ?? 'The request was refused.'}${extraSuffix ?? ''}` }));
  if (code === 'not_administrator') {
    region.append(
      el('p', {
        class: 'region-refusal__action',
      }, [
        'Sign in without losing this page: ',
        el('a', {
          href: '/administrator/sign-in',
          text: SESSION_BAR.administratorSignInLink,
          attrs: { target: '_blank', rel: 'noopener' },
        }),
        '.',
      ]),
    );
  }
  if (control !== undefined) {
    control.setAttribute('aria-describedby', region.id);
    if (control.matches('input, select, textarea')) control.setAttribute('aria-invalid', 'true');
  }
  return region;
}

/** Focus a refusal region once it is in the document (rule 3 of §4.2). */
export function focusRefusal(region) {
  if (region !== undefined && region.isConnected) region.focus();
}

/** A polite status region. */
export function statusRegion(message, { id } = {}) {
  return el('div', {
    class: 'region-status',
    id,
    attrs: { role: 'status', 'data-message-id': 'status' },
  }, [el('p', { text: message })]);
}

/** A note panel (P-7): the honesty copy and consequence notes. Not an error, not a warning. */
export function notePanel(heading, paragraphs) {
  return el('aside', { class: 'note-panel', attrs: { 'aria-label': heading } }, [
    el('h2', { class: 'note-panel__heading', text: heading }),
    ...paragraphs.map((paragraph) => el('p', { text: paragraph })),
  ]);
}

/** The phase block of the P-4 pattern. */
export function phaseBlock(form) {
  const phase = form.phase;
  const lines = [];
  if (phase === 'not_open') {
    lines.push(el('p', { class: 'phase-statement', text: PHASE_MESSAGES.not_open.text }));
    lines.push(el('p', { text: `Opens at ${formatInstant(form.opens_at)}.` }));
    lines.push(
      el('p', {
        text: `Closes at ${formatInstant(form.closes_at)}. The closing time may be changed by the administrator until the voting form closes.`,
      }),
    );
  } else if (phase === 'open') {
    lines.push(el('p', { class: 'phase-statement', text: PHASE_MESSAGES.open.text }));
  } else {
    lines.push(el('p', { class: 'phase-statement', text: PHASE_MESSAGES.closed.text }));
    lines.push(el('p', { text: `Closed at ${formatInstant(form.closes_at)}.` }));
    lines.push(el('p', { text: PHASE_MESSAGES.closed.cannot_reopen }));
  }
  return el('section', { class: 'phase-block', attrs: { 'aria-label': 'Phase' } }, lines);
}

/** The phase badge used on the selection list (P-4; text, never colour alone). */
export function phaseBadge(phase) {
  const label =
    phase === 'open'
      ? PHASE_MESSAGES.open.text
      : phase === 'closed'
        ? PHASE_MESSAGES.closed.text
        : PHASE_MESSAGES.not_open.text;
  return el('span', { class: `badge badge--${phase}`, text: label });
}

/** The session bar (P-1 / §4.6). The masked number renders as a hook element; never remasked. */
export function sessionBar(state) {
  const bar = el('div', { class: 'session-bar', attrs: { 'data-observation': 'session-bar' } });
  const administrator = el('span', { class: 'session-bar__fact' });
  administrator.append(
    el('span', { text: `${SESSION_BAR.administratorLabel} ` }),
    el('span', {
      text: state.administrator.signed_in ? SESSION_BAR.signedInAdministrator : SESSION_BAR.notSignedIn,
    }),
  );
  if (!state.administrator.signed_in) {
    administrator.append(
      ' ',
      el('a', { href: '/administrator/sign-in', text: SESSION_BAR.administratorSignInLink }),
    );
  }
  const voter = el('span', { class: 'session-bar__fact' });
  voter.append(el('span', { text: `${SESSION_BAR.voterLabel} ` }));
  if (state.voter.state === 'completed' || state.voter.state === 'started') {
    if (state.voter.state === 'completed') {
      voter.append(
        el('span', { text: SESSION_BAR.signedInVoterPrefix }),
        el('span', {
          class: 'masked-phone',
          text: state.voter.masked_phone ?? '',
          attrs: { 'data-observation': 'masked-phone' },
        }),
      );
    } else {
      voter.append(el('span', { text: 'sign-in started (not complete)' }));
    }
  } else {
    voter.append(el('span', { text: SESSION_BAR.notSignedIn }));
    voter.append(' ', el('a', { href: '/sign-in', text: SESSION_BAR.voterSignInLink }));
  }
  bar.append(administrator, voter);
  return bar;
}

/** The masked phone as a hook element (C-13 item 3: the rendered text is the observation). */
export function maskedPhoneValue(maskedPhone) {
  return el('span', {
    class: 'masked-phone',
    text: maskedPhone ?? '',
    attrs: { 'data-observation': 'masked-phone' },
  });
}

/** The S10 status page. */
export function statusPage({ title, message, extraLines = [] }) {
  return el('section', { class: 'page page--status', attrs: { 'data-observation': 'status-page' } }, [
    el('h1', { text: title, attrs: { tabindex: '-1' }, class: 'page-title' }),
    el('p', { text: message }),
    ...extraLines.map((line) => el('p', { text: line })),
    el('p', {}, [el('a', { href: '/', text: STATUS_PAGE.backToForms })]),
  ]);
}

/** A breadcrumb (P-2) for an object page. */
export function breadcrumb(formName, leaf) {
  return el('nav', { class: 'breadcrumb', attrs: { 'aria-label': 'Breadcrumb' } }, [
    el('a', { href: '/', text: 'Voting forms' }),
    el('span', { text: ' / ' }),
    leaf === undefined
      ? el('span', { text: formName, attrs: { 'aria-current': 'page' } })
      : [el('span', { text: formName }), el('span', { text: ` / ${leaf}`, attrs: { 'aria-current': 'page' } })],
  ]);
}

/** A back link for screens whose object is not a voting form. */
export function backToForms() {
  return el('p', { class: 'back-link' }, [el('a', { href: '/', text: 'Back to voting forms' })]);
}

/** The P-11 administrator-required state. */
export function administratorRequired() {
  return el('div', { class: 'region', attrs: { 'data-observation': 'administrator-required' } }, [
    el('p', { text: 'Sign in as administrator to use this page.' }),
    el('p', {}, [el('a', { href: '/administrator/sign-in', text: SESSION_BAR.administratorSignInLink })]),
  ]);
}

/** A labelled field with its helper text associated through `aria-describedby` (§6.8). */
export function labelledField({ id, label, input, hint, required = false }) {
  const hintId = hint === undefined ? undefined : `${id}-hint`;
  if (hintId !== undefined) input.setAttribute('aria-describedby', hintId);
  return el('div', { class: 'field' }, [
    el('label', { for: id, text: required ? `${label} (required)` : label }),
    input,
    hint === undefined ? undefined : el('p', { class: 'field__hint', id: hintId, text: hint }),
  ]);
}

/** An input-error region placed beside the field (transport-level, not a refusal code). */
export function inputErrorRegion({ id, message, control }) {
  const region = el('div', {
    class: 'region-refusal region-refusal--input',
    id,
    attrs: { role: 'alert', tabindex: '-1', 'data-message-id': 'input-error' },
  }, [el('p', { text: message })]);
  control.setAttribute('aria-describedby', region.id);
  control.setAttribute('aria-invalid', 'true');
  return region;
}

/** The documented honesty note for the sign-in screen (§5.2). */
export function honestyNote(deliveryMode) {
  const paragraphs = deliveryMode === 'simulated' ? HONESTY.simulated : HONESTY.release;
  return notePanel(HONESTY.heading, paragraphs);
}
