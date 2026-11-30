/**
 * The failing delivery adapter — a test-composition binding only.
 *
 * FR-27's test needs a delivery failure that is deterministic (TST-27, ADR-4, ADR-12): "fail the
 * first attempt", then after the administrator's re-issue "succeed the second attempt". This
 * adapter counts every delivery attempt, fails the attempts the test names, and delegates every
 * other attempt to another adapter (normally the simulated one, so a successful second attempt has
 * a code the voter can actually use until release). It records each attempt so the test can count
 * them instead of inferring them.
 *
 * When it delegates to an adapter that retains a pending code (the simulated one), it exposes the
 * same pending-code view, so the sign-in-state read of ADR-14 keeps working in a test composition
 * that uses this adapter to simulate delivery failures. The provider itself is bound by the
 * composition only when the delivery route is `simulated` (see `pending-code-simulated.js`).
 *
 * It is not part of the release composition and no request can select it (ES-6, ADR-12).
 */

export function createFailingDelivery({ failAttempts = [1], delegate = null, route = 'simulated' } = {}) {
  const failOn = new Set(failAttempts);
  const attempts = [];
  let attempt = 0;

  const adapter = {
    kind: 'failing',
    route,
    /** The attempts the test can count: one entry per delivery call. */
    attempts,
    async deliver(request) {
      attempt += 1;
      if (failOn.has(attempt) || delegate === null) {
        attempts.push({
          attempt,
          outcome: 'failed',
          route,
          signInRef: request.signInRef,
          accountRef: request.accountRef,
        });
        return { outcome: 'failed', route, reason: 'configured_failure' };
      }
      const outcome = await delegate.deliver(request);
      attempts.push({
        attempt,
        outcome: outcome.outcome,
        route: outcome.route,
        signInRef: request.signInRef,
        accountRef: request.accountRef,
      });
      return outcome;
    },
  };

  // Pass the pending-code view through when the delegate has one (ADR-14's simulated memory).
  if (delegate !== null && typeof delegate.pendingCode === 'function' && typeof delegate.clearPendingCode === 'function') {
    adapter.pendingCode = (signInRef) => delegate.pendingCode(signInRef);
    adapter.clearPendingCode = (signInRef) => delegate.clearPendingCode(signInRef);
  }

  return adapter;
}
