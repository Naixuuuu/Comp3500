/**
 * The composition root.
 *
 * This is the only module that sees every layer and every adapter (`docs/04-architecture.md` §2.1).
 * It binds the ports to the adapters and exposes the system the browser-evidence scripts, the tests
 * and the release command use. It contains no business rule and no refusal decision: it wires, and
 * nothing else.
 *
 * `createSystem` is the documented programmatic entry point of C-1. A binding configuration supplies
 * the store location, the port number, the static client directory, the client timer binding and
 * any of the clock, delivery, random-source and transaction-observer bindings; the defaults are the
 * release-shaped adapters (system clock, simulated delivery, no-op observer, real client timer). The
 * returned object carries the bound adapters as handles, reports which bindings are in force, and
 * has the documented `start`/`stop` operations. Because the release composition and the test
 * composition come through this one entry point, the tests cannot accidentally exercise a system
 * shape the customer does not get.
 *
 * Two bindings are derived rather than passed, so a caller cannot forget them:
 *
 * - **the pending-code provider (ADR-14)** is created from the bound delivery adapter and exists
 *   only when that adapter is the simulated one (directly or as a failing adapter's delegate). The
 *   sign-in-state response shape is then the simulated shape; otherwise it is the release shape,
 *   which has no `pending_code` member. The release delivery adapter has no pending-code memory, so
 *   the release route cannot produce one by construction.
 * - **the client timer binding (C-13 item 5)** is served to the browser in `/assets/boot.js` as a
 *   composition binding. The release composition uses the real monotonic timer; a test composition
 *   may freeze the client timer at a chosen elapsed value so a browser script can observe the
 *   countdown at the render instant without racing a running timer.
 */

import { createAccountsOperations } from '../application/app-accounts.js';
import { createBallotingOperations } from '../application/app-balloting.js';
import { createCountOperations } from '../application/app-counts.js';
import { createFormOperations } from '../application/app-forms.js';
import { createIdentityOperations } from '../application/app-identity.js';
import { createSystemClock } from '../infrastructure/clock.js';
import { createSimulatedDelivery } from '../infrastructure/delivery-simulated.js';
import { createNoopObserver } from '../infrastructure/observer.js';
import { createSimulatedPendingCodeProvider } from '../infrastructure/pending-code-simulated.js';
import { createSecureRandom } from '../infrastructure/random.js';
import { createStore } from '../infrastructure/store/database.js';
import { createRoutes } from '../web/routes.js';
import { createWebServer } from '../web/server.js';
import {
  createReleaseSignInStateSerializer,
  createSimulatedSignInStateSerializer,
} from '../web/sign-in-state.js';
import { resolveClientDirectory } from './config.js';

const REAL_TIMER = Object.freeze({ mode: 'real' });

function clientBootFor(timerBinding) {
  const timer = timerBinding ?? REAL_TIMER;
  if (timer.mode === 'real') return { timer: { mode: 'real' } };
  if (timer.mode === 'frozen') {
    if (!Number.isFinite(timer.nowMs)) {
      throw new Error('a frozen client timer binding requires a numeric nowMs value');
    }
    return { timer: { mode: 'frozen', nowMs: timer.nowMs } };
  }
  throw new Error('the client timer binding must be "real" or a frozen { mode: "frozen", nowMs }');
}

/**
 * Build the system. It is not listening until `start()` is awaited; `startSystem` is the shorthand
 * that returns it running.
 *
 * @param {object} bindings
 * @param {{path: string}} bindings.store required: the store file (C-1, C-10, C-12)
 * @param {{host?: string, port?: number}} [bindings.http]
 * @param {{directory?: string, timer?: {mode: 'real'|'frozen', nowMs?: number}}} [bindings.client]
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
  const clientDirectory = bindings.client?.directory ?? resolveClientDirectory();

  // ADR-14: the pending-code provider exists exactly when the simulated delivery route is bound.
  const pendingCodeProvider = createSimulatedPendingCodeProvider(delivery);
  const signInStateSerializer =
    pendingCodeProvider === undefined
      ? createReleaseSignInStateSerializer()
      : createSimulatedSignInStateSerializer();

  const operations = {
    identity: createIdentityOperations({ unitOfWork: store, randomSource, delivery, pendingCodeProvider }),
    accounts: createAccountsOperations({ unitOfWork: store, randomSource }),
    forms: createFormOperations({ unitOfWork: store, clock, randomSource, observer }),
    balloting: createBallotingOperations({ unitOfWork: store, clock, randomSource, observer }),
    counts: createCountOperations({ unitOfWork: store, clock }),
  };

  const httpHost = bindings.http?.host ?? '127.0.0.1';
  const httpPort = bindings.http?.port ?? 0;
  const clientBoot = clientBootFor(bindings.client?.timer);
  const web = createWebServer({
    routes: createRoutes(operations, { signInState: signInStateSerializer }),
    host: httpHost,
    port: httpPort,
    clientDirectory,
    clientBoot,
  });

  const reporting = {
    mode: bindings.mode ?? 'programmatic',
    store: { path: store.path },
    http: { host: httpHost, port: httpPort },
    client: { directory: clientDirectory, timer: clientBoot.timer.mode },
    clock: clock.kind,
    randomSource: randomSource.kind,
    delivery: delivery.kind,
    observer: observer.kind,
    pendingCode: pendingCodeProvider === undefined ? 'none' : 'simulated',
  };

  return {
    /** The binding report of C-19: which clock, delivery, random and observer bindings are in force. */
    bindings: Object.freeze(reporting),
    /** Handles to the bound adapters and the store, for a test composition (C-1). */
    handles: Object.freeze({
      clock,
      randomSource,
      delivery,
      observer,
      store,
      pendingCodeProvider: pendingCodeProvider ?? null,
    }),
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
