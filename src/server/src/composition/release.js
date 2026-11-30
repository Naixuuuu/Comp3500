/**
 * The release composition.
 *
 * This factory is deliberately separate from `createSystem` and accepts no bindings: everything it
 * binds comes from the deployment configuration, and the only adapters it can produce are the
 * release ones — the system clock, the secure random source, the no-op observer and the delivery
 * adapter selected by `ELECTION_DELIVERY_ROUTE` (`simulated` until release, `release` at release).
 * A controllable clock, a failing delivery adapter or a pausing transaction observer cannot enter
 * this composition (C-19, C-20, ADR-12).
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
import { loadConfig } from './config.js';
import { createSystem } from './create-system.js';

/** The binding report of the release composition, derived from configuration only. */
export function describeReleaseBindings(environment = process.env) {
  const config = loadConfig(environment);
  return {
    mode: 'release',
    store: { path: config.storePath },
    http: { host: config.httpHost, port: config.httpPort },
    clock: 'system',
    randomSource: 'secure',
    delivery: config.deliveryRoute,
    observer: 'noop',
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
    clock: createSystemClock(),
    randomSource: createSecureRandom(),
    delivery,
    observer: createNoopObserver(),
  });
}
