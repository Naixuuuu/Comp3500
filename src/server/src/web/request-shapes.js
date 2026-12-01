/**
 * The edge's request-shape validation.
 *
 * This is transport work, not a rule: it decides whether a request is *shaped* like the documented
 * request, and it produces the typed input the operation consumes. It decides no entitlement, no
 * phase, no order of refusals and no business outcome. A request that does not have the documented
 * shape is a **transport-level input error** — it changes nothing, it is not one of the sixteen
 * refusal codes, and it is never used in place of an ordered refusal (`docs/07` §7).
 *
 * Values are validated, not normalised: a phone number is passed through exactly as typed (ADR-011
 * fixes exact-text matching), a name is not trimmed, and the only conversion is the documented
 * ISO-8601 UTC instant text into the epoch-millisecond instant the rule parts use.
 */

const MAXIMUM_SHORT_TEXT = 200;
const MAXIMUM_LONG_TEXT = 500;
const MAXIMUM_SECRET_TEXT = 1000;
const ISO_8601_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

/** A request whose shape is not the documented shape. Not a refusal: no code from the register. */
export class TransportInputError extends Error {
  constructor(detail) {
    super(`transport-level input error: ${detail}`);
    this.name = 'TransportInputError';
    this.detail = detail;
  }
}

function requireBody(context) {
  const body = context.body;
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new TransportInputError('body');
  }
  return body;
}

function requireText(value, detail, maximumLength = MAXIMUM_LONG_TEXT) {
  if (typeof value !== 'string' || value.length === 0) throw new TransportInputError(detail);
  if (value.length > maximumLength) throw new TransportInputError(`${detail}.length`);
  return value;
}

function requireOptionalTextArray(value, detail) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new TransportInputError(detail);
  return value.map((item, index) => requireText(item, `${detail}[${index}]`, MAXIMUM_LONG_TEXT));
}

function requireTextArray(value, detail) {
  if (!Array.isArray(value)) throw new TransportInputError(detail);
  return value.map((item, index) => requireText(item, `${detail}[${index}]`, MAXIMUM_LONG_TEXT));
}

function requireInstant(value, detail) {
  if (typeof value !== 'string' || !ISO_8601_UTC.test(value)) throw new TransportInputError(detail);
  const instant = Date.parse(value);
  if (!Number.isSafeInteger(instant)) throw new TransportInputError(detail);
  return instant;
}

function requirePathReference(context, detail) {
  return requireText(context.params?.['form_ref'], detail, MAXIMUM_SHORT_TEXT);
}

/**
 * The separators the documented phone input ignores: ASCII spaces, hyphens, parentheses and dots.
 * The edge validates the shape; the canonical form is computed by the rule part through the domain's
 * one canonicalisation function (`ADR-011` Amendment 2).
 */
function phoneDigits(value) {
  return value.replace(/[ \t\r\n\-().]/g, '');
}

function requireCallingCode(value) {
  if (typeof value !== 'string' || !/^\d{1,3}$/.test(value)) {
    throw new TransportInputError('body.calling_code');
  }
  return value;
}

function requireNationalNumber(value) {
  if (typeof value !== 'string') throw new TransportInputError('body.national_number');
  const digits = phoneDigits(value);
  if (!/^\d{2,15}$/.test(digits)) throw new TransportInputError('body.national_number');
  return value;
}

function requirePhoneParts(body) {
  const callingCode = requireCallingCode(body.calling_code);
  const nationalNumber = requireNationalNumber(body.national_number);
  const totalDigits = callingCode.length + phoneDigits(nationalNumber).length;
  if (totalDigits < 4 || totalDigits > 15) {
    throw new TransportInputError('body.national_number');
  }
  return { callingCode, nationalNumber };
}

function requireOptionalText(value, detail, maximumLength = MAXIMUM_LONG_TEXT) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new TransportInputError(detail);
  if (value.length > maximumLength) throw new TransportInputError(`${detail}.length`);
  return value;
}

function requireDeliveryMode(value) {
  if (value !== 'simulated' && value !== 'release') throw new TransportInputError('body.mode');
  return value;
}

/**
 * The parser table. A parser receives the plain request context and returns the operation's typed
 * input; a missing or misshapen value throws `TransportInputError`.
 */
const PARSERS = Object.freeze({
  administratorSignIn: (context) => {
    const body = requireBody(context);
    return { secret: requireText(body.secret, 'body.secret', MAXIMUM_SECRET_TEXT) };
  },
  voterSignInStart: (context) => {
    const body = requireBody(context);
    return requirePhoneParts(body);
  },
  voterSignInComplete: (context) => {
    const body = requireBody(context);
    return { code: requireText(body.code, 'body.code', MAXIMUM_SECRET_TEXT) };
  },
  reissueSignInCode: (context) => {
    const body = requireBody(context);
    return requirePhoneParts(body);
  },
  listVotingForms: () => ({}),
  viewVotingForm: (context) => ({ formRef: requirePathReference(context, 'params.form_ref') }),
  viewLiveCount: (context) => ({ formRef: requirePathReference(context, 'params.form_ref') }),
  viewFinalCount: (context) => ({ formRef: requirePathReference(context, 'params.form_ref') }),
  createVotingForm: (context) => {
    const body = requireBody(context);
    const shape = {
      name: requireText(body.name, 'body.name', MAXIMUM_LONG_TEXT),
      opensAt: requireInstant(body.opens_at, 'body.opens_at'),
      closesAt: requireInstant(body.closes_at, 'body.closes_at'),
      optionLabels: requireOptionalTextArray(body.options, 'body.options'),
    };
    // CR-D41: a form whose closing instant is not after its opening instant can never open, and the
    // interface used to accept it and then display "Opens 4 Dec · Closes 1 Dec". The phase rule
    // documents such a form as one that never opens (G-6) and the design invented no rule for it -
    // so the request is now refused at the edge instead of being stored as an unreachable form.
    if (shape.closesAt <= shape.opensAt) {
      throw new TransportInputError('body.closes_at: closing_time_not_after_opening');
    }
    return shape;
  },
  changeVotingFormOptions: (context) => {
    const body = requireBody(context);
    return {
      formRef: requirePathReference(context, 'params.form_ref'),
      optionLabels: requireTextArray(body.options, 'body.options'),
    };
  },
  changeVotingFormClosingTime: (context) => {
    const body = requireBody(context);
    return {
      formRef: requirePathReference(context, 'params.form_ref'),
      closesAt: requireInstant(body.closes_at, 'body.closes_at'),
    };
  },
  deleteVotingForm: (context) => ({ formRef: requirePathReference(context, 'params.form_ref') }),
  castBallot: (context) => {
    const body = requireBody(context);
    return {
      formRef: requirePathReference(context, 'params.form_ref'),
      optionRefs: requireTextArray(body.option_refs, 'body.option_refs'),
    };
  },
  startRegistration: (context) => {
    const body = requireBody(context);
    return {
      name: requireText(body.name, 'body.name', MAXIMUM_LONG_TEXT),
      ...requirePhoneParts(body),
    };
  },
  createVoterAccount: (context) => {
    const body = requireBody(context);
    return {
      registrationRef: requireText(body.registration_ref, 'body.registration_ref', MAXIMUM_SHORT_TEXT),
      code: requireText(body.code, 'body.code', MAXIMUM_SECRET_TEXT),
    };
  },
  viewDeliverySettings: () => ({}),
  updateDeliverySettings: (context) => {
    const body = requireBody(context);
    return {
      mode: requireDeliveryMode(body.mode),
      providerAccountIdentifier: requireOptionalText(
        body.provider_account_identifier,
        'body.provider_account_identifier',
        MAXIMUM_LONG_TEXT,
      ),
      providerAuthToken: requireOptionalText(
        body.provider_auth_token,
        'body.provider_auth_token',
        MAXIMUM_SECRET_TEXT,
      ),
      sender: requireOptionalText(body.sender, 'body.sender', MAXIMUM_SHORT_TEXT),
    };
  },
  // Operation 17 takes no input; the request body is ignored and the cookie carries the session.
  signOut: () => ({}),
  // Operation 18 reads the session from the cookie; it takes no input and refuses no one.
  readSession: () => ({}),
});

/**
 * Validate one documented request shape and return the typed input, adding the opaque session
 * reference the edge read from the cookie. The operation identity comes from the catalogue entry.
 */
export function parseRequest(requestKey, context) {
  const parser = PARSERS[requestKey];
  if (parser === undefined) {
    // A catalogue/parser mismatch is a programming defect, not a request problem: it must surface as
    // a fault, never as a refusal or an input error.
    throw new Error(`the edge has no request shape for '${String(requestKey)}'`);
  }
  return { sessionRef: context.sessionRef, ...parser(context) };
}
