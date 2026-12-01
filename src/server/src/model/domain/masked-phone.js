/**
 * The masked-phone value type (FR-33; ADR-007; ADR-011 Amendment 2).
 *
 * The full phone number may exist in the account record and inside the identity part's lookup and
 * delivery path, but no interface may show it. This value is the only phone representation a rule part
 * can return: it can only be constructed by `maskPhoneNumber`, and the class is not exported, so nothing
 * outside this module can build one. `toString()` yields the masked text; there is no method or field
 * that yields the stored text back.
 *
 * The mask of the canonical phone form is fixed by `ADR-011` Amendment 2 and
 * `docs/05-data-model.md` §2: a `+`, twelve `*` characters, and the last two national digits — for
 * example `+************34`. It hides the calling code and all but the last two digits; the length of
 * the canonical number is not revealed either. The shape is the domain's, so the interface only ever
 * displays what the server's value type produces.
 */

const MASK_ASTERISKS = 12;

class MaskedPhone {
  #masked;

  constructor(masked) {
    this.#masked = masked;
    Object.freeze(this);
  }

  toString() {
    return this.#masked;
  }
}

export function maskPhoneNumber(canonicalPhoneNumber) {
  const text = String(canonicalPhoneNumber);
  const lastTwo = text.slice(-2);
  return new MaskedPhone(`+${'*'.repeat(MASK_ASTERISKS)}${lastTwo}`);
}
