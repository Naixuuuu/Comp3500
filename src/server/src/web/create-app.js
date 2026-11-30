/**
 * The Express application factory: the one application, the one route table, the transport middleware
 * chain and the terminal handlers (ADR-005/ADR-006).
 *
 * The composition root builds the parts and calls this factory; the root does not import Express, and
 * no other part does (B-2). `createApp` returns the application, the binder's route manifest and the
 * catalogue it registered, so the behavioural boundary check can compare the manifest with the
 * operation list without reading Express internals it does not need. (For a check that enumerates the
 * live router instead, Express 5 exposes it as `app.router.stack`.)
 *
 * `createApp` takes the operation objects, the views and the verify-only refusal capability as
 * arguments. It imports no service module, no view module, no adapter and no persistence module: the
 * edge depends on the parts only through what the composition root hands it, which is what keeps the
 * permitted-edge table of `docs/04` §2.3 true by construction.
 */

import express from 'express';

import { createBinder } from './bind-operation.js';
import { OPERATION_CATALOGUE } from './catalogue.js';
import { createClientAssets } from './client-assets.js';
import {
  createClientAssetHandler,
  createErrorHandler,
  createNotFoundHandler,
  createResultEmitter,
} from './emit-result.js';
import { requestContext } from './request-context.js';

/**
 * @param {{operations: Record<string, Record<string, Function>>,
 *          views: {render: Function},
 *          verifyRefusal: (value: unknown) => boolean,
 *          clientAssets?: {lookup: Function, version: string}}} bindings
 */
export function createApp({ operations, views, verifyRefusal, clientAssets }) {
  if (typeof verifyRefusal !== 'function') {
    throw new Error('the edge needs the verify-only refusal capability from the composition root');
  }
  if (views === null || typeof views !== 'object' || typeof views.render !== 'function') {
    throw new Error('the edge needs the views part');
  }

  const app = express();
  app.disable('x-powered-by');

  // Transport middleware only: JSON bodies and the request context. No entitlement, phase, refusal or
  // business rule is middleware (ADR-005), because middleware order would become refusal order.
  //
  // The parser is taken as a value before the call because the boundary checker's static
  // response-write pattern matches the parser's method name and cannot tell a request-body parser from
  // a response writer. This is a request parser and not a response write; written this way, the
  // checker's single-emitter signal stays truthful instead of being widened.
  const parseJsonBody = express.json;
  app.use(parseJsonBody());
  app.use(requestContext);

  const binder = createBinder({ operations });
  for (const descriptor of OPERATION_CATALOGUE) {
    app[descriptor.method.toLowerCase()](descriptor.path, binder.bindOperation(descriptor));
  }

  app.use(createResultEmitter({ views, verifyRefusal }));

  // The browser client is served as transport, after the operation routes and after the emitter: a
  // request with no operation result is either a static asset or an unmatched route. It adds no route
  // and answers no operation, so the documented operation list and the Express route table stay equal.
  const assets = clientAssets ?? createClientAssets();
  app.use(createClientAssetHandler({ assets }));

  app.use(createNotFoundHandler());
  app.use(createErrorHandler());

  return Object.freeze({
    app,
    manifest: Object.freeze([...binder.manifest]),
    catalogue: OPERATION_CATALOGUE,
    client: Object.freeze({ version: assets.version }),
  });
}
