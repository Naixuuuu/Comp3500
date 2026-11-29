/**
 * The only place that talks HTTP.
 *
 * The session token is held in memory and never written to localStorage: a token in localStorage
 * survives the tab and is readable by any script on the origin, which is a poor trade for the
 * convenience of staying signed in across a reload.
 */

let token = null;
let onUnauthorized = () => {};

export function setToken(value) { token = value; }
export function getToken() { return token; }
export function clearToken() { token = null; }
export function setUnauthorizedHandler(fn) { onUnauthorized = fn; }

async function request(method, path, body) {
  const res = await fetch(path, {
    method,
    headers: {
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }

  if (res.status === 401 && token) {
    clearToken();
    onUnauthorized();
  }
  if (!res.ok) {
    const err = new Error((data && (data.message || data.error)) || `HTTP ${res.status}`);
    err.code = data && data.error;
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // auth
  requestOtp: (username, password) => request('POST', '/api/auth/request-otp', { username, password }),
  verify: (challengeId, code) => request('POST', '/api/auth/verify', { challengeId, code }),
  logout: () => request('POST', '/api/auth/logout'),
  me: () => request('GET', '/api/auth/me'),

  // forms
  listForms: () => request('GET', '/api/forms'),
  getForm: (id) => request('GET', `/api/forms/${id}`),
  vote: (id, optionId) => request('POST', `/api/forms/${id}/vote`, { optionId }),
  receipt: (code) => request('GET', `/api/receipt/${encodeURIComponent(code)}`),

  // results (closed forms only)
  results: (id) => request('GET', `/api/results/${id}`),

  // administration
  adminDetail: (id) => request('GET', `/api/admin/forms/${id}`),
  createForm: (payload) => request('POST', '/api/admin/forms', payload),
  updateForm: (id, payload) => request('PATCH', `/api/admin/forms/${id}`, payload),
  deleteForm: (id) => request('DELETE', `/api/admin/forms/${id}`),
  addOption: (id, payload) => request('POST', `/api/admin/forms/${id}/options`, payload),
  updateOption: (id, payload) => request('PATCH', `/api/admin/options/${id}`, payload),
  deleteOption: (id) => request('DELETE', `/api/admin/options/${id}`),
  openForm: (id) => request('POST', `/api/admin/forms/${id}/open`),
  closeForm: (id) => request('POST', `/api/admin/forms/${id}/close`),
  live: (id) => request('GET', `/api/admin/forms/${id}/live`),
  audit: (limit = 100) => request('GET', `/api/admin/audit?limit=${limit}`),
};
