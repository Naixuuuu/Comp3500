/**
 * Acceptance tests for CR-13 (`docs/02-specification.md` §3.13): the stored ballot is unlinkable to
 * the account that cast it, the FR-36 record pairs form and account, and the single-ballot refusal is
 * not weakened by the separation. One test per acceptance criterion, named by its test id and
 * criterion.
 *
 * AC-36.2's residual limit is recorded in `docs/05-data-model.md` §6: the check enumerates every
 * stored value and every stored column that could pair a ballot with an account, and fails on any
 * pairing it finds; storage order and timing observed below the record surface are not reachable by
 * the test (NE-4, `docs/02-specification.md` §7.2).
 */

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';

import {
  ballotCount,
  castBallot,
  createAccount,
  expectRefusal,
  expectSuccess,
  readStore,
  seedForm,
  signedInVoter,
  storeColumns,
  storeRows,
  storeTables,
  viewForm,
  withAcceptanceContext,
} from './support/harness.mjs';

const ACCOUNT_PHONES = ['+852 9000 6001', '+852 9000 6002'];
const ACCOUNT_NAMES = ['Unlinkable One', 'Unlinkable Two'];

async function twoBallots(context) {
  const { admin, form, opensAt } = await seedForm(context, { labels: ['One', 'Two'] });
  const voters = [];
  for (let index = 0; index < ACCOUNT_PHONES.length; index += 1) {
    await createAccount(admin, ACCOUNT_NAMES[index], ACCOUNT_PHONES[index]);
    voters.push(await signedInVoter(context, ACCOUNT_PHONES[index]));
  }
  context.clock.set(opensAt + 1000);
  const view = (await viewForm(context.client(), form.form_ref)).body.form;
  for (const voter of voters) {
    expectSuccess(await castBallot(voter, form.form_ref, [view.options[0].option_ref]), 201);
  }
  return { admin, form, view, voters };
}

function tableSql(storePath, table) {
  return readStore(storePath, (database) =>
    database.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?").get(table).sql,
  );
}

test('TST-35 — AC-35.1: a recorded ballot holds the option and form and no account or phone value', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form, view } = await twoBallots(context);
    const columns = storeColumns(context.storePath, 'recorded_ballot');
    assert.deepEqual(columns.sort(), ['ballot_nonce', 'form_ref', 'option_ref']);
    const ballots = storeRows(context.storePath, 'recorded_ballot');
    assert.equal(ballots.length, 2);
    for (const ballot of ballots) {
      assert.equal(ballot.form_ref, form.form_ref);
      assert.equal(ballot.option_ref, view.options[0].option_ref);
    }
    const accountRefs = new Set(storeRows(context.storePath, 'account').map((row) => row.account_ref));
    for (const ballot of ballots) {
      for (const value of Object.values(ballot)) {
        assert.ok(!accountRefs.has(value), 'a recorded ballot value is an account reference');
        for (const phone of ACCOUNT_PHONES) assert.ok(!String(value).includes(phone));
        for (const name of ACCOUNT_NAMES) assert.ok(!String(value).includes(name));
      }
    }
    assert.match(ballots[0].ballot_nonce, /^[0-9a-f]{32}$/);
    assert.notEqual(ballots[0].ballot_nonce, ballots[1].ballot_nonce);
  });
});

test('TST-36 — AC-36.1: the account-ballot record refers to no ballot and shares no ballot value', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form } = await twoBallots(context);
    const columns = storeColumns(context.storePath, 'account_right');
    assert.deepEqual(columns.sort(), ['account_ref', 'form_ref']);
    const rows = storeRows(context.storePath, 'account_right').filter((row) => row.form_ref === form.form_ref);
    assert.equal(rows.length, 2);
    const ballotValues = new Set(storeRows(context.storePath, 'recorded_ballot').flatMap((ballot) => Object.values(ballot)));
    for (const row of rows) {
      for (const value of Object.values(row)) {
        if (value === form.form_ref) continue;
        assert.ok(!ballotValues.has(value), 'the account-ballot record shares a value with a recorded ballot');
      }
    }
    assert.ok(!tableSql(context.storePath, 'account_right').includes('ballot_nonce'));
  });
});

test('TST-36 — AC-36.2: a correlation check over the stored values finds no ballot-account pairing', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form } = await twoBallots(context);
    // 1. No sequence or time value exists on either privacy record, and both are WITHOUT ROWID.
    for (const table of ['recorded_ballot', 'account_right']) {
      const columns = storeColumns(context.storePath, table).map((column) => column.toLowerCase());
      assert.ok(!columns.some((column) => /rowid|sequence|seq|time|instant|created|at$|order/.test(column)), `${table} carries a sequence or time value`);
      assert.ok(tableSql(context.storePath, table).includes('WITHOUT ROWID'), `${table} must be WITHOUT ROWID`);
      assert.throws(
        () => readStore(context.storePath, (database) => database.prepare(`SELECT rowid FROM "${table}" LIMIT 1`).all()),
        /no such column: rowid|rowid/,
        `${table} must not expose a rowid`,
      );
    }
    // 2. Shared values between a recorded ballot and the account-ballot record: only the form.
    const ballots = storeRows(context.storePath, 'recorded_ballot').filter((ballot) => ballot.form_ref === form.form_ref);
    const rights = storeRows(context.storePath, 'account_right').filter((row) => row.form_ref === form.form_ref);
    const pairingValues = new Map();
    for (const right of rights) {
      for (const ballot of ballots) {
        const shared = [];
        for (const ballotValue of Object.values(ballot)) {
          for (const rightValue of Object.values(right)) {
            if (ballotValue === rightValue) shared.push(ballotValue);
          }
        }
        assert.deepEqual(shared, [form.form_ref], 'a value beyond the form reference pairs a ballot with an account');
      }
      pairingValues.set(right.account_ref, ballots.length);
    }
    assert.equal(pairingValues.size, 2);
    // 3. No ballot value is derived from an account reference: equality, containment, or its digest.
    const accountRefs = [...pairingValues.keys()];
    for (const ballot of ballots) {
      for (const value of Object.values(ballot)) {
        for (const accountRef of accountRefs) {
          assert.notEqual(value, accountRef);
          assert.ok(!String(value).includes(accountRef), 'a ballot value contains an account reference');
          assert.notEqual(String(value), createHash('sha256').update(accountRef).digest('hex'));
        }
      }
    }
    // 4. The per-account single-ballot guard is the form-account composite key, not a ballot link.
    const columns = tableSql(context.storePath, 'account_right');
    assert.match(columns, /PRIMARY KEY \(form_ref, account_ref\)/);
    // 5. No other table stores a ballot nonce — the value that names a recorded ballot. (A form
    // reference appears in the account-ballot record by design; it is the pairing key, not a link.)
    const ballotNonces = new Set(storeRows(context.storePath, 'recorded_ballot').map((ballot) => ballot.ballot_nonce));
    for (const table of storeTables(context.storePath)) {
      if (table.name === 'recorded_ballot') continue;
      for (const row of storeRows(context.storePath, table.name)) {
        for (const value of Object.values(row)) {
          if (typeof value !== 'string') continue;
          assert.ok(!ballotNonces.has(value), `${table.name} stores a recorded-ballot nonce: ${value}`);
        }
      }
    }
  });
});

test('TST-36 — AC-36.3: the single-ballot refusal still holds for a second ballot from the same account', async () => {
  await withAcceptanceContext({}, async (context) => {
    const { form, view, voters } = await twoBallots(context);
    const before = ballotCount(context.storePath, form.form_ref);
    expectRefusal(await castBallot(voters[0], form.form_ref, [view.options[1].option_ref]), 'already_voted');
    assert.equal(ballotCount(context.storePath, form.form_ref), before);
  });
});
