/**
 * The client's shared presentation helpers: local-time formatting, the countdown, the phase words, the
 * date-time input conversion, and the navigation helpers that remember the screen that asked for a
 * sign-in or for registration.
 */

import * as M from './messages.js';
import { memory } from './memory.js';
import { navigate, replace, router } from './router.js';

export function phaseWord(phase) {
  return M.PHASE[phase] ?? phase;
}

export function phaseStatement(phase) {
  return M.PHASE_STATEMENT[phase] ?? '';
}

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'local time';

/**
 * The interface is English, so the DATE is English too.
 *
 * `Intl.DateTimeFormat(undefined, …)` follows the operating system's locale, which on a Chinese
 * Windows install renders "2026年12月1日 21:00" inside an English page - a real inconsistency, recorded
 * in `docs/09` and fixed here. The format is explicit and the same on every machine:
 * **1 Dec 2026, 21:00** - the year is always present, because "Opens 19:39" cannot tell a person
 * whether that is today, tomorrow or last month (CR-D40).
 */
const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function localTime(isoInstant) {
  const date = new Date(isoInstant);
  if (Number.isNaN(date.getTime())) return { text: isoInstant, zone: timeZone };
  return { text: DATE_TIME_FORMAT.format(date), zone: timeZone };
}

export function localTimeText(isoInstant) {
  const formatted = localTime(isoInstant);
  return `${formatted.text} (${formatted.zone})`;
}

/**
 * The local date AND time, for S2's one-line "Opens … · Closes …" (CR-D29).
 *
 * CR-D40: this used to be the clock time only, so "Opens 19:39 · Closes 20:39" left the person to
 * guess the day. The date is now always shown, in the same English format as everywhere else.
 */
export function localClockText(isoInstant) {
  const date = new Date(isoInstant);
  if (Number.isNaN(date.getTime())) return isoInstant;
  return DATE_TIME_FORMAT.format(date);
}

export function localInputValue(isoInstant) {
  const date = new Date(isoInstant);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value) => String(value).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

export function instantFromLocalInput(value) {
  if (typeof value !== 'string' || value.length === 0) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export function formatRemaining(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value) => String(value).padStart(2, '0');
  const clock = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return days > 0 ? `${days} days, ${clock}` : clock;
}

/**
 * The problem page. `context` supplies the extra sentence for the form-not-found case (cast/change/
 * delete/read); `retry` is the route a safe retry can re-open.
 */
export function goProblem(caseName, { context, retry } = {}) {
  memory.problemContext = context ?? null;
  memory.problemRetry = retry ?? null;
  replace({ name: 'problem', caseName });
}

export function requireVoterSignIn(returnTo = router.current) {
  memory.returnTo = { name: returnTo.name, formRef: returnTo.formRef };
  navigate({ name: 'voter-sign-in' });
}

export function requireAdministratorSignIn(returnTo = router.current) {
  memory.returnTo = { name: returnTo.name, formRef: returnTo.formRef };
  navigate({ name: 'administrator-sign-in' });
}

/** Continue after a successful sign-in: the screen that asked, or the home page. */
export function continueAfterSignIn() {
  const target = memory.returnTo ?? { name: 'home' };
  memory.returnTo = null;
  navigate(target);
}
