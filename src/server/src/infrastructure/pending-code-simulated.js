/**
 * The simulated pending-code provider (ADR-14).
 *
 * The sign-in-state read needs the current pending simulated sign-in code for the caller's own
 * started sign-in. The code lives in the simulated delivery adapter's transient memory (the same
 * copy the voter's screen already shows until release); this module is the port view of that
 * memory, so the application layer depends on a declared port rather than on a concrete adapter.
 *
 * **This provider is bound only when the simulated delivery route is in force.** The release
 * delivery adapter has no pending-code memory at all, so `createSimulatedPendingCodeProvider`
 * returns `undefined` for it and the composition then binds nothing and selects the release
 * sign-in-state shape, which has no `pending_code` member. That is the "no binding, no member, no
 * value" property of ADR-14: the absence at release is a property of the binding and the shape,
 * not a conditional someone has to remember (see `web/sign-in-state.js`).
 */

export function createSimulatedPendingCodeProvider(delivery) {
  if (delivery === null || typeof delivery !== 'object') return undefined;
  if (delivery.route !== 'simulated') return undefined;
  if (typeof delivery.pendingCode !== 'function') return undefined;
  if (typeof delivery.clearPendingCode !== 'function') return undefined;
  return Object.freeze({
    kind: 'simulated-pending-code',
    route: 'simulated',
    pendingCode(signInRef) {
      return delivery.pendingCode(signInRef);
    },
    clearPendingCode(signInRef) {
      delivery.clearPendingCode(signInRef);
    },
  });
}
