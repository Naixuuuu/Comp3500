/**
 * The JSON API client.
 *
 * One thin wrapper: it sends the request, parses the response and returns a plain result. It never
 * decides anything: a refusal is `{ ok: false, refusal }` exactly as the server sent it, a transport
 * failure is `{ ok: false, transport: true }`, and a success carries the documented body. The caller
 * maps a refusal code to the message register (`messages.js`); the raw code is never shown to a
 * person (`docs/06-ux-design.md` §4.2).
 */

export async function requestJson(method, path, body) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  let response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { ok: false, transport: true };
  }
  let parsed;
  try {
    parsed = await response.json();
  } catch {
    return { ok: false, transport: true };
  }
  if (typeof parsed?.refusal === 'string') {
    return { ok: false, status: response.status, refusal: parsed.refusal };
  }
  if (parsed?.transport_error !== undefined) {
    return { ok: false, status: response.status, transport: true, transportError: parsed.transport_error };
  }
  if (!response.ok) return { ok: false, status: response.status, transport: true };
  return { ok: true, status: response.status, body: parsed };
}

export const api = Object.freeze({
  signInState: () => requestJson('GET', '/api/sign-in-state'),

  signInAdministrator: (secret) => requestJson('POST', '/api/administrator/sign-in', { secret }),
  startVoterSignIn: (phoneNumber) =>
    requestJson('POST', '/api/voter/sign-in/start', { phone_number: phoneNumber }),
  completeVoterSignIn: (code) => requestJson('POST', '/api/voter/sign-in/complete', { code }),

  listForms: () => requestJson('GET', '/api/forms'),
  viewForm: (formRef) => requestJson('GET', `/api/forms/${encodeURIComponent(formRef)}`),
  createForm: ({ name, opensAt, closesAt }) =>
    requestJson('POST', '/api/forms', { name, opens_at: opensAt, closes_at: closesAt }),
  changeOptions: (formRef, labels) =>
    requestJson('PUT', `/api/forms/${encodeURIComponent(formRef)}/options`, {
      options: labels.map((label) => ({ label })),
    }),
  changeClosingTime: (formRef, closesAt) =>
    requestJson('PUT', `/api/forms/${encodeURIComponent(formRef)}/closing-time`, { closes_at: closesAt }),
  deleteForm: (formRef) => requestJson('DELETE', `/api/forms/${encodeURIComponent(formRef)}`),

  castBallot: (formRef, optionRefs) =>
    requestJson('POST', `/api/forms/${encodeURIComponent(formRef)}/ballots`, { option_refs: optionRefs }),
  liveCount: (formRef) => requestJson('GET', `/api/forms/${encodeURIComponent(formRef)}/live-count`),
  finalCount: (formRef) => requestJson('GET', `/api/forms/${encodeURIComponent(formRef)}/final-count`),

  createAccount: ({ name, phoneNumber }) =>
    requestJson('POST', '/api/accounts', { name, phone_number: phoneNumber }),
  failedSignIns: () => requestJson('GET', '/api/failed-sign-ins'),
  reissueCode: (signInRef) =>
    requestJson('POST', `/api/failed-sign-ins/${encodeURIComponent(signInRef)}/reissue`),
});
