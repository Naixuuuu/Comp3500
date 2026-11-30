/**
 * The browser client's static assets, resolved for the HTTP edge.
 *
 * The client is a separate artefact (`src/client/`, outside the server's checked source tree): plain
 * HTML, CSS and JavaScript with no build step and no framework. It is served by the edge as
 * **transport-level static file delivery**, not as an operation: `docs/04-architecture.md` §2.6 and
 * `docs/07-software-specification.md` §4 both name "static files for a later browser client" as edge
 * responsibility. This module does the lookup and the read; it never writes a response — the single
 * terminal emitter writes every byte, so the single-emission rule (ADR-006) still holds.
 *
 * Two properties are deliberate:
 *
 * - **One document, substituted with the build version.** `index.html` carries a version placeholder;
 *   the served copy substitutes the version the composition root read from the package manifest, so the
 *   footer of a screenshot names the build. The substitution is static-file delivery, not an operation.
 * - **Missing client assets are not an error.** The boundary checks and the recorded negative runs copy
 *   the server tree without the client and start it; when the client directory is absent, the edge falls
 *   through to its terminal not-found handler (a transport 404) instead of failing the start.
 *
 * It imports no Express and matches no operation: the Express router owns the documented routes, and
 * this module is consulted by the terminal emitter only for GET/HEAD requests no route answered.
 */

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extname, resolve, sep } from 'node:path';

/** `src/server/src/web/` → repository `src/client/`. */
const DEFAULT_CLIENT_ROOT = fileURLToPath(new URL('../../../client/', import.meta.url));
/** `src/server/src/web/` → `src/server/package.json`. */
const PACKAGE_MANIFEST_PATH = fileURLToPath(new URL('../../package.json', import.meta.url));

const VERSION_PLACEHOLDER = '__APP_VERSION__';

const CONTENT_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
});

function readManifestVersion() {
  try {
    const manifest = JSON.parse(readFileSync(PACKAGE_MANIFEST_PATH, 'utf8'));
    return typeof manifest.version === 'string' && manifest.version.length > 0
      ? manifest.version
      : 'unknown';
  } catch {
    return 'unknown';
  }
}

function pathFromRequestUrl(requestUrl) {
  if (typeof requestUrl !== 'string' || requestUrl.length === 0) return undefined;
  const questionMark = requestUrl.indexOf('?');
  const pathText = questionMark === -1 ? requestUrl : requestUrl.slice(0, questionMark);
  if (!pathText.startsWith('/')) return undefined;
  let decoded;
  try {
    decoded = decodeURIComponent(pathText);
  } catch {
    return undefined;
  }
  if (decoded.includes('\0')) return undefined;
  if (decoded === '/') return 'index.html';
  const relativePath = decoded.replace(/^\/+/, '');
  const segments = relativePath.split('/');
  if (segments.some((segment) => segment.length === 0 || segment === '.' || segment === '..')) {
    return undefined;
  }
  if (CONTENT_TYPES[extname(relativePath)] === undefined) return undefined;
  return relativePath;
}

/**
 * @param {{clientRoot?: string, version?: string}} options
 * @returns {{version: string, lookup: (requestUrl: string) => (undefined | {status: number,
 *   contentType: string, cacheControl: string, body: Buffer})}}
 */
export function createClientAssets({ clientRoot = DEFAULT_CLIENT_ROOT, version = readManifestVersion() } = {}) {
  const root = resolve(clientRoot);
  const available = existsSync(root);

  function lookup(requestUrl) {
    if (!available) return undefined;
    const relativePath = pathFromRequestUrl(requestUrl);
    if (relativePath === undefined) return undefined;
    const target = resolve(root, relativePath);
    if (target !== root && !target.startsWith(root + sep)) return undefined;

    let body;
    try {
      body = readFileSync(target);
    } catch {
      return undefined;
    }

    // The served document names the build. This is static-file substitution, not a generated
    // operation: the same bytes are served for every request that asks for the document.
    if (relativePath === 'index.html') {
      const document = body.toString('utf8').split(VERSION_PLACEHOLDER).join(version);
      body = Buffer.from(document, 'utf8');
    }

    return Object.freeze({
      status: 200,
      contentType: CONTENT_TYPES[extname(relativePath)],
      cacheControl: 'no-store',
      body,
    });
  }

  return Object.freeze({ version, lookup });
}
