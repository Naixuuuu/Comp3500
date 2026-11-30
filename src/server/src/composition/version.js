/**
 * The delivered build's version, read from the server package manifest (VERSIONS.md).
 *
 * One source for the number the process prints at start-up and the number the browser client shows in
 * its footer: the manifest's `version` field, which VERSIONS.md requires to equal the tag without its
 * leading `v`. The composition root passes the value to the edge so a reviewer can answer "which build
 * am I looking at" from the running system and from a screenshot.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PACKAGE_MANIFEST_PATH = fileURLToPath(new URL('../../package.json', import.meta.url));

export function readServerVersion() {
  try {
    const manifest = JSON.parse(readFileSync(PACKAGE_MANIFEST_PATH, 'utf8'));
    return typeof manifest.version === 'string' && manifest.version.length > 0
      ? manifest.version
      : 'unknown';
  } catch {
    return 'unknown';
  }
}
