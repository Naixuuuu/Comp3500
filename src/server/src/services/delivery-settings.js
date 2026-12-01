/**
 * The delivery-settings application operations (operations 15 and 16; `docs/10-ux-design.md` §15.3;
 * `CR-D15`).
 *
 * Both operations are administrator-only, so their ordered refusal list begins with
 * `not_administrator`; they have no other refusal code. The store holds one row. The read returns the
 * account identifier **masked**, **only whether** a token is set, and the sender and mode in full.
 * The token is never returned in any form. A write accepts the token; an empty value means "leave
 * unchanged" (the same for the identifier and the sender).
 *
 * The application service also provides the one read the identity part and the delivery adapter use
 * to decide the sign-in-code behaviour: while no provider is configured the code is `000000` and is
 * shown; when one is configured the code is random and is delivered by the provider, not shown.
 */

import { OPERATION } from '../identity/operations.js';
import {
  DEFAULT_SIGN_IN_CODE,
  deliveryBehaviour,
  maskProviderAccountIdentifier,
  providerConfigured,
} from '../model/domain/delivery-settings.js';
import { runWithContentionRetry } from '../model/persistence/retry.js';
import { firstRefusalFor, REQUIRED } from './requester-policy.js';
import { inputError, success } from './result.js';

function viewOf(row) {
  const settings = {
    mode: row.mode,
    providerAccountIdentifier: row.provider_account_identifier ?? row.providerAccountIdentifier ?? null,
    providerAuthToken: row.provider_auth_token ?? row.providerAuthToken ?? null,
    sender: row.sender ?? null,
  };
  const behaviour = deliveryBehaviour(settings);
  // `provider_configured` means a complete provider is stored, whether it is active or not; the
  // mode and `code_behaviour` say whether it is in use. This is the field the S12/CR-D15 contract
  // and the verifier read as "the stored provider stays stored".
  const storedProvider = [settings.providerAccountIdentifier, settings.providerAuthToken, settings.sender].every(
    (value) => typeof value === 'string' && value.length > 0,
  );
  return {
    mode: settings.mode,
    providerAccountIdentifierMasked: maskProviderAccountIdentifier(settings.providerAccountIdentifier),
    providerAuthTokenSet: typeof settings.providerAuthToken === 'string' && settings.providerAuthToken.length > 0,
    sender: settings.sender,
    providerConfigured: storedProvider,
    codeBehaviour: behaviour.codeBehaviour,
  };
}

function mergedString(incoming, current) {
  return typeof incoming === 'string' && incoming.length > 0 ? incoming : current;
}

/**
 * @param {{store: object, identity: object, mint: Function}} bindings
 */
export function createDeliverySettingsService({ store, identity, mint }) {
  const repositories = store.repositories;

  /** The raw row, for the composition's code policy and delivery adapter. Not an operation. */
  function readSettings() {
    return repositories.deliverySettings.get();
  }

  function readDeliverySettings({ sessionRef }) {
    const requester = identity.resolveRequester(sessionRef);
    const first = firstRefusalFor({
      requester,
      required: REQUIRED.ADMINISTRATOR,
      operation: OPERATION.VIEW_DELIVERY_SETTINGS,
      mint,
    });
    if (first !== null) return first;
    return success(OPERATION.VIEW_DELIVERY_SETTINGS, { settings: viewOf(repositories.deliverySettings.get()) });
  }

  function updateDeliverySettings({ sessionRef, mode, providerAccountIdentifier, providerAuthToken, sender }) {
    return runWithContentionRetry(async () => {
      const requester = identity.resolveRequester(sessionRef);
      const first = firstRefusalFor({
        requester,
        required: REQUIRED.ADMINISTRATOR,
        operation: OPERATION.UPDATE_DELIVERY_SETTINGS,
        mint,
      });
      if (first !== null) return first;

      const current = repositories.deliverySettings.get();
      const merged = {
        mode,
        providerAccountIdentifier: mergedString(providerAccountIdentifier, current.provider_account_identifier),
        providerAuthToken: mergedString(providerAuthToken, current.provider_auth_token),
        sender: mergedString(sender, current.sender),
      };
      const providerValues = [
        merged.providerAccountIdentifier,
        merged.providerAuthToken,
        merged.sender,
      ].filter((value) => typeof value === 'string' && value.length > 0);
      const completeProvider = providerValues.length === 3;
      // A provider is stored all-or-none, in either mode: a partial provider has no honest
      // active/inactive description and the read screen would otherwise contradict itself.
      if (providerValues.length > 0 && !completeProvider) {
        return inputError(OPERATION.UPDATE_DELIVERY_SETTINGS, 'delivery_settings_incomplete_provider');
      }
      if (merged.mode === 'release' && !completeProvider) {
        // The refusal list for this operation has no code for an incomplete provider, so this is the
        // transport-level input error the interface reference documents (docs/08 §4.16).
        return inputError(OPERATION.UPDATE_DELIVERY_SETTINGS, 'delivery_settings_incomplete_provider');
      }
      store.runTransaction((transaction) => transaction.deliverySettings.update(merged));
      return success(OPERATION.UPDATE_DELIVERY_SETTINGS, { settings: viewOf({ ...merged }) });
    });
  }

  return Object.freeze({ readDeliverySettings, updateDeliverySettings, readSettings });
}

/**
 * The sign-in-code policy of the delivered composition: the fixed default code while no provider is
 * configured; a random code (delivered by the provider, never shown) when one is.
 *
 * @param {{readSettings: Function, random: object}} bindings
 */
export function createSignInCodePolicy({ readSettings, random }) {
  return Object.freeze({
    async nextCode() {
      const row = readSettings();
      // The repository returns snake_case column names; the domain predicate takes the record's
      // field names. Mapping here is what makes an active stored provider actually active for the
      // code policy — the S12 screen and the operations use the same mapping in viewOf.
      const settings = {
        mode: row.mode,
        providerAccountIdentifier: row.provider_account_identifier ?? null,
        providerAuthToken: row.provider_auth_token ?? null,
        sender: row.sender ?? null,
      };
      const providerStored = [
        settings.providerAccountIdentifier,
        settings.providerAuthToken,
        settings.sender,
      ].some((value) => typeof value === 'string' && value.length > 0);
      if (providerConfigured(settings)) {
        return { code: random.signInCode(), visible: false, defaultCode: false, providerStored: true };
      }
      return { code: DEFAULT_SIGN_IN_CODE, visible: true, defaultCode: true, providerStored };
    },
  });
}
