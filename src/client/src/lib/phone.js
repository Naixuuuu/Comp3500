/**
 * The calling codes the deployment offers — a short, fixed list, not a global country database
 * (`docs/10-ux-design.md` §14.5). The deployment's own code (Hong Kong, 852) is the default.
 *
 * The flag is a committed SVG asset drawn for this project as simple geometry — recognisable
 * approximations, not official flag artwork, with no licence to record and no network fetch. It is
 * **decoration**: the component renders it with `alt=""` and `aria-hidden="true"`, and the option's
 * `aria-label` stays the calling code and the country name only. The reason the emoji was dropped is
 * that Windows ships no flag-emoji font, so a regional-indicator pair renders as the letters `HK`
 * there — the platform the interface is reviewed on — and a fallback that is the default experience
 * is not a fallback.
 */
import auFlag from '../assets/flags/au.svg';
import cnFlag from '../assets/flags/cn.svg';
import gbFlag from '../assets/flags/gb.svg';
import hkFlag from '../assets/flags/hk.svg';
import jpFlag from '../assets/flags/jp.svg';
import sgFlag from '../assets/flags/sg.svg';
import usFlag from '../assets/flags/us.svg';

export const CALLING_CODES = Object.freeze([
  { code: '852', label: 'Hong Kong SAR', flag: hkFlag },
  { code: '86', label: 'China', flag: cnFlag },
  { code: '44', label: 'United Kingdom', flag: gbFlag },
  { code: '1', label: 'United States & Canada', flag: usFlag },
  { code: '61', label: 'Australia', flag: auFlag },
  { code: '65', label: 'Singapore', flag: sgFlag },
  { code: '81', label: 'Japan', flag: jpFlag },
]);

export const DEFAULT_CALLING_CODE = '852';

export function callingCodeEntry(code) {
  return CALLING_CODES.find((entry) => entry.code === code) ?? CALLING_CODES[0];
}
