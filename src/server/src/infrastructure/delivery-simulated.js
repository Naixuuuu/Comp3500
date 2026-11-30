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
 *
 * **The pending-code memory (ADR-14).** The adapter keeps the code it delivered for each started
 * voter sign-in, keyed by the sign-in reference it was handed, so the sign-in-state read can show
 * the current code to the browser that holds that sign-in's cookie. It replaces the entry on a
 * re-issue (the adapter is asked to deliver again for the same sign-in) and the application clears
 * it when the sign-in completes. This is not a stored value: the audit trail remains the recorded
 * copy FR-23 requires, and the sign-in record holds only a digest. A process restart loses the
 * display, not the sign-in (ADR-14's recorded limitation). The release adapter has no such memory
 * and no such method, which is what makes the release composition unable to expose a pending code.
 */

export function createSimulatedDelivery() {
  const codesBySignIn = new Map();

  return {
    kind: 'simulated',
    /** The delivery mode this adapter represents; the sign-in-state read reports it. */
    route: 'simulated',
    async deliver({ signInRef, code }) {
      if (typeof signInRef === 'string' && typeof code === 'string') {
        codesBySignIn.set(signInRef, code);
      }
      return { outcome: 'delivered', route: 'simulated', displayCode: code };
    },
    /** The current pending code for a started sign-in, or `undefined` when it is not held. */
    pendingCode(signInRef) {
      return codesBySignIn.get(signInRef);
    },
    /** Forget the pending code (the application calls this when the sign-in completes). */
    clearPendingCode(signInRef) {
      codesBySignIn.delete(signInRef);
    },
  };
}
