/**
 * The sign-in-state read's two response shapes (ADR-13, ADR-14).
 *
 * There are two declared shapes and the composition selects one, because the `pending_code` member
 * exists only in the simulated composition:
 *
 * - **release shape** — no `pending_code` member and no code path that could produce one. It is
 *   created by `createReleaseSignInStateSerializer` and is the default when a serializer is not
 *   supplied, so a caller that forgets to decide gets the safe shape.
 * - **simulated shape** — the same shape plus `pending_code` (a string for the caller's started
 *   voter sign-in, or `null` when no code is pending). It is created by
 *   `createSimulatedSignInStateSerializer` and is selected by composition only when the simulated
 *   pending-code provider is bound; the release composition binds no provider and therefore cannot
 *   obtain this shape (ADR-14's "no value, no member, no binding").
 *
 * The application never puts the sign-in reference in this data: the browser's `HttpOnly` cookie
 * remains the only place it lives (ADR-13; architecture §2.7).
 */

function sharedShape(data) {
  return {
    administrator: {
      signed_in: data.administrator.signed_in === true,
    },
    voter: {
      state: data.voter.state,
      masked_phone: data.voter.masked_phone,
      delivery_state: data.voter.delivery_state,
    },
    delivery_mode: data.delivery_mode,
  };
}

/** The release shape: no pending-code member exists at all. */
export function createReleaseSignInStateSerializer() {
  return function serializeReleaseSignInState(data) {
    return sharedShape(data);
  };
}

/** The simulated shape: the release shape plus the current pending simulated code (or null). */
export function createSimulatedSignInStateSerializer() {
  return function serializeSimulatedSignInState(data) {
    return {
      ...sharedShape(data),
      pending_code: typeof data.pendingCode === 'string' ? data.pendingCode : null,
    };
  };
}
