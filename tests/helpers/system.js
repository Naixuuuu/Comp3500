/**
 * The test composition and its store, from `docs/09b-test-constraints.md` C-1 and C-10.
 *
 * Every test gets its own store file under a unique temporary directory (C-10 provides isolation as
 * a temporary file; the implementer's `docs/07-modules.md` §9.1 reports why an in-memory database
 * cannot serve both C-8's inspection and C-11's two concurrent transactions). The administrator
 * identity is provisioned through the documented out-of-band command (C-9), not written directly.
 *
 * The clock is a controllable binding (C-2): every operation samples it once, and the domain cannot
 * read a clock, so a test sets the instant the server will observe. The default delivery binding is
 * the simulated adapter, exactly as the development composition.
 */

import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { startSystem } from '../../src/server/src/composition/create-system.js';
import { createControllableClock } from '../../src/server/src/infrastructure/clock.js';
import { createSimulatedDelivery } from '../../src/server/src/infrastructure/delivery-simulated.js';
import { createNoopObserver } from '../../src/server/src/infrastructure/observer.js';
import { createSecureRandom } from '../../src/server/src/infrastructure/random.js';
import { Client } from './http.js';

/** The server package root: `src/server/`. */
export const SERVER_DIR = fileURLToPath(new URL('../../src/server/', import.meta.url));

/** A fixed, meaningful base instant: 1 December 2026, 12:00:00 UTC. */
export const BASE_INSTANT = Date.UTC(2026, 11, 1, 12, 0, 0);

export const ADMIN_SECRET = 'test-administrator-secret';

/**
 * Run the documented provisioning command against `storePath` (C-9). It is a child process on
 * purpose: the tests exercise the delivered setup act, not the store's write interface.
 */
export function provisionAdministrator(storePath, secret = ADMIN_SECRET) {
  const result = spawnSync(process.execPath, ['src/provision-administrator.js'], {
    cwd: SERVER_DIR,
    env: {
      ...process.env,
      ELECTION_STORE_PATH: storePath,
      ELECTION_ADMINISTRATOR_SECRET: secret,
    },
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    throw new Error(
      `provisioning failed (status ${result.status}): ${result.stderr || result.stdout}`,
    );
  }
  return result.stdout;
}

/**
 * Create the system for one test, with a fresh store.
 *
 * @param {object} [options]
 * @param {number} [options.clockStart] the initial instant of the controllable clock
 * @param {boolean} [options.provision] provision the administrator identity (default true)
 * @param {object} [options.delivery] a delivery binding; default simulated
 * @param {object} [options.observer] an observer binding; default no-op
 * @param {object} [options.randomSource] a random binding; default secure
 */
export async function createTestSystem({
  clockStart = BASE_INSTANT,
  provision = true,
  delivery,
  observer,
  randomSource,
  adminSecret = ADMIN_SECRET,
} = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'election-test-'));
  const storePath = join(directory, 'store.sqlite');
  if (provision) provisionAdministrator(storePath, adminSecret);

  const clock = createControllableClock(clockStart);
  const system = await startSystem({
    mode: 'test',
    store: { path: storePath },
    clock,
    randomSource: randomSource ?? createSecureRandom(),
    delivery: delivery ?? createSimulatedDelivery(),
    observer: observer ?? createNoopObserver(),
  });

  return {
    directory,
    storePath,
    system,
    clock,
    adminSecret,
    baseUrl: `http://127.0.0.1:${system.port}`,
    /** A new client with its own (empty) cookie jar. */
    client() {
      return new Client(this.baseUrl);
    },
    async stop() {
      await system.stop();
      rmSync(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
    },
  };
}

/**
 * Run `fn` against a fresh system and always stop it. A failing assertion still cleans up, so one
 * test cannot leave a listening socket or a store file behind for the next.
 */
export async function withSystem(options, fn) {
  const context = await createTestSystem(options);
  try {
    return await fn(context);
  } finally {
    await context.stop();
  }
}

/** Reject after `milliseconds` with `message`; used to turn a suspected hang into a failure. */
export function withTimeout(promise, milliseconds, message) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${milliseconds} ms: ${message}`)), milliseconds);
    timer.unref?.();
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
