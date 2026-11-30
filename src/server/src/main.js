/**
 * The runnable release command.
 *
 * `node src/main.js` starts the release composition and prints the binding report, which is the
 * documented configuration read of C-19. `node src/main.js --check-bindings` prints the same report
 * and exits without listening or opening the store — a check a round can record.
 *
 * The server is one process over one store (ADR-9). Stopping it cleanly (SIGINT/SIGTERM) closes the
 * listener; the store's commits are already durable, and starting the command again against the
 * same `ELECTION_STORE_PATH` preserves every record (FR-6, C-12).
 */

import { createReleaseSystem, describeReleaseBindings } from './composition/release.js';

const argumentsList = process.argv.slice(2);

if (argumentsList.includes('--check-bindings')) {
  console.log(JSON.stringify(describeReleaseBindings(process.env), null, 2));
  process.exit(0);
}

const system = createReleaseSystem(process.env);
await system.start();

console.log(`election server listening on http://${system.bindings.http.host}:${system.port}`);
console.log(`election server bindings: ${JSON.stringify(system.bindings)}`);

let stopping = false;
async function stop(signal) {
  if (stopping) return;
  stopping = true;
  console.log(`election server stopping (${signal})`);
  try {
    await system.stop();
    process.exit(0);
  } catch (error) {
    console.error('election server failed to stop cleanly', error);
    process.exit(1);
  }
}

process.on('SIGINT', () => void stop('SIGINT'));
process.on('SIGTERM', () => void stop('SIGTERM'));
