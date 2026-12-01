/**
 * Unit tests for the identity and sign-in-state part: administrator sign-in, voter sign-in start and
 * completion, the delivery-failure path, the re-issue, and the one read the rest of the system gets.
 *
 * The phone input is the amended calling-code plus national-number pair and the lookup is on the
 * canonical value (`ADR-011` Amendment 2); the delivery failure and re-issue paths are unchanged.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createCredentialVerifier, verifyCredential } from '../../src/server/src/adapters/credential-verifier.js';
import { createFailingDelivery, createSimulatedDelivery } from '../../src/server/src/adapters/delivery.js';
import { createIdentityService } from '../../src/server/src/identity/identity.js';
import { REQUESTER } from '../../src/server/src/identity/requester.js';
import {
  createIdentityForTest,
  inspect,
  seedAccount,
  withStore,
} from './helpers.mjs';

const ADMIN_SECRET = 'the-development-administrator-secret';
const CALLING_CODE = '852';
const NATIONAL_NUMBER = '9123 4567';
const MASKED = '+************67';

function identities(store, overrides = {}) {
  return createIdentityForTest(store, {
    verifyCredential: (secret, stored) => verifyCredential(secret, stored),
    ...overrides,
  });
}

test('resolveRequester: no reference, unknown reference, started and completed sign-ins', () => {
  withStore((store) => {
    seedAccount(store);
    store.repositories.signIn.provisionAdministrator(createCredentialVerifier(ADMIN_SECRET));
    const { identity } = identities(store);
    assert.deepEqual(identity.resolveRequester(undefined), { kind: REQUESTER.NONE });
    assert.deepEqual(identity.resolveRequester('unknown'), { kind: REQUESTER.NONE });

    store.runTransaction((transaction) =>
      transaction.signIn.insert({
        signInRef: 'started',
        subjectKind: 'account',
        subjectRef: 'a1',
        state: 'started',
        codeDigest: 'a'.repeat(64),
        deliveryState: 'delivered',
      }),
    );
    assert.equal(identity.resolveRequester('started').kind, REQUESTER.STARTED_VOTER);
    assert.equal(identity.resolveRequester('started').accountRef, 'a1');

    store.runTransaction((transaction) =>
      transaction.signIn.insert({
        signInRef: 'completed',
        subjectKind: 'account',
        subjectRef: 'a1',
        state: 'completed',
        codeDigest: null,
        deliveryState: null,
      }),
    );
    assert.equal(identity.resolveRequester('completed').kind, REQUESTER.COMPLETED_VOTER);
  });
});

test('administrator sign-in: wrong credentials minted wrong_credentials and grant nothing (FR-8)', async () => {
  await withStore(async (store) => {
    store.repositories.signIn.provisionAdministrator(createCredentialVerifier(ADMIN_SECRET));
    const { identity, capability } = identities(store);

    const refusal = await identity.signInAdministrator({ secret: 'wrong' });
    assert.equal(refusal.kind, 'refusal');
    assert.equal(refusal.code, 'wrong_credentials');
    assert.equal(capability.verify(refusal), true, 'the refusal must carry the domain provenance');
    assert.equal(inspect(store, 'SELECT COUNT(*) AS count FROM sign_in')[0].count, 0);

    const success = await identity.signInAdministrator({ secret: ADMIN_SECRET });
    assert.equal(success.kind, 'success');
    assert.match(success.sessionRef, /^[0-9a-f]{32}$/);
    assert.equal(identity.resolveRequester(success.sessionRef).kind, REQUESTER.ADMINISTRATOR);
    const row = inspect(store, 'SELECT subject_kind, subject_ref, state, code_digest, delivery_state FROM sign_in')[0];
    assert.deepEqual({ ...row }, {
      subject_kind: 'administrator',
      subject_ref: 'administrator',
      state: 'completed',
      code_digest: null,
      delivery_state: null,
    });
  });
});

test('administrator sign-in: an unprovisioned store refuses every attempt rather than accepting one', async () => {
  await withStore(async (store) => {
    const { identity } = identities(store);
    const refusal = await identity.signInAdministrator({ secret: ADMIN_SECRET });
    assert.equal(refusal.code, 'wrong_credentials');
  });
});

test('voter sign-in start: the canonical phone value is looked up, separators ignored (ADR-011 Amendment 2)', async () => {
  await withStore(async (store) => {
    seedAccount(store, { phoneNumber: '+85291234567' });
    const { identity } = identities(store);
    for (const nationalNumber of ['9123 4567', '9123-4567', '(9123) 4567', '91234567']) {
      const success = await identity.startVoterSignIn({ callingCode: CALLING_CODE, nationalNumber });
      assert.equal(success.kind, 'success');
      assert.equal(success.sessionRef.length, 32);
      assert.equal(String(success.view.maskedPhone), MASKED);
      assert.match(success.view.signInCode, /^[0-9]{6}$/);
    }
    const signIn = inspect(store, 'SELECT subject_kind, subject_ref, state, code_digest, delivery_state FROM sign_in LIMIT 1')[0];
    assert.equal(signIn.subject_kind, 'account');
    assert.equal(signIn.subject_ref, 'a1');
    assert.equal(signIn.state, 'started');
    assert.equal(signIn.delivery_state, 'delivered');
    assert.match(signIn.code_digest, /^[0-9a-f]{64}$/);
    assert.notEqual(inspect(store, 'SELECT COUNT(*) AS count FROM audit_event')[0].count, 0);
  });
});

test('voter sign-in start: an unmatched canonical value is account_not_found, no code generated', async () => {
  await withStore(async (store) => {
    seedAccount(store, { phoneNumber: '+85291234567' });
    const { identity, capability } = identities(store);
    const attempts = [
      { callingCode: '852', nationalNumber: '9999 0000' },
      { callingCode: '44', nationalNumber: '9123 4567' },
      { callingCode: '853', nationalNumber: '91234567' },
    ];
    for (const attempt of attempts) {
      const refusal = await identity.startVoterSignIn(attempt);
      assert.equal(refusal.code, 'account_not_found');
      assert.equal(capability.verify(refusal), true);
    }
    assert.equal(inspect(store, 'SELECT COUNT(*) AS count FROM sign_in')[0].count, 0);
    assert.equal(inspect(store, 'SELECT COUNT(*) AS count FROM audit_event')[0].count, 0);
  });
});

test('voter sign-in completion: a wrong code changes nothing; the right code completes once (FR-24)', async () => {
  await withStore(async (store) => {
    seedAccount(store);
    const { identity } = identities(store);
    const started = await identity.startVoterSignIn({ callingCode: CALLING_CODE, nationalNumber: NATIONAL_NUMBER });
    const { sessionRef, view } = started;

    const wrong = await identity.completeVoterSignIn({ sessionRef, code: '000000' });
    assert.equal(wrong.code, 'wrong_sign_in_code');
    assert.equal(inspect(store, 'SELECT state FROM sign_in')[0].state, 'started');

    const completed = await identity.completeVoterSignIn({ sessionRef, code: view.signInCode });
    assert.equal(completed.kind, 'success');
    const row = inspect(store, 'SELECT state, code_digest, delivery_state FROM sign_in')[0];
    assert.equal(row.state, 'completed');
    assert.equal(row.code_digest, null);
    assert.equal(row.delivery_state, null);
    assert.equal(identity.resolveRequester(sessionRef).kind, REQUESTER.COMPLETED_VOTER);

    const repeated = await identity.completeVoterSignIn({ sessionRef, code: view.signInCode });
    assert.equal(repeated.kind, 'success');
    assert.equal(inspect(store, 'SELECT state FROM sign_in')[0].state, 'completed');
  });
});

test('voter sign-in completion: a completion with no session is wrong_sign_in_code, not a fault', async () => {
  await withStore(async (store) => {
    const { identity } = identities(store);
    assert.equal((await identity.completeVoterSignIn({ sessionRef: undefined, code: '123456' })).code, 'wrong_sign_in_code');
    assert.equal((await identity.completeVoterSignIn({ sessionRef: 'unknown', code: '123456' })).code, 'wrong_sign_in_code');
  });
});

test('delivery failure: reported, recorded, and the refusal keeps the session (FR-27)', async () => {
  await withStore(async (store) => {
    seedAccount(store);
    const failing = createFailingDelivery({ failAttempts: [1] });
    const { identity, capability } = identities(store, { delivery: failing });

    const refusal = await identity.startVoterSignIn({ callingCode: CALLING_CODE, nationalNumber: NATIONAL_NUMBER });
    assert.equal(refusal.kind, 'refusal');
    assert.equal(refusal.code, 'code_delivery_failed');
    assert.match(refusal.sessionRef, /^[0-9a-f]{32}$/);
    assert.equal(capability.verify(refusal), true);

    const signIn = inspect(store, 'SELECT state, delivery_state FROM sign_in')[0];
    assert.equal(signIn.state, 'started');
    assert.equal(signIn.delivery_state, 'failed');
    const event = inspect(store, 'SELECT event_kind, code_value FROM audit_event')[0];
    assert.equal(event.event_kind, 'sign_in_code_delivery_failed');
    assert.equal(event.code_value, null);

    const completed = await identity.completeVoterSignIn({ sessionRef: refusal.sessionRef, code: '123456' });
    assert.equal(completed.code, 'code_delivery_failed');
    assert.equal(inspect(store, 'SELECT state FROM sign_in')[0].state, 'started');
  });
});

test('re-issue: an administrator re-issues a failed sign-in by canonical phone, and the voter completes', async () => {
  await withStore(async (store) => {
    seedAccount(store);
    store.repositories.signIn.provisionAdministrator(createCredentialVerifier(ADMIN_SECRET));
    const failing = createFailingDelivery({ failAttempts: [1], delegate: createSimulatedDelivery() });
    const { identity } = identities(store, { delivery: failing });

    const admin = await identity.signInAdministrator({ secret: ADMIN_SECRET });
    const failure = await identity.startVoterSignIn({ callingCode: CALLING_CODE, nationalNumber: NATIONAL_NUMBER });
    assert.equal(failure.code, 'code_delivery_failed');

    const reissued = await identity.reissueSignInCode({
      sessionRef: admin.sessionRef,
      callingCode: CALLING_CODE,
      nationalNumber: '9123-4567',
    });
    assert.equal(reissued.kind, 'success');
    assert.deepEqual(reissued.view, { reissued: true, deliveryState: 'delivered' });

    const generated = inspect(
      store,
      "SELECT code_value FROM audit_event WHERE event_kind = 'sign_in_code_reissued'",
    )[0];
    assert.match(generated.code_value, /^[0-9]{6}$/);
    const completed = await identity.completeVoterSignIn({
      sessionRef: failure.sessionRef,
      code: generated.code_value,
    });
    assert.equal(completed.kind, 'success');
  });
});

test('re-issue: not_administrator first, and a target that is not one failed sign-in is an input error', async () => {
  await withStore(async (store) => {
    seedAccount(store);
    const failing = createFailingDelivery();
    const { identity } = identities(store, { delivery: failing });

    const anonymous = await identity.reissueSignInCode({
      sessionRef: undefined,
      callingCode: CALLING_CODE,
      nationalNumber: NATIONAL_NUMBER,
    });
    assert.equal(anonymous.code, 'not_administrator');

    const voterStart = await identity.startVoterSignIn({ callingCode: CALLING_CODE, nationalNumber: NATIONAL_NUMBER });
    const refused = await identity.reissueSignInCode({
      sessionRef: voterStart.sessionRef,
      callingCode: CALLING_CODE,
      nationalNumber: NATIONAL_NUMBER,
    });
    assert.equal(refused.code, 'not_administrator');

    store.repositories.signIn.provisionAdministrator(createCredentialVerifier(ADMIN_SECRET));
    const admin = await identity.signInAdministrator({ secret: ADMIN_SECRET });
    const unknownAccount = await identity.reissueSignInCode({
      sessionRef: admin.sessionRef,
      callingCode: '852',
      nationalNumber: '9999 0000',
    });
    assert.equal(unknownAccount.kind, 'input_error');

    seedAccount(store, { accountRef: 'a2', phoneNumber: '+85277701000' });
    await identity.startVoterSignIn({ callingCode: '852', nationalNumber: '7770 1000' });
    await identity.startVoterSignIn({ callingCode: '852', nationalNumber: '7770 1000' });
    const ambiguous = await identity.reissueSignInCode({
      sessionRef: admin.sessionRef,
      callingCode: '852',
      nationalNumber: '7770 1000',
    });
    assert.equal(ambiguous.kind, 'input_error');
    assert.equal(ambiguous.detail, 'reissue_target_ambiguous');
  });
});

test('identity refuses to start without the credential-verifier port', () => {
  withStore((store) => {
    assert.throws(
      () =>
        createIdentityService({
          store,
          random: undefined,
          delivery: undefined,
          mint: () => undefined,
          verifyCredential: undefined,
        }),
      /credential-verifier port/,
    );
  });
});
