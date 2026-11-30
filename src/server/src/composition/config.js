/**
 * Deployment configuration.
 *
 * Configuration comes from the environment, and the development defaults are visibly not
 * production: a store path under `data/`, a loopback host, and the simulated delivery route. No
 * secret has a default in source: the release delivery credentials and the administrator secret
 * have none, and the commands that need them fail with a message naming the missing variable.
 *
 * The release delivery route is `simulated` until release (FR-23, journal entry 005) and `release`
 * at release; the choice is the deployment's and is not reachable through the interface (ADR-4,
 * ADR-12, ES-6).
 */

import { fileURLToPath } from 'node:url';

const DEVELOPMENT_DEFAULTS = Object.freeze({
  storePath: 'data/election.sqlite',
  httpHost: '127.0.0.1',
  httpPort: 3000,
  deliveryRoute: 'simulated',
  smsEndpoint: 'https://api.twilio.com',
});

const DELIVERY_ROUTES = Object.freeze(['simulated', 'release']);

function requiredEnvironmentValue(environment, name) {
  const value = environment[name];
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`the environment variable ${name} is required for this configuration`);
  }
  return value;
}

function parsePort(text) {
  const value = Number(text);
  if (!Number.isInteger(value) || value < 0 || value > 65535) {
    throw new Error('ELECTION_HTTP_PORT must be an integer between 0 and 65535');
  }
  return value;
}

/**
 * The store location alone. Provisioning needs only this, so it does not require the delivery
 * configuration the running server needs.
 */
export function resolveStorePath(environment = process.env) {
  return environment.ELECTION_STORE_PATH ?? DEVELOPMENT_DEFAULTS.storePath;
}

/**
 * The directory the presentation layer serves the browser client from: `src/web/` in the delivered
 * repository. It is resolved from this module's URL rather than from the working directory, so the
 * one command works from any directory; `ELECTION_CLIENT_DIR` overrides it for a deployment that
 * places the client elsewhere.
 */
export function resolveClientDirectory(environment = process.env) {
  if (typeof environment.ELECTION_CLIENT_DIR === 'string' && environment.ELECTION_CLIENT_DIR.length > 0) {
    return environment.ELECTION_CLIENT_DIR;
  }
  // From `src/server/src/composition/config.js`, three levels up is `src/`, then `web/`.
  return fileURLToPath(new URL('../../../web/', import.meta.url));
}

/**
 * @param {Record<string, string|undefined>} [environment]
 * @returns {{storePath: string, httpHost: string, httpPort: number, deliveryRoute: string,
 *   sms: {accountSid: string, authToken: string, fromNumber: string, messageTemplate: string,
 *   endpoint: string}|null}}
 */
export function loadConfig(environment = process.env) {
  const storePath = resolveStorePath(environment);
  const httpHost = environment.ELECTION_HTTP_HOST ?? DEVELOPMENT_DEFAULTS.httpHost;
  const httpPort =
    environment.ELECTION_HTTP_PORT === undefined
      ? DEVELOPMENT_DEFAULTS.httpPort
      : parsePort(environment.ELECTION_HTTP_PORT);
  const deliveryRoute =
    environment.ELECTION_DELIVERY_ROUTE ?? DEVELOPMENT_DEFAULTS.deliveryRoute;
  if (!DELIVERY_ROUTES.includes(deliveryRoute)) {
    throw new Error('ELECTION_DELIVERY_ROUTE must be "simulated" or "release"');
  }

  let sms = null;
  if (deliveryRoute === 'release') {
    sms = {
      accountSid: requiredEnvironmentValue(environment, 'ELECTION_SMS_ACCOUNT_SID'),
      authToken: requiredEnvironmentValue(environment, 'ELECTION_SMS_AUTH_TOKEN'),
      fromNumber: requiredEnvironmentValue(environment, 'ELECTION_SMS_FROM'),
      // The message wording is the UX design's; it is configuration here, never a literal in the
      // infrastructure code, and `{code}` is where the sign-in code is substituted.
      messageTemplate: requiredEnvironmentValue(environment, 'ELECTION_SMS_MESSAGE_TEMPLATE'),
      endpoint: environment.ELECTION_SMS_ENDPOINT ?? DEVELOPMENT_DEFAULTS.smsEndpoint,
    };
  }

  return Object.freeze({ storePath, httpHost, httpPort, deliveryRoute, sms });
}
