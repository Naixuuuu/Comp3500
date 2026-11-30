/**
 * The recorded-ballot and who-voted repositories.
 *
 * This is the security-relevant part of the write surface. The recorded-ballot repository takes no
 * account identifier in any of its parameters — that is not a convention but the shape of the
 * port: there is no argument through which a pairing could be written (ADR-1, invariant I-5). The
 * who-voted repository holds only the (voting form, account) pair. Neither repository writes a
 * time, a sequence or a shared value, and the schema has no column for one.
 *
 * The only read of recorded ballots is the per-option aggregate that counts are made from
 * (ADR-11). There is no statement that returns an individual ballot, because no interface returns
 * one and no operation needs one.
 *
 * The who-voted insert is the single-ballot guard: its rejection is reported as `duplicate` and the
 * application maps it to `already_voted` — the outcome of an attempt that lost a simultaneous race
 * (ADR-2).
 */

import { isForeignKeyConstraint, isUniqueConstraint } from './store-errors.js';

export function createBallotStore(connection) {
  const insertBallot = connection.prepare(
    'INSERT INTO recorded_ballot (form_ref, ballot_nonce, option_ref) VALUES (?, ?, ?)',
  );
  const countByOption = connection.prepare(
    `SELECT o.option_ref AS option_ref,
            o.label AS label,
            COUNT(b.ballot_nonce) AS count
       FROM option o
       LEFT JOIN recorded_ballot b
         ON b.form_ref = o.form_ref AND b.option_ref = o.option_ref
      WHERE o.form_ref = ?
      GROUP BY o.option_ref
      ORDER BY o.position`,
  );

  return {
    /**
     * Insert one recorded ballot. The nonce is supplied by the random port and is not derived from
     * anything (ADR-1); a rejection can only be a missing form or option, because the nonce makes
     * a key collision cryptographically negligible.
     *
     * @returns {{inserted: true}|{conflict: 'reference'}}
     */
    insert({ formRef, optionRef, nonce }) {
      try {
        insertBallot.run(formRef, nonce, optionRef);
        return { inserted: true };
      } catch (error) {
        if (isForeignKeyConstraint(error)) return { conflict: 'reference' };
        throw error;
      }
    },
    /** The per-option aggregate a count is made from: one row per option, zero included (ADR-11). */
    countByOption(formRef) {
      return countByOption.all(formRef);
    },
  };
}

export function createBallotRightStore(connection) {
  const existsStmt = connection.prepare(
    'SELECT 1 AS present FROM ballot_right WHERE form_ref = ? AND account_ref = ?',
  );
  const insertRight = connection.prepare(
    'INSERT INTO ballot_right (form_ref, account_ref) VALUES (?, ?)',
  );

  return {
    /** The duplicate pre-check: for a readable refusal, not for the guarantee (ADR-2). */
    exists(formRef, accountRef) {
      return existsStmt.get(formRef, accountRef) !== undefined;
    },
    /**
     * The guard. The primary key on (form_ref, account_ref) rejects a second row whatever the
     * application believes; the rejection is reported as `duplicate` (ADR-2 step 6).
     *
     * @returns {{inserted: true}|{conflict: 'duplicate'}}
     */
    insert({ formRef, accountRef }) {
      try {
        insertRight.run(formRef, accountRef);
        return { inserted: true };
      } catch (error) {
        if (isUniqueConstraint(error)) return { conflict: 'duplicate' };
        if (isForeignKeyConstraint(error)) return { conflict: 'reference' };
        throw error;
      }
    },
  };
}
