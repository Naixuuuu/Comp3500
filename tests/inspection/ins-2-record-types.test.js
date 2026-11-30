/**
 * INS-2 — the stored record types hold no personal data beyond the account's name and one phone
 * number (FR-32 / AC-32.1 wider negative; NE-3; ES-5).
 *
 * This is a recorded inspection, not a test of the acceptance criterion: TST-32 asserts the account
 * record; whether *any other* stored record type holds personal data is a negative over every record
 * type, which is what this procedure enumerates. Its falsifier: a column or record type that holds
 * personal data outside `account.name` and `account.phone_number` — a second phone, an address, an
 * email, a name on the audit trail, a timestamp attached to a person's action.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  administrator,
  castBallot,
  createAccount,
  createVotingForm,
  setOptions,
  signedInVoter,
  startVoterSignIn,
} from '../helpers/seed.js';
import { columnsOf, rowsOf, schemaObjects, tableNames, withStore } from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

/** The complete stored record set (`docs/05-data-model.md` §3). */
const EXPECTED_TABLES = [
  'account',
  'administrator_identity',
  'audit_event',
  'ballot_right',
  'option',
  'recorded_ballot',
  'sign_in',
  'voting_form',
];

/** Column names that would indicate personal data if they appeared outside the account record. */
const PERSONAL_DATA_COLUMN = /^(name|full_name|first_name|last_name|phone|phone_number|email|e-mail|address|postal_address|dob|date_of_birth|birth_date|passport|id_number|identity_document|notes?|remark|comment)$/i;

test('INS-2: no stored record type holds personal data beyond the account name and phone number', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const phone = '+852 9000 9201';
    await createAccount(admin, 'Voter One', phone);
    await admin.post('/api/accounts', { name: 'Voter Two', phone_number: '+852 9000 9202' });
    await startVoterSignIn(context.client(), phone);

    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    context.clock.set(now + 70_000);
    const voter = await signedInVoter(context, phone);
    await castBallot(voter, form.form_ref, [withOptions.options[0].option_ref]);

    const inspection = withStore(context.storePath, (database) => {
      const tables = tableNames(database);
      const schema = schemaObjects(database);
      const details = tables.map((table) => ({
        table,
        columns: columnsOf(database, table).map((column) => ({ name: column.name, type: column.type })),
        rowCount: rowsOf(database, table).length,
      }));
      const nonAccountValues = [];
      for (const table of tables) {
        if (table === 'account') continue;
        const columns = columnsOf(database, table).map((column) => column.name);
        for (const row of rowsOf(database, table)) {
          for (const column of columns) {
            nonAccountValues.push(String(row[column]));
          }
        }
      }
      const accountValues = rowsOf(database, 'account').flatMap((row) => [row.name, row.phone_number].map(String));
      return { tables, schema, details, nonAccountValues, accountValues };
    });

    // The stored record set is exactly the modelled set: no extra record type can hold personal data.
    assert.deepEqual([...inspection.tables].sort(), EXPECTED_TABLES, 'the stored record set must be exactly the data model\'s');
    assert.deepEqual(inspection.schema.filter((object) => object.type === 'view'), [], 'no view may hold a personal-data copy');
    for (const table of inspection.tables) {
      assert.equal(inspection.schema.filter((object) => object.type === 'table' && object.name === table).length, 1);
    }

    // Personal-data columns exist only on the account record. The voting form's `name` is the name
    // of a form, not of a person: it is a presentation label, not personal data (FR-32), so it is
    // allowed on `voting_form` only.
    const personalColumns = [];
    for (const { table, columns } of inspection.details) {
      for (const column of columns) {
        if (!PERSONAL_DATA_COLUMN.test(column.name)) continue;
        const isFormName = table === 'voting_form' && column.name === 'name';
        if (!isFormName) {
          assert.equal(table, 'account', `a non-account record type has a personal-data column: ${table}.${column.name}`);
          personalColumns.push(`${table}.${column.name}`);
        }
      }
    }
    assert.deepEqual(personalColumns.sort(), ['account.name', 'account.phone_number'], 'only the account record carries personal data columns');

    // No value of the other record types is a copy of the account's personal values. (The sign-in
    // and audit records reference the account by its opaque internal identifier, which is not
    // personal data; FR-32 limits the personal data held, and the reference carries none.)
    for (const value of inspection.nonAccountValues) {
      assert.ok(!inspection.accountValues.includes(value), `a non-account record copies a personal value: ${value}`);
    }

    // No time value attached to a person's action: only the voting form's fixed instants and the
    // option presentation position may be integer values (human-readable time columns rejected).
    for (const { table, columns } of inspection.details) {
      for (const column of columns) {
        if (/time|date|timestamp|created|updated|_at$/i.test(column.name)) {
          assert.equal(table, 'voting_form', `a time value is attached to a non-form record: ${table}.${column.name}`);
        }
      }
    }

    console.log(
      `INS-2 report: tables=${JSON.stringify(inspection.tables)} personalColumns=${JSON.stringify(personalColumns)} accountRows=${inspection.details.find((entry) => entry.table === 'account').rowCount}`,
    );
  });
});
