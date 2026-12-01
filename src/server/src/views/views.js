/**
 * The views part: the one place a typed operation result becomes an HTTP status and a response body
 * (`docs/07` §3; ADR-006/ADR-007).
 *
 * A view is a representation boundary, not a rule. It has no business rule, imports no project module,
 * never sees the store and never sees a full phone number: the safe view model it receives may contain
 * a phone number only as the domain's masked value type, and the view serialises it with `String()`.
 * Instants arrive as epoch milliseconds and leave as ISO-8601 UTC strings — the representation decision
 * stays here.
 *
 * Every response body is a field whitelist: the renderers below name each wire field explicitly, so a
 * value the design does not allow to cross the boundary cannot leak by being spread from an internal
 * object.
 *
 * **The mode-gated sign-in code (ADR-007).** The simulated composition's renderer for voter sign-in
 * start has a `sign_in_code` member; the release table has no such member at all. The release delivery
 * adapter also returns no plaintext code, so the value is absent twice over: nothing supplies it and
 * nothing would serialise it.
 *
 * An unknown result kind or an unknown operation renders nothing; the emitter treats that as a fault,
 * never as a response the system invents.
 */

/** The status a refusal code maps to. The codes are the specification's sixteen (§3.0). */
const STATUS_BY_REFUSAL = Object.freeze({
  not_administrator: 403,
  wrong_credentials: 401,
  not_signed_in: 401,
  wrong_sign_in_code: 401,
  code_delivery_failed: 502,
  account_not_found: 404,
  form_not_found: 404,
  form_not_open: 409,
  form_closed: 409,
  invalid_option: 422,
  multiple_options: 422,
  already_voted: 409,
  form_has_ballots: 409,
  options_frozen: 409,
  phone_taken: 409,
  final_count_not_available: 409,
  // CR-D41: a closing instant that is not after the opening instant. 409 because it conflicts with
  // the form's STORED opening time - the request itself was well formed.
  closing_time_not_after_opening: 409,
});

/** The success status of the operations that create a record; every other success is 200. */
const CREATED_BY_OPERATION = Object.freeze({
  'create-voting-form': 201,
  'cast-ballot': 201,
  'create-voter-account': 201,
});

export function statusForRefusal(code) {
  return STATUS_BY_REFUSAL[code];
}

function iso(instant) {
  return new Date(instant).toISOString();
}

function maskedPhone(value) {
  // The masked-phone value type exposes only its masked representation; there is nothing else to read.
  return String(value);
}

function serialiseForm(view) {
  return {
    form_ref: view.formRef,
    name: view.name,
    opens_at: iso(view.opensAt),
    closes_at: iso(view.closesAt),
    phase: view.phase,
    remaining_ms: view.remainingMs,
    options: view.options.map((option) => ({
      option_ref: option.optionRef,
      label: option.label,
      position: option.position,
    })),
  };
}

function countBody(view) {
  return {
    form_ref: view.formRef,
    phase: view.phase,
    count:
      view.count === null
        ? null
        : {
            options: view.count.options.map((option) => ({
              option_ref: option.optionRef,
              label: option.label,
              count: option.count,
            })),
          },
  };
}

function deliverySettingsBody(view) {
  return {
    settings: {
      mode: view.settings.mode,
      provider_account_identifier_masked: view.settings.providerAccountIdentifierMasked,
      provider_auth_token_set: view.settings.providerAuthTokenSet,
      sender: view.settings.sender,
      provider_configured: view.settings.providerConfigured,
      code_behaviour: view.settings.codeBehaviour,
    },
  };
}

/** The release table: no member exists for the sign-in code. */
function releaseSuccessRenderers() {
  return Object.freeze({
    'administrator-sign-in': () => ({ signed_in: true, subject: 'administrator' }),
    'voter-sign-in-start': (view) => ({
      signed_in: false,
      subject: 'account',
      masked_phone: maskedPhone(view.maskedPhone),
    }),
    'voter-sign-in-complete': () => ({ signed_in: true, subject: 'account' }),
    'reissue-sign-in-code': (view) => ({ reissued: true, delivery_state: view.deliveryState }),
    'list-voting-forms': (view) => ({
      forms: view.forms.map((form) => ({
        form_ref: form.formRef,
        name: form.name,
        opens_at: iso(form.opensAt),
        closes_at: iso(form.closesAt),
        phase: form.phase,
      })),
    }),
    'view-voting-form': (view) => ({ form: serialiseForm(view) }),
    'view-live-count': (view) => countBody(view),
    'view-final-count': (view) => countBody(view),
    'create-voting-form': (view) => ({ form: serialiseForm(view) }),
    'change-voting-form-options': (view) => ({ form: serialiseForm(view) }),
    'change-voting-form-closing-time': (view) => ({ form: serialiseForm(view) }),
    'delete-voting-form': () => ({ deleted: true }),
    'cast-ballot': () => ({ recorded: true }),
    'create-voter-account': (view) => ({
      account: { name: view.account.name, masked_phone: maskedPhone(view.account.maskedPhone) },
    }),
    'start-registration': (view) => ({
      registration_ref: view.registrationRef,
      masked_phone: maskedPhone(view.maskedPhone),
      ...(view.signInCode === undefined ? {} : { sign_in_code: view.signInCode }),
      ...(typeof view.providerStored === 'boolean' ? { provider_stored: view.providerStored } : {}),
    }),
    'view-delivery-settings': deliverySettingsBody,
    'update-delivery-settings': deliverySettingsBody,
    'sign-out': () => ({ signed_in: false }),
    'read-session': (view) => ({
      signed_in: view.signedIn,
      ...(view.subject === undefined ? {} : { subject: view.subject }),
      ...(view.maskedPhone === undefined ? {} : { masked_phone: maskedPhone(view.maskedPhone) }),
      ...(view.name === undefined ? {} : { name: view.name }),
    }),
  });
}

/**
 * The simulated table: the release table plus the one member whose crossing depends on the release
 * mode (FR-23/FR-26, ADR-007). It is a separate table on purpose — the release serialiser has no code
 * field to forget to leave out.
 */
function simulatedSuccessRenderers() {
  const release = releaseSuccessRenderers();
  return Object.freeze({
    ...release,
    'voter-sign-in-start': (view) => ({
      signed_in: false,
      subject: 'account',
      masked_phone: maskedPhone(view.maskedPhone),
      sign_in_code: view.signInCode,
    }),
  });
}

function createViews(successRenderers) {
  function render(result) {
    if (result === null || typeof result !== 'object') return undefined;

    if (result.kind === 'refusal') {
      const status = statusForRefusal(result.code);
      if (status === undefined) return undefined;
      return {
        status,
        body: { refusal: result.code },
        sessionRef: result.sessionRef,
      };
    }

    if (result.kind === 'input_error') {
      return {
        status: 400,
        body: { error: { kind: 'input_error', detail: result.detail } },
      };
    }

    if (result.kind === 'success') {
      const renderer = successRenderers[result.operation];
      if (renderer === undefined) return undefined;
      return {
        status: CREATED_BY_OPERATION[result.operation] ?? 200,
        body: renderer(result.view),
        sessionRef: result.sessionRef,
        ...(result.clearSession === true ? { clearSession: true } : {}),
      };
    }

    return undefined;
  }

  return Object.freeze({ render });
}

/** The pre-release composition's views: the simulated route is bound, so the code field exists. */
export function createSimulatedViews() {
  return createViews(simulatedSuccessRenderers());
}

/** The release composition's views: no sign-in-code field exists anywhere in the table. */
export function createReleaseViews() {
  return createViews(releaseSuccessRenderers());
}

/**
 * The delivered composition's views (CR-D15): the sign-in code is a member only when the operation's
 * safe view model carries one — that is, only while no provider is configured. When a provider is
 * configured the field is absent and the response cannot carry a code. It is one table rather than
 * two because the delivery mode is now stored and may change while the process runs.
 */
export function createSettingsViews() {
  const release = releaseSuccessRenderers();
  return createViews(
    Object.freeze({
      ...release,
      'voter-sign-in-start': (view) => ({
        signed_in: false,
        subject: 'account',
        masked_phone: maskedPhone(view.maskedPhone),
        ...(view.signInCode === undefined ? {} : { sign_in_code: view.signInCode }),
        ...(typeof view.providerStored === 'boolean' ? { provider_stored: view.providerStored } : {}),
      }),
    }),
  );
}
