/**
 * The calling codes the deployment offers — a short, fixed list, not a global country database
 * (`docs/10-ux-design.md` v3.0 §13.2). The deployment's own code (Hong Kong, 852) is the default.
 *
 * The `flag` is a Unicode regional-indicator pair, not an image: no asset, no licence, no build step,
 * and it degrades to a readable letter pair where the platform has no flag font. It is **decoration**
 * (§13.2): the component renders it with `aria-hidden="true"`, and the `<option>` text stays the
 * calling code and the country name only, so the accessible name never contains the flag.
 */
export const CALLING_CODES = Object.freeze([
  { code: '852', label: 'Hong Kong SAR', flag: '\u{1F1ED}\u{1F1F0}' },
  { code: '86', label: 'China', flag: '\u{1F1E8}\u{1F1F3}' },
  { code: '44', label: 'United Kingdom', flag: '\u{1F1EC}\u{1F1E7}' },
  { code: '1', label: 'United States and Canada', flag: '\u{1F1FA}\u{1F1F8}' },
  { code: '61', label: 'Australia', flag: '\u{1F1E6}\u{1F1FA}' },
  { code: '65', label: 'Singapore', flag: '\u{1F1F8}\u{1F1EC}' },
  { code: '81', label: 'Japan', flag: '\u{1F1EF}\u{1F1F5}' },
]);

export const DEFAULT_CALLING_CODE = '852';

export function callingCodeEntry(code) {
  return CALLING_CODES.find((entry) => entry.code === code) ?? CALLING_CODES[0];
}
