/**
 * The sign-in-code delivery adapters (ADR-007, ADR-009 arrangement 3, FR-23/FR-26/FR-27).
 *
 * Four bindings exist and the composition root is the only chooser:
 *
 * - `createSimulatedDelivery()` — the pre-release binding. Nothing is sent. The code is returned as
 *   `displayCode` so the interface can show it on screen and the identity part can record it in the
 *   audit trail (FR-23). The route is `simulated`.
 * - `createReleaseDelivery(...)` — the release binding. It formats a real text-message request for
 *   the chosen service and hands it to an injected transport; it returns no plaintext code, so no
 *   release response can carry one (FR-26/ADR-007). The route is `release`.
 * - `createFailingDelivery(...)` — the test binding for deterministic delivery failure (ADR-009
 *   arrangement 3 / TST-27). It fails the configured attempts; later attempts may delegate to
 *   another adapter, which is how a test drives "fails, is re-issued, then succeeds". It is bound
 *   only by the test composition and is never reachable through the interface.
 * - `createRecordingTransport(...)` / `createHttpTransport()` — the transports the release adapter
 *   uses: a recording one for the offline contract test of AC-26.2, and the real HTTP one for the
 *   release composition.
 *
 * The chosen service is the delivery team's to pick (CR-10; `docs/00-glossary.md` forbids naming a
 * provider in requirements). The request shape implemented below is the service's documented
 * message-creation interface: a form-encoded POST to the messages collection, HTTP Basic
 * authentication, and the destination, sender and body as the documented fields. The message text is
 * configuration (`messageTemplate`), not source: the interface wording is the UX design's, and an
 * invented sentence in an adapter would be exactly the kind of unowned wording the role forbids.
 */

import { DELIVERY_MODE, DELIVERY_OUTCOME } from '../ports/ports.js';
import { providerConfigured } from '../model/domain/delivery-settings.js';

const RELEASE_API_VERSION = '2010-04-01';
const DEFAULT_MESSAGE_TEMPLATE = 'Your sign-in code: {code}';

/** The simulated binding: delivery succeeds, nothing leaves the process, the code is displayable. */
export function createSimulatedDelivery() {
  return Object.freeze({
    kind: 'simulated',
    mode: DELIVERY_MODE.SIMULATED,
    async deliver({ code }) {
      return {
        outcome: DELIVERY_OUTCOME.DELIVERED,
        mode: DELIVERY_MODE.SIMULATED,
        displayCode: code,
      };
    },
  });
}

/**
 * The delivered composition's binding (CR-D15). It reads the stored `delivery_settings` row for every
 * sign-in: with no provider configured nothing is sent and the code is reported as displayable (the
 * default `000000`); with a provider configured the request is built from the stored identifier,
 * token and sender and handed to the transport, and no plaintext code is returned. The reader is
 * injected so this adapter does not import the persistence part.
 *
 * @param {{readSettings: Function, transport: {post: Function}, messageTemplate?: string,
 *          endpoint?: string}} options
 */
export function createSettingsDelivery({ readSettings, transport, messageTemplate = DEFAULT_MESSAGE_TEMPLATE, endpoint = 'https://api.twilio.com' }) {
  const adapter = {
    kind: 'settings',
    /** The composition report names the binding, not a fixed route: the route is the stored mode. */
    mode: 'settings',
    async deliver({ accountRef, phoneNumber, code, signInRef }) {
      const settings = readSettings();
      const configured = providerConfigured({
        mode: settings.mode,
        providerAccountIdentifier: settings.provider_account_identifier,
        providerAuthToken: settings.provider_auth_token,
        sender: settings.sender,
      });
      if (!configured) {
        return {
          outcome: DELIVERY_OUTCOME.DELIVERED,
          mode: DELIVERY_MODE.SIMULATED,
          displayCode: code,
        };
      }
      const release = createReleaseDelivery({
        transport,
        accountSid: settings.provider_account_identifier,
        authToken: settings.provider_auth_token,
        fromNumber: settings.sender,
        messageTemplate,
        endpoint,
      });
      return release.deliver({ accountRef, phoneNumber, code, signInRef });
    },
  };
  return Object.freeze(adapter);
}

/**
 * The deterministic failure binding.
 *
 * @param {{failAttempts?: number[], delegate?: object, mode?: string}} options
 *   `failAttempts` is the 1-based list of attempts that fail (default: every attempt). With a
 *   `delegate`, an attempt that is not in the list is handed to the delegate — the TST-27 shape:
 *   the first delivery fails, the re-issued one succeeds.
 */
export function createFailingDelivery({ failAttempts = undefined, delegate = undefined, mode = DELIVERY_MODE.SIMULATED } = {}) {
  const attempts = [];
  const failing = failAttempts === undefined ? undefined : new Set(failAttempts);
  const adapter = {
    kind: 'failing',
    mode,
    /** Test evidence: one entry per delivery attempt, in order. */
    attempts,
    async deliver({ accountRef, phoneNumber, code, signInRef }) {
      const attempt = attempts.length + 1;
      const shouldFail = failing === undefined || failing.has(attempt) || delegate === undefined;
      attempts.push({ attempt, outcome: shouldFail ? DELIVERY_OUTCOME.FAILED : 'delegated' });
      if (shouldFail) {
        return {
          outcome: DELIVERY_OUTCOME.FAILED,
          mode,
          reason: 'configured_failure',
        };
      }
      return delegate.deliver({ accountRef, phoneNumber, code, signInRef });
    },
  };
  return Object.freeze(adapter);
}

/**
 * The release binding. It builds the documented request and delegates the network effect to a
 * transport, which is what makes the request shape checkable offline (AC-26.2) while the release
 * composition uses the real HTTP transport.
 *
 * @param {{transport: {send: Function}, accountSid: string, authToken: string,
 *          fromNumber: string, messageTemplate: string, endpoint?: string}} options
 */
export function createReleaseDelivery({
  transport,
  accountSid,
  authToken,
  fromNumber,
  messageTemplate,
  endpoint = 'https://api.twilio.com',
}) {
  if (typeof transport !== 'object' || typeof transport.post !== 'function') {
    throw new Error('the release delivery adapter needs a transport with send(request)');
  }
  for (const [name, value] of Object.entries({ accountSid, authToken, fromNumber, messageTemplate })) {
    if (typeof value !== 'string' || value.length === 0) {
      throw new Error(`the release delivery adapter needs ${name}`);
    }
  }
  if (!messageTemplate.includes('{code}')) {
    throw new Error('the release delivery message template must contain the {code} placeholder');
  }
  const credentials = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
  return Object.freeze({
    kind: 'release',
    mode: DELIVERY_MODE.RELEASE,
    async deliver({ phoneNumber, code }) {
      const request = {
        method: 'POST',
        url: `${endpoint}/${RELEASE_API_VERSION}/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
        headers: {
          Authorization: `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: new URLSearchParams({
          To: phoneNumber,
          From: fromNumber,
          Body: messageTemplate.split('{code}').join(code),
        }).toString(),
      };
      try {
        const response = await transport.post(request);
        const delivered = response.status >= 200 && response.status < 300;
        return {
          outcome: delivered ? DELIVERY_OUTCOME.DELIVERED : DELIVERY_OUTCOME.FAILED,
          mode: DELIVERY_MODE.RELEASE,
          reason: delivered ? undefined : 'provider_rejected',
        };
      } catch {
        // The failure is reported and recorded (FR-27); the reason category never carries the code or
        // the number, so no second copy of the personal value reaches a record.
        return {
          outcome: DELIVERY_OUTCOME.FAILED,
          mode: DELIVERY_MODE.RELEASE,
          reason: 'transport_error',
        };
      }
    },
  });
}

/** The offline transport for the AC-26.2 contract test: records the request, sends nothing. */
export function createRecordingTransport({ status = 201 } = {}) {
  const requests = [];
  return Object.freeze({
    kind: 'recording',
    requests,
    async post(request) {
      requests.push(request);
      return { status };
    },
  });
}

/** The release transport: one HTTP request, no retries (no requirement asks for one). */
export function createHttpTransport() {
  return Object.freeze({
    kind: 'http',
    async post(request) {
      const response = await fetch(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.body,
      });
      return { status: response.status };
    },
  });
}
