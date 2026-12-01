/**
 * The calling codes the deployment offers — a short, fixed list, not a global country database
 * (`docs/10-ux-design.md` §3.7: the design does not add a data dependency the Customer did not ask
 * for). The deployment's own code (Hong Kong, 852) is the default selection. The selector shows the
 * code with its `+`; the request carries the digits only.
 */
export const CALLING_CODES = Object.freeze([
  { code: '852', label: 'Hong Kong' },
  { code: '86', label: 'China' },
  { code: '44', label: 'United Kingdom' },
  { code: '1', label: 'United States and Canada' },
  { code: '61', label: 'Australia' },
  { code: '65', label: 'Singapore' },
  { code: '81', label: 'Japan' },
]);

export const DEFAULT_CALLING_CODE = '852';
