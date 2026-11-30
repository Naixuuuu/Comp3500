/**
 * The documented surface register, transcribed from `docs/08-api.md`.
 *
 * The register is the contract the implementation must match: the operations listed in §3, the
 * status of each refusal in §2.3, and the refusal set each operation may return. A route in the
 * implementation that is not here, or a refusal code observed that is not in its operation's set, is
 * a defect (C-14, C-18; `docs/08-api.md` §7).
 *
 * The tests compare the implementation against this transcription, not against itself: importing
 * the server's own status map and asserting the server equals it would be circular. The status map
 * from `src/server/src/web/routes.js` is compared *with* this register in TST-44, which is a real
 * check of both.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROJECT_ROOT = fileURLToPath(new URL('../../', import.meta.url));

/** The sixteen stable refusal codes, in the specification's §3.0 order (`docs/02-specification.md`). */
export const REFUSAL_CODES = Object.freeze([
  'not_administrator',
  'wrong_credentials',
  'not_signed_in',
  'wrong_sign_in_code',
  'code_delivery_failed',
  'account_not_found',
  'form_not_found',
  'form_not_open',
  'form_closed',
  'invalid_option',
  'multiple_options',
  'already_voted',
  'form_has_ballots',
  'options_frozen',
  'phone_taken',
  'final_count_not_available',
]);

/** `docs/08-api.md` §2.3 — the documented HTTP status of each refusal code. */
export const DOCUMENTED_STATUS = Object.freeze({
  not_administrator: 403,
  wrong_credentials: 401,
  not_signed_in: 401,
  wrong_sign_in_code: 401,
  code_delivery_failed: 502,
  account_not_found: 404,
  form_not_found: 404,
  form_not_open: 409,
  form_closed: 409,
  invalid_option: 422,
  multiple_options: 422,
  already_voted: 409,
  form_has_ballots: 409,
  options_frozen: 409,
  phone_taken: 409,
  final_count_not_available: 409,
});

/** `docs/08-api.md` §3 — the fifteen delivered operations and their documented refusal sets. */
export const OPERATIONS = Object.freeze([
  { id: 1, method: 'POST', path: '/api/administrator/sign-in', success: 200, refusals: ['wrong_credentials'] },
  {
    id: 2,
    method: 'POST',
    path: '/api/voter/sign-in/start',
    success: 200,
    refusals: ['account_not_found', 'code_delivery_failed'],
  },
  { id: 3, method: 'POST', path: '/api/voter/sign-in/complete', success: 200, refusals: ['code_delivery_failed', 'wrong_sign_in_code'] },
  { id: 4, method: 'GET', path: '/api/forms', success: 200, refusals: [] },
  { id: 5, method: 'POST', path: '/api/forms', success: 201, refusals: ['not_administrator'] },
  { id: 6, method: 'GET', path: '/api/forms/:form_ref', success: 200, refusals: ['form_not_found'] },
  {
    id: 7,
    method: 'PUT',
    path: '/api/forms/:form_ref/options',
    success: 200,
    refusals: ['not_administrator', 'form_not_found', 'form_closed', 'options_frozen'],
  },
  {
    id: 8,
    method: 'PUT',
    path: '/api/forms/:form_ref/closing-time',
    success: 200,
    refusals: ['not_administrator', 'form_not_found', 'form_closed'],
  },
  { id: 9, method: 'DELETE', path: '/api/forms/:form_ref', success: 200, refusals: ['not_administrator', 'form_not_found', 'form_has_ballots'] },
  {
    id: 10,
    method: 'POST',
    path: '/api/forms/:form_ref/ballots',
    success: 201,
    refusals: [
      'not_signed_in',
      'form_not_found',
      'form_not_open',
      'form_closed',
      'invalid_option',
      'multiple_options',
      'already_voted',
    ],
  },
  { id: 11, method: 'GET', path: '/api/forms/:form_ref/live-count', success: 200, refusals: ['not_administrator', 'form_not_found'] },
  {
    id: 12,
    method: 'GET',
    path: '/api/forms/:form_ref/final-count',
    success: 200,
    refusals: ['not_signed_in', 'form_not_found', 'final_count_not_available'],
  },
  { id: 13, method: 'POST', path: '/api/accounts', success: 201, refusals: ['not_administrator', 'phone_taken'] },
  { id: 14, method: 'GET', path: '/api/failed-sign-ins', success: 200, refusals: ['not_administrator'] },
  { id: 15, method: 'POST', path: '/api/failed-sign-ins/:sign_in_ref/reissue', success: 200, refusals: ['not_administrator'] },
]);

/** The change operations `docs/02-specification.md` defines on a voting form (AC-12.1). */
export function changeOperationPaths(formRef) {
  return [
    { method: 'PUT', path: `/api/forms/${formRef}/options` },
    { method: 'PUT', path: `/api/forms/${formRef}/closing-time` },
  ];
}

/**
 * An operation delivered by the implementation that the interface register `docs/08-api.md` does not
 * yet list, with the decision record that documents it.
 *
 * `GET /api/sign-in-state` is decided and specified by ADR-13 (and ADR-14's pending-code member); the
 * implementation and this suite exercise it. The documentation register `docs/08-api.md` was not
 * updated in the same change, which C-14 requires — that is recorded as a reconciliation finding in
 * the round log, not hidden. This list is how the suite keeps the two facts separate: the route is
 * reachable and tested, and it is not in the documented register yet. When the register is updated,
 * the check in TST-44 fails until the operation is moved into `OPERATIONS` — it cannot silently drift.
 */
export const PENDING_REGISTER_OPERATIONS = Object.freeze([
  {
    id: 16,
    method: 'GET',
    path: '/api/sign-in-state',
    success: 200,
    refusals: [],
    decisionRecord: 'decisions/ADR-13.md',
    decisionRecordMentions: 'GET /api/sign-in-state',
  },
]);

/** Every operation the delivered implementation is expected to expose: documented plus pending. */
export const DELIVERED_OPERATIONS = Object.freeze([...OPERATIONS, ...PENDING_REGISTER_OPERATIONS]);

/** The path of a documented operation with its `:param` segments filled in. */
export function operationPath(operation, params = {}) {
  return operation.path.replace(/:([a-z_]+)/g, (_, name) => {
    if (params[name] === undefined) throw new Error(`missing parameter ${name} for ${operation.path}`);
    return encodeURIComponent(params[name]);
  });
}

export function readDoc(relativePath) {
  return readFileSync(join(PROJECT_ROOT, relativePath), 'utf8');
}

/**
 * The refusal-message rows of `docs/06-ux-design.md` §4.2: every row whose first cell is a stable
 * refusal code. The register is the finite object AC-28.1 and AC-33.1 quantify over (C-14, A-11).
 *
 * @returns {Map<string, string[]>} code -> the exact messages shown for it
 */
export function uxRefusalMessages() {
  const text = readDoc('docs/06-ux-design.md');
  const messages = new Map();
  for (const line of text.split(/\r?\n/)) {
    const match = /^\|\s*`([a-z_]+)`\s*\|\s*([^|]*)\|\s*([^|]*)\|/.exec(line);
    if (match === null) continue;
    const code = match[1];
    if (!REFUSAL_CODES.includes(code)) continue;
    const message = match[3].trim();
    messages.set(code, [...(messages.get(code) ?? []), message]);
  }
  return messages;
}

/** The prose statements of `docs/06-ux-design.md` §5 (the honesty section), as one string. */
export function uxHonestySection() {
  const text = readDoc('docs/06-ux-design.md');
  const start = text.indexOf('## 5. The limitation the interface must tell the truth about');
  const end = text.indexOf('## 6. Design tokens and standard rules');
  return start >= 0 && end > start ? text.slice(start, end) : '';
}

/** The text of `docs/06-ux-design.md` §4 (the interaction decisions, including the message table). */
export function uxInteractionSection() {
  const text = readDoc('docs/06-ux-design.md');
  const start = text.indexOf('## 4. Interaction decisions');
  const end = text.indexOf('## 5. The limitation the interface must tell the truth about');
  return start >= 0 && end > start ? text.slice(start, end) : '';
}
