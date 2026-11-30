/**
 * The composition root.
 *
 * This is the only module that sees every layer and every adapter (`docs/04-architecture.md` §2.1).
 * It binds the ports to the adapters and exposes the system the tests and the release command use.
 * It contains no business rule and no refusal decision: it wires, and nothing else.
 *
 * `createSystem` is the documented programmatic entry point of C-1. A binding configuration
 * supplies the store location, the port number and any of the clock, delivery, random-source and
 * transaction-observer bindings; the defaults are the release-shaped adapters (system clock,
 * simulated delivery, no-op observer). The returned object carries the bound adapters as handles,
 * reports which bindings are in force, and has the documented `start`/`stop` operations. Because
 * the release composition and the test composition come through this one entry point, the tests
 * cannot accidentally exercise a system shape the customer does not get.
 *
 * The release composition (`release.js`) is a separate factory that accepts no test binding. That is
 * the release-safety check of C-19: there is no argument through which a controllable clock, a
 * failing delivery adapter or a pausing observer can enter the release wiring.
 */

import { createAccountsOperations } from '../application/app-accounts.js';
import { createBallotingOperations } from '../application/app-balloting.js';
import { createCountOperations } from '../application/app-counts.js';
import { createFormOperations } from '../application/app-forms.js';
import { createIdentityOperations } from '../application/app-identity.js';
import { createSystemClock } from '../infrastructure/clock.js';
import { createSimulatedDelivery } from '../infrastructure/delivery-simulated.js';
import { createNoopObserver } from '../infrastructure/observer.js';
import { createSecureRandom } from '../infrastructure/random.js';
import { createStore } from '../infrastructure/store/database.js';
import { createRoutes } from '../web/routes.js';
import { createWebServer } from '../web/server.js';

/**
 * Build the system. It is not listening until `start()` is awaited; `startSystem` is the shorthand
 * that returns it running.
 *
 * @param {object} bindings
 * @param {{path: string}} bindings.store required: the store file (C-1, C-10, C-12)
 * @param {{host?: string, port?: number}} [bindings.http]
 * @param {object} [bindings.clock]
 * @param {object} [bindings.randomSource]
 * @param {object} [bindings.delivery]
 * @param {object} [bindings.observer]
 * @param {string} [bindings.mode] describes the composition in the binding report
 */
export function createSystem(bindings = {}) {
  if (bindings.store === undefined || typeof bindings.store.path !== 'string') {
    throw new Error('createSystem requires a store binding with a file path');
  }

  const store = createStore({ path: bindings.store.path });
  const clock = bindings.clock ?? createSystemClock();
  const randomSource = bindings.randomSource ?? createSecureRandom();
  const delivery = bindings.delivery ?? createSimulatedDelivery();
  const observer = bindings.observer ?? createNoopObserver();

  const operations = {
    identity: createIdentityOperations({ unitOfWork: store, randomSource, delivery }),
    accounts: createAccountsOperations({ unitOfWork: store, randomSource }),
    forms: createFormOperations({ unitOfWork: store, clock, randomSource, observer }),
    balloting: createBallotingOperations({ unitOfWork: store, clock, randomSource, observer }),
    counts: createCountOperations({ unitOfWork: store, clock }),
  };

  const httpHost = bindings.http?.host ?? '127.0.0.1';
  const httpPort = bindings.http?.port ?? 0;
  const web = createWebServer({
    routes: createRoutes(operations),
    host: httpHost,
    port: httpPort,
  });

  const reporting = {
    mode: bindings.mode ?? 'programmatic',
    store: { path: store.path },
    http: { host: httpHost, port: httpPort },
    clock: clock.kind,
    randomSource: randomSource.kind,
    delivery: delivery.kind,
    observer: observer.kind,
  };

  return {
    /** The binding report of C-19: which clock, delivery, random and observer bindings are in force. */
    bindings: Object.freeze(reporting),
    /** Handles to the bound adapters and the store, for a test composition (C-1). */
    handles: Object.freeze({ clock, randomSource, delivery, observer, store }),
    get port() {
      return web.port;
    },
    async start() {
      await web.start();
    },
    async stop() {
      await web.stop();
      store.close();
    },
  };
}

/** Compose and start: the documented entry point returns the running system (C-1). */
export async function startSystem(bindings = {}) {
  const system = createSystem(bindings);
  await system.start();
  return system;
}
