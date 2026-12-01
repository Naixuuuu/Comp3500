/**
 * `npm run provision-administrator` — the operator's one setup step (ADR-012).
 *
 * Reads only the store location and the administrator secret from the environment; prints the store
 * path, never the secret. Exits non-zero when the secret is absent or the store cannot be written.
 */

import { loadConfig } from './config.js';
import { provisionAdministrator } from './provision.js';

const secret = process.env.ELECTION_ADMINISTRATOR_SECRET;

if (typeof secret !== 'string' || secret.length === 0) {
  console.error('provision-administrator: set ELECTION_ADMINISTRATOR_SECRET to the administrator secret');
  process.exitCode = 1;
} else {
  try {
    const config = loadConfig();
    const result = provisionAdministrator({ storePath: config.storePath, secret, legacyCallingCode: config.legacyCallingCode });
    console.log(`provision-administrator: administrator identity written in ${result.storePath}`);
  } catch (error) {
    console.error(`provision-administrator: ${error.message}`);
    process.exitCode = 1;
  }
}
