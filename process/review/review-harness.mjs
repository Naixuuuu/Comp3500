/**
 * A review harness for round 2 — NOT the product client.
 *
 * The delivered system is a server that answers JSON; the browser client is a later artefact. This
 * harness exists so a reviewer can exercise the delivered server from a page instead of from curl.
 * It is a static page plus a same-origin proxy to the API, so the browser's fetch and cookies work.
 *
 * It is in _build/ and git-ignored on purpose: it is a review aid, not a deliverable, and it must not
 * be mistaken for the client the project still owes.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const API = process.env.REVIEW_API ?? 'http://127.0.0.1:3000';
const PORT = Number(process.env.REVIEW_PORT ?? 3080);

async function page() {
  return readFile(join(HERE, 'review.html'), 'utf8');
}

const server = createServer(async (req, res) => {
  if (req.url === '/' || req.url === '/index.html') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(await page());
    return;
  }
  if (req.url.startsWith('/api/')) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    const headers = { 'content-type': req.headers['content-type'] ?? 'application/json' };
    if (req.headers.cookie) headers.cookie = req.headers.cookie;
    try {
      const upstream = await fetch(API + req.url, {
        method: req.method,
        headers,
        body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
      });
      const text = await upstream.text();
      const out = { 'content-type': upstream.headers.get('content-type') ?? 'application/json' };
      const setCookie = upstream.headers.getSetCookie?.() ?? [];
      if (setCookie.length) out['set-cookie'] = setCookie;
      res.writeHead(upstream.status, out);
      res.end(text);
    } catch (e) {
      res.writeHead(502, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ harness_error: String(e) }));
    }
    return;
  }
  res.writeHead(404, { 'content-type': 'application/json' });
  res.end('{"error":"harness: not found"}');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`review harness on http://127.0.0.1:${PORT}/  →  API ${API}`);
  console.log('this is a review aid, not the product client');
});
