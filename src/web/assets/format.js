/**
 * Pure formatting helpers for the client.
 *
 * These are pure functions (no DOM, no fetch) so the verifier can exercise the documented countdown
 * and date formats in Node, and so the rendered value has exactly one implementation.
 *
 * The countdown display granularity is one second (`docs/06-ux-design.md` §4.1): the displayed value
 * is the interval the server supplied for the render minus the monotonic elapsed time since the
 * render, floored to whole seconds and clamped at zero. `01:23:45` under 24 hours; `2 days,
 * 04:10:09` at 24 hours or more.
 */

export const RENDER_GRANULARITY_MS = 1000;

/** Floor a remaining interval to whole seconds, clamped at zero. */
export function displayedSeconds(remainingMilliseconds) {
  if (!Number.isFinite(remainingMilliseconds) || remainingMilliseconds <= 0) return 0;
  return Math.floor(remainingMilliseconds / RENDER_GRANULARITY_MS);
}

/** Format a countdown value in seconds as the design's `HH:MM:SS` / `D days, HH:MM:SS`. */
export function formatCountdown(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(safe / 86_400);
  const hours = Math.floor((safe % 86_400) / 3_600);
  const minutes = Math.floor((safe % 3_600) / 60);
  const seconds = safe % 60;
  const clock = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  return days > 0 ? `${days} days, ${clock}` : clock;
}

/** The viewer's zone label, or `UTC` when the browser cannot resolve one. */
export function viewerZoneLabel() {
  try {
    const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone;
    return typeof zone === 'string' && zone.length > 0 ? zone : 'UTC';
  } catch {
    return 'UTC';
  }
}

/**
 * Format a stored instant for display: `D MMM YYYY, HH:MM:SS (Zone)` (`docs/06-ux-design.md`
 * §4.7). Never a raw ISO string and never a zone-less time.
 */
export function formatInstant(epochMilliseconds) {
  const date = new Date(epochMilliseconds);
  const parts = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const value = (type) => parts.find((part) => part.type === type)?.value ?? '';
  return `${Number(value('day'))} ${value('month')} ${value('year')}, ${value('hour')}:${value('minute')}:${value('second')} (${viewerZoneLabel()})`;
}

/** `{ formatted, zone }` for a refusal message that names an opening time. */
export function formatInstantWithZone(epochMilliseconds) {
  return { formatted: formatInstant(epochMilliseconds), zone: viewerZoneLabel() };
}

/**
 * A `<input type="datetime-local">` value for a stored instant, in the viewer's zone:
 * `YYYY-MM-DDTHH:MM` (`docs/06-ux-design.md` §4.7 leaves the conversion to the page).
 */
export function toDateTimeLocalValue(epochMilliseconds) {
  const date = new Date(epochMilliseconds);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Convert a `datetime-local` value (viewer's zone) to an ISO-8601 UTC instant, or `undefined`. */
export function fromDateTimeLocalValue(localValue) {
  if (typeof localValue !== 'string' || localValue.length === 0) return undefined;
  const parsed = new Date(localValue);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

/** The masked phone number as the application supplies it; presentation never re-masks (ADR-5). */
export function displayMaskedPhone(maskedPhone) {
  return typeof maskedPhone === 'string' ? maskedPhone : '';
}

/** The last two characters of a masked phone number, for an "account ending" phrase. */
export function maskedPhoneTail(maskedPhone) {
  const text = displayMaskedPhone(maskedPhone);
  return text.slice(-2);
}
