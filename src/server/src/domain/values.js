/**
 * The value types the domain reasons about.
 *
 * The domain layer may not read a clock, generate randomness or touch the store (ADR-5, §2.3 of
 * `docs/04-architecture.md`), so the two values every rule is built from are carried as plain
 * comparable values:
 *
 * - an **instant** is an integer number of milliseconds since the Unix epoch in UTC. It compares
 *   correctly with `<` and `>=`, which is all the phase rule needs, and it stores in the store as
 *   an INTEGER, so no store-generated time value can ever be read for a decision (ADR-3).
 * - an **opaque identifier** is the documented shape of every reference the system hands out or
 *   stores: 16 random bytes written as 32 lower-case hexadecimal characters. It is unguessable,
 *   is not a sequence and encodes no creation order (ADR-1, `docs/05-data-model.md` §8).
 *
 * The shapes live here so the value type has one home: the random adapter asserts its own output
 * against them, and the transport layer documents the same shape. A future change of shape is a
 * change to this one file plus the documentation, not a hunt through the code.
 */

/** The documented shape of an opaque identifier. */
export const OPAQUE_IDENTIFIER_PATTERN = /^[0-9a-f]{32}$/;

export function isOpaqueIdentifier(value) {
  return typeof value === 'string' && OPAQUE_IDENTIFIER_PATTERN.test(value);
}

export function isInstantValue(value) {
  return typeof value === 'number' && Number.isSafeInteger(value);
}
