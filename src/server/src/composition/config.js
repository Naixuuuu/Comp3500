/**
 * The composition root's configuration: everything comes from the environment, with development
 * defaults that are obviously not for production (`data/` store, loopback host, simulated delivery).
 *
 * No secret, key or credential is in source. The release composition needs the text-message service's
 * account settings and the message text; their absence is a configuration failure at start, not a
 * silent fallback to the simulated route (FR-26: release delivery is real delivery).
 */

import { DELIVERY_MODE } from '../ports/ports.js';

/** Development defaults: a local file store, loopback only, simulated delivery. */
export const DEVELOPMENT_DEFAULTS = Object.freeze({
  storePath: 'data/election.sqlite',
  httpHost: '127.0.0.1',
  httpPort: 3000,
  deliveryMode: DELIVERY_MODE.SIMULATED,
});

const RELEASE_REQUIRED_VARIABLES = Object.freeze([
  'ELECTION_SMS_ACCOUNT_SID',
  'ELECTION_SMS_AUTH_TOKEN',
  'ELECTION_SMS_FROM',
  'ELECTION_SMS_MESSAGE_TEMPLATE',
]);

function optionalText(environment, name) {
  const value = environment[name];
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

function parsePort(environment) {
  const text = optionalText(environment, 'ELECTION_PORT');
  if (text === undefined) return DEVELOPMENT_DEFAULTS.httpPort;
  if (!/^\d+$/.test(text)) {
    throw new Error('ELECTION_PORT must be an integer TCP port');
  }
  const port = Number(text);
  if (!Number.isSafeInteger(port) || port < 0 || port > 65535) {
    throw new Error('ELECTION_PORT must be an integer between 0 and 65535');
  }
  return port;
}

function parseLegacyCallingCode(environment) {
  const text = optionalText(environment, 'ELECTION_LEGACY_CALLING_CODE');
  if (text === undefined) return undefined;
  if (!/^\d{1,3}$/.test(text)) {
    throw new Error('ELECTION_LEGACY_CALLING_CODE must be 1-3 digits without a leading +');
  }
  return text;
}

/**
 * @param {Record<string, string|undefined>} environment
 * @returns {{storePath: string, httpHost: string, httpPort: number, deliveryMode: string,
 *            legacyCallingCode?: string,
 *            release?: {accountSid: string, authToken: string, fromNumber: string,
 *                       messageTemplate: string, endpoint: string}}}
 */
export function loadConfig(environment = process.env) {
  const deliveryMode = optionalText(environment, 'ELECTION_DELIVERY_MODE') ?? DEVELOPMENT_DEFAULTS.deliveryMode;
  if (deliveryMode !== DELIVERY_MODE.SIMULATED && deliveryMode !== DELIVERY_MODE.RELEASE) {
    throw new Error(`ELECTION_DELIVERY_MODE must be 'simulated' or 'release', not '${deliveryMode}'`);
  }
  const legacyCallingCode = parseLegacyCallingCode(environment);
  const config = {
    storePath: optionalText(environment, 'ELECTION_STORE_PATH') ?? DEVELOPMENT_DEFAULTS.storePath,
    httpHost: optionalText(environment, 'ELECTION_HOST') ?? DEVELOPMENT_DEFAULTS.httpHost,
    httpPort: parsePort(environment),
    deliveryMode,
    // Required only when a pre-selector store still holds a free-text national number; the migration
    // uses it and aborts the start if a legacy national number needs it and it is absent.
    ...(legacyCallingCode === undefined ? {} : { legacyCallingCode }),
  };

  if (deliveryMode === DELIVERY_MODE.RELEASE) {
    const missing = RELEASE_REQUIRED_VARIABLES.filter((name) => optionalText(environment, name) === undefined);
    if (missing.length > 0) {
      throw new Error(`the release composition needs the text-message settings: ${missing.join(', ')}`);
    }
    config.release = {
      accountSid: optionalText(environment, 'ELECTION_SMS_ACCOUNT_SID'),
      authToken: optionalText(environment, 'ELECTION_SMS_AUTH_TOKEN'),
      fromNumber: optionalText(environment, 'ELECTION_SMS_FROM'),
      messageTemplate: optionalText(environment, 'ELECTION_SMS_MESSAGE_TEMPLATE'),
      endpoint: optionalText(environment, 'ELECTION_SMS_ENDPOINT') ?? 'https://api.twilio.com',
    };
  }

  return Object.freeze(config);
}
