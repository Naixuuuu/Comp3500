/**
 * The delivery-settings rules (`docs/10-ux-design.md` §15.3; `docs/08-api.md` operations 15/16).
 *
 * The store holds one `delivery_settings` row. The administrator may configure a text-message
 * provider; while none is configured the sign-in code is the fixed `000000` and the interface
 * discloses it. The token and the provider account identifier are never returned in full: the read
 * view carries a mask for the identifier and only whether a token is set.
 *
 * These functions are pure; the store and the operation envelope belong to the application service.
 */

export const DELIVERY_SETTINGS_KEY = 'delivery';

/** The fixed code of the unconfigured composition (CR-D15). */
export const DEFAULT_SIGN_IN_CODE = '000000';

/** A provider is configured only when the release route is selected and all three values exist. */
export function providerConfigured({ mode, providerAccountIdentifier, providerAuthToken, sender }) {
  return (
    mode === 'release' &&
    typeof providerAccountIdentifier === 'string' &&
    providerAccountIdentifier.length > 0 &&
    typeof providerAuthToken === 'string' &&
    providerAuthToken.length > 0 &&
    typeof sender === 'string' &&
    sender.length > 0
  );
}

/**
 * The mask for the provider account identifier: at most two leading and two trailing characters, at
 * least four asterisks, and never the full value. A short identifier is masked entirely.
 */
export function maskProviderAccountIdentifier(value) {
  if (typeof value !== 'string' || value.length === 0) return null;
  if (value.length <= 6) return '*'.repeat(Math.max(4, value.length));
  return `${value.slice(0, 2)}${'*'.repeat(value.length - 4)}${value.slice(-2)}`;
}

/** What the system will do with the next sign-in code, as the settings screen states it. */
export function deliveryBehaviour(settings) {
  if (providerConfigured(settings)) {
    return {
      providerConfigured: true,
      codeBehaviour: 'random_code_texted',
      signInCodeVisible: false,
      description:
        'A text-message provider is set: a random sign-in code is sent to the account phone number and is not shown on the screen.',
    };
  }
  return {
    providerConfigured: false,
    codeBehaviour: 'default_code_000000',
    signInCodeVisible: true,
    description:
      'No text-message provider is set, so the sign-in code is 000000 and is shown on the sign-in screen — anyone who knows a phone number can sign in to it.',
  };
}
