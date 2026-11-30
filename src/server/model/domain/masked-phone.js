/**
 * The masked-phone value type (FR-33; ADR-007).
 *
 * The full phone number may exist in the account record and inside the identity part's lookup and
 * delivery path, but no interface may show it. This value is the only phone representation a rule
 * part can return: it can only be constructed by `maskPhoneNumber`, and the class is not exported,
 * so nothing outside this module can build one. `toString()` yields the masked text; there is no
 * method or field that yields the stored text back.
 *
 * The mask rule is a design matter (FR-33 note; `docs/00-glossary.md`, "masked phone number"). The
 * implemented shape keeps the last two characters visible and replaces every earlier character
 * with `*` once the text is at least six characters long; a shorter text is masked entirely. No
 * phone-number format is assumed (G-11): the rule works on arbitrary text.
 */

const MINIMUM_LENGTH_FOR_VISIBLE_CHARACTERS = 6;
const VISIBLE_CHARACTERS = 2;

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

export function maskPhoneNumber(phoneNumber) {
  const text = String(phoneNumber);
  const visible =
    text.length >= MINIMUM_LENGTH_FOR_VISIBLE_CHARACTERS ? VISIBLE_CHARACTERS : 0;
  const masked = '*'.repeat(text.length - visible) + text.slice(text.length - visible);
  return new MaskedPhone(masked);
}
