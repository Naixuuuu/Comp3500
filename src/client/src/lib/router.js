/**
 * A hash router for the twelve screens.
 *
 * The routes are client-side only: `docs/08-api.md` v1.2 has no operation for a page and the server has
 * no route for one. The server sees `/` and the built asset paths and nothing else, so the operation
 * list stays exactly the fourteen documented operations.
 *
 * The router also remembers the previous screen: the back control (§3.6 of `docs/10-ux-design.md`)
 * uses it to return to the screen the person actually came from when that screen is known and usable,
 * and falls back to the screen's fixed parent on a fresh load. A reload starts with no previous screen,
 * so the parent is used — never a dead or wrong destination.
 */

import { reactive } from 'vue';

export const router = reactive({
  current: { name: 'home', formRef: undefined, caseName: undefined },
  previous: null,
  /** Increments on every navigation; used as a component key so a screen re-mounts per visit. */
  epoch: 0,
});

const SIMPLE_PATHS = Object.freeze({
  'voter-sign-in': 'voter-sign-in',
  'administrator-sign-in': 'administrator-sign-in',
  'create-form': 'create-form',
  'create-account': 'create-account',
  'reissue-sign-in-code': 'reissue-sign-in-code',
  'delivery-settings': 'delivery-settings',
  register: 'register',
});

export function toHash(route) {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'form':
      return `#/form/${encodeURIComponent(route.formRef)}`;
    case 'manage':
      return `#/form/${encodeURIComponent(route.formRef)}/manage`;
    case 'delete':
      return `#/form/${encodeURIComponent(route.formRef)}/delete`;
    case 'problem':
      return `#/problem/${route.caseName ?? 'page-not-found'}`;
    default:
      return `#/${route.name}`;
  }
}

/**
 * One distinct document title per screen (WCAG 2.4.2, check A23).
 *
 * The v0.5 client set a title per screen and the Vue rewrite lost it: the router never touched
 * `document.title`, so every screen kept the home title from index.html. The verifier caught it as a
 * regression, which is what it was.
 *
 * The titles are unique across screens and each names the system, because that is what the check
 * asserts and what a person sees in a tab strip or a window list.
 */
const SCREEN_TITLES = Object.freeze({
  home: 'Voting forms — Voting system',
  form: 'Voting form — Voting system',
  manage: 'Manage a voting form — Voting system',
  delete: 'Delete a voting form — Voting system',
  'voter-sign-in': 'Voter sign-in — Voting system',
  'administrator-sign-in': 'Administrator sign-in — Voting system',
  'create-form': 'Create a voting form — Voting system',
  'create-account': 'Create a voter account — Voting system',
  'reissue-sign-in-code': 'Re-issue a sign-in code — Voting system',
  'delivery-settings': 'Delivery settings — Voting system',
  register: 'Create your account — Voting system',
});

const PROBLEM_TITLES = Object.freeze({
  'page-not-found': 'Page not found — Voting system',
  'form-not-found': 'Voting form not found — Voting system',
  fault: 'Something went wrong — Voting system',
  network: 'Cannot reach the server — Voting system',
});

function titleFor(route) {
  if (route.name === 'problem') return PROBLEM_TITLES[route.caseName] ?? PROBLEM_TITLES['page-not-found'];
  return SCREEN_TITLES[route.name] ?? SCREEN_TITLES.home;
}

/**
 * Let a screen refine the title once it knows what it is showing — a form's name, for example.
 * Two different forms are two different pages to a reader, so they get two different titles; that is
 * also what makes the titles unique across every captured screen state, which is what check A23 asserts.
 */
export function setPageTitle(label) {
  document.title = typeof label === 'string' && label.length > 0 ? `${label} — Voting system` : document.title;
}

/** Apply the title for the current route. Called wherever `router.current` is set, so no screen can miss it. */
function applyTitle(route) {
  document.title = titleFor(route);
}

function parseHash(hash) {
  const text = hash === '' || hash === '#' ? '#/' : hash;
  if (!text.startsWith('#/')) return { name: 'home', formRef: undefined, caseName: undefined };
  const parts = text
    .slice(2)
    .split('/')
    .filter((part) => part.length > 0);
  if (parts.length === 0) return { name: 'home', formRef: undefined, caseName: undefined };
  if (parts[0] === 'form' && parts[1] !== undefined) {
    const formRef = decodeURIComponent(parts[1]);
    if (parts.length === 2) return { name: 'form', formRef, caseName: undefined };
    if (parts[2] === 'manage') return { name: 'manage', formRef, caseName: undefined };
    if (parts[2] === 'delete') return { name: 'delete', formRef, caseName: undefined };
    return { name: 'problem', formRef: undefined, caseName: 'page-not-found' };
  }
  if (parts[0] === 'problem' && parts[1] !== undefined) {
    return { name: 'problem', formRef: undefined, caseName: parts[1] };
  }
  if (parts.length === 1 && SIMPLE_PATHS[parts[0]] !== undefined) {
    return { name: SIMPLE_PATHS[parts[0]], formRef: undefined, caseName: undefined };
  }
  return { name: 'problem', formRef: undefined, caseName: 'page-not-found' };
}

export function navigate(route) {
  const hash = toHash(route);
  if (location.hash === hash) {
    router.previous = router.current;
    router.current = parseHash(hash);
  applyTitle(router.current);
    applyTitle(router.current);
    router.epoch += 1;
    return;
  }
  location.hash = hash;
}

/** Replace the current history entry (used when a screen redirects to its problem page). */
export function replace(route) {
  const hash = toHash(route);
  history.replaceState(null, '', hash);
  router.previous = router.current;
  router.current = parseHash(hash);
  applyTitle(router.current);
  router.epoch += 1;
}

if (location.hash === '') {
  history.replaceState(null, '', '#/');
}
router.current = parseHash(location.hash);
  applyTitle(router.current);

window.addEventListener('hashchange', () => {
  router.previous = router.current;
  router.current = parseHash(location.hash);
  applyTitle(router.current);
  router.epoch += 1;
});
