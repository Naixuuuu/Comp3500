/**
 * The composition root: builds every part, chooses the release or test binding, distributes the
 * refusal capability and starts the server. It is not a request path (`docs/04-architecture.md` §2.1);
 * no operation is decided here.
 *
 * The root is the only place that imports adapter implementations and the only place that decides
 * which adapter is bound — the release clock and simulated/release delivery are chosen here, and a
 * test composition substitutes a controllable clock or the deterministic-failure delivery through the
 * same bindings argument. That is what ADR-009 means by "the arrangements are composition bindings":
 * no test control is reachable through the delivered interface.
 *
 * The root does not import Express (ADR-005): it calls the edge's `createApp` factory and then
 * `app.listen`, which the edge's application object provides.
 */

import { createSystemClock } from '../adapters/clock.js';
import { verifyCredential } from '../adapters/credential-verifier.js';
import { createHttpTransport, createReleaseDelivery, createSimulatedDelivery } from '../adapters/delivery.js';
import { createRandomSource } from '../adapters/random.js';
import { createIdentityService } from '../identity/identity.js';
import { createRefusalCapability } from '../model/domain/refusals.js';
import { createStore } from '../model/persistence/database.js';
import { DELIVERY_MODE } from '../ports/ports.js';
import { createAccountService } from '../services/accounts.js';
import { createBallotService } from '../services/balloting.js';
import { createCountService } from '../services/counts.js';
import { createFormService } from '../services/forms.js';
import { createReleaseViews, createSimulatedViews } from '../views/views.js';
import { createApp } from '../web/create-app.js';
import { createClientAssets } from '../web/client-assets.js';
import { loadConfig } from './config.js';
import { readServerVersion } from './version.js';

function deliveryForConfig(config) {
  if (config.deliveryMode === DELIVERY_MODE.RELEASE) {
    return createReleaseDelivery({
      transport: createHttpTransport(),
      ...config.release,
    });
  }
  return createSimulatedDelivery();
}

/**
 * Build one system. All bindings are optional: a test passes the clock, random source or delivery
 * adapter it needs and nothing else changes; the release run passes nothing and the environment
 * selects the release adapters.
 *
 * @param {{config?: object, store?: object, clock?: object, random?: object, delivery?: object,
 *          verifyCredential?: Function}} bindings
 */
export function createSystem(bindings = {}) {
  const config = bindings.config ?? loadConfig();
  const ownsStore = bindings.store === undefined;
  const store = bindings.store ?? createStore({ path: config.storePath, legacyCallingCode: config.legacyCallingCode });
  const clock = bindings.clock ?? createSystemClock();
  const random = bindings.random ?? createRandomSource();
  const delivery = bindings.delivery ?? deliveryForConfig(config);
  const credentialVerification = bindings.verifyCredential ?? verifyCredential;

  // One mint/verify pair: the mint is injected into the identity part and the application services,
  // the verify-only function is given to the edge. Neither the token nor the mint reaches the edge.
  const capability = createRefusalCapability();

  const identity = createIdentityService({
    store,
    random,
    delivery,
    mint: capability.mint,
    verifyCredential: credentialVerification,
  });
  const operations = {
    identity,
    forms: createFormService({ store, clock, identity, mint: capability.mint, random }),
    balloting: createBallotService({ store, clock, identity, mint: capability.mint, random }),
    counts: createCountService({ store, clock, identity, mint: capability.mint }),
    accounts: createAccountService({ store, identity, mint: capability.mint, random }),
  };
  const views =
    delivery.mode === DELIVERY_MODE.RELEASE ? createReleaseViews() : createSimulatedViews();
  const version = readServerVersion();
  const edge = createApp({
    operations,
    views,
    verifyRefusal: capability.verify,
    // The browser client's static assets are transport-level delivery, not an operation; the edge's
    // terminal emitter writes them. The version substituted into the served document is the same
    // number this process prints at start-up (VERSIONS.md).
    clientAssets: createClientAssets({ version }),
  });

  let server;
  let closed = false;

  async function start({ host = config.httpHost, port = config.httpPort } = {}) {
    if (server !== undefined) throw new Error('the system is already started');
    server = edge.app.listen(port, host);
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const address = server.address();
    return { host: address.address, port: address.port };
  }

  async function stop() {
    if (closed) return;
    closed = true;
    if (server !== undefined) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error === undefined ? resolve() : reject(error)));
      });
      server = undefined;
    }
    if (ownsStore) store.close();
  }

  return {
    app: edge.app,
    manifest: edge.manifest,
    catalogue: edge.catalogue,
    client: edge.client,
    version,
    operations,
    store,
    config,
    bindings: Object.freeze({
      clock: clock.kind,
      random: random.kind,
      delivery: delivery.mode,
      views: delivery.mode === DELIVERY_MODE.RELEASE ? 'release' : 'simulated',
      refusal: 'mint-injected-into-rule-parts',
    }),
    start,
    stop,
  };
}
