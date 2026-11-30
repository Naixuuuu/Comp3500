/**
 * The simulated delivery adapter — the default until release.
 *
 * FR-23 and journal entry 005 (D-SMS): until release the sign-in code is shown on the screen and
 * recorded in the audit trail, and no text message is sent. The adapter therefore has no transport
 * at all: it cannot send anything, which is stronger than a configuration flag.
 *
 * It exposes the code through `displayCode` so the sign-in operation can put it in the response to
 * the voter — and only in that response, because the re-issue operation deliberately does not copy
 * it to its administrator-facing response. FR-28's honesty requirement is a property of this
 * adapter: whether the code is shown is decided by the binding, never by a branch in the identity
 * module (ADR-4).
 */

export function createSimulatedDelivery() {
  return Object.freeze({
    kind: 'simulated',
    async deliver({ code }) {
      return { outcome: 'delivered', route: 'simulated', displayCode: code };
    },
  });
}
