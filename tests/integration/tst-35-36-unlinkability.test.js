/**
 * TST-35 and TST-36 — a recorded ballot carries nothing that identifies or can be turned into the
 * account, and the who-voted record cannot be correlated with the ballots (CR-13; AC-35.1, AC-36.1,
 * AC-36.2, AC-36.3 is shared with TST-19; NFR-2; mandatory).
 *
 * The inspection is done at the physical schema, as C-8 requires: the declared columns are read from
 * `sqlite_master`, the `WITHOUT ROWID` declaration is asserted on both privacy-sensitive records, and
 * the engine's implicit ordinal is proved absent (`SELECT rowid` fails). The implementer's
 * `docs/07-modules.md` §9.1 records that the two records are `WITHOUT ROWID`; this test does not
 * trust that record — it reads the same store the delivered system wrote.
 *
 * What the correlation check covers: every value in the two records, the documented derivations of
 * the account values, the engine-surfaced ordering metadata, and every time value. What it cannot
 * cover: inference channels outside the stored records (for example raw storage artefacts), which is
 * the NE-4 limit. That is stated, not hidden.
 */

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';

import { expectRefusal } from '../helpers/http.js';
import { administrator, castBallot, createVotingForm, setOptions, signedInVoter } from '../helpers/seed.js';
import { columnsOf, hasImplicitRowid, rowsOf, schemaObjects, tableNames, withStore } from '../helpers/store.js';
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

async function twoAccountsTwoBallots(context) {
  const now = context.clock.read();
  const admin = await administrator(context);
  const form = await createVotingForm(admin, { name: 'Form', opensAt: now + 60_000, closesAt: now + 3_600_000 });
  const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
  const phones = ['+852 9000 3601', '+852 9000 3602'];
  for (const [index, phone] of phones.entries()) {
    await admin.post('/api/accounts', { name: `Voter ${index + 1}`, phone_number: phone });
  }
  context.clock.set(now + 70_000);
  const voters = [];
  for (const phone of phones) voters.push(await signedInVoter(context, phone));
  for (const [index, voter] of voters.entries()) {
    const response = await castBallot(voter, form.form_ref, [withOptions.options[index].option_ref]);
    assert.equal(response.status, 201);
  }
  return { formRef: form.form_ref, options: withOptions.options, voters };
}

test('TST-35/AC-35.1 and TST-36/AC-36.1: the stored records carry no pairing value, by declared schema', async () => {
  await withSystem({}, async (context) => {
    const { formRef, options } = await twoAccountsTwoBallots(context);
    const inspection = withStore(context.storePath, (database) => {
      const ballots = rowsOf(database, 'recorded_ballot').map((row) => ({ ...row }));
      const rights = rowsOf(database, 'ballot_right').map((row) => ({ ...row }));
      const accounts = rowsOf(database, 'account').map((row) => ({ ...row }));
      const formOptions = rowsOf(database, 'option').map((row) => ({ ...row }));
      const audit = rowsOf(database, 'audit_event').map((row) => ({ ...row }));
      return {
        ballotColumns: columnsOf(database, 'recorded_ballot').map((column) => column.name),
        rightColumns: columnsOf(database, 'ballot_right').map((column) => column.name),
        ballotSql: schemaObjects(database, 'table').find((table) => table.name === 'recorded_ballot').sql,
        rightSql: schemaObjects(database, 'table').find((table) => table.name === 'ballot_right').sql,
        ballotRowid: hasImplicitRowid(database, 'recorded_ballot'),
        rightRowid: hasImplicitRowid(database, 'ballot_right'),
        ballots,
        rights,
        accounts,
        formOptions,
        audit,
      };
    });

    // The declared definitions are the requirement: three fields on the ballot, two on who-voted.
    assert.deepEqual(inspection.ballotColumns, ['form_ref', 'ballot_nonce', 'option_ref']);
    assert.deepEqual(inspection.rightColumns, ['form_ref', 'account_ref']);
    assert.equal(inspection.ballots.length, 2);
    assert.equal(inspection.rights.length, 2);

    // No engine ordinal, and no time or sequence column, on either record.
    assert.ok(inspection.ballotSql.includes('WITHOUT ROWID'), 'recorded_ballot must be WITHOUT ROWID');
    assert.ok(inspection.rightSql.includes('WITHOUT ROWID'), 'ballot_right must be WITHOUT ROWID');
    assert.equal(inspection.ballotRowid, false, 'the engine must expose no implicit rowid on recorded_ballot');
    assert.equal(inspection.rightRowid, false, 'the engine must expose no implicit rowid on ballot_right');

    // AC-35.1: every ballot names the form and an option of that form, and no account value appears.
    const accountValues = inspection.accounts.flatMap((account) => [account.account_ref, account.name, account.phone_number]);
    const accountDerivations = accountValues.flatMap(derivations);
    for (const ballot of inspection.ballots) {
      assert.equal(ballot.form_ref, formRef);
      const belonging = inspection.formOptions.some(
        (option) => option.form_ref === ballot.form_ref && option.option_ref === ballot.option_ref,
      );
      assert.ok(belonging, 'each recorded ballot must name an option of its own voting form');
      for (const value of Object.values(ballot)) {
        assert.ok(!accountValues.includes(value), `a ballot value equals an account value: ${value}`);
        assert.ok(!accountDerivations.includes(value), `a ballot value is a derivation of an account value: ${value}`);
      }
    }
    assert.equal(new Set(inspection.ballots.map((ballot) => ballot.ballot_nonce)).size, 2, 'ballot nonces are distinct');

    // AC-36.1: the who-voted record contains no ballot value and no value derived from one.
    const ballotValues = inspection.ballots.flatMap((ballot) => [ballot.ballot_nonce, ballot.option_ref]);
    const ballotDerivations = ballotValues.flatMap(derivations);
    for (const right of inspection.rights) {
      assert.deepEqual(Object.keys(right), ['form_ref', 'account_ref']);
      for (const value of Object.values(right)) {
        assert.ok(!ballotValues.includes(value), `the who-voted record contains a ballot value: ${value}`);
        assert.ok(!ballotDerivations.includes(value), `the who-voted record contains a ballot derivation: ${value}`);
      }
    }
    // No ballot row references a who-voted row: the ballot's fields are only form/option/nonce.
    for (const ballot of inspection.ballots) {
      for (const value of Object.values(ballot)) {
        assert.ok(!inspection.rights.some((right) => Object.values(right).includes(value) && value !== formRef));
      }
    }

    // The audit trail records no ballot cast and carries no ballot value.
    const allowedKinds = new Set([
      'sign_in_code_generated',
      'sign_in_code_delivery_failed',
      'sign_in_code_reissued',
    ]);
    for (const event of inspection.audit) {
      assert.ok(allowedKinds.has(event.event_kind), `an audit event records an unexpected kind: ${event.event_kind}`);
      for (const value of Object.values(event)) {
        if (typeof value !== 'string') continue;
        assert.ok(!ballotValues.includes(value), 'no audit value may equal a ballot value');
      }
    }
    assert.ok(inspection.audit.every((event) => !event.event_kind.toLowerCase().includes('ballot')));

    // The only shared column between the two records is the voting form reference, which every
    // ballot and every who-voted row on that form shares and which distinguishes nothing.
    const sharedColumns = inspection.ballotColumns.filter((column) => inspection.rightColumns.includes(column));
    assert.deepEqual(sharedColumns, ['form_ref']);
  });
});

test('TST-36/AC-36.2: the correlation check finds no ballot–account pairing', async () => {
  await withSystem({}, async (context) => {
    const { formRef } = await twoAccountsTwoBallots(context);
    const inspection = withStore(context.storePath, (database) => ({
      ballots: rowsOf(database, 'recorded_ballot').map((row) => ({ ...row })),
      rights: rowsOf(database, 'ballot_right').map((row) => ({ ...row })),
      accounts: rowsOf(database, 'account').map((row) => ({ ...row })),
      audit: rowsOf(database, 'audit_event').map((row) => ({ ...row })),
      tableColumns: tableNames(database).map((table) => ({
        table,
        columns: columnsOf(database, table).map((column) => ({ name: column.name, type: column.type })),
      })),
    }));

    // Evidence of the inspection's scope, printed so the round's evidence index can cite it.
    const report = {
      scope: {
        ballotColumns: Object.keys(inspection.ballots[0]),
        rightColumns: Object.keys(inspection.rights[0]),
        auditEvents: inspection.audit.length,
        sharedValue: 'form_ref only',
      },
      checks: [],
      findings: [],
    };

    // 1. Equality joins between the two records, over every pair of values.
    for (const ballot of inspection.ballots) {
      for (const right of inspection.rights) {
        for (const [ballotKey, ballotValue] of Object.entries(ballot)) {
          if (ballotKey === 'form_ref') continue;
          for (const [rightKey, rightValue] of Object.entries(right)) {
            if (rightKey === 'form_ref') continue;
            if (ballotValue === rightValue) {
              report.findings.push({ check: 'equality', ballotKey, rightKey, valueType: typeof rightValue });
            }
          }
        }
      }
    }
    report.checks.push('equality joins over every value pair');

    // 2. Derived values: the documented derivations of every account value must not appear in a
    //    record, and no value of either record may be a documented derivation of the other's value.
    const accountValues = inspection.accounts.flatMap((account) => [account.account_ref, account.name, account.phone_number]);
    const derived = accountValues.flatMap(derivations);
    for (const ballot of inspection.ballots) {
      for (const value of Object.values(ballot)) {
        if (value === formRef) continue;
        if (derived.includes(value)) report.findings.push({ check: 'derived-account-value', value });
      }
    }
    const ballotValues = inspection.ballots.flatMap((ballot) => [ballot.ballot_nonce, ballot.option_ref]);
    const ballotDerivations = ballotValues.flatMap(derivations);
    for (const right of inspection.rights) {
      for (const value of Object.values(right)) {
        if (value === formRef) continue;
        if (ballotDerivations.includes(value)) report.findings.push({ check: 'derived-ballot-value', value });
      }
    }
    report.checks.push('documented derivations (sha256, base64, case, reversal) of every account and ballot value');

    // 3. Ordering and sequence: no engine ordinal on either record, and no integer sequence column.
    const integerColumns = inspection.tableColumns.flatMap(({ table, columns }) =>
      columns.filter((column) => column.type.toUpperCase() === 'INTEGER').map((column) => `${table}.${column.name}`),
    );
    assert.deepEqual(
      integerColumns.sort(),
      ['option.position', 'voting_form.closes_at', 'voting_form.opens_at'].sort(),
      'integer columns may exist only as presentation position or fixed voting instants; a sequence or time value on a ballot or who-voted record would appear here',
    );
    const privacyColumns = inspection.tableColumns.filter(({ table }) => table === 'recorded_ballot' || table === 'ballot_right');
    for (const { table, columns } of privacyColumns) {
      for (const column of columns) {
        assert.ok(
          !/time|date|order|seq|rowid|ordinal|created|updated/i.test(column.name),
          `the ${table} record must carry no time or sequence column: ${column.name}`,
        );
      }
    }
    report.checks.push('engine-surfaced order and sequence metadata (both records WITHOUT ROWID; no rowid; no integer columns)');

    // 4. Time values anywhere in the records: only the form's fixed instants carry time, and the
    //    audit trail and sign-in state carry none (ADR-1).
    for (const table of ['sign_in', 'audit_event', 'recorded_ballot', 'ballot_right']) {
      const columns = inspection.tableColumns.find((entry) => entry.table === table).columns;
      for (const column of columns) {
        assert.ok(!/time|date|timestamp|at$/i.test(column.name), `the ${table} record must carry no time value: ${column.name}`);
      }
    }
    report.checks.push('no time value on the ballot, who-voted, sign-in or audit records');

    // 5. The audit trail records no ballot-cast event, so no second time-ordered record of casts
    //    exists to correlate with the who-voted record.
    assert.ok(inspection.audit.every((event) => !String(event.event_kind).toLowerCase().includes('ballot')));
    report.checks.push('no ballot-cast audit event');

    assert.deepEqual(report.findings, [], `the correlation check found a pairing: ${JSON.stringify(report.findings)}`);
    // The scope limit is part of the record: the check covers values, derivations, engine-surfaced
    // ordering and time inside the stored records; unenumerated inference channels (raw storage
    // artefacts) are the stated NE-4 limit.
    console.log(`TST-36 correlation report: ${JSON.stringify(report)}`);
  });
});

test('TST-19/AC-36.3 (shared): the unlinkable records do not weaken the single-ballot refusal', async () => {
  await withSystem({}, async (context) => {
    const { formRef, options, voters } = await twoAccountsTwoBallots(context);
    const before = withStore(context.storePath, (database) => ({
      ballots: database.prepare('SELECT COUNT(*) AS count FROM recorded_ballot WHERE form_ref = ?').get(formRef).count,
      rights: database.prepare('SELECT COUNT(*) AS count FROM ballot_right WHERE form_ref = ?').get(formRef).count,
    }));
    assert.deepEqual(before, { ballots: 2, rights: 2 });

    // The account that already cast an accepted ballot is still refused: unlinkability removed the
    // link between the records, not the single-ballot rule (which rests on the atomic cast step).
    expectRefusal(await castBallot(voters[0], formRef, [options[0].option_ref]), 'already_voted');
    const after = withStore(context.storePath, (database) => ({
      ballots: database.prepare('SELECT COUNT(*) AS count FROM recorded_ballot WHERE form_ref = ?').get(formRef).count,
      rights: database.prepare('SELECT COUNT(*) AS count FROM ballot_right WHERE form_ref = ?').get(formRef).count,
    }));
    assert.deepEqual(after, before, 'a refused second ballot may not change either record');
  });
});
