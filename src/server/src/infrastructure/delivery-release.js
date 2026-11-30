/**
 * The release delivery adapter — the paid text-message service at release.
 *
 * ADR-4 fixes the boundary: the provider's request shape and the network call live only here, the
 * identity module never names a provider, and whether the code is shown is decided by which
 * adapter is bound. CR-10 and constraint C-1 choose the service; the chosen service is Twilio's
 * documented Messages API (v2010-04-01), and the exact request this adapter produces is recorded in
 * `docs/08-api.md` so the offline contract check (AC-26.2, TST-26) has an object to compare with the
 * provider's documentation.
 *
 * The transport is injectable on purpose (C-6): the test composition binds a recording transport and
 * captures the request without opening a network connection; the release composition binds the
 * HTTP transport. That is the difference between proving the request shape and mocking it.
 *
 * The sign-in code travels in the message body. The adapter never returns the code to the caller —
 * `deliver` reports only the outcome and the route — so the release path cannot display it
 * (FR-26). The message wording is configuration (`ELECTION_SMS_MESSAGE_TEMPLATE`, `{code}`
 * placeholder): the wording belongs to the UX design, and hard-coding a sentence here would invent
 * interface text in the infrastructure layer.
 */

const DEFAULT_ENDPOINT = 'https://api.twilio.com';
const MESSAGES_API_PATH = '/2010-04-01/Accounts/';

function requireText(value, description) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`the release delivery adapter requires ${description}`);
  }
  return value;
}

/** Render the configured message template with the sign-in code. */
function renderMessage(messageTemplate, code) {
  return messageTemplate.split('{code}').join(code);
}

/**
 * @param {object} options
 * @param {{send: (request: object) => Promise<{status: number}>}} options.transport
 * @param {string} options.accountSid
 * @param {string} options.authToken
 * @param {string} options.fromNumber
 * @param {string} options.messageTemplate text with a `{code}` placeholder
 * @param {string} [options.endpoint]
 */
export function createReleaseDelivery({
  transport,
  accountSid,
  authToken,
  fromNumber,
  messageTemplate,
  endpoint = DEFAULT_ENDPOINT,
}) {
  if (transport === undefined || typeof transport.send !== 'function') {
    throw new Error('the release delivery adapter requires a transport with a send operation');
  }
  requireText(accountSid, 'an account identifier');
  requireText(authToken, 'an authentication token');
  requireText(fromNumber, 'a sending number');
  requireText(messageTemplate, 'a message template');
  if (!messageTemplate.includes('{code}')) {
    throw new Error('the message template must contain the {code} placeholder');
  }

  return Object.freeze({
    kind: 'release',
    /** The delivery mode this adapter represents; the sign-in-state read reports it. */
    route: 'release',
    async deliver({ phoneNumber, code }) {
      const request = {
        method: 'POST',
        url: `${endpoint}${MESSAGES_API_PATH}${encodeURIComponent(accountSid)}/Messages.json`,
        headers: {
          Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`, 'utf8').toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: new URLSearchParams({
          To: phoneNumber,
          From: fromNumber,
          Body: renderMessage(messageTemplate, code),
        }).toString(),
      };
      let response;
      try {
        response = await transport.send(request);
      } catch {
        // A transport failure is a delivery failure: it is reported, recorded and recoverable by a
        // re-issue (FR-27). The adapter reports the fact and a reason category; the application
        // decides what it means, and the reason is not stored (data model §3.7 keeps only
        // delivered/failed, so no failure reason becomes personal data).
        return { outcome: 'failed', route: 'release', reason: 'transport_error' };
      }
      const delivered =
        typeof response === 'object' &&
        response !== null &&
        typeof response.status === 'number' &&
        response.status >= 200 &&
        response.status < 300;
      return delivered
        ? { outcome: 'delivered', route: 'release' }
        : { outcome: 'failed', route: 'release', reason: 'provider_rejected' };
    },
  });
}

/**
 * The real transport: an HTTP request through the platform fetch. The release composition binds it;
 * the test composition binds a recording transport instead, so the offline contract check never
 * opens a connection (C-6).
 */
export function createHttpTransport({ fetchImplementation = globalThis.fetch } = {}) {
  return Object.freeze({
    kind: 'http',
    async send(request) {
      const response = await fetchImplementation(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.body,
      });
      return { status: response.status };
    },
  });
}

/**
 * The recording transport for the offline contract check: it records every request it is given and
 * returns a configured response. It opens no connection, which is what makes "no network egress
 * occurred" checkable rather than asserted.
 */
export function createRecordingTransport({ status = 201 } = {}) {
  const requests = [];
  return {
    kind: 'recording',
    requests,
    async send(request) {
      requests.push(request);
      return { status };
    },
  };
}
