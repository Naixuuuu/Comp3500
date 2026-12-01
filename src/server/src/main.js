/**
 * `npm start` — build the system from the environment and serve it (the documented start command).
 *
 * The composition root starts the server; this entry adds nothing but the process lifecycle. It prints
 * the build version (VERSIONS.md: "which build am I looking at" must be answerable from the running
 * system), the address of the browser client and the API, and the release operating condition.
 *
 * The release run instructions must state the monotonic-clock operating condition of FR-22 (limitation
 * T-17, ADR-008 amendment): the design stores no closing fact, so a release whose clock moves
 * backwards can make a closed voting form return to the open phase.
 */

import { createSystem } from './composition/create-system.js';

let system;
try {
  system = createSystem();
} catch (error) {
  // A store that cannot be migrated is an operator-actionable refusal to start, not a crash: state the
  // reason plainly and exit non-zero. No record was partially changed (the migration rolls back).
  console.error(`election server cannot start: ${error.message}`);
  process.exit(1);
}

const address = await system.start();
const base = `http://${address.host}:${address.port}`;

console.log(`election server v${system.version} listening on ${base}`);
console.log(`browser client: ${base}/`);
console.log(`api: ${base}/api/voting-forms`);
console.log(`store: ${system.store.path}`);
console.log(`delivery: ${system.bindings.delivery}; views: ${system.bindings.views}`);
if (system.bindings.delivery === 'release') {
  console.log(
    'release condition: FR-22 holds while the release host clock is monotonic; a backwards clock ' +
      'adjustment can reopen a closed voting form (accepted limitation T-17, ADR-008 amendment).',
  );
}

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  try {
    await system.stop();
  } finally {
    process.exit(0);
  }
}

process.on('SIGINT', () => {
  void shutdown();
});
process.on('SIGTERM', () => {
  void shutdown();
});
