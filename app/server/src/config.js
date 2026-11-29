import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const PORT = Number(process.env.PORT || 3000);
export const DB_PATH = process.env.DB_PATH || path.join(here, '..', 'data', 'vote.db');

/**
 * The key used for ballot encryption and for the per-form voter hash.
 *
 * Never a source-code secret in a real deployment; the fallback exists so the project runs
 * out of the box and is deliberately obvious.
 */
export const APP_KEY = Buffer.from(
  process.env.APP_KEY_HEX ||
    crypto.createHash('sha256').update('dev-only-do-not-use-in-production').digest('hex'),
  'hex'
);

export const SESSION_TTL_MS = 30 * 60 * 1000;
export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export const WEB_DIR = path.join(here, '..', '..', 'web', 'dist');

/**
 * SMS transport selection.
 *
 *   mock     (default) — messages are captured in memory; tests use this, nothing leaves the host
 *   textbelt_test       — real HTTP call to Textbelt with the `_test` suffix: the provider
 *                         validates the request and refuses to spend credit
 *   textbelt            — real delivery; only for release
 *
 * Textbelt documents the `_test` suffix explicitly: "If you want to validate your key without
 * actually using your text quota, append `_test` to your key."
 * https://textbelt.com/  (see "Testing your key")
 */
export const SMS_MODE = process.env.SMS_MODE || 'mock';
export const SMS_API_KEY = process.env.SMS_API_KEY || 'textbelt';
export const SMS_ENDPOINT = process.env.SMS_ENDPOINT || 'https://textbelt.com/text';
