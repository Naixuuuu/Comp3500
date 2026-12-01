/**
 * The out-of-band administrator provisioning step (ADR-012; FR-8).
 *
 * It is not an interface operation, not a route and not a screen: the operator runs it once when the
 * system is installed, with the chosen secret in the environment. It writes the salted verifier of
 * that secret into the one administrator identity row; the plaintext secret is never stored and never
 * printed. Re-running it replaces the verifier (the row is a fixed singleton key).
 */

import { createCredentialVerifier } from '../adapters/credential-verifier.js';
import { createStore } from '../model/persistence/database.js';

/**
 * @param {{storePath: string, secret: string, store?: object}} options
 * @returns {{storePath: string, administratorKey: string}}
 */
export function provisionAdministrator({ storePath, secret, store, legacyCallingCode }) {
  if (typeof secret !== 'string' || secret.length === 0) {
    throw new Error('the administrator secret must be a non-empty string');
  }
  const ownsStore = store === undefined;
  const target = store ?? createStore({ path: storePath, legacyCallingCode });
  try {
    const verifier = createCredentialVerifier(secret);
    target.runTransaction((transaction) => transaction.signIn.provisionAdministrator(verifier));
    return { storePath: target.path, administratorKey: 'administrator' };
  } finally {
    if (ownsStore) target.close();
  }
}
