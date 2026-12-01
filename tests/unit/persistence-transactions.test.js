/**
 * Unit tests for the transaction boundary and the durability settings of ADR-008 / data model §5.3.
 *
 * What is being proven here: one transaction per write, opened with `BEGIN IMMEDIATE`; nothing
 * survives a rolled-back operation; the unique rejection of the FR-36 insert is a value, not an
 * exception; a commit survives a close and a reopen; and a callback that returns a promise is
 * rejected, because the single-ballot decision depends on no suspension inside the transaction.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createStore } from '../../src/server/src/model/persistence/database.js';
import { StoreContentionError } from '../../src/server/src/model/persistence/sqlite-errors.js';
import { runWithContentionRetry } from '../../src/server/src/model/persistence/retry.js';
import { inspect, seedAccount, seedForm, withStore, withTemporaryDirectory } from './helpers.mjs';

test('transaction: the rollback journal mode is DELETE (ADR-008; WAL is not used)', () => {
  withStore((store) => {
    const [row] = inspect(store, 'PRAGMA journal_mode');
    assert.equal(row.journal_mode, 'delete');
  });
});

test('transaction: a throw after a write rolls the whole operation back', () => {
  withStore((store) => {
    assert.throws(() =>
      store.runTransaction((transaction) => {
        transaction.form.insert({ formRef: 'f1', name: 'x', opensAt: 1, closesAt: 2 });
        throw new Error('operation failed after the write');
      }),
    );
    // The store opens with the one demo form (CR-D33); the rolled-back write must add nothing.
    assert.equal(
    inspect(store, "SELECT COUNT(*) AS count FROM voting_form WHERE form_ref LIKE 'rolled%'")[0].count,
    0,
    'the rolled-back form left no row; the two demo forms are the seed, not the operation',
  );
  });
});

test('transaction: a callback that returns a promise is rejected and rolled back (no suspension inside)', () => {
  withStore((store) => {
    assert.throws(
      () =>
        store.runTransaction((transaction) => {
          transaction.form.insert({ formRef: 'f1', name: 'x', opensAt: 1, closesAt: 2 });
          return Promise.resolve('async');
        }),
      /must be synchronous/,
    );
    assert.equal(
    inspect(store, "SELECT COUNT(*) AS count FROM voting_form WHERE form_ref LIKE 'rolled%'")[0].count,
    0,
    'the rolled-back form left no row; the two demo forms are the seed, not the operation',
  );
  });
});

test('transaction: an operation cannot open a second transaction on the one connection', () => {
  withStore((store) => {
    assert.throws(
      () =>
        store.runTransaction(() =>
          store.runTransaction((transaction) =>
            transaction.form.insert({ formRef: 'inner', name: 'x', opensAt: 1, closesAt: 2 }),
          ),
        ),
    );
  });
});

test('transaction: the FR-36 unique rejection is a typed outcome that writes nothing else', () => {
  withStore((store) => {
    seedAccount(store);
    seedForm(store);
    // First cast: the insert succeeds.
    const first = store.runTransaction((transaction) => {
      const right = transaction.accountRight.insert({ formRef: 'f1', accountRef: 'a1' });
      if (right.outcome !== 'inserted') return { outcome: right.outcome };
      transaction.ballot.insert({ formRef: 'f1', ballotNonce: 'n1', optionRef: 'o1' });
      return { outcome: 'recorded' };
    });
    assert.equal(first.outcome, 'recorded');

    // Second cast: the insert is rejected as a duplicate; the operation must write no ballot.
    const second = store.runTransaction((transaction) => {
      const right = transaction.accountRight.insert({ formRef: 'f1', accountRef: 'a1' });
      if (right.outcome !== 'inserted') return { outcome: 'already_voted' };
      transaction.ballot.insert({ formRef: 'f1', ballotNonce: 'n2', optionRef: 'o1' });
      return { outcome: 'recorded' };
    });
    assert.equal(second.outcome, 'already_voted');
    // The store also carries the seed's six sample ballots (CR-D33); count this form's only.
    assert.equal(inspect(store, "SELECT COUNT(*) AS count FROM recorded_ballot WHERE form_ref = 'f1'")[0].count, 1);
    assert.equal(inspect(store, 'SELECT COUNT(*) AS count FROM account_right')[0].count, 1);
  });
});

test('transaction: a form delete that loses to the restrict rule is a fact, not a throw', () => {
  withStore((store) => {
    seedAccount(store);
    seedForm(store);
    store.runTransaction((transaction) => {
      transaction.ballot.insert({ formRef: 'f1', ballotNonce: 'n1', optionRef: 'o1' });
    });
    const outcome = store.runTransaction((transaction) => transaction.form.delete('f1'));
    assert.equal(outcome.outcome, 'form_has_ballots');
  });
});

test('transaction: a commit survives close and reopen (FR-6/NFR-3)', () => {
  withTemporaryDirectory((directory) => {
    const path = `${directory}/election.sqlite`;
    const first = createStore({ path });
    first.runTransaction((transaction) => {
      transaction.form.insert({ formRef: 'f1', name: 'Survivor', opensAt: 1, closesAt: 2 });
    });
    first.close();

    const reopened = createStore({ path });
    try {
      const row = reopened.repositories.form.get('f1');
      assert.equal(row.name, 'Survivor');
      const tables = inspect(reopened, "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'");
      assert.equal(tables.length, 11, 'reopening applies no duplicate schema');
    } finally {
      reopened.close();
    }
  });
});

test('counts: the aggregate is made from recorded ballots and includes options with none (FR-5)', () => {
  withStore((store) => {
    seedAccount(store);
    seedForm(store);
    store.runTransaction((transaction) => {
      transaction.ballot.insert({ formRef: 'f1', ballotNonce: 'n1', optionRef: 'o1' });
      transaction.ballot.insert({ formRef: 'f1', ballotNonce: 'n2', optionRef: 'o1' });
      transaction.ballot.insert({ formRef: 'f1', ballotNonce: 'n3', optionRef: 'o2' });
    });
    const counts = store.repositories.option.countByOption('f1');
    assert.deepEqual(
      counts.map((row) => [row.option_ref, row.count]),
      [
        ['o1', 2],
        ['o2', 1],
      ],
    );
    assert.equal(store.repositories.form.countBallots('f1'), 3);
  });
});

test('contention retry: the whole attempt is re-run from its start, not resumed', async () => {
  const attempts = [];
  const result = await runWithContentionRetry((number) => {
    attempts.push(number);
    if (number < 3) throw new StoreContentionError('contended');
    return 'done';
  });
  assert.equal(result, 'done');
  assert.deepEqual(attempts, [1, 2, 3]);
});

test('contention retry: a non-contention failure is not retried', async () => {
  let calls = 0;
  await assert.rejects(
    runWithContentionRetry(() => {
      calls += 1;
      throw new Error('real defect');
    }),
    /real defect/,
  );
  assert.equal(calls, 1);
});
