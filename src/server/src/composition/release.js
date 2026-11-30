/**
 * The release composition.
 *
 * This factory is deliberately separate from `createSystem` and accepts no bindings: everything it
 * binds comes from the deployment configuration, and the only adapters it can produce are the
 * release ones — the system clock, the secure random source, the no-op observer, the real client
 * timer and the delivery adapter selected by `ELECTION_DELIVERY_ROUTE` (`simulated` until release,
 * `release` at release). A controllable clock, a failing delivery adapter, a pausing transaction
 * observer or a frozen client timer cannot enter this composition (C-19, C-20, ADR-12).
 *
 * The pending simulated sign-in code (ADR-14) follows the delivery route by construction: the
 * simulated adapter is the only adapter with a pending-code memory, so the release route has no
 * provider, no member and no value to expose. The binding report states which case is in force.
 *
 * `describeReleaseBindings` is the documented configuration read C-19 asks for: it reports what the
 * release composition would bind without opening a store or a socket. `node src/main.js
 * --check-bindings` prints it, which is a recorded command a round can cite.
 */

import { createSystemClock } from '../infrastructure/clock.js';
import { createHttpTransport, createReleaseDelivery } from '../infrastructure/delivery-release.js';
import { createSimulatedDelivery } from '../infrastructure/delivery-simulated.js';
import { createNoopObserver } from '../infrastructure/observer.js';
import { createSecureRandom } from '../infrastructure/random.js';
import { loadConfig, resolveClientDirectory } from './config.js';
import { createSystem } from './create-system.js';

/** The binding report of the release composition, derived from configuration only. */
export function describeReleaseBindings(environment = process.env) {
  const config = loadConfig(environment);
  return {
    mode: 'release',
    store: { path: config.storePath },
    http: { host: config.httpHost, port: config.httpPort },
    client: { directory: resolveClientDirectory(environment), timer: 'real' },
    clock: 'system',
    randomSource: 'secure',
    delivery: config.deliveryRoute,
    observer: 'noop',
    // ADR-14: the simulated route binds the pending-code member; the release route has none.
    pendingCode: config.deliveryRoute === 'release' ? 'none' : 'simulated',
  };
}

/** Compose the release system. It is not listening until `start()` is awaited. */
export function createReleaseSystem(environment = process.env) {
  const config = loadConfig(environment);

  const delivery =
    config.deliveryRoute === 'release'
      ? createReleaseDelivery({
          transport: createHttpTransport(),
          accountSid: config.sms.accountSid,
          authToken: config.sms.authToken,
          fromNumber: config.sms.fromNumber,
          messageTemplate: config.sms.messageTemplate,
          endpoint: config.sms.endpoint,
        })
      : createSimulatedDelivery();

  return createSystem({
    mode: 'release',
    store: { path: config.storePath },
    http: { host: config.httpHost, port: config.httpPort },
    client: { directory: resolveClientDirectory(environment) },
    clock: createSystemClock(),
    randomSource: createSecureRandom(),
    delivery,
    observer: createNoopObserver(),
  });
}
