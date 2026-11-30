/**
 * A real process stop/start (C-12).
 *
 * TST-6's criterion says "the system is stopped and started again". An in-process reconstruction of
 * the composition is a weaker claim, so this helper spawns the delivered `src/main.js` command,
 * speaks HTTP to it, stops it with SIGTERM and starts a new process against the same store file.
 *
 * The release command is used (not `createSystem`) because the restart arrangement is a process
 * operation, and because it exercises the delivered run path. The controlled clock cannot be
 * injected into the release command; the phase assertions in TST-6 use instants relative to the real
 * clock instead, and the boundary instants are covered by TST-15 … TST-22 with the controlled clock.
 */

import { spawn } from 'node:child_process';
import { createServer as createNetServer } from 'node:net';

import { Client } from './http.js';
import { SERVER_DIR, withTimeout } from './system.js';

export function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** Ask the operating system for a free loopback port. */
export async function freeLoopbackPort() {
  return new Promise((resolve, reject) => {
    const probe = createNetServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      const port = typeof address === 'object' && address !== null ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}

/**
 * Start the delivered release command and wait until it answers.
 *
 * @param {{storePath: string, port: number, environment?: Record<string,string>}} options
 * @returns {Promise<{baseUrl: string, child: import('node:child_process').ChildProcess,
 *   output: () => string, stop: () => Promise<void>}>}
 */
export async function startServerProcess({ storePath, port, environment = {} }) {
  const child = spawn(process.execPath, ['src/main.js'], {
    cwd: SERVER_DIR,
    env: {
      ...process.env,
      ELECTION_STORE_PATH: storePath,
      ELECTION_HTTP_HOST: '127.0.0.1',
      ELECTION_HTTP_PORT: String(port),
      ...environment,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let output = '';
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    output += chunk;
  });
  child.stderr.on('data', (chunk) => {
    output += chunk;
  });

  const baseUrl = `http://127.0.0.1:${port}`;

  const started = new Promise((resolve, reject) => {
    child.once('exit', (code) => reject(new Error(`the server exited before it was ready (${code}): ${output}`)));
    const poll = async () => {
      for (let attempt = 0; attempt < 200; attempt += 1) {
        if (output.includes('listening on')) return resolve();
        if (child.exitCode !== null) return reject(new Error(`the server exited early: ${output}`));
        await delay(25);
      }
      reject(new Error(`the server did not report that it was listening: ${output}`));
    };
    void poll();
  });
  await withTimeout(started, 15_000, 'the server process did not start');

  // Also wait until the interface answers: "listening" is printed after listen() resolves, but a
  // first request is the stronger readiness check.
  const client = new Client(baseUrl);
  let lastError;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      const response = await client.get('/api/forms');
      if (response.status === 200) {
        return {
          baseUrl,
          child,
          client,
          output: () => output,
          async stop() {
            if (child.exitCode !== null) return;
            const exited = new Promise((resolve) => child.once('exit', resolve));
            child.kill('SIGTERM');
            await withTimeout(exited, 10_000, 'the server process did not stop on SIGTERM');
          },
        };
      }
    } catch (error) {
      lastError = error;
    }
    await delay(25);
  }
  child.kill('SIGTERM');
  throw new Error(`the server process started but did not answer: ${lastError ?? output}`);
}
