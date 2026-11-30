/**
 * The HTTP server: routing, request reading, cookie handling and the two response envelopes.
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
 * Requests are handled concurrently: the server does not serialise them. That is required by the
 * concurrency arrangement of C-11, and it is safe because each operation is independently
 * transactional and the store adapter opens a connection per operation.
 */

import { createServer } from 'node:http';

import { readCookie, readJsonBody, sessionCookie, TransportError } from './wire.js';

const BODY_METHODS = new Set(['POST', 'PUT', 'PATCH']);
const SECURITY_DEVELOPMENT_HEADERS = Object.freeze({
  'Cache-Control': 'no-store',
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

/**
 * @param {object} options
 * @param {object[]} options.routes the route table from `routes.js`
 * @param {string} [options.host]
 * @param {number} [options.port] 0 asks the operating system for a free port
 */
export function createWebServer({ routes, host = '127.0.0.1', port = 0 }) {
  let actualPort = port;

  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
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
