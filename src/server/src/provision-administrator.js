/**
 * The out-of-band provisioning command for the one administrator identity.
 *
 * ADR-8 and C-9: the administrator identity is created by a setup act, not by an interface
 * operation and not by a route. This command is that act. It creates the store if it does not
 * exist, hashes the supplied secret with a fresh salt, and writes the singleton identity row. Run
 * it again with a new secret to re-provision (the only route to recovery, since account lifecycle
 * is out of scope and there is no in-system reset).
 *
 * The secret comes from `ELECTION_ADMINISTRATOR_SECRET` and has no default in source. The store
 * path is `ELECTION_STORE_PATH` (default: the development store path).
 *
 * Usage (from `src/server/`):
 *   ELECTION_ADMINISTRATOR_SECRET='...' node src/provision-administrator.js
 *   ELECTION_STORE_PATH='data/election.sqlite' ELECTION_ADMINISTRATOR_SECRET='...' \
 *     node src/provision-administrator.js
 */

import { createCredentialVerifier } from './infrastructure/credential-verifier.js';
import { createStore } from './infrastructure/store/database.js';
import { resolveStorePath } from './composition/config.js';

const secret = process.env.ELECTION_ADMINISTRATOR_SECRET;
if (typeof secret !== 'string' || secret.length === 0) {
  console.error(
    'election provisioning: ELECTION_ADMINISTRATOR_SECRET is required; no administrator secret is shipped.',
  );
  process.exit(2);
}

const storePath = resolveStorePath(process.env);
const store = createStore({ path: storePath });
const verifier = createCredentialVerifier(secret);
await store.write((transaction) => {
  transaction.administratorIdentity.provision(verifier);
});
store.close();

console.log(`election provisioning: administrator identity written to ${storePath}`);
