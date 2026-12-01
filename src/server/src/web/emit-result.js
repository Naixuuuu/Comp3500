/**
 * The single terminal emitter — the only module in the delivered system that writes an HTTP response
 * (ADR-006). Every successful result, every specified refusal, every transport-level input error,
 * every unmatched route and every unexpected fault leaves the system through this module.
 *
 * Before a refusal reaches a view, its provenance is verified with the domain capability's
 * verify-only function: a value that claims to be a refusal but was not minted by the capability is
 * a **fault**, not a refusal, and it reaches the client as a generic 500. That is the behavioural
 * half of the C-4 boundary (B-1b): the edge cannot put a business rule into the response by
 * fabricating a refusal, and a bug that does so fails the response instead of pretending to be a
 * decision the rule parts made.
 *
 * The response bodies here are transport outcomes only:
 *   refusal        `{ "refusal": "<code>" }`
 *   input error    `{ "error": { "kind": "input_error", "detail": "<field>" } }`
 *   unmatched      `{ "error": { "kind": "not_found" } }`
 *   unexpected     `{ "error": { "kind": "fault" } }`
 * No interface wording is invented here (the UX design owns the sentences a person reads); the bodies
 * are machine-readable tokens.
 */

import { clearedSessionCookieHeader, sessionCookieHeader } from './request-context.js';
import { TransportInputError } from './request-shapes.js';

function emitJson(response, status, body, headers) {
  if (headers !== undefined) {
    for (const [name, value] of Object.entries(headers)) response.setHeader(name, value);
  }
  response.status(status);
  response.json(body);
}

function emitFault(response) {
  emitJson(response, 500, { error: { kind: 'fault' } });
}

function emitNotFound(response) {
  emitJson(response, 404, { error: { kind: 'not_found' } });
}

function emitInputError(response, detail) {
  emitJson(response, 400, { error: { kind: 'input_error', detail } });
}

/**
 * The terminal result middleware. It runs after the route handlers; a request that no operation
 * answered falls through to the not-found handler instead.
 */
export function createResultEmitter({ views, verifyRefusal }) {
  return function emitResult(request, response, next) {
    const result = request.election?.result;
    if (result === undefined) {
      next();
      return;
    }

    if (result.kind === 'refusal' && verifyRefusal(result) !== true) {
      // A refusal that the domain did not mint is a fault; it must not become a response body that
      // looks like a decision.
      emitFault(response);
      return;
    }

    let rendered;
    try {
      rendered = views.render(result);
    } catch {
      emitFault(response);
      return;
    }
    if (rendered === undefined) {
      emitFault(response);
      return;
    }

    const headers =
      rendered.clearSession === true
        ? { 'Set-Cookie': clearedSessionCookieHeader() }
        : typeof rendered.sessionRef === 'string'
          ? { 'Set-Cookie': sessionCookieHeader(rendered.sessionRef) }
          : undefined;
    emitJson(response, rendered.status, rendered.body, headers);
  };
}

/** The terminal unmatched-route handler: a transport 404, not a specified refusal. */
export function createNotFoundHandler() {
  return function notFound(_request, response) {
    emitNotFound(response);
  };
}

/**
 * The browser client's static-file delivery — the edge's "static files for a later browser client"
 * (`docs/04-architecture.md` §2.6), not an operation and not a second emitter.
 *
 * It writes through this module because the delivered rule is that *only this module writes a
 * response*: static delivery is transport, and keeping it here means the single-emission property
 * still holds with the client present. The lookup itself is in `client-assets.js`; this handler only
 * decides that a GET/HEAD request with no operation result is a static asset and emits it.
 *
 * It is registered as terminal middleware, not as an Express route, so the documented route table —
 * the fourteen operations — remains exactly the operation list of `docs/08-api.md` §3.
 */
export function createClientAssetHandler({ assets }) {
  return function serveClientAsset(request, response, next) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      next();
      return;
    }
    const asset = assets.lookup(request.url);
    if (asset === undefined) {
      next();
      return;
    }
    response.setHeader('Content-Type', asset.contentType);
    response.setHeader('Cache-Control', asset.cacheControl);
    response.status(asset.status);
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    response.end(asset.body);
  };
}

/**
 * The Express error-handling middleware. It is reached only by a transport-level input error thrown by
 * the edge's own validation, by the JSON body parser, or by an unexpected fault. It is never the path
 * by which a specified refusal is produced.
 */
export function createErrorHandler() {
  return function handleError(error, _request, response, next) {
    if (response.headersSent) {
      next(error);
      return;
    }
    if (error instanceof TransportInputError) {
      emitInputError(response, error.detail);
      return;
    }
    if (error !== null && typeof error === 'object') {
      if (typeof error.type === 'string' && error.type.startsWith('entity.')) {
        emitInputError(response, 'body');
        return;
      }
      if (error.status === 400 || error.status === 413) {
        emitInputError(response, 'body');
        return;
      }
    }
    emitFault(response);
  };
}
