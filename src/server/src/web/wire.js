/**
 * Request parsing, cookies and the transport-level error type.
 *
 * The presentation layer parses a request and calls one application operation. Two things it must
 * do carefully, because the design's whole test surface depends on them:
 *
 * 1. **Every refusal returns the specification's code verbatim in one documented field** (C-4).
 *    The application returns the code as a value; nothing here renames, abbreviates or composes
 *    it. The response body is `{ "refusal": "<code>" }`.
 * 2. **A transport-level input error is distinguishable from all sixteen stable codes** (C-5).
 *    Malformed JSON, a missing or wrongly typed field, an unparseable instant and an oversized
 *    body are reported under a different field (`transport_error`) with an HTTP status of their
 *    own, before no state changes. Architecture §5.3 records that the specification fixes no
 *    refusal code for malformed creation input.
 *
 * Instants cross the wire as ISO-8601 UTC text with a literal `Z` (`2026-12-01T09:00:00.000Z`).
 * The application and store use integer epoch milliseconds, the domain's instant value type; the
 * conversion belongs here (C-3).
 */

const MAXIMUM_BODY_BYTES = 1024 * 1024;
const ISO_UTC_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const SESSION_COOKIE_NAME = 'election_session';

/** An error in reading the request: not a refusal, and never mistaken for one. */
export class TransportError extends Error {
  constructor(status, kind, message) {
    super(message);
    this.name = 'TransportError';
    this.status = status;
    this.kind = kind;
  }
}

export function malformedRequest(message) {
  return new TransportError(400, 'malformed_request', message);
}

export function readCookie(request, name = SESSION_COOKIE_NAME) {
  const header = request.headers.cookie;
  if (typeof header !== 'string' || header.length === 0) return undefined;
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== name) continue;
    const value = part.slice(separator + 1).trim();
    return value.length === 0 ? undefined : value;
  }
  return undefined;
}

/**
 * The session cookie: an opaque sign-in reference, scoped to the browser session. It carries no
 * expiry (ADR-7), is HTTP-only, and is not a persistent credential the client can read.
 */
export function sessionCookie(signInRef) {
  return `${SESSION_COOKIE_NAME}=${signInRef}; Path=/; HttpOnly; SameSite=Lax`;
}

/** Read and parse the JSON request body. An empty body is an empty object. */
export function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    request.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > MAXIMUM_BODY_BYTES) {
        fail(new TransportError(413, 'body_too_large', 'the request body is too large'));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('error', () => fail(malformedRequest('the request body could not be read')));
    request.on('end', () => {
      if (settled) return;
      settled = true;
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (text.length === 0) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(text);
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(malformedRequest('the request body must be a JSON object'));
          return;
        }
        resolve(parsed);
      } catch {
        reject(malformedRequest('the request body is not valid JSON'));
      }
    });
  });
}

/** A required non-empty string field. */
export function requireString(body, field) {
  const value = body[field];
  if (typeof value !== 'string' || value.length === 0) {
    throw malformedRequest(`the "${field}" field is required and must be a non-empty string`);
  }
  return value;
}

/** A required instant field: ISO-8601 UTC text, converted to the domain's epoch milliseconds. */
export function requireInstant(body, field) {
  const text = requireString(body, field);
  if (!ISO_UTC_INSTANT.test(text)) {
    throw malformedRequest(
      `the "${field}" field must be an ISO-8601 UTC instant such as 2026-12-01T09:00:00.000Z`,
    );
  }
  const value = Date.parse(text);
  if (Number.isNaN(value)) {
    throw malformedRequest(`the "${field}" field is not a valid instant`);
  }
  return value;
}

/**
 * The option references a ballot named. The field is optional: a request that names no option must
 * still reach the operation and be refused with `invalid_option` (AC-4.3, C-5), so an absent field
 * is an empty list, not a transport error. A wrongly typed element is a transport error.
 */
export function optionalStringArray(body, field) {
  const value = body[field];
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    throw malformedRequest(`the "${field}" field must be an array of strings`);
  }
  for (const element of value) {
    if (typeof element !== 'string' || element.length === 0) {
      throw malformedRequest(`every element of "${field}" must be a non-empty string`);
    }
  }
  return value;
}

/**
 * The option set a change operation supplies: an array of `{ "label": "..." }` objects. The
 * position is the array order; the client does not send one. There is no minimum and no label
 * uniqueness rule (gaps G-7, G-11).
 */
export function requireOptionLabels(body, field) {
  const value = body[field];
  if (!Array.isArray(value)) {
    throw malformedRequest(`the "${field}" field must be an array of { "label": ... } objects`);
  }
  return value.map((element) => {
    if (element === null || typeof element !== 'object' || Array.isArray(element)) {
      throw malformedRequest(`every element of "${field}" must be an object`);
    }
    const label = element.label;
    if (typeof label !== 'string' || label.length === 0) {
      throw malformedRequest(`every element of "${field}" needs a non-empty "label" string`);
    }
    return label;
  });
}

/** Render one epoch-millisecond instant as ISO-8601 UTC text. */
export function formatInstant(epochMilliseconds) {
  return new Date(epochMilliseconds).toISOString();
}
