/**
 * The HTTP client the tests use.
 *
 * It keeps the session-scoped cookie the server sets, exactly as a browser would: the tests never
 * send an account or administrator reference, so the only identity they can present is the sign-in
 * reference the server issued (C-17, `docs/08-api.md` §2.5). This is deliberate — a test that sent
 * an identity in a body could pass while the real interface could not.
 *
 * Response bodies are returned as parsed JSON plus the raw text; the raw text is what the phone
 * masking and refusal-envelope assertions scan, so no field can hide a value.
 */

import assert from 'node:assert/strict';

import { DOCUMENTED_STATUS } from './register.js';

export class Client {
  constructor(baseUrl) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.cookie = undefined;
    /** Every response this client has received, in order (used by the surface-closure checks). */
    this.history = [];
  }

  async call(method, path, body) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (this.cookie !== undefined) headers.Cookie = this.cookie;
    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookies = typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [];
    for (const setCookie of setCookies) {
      const pair = setCookie.split(';', 1)[0];
      if (pair.length > 0) this.cookie = pair;
    }
    const text = await response.text();
    let json;
    try {
      json = text.length === 0 ? undefined : JSON.parse(text);
    } catch {
      json = undefined;
    }
    const record = { method, path, status: response.status, text, body: json };
    this.history.push(record);
    return record;
  }

  get(path) {
    return this.call('GET', path);
  }

  post(path, body = {}) {
    return this.call('POST', path, body);
  }

  put(path, body = {}) {
    return this.call('PUT', path, body);
  }

  delete(path) {
    return this.call('DELETE', path);
  }
}

/**
 * Assert the exact documented refusal: the code verbatim, the documented status, and a body that
 * carries the refusal and nothing else (C-4). A different code is a defect; a success is a defect;
 * a transport-level error where a refusal is specified is a defect (C-5).
 */
export function expectRefusal(response, code) {
  assert.equal(
    response.body?.refusal,
    code,
    `expected refusal ${code}, got status ${response.status} body ${response.text}`,
  );
  assert.equal(response.status, DOCUMENTED_STATUS[code], `expected status ${DOCUMENTED_STATUS[code]} for ${code}`);
  assert.deepEqual(Object.keys(response.body), ['refusal']);
  return response;
}

/** Assert the documented success status and that no refusal or transport error is present. */
export function expectSuccess(response, status) {
  assert.equal(response.status, status, `expected status ${status}, got ${response.status}: ${response.text}`);
  assert.equal(response.body?.refusal, undefined, `unexpected refusal: ${response.text}`);
  assert.equal(response.body?.transport_error, undefined, `unexpected transport error: ${response.text}`);
  return response;
}

/** Assert a transport-level error (not one of the sixteen codes). */
export function expectTransportError(response, kind, status) {
  assert.equal(response.body?.transport_error, kind, `expected transport error ${kind}: ${response.text}`);
  assert.equal(response.status, status);
  assert.equal(response.body?.refusal, undefined);
  return response;
}
