import { SMS_MODE, SMS_API_KEY, SMS_ENDPOINT } from '../config.js';
import * as textbelt from './textbelt.js';

/**
 * Transport selection for outbound SMS — CR-6.
 *
 * Three modes, chosen by `SMS_MODE`:
 *
 *   mock           nothing leaves the process; the message is captured so tests and the demo
 *                  can assert what would have been sent. Default, so an accidental run never
 *                  sends a real text.
 *   textbelt_test  real HTTP call with the key suffixed `_test` — the provider validates the
 *                  request and does not spend credit. This is what we use while developing.
 *   textbelt       real delivery. Release only.
 *
 * Captured messages are kept in memory and exposed through `captured()` so the API test can
 * prove an OTP was actually handed to the transport.
 */

const capturedMessages = [];

export function captured() {
  return capturedMessages.slice();
}

export function resetCaptured() {
  capturedMessages.length = 0;
}

/** The text body a voter receives. The code is the only variable part. */
export function otpMessage(code, minutes) {
  return `Your verification code is ${code}. It expires in ${minutes} minutes. `
    + 'If you did not request it, ignore this message.';
}

/**
 * Send one message. Returns the same shape in every mode so callers never branch on the mode.
 *
 * @returns {Promise<{ok:boolean, id:(string|number|null), error:(string|null), mode:string}>}
 */
export async function sendMessage({ phone, message, mode = SMS_MODE, key = SMS_API_KEY,
  endpoint = SMS_ENDPOINT, fetchImpl = fetch } = {}) {
  if (mode === 'mock') {
    const id = capturedMessages.length + 1;
    capturedMessages.push({ id, phone, message, at: new Date().toISOString() });
    return { ok: true, id, error: null, mode };
  }

  if (mode === 'textbelt' || mode === 'textbelt_test') {
    try {
      const r = await textbelt.send({ phone, message, key, mode, endpoint, fetchImpl });
      return { ok: r.ok, id: r.id, error: r.error, mode };
    } catch (err) {
      // A network failure must not take the sign-in process down with it; the caller decides.
      return { ok: false, id: null, error: `transport_error:${err.name || 'Error'}`, mode };
    }
  }

  throw new Error(`unknown SMS_MODE: ${mode}`);
}

/** Convenience wrapper used by the auth service. */
export async function sendOtp(phone, code, minutes, options = {}) {
  return sendMessage({ phone, message: otpMessage(code, minutes), ...options });
}
