/**
 * TST-38, Check A — the structural boundary check for C-4 (B-1a, B-2, and the static half of B-1b).
 *
 * What it does, from `docs/04-architecture.md` §4.3:
 *   1. classifies every source file under the checked root into exactly one of the eight parts;
 *   2. reads and resolves every module import statically — an unresolved import, or a dynamic
 *      import whose target is not a literal, fails closed (no skip);
 *   3. enforces the permitted-edge table of `docs/04-architecture.md` §2.3, the Express rule (B-2),
 *      the persistence/storage-driver rule (B-1a), the ports rule and the adapter rule;
 *   4. requires exactly one response-writing module (the emitter) and requires it to be in the edge.
 *
 * It is deliberately independent of the runtime: it never starts the server. It takes a root path,
 * so the recorded negative runs can run it against a *copy* of the delivered tree with one deliberate
 * boundary violation injected — the delivered `src/` is not edited.
 *
 * CLI:
 *   node tests/checks/check-a-boundary.mjs [--root <dir>] [--json]
 *
 * Exit code 0 = no violations. Exit code 1 = violations (printed with file, line, rule, message).
 *
 * Readings recorded because the documents leave them to the implementation:
 *   - "Provisional location is provisional" (docs/07 §4): the part map below is the convention
 *     the implementation was told it may adjust. If the delivered tree uses other directory names,
 *     this map must be extended to the delivered layout — the eight parts remain the contract and a
 *     file that matches no part is a violation, never a skip.
 *   - Imports within a part are permitted in every part. The documented prohibitions are on
 *     *cross-part* edges; a part importing its own sibling module is still inside that part.
 *   - The domain imports nothing: no project module outside itself, no Node built-in, no npm package.
 *     The views import no project module outside themselves. These are the "nothing project-specific"
 *     and "pure" statements of docs/04 §2.3.
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** The eight parts of `docs/04-architecture.md` §2.1–2.2. */
export const PARTS = Object.freeze([
  'edge',
  'views',
  'identity',
  'services',
  'domain',
  'persistence',
  'ports-adapters',
  'composition',
]);

/**
 * The part map. Exact file paths use forward slashes relative to the checked root. The map is
 * ordered and each rule must match exactly one part (a file matching two rules is a violation).
 */
const PART_RULES = Object.freeze([
  { part: 'edge', match: (p) => p === 'web' || p.startsWith('web/') },
  { part: 'views', match: (p) => p === 'views' || p.startsWith('views/') },
  { part: 'identity', match: (p) => p === 'identity' || p.startsWith('identity/') },
  { part: 'services', match: (p) => p === 'services' || p.startsWith('services/') },
  { part: 'domain', match: (p) => p.startsWith('model/domain/') },
  { part: 'persistence', match: (p) => p.startsWith('model/persistence/') },
  {
    part: 'ports-adapters',
    match: (p) => p === 'ports' || p.startsWith('ports/') || p === 'adapters' || p.startsWith('adapters/'),
  },
  {
    part: 'composition',
    match: (p) => p === 'main.js' || p === 'main.mjs' || p === 'composition' || p.startsWith('composition/'),
  },
]);

/**
 * The permitted internal edges of `docs/04-architecture.md` §2.3. Same-part edges are always
 * permitted and are not listed.
 */
const PERMITTED_EDGES = Object.freeze({
  edge: new Set(['views', 'services', 'identity']),
  views: new Set(),
  identity: new Set(['domain', 'persistence', 'ports-adapters']),
  services: new Set(['identity', 'domain', 'persistence', 'ports-adapters']),
  domain: new Set(),
  persistence: new Set(['domain']),
  'ports-adapters': new Set(['domain']),
  composition: new Set(['edge', 'views', 'identity', 'services', 'domain', 'persistence', 'ports-adapters']),
});

/**
 * External module policy, derived from the documented prohibitions (docs/04 §2.3, ADR-006):
 *   - `express` may be imported only by the edge (B-2);
 *   - the storage driver may be imported only by persistence (B-1a);
 *   - package imports are allowed only where external effects live (persistence, ports/adapters);
 *   - Node built-ins are I/O and are forbidden in the pure domain and the representation-only views.
 */
const STORAGE_DRIVER_MODULES = Object.freeze(['node:sqlite', 'sqlite3', 'better-sqlite3', 'node:better-sqlite3']);
const PACKAGE_IMPORT_PARTS = new Set(['persistence', 'ports-adapters']);
const BUILTIN_IMPORT_PARTS = new Set(['edge', 'identity', 'services', 'persistence', 'ports-adapters', 'composition']);

/** Calls that write or set an HTTP response. Pattern from `docs/04-architecture.md` §4.3 item 4. */
const RESPONSE_WRITE = /\.(?:send|json|end|writeHead|sendStatus|setHeader|appendHeader|head|status)\s*\(/g;

const SOURCE_EXTENSIONS = new Set(['.js', '.mjs', '.cjs']);

// ---------------------------------------------------------------------------------------------
// File discovery and classification
// ---------------------------------------------------------------------------------------------

function walk(root, directory = root, files = []) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = join(directory, entry.name);
    if (entry.isDirectory()) {
      walk(root, full, files);
    } else if (SOURCE_EXTENSIONS.has(extname(entry.name))) {
      files.push(full);
    }
  }
  return files;
}

/** Classify one file relative to the checked root. Returns `{part, ambiguous}`. */
export function classifyFile(relativePath) {
  const normalized = relativePath.split(sep).join('/');
  const matches = PART_RULES.filter((rule) => rule.match(normalized)).map((rule) => rule.part);
  const unique = [...new Set(matches)];
  if (unique.length === 1) return { part: unique[0], ambiguous: false };
  if (unique.length > 1) return { part: unique[0], ambiguous: true };
  return { part: undefined, ambiguous: false };
}

// ---------------------------------------------------------------------------------------------
// Import scanning (static; fail closed)
// ---------------------------------------------------------------------------------------------

/** Skip a quoted string or template literal starting at `index`; return the index after it. */
function skipString(source, index, quote) {
  let cursor = index + 1;
  while (cursor < source.length) {
    const character = source[cursor];
    if (character === '\\') {
      cursor += 2;
      continue;
    }
    if (character === quote) return cursor + 1;
    if (quote !== '`' && character === '\n') return cursor; // unterminated single-line string
    cursor += 1;
  }
  return cursor;
}

/**
 * Blank comments and string/template contents, keeping the source length and newlines. A keyword
 * found in the masked text is real code, not a word inside a string or a comment.
 */
function maskSource(source) {
  const characters = [...source];
  const blank = (from, to) => {
    for (let cursor = from; cursor < to && cursor < characters.length; cursor += 1) {
      if (characters[cursor] !== '\n' && characters[cursor] !== '\r') characters[cursor] = ' ';
    }
  };
  let index = 0;
  while (index < source.length) {
    const character = source[index];
    if (character === '/' && source[index + 1] === '/') {
      const newline = source.indexOf('\n', index);
      const end = newline === -1 ? source.length : newline;
      blank(index, end);
      index = end;
      continue;
    }
    if (character === '/' && source[index + 1] === '*') {
      const close = source.indexOf('*/', index + 2);
      const end = close === -1 ? source.length : close + 2;
      blank(index, end);
      index = end;
      continue;
    }
    if (character === "'" || character === '"' || character === '`') {
      const end = skipString(source, index, character);
      blank(index, end);
      index = end;
      continue;
    }
    index += 1;
  }
  return characters.join('');
}

/** Read a quoted specifier at `index`; returns `{value, computed, end}`. */
function readQuoted(source, index) {
  const quote = source[index];
  if (quote !== "'" && quote !== '"' && quote !== '`') return undefined;
  let cursor = index + 1;
  let value = '';
  while (cursor < source.length) {
    const character = source[cursor];
    if (character === '\\') {
      value += source[cursor + 1] ?? '';
      cursor += 2;
      continue;
    }
    if (character === quote) return { value, computed: false, end: cursor + 1 };
    if (character === '$' && quote === '`' && source[cursor + 1] === '{') {
      return { value, computed: true, end: cursor + 1 };
    }
    value += character;
    cursor += 1;
  }
  return { value, computed: false, end: cursor };
}

/**
 * Scan one file for imports. Keywords are located on the masked source, specifiers on the original,
 * so an import statement written inside a string or a comment cannot be mistaken for one.
 *
 * Handles `import … from 'x'`, `import 'x'`, `export … from 'x'`, `import('x')` / `import(expr)` and
 * `require('x')`. A dynamic import whose target is not a literal is reported with `computed: true`
 * and the check fails closed.
 *
 * @returns {{imports: {specifier: string|null, line: number, kind: string, computed?: boolean}[]}}
 */
export function scanImports(source) {
  const masked = maskSource(source);
  const lineStarts = [0];
  for (let index = 0; index < source.length; index += 1) {
    if (source[index] === '\n') lineStarts.push(index + 1);
  }
  const lineOf = (offset) => {
    let low = 0;
    let high = lineStarts.length - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (lineStarts[middle] <= offset) low = middle;
      else high = middle - 1;
    }
    return low + 1;
  };

  const imports = [];
  const keywordPattern = /(^|[^\w$])(import|export|require)\b/g;
  let match;
  while ((match = keywordPattern.exec(masked)) !== null) {
    const keyword = match[2];
    const at = match.index + match[1].length;
    const window = source.slice(at, Math.min(source.length, at + 4000));
    const line = lineOf(at);
    const afterKeyword = window.slice(keyword.length);
    const dynamic = /^\s*\(/.exec(afterKeyword) !== null;

    if (dynamic) {
      const open = keyword.length + afterKeyword.indexOf('(') + 1;
      let cursor = open;
      while (cursor < window.length && /\s/.test(window[cursor])) cursor += 1;
      const literal = readQuoted(window, cursor);
      if (literal === undefined || literal.computed === true) {
        imports.push({ specifier: null, line, kind: 'dynamic', computed: true });
      } else {
        imports.push({ specifier: literal.value, line, kind: keyword === 'require' ? 'require' : 'dynamic' });
      }
      continue;
    }

    if (keyword === 'export') {
      // Only a re-export carries a specifier: `export * from 'x'` or `export { a } from 'x'`.
      const reexport = /^export\s+(?:\*\s*(?:as\s+[\w$]+\s*)?from\s*|\{[^}]*\}\s*from\s*)(['"])([^'"]*)\1/.exec(window);
      if (reexport !== null) imports.push({ specifier: reexport[2], line, kind: 'reexport' });
      continue;
    }

    // A static import: `import x from 'y'`, `import {a} from 'y'`, `import * as n from 'y'`,
    // or the side-effect form `import 'y'`. A `;` inside the prefix means a different statement.
    const rest = afterKeyword;
    const staticMatch = /^\s*(?:[^'";]*?\bfrom\s*)?(['"])([^'"]*)\1/.exec(rest);
    if (staticMatch !== null) {
      imports.push({ specifier: staticMatch[2], line, kind: 'static' });
      continue;
    }
    // `import …` that does not yield a static specifier, but has a `from` before the statement ends,
    // is fail-closed: a form this checker cannot read statically is not skipped.
    const statement = rest.split(';')[0];
    if (/\bfrom\b/.test(statement)) {
      imports.push({ specifier: null, line, kind: 'static', computed: true });
    }
  }
  return { imports };
}

// ---------------------------------------------------------------------------------------------
// Resolution
// ---------------------------------------------------------------------------------------------

function isRelativeSpecifier(specifier) {
  return specifier.startsWith('./') || specifier.startsWith('../') || specifier.startsWith('/');
}

/** Resolve a relative specifier to an existing file under `root`; returns undefined when unresolved. */
export function resolveInternalFile(fromFile, specifier, root) {
  const base = resolve(dirname(fromFile), specifier);
  const candidates = [base, `${base}.js`, `${base}.mjs`, `${base}.cjs`, join(base, 'index.js'), join(base, 'index.mjs')];
  for (const candidate of candidates) {
    try {
      if (existsSync(candidate) && statSync(candidate).isFile()) {
        const relativeToRoot = relative(root, candidate);
        if (relativeToRoot.startsWith('..')) return undefined;
        return candidate;
      }
    } catch {
      /* fall through */
    }
  }
  return undefined;
}

function packageName(specifier) {
  if (specifier.startsWith('node:')) return specifier;
  const segments = specifier.split('/');
  return specifier.startsWith('@') ? `${segments[0]}/${segments[1]}` : segments[0];
}

// ---------------------------------------------------------------------------------------------
// The check
// ---------------------------------------------------------------------------------------------

/**
 * Run Check A.
 * @param {{root: string, responseWritePattern?: RegExp}} options
 * @returns {{ok: boolean, files: number, violations: object[], parts: Record<string, string[]>, emitter: string|undefined}}
 */
export function runCheckA({ root, responseWritePattern = RESPONSE_WRITE } = {}) {
  const violations = [];
  const violation = (file, line, rule, message) => violations.push({ file, line, rule, message });

  if (!existsSync(root) || !statSync(root).isDirectory()) {
    return {
      ok: false,
      files: 0,
      violations: [{ file: root, line: 0, rule: 'ROOT-MISSING', message: 'the checked source root does not exist' }],
      parts: {},
      emitter: undefined,
    };
  }

  const absoluteFiles = walk(root);
  const filesByPart = {};
  const partOf = new Map();
  const relativeOf = new Map();

  for (const absolute of absoluteFiles) {
    const rel = relative(root, absolute).split(sep).join('/');
    relativeOf.set(absolute, rel);
    const classification = classifyFile(rel);
    if (classification.part === undefined) {
      violation(rel, 1, 'R-UNCLASSIFIED', 'the file matches no declared part of the eight-part architecture');
      continue;
    }
    if (classification.ambiguous) {
      violation(rel, 1, 'R-AMBIGUOUS-CLASS', `the file matches more than one part: ${classification.part}`);
      continue;
    }
    partOf.set(absolute, classification.part);
    (filesByPart[classification.part] ??= []).push(rel);
  }

  // Per-file scans: imports, external policy, response writing.
  const responseWriters = [];
  const importedFiles = new Map(); // absolute file -> {importers:Set}

  for (const absolute of absoluteFiles) {
    const rel = relativeOf.get(absolute);
    const part = partOf.get(absolute);
    if (part === undefined) continue;
    let source;
    try {
      source = readFileSync(absolute, 'utf8');
    } catch (error) {
      violation(rel, 1, 'R-UNREADABLE', `the file could not be read: ${error.message}`);
      continue;
    }

    // Response-writing scan (static half of B-1b).
    const writes = [...source.matchAll(new RegExp(responseWritePattern.source, responseWritePattern.flags))];
    if (writes.length > 0) {
      const line = source.slice(0, writes[0].index).split('\n').length;
      responseWriters.push({ file: rel, line, count: writes.length });
    }

    const { imports } = scanImports(source);
    for (const entry of imports) {
      if (entry.specifier === null) {
        violation(
          rel,
          entry.line,
          entry.kind === 'dynamic' ? 'R-DYNAMIC-IMPORT' : 'R-UNRESOLVED-IMPORT-STATEMENT',
          'a module import is not a static string literal; the check fails closed rather than skipping it',
        );
        continue;
      }
      const specifier = entry.specifier;
      if (isRelativeSpecifier(specifier)) {
        const target = resolveInternalFile(absolute, specifier, root);
        if (target === undefined) {
          violation(rel, entry.line, 'R-UNRESOLVED-IMPORT', `cannot resolve '${specifier}' to a file under the checked root`);
          continue;
        }
        const targetPart = partOf.get(target);
        const targetRel = relativeOf.get(target);
        if (!importedFiles.has(target)) importedFiles.set(target, { importers: new Set() });
        importedFiles.get(target).importers.add(rel);
        if (targetPart === undefined) {
          violation(rel, entry.line, 'R-IMPORT-UNCLASSIFIED', `imports '${specifier}' (${targetRel}), which is not classified`);
          continue;
        }
        if (targetPart !== part && !PERMITTED_EDGES[part].has(targetPart)) {
          violation(
            rel,
            entry.line,
            'R-PART-EDGE',
            `${part} may not import ${targetPart} (docs/04 §2.3): '${specifier}'`,
          );
        }
        continue;
      }

      // External: built-in or package.
      if (specifier.startsWith('node:') || specifier === 'fs' || specifier === 'path' || specifier === 'http') {
        if (!BUILTIN_IMPORT_PARTS.has(part)) {
          violation(rel, entry.line, 'R-BUILTIN-IMPORT', `${part} may not import the Node built-in '${specifier}'`);
        }
        if (specifier === 'node:sqlite' && part !== 'persistence') {
          violation(rel, entry.line, 'R-STORAGE-DRIVER', `the storage driver may be imported only by persistence, not by ${part}`);
        }
        continue;
      }
      const dependency = packageName(specifier);
      if (dependency === 'express') {
        if (part !== 'edge') {
          violation(rel, entry.line, 'R-EXPRESS', `Express may be imported only by the edge (B-2), not by ${part}`);
        }
        continue;
      }
      if (STORAGE_DRIVER_MODULES.includes(dependency)) {
        if (part !== 'persistence') {
          violation(rel, entry.line, 'R-STORAGE-DRIVER', `the storage driver '${dependency}' may be imported only by persistence`);
        }
        continue;
      }
      if (!PACKAGE_IMPORT_PARTS.has(part)) {
        violation(
          rel,
          entry.line,
          'R-PACKAGE-IMPORT',
          `the package '${dependency}' is imported by ${part}; external packages belong to persistence or ports/adapters`,
        );
      }
    }
  }

  // Single emission path: exactly one module writes responses, and it is the edge's emitter.
  const emitter = responseWriters.length === 1 ? responseWriters[0].file : undefined;
  if (responseWriters.length === 0) {
    violation('(edge)', 1, 'R-EMITTER-MISSING', 'no response-writing module was found; the delivered edge could not answer a request');
  } else if (responseWriters.length > 1) {
    for (const writer of responseWriters.slice(1)) {
      violation(
        writer.file,
        writer.line,
        'R-EMITTER',
        `more than one response-writing module exists; only the single emitter may write a response (found ${responseWriters.length})`,
      );
    }
  } else if (partOf.get(join(root, emitter.split('/').join(sep))) !== 'edge') {
    violation(emitter, responseWriters[0].line, 'R-EMITTER', 'the single response-writing module must be in the edge');
  }

  // Ports rule: adapter implementations may import port definitions; no other part may import adapter
  // implementations except composition (wiring) and adapters themselves.
  for (const [target, record] of importedFiles) {
    const targetPart = partOf.get(target);
    const targetRel = relativeOf.get(target);
    if (targetPart !== 'ports-adapters') continue;
    const isAdapter = targetRel.startsWith('adapters/');
    const isPort = targetRel.startsWith('ports/');
    for (const importerRel of record.importers) {
      const importerPart = classifyFile(importerRel).part;
      if (importerPart === undefined) continue;
      if (isPort && !['identity', 'services', 'composition', 'ports-adapters'].includes(importerPart)) {
        violation(importerRel, 1, 'R-PORT-IMPORT', `port definitions may be imported only by identity, services, adapters and composition; not by ${importerPart}`);
      }
      if (isAdapter && !['composition', 'ports-adapters'].includes(importerPart)) {
        violation(importerRel, 1, 'R-ADAPTER-IMPORT', `adapter implementations may be imported only by the composition root; not by ${importerPart}`);
      }
    }
  }

  // Part-level cycles: no cycle across parts (docs/04 §4.3 item 3).
  const partGraph = new Map(PARTS.map((part) => [part, new Set()]));
  for (const [absolute, part] of partOf) {
    const source = readFileSync(absolute, 'utf8');
    for (const entry of scanImports(source).imports) {
      if (entry.specifier === null || !isRelativeSpecifier(entry.specifier)) continue;
      const target = resolveInternalFile(absolute, entry.specifier, root);
      if (target === undefined) continue;
      const targetPart = partOf.get(target);
      if (targetPart !== undefined && targetPart !== part) partGraph.get(part).add(targetPart);
    }
  }
  const visiting = new Set();
  const visited = new Set();
  const stack = [];
  const detectCycle = (part) => {
    if (visiting.has(part)) {
      const cycle = [...stack.slice(stack.indexOf(part)), part].join(' -> ');
      violation(part, 1, 'R-PART-CYCLE', `a dependency cycle between parts exists: ${cycle}`);
      return true;
    }
    if (visited.has(part)) return false;
    visiting.add(part);
    stack.push(part);
    let found = false;
    for (const next of partGraph.get(part) ?? []) {
      if (detectCycle(next)) found = true;
    }
    stack.pop();
    visiting.delete(part);
    visited.add(part);
    return found;
  };
  for (const part of PARTS) detectCycle(part);

  return {
    ok: violations.length === 0,
    files: absoluteFiles.length,
    violations,
    parts: filesByPart,
    emitter,
    responseWriters,
  };
}

// ---------------------------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------------------------

function defaultSourceRoot() {
  const here = dirname(fileURLToPath(import.meta.url));
  const repositoryRoot = resolve(here, '..', '..');
  const serverSource = join(repositoryRoot, 'src', 'server', 'src');
  if (existsSync(serverSource)) return serverSource;
  const sourceRoot = join(repositoryRoot, 'src');
  if (existsSync(sourceRoot)) return sourceRoot;
  return serverSource;
}

function main(argv) {
  let root = undefined;
  let json = false;
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--root') root = argv[++index];
    else if (argv[index] === '--json') json = true;
  }
  root = root === undefined ? defaultSourceRoot() : resolve(root);
  const result = runCheckA({ root });
  if (json) {
    console.log(JSON.stringify({ root, ...result }, null, 2));
  } else {
    console.log(`TST-38 Check A — structural boundary check`);
    console.log(`root: ${root}`);
    console.log(`files: ${result.files}`);
    console.log(`emitter: ${result.emitter ?? '(none)'}`);
    for (const part of PARTS) console.log(`  ${part}: ${(result.parts[part] ?? []).length} file(s)`);
    if (result.violations.length === 0) {
      console.log('RESULT: PASS — no boundary violation');
    } else {
      console.log(`RESULT: FAIL — ${result.violations.length} violation(s)`);
      for (const entry of result.violations) {
        console.log(`  [${entry.rule}] ${entry.file}:${entry.line} — ${entry.message}`);
      }
    }
  }
  process.exit(result.ok ? 0 : 1);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2));
}
