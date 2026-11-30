/**
 * The client shell: boot binding, layout, router, session state and navigation.
 *
 * The client is dependency-free ES modules served as static files by the same process that serves
 * the JSON API, so one command runs the whole system. It renders the ten page templates of
 * `docs/06-ux-design.md` §2.1 from the six JSON reads; every decision remains on the server — the
 * sign-in state is a display input, and every operation is still authorised and refused there.
 *
 * Routing is client-side (History API) over the ten documented URLs; the server serves the shell for
 * an extensionless path so a deep link works after a reload. The page title is `{h1} — Voting
 * system` and the skip link is the first focusable element (§2.3, §6.8).
 */

import { api } from './api.js';
import { timerFromBoot } from './countdown.js';
import { el, replace } from './dom.js';
import { RENDER_GRANULARITY_MS } from './format.js';
import { LOADING, TRANSPORT } from './messages.js';
import * as adminPages from './pages-admin.js';
import * as publicPages from './pages-public.js';
import { sessionBar, statusRegion } from './ui.js';

const boot = window.__ELECTION_BOOT__ ?? { timer: { mode: 'real' } };
const timer = timerFromBoot(boot);

/** The documented client observation configuration (C-13 items 4 and 5); not a control. */
window.__ELECTION_CLIENT_OBSERVATION__ = Object.freeze({
  timerMode: timer.mode,
  renderGranularityMs: RENDER_GRANULARITY_MS,
});

const DEFAULT_SESSION = Object.freeze({
  administrator: { signed_in: false },
  voter: { state: 'none', masked_phone: null, delivery_state: null },
  delivery_mode: 'simulated',
});

const routes = [
  { pattern: /^\/$/, loading: LOADING.votingForms, load: (ctx) => publicPages.renderList(ctx) },
  {
    pattern: /^\/forms\/([^/]+)$/,
    loading: LOADING.votingForm,
    load: (ctx, match) => publicPages.renderForm(ctx, decodeURIComponent(match[1])),
  },
  { pattern: /^\/sign-in$/, loading: LOADING.startingSignIn, load: (ctx) => publicPages.renderSignIn(ctx) },
  {
    pattern: /^\/administrator\/sign-in$/,
    loading: LOADING.startingSignIn,
    load: (ctx) => adminPages.renderAdministratorSignIn(ctx),
  },
  {
    pattern: /^\/administrator\/forms\/new$/,
    loading: LOADING.creatingVotingForm,
    load: (ctx) => adminPages.renderFormNew(ctx),
  },
  {
    pattern: /^\/administrator\/forms\/([^/]+)\/manage$/,
    loading: LOADING.votingForm,
    load: (ctx, match) => adminPages.renderFormManage(ctx, decodeURIComponent(match[1])),
  },
  {
    pattern: /^\/administrator\/forms\/([^/]+)\/delete$/,
    loading: LOADING.votingForm,
    load: (ctx, match) => adminPages.renderFormDelete(ctx, decodeURIComponent(match[1])),
  },
  {
    pattern: /^\/administrator\/accounts\/new$/,
    loading: LOADING.creatingAccount,
    load: (ctx) => adminPages.renderAccountNew(ctx),
  },
  {
    pattern: /^\/administrator\/delivery-failures$/,
    loading: LOADING.deliveryFailures,
    load: (ctx) => adminPages.renderDeliveryFailures(ctx),
  },
];

let sessionBarContainer;
let main;
let leaveHandlers = [];

function loadingPage(label) {
  return el('div', { class: 'page', attrs: { role: 'status', 'aria-busy': 'true', 'data-observation': 'loading' } }, [
    el('p', { text: label }),
  ]);
}

function matchRoute(pathname) {
  for (const route of routes) {
    const match = route.pattern.exec(pathname);
    if (match !== null) return { route, match };
  }
  return undefined;
}

function stopPreviousPage() {
  for (const leave of leaveHandlers) {
    try {
      leave();
    } catch {
      // A page cleanup handler must never break navigation.
    }
  }
  leaveHandlers = [];
}

function renderLayout() {
  const skipLink = el('a', { class: 'skip-link', href: '#main', text: 'Skip to main content' });
  sessionBarContainer = el('div', { class: 'session-bar__container' });
  const header = el('header', { class: 'banner' }, [
    el('a', { class: 'banner__home', href: '/', text: 'Voting system' }),
    el('nav', { attrs: { 'aria-label': 'Site' } }, [sessionBarContainer]),
  ]);
  main = el('main', { id: 'main', attrs: { tabindex: '-1' } });
  document.body.replaceChildren(skipLink, header, main);
}

async function refreshSession() {
  const result = await api.signInState();
  if (result.ok) {
    ctx.session = result.body;
  }
  replace(sessionBarContainer, sessionBar(ctx.session));
  return ctx.session;
}

function focusHeading() {
  const heading = main.querySelector('h1');
  if (heading !== null) heading.focus();
}

async function renderCurrent({ statusMessage } = {}) {
  const pathname = window.location.pathname;
  stopPreviousPage();
  const matched = matchRoute(pathname);
  replace(main, loadingPage(matched?.route.loading ?? LOADING.votingForms));
  await refreshSession();

  ctx.path = pathname;
  ctx.query = new URLSearchParams(window.location.search);
  ctx.statusMessage = statusMessage;

  let page;
  try {
    page = matched === undefined ? await publicPages.renderStatusPage(ctx) : await matched.route.load(ctx, matched.match);
  } catch (error) {
    console.error('the client could not render the page', error);
    replace(main, el('div', { class: 'page' }, [
      el('h1', { class: 'page-title', text: 'The page could not be shown' }),
      el('p', { text: TRANSPORT.generic }),
      el('p', {}, [el('a', { href: '/', text: 'Back to voting forms' })]),
    ]));
    return;
  }

  const nodes = [];
  if (statusMessage !== undefined) nodes.push(statusRegion(statusMessage));
  nodes.push(page.node);
  replace(main, nodes);
  document.title = page.title;
  focusHeading();
}

function navigate(path, { replace: replaceHistory = false, statusMessage } = {}) {
  const url = new URL(path, window.location.origin);
  if (replaceHistory) window.history.replaceState({}, '', url);
  else window.history.pushState({}, '', url);
  return renderCurrent({ statusMessage });
}

function interceptLinks() {
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const anchor = event.target instanceof Element ? event.target.closest('a') : null;
    if (anchor === null) return;
    if (anchor.target !== '' && anchor.target !== '_self') return;
    if (anchor.hasAttribute('download')) return;
    const href = anchor.getAttribute('href');
    if (href === null || href.startsWith('#') || href.startsWith('mailto:')) return;
    const url = new URL(href, window.location.origin);
    if (url.origin !== window.location.origin) return;
    event.preventDefault();
    navigate(`${url.pathname}${url.search}`);
  });
}

const ctx = {
  api,
  timer,
  boot,
  session: DEFAULT_SESSION,
  path: '/',
  query: new URLSearchParams(''),
  statusMessage: undefined,
  navigate,
  remount: (statusMessage) => renderCurrent({ statusMessage }),
  refreshSession,
  onLeave: (handler) => leaveHandlers.push(handler),
};

function bootClient() {
  renderLayout();
  replace(sessionBarContainer, sessionBar(DEFAULT_SESSION));
  interceptLinks();
  window.addEventListener('popstate', () => {
    void renderCurrent();
  });
  void renderCurrent();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootClient);
} else {
  bootClient();
}
