/**
 * `npm start` — build the system from the environment and serve it (the documented start command).
 *
 * The composition root starts the server; this entry adds nothing but the process lifecycle. The
 * release run instructions must state the monotonic-clock operating condition of FR-22 (limitation
 * T-17, ADR-008 amendment): the design stores no closing fact, so a release whose clock moves
 * backwards can make a closed voting form return to the open phase.
 */

import { createSystem } from './composition/create-system.js';

const system = createSystem();
const address = await system.start();

console.log(`election server listening on http://${address.host}:${address.port}`);
console.log(`store: ${system.store.path}`);
console.log(`delivery: ${system.bindings.delivery}; views: ${system.bindings.views}`);
if (system.bindings.delivery === 'release') {
  console.log(
    'release condition: FR-22 holds while the release host clock is monotonic; a backwards clock ' +
      'adjustment can reopen a closed voting form (accepted limitation T-17, ADR-008 amendment).',
  );
}

let stopping = false;
async function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  try {
    await system.stop();
  } finally {
    process.exit(0);
  }
  void signal;
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});
