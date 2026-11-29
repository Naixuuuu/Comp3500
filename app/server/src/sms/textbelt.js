/**
 * Textbelt transport.
 *
 * The request and response shapes below are taken from the provider's own documentation at
 * https://textbelt.com/ (section "Using the Textbelt API"). The contract test in
 * `test/sms.contract.test.js` asserts this module against that documentation, so a change here
 * without a change there fails the suite.
 *
 *   POST https://textbelt.com/text
 *   body (application/x-www-form-urlencoded): phone, message, key
 *
 *   success      {"success": true,  "quotaRemaining": 40, "textId": 12345}
 *   out of quota {"success": false, "quotaRemaining": 0,  "error": "Out of quota"}
 *   incomplete   {"success": false, "error": "Incomplete request"}
 *
 * Test mode: the provider documents that appending `_test` to the key validates the request
 * without spending quota. That is exactly what we use during development; the unmodified key is
 * only used for release.
 */

export const DEFAULT_ENDPOINT = 'https://textbelt.com/text';

/** True when the mode asks for a quota-free validation call. */
export const isTestMode = (mode) => mode === 'textbelt_test';

/**
 * The key actually sent.
 *
 * Textbelt's documented mechanism is the `_test` suffix, so we append it rather than inventing
 * a separate flag. Calling this twice is harmless.
 */
export function effectiveKey(key, mode) {
  const k = String(key || '');
  if (!isTestMode(mode)) return k;
  return k.endsWith('_test') ? k : `${k}_test`;
}

/**
 * Build the request without sending it.
 *
 * Separated from `send` so the contract test can check the exact bytes we would put on the wire
 * against the provider's documented parameters, with no network involved.
 */
export function buildRequest({ phone, message, key, mode = 'textbelt', endpoint = DEFAULT_ENDPOINT }) {
  if (!phone) throw new Error('phone is required');
  if (!message) throw new Error('message is required');
  const form = new URLSearchParams();
  form.set('phone', String(phone));
  form.set('message', String(message));
  form.set('key', effectiveKey(key, mode));
  return {
    url: endpoint,
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  };
}

/** Interpret a documented response body. Never throws on a well-formed JSON body. */
export function parseResponse(json) {
  if (!json || typeof json !== 'object') {
    return { ok: false, id: null, error: 'malformed_response', quotaRemaining: null };
  }
  const quotaRemaining = Number.isFinite(json.quotaRemaining) ? json.quotaRemaining : null;
  if (json.success === true) {
    return { ok: true, id: json.textId ?? null, error: null, quotaRemaining };
  }
  return {
    ok: false,
    id: null,
    error: json.error || 'send_failed',
    quotaRemaining,
  };
}

/** Send for real. Throws only when the network or the JSON is unusable. */
export async function send({ phone, message, key, mode, endpoint, fetchImpl = fetch, timeoutMs = 8000 }) {
  const req = buildRequest({ phone, message, key, mode, endpoint });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(req.url, {
      method: req.method,
      headers: req.headers,
      body: req.body,
      signal: controller.signal,
    });
    const json = await res.json().catch(() => null);
    return parseResponse(json);
  } finally {
    clearTimeout(timer);
  }
}
