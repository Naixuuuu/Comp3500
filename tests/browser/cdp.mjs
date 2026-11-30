/**
 * A small browser-automation harness over the Chrome DevTools Protocol, for the independent
 * accessibility measurement of the delivered client.
 *
 * It drives a real Chromium browser (the installed Microsoft Edge) over CDP: navigation, real
 * keyboard events, viewport emulation, DOM/CSS/AX-tree reads and screenshots. It exists because the
 * accessibility checks are about the delivered interface in a browser, not about a specification; the
 * numbers in `docs/09-verification.md` are produced by this harness, not copied from the implementer's
 * walkthrough.
 *
 * The protocol client is plain Node: Node 24 has a global WebSocket, so no dependency is added.
 */

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const EDGE_CANDIDATES = [
  process.env.ELECTION_BROWSER_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
];

export function findBrowserExecutable() {
  for (const candidate of EDGE_CANDIDATES) {
    if (typeof candidate === 'string' && existsSync(candidate)) return candidate;
  }
  throw new Error('no Chromium browser found (set ELECTION_BROWSER_PATH)');
}

async function freePort() {
  return new Promise((resolvePort, rejectPort) => {
    const server = net.createServer();
    server.once('error', rejectPort);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolvePort(port));
    });
  });
}

async function waitForHttp(url, timeoutMs = 20_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;
    } catch {
      /* not up yet */
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 100));
  }
  throw new Error(`the browser did not expose ${url} within ${timeoutMs} ms`);
}

/**
 * Launch a browser and open one page target.
 *
 * @param {{headless?: boolean, width?: number, height?: number}} [options]
 * @returns {Promise<{browser: object, page: CdpPage}>}
 */
export async function launchBrowser({ headless = true, width = 1280, height = 900 } = {}) {
  const executable = findBrowserExecutable();
  const remoteDebuggingPort = await freePort();
  const userDataDirectory = mkdtempSync(join(tmpdir(), 'election-browser-'));
  const argumentsList = [
    headless ? '--headless=new' : '--new-window',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-sync',
    '--disable-translate',
    '--mute-audio',
    `--window-size=${width},${height}`,
    `--remote-debugging-port=${remoteDebuggingPort}`,
    `--user-data-dir=${userDataDirectory}`,
    'about:blank',
  ];
  const processHandle = spawn(executable, argumentsList, { stdio: 'ignore', detached: false });
  const baseUrl = `http://127.0.0.1:${remoteDebuggingPort}`;
  const browserProcess = { processHandle, executable, argumentsList };
  try {
    const versionResponse = await waitForHttp(`${baseUrl}/json/version`);
    const version = await versionResponse.json();
    const created = await fetch(`${baseUrl}/json/new?${encodeURIComponent('about:blank')}`, { method: 'PUT' });
    if (!created.ok) throw new Error(`could not create a page target: ${created.status}`);
    const target = await created.json();
    const page = new CdpPage({ webSocketDebuggerUrl: target.webSocketDebuggerUrl, baseUrl, targetId: target.id });
    await page.connect();
    return {
      browser: {
        ...browserProcess,
        baseUrl,
        version,
        userDataDirectory,
        async close() {
          page.closeConnection();
          try {
            if (processHandle.exitCode === null) {
              if (process.platform === 'win32') {
                spawnSync('taskkill', ['/PID', String(processHandle.pid), '/T', '/F'], { encoding: 'utf8' });
              } else {
                processHandle.kill('SIGTERM');
              }
            }
          } catch {
            /* already gone */
          }
          await new Promise((resolveWait) => setTimeout(resolveWait, 300));
          rmSync(userDataDirectory, { recursive: true, force: true, maxRetries: 20, retryDelay: 150 });
        },
      },
      page,
    };
  } catch (error) {
    try {
      processHandle.kill();
    } catch {
      /* ignore */
    }
    rmSync(userDataDirectory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    throw error;
  }
}

/** One CDP page target. */
export class CdpPage {
  constructor({ webSocketDebuggerUrl, targetId }) {
    this.webSocketDebuggerUrl = webSocketDebuggerUrl;
    this.targetId = targetId;
    this.sequence = 0;
    this.pending = new Map();
    this.waiters = [];
    this.closed = false;
  }

  async connect() {
    this.socket = new WebSocket(this.webSocketDebuggerUrl);
    await new Promise((resolveOpen, rejectOpen) => {
      this.socket.addEventListener('open', resolveOpen, { once: true });
      this.socket.addEventListener('error', () => rejectOpen(new Error('the CDP socket failed to open')), { once: true });
    });
    this.socket.addEventListener('message', (event) => {
      let message;
      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }
      if (message.id !== undefined) {
        const entry = this.pending.get(message.id);
        if (entry === undefined) return;
        this.pending.delete(message.id);
        if (message.error !== undefined) entry.reject(new Error(`${entry.method}: ${message.error.message}`));
        else entry.resolve(message.result);
        return;
      }
      for (const waiter of [...this.waiters]) waiter(message);
    });
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('Accessibility.enable');
    await this.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  }

  closeConnection() {
    this.closed = true;
    try {
      this.socket?.close();
    } catch {
      /* ignore */
    }
  }

  send(method, params = {}) {
    if (this.closed) return Promise.reject(new Error(`CDP page is closed (${method})`));
    this.sequence += 1;
    const id = this.sequence;
    const promise = new Promise((resolveSend, rejectSend) => {
      this.pending.set(id, { resolve: resolveSend, reject: rejectSend, method });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
    return promise;
  }

  onEvent(listener) {
    this.waiters.push(listener);
    return () => {
      const index = this.waiters.indexOf(listener);
      if (index >= 0) this.waiters.splice(index, 1);
    };
  }

  /** Evaluate an expression in the page and return its JSON value. */
  async evaluate(expression, { awaitPromise = true } = {}) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails !== undefined) {
      const description = result.exceptionDetails.exception?.description ?? result.exceptionDetails.text;
      throw new Error(`evaluation failed: ${description}`);
    }
    return result.result.value;
  }

  async goto(url) {
    await this.send('Page.navigate', { url });
    await this.waitFor(`document.readyState === 'complete'`, { description: `load ${url}` });
  }

  /** Poll an expression until it is truthy; returns the value. */
  async waitFor(expression, { timeout = 15_000, description = expression, interval = 100 } = {}) {
    const started = Date.now();
    let lastError;
    while (Date.now() - started < timeout) {
      try {
        const value = await this.evaluate(`Boolean(${expression})`);
        if (value === true) return this.evaluate(expression);
      } catch (error) {
        lastError = error;
      }
      await new Promise((resolveWait) => setTimeout(resolveWait, interval));
    }
    throw new Error(`timed out waiting for ${description}${lastError ? ` (${lastError.message})` : ''}`);
  }

  /** Real key event (down and up). `modifiers` uses the CDP bit mask: Alt=1, Ctrl=2, Meta=4, Shift=8. */
  async pressKey(key, { modifiers = 0, code, windowsVirtualKeyCode } = {}) {
    const event = {
      key,
      code: code ?? key,
      modifiers,
      windowsVirtualKeyCode: windowsVirtualKeyCode ?? key.toUpperCase().charCodeAt(0),
      nativeVirtualKeyCode: windowsVirtualKeyCode ?? key.toUpperCase().charCodeAt(0),
    };
    await this.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...event });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
  }

  /** The key events a browser sends for Tab (rawKeyDown is what moves focus). */
  async pressTab({ shift = false } = {}) {
    await this.send('Input.dispatchKeyEvent', {
      type: 'rawKeyDown',
      key: 'Tab',
      code: 'Tab',
      windowsVirtualKeyCode: 9,
      nativeVirtualKeyCode: 9,
      modifiers: shift ? 8 : 0,
    });
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: 'Tab',
      code: 'Tab',
      windowsVirtualKeyCode: 9,
      nativeVirtualKeyCode: 9,
      modifiers: shift ? 8 : 0,
    });
  }

  async pressEnter() {
    await this.send('Input.dispatchKeyEvent', {
      type: 'rawKeyDown',
      key: 'Enter',
      code: 'Enter',
      windowsVirtualKeyCode: 13,
      nativeVirtualKeyCode: 13,
    });
    await this.send('Input.dispatchKeyEvent', {
      type: 'char',
      key: 'Enter',
      code: 'Enter',
      text: '\r',
      unmodifiedText: '\r',
      windowsVirtualKeyCode: 13,
      nativeVirtualKeyCode: 13,
    });
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: 'Enter',
      code: 'Enter',
      windowsVirtualKeyCode: 13,
      nativeVirtualKeyCode: 13,
    });
  }

  /** Space activation for a focused button or radio. */
  async pressSpace() {
    await this.send('Input.dispatchKeyEvent', {
      type: 'rawKeyDown',
      key: ' ',
      code: 'Space',
      text: ' ',
      unmodifiedText: ' ',
      windowsVirtualKeyCode: 32,
      nativeVirtualKeyCode: 32,
    });
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: ' ',
      code: 'Space',
      windowsVirtualKeyCode: 32,
      nativeVirtualKeyCode: 32,
    });
  }

  async typeText(text) {
    await this.send('Input.insertText', { text });
  }

  async screenshot(path) {
    const result = await this.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    mkdirSync(join(path, '..'), { recursive: true });
    writeFileSync(path, Buffer.from(result.data, 'base64'));
  }

  async setViewport(width, height, { deviceScaleFactor = 1, mobile = false } = {}) {
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });
  }

  async clearViewport() {
    await this.send('Emulation.clearDeviceMetricsOverride');
  }

  /** Emulate page zoom by changing the visual viewport scale (used for the 200% text check). */
  async setPageScale(scale) {
    await this.send('Emulation.setPageScaleFactor', { pageScaleFactor: scale });
  }

  async axTree() {
    const result = await this.send('Accessibility.getFullAXTree');
    return result.nodes;
  }

  /** Reload the page so the app starts from a clean in-memory state (same origin). */
  async reload() {
    await this.send('Page.reload', { ignoreCache: false });
    await this.waitFor(`document.readyState === 'complete'`);
  }
}

export { freePort, waitForHttp };
