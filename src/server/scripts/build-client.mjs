/**
 * `npm start`'s prestart step: build the browser client (`src/client/`) into static files.
 *
 * The one-command property survives the framework change: `npm start` is still the only command a
 * person runs, and npm runs this build first. The client is a Vue 3 application bundled by Vite; the
 * output is static files served by the edge, so Express remains the only runtime dependency.
 *
 * A server-only copy (the recorded negative runs copy `src/server` without the client) has no client
 * source to build. That is not an error for the server: this step reports the absence and exits 0, and
 * the server starts with no client assets, exactly as it did before the client round. The delivered
 * tree always has the client source, so the delivered `npm start` always builds it.
 */

import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CLIENT_ROOT = resolve(SERVER_ROOT, '..', 'client');
const CLIENT_ENTRY = join(CLIENT_ROOT, 'index.html');
const CONFIG = join(SERVER_ROOT, 'scripts', 'vite.config.mjs');

// The client source, not this build script, is what a full tree has and a server-only copy lacks.
// The recorded negative runs copy `src/server` alone and must still start, so the absence of
// `src/client/index.html` is reported and the server continues with no client assets.
if (!existsSync(CLIENT_ENTRY)) {
  console.log(
    'build-client: no client source in this tree (a server-only copy); skipping the client build',
  );
  process.exit(0);
}

const requireFromServer = createRequire(join(SERVER_ROOT, 'package.json'));
let viteBin;
try {
  const vitePackageJson = requireFromServer.resolve('vite/package.json');
  const vitePackage = JSON.parse(requireFromServer('node:fs').readFileSync(vitePackageJson, 'utf8'));
  const binEntry = typeof vitePackage.bin === 'string' ? vitePackage.bin : vitePackage.bin?.vite;
  viteBin = join(dirname(vitePackageJson), binEntry ?? 'bin/vite.js');
} catch {
  console.error('build-client: Vite is not installed; run `npm install` first');
  process.exit(1);
}

const result = spawnSync(process.execPath, [viteBin, 'build', '--config', CONFIG], {
  cwd: CLIENT_ROOT,
  stdio: 'inherit',
  env: process.env,
});
process.exit(result.status ?? 1);
