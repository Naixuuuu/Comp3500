/**
 * The transport middleware and cookie handling of the HTTP edge.
 *
 * The cookie carries one opaque sign-in reference and nothing else: no account reference, no name, no
 * role. The edge reads it, passes the reference down, and never interprets it (ADR-002). The cookie
 * attributes are the ones ADR-010 fixes: `HttpOnly`, `SameSite=Lax`, `Path=/`, no expiry — a session
 * cookie the browser discards when the browser session ends.
 *
 * Setting a cookie is writing a response header, so only the emitter module builds the header. This
 * module defines the value and the parser; it writes nothing.
 */

export const SESSION_COOKIE_NAME = 'election_session';

/** Parse a `Cookie` header into a name → value map. Malformed pairs are ignored, never guessed at. */
export function parseCookies(header) {
  const cookies = Object.create(null);
  if (typeof header !== 'string' || header.length === 0) return cookies;
  for (const pair of header.split(';')) {
    const separator = pair.indexOf('=');
    if (separator === -1) continue;
    const name = pair.slice(0, separator).trim();
    if (name.length === 0) continue;
    const rawValue = pair.slice(separator + 1).trim();
    try {
      cookies[name] = decodeURIComponent(rawValue);
    } catch {
      cookies[name] = rawValue;
    }
  }
  return cookies;
}

/** The opaque sign-in reference the request carries, or undefined when it carries none. */
export function readSessionReference(cookieHeader) {
  const value = parseCookies(cookieHeader)[SESSION_COOKIE_NAME];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * The per-request context: the edge translates an Express request into a plain object before any
 * operation sees it. The operation receives the opaque reference and request data, never the request
 * or response object (ADR-006).
 */
export function requestContext(request, _response, next) {
  request.election = { sessionRef: readSessionReference(request.headers?.cookie) };
  next();
}

/** The `Set-Cookie` value for a sign-in reference. Built only by the emitter. */
export function sessionCookieHeader(sessionRef) {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(sessionRef)}; HttpOnly; SameSite=Lax; Path=/`;
}

/**
 * The `Set-Cookie` value that clears the session cookie (operation 17, CR-D24). Same attributes as the
 * setting header and the same name and path, so the browser removes exactly the cookie it was given.
 */
export function clearedSessionCookieHeader() {
  return `${SESSION_COOKIE_NAME}=; Max-Age=0; HttpOnly; SameSite=Lax; Path=/`;
}
