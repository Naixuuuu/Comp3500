/**
 * Typed operation results — the one result shape the edge, the emitter and the views agree on.
 *
 * An operation returns exactly one of:
 *
 * - a **success** result carrying the operation identity and its safe view model;
 * - a **refusal**, minted by the domain capability, carrying the code, the operation identity and
 *   (for a started sign-in whose delivery failed) the opaque session reference;
 * - an **input-error** result: a target the request named but the system cannot resolve to one object.
 *   It is a transport-level input error, not a refusal: the specification gives the operation no
 *   refusal code for it and nothing may be changed (`docs/07` §7).
 *
 * There is no fourth kind and no error exception for a specified outcome. The emitter verifies a
 * refusal's provenance before the views see it.
 */

export function success(operation, view, sessionRef) {
  return sessionRef === undefined
    ? { kind: 'success', operation, view }
    : { kind: 'success', operation, view, sessionRef };
}

export function inputError(operation, detail) {
  return { kind: 'input_error', operation, detail };
}
