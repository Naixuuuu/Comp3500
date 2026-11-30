/**
 * The operation binder: one Express handler per catalogue entry, and the route manifest (ADR-006).
 *
 * The handler does the controller role and nothing else: it validates the documented request shape,
 * calls exactly one operation, places the typed result on the per-request context and calls `next()`.
 * It never writes a response and never decides a rule. A specified refusal leaves the operation as a
 * value and travels to the terminal emitter; a request-shape problem leaves through `next(error)` and
 * is never converted into a refusal.
 *
 * The binder records the binding in a manifest at registration time. The manifest is the evidence
 * that the route table and the catalogue are the same list — no route can exist outside the binder,
 * and no catalogue operation can exist without a binding (a missing operation throws here, at build
 * time, not at the first request).
 */

import { parseRequest } from './request-shapes.js';

/**
 * @param {{operations: Record<string, Record<string, Function>>}} bindings
 */
export function createBinder({ operations }) {
  const manifest = [];

  function bindOperation(descriptor) {
    const part = operations[descriptor.invoke.part];
    const action = part?.[descriptor.invoke.action];
    if (typeof action !== 'function') {
      throw new Error(
        `the operation catalogue names '${descriptor.operation}' but no built operation answers it ` +
          `(${descriptor.invoke.part}.${descriptor.invoke.action})`,
      );
    }

    const handler = async (request, _response, next) => {
      try {
        const context = {
          sessionRef: request.election?.sessionRef,
          params: request.params,
          body: request.body,
        };
        const input = parseRequest(descriptor.request, context);
        const result = await action(input);
        request.election = {
          sessionRef: context.sessionRef,
          result,
        };
        next();
      } catch (error) {
        next(error);
      }
    };

    manifest.push(
      Object.freeze({
        operation: descriptor.operation,
        method: descriptor.method,
        path: descriptor.path,
      }),
    );
    return handler;
  }

  return Object.freeze({ bindOperation, manifest });
}
