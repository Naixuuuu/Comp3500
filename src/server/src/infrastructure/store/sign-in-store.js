/**
 * The sign-in store and the administrator identity store.
 *
 * This is the state the session-scoped cookie refers to (ADR-7) and the delivery outcome the
 * administrator's re-issue list is built from (FR-27, data model §3.7). What the store keeps and
 * what it deliberately does not keep are both requirements:
 *
 * - **The sign-in code is not stored.** Only its SHA-256 digest is, so the plaintext code exists
 *   only in the delivered message and the response to the voter; the digest is what makes a
 *   consumed or replaced code stop matching (ADR-7).
 * - **No time value is stored.** There is no validity end, no last-used time and no idle timer,
 *   because the design adds no expiry (ADR-7) and a time attached to a person's sign-in is
 *   behavioural data CR-12 does not allow.
 * - **The delivery outcome is stored as a fact.** A failed delivery leaves a started sign-in with
 *   `delivery_state = 'failed'`; that is the recorded-failure list the administrator acts on.
 * - **The administrator identity is read here and written only by provisioning.** There is no
 *   application operation that inserts, updates or deletes it after the out-of-band setup act
 *   (ADR-8). `provision` exists on the repository for the provisioning command in the composition
 *   root; no route reaches it.
 */

import { createHash, timingSafeEqual } from 'node:crypto';

import { verifyCredential } from '../credential-verifier.js';

const ADMINISTRATOR_KEY = 'administrator';

function digest(code) {
  return createHash('sha256').update(code, 'utf8').digest('hex');
}

function digestsMatch(presentedCode, storedDigest) {
  if (typeof storedDigest !== 'string' || storedDigest.length === 0) return false;
  const presented = Buffer.from(digest(presentedCode), 'hex');
  const stored = Buffer.from(storedDigest, 'hex');
  return presented.length === stored.length && timingSafeEqual(presented, stored);
}

export function createSignInStore(connection) {
  const insertSignIn = connection.prepare(
    `INSERT INTO sign_in
       (sign_in_ref, subject_kind, subject_ref, state, code_digest, delivery_state)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const getSignIn = connection.prepare(
    `SELECT sign_in_ref, subject_kind, subject_ref, state, delivery_state
       FROM sign_in WHERE sign_in_ref = ?`,
  );
  const getDigest = connection.prepare(
    'SELECT code_digest FROM sign_in WHERE sign_in_ref = ?',
  );
  const completeSignIn = connection.prepare(
    `UPDATE sign_in
        SET state = 'completed', code_digest = NULL, delivery_state = NULL
      WHERE sign_in_ref = ?`,
  );
  const replaceCode = connection.prepare(
    'UPDATE sign_in SET code_digest = ?, delivery_state = ? WHERE sign_in_ref = ?',
  );
  const listFailed = connection.prepare(
    `SELECT s.sign_in_ref AS sign_in_ref,
            a.name AS account_name,
            a.phone_number AS phone_number
       FROM sign_in s
       JOIN account a ON a.account_ref = s.subject_ref
      WHERE s.subject_kind = 'account'
        AND s.state = 'started'
        AND s.delivery_state = 'failed'
      ORDER BY a.name, s.sign_in_ref`,
  );
  const getAdministratorVerifier = connection.prepare(
    'SELECT credential_verifier FROM administrator_identity WHERE administrator_key = ?',
  );
  const provisionAdministrator = connection.prepare(
    `INSERT INTO administrator_identity (administrator_key, credential_verifier)
     VALUES (?, ?)
     ON CONFLICT (administrator_key)
     DO UPDATE SET credential_verifier = excluded.credential_verifier`,
  );

  return {
    /** Insert a sign-in row. The code is hashed here; the plaintext never reaches this statement. */
    create({ signInRef, subjectKind, subjectRef, state, code, deliveryState }) {
      insertSignIn.run(
        signInRef,
        subjectKind,
        subjectRef,
        state,
        code === null ? null : digest(code),
        deliveryState,
      );
    },
    /** Resolve a session-scoped reference. Returns no code digest: the application never sees it. */
    get(signInRef) {
      return getSignIn.get(signInRef);
    },
    /** Does the presented text match the current code digest of this sign-in? */
    matchesCode(signInRef, code) {
      const row = getDigest.get(signInRef);
      return row !== undefined && digestsMatch(code, row.code_digest);
    },
    /** Consume the current code: the sign-in completes and no code remains current (ADR-7). */
    complete(signInRef) {
      completeSignIn.run(signInRef);
    },
    /** Replace the current code (re-issue, FR-27). The previous code stops matching (ADR-7). */
    setCode({ signInRef, code, deliveryState }) {
      replaceCode.run(digest(code), deliveryState, signInRef);
    },
    /** The administrator's recorded-failure list: started voter sign-ins whose delivery failed. */
    listFailedVoterSignIns() {
      return listFailed.all();
    },
    administratorIdentity: {
      /** Does the presented secret match the provisioned administrator secret? */
      verifySecret(secret) {
        const row = getAdministratorVerifier.get(ADMINISTRATOR_KEY);
        if (row === undefined) return false;
        return verifyCredential(secret, row.credential_verifier);
      },
      /**
       * Provision or re-provision the single administrator identity. Called only by the
       * out-of-band provisioning command in the composition root, never by an application
       * operation or a route (ADR-8, C-9).
       */
      provision(verifier) {
        provisionAdministrator.run(ADMINISTRATOR_KEY, verifier);
      },
    },
  };
}
