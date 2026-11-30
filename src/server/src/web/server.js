/**
 * The HTTP server: the JSON API, the static browser client, request reading, cookie handling and
 * the two response envelopes.
 *
 * This is the whole presentation layer. It may depend on the application's value shapes and on
 * nothing else: no store, no delivery adapter, no clock, no business rule (ADR-5). A refusal is
 * rendered as `{ "refusal": "<code>" }` with the status the route table documents; a transport
 * problem is rendered as `{ "transport_error": "<kind>", "message": "..." }` and is never
 * confusable with a refusal (C-4, C-5).
 *
 * The session reference is read from the session-scoped cookie and written back only when an
 * operation established one. Cookies are parsed and set here so no other module has to know the
 * transport concept of a cookie.
 *
 * **The browser client is served by this same process.** Requests under `/api/` go to the route
 * table; every other GET is a static file from the client directory (`src/web/`). A path that is
 * not a file and has no extension is a client route, so the client shell (`index.html`) is served
 * for it and the client renders the page — that is what makes a deep link such as `/forms/{ref}`
 * work after a reload. The client's boot binding (the timer source of C-13 item 5) is served by
 * `/assets/boot.js`, generated from the composition binding; the release composition binds the real
 * timer and no test composition value is reachable through any other path.
 *
 * Requests are handled concurrently: the server does not serialise them. That is required by the
 * concurrency arrangement of C-11, and it is safe because each operation is independently
 * transactional and the store adapter opens a connection per operation.
 */

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, relative, sep } from 'node:path';

import { readCookie, readJsonBody, sessionCookie, TransportError } from './wire.js';

const BODY_METHODS = new Set(['POST', 'PUT', 'PATCH']);
const SECURITY_DEVELOPMENT_HEADERS = Object.freeze({
  'Cache-Control': 'no-store',
});

/** The static files the client is made of. Anything else is not served. */
const STATIC_CONTENT_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
});

function matchPath(pattern, pathname) {
  const patternSegments = pattern.split('/').filter((segment) => segment.length > 0);
  const pathSegments = pathname.split('/').filter((segment) => segment.length > 0);
  if (patternSegments.length !== pathSegments.length) return undefined;
  const params = {};
  for (let index = 0; index < patternSegments.length; index += 1) {
    const patternSegment = patternSegments[index];
    if (patternSegment.startsWith(':')) {
      params[patternSegment.slice(1)] = decodeURIComponent(pathSegments[index]);
    } else if (patternSegment !== pathSegments[index]) {
      return undefined;
    }
  }
  return params;
}

function findRoute(routes, method, pathname) {
  // Method first: several routes share a path (`GET /api/forms` and `POST /api/forms`), so a path
  // match with the wrong method must not shadow the right one.
  const allowedMethods = [];
  for (const route of routes) {
    const params = matchPath(route.pattern, pathname);
    if (params === undefined) continue;
    if (route.method === method) return { route, params };
    allowedMethods.push(route.method);
  }
  if (allowedMethods.length > 0) return { allowedMethods };
  return undefined;
}

function writeJson(response, status, body, sessionRef) {
  const payload = JSON.stringify(body);
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    ...SECURITY_DEVELOPMENT_HEADERS,
  };
  if (sessionRef !== undefined) headers['Set-Cookie'] = sessionCookie(sessionRef);
  response.writeHead(status, headers);
  response.end(payload);
}

function writeFile(response, status, contentType, content, method) {
  const payload = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
  response.writeHead(status, {
    'Content-Type': contentType,
    'Content-Length': payload.length,
    ...SECURITY_DEVELOPMENT_HEADERS,
  });
  response.end(method === 'HEAD' ? undefined : payload);
}

function isApiPath(pathname) {
  return pathname === '/api' || pathname.startsWith('/api/');
}

/**
 * Map a client-facing path to a file inside the client directory, or to the client shell.
 *
 * @returns {{kind: 'file', path: string}|{kind: 'shell'}|undefined}
 */
function resolveClientPath(clientDirectory, pathname) {
  if (clientDirectory === undefined) return undefined;
  if (pathname === '/') return { kind: 'file', path: join(clientDirectory, 'index.html') };
  const segments = pathname.split('/').filter((segment) => segment.length > 0);
  if (segments.some((segment) => segment === '..' || segment === '.')) return undefined;
  const candidate = normalize(join(clientDirectory, ...segments));
  const relativePath = relative(clientDirectory, candidate);
  if (relativePath.startsWith(`..${sep}`) || relativePath === '..') return undefined;
  if (extname(candidate).length > 0) return { kind: 'file', path: candidate };
  // An extensionless path is a client route: serve the shell and let the client render the page.
  return { kind: 'shell' };
}

function bootScript(clientBoot) {
  return `window.__ELECTION_BOOT__ = ${JSON.stringify(clientBoot)};\n`;
}

/**
 * @param {object} options
 * @param {object[]} options.routes the route table from `routes.js`
 * @param {string} [options.host]
 * @param {number} [options.port] 0 asks the operating system for a free port
 * @param {string} [options.clientDirectory] the directory the browser client is served from
 * @param {object} [options.clientBoot] the boot binding served to the browser (timer source)
 */
export function createWebServer({
  routes,
  host = '127.0.0.1',
  port = 0,
  clientDirectory,
  clientBoot = { timer: { mode: 'real' } },
}) {
  let actualPort = port;

  async function handleStatic(request, response, pathname) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      throw new TransportError(405, 'method_not_allowed', 'static files are served for GET only');
    }
    if (pathname === '/assets/boot.js') {
      writeFile(
        response,
        200,
        'text/javascript; charset=utf-8',
        bootScript(clientBoot),
        request.method,
      );
      return;
    }
    const resolved = resolveClientPath(clientDirectory, pathname);
    if (resolved === undefined) {
      throw new TransportError(404, 'unknown_route', 'no route matches this request');
    }
    const filePath = resolved.kind === 'shell' ? join(clientDirectory, 'index.html') : resolved.path;
    let content;
    try {
      content = await readFile(filePath);
    } catch {
      if (resolved.kind === 'shell') throw new TransportError(404, 'unknown_route', 'the client shell is missing');
      throw new TransportError(404, 'unknown_route', 'no such static file');
    }
    const contentType = STATIC_CONTENT_TYPES[extname(filePath)] ?? 'application/octet-stream';
    writeFile(response, 200, contentType, content, request.method);
  }

  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      if (!isApiPath(url.pathname)) {
        await handleStatic(request, response, url.pathname);
        return;
      }

      const found = findRoute(routes, request.method, url.pathname);
      if (found === undefined) {
        throw new TransportError(404, 'unknown_route', 'no route matches this request');
      }
      if (found.route === undefined) {
        throw new TransportError(
          405,
          'method_not_allowed',
          `this route accepts ${found.allowedMethods.join(', ')}`,
        );
      }
      const body = BODY_METHODS.has(request.method) ? await readJsonBody(request) : {};
      const result = await found.route.handle({
        body,
        params: found.params,
        sessionRef: readCookie(request),
        request,
      });
      writeJson(response, result.status, result.body, result.sessionRef);
    } catch (error) {
      if (error instanceof TransportError) {
        writeJson(response, error.status, {
          transport_error: error.kind,
          message: error.message,
        });
        return;
      }
      // A system fault is not a refusal: say so under the transport-error field, and keep the
      // diagnostic on the server side where it belongs.
      console.error('election server: request failed', error);
      writeJson(response, 500, {
        transport_error: 'system_fault',
        message: 'the request could not be completed',
      });
    }
  });

  return {
    get port() {
      return actualPort;
    },
    start() {
      return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, host, () => {
          server.removeListener('error', reject);
          const address = server.address();
          actualPort = typeof address === 'object' && address !== null ? address.port : port;
          resolve();
        });
      });
    },
    stop() {
      return new Promise((resolve, reject) => {
        server.close((error) => (error === undefined ? resolve() : reject(error)));
        // Drop idle keep-alive sockets so a stop does not wait for a browser that has gone quiet.
        server.closeIdleConnections();
      });
    },
  };
}
