/**
 * TST-37 — the platform conformance check for C-3 / CR-14 (`docs/04-architecture.md` §4.2).
 *
 * It asserts against the delivered tree and the running system, not against a claim:
 *
 *   1. the documented start command (`docs/08-api.md` §1.1: `npm start`) runs and the process answers
 *      a real HTTP request on Node.js — the runtime version is read from the running process;
 *   2. Express is a declared runtime dependency in `src/server/package.json` and is resolvable from
 *      the installed tree, at a version satisfying the declaration;
 *   3. every documented operation in `docs/08-api.md` §3 is registered on exactly one Express route
 *      and is answered through the running Express application — with exact set equality in both
 *      directions: a documented operation with no route fails, and a route with no documented
 *      operation fails;
 *   4. no hand-rolled dispatcher exists beneath Express — the edge has the only Express import, routes
 *      are registered through the binder, and no other module matches paths or creates a second HTTP
 *      server.
 *
 * Falsifiability: in a copy of the tree with one operation's route registration removed, assertions 3
 * and 4 fail (the operation is not matched to a route and is not answered). The recorded output is
 * committed by `tests/checks/record-negative-runs.mjs`; the delivered `src/` is never edited.
 *
 * The checked server root is `src/server` by default and can be pointed at a copied tree with
 * `ELECTION_CHECK_SERVER_ROOT` for the negative runs. The operation list is always read from the
 * repository's `docs/08-api.md`, which is the register the build must match.
 */

import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';

import {
  parseDocumentedOperations,
  parseRefusalStatuses,
  parseSuccessStatuses,
  readApiReference,
} from './api-reference.mjs';
import { REPOSITORY_ROOT } from './support.mjs';

const SERVER_ROOT = process.env.ELECTION_CHECK_SERVER_ROOT
  ? resolve(process.env.ELECTION_CHECK_SERVER_ROOT)
  : join(REPOSITORY_ROOT, 'src', 'server');

const LISTENING = /listening on (http:\/\/[^\s]+)/;
const READY_TIMEOUT_MS = 30_000;
const STOP_TIMEOUT_MS = 15_000;

// ---------------------------------------------------------------------------------------------
// Package and runtime checks
// ---------------------------------------------------------------------------------------------

function readPackageJson() {
  const path = join(SERVER_ROOT, 'package.json');
  return { path, packageJson: JSON.parse(readFileSync(path, 'utf8')) };
}

/** Minimal version-satisfaction for the declared range forms a package.json may use. */
function versionSatisfies(declared, installed) {
  const version = installed.replace(/^v/, '');
  const declaredText = String(declared).trim();
  const exact = /^\d+\.\d+\.\d+/.exec(declaredText);
  if (exact !== null) return version === exact[0];
  const [installedMajor, installedMinor, installedPatch] = version.split('.').map(Number);
  const caret = /^\^(\d+)\.(\d+)\.(\d+)/.exec(declaredText);
  if (caret !== null) {
    const [major, minor, patch] = [Number(caret[1]), Number(caret[2]), Number(caret[3])];
    if (major !== 0 || minor !== 0) return installedMajor === major && installedMinor >= minor;
    return installedMajor === 0 && installedMinor === minor && installedPatch >= patch;
  }
  const tilde = /^~(\d+)\.(\d+)\.(\d+)/.exec(declaredText);
  if (tilde !== null) {
    return installedMajor === Number(tilde[1]) && installedMinor === Number(tilde[2]) && installedPatch >= Number(tilde[3]);
  }
  return false;
}

function installedExpressVersion() {
  const requireFromServer = createRequire(join(SERVER_ROOT, 'package.json'));
  const expressPackage = requireFromServer('express/package.json');
  return { version: expressPackage.version, resolved: requireFromServer.resolve('express') };
}

// ---------------------------------------------------------------------------------------------
// Route registration through the delivered Express application factory
// ---------------------------------------------------------------------------------------------

async function buildProbeApp() {
  const createAppModule = await import(pathToFileURL(join(SERVER_ROOT, 'src', 'web', 'create-app.js')).href);
  const catalogueModule = await import(pathToFileURL(join(SERVER_ROOT, 'src', 'web', 'catalogue.js')).href);
  const catalogue = catalogueModule.OPERATION_CATALOGUE;

  const operations = {};
  for (const descriptor of catalogue) {
    operations[descriptor.invoke.part] ??= {};
    operations[descriptor.invoke.part][descriptor.invoke.action] = async () => ({
      kind: 'success',
      operation: descriptor.operation,
      view: {},
    });
  }
  const { app, manifest, catalogue: returnedCatalogue } = createAppModule.createApp({
    operations,
    views: { render: () => ({ status: 200, body: {} }) },
    verifyRefusal: () => true,
  });

  const liveRoutes = [];
  for (const layer of app.router?.stack ?? []) {
    if (layer.route === undefined) continue;
    const methods = Object.keys(layer.route.methods ?? {});
    for (const method of methods) liveRoutes.push({ method: method.toUpperCase(), path: layer.route.path });
  }
  return { app, manifest, catalogue, liveRoutes };
}

/** Normalise a route to `METHOD path` for exact comparison; Express prints params the same way. */
function routeKey(route) {
  return `${route.method.toUpperCase()} ${route.path}`;
}

function routeSet(entries) {
  const map = new Map();
  for (const entry of entries) {
    const key = routeKey(entry);
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return map;
}

function compareRouteSets(leftName, left, rightName, right) {
  const leftMap = routeSet(left);
  const rightMap = routeSet(right);
  const problems = [];
  for (const key of new Set([...leftMap.keys(), ...rightMap.keys()])) {
    const leftCount = leftMap.get(key) ?? 0;
    const rightCount = rightMap.get(key) ?? 0;
    if (leftCount !== rightCount) {
      problems.push(`${key}: ${leftName}=${leftCount}, ${rightName}=${rightCount}`);
    }
    if (leftCount > 1) problems.push(`${key}: registered ${leftCount} times in ${leftName}`);
  }
  return problems;
}

// ---------------------------------------------------------------------------------------------
// The documented start command, as an operator runs it
// ---------------------------------------------------------------------------------------------

function stopProcessTree(child) {
  return new Promise((resolveStop) => {
    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      resolveStop();
    };
    child.once('exit', () => setTimeout(settle, 400));
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { encoding: 'utf8' });
      setTimeout(settle, 4000);
    } else {
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch {
        child.kill('SIGTERM');
      }
      setTimeout(settle, 4000);
    }
  });
}

/**
 * Start the system with the command `docs/08-api.md` §1.1 documents: `npm start` from `src/server/`.
 * The temporary store is fresh; the ephemeral port is printed by the process and read back.
 */
async function startDocumentedServer() {
  const directory = mkdtempSync(join(tmpdir(), 'tst37-start-'));
  const storePath = join(directory, 'store.sqlite');
  const isWindows = process.platform === 'win32';
  const child = isWindows
    ? spawn('cmd.exe', ['/d', '/s', '/c', 'npm start'], {
        cwd: SERVER_ROOT,
        env: { ...process.env, ELECTION_STORE_PATH: storePath, ELECTION_PORT: '0', ELECTION_HOST: '127.0.0.1', ELECTION_DELIVERY_MODE: 'simulated' },
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    : spawn('npm', ['start'], {
        cwd: SERVER_ROOT,
        env: { ...process.env, ELECTION_STORE_PATH: storePath, ELECTION_PORT: '0', ELECTION_HOST: '127.0.0.1', ELECTION_DELIVERY_MODE: 'simulated' },
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: true,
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

  const started = Date.now();
  let baseUrl;
  while (Date.now() - started < READY_TIMEOUT_MS) {
    const match = LISTENING.exec(output);
    if (match !== null) {
      baseUrl = match[1];
      break;
    }
    if (child.exitCode !== null) break;
    await new Promise((resolveWait) => setTimeout(resolveWait, 100));
  }
  if (baseUrl === undefined) {
    await stopProcessTree(child);
    rmSync(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    throw new Error(`the documented start command did not report a listening address within ${READY_TIMEOUT_MS} ms. Output:\n${output}`);
  }
  return {
    baseUrl,
    output,
    async stop() {
      await stopProcessTree(child);
      await new Promise((resolveWait) => setTimeout(resolveWait, 300));
      rmSync(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    },
  };
}

/** The minimal request that lets each documented operation answer without a session or a fixture. */
function documentedProbeRequest(operation) {
  const randomRef = '0123456789abcdef0123456789abcdef';
  const path = operation.path.replace(':form_ref', randomRef);
  switch (operation.number) {
    case 1:
      return { method: operation.method, path, body: { secret: 'not-the-provisioned-secret' } };
    case 2:
      return { method: operation.method, path, body: { calling_code: '852', national_number: '00000000' } };
    case 3:
      return { method: operation.method, path, body: { code: '000000' } };
    case 4:
      return { method: operation.method, path, body: { calling_code: '852', national_number: '00000000' } };
    case 5:
    case 6:
    case 7:
    case 8:
      return { method: operation.method, path };
    case 9:
      return {
        method: operation.method,
        path,
        body: {
          name: 'platform check form',
          opens_at: '2026-12-01T00:00:00.000Z',
          closes_at: '2026-12-01T01:00:00.000Z',
        },
      };
    case 10:
      return { method: operation.method, path, body: { options: [] } };
    case 11:
      return { method: operation.method, path, body: { closes_at: '2026-12-01T01:00:00.000Z' } };
    case 12:
      return { method: operation.method, path };
    case 13:
      return { method: operation.method, path, body: { option_refs: [] } };
    case 14:
      return {
        method: operation.method,
        path,
        body: { name: 'platform check voter', calling_code: '852', national_number: '55550001' },
      };
    // Operations 15 and 16 are administrator-only: anonymous requests must reach the ordered
    // not_administrator refusal, not an unmatched route. 15 is a GET with no body; 16 is a PUT.
    case 15:
      return { method: operation.method, path };
    case 16:
      return { method: operation.method, path, body: { mode: 'simulated' } };
    // Operation 17 is sign out: no entitlement decision, so an anonymous request is a successful
    // no-op rather than a refusal. It must still be answered by the running application.
    case 17:
      return { method: operation.method, path, body: {} };
    // Operation 18 reads the session. It refuses nobody: an anonymous caller is answered
    // {signed_in:false}, which is a successful answer rather than a refusal.
    case 18:
      return { method: operation.method, path };
    // Operation 19 starts a registration. A fresh number is a success; the probe only has to prove
    // the route is answered by the running application.
    case 19:
      return {
        method: operation.method,
        path,
        body: { name: 'platform check registration', calling_code: '852', national_number: '55551234' },
      };
    default:
      throw new Error(`no probe request defined for operation ${operation.number}`);
  }
}

async function request(baseUrl, operation) {
  let probe = documentedProbeRequest(operation);
  // CR-D30: operation 14 completes a registration started by operation 19, so a probe that sends a
  // name and a phone number is correctly rejected as an input error and would prove nothing. The probe
  // runs the real two-step flow instead, with a number chosen to be free.
  if (operation.number === 14) {
    const started = await fetch(`${baseUrl}/api/registration/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'platform check registration',
        calling_code: '852',
        national_number: `5555${String(Date.now()).slice(-4)}`,
      }),
    });
    const startedBody = await started.json();
    probe = {
      method: operation.method,
      path: probe.path,
      body: { registration_ref: startedBody.registration_ref, code: startedBody.sign_in_code },
    };
  }
  const response = await fetch(`${baseUrl}${probe.path}`, {
    method: probe.method,
    headers: probe.body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: probe.body === undefined ? undefined : JSON.stringify(probe.body),
  });
  const text = await response.text();
  let body;
  try {
    body = text.length === 0 ? undefined : JSON.parse(text);
  } catch {
    body = undefined;
  }
  return { status: response.status, body, text };
}

/** Is this response an answer by the documented operation (success or one of its refusals)? */
function answered(operation, response, successStatus, refusalStatuses) {
  if (response.status === successStatus) return { answered: true, kind: 'success' };
  const code = response.body?.refusal;
  if (typeof code === 'string' && operation.refusals.includes(code) && refusalStatuses.get(code) === response.status) {
    return { answered: true, kind: `refusal:${code}` };
  }
  return { answered: false, detail: `status ${response.status} body ${response.text}` };
}

// ---------------------------------------------------------------------------------------------
// Static anti-dispatcher checks on the delivered source tree
// ---------------------------------------------------------------------------------------------

function walkSource(root, directory = root, files = []) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === 'node_modules') continue;
    const full = join(directory, entry.name);
    if (entry.isDirectory()) walkSource(root, full, files);
    else if (entry.name.endsWith('.js')) files.push(full);
  }
  return files;
}

test('TST-37: the platform evidence for C-3 (Node.js + Express, every operation on Express)', async () => {
  const apiReference = readApiReference();
  const operations = parseDocumentedOperations(apiReference);
  const refusalStatuses = parseRefusalStatuses(apiReference);
  const successStatuses = parseSuccessStatuses(apiReference, operations);

  // (1) Node.js runtime and the dependency declaration.
  const { packageJson } = readPackageJson();
  assert.ok(typeof packageJson.scripts?.start === 'string', 'package.json must document a start command');
  assert.match(packageJson.scripts.start, /\bnode\b/, 'the documented start command must run the system on Node.js');
  const engineRange = packageJson.engines?.node;
  assert.ok(typeof engineRange === 'string', 'package.json must declare the Node.js engine range');
  const requiredMajor = Number(/>=?\s*(\d+)/.exec(engineRange)?.[1] ?? NaN);
  assert.ok(Number.isInteger(requiredMajor), `the engine range '${engineRange}' cannot be read as a Node.js version floor`);
  const runtimeMajor = Number(process.versions.node.split('.')[0]);
  assert.ok(runtimeMajor >= requiredMajor, `the runtime Node.js ${process.version} does not satisfy engines.node ${engineRange}`);

  const declaredExpress = packageJson.dependencies?.express;
  assert.ok(typeof declaredExpress === 'string', 'package.json must declare express as a runtime dependency (C-3/CR-14)');
  const installed = installedExpressVersion();
  assert.ok(installed.resolved.length > 0, 'express must be resolvable from the installed tree');
  assert.ok(
    versionSatisfies(declaredExpress, installed.version),
    `the installed express ${installed.version} does not satisfy the declared dependency ${declaredExpress}`,
  );

  // (2) Exact set equality: documented operations ↔ route manifest ↔ live Express route stack.
  const { app, manifest, liveRoutes } = await buildProbeApp();
  assert.equal(typeof app.listen, 'function', 'the application must be an Express application (it has listen)');
  assert.ok(app.router !== undefined && Array.isArray(app.router.stack), 'the application must expose the Express 5 router stack');

  const documentedRoutes = operations.map((operation) => ({ method: operation.method, path: operation.path }));
  const manifestProblems = compareRouteSets('manifest', manifest, 'documented', documentedRoutes);
  assert.deepEqual(manifestProblems, [], `the route manifest and docs/08-api.md disagree:\n${manifestProblems.join('\n')}`);
  const liveProblems = compareRouteSets('live Express routes', liveRoutes, 'documented', documentedRoutes);
  assert.deepEqual(liveProblems, [], `the live Express route stack and docs/08-api.md disagree:\n${liveProblems.join('\n')}`);
  assert.equal(liveRoutes.length, 19, `the live Express application must carry eighteen routes; found ${liveRoutes.length}`);

  // (3) No hand-rolled dispatcher beneath Express.
  const expressImporters = [];
  for (const file of walkSource(join(SERVER_ROOT, 'src'))) {
    const source = readFileSync(file, 'utf8');
    const relative = file.slice(join(SERVER_ROOT, 'src').length + 1).split('\\').join('/');
    if (/from\s+['"]express['"]|require\(\s*['"]express['"]\s*\)/.test(source)) expressImporters.push(relative);
    assert.ok(
      !/from\s+['"]node:http['"]|require\(\s*['"]node:http['"]\s*\)/.test(source),
      `${relative} imports the Node HTTP server; only Express may own the HTTP surface (B-2)`,
    );
    assert.ok(
      !/\bhttp\.createServer\s*\(/.test(source),
      `${relative} creates a second HTTP server beneath Express; no hand-rolled dispatcher is permitted`,
    );
    if (!relative.startsWith('web/') && !relative.startsWith('adapters/')) {
      assert.ok(
        !/request\.url|req\.url|request\.pathname|req\.pathname|new URL\(request\.url/.test(source),
        `${relative} matches HTTP request paths outside the edge; path matching belongs to the Express router`,
      );
    }
  }
  assert.deepEqual(
    expressImporters,
    ['web/create-app.js'],
    `exactly one module may import Express — the edge's application factory; found: ${expressImporters.join(', ')}`,
  );
  const createAppSource = readFileSync(join(SERVER_ROOT, 'src', 'web', 'create-app.js'), 'utf8');
  assert.match(createAppSource, /express\(\)/, 'the application factory must create the Express application');
  assert.match(createAppSource, /createBinder/, 'routes must be registered through the one binder');
  assert.match(
    createAppSource,
    /app\[descriptor\.method\.toLowerCase\(\)\]\(descriptor\.path/,
    'the factory must register each catalogue descriptor by its documented method and path',
  );

  // (4) The documented start command runs and answers over real HTTP.
  const server = await startDocumentedServer();
  const answerReport = [];
  try {
    const listing = await fetch(`${server.baseUrl}/api/voting-forms`);
    assert.equal(listing.status, 200, 'the started system must answer a documented operation');
    const listingBody = await listing.json();
    // CR-D33 seeds one clearly labelled demo form the first time an empty store is opened, so a fresh
  // store lists exactly that one form -- and its name must make its demo nature unmistakable.
  // CR-D33 seeds two demo forms: one open for voting and one closed with sample results.
  assert.equal(listingBody.forms.length, 2, 'a fresh store must list exactly the two seeded demo forms');
  for (const form of listingBody.forms) {
    assert.match(form.name, /Demo/i, 'each seeded form is labelled as demo content');
  }

    for (const operation of operations) {
      const response = await request(server.baseUrl, operation);
      const result = answered(operation, response, successStatuses.get(operation.number), refusalStatuses);
      answerReport.push({
        number: operation.number,
        operation: operation.name,
        method: operation.method,
        path: operation.path,
        status: response.status,
        answer: result.answered ? result.kind : `NOT ANSWERED: ${result.detail}`,
      });
      assert.ok(
        result.answered,
        `documented operation ${operation.number} (${operation.method} ${operation.path}) is not answered through the running Express application: ${result.detail}`,
      );
    }

    // A request no documented operation covers is answered by the Express terminal handler (404
    // not_found transport), not by any route and not by a hand-rolled dispatcher.
    const unmatched = await fetch(`${server.baseUrl}/api/no-such-operation`);
    assert.equal(unmatched.status, 404);
    assert.deepEqual(await unmatched.json(), { error: { kind: 'not_found' } });
  } finally {
    await server.stop();
  }

  const report = {
    node: process.version,
    nodeEngineRange: engineRange,
    startCommand: `npm start (${packageJson.scripts.start})`,
    startOutputFirstLine: (LISTENING.exec(server.output)?.[0] ?? server.output.split(/\r?\n/)[0]).slice(0, 200),
    express: { declared: declaredExpress, installed: installed.version, resolved: installed.resolved },
    documentedOperations: operations.length,
    manifestRoutes: manifest.length,
    liveExpressRoutes: liveRoutes.length,
    expressImporters,
    answers: answerReport,
  };
  console.log(`TST-37 PASS — ${JSON.stringify(report, null, 2)}`);
});
