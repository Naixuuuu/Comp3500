/**
 * The voting-form and option repositories.
 *
 * These are the only statements that read or write `voting_form` and `option` (the write surface
 * of `docs/04-architecture.md` §2.3), and they report facts only: rows, a change count, a refusal
 * of the store's foreign key. The phase decision is never made here — the store's clock is never
 * consulted (ADR-3) — so the only time values that pass through are the instants the application
 * supplies.
 *
 * `delete` is the one place where the store's declarative second line is visible: the restrict rule
 * from recorded ballots refuses the deletion, and the adapter reports that refusal as a fact
 * (`has_ballots`) for the application to map to the specified code (ADR-10).
 */

import { isForeignKeyConstraint } from './store-errors.js';

const FORM_COLUMNS = 'form_ref, name, opens_at, closes_at';
const OPTION_COLUMNS = 'option_ref, form_ref, label, position';

export function createFormStore(connection) {
  const getForm = connection.prepare(
    `SELECT ${FORM_COLUMNS} FROM voting_form WHERE form_ref = ?`,
  );
  const listForms = connection.prepare(
    `SELECT ${FORM_COLUMNS} FROM voting_form ORDER BY opens_at, form_ref`,
  );
  const insertForm = connection.prepare(
    'INSERT INTO voting_form (form_ref, name, opens_at, closes_at) VALUES (?, ?, ?, ?)',
  );
  const updateClosingTime = connection.prepare(
    'UPDATE voting_form SET closes_at = ? WHERE form_ref = ?',
  );
  const deleteForm = connection.prepare('DELETE FROM voting_form WHERE form_ref = ?');
  const countBallots = connection.prepare(
    'SELECT COUNT(*) AS count FROM recorded_ballot WHERE form_ref = ?',
  );
  const listOptions = connection.prepare(
    `SELECT ${OPTION_COLUMNS} FROM option WHERE form_ref = ? ORDER BY position`,
  );
  const deleteOptions = connection.prepare('DELETE FROM option WHERE form_ref = ?');
  const insertOption = connection.prepare(
    'INSERT INTO option (option_ref, form_ref, label, position) VALUES (?, ?, ?, ?)',
  );

  return {
    list() {
      return listForms.all();
    },
    get(formRef) {
      return getForm.get(formRef);
    },
    insert({ formRef, name, opensAt, closesAt }) {
      insertForm.run(formRef, name, opensAt, closesAt);
    },
    updateClosingTime(formRef, closesAt) {
      updateClosingTime.run(closesAt, formRef);
    },
    optionsOf(formRef) {
      return listOptions.all(formRef);
    },
    /**
     * Replace the option set as a whole (FR-10). The old rows are removed and the new ones inserted
     * in the same transaction, positions reassigned from the supplied order, so the form never has
     * a half-replaced option set.
     */
    replaceOptions(formRef, options) {
      deleteOptions.run(formRef);
      for (const option of options) {
        insertOption.run(option.optionRef, formRef, option.label, option.position);
      }
    },
    countBallots(formRef) {
      return countBallots.get(formRef).count;
    },
    /**
     * Delete the form. Its options are removed by the declared cascade; the deletion is refused by
     * the store when any recorded ballot references the form. Any other foreign-key refusal is
     * mapped to the same fact: the only relationship into a voting form that can refuse a delete
     * in the delivered schema is the recorded ballot's restrict rule.
     *
     * @returns {'deleted'|'has_ballots'|'not_found'}
     */
    delete(formRef) {
      try {
        const result = deleteForm.run(formRef);
        return result.changes === 0 ? 'not_found' : 'deleted';
      } catch (error) {
        if (isForeignKeyConstraint(error)) return 'has_ballots';
        throw error;
      }
    },
  };
}
