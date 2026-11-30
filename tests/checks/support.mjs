/** Shared locations for the `tests/checks/` checks. Not a test file: importing it runs nothing. */

import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPOSITORY_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** The delivered source tree, or `undefined` when it does not exist. */
export function deliveredSourceRoot(preferred) {
  const candidates = preferred
    ? [preferred]
    : [join(REPOSITORY_ROOT, 'src', 'server', 'src'), join(REPOSITORY_ROOT, 'src')];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return undefined;
}
