/**
 * INS-1 — the phone number's uses, enumerated (FR-34 / AC-34.1; NE-1; ES-5).
 *
 * This is a recorded inspection, not a test of an acceptance criterion: FR-34's "used only to
 * deliver the sign-in code" is a negative over every use of a value, which no test can establish.
 * The inspection enumerates every reference to the phone number in the delivered source and every
 * occurrence of the stored value in the stored records, classifies each against the closed list of
 * `docs/04-architecture.md` §6, and fails on any use outside it.
 *
 * The closed list (from the design): (1) stored as the account's one phone number; (2) typed by the
 * voter to identify the account at sign-in (journal entry 009 ruling); (3) compared to enforce one
 * account per phone number; (4) the delivery target of the sign-in code and its re-issue; (5) shown
 * masked wherever an interface shows it. Any other use — a fragment search, an export, a full
 * display, a value on a ballot or who-voted record, a count key — fails the inspection.
 *
 * What it cannot establish: that no use exists outside the delivered source (for example a use in
 * the database engine or in a future deployment tool). That limit is the NE-1 record, not hidden.
 */

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { PROJECT_ROOT } from '../helpers/register.js';
import { tableNames, withStore, columnsOf, rowsOf } from '../helpers/store.js';
import { administrator, createAccount, signedInVoter, startVoterSignIn } from '../helpers/seed.js';
import { withSystem } from '../helpers/system.js';

const SOURCE_ROOT = join(PROJECT_ROOT, 'src', 'server', 'src');

/**
 * The only files allowed to reference the phone number, and the enumerated use each one implements.
 * A file that references the number and is not in this map is an unlisted use and fails.
 */
const ALLOWED_USES = {
  'domain/masked-phone.js': '5 masked display (the mask value type)',
  'application/app-accounts.js': '1 store the number; 3 uniqueness comparison; 5 masked display',
  'application/app-identity.js': '2 sign-in identification; 4 delivery target; 5 masked display',
  'infrastructure/delivery-release.js': '4 delivery target (the provider request)',
  'infrastructure/store/account-store.js': '1 store the number; 3 uniqueness comparison',
  'infrastructure/store/sign-in-store.js': '5 masked display (the recorded-failure list)',
  'infrastructure/store/schema.js': '1 store the number (the account column)',
  'web/routes.js': '2 sign-in identification and account-creation input',
};

function sourceFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...sourceFiles(path));
    else if (entry.name.endsWith('.js')) files.push(path);
  }
  return files;
}

const PHONE_REFERENCE = /phone_number|phoneNumber|maskPhoneNumber|\.phone\b/;

test('INS-1: every source reference to the phone number is one of the five enumerated uses', () => {
  const filesWithPhoneUse = [];
  for (const file of sourceFiles(SOURCE_ROOT)) {
    const relative = file.slice(SOURCE_ROOT.length + 1).split('\\').join('/');
    const lines = readFileSync(file, 'utf8').split(/\r?\n/);
    const references = lines
      .map((line, index) => ({ index: index + 1, line }))
      .filter(({ line }) => PHONE_REFERENCE.test(line));
    if (references.length === 0) continue;
    filesWithPhoneUse.push({ file: relative, references: references.map(({ index }) => index) });
    assert.ok(
      ALLOWED_USES[relative] !== undefined,
      `an unlisted module uses the phone number (unlisted use): ${relative}`,
    );
  }
  assert.ok(filesWithPhoneUse.length > 0, 'the inspection must find the known uses; zero findings would mean the scan is broken');

  // Files that must never touch the number: the ballot path, the who-voted record, the audit trail,
  // the counting operation, the domain policies and the response shaping.
  for (const forbidden of [
    'application/app-balloting.js',
    'infrastructure/store/ballot-store.js',
    'infrastructure/store/audit-store.js',
    'application/app-counts.js',
    'domain/policies.js',
    'web/serialize.js',
  ]) {
    const found = filesWithPhoneUse.find((entry) => entry.file === forbidden);
    assert.equal(found, undefined, `${forbidden} references the phone number, which the enumeration does not allow`);
  }
  console.log(`INS-1 source scan: ${JSON.stringify(filesWithPhoneUse.map((entry) => entry.file))}`);
});

test('INS-1: the stored phone number has exactly one home and is the delivery target by reference', async () => {
  await withSystem({}, async (context) => {
    const phone = '+852 9000 9001';
    const admin = await administrator(context);
    await createAccount(admin, 'Voter', phone);
    const started = await startVoterSignIn(context.client(), phone);
    assert.equal(typeof started.sign_in_code, 'string');

    const inspection = withStore(context.storePath, (database) => {
      const occurrences = [];
      for (const table of tableNames(database)) {
        const columns = columnsOf(database, table).map((column) => column.name);
        for (const row of rowsOf(database, table)) {
          for (const column of columns) {
            if (row[column] === phone) occurrences.push(`${table}.${column}`);
          }
        }
      }
      const audit = rowsOf(database, 'audit_event').map((row) => ({ ...row }));
      return { occurrences, audit };
    });

    // The number's single stored home is the account record (use 1). It is not copied into the
    // audit trail, the sign-in state or either privacy-sensitive record (uses outside the list).
    assert.deepEqual(inspection.occurrences, ['account.phone_number'], 'the phone number must have exactly one stored home');

    // The delivery target is the account reference, resolved to the account's one stored number.
    assert.equal(inspection.audit.length, 1);
    const event = inspection.audit[0];
    assert.equal(event.event_kind, 'sign_in_code_generated');
    const resolved = withStore(context.storePath, (database) =>
      database.prepare('SELECT phone_number FROM account WHERE account_ref = ?').get(event.account_ref),
    );
    assert.equal(resolved.phone_number, phone, 'the recorded delivery target must resolve to the account phone number');
    // The delivery event stores the reference, not a second copy of the number.
    assert.notEqual(event.account_ref, phone);

    console.log(
      `INS-1 store scan: occurrences=${JSON.stringify(inspection.occurrences)} deliveryEventKind=${event.event_kind} targetResolvesToAccount=${resolved.phone_number === phone}`,
    );
  });
});
