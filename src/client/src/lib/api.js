/**
 * The API client: one function per documented operation, and nothing else.
 *
 * The sixteen functions below are the whole command set of the browser client (`docs/08-api.md` v1.6).
 * Operations 2, 4 and 14 take `calling_code` + `national_number`; the client sends the two fields and does
 * not normalise them (the server owns the canonical form). A response is returned as data; classifying it
 * as success, refusal, transport input error, fault or network failure is the caller's job.
 */

async function request(method, path, body) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  try {
    const response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
    });
    const text = await response.text();
    let data;
    try {
      data = text.length === 0 ? undefined : JSON.parse(text);
    } catch {
      data = undefined;
    }
    return { status: response.status, ok: response.ok, data };
  } catch {
    return { networkError: true };
  }
}

function formPath(formRef, suffix = '') {
  return `/api/voting-forms/${encodeURIComponent(formRef)}${suffix}`;
}

export const operations = Object.freeze({
  // 1 — administrator sign-in
  signInAdministrator(secret) {
    return request('POST', '/api/administrator/sign-in', { secret });
  },
  // 2 — voter sign-in start (calling code + national number)
  startVoterSignIn(callingCode, nationalNumber) {
    return request('POST', '/api/voter/sign-in/start', {
      calling_code: callingCode,
      national_number: nationalNumber,
    });
  },
  // 3 — voter sign-in complete
  completeVoterSignIn(code) {
    return request('POST', '/api/voter/sign-in/complete', { code });
  },
  // 4 — re-issue a sign-in code (calling code + national number)
  reissueSignInCode(callingCode, nationalNumber) {
    return request('POST', '/api/administrator/sign-in-codes/reissue', {
      calling_code: callingCode,
      national_number: nationalNumber,
    });
  },
  // 5 — list voting forms
  listVotingForms() {
    return request('GET', '/api/voting-forms');
  },
  // 6 — view a voting form
  viewVotingForm(formRef) {
    return request('GET', formPath(formRef));
  },
  // 7 — live count
  viewLiveCount(formRef) {
    return request('GET', formPath(formRef, '/live-count'));
  },
  // 8 — final count
  viewFinalCount(formRef) {
    return request('GET', formPath(formRef, '/final-count'));
  },
  // 9 — create a voting form
  createVotingForm({ name, opensAt, closesAt, options }) {
    return request('POST', '/api/voting-forms', {
      name,
      opens_at: opensAt,
      closes_at: closesAt,
      options,
    });
  },
  // 10 — change a voting form's options
  changeVotingFormOptions(formRef, options) {
    return request('PUT', formPath(formRef, '/options'), { options });
  },
  // 11 — change a voting form's closing time
  changeVotingFormClosingTime(formRef, closesAt) {
    return request('PUT', formPath(formRef, '/closing-time'), { closes_at: closesAt });
  },
  // 12 — delete a voting form
  deleteVotingForm(formRef) {
    return request('DELETE', formPath(formRef));
  },
  // 13 — cast a ballot
  castBallot(formRef, optionRefs) {
    return request('POST', formPath(formRef, '/ballots'), { option_refs: optionRefs });
  },
  // 14 — create a voter account (public since CR-16)
  createVoterAccount({ registrationRef, code }) {
    return request('POST', '/api/accounts', {
      registration_ref: registrationRef,
      code,
    });
  },
  // 19 — start a registration (CR-D30): sends/shows a code and stores a pending registration.
  startRegistration({ name, callingCode, nationalNumber }) {
    return request('POST', '/api/registration/start', {
      name,
      calling_code: callingCode,
      national_number: nationalNumber,
    });
  },
  // 15 — read the delivery settings (administrator only)
  viewDeliverySettings() {
    return request('GET', '/api/administrator/delivery-settings');
  },
  // 16 — write the delivery settings (administrator only)
  updateDeliverySettings({ mode, providerAccountIdentifier, providerAuthToken, sender }) {
    return request('PUT', '/api/administrator/delivery-settings', {
      mode,
      provider_account_identifier: providerAccountIdentifier,
      provider_auth_token: providerAuthToken,
      sender,
    });
  },
  // 17 — sign out (CR-D24): ends this session on the server and clears the cookie.
  signOut() {
    return request('POST', '/api/sign-out', {});
  },
  // 18 — read the session (CR-D25): no refusals; anonymous is `signed_in: false`.
  readSession() {
    return request('GET', '/api/session');
  },
});

/**
 * Classify a request result into the interface's cases: success, refusal (with its code), input error
 * (with its detail), fault, network failure, or the unmatched-route transport not-found.
 */
export function classify(result) {
  if (result.networkError === true) return { kind: 'network' };
  const data = result.data;
  if (data !== null && typeof data === 'object') {
    if (typeof data.refusal === 'string') return { kind: 'refusal', code: data.refusal };
    if (data.error !== null && typeof data.error === 'object') {
      if (data.error.kind === 'input_error') {
        return { kind: 'input_error', detail: data.error.detail };
      }
      if (data.error.kind === 'not_found') return { kind: 'transport_not_found' };
    }
  }
  if (result.status === 500) return { kind: 'fault' };
  if (result.ok === true) return { kind: 'success', data };
  return { kind: 'fault' };
}
