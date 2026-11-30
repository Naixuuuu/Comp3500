/**
 * The masked-phone value type.
 *
 * FR-33 requires every interface that shows a phone number to show a masked one, and FR-32 limits
 * the stored personal data to a name and one phone number. Making the mask a domain value type
 * means the presentation layer never receives the stored text: the application masks the number
 * before it leaves, and this function is the only place the mask shape is decided (ADR-5).
 *
 * Shape (the specification leaves it to design): keep the last two characters visible and replace
 * every other character with `*`. A stored text shorter than five characters is fully masked,
 * because otherwise the "mask" would reveal the whole value for a short number. There is no
 * format rule anywhere in the system (gap G-11, ADR-6), so the mask must work on arbitrary text,
 * not on a digit pattern.
 */

const VISIBLE_CHARACTERS = 2;
const MINIMUM_LENGTH_FOR_VISIBLE_CHARACTERS = 5;

export function maskPhoneNumber(phoneNumber) {
  const text = String(phoneNumber);
  const visible =
    text.length >= MINIMUM_LENGTH_FOR_VISIBLE_CHARACTERS ? VISIBLE_CHARACTERS : 0;
  const maskedLength = text.length - visible;
  return '*'.repeat(maskedLength) + text.slice(maskedLength);
}
