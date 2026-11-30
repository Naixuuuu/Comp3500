/**
 * INS-3 — the correlation procedure for AC-36.2 (FR-36; NE-4; ES-4).
 *
 * TST-36 asserts the same procedure on an arrangement; this inspection records it as a standalone,
 * reproducible procedure with an explicit scope statement, because the criterion's limit is the
 * point: the check can only prove the absence it can enumerate.
 *
 * Procedure, over the stored records after two accounts have each cast a ballot on one form:
 *   1. enumerate the declared columns and values of `recorded_ballot` and `ballot_right`;
 *   2. attempt every equality join between values (the only shared column may be `form_ref`);
 *   3. attempt the documented derivations (sha256, base64, case, reversal) of every account and
 *      ballot value in both directions;
 *   4. enumerate the engine-surfaced key and ordering metadata (both tables are `WITHOUT ROWID`;
 *      `SELECT rowid` must fail; no integer sequence or time column may exist);
 *   5. confirm the audit trail records no ballot cast;
 *   6. report the scope and the residual limit (inference channels outside the stored records).
 */

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';

import { administrator, castBallot, createVotingForm, setOptions, signedInVoter } from '../helpers/seed.js';
import {
  columnsOf,
  hasImplicitRowid,
  rowsOf,
  schemaObjects,
  tableNames,
  withStore,
} from '../helpers/store.js';
import { withSystem } from '../helpers/system.js';

function derivations(value) {
  const text = String(value);
  return [
    createHash('sha256').update(text, 'utf8').digest('hex'),
    Buffer.from(text, 'utf8').toString('base64'),
    text.toUpperCase(),
    text.toLowerCase(),
    text.split('').reverse().join(''),
  ];
}

test('INS-3: the correlation procedure finds no ballot–account pairing in the stored records', async () => {
  await withSystem({}, async (context) => {
    const now = context.clock.read();
    const admin = await administrator(context);
    const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
    const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
    await admin.post('/api/accounts', { name: 'Voter One', phone_number: '+852 9000 9301' });
    await admin.post('/api/accounts', { name: 'Voter Two', phone_number: '+852 9000 9302' });
    context.clock.set(now + 70_000);
    const voterOne = await signedInVoter(context, '+852 9000 9301');
    const voterTwo = await signedInVoter(context, '+852 9000 9302');
    await castBallot(voterOne, form.form_ref, [withOptions.options[0].option_ref]);
    await castBallot(voterTwo, form.form_ref, [withOptions.options[1].option_ref]);

    const records = withStore(context.storePath, (database) => ({
      tables: tableNames(database),
      ballots: rowsOf(database, 'recorded_ballot').map((row) => ({ ...row })),
      rights: rowsOf(database, 'ballot_right').map((row) => ({ ...row })),
      accounts: rowsOf(database, 'account').map((row) => ({ ...row })),
      audit: rowsOf(database, 'audit_event').map((row) => ({ ...row })),
      ballotColumns: columnsOf(database, 'recorded_ballot').map((column) => ({ ...column })),
      rightColumns: columnsOf(database, 'ballot_right').map((column) => ({ ...column })),
      ballotSql: schemaObjects(database, 'table').find((table) => table.name === 'recorded_ballot').sql,
      rightSql: schemaObjects(database, 'table').find((table) => table.name === 'ballot_right').sql,
      ballotRowid: hasImplicitRowid(database, 'recorded_ballot'),
      rightRowid: hasImplicitRowid(database, 'ballot_right'),
    }));

    const report = {
      scope: {
        records: ['recorded_ballot', 'ballot_right', 'account', 'audit_event'],
        ballots: records.ballots.length,
        whoVotedRows: records.rights.length,
        ballotColumns: records.ballotColumns.map((column) => `${column.name}:${column.type}`),
        rightColumns: records.rightColumns.map((column) => `${column.name}:${column.type}`),
      },
      checks: [],
      findings: [],
    };

    // 1. Every equality join between the two records' values.
    for (const ballot of records.ballots) {
      for (const right of records.rights) {
        for (const [ballotKey, ballotValue] of Object.entries(ballot)) {
          for (const [rightKey, rightValue] of Object.entries(right)) {
            const shared = ballotKey === 'form_ref' && rightKey === 'form_ref';
            if (!shared && ballotValue === rightValue) {
              report.findings.push({ check: 'equality', ballotKey, rightKey });
            }
          }
        }
      }
    }
    report.checks.push('every equality join between the two records (shared form_ref excluded)');

    // 2. Documented derivations of the account fields must not appear in the ballot record.
    const accountValues = records.accounts.flatMap((account) => [account.account_ref, account.name, account.phone_number]);
    const accountDerivations = accountValues.flatMap(derivations);
    for (const ballot of records.ballots) {
      for (const [key, value] of Object.entries(ballot)) {
        if (accountValues.includes(value)) report.findings.push({ check: 'account-value', key });
        if (accountDerivations.includes(value)) report.findings.push({ check: 'account-derivation', key });
      }
    }
    report.checks.push('account values and their derivations (sha256, base64, case, reversal) absent from the ballot record');

    // 3. Documented derivations of ballot values must not appear in the who-voted record.
    const ballotValues = records.ballots.flatMap((ballot) => [ballot.ballot_nonce, ballot.option_ref]);
    const ballotDerivations = ballotValues.flatMap(derivations);
    for (const right of records.rights) {
      for (const [key, value] of Object.entries(right)) {
        if (key === 'form_ref') continue;
        if (ballotValues.includes(value)) report.findings.push({ check: 'ballot-value', key });
        if (ballotDerivations.includes(value)) report.findings.push({ check: 'ballot-derivation', key });
      }
    }
    report.checks.push('ballot values and their derivations absent from the who-voted record');

    // 4. Engine-surfaced ordering metadata: no implicit ordinal, no time or sequence column.
    assert.ok(records.ballotSql.includes('WITHOUT ROWID'));
    assert.ok(records.rightSql.includes('WITHOUT ROWID'));
    assert.equal(records.ballotRowid, false, 'no implicit ordinal on recorded_ballot');
    assert.equal(records.rightRowid, false, 'no implicit ordinal on ballot_right');
    for (const column of [...records.ballotColumns, ...records.rightColumns]) {
      assert.ok(!/time|date|order|seq|rowid|ordinal|created|updated/i.test(column.name), `sequence or time column: ${column.name}`);
      assert.equal(String(column.type).toUpperCase(), 'TEXT', `non-text column on a privacy record: ${column.name}:${column.type}`);
    }
    report.checks.push('engine-surfaced ordering metadata: both records WITHOUT ROWID, no rowid, no integer/time column');

    // 5. No ballot-cast event exists anywhere in the audit trail.
    for (const event of records.audit) {
      assert.ok(!String(event.event_kind).toLowerCase().includes('ballot'));
      for (const value of Object.values(event)) {
        if (typeof value !== 'string') continue;
        assert.ok(!ballotValues.includes(value), 'an audit value equals a ballot value');
      }
    }
    report.checks.push('audit trail records no ballot cast and carries no ballot value');

    assert.deepEqual(report.findings, [], `the correlation procedure found a pairing: ${JSON.stringify(report.findings)}`);
    report.limit =
      'Inference channels outside the stored records (raw storage artefacts, the operator\'s observation of a live count) are outside this procedure; the stored records are the object of CR-13 (NE-4).';
    console.log(`INS-3 report: ${JSON.stringify(report)}`);
  });
});
