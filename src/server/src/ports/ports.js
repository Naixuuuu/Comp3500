/**
 * The port definitions: the boundary between the rule parts and the outside world (ADR-009).
 *
 * A port is a contract, not an implementation. The rule parts receive an object with the documented
 * methods; the composition root chooses which adapter implements it. That is what lets a test bind a
 * controllable clock, a failing delivery adapter or a recording transport **without editing the
 * rules**, and it is why no test control can be reachable through the delivered interface: the
 * interface has no operation, field or screen for any of them.
 *
 * The contracts:
 *
 * ```
 * clock        now() -> integer epoch milliseconds (UTC)
 *              The rule parts sample it once per operation and pass the value into the domain. The
 *              domain never reads a clock; the store's wall clock is never used (ADR-008).
 *
 * random       opaqueRef()  -> 32 lower-case hex characters (128 random bits)
 *              ballotNonce() -> the same shape, unrelated to the account, form, option, time or a
 *                               counter (ADR-004)
 *              signInCode()  -> a short decimal code for one sign-in
 *
 * delivery     deliver({accountRef, phoneNumber, code, signInRef})
 *                -> { outcome: 'delivered'|'failed', mode: 'simulated'|'release',
 *                     displayCode?: string, reason?: string }
 *              The simulated adapter is the only one that returns `displayCode` (the code shown on
 *              screen until release, FR-23). The release adapter returns no plaintext code at all, so
 *              no release response can carry one (ADR-007). A failed outcome carries a reason category
 *              for the audit decision; the categories are not stored as personal data.
 *
 * credentialVerifier
 *              createVerifier(secret) -> stored verifier string (salted, slow)
 *              verify(secret, stored) -> boolean
 *              The administrator credential is verified only against the one provisioned identity
 *              (ADR-012); the plaintext secret is never stored.
 * ```
 *
 * The delivery mode strings are shared data because the audit record and the response boundary both
 * name the route; the two values are the enum of `docs/05-data-model.md` §3.8.
 */

export const DELIVERY_MODE = Object.freeze({
  SIMULATED: 'simulated',
  RELEASE: 'release',
});

export const DELIVERY_OUTCOME = Object.freeze({
  DELIVERED: 'delivered',
  FAILED: 'failed',
});

/** The clock port contract as named constants for the binding report. */
export const CLOCK_BINDING = Object.freeze({
  SYSTEM: 'system',
  CONTROLLABLE: 'controllable',
});

/** The random-source binding name used in the binding report. */
export const RANDOM_BINDING = Object.freeze({
  SECURE: 'secure',
});
