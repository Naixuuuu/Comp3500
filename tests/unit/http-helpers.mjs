/**
 * Helpers for the implementer's HTTP-level tests (`tests/unit/`). Not a test file.
 *
 * Each helper starts the delivered system through the composition root (the same `createSystem` the
 * documented start command uses), on an ephemeral loopback port, against a temporary store, and drives
 * it over real HTTP. Nothing calls an application operation directly and nothing reaches into the
 * route table to answer a request.
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createSystem } from '../../src/server/src/composition/create-system.js';
import { provisionAdministrator } from '../../src/server/src/composition/provision.js';

export const ADMIN_SECRET = 'test-administrator-secret';

/**
 * Provision, build and start one system on a temporary store and an ephemeral port.
 *
 * @param {{secret?: string, clock?: object, delivery?: object, provision?: boolean,
 *          config?: object}} options
 */
export async function startTestServer({ secret = ADMIN_SECRET, clock, delivery, provision = true, config = {} } = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'election-http-'));
  const storePath = join(directory, 'election.sqlite');
  if (provision) provisionAdministrator({ storePath, secret });
  const system = createSystem({
    config: {
      storePath,
      httpHost: '127.0.0.1',
      httpPort: 0,
      deliveryMode: 'simulated',
      ...config,
    },
    clock,
    delivery,
  });
  const address = await system.start();
  return {
    system,
    base: `http://${address.host}:${address.port}`,
    storePath,
    directory,
    secret,
    async stop() {
      await system.stop();
      rmSync(directory, { recursive: true, force: true });
    },
  };
}

/**
 * One HTTP request. `body` is JSON-encoded; `rawBody` is sent as-is (for malformed-JSON tests).
 */
export async function httpCall(base, method, path, { body, rawBody, sessionRef, contentType = 'application/json' } = {}) {
  const headers = {};
  if (body !== undefined || rawBody !== undefined) headers['Content-Type'] = contentType;
  if (sessionRef !== undefined) headers.Cookie = `election_session=${encodeURIComponent(sessionRef)}`;
  const response = await fetch(base + path, {
    method,
    headers,
    body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let parsed;
  try {
    parsed = text.length === 0 ? undefined : JSON.parse(text);
  } catch {
    parsed = text;
  }
  return {
    status: response.status,
    body: parsed,
    text,
    setCookie: response.headers.get('set-cookie'),
  };
}

/** The opaque sign-in reference a response's Set-Cookie header establishes, if any. */
export function sessionReference(call) {
  if (typeof call.setCookie !== 'string') return undefined;
  const match = /election_session=([^;]*)/.exec(call.setCookie);
  return match === null ? undefined : decodeURIComponent(match[1]);
}

/** Sign in as the administrator and return the call and the cookie's sign-in reference. */
export async function signInAsAdministrator(base, secret = ADMIN_SECRET) {
  const call = await httpCall(base, 'POST', '/api/administrator/sign-in', { body: { secret } });
  return { call, sessionRef: sessionReference(call) };
}

/**
 * Create one voter account through the two-step registration (operations 19 then 14). Tests that used
 * the old one-call operation must use this helper; the account exists only after the code step.
 */
export async function createVoterAccount(base, { name, callingCode = '852', nationalNumber }) {
  const start = await httpCall(base, 'POST', '/api/registration/start', {
    body: { name, calling_code: callingCode, national_number: nationalNumber },
  });
  if (start.status !== 200) return { start, complete: undefined };
  const complete = await httpCall(base, 'POST', '/api/accounts', {
    body: { registration_ref: start.body.registration_ref, code: start.body.sign_in_code },
  });
  return { start, complete };
}

/** New accounts, forms and sign-ins all use the real random source; tests only read the responses. */
export function isoInstant(epochMilliseconds) {
  return new Date(epochMilliseconds).toISOString();
}
