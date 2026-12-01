/**
 * CR-D27: the displayed percentages must add to 100 (unless the total is zero), and the rounding
 * remainder goes to the largest count. These tests pin the arithmetic, not a screenshot.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { optionResults } from '../../src/client/src/lib/results.js';

function rows(counts) {
  return optionResults(counts.map((count, index) => ({ option_ref: `o${index}`, label: `Option ${index}`, count })));
}

test('results: normal distribution rounds and sums to 100', () => {
  const result = rows([9, 6, 5]);
  assert.deepEqual(result.map((row) => row.percentage), [45, 30, 25]);
  assert.equal(result.reduce((sum, row) => sum + row.percentage, 0), 100);
  assert.deepEqual(result.map((row) => row.leading), [true, false, false]);
});

test('results: the rounding remainder goes to the largest count', () => {
  const equal = rows([1, 1, 1]);
  assert.deepEqual(equal.map((row) => row.percentage), [34, 33, 33]);
  assert.equal(equal.reduce((sum, row) => sum + row.percentage, 0), 100);

  const small = rows([1, 2]);
  assert.deepEqual(small.map((row) => row.percentage), [33, 67]);
  assert.equal(small.reduce((sum, row) => sum + row.percentage, 0), 100);

  const many = rows([1, 1, 1, 1, 1, 1]);
  assert.equal(many.reduce((sum, row) => sum + row.percentage, 0), 100);

  const remainder = rows([5, 3, 2, 1, 1, 1]);
  assert.equal(remainder.reduce((sum, row) => sum + row.percentage, 0), 100);
  assert.equal(remainder[0].leading, true);
});

test('results: a tie has no winning row, so no row is accented', () => {
  const tied = rows([2, 2, 1]);
  assert.deepEqual(tied.map((row) => row.leading), [false, false, false]);
  assert.equal(tied.reduce((sum, row) => sum + row.percentage, 0), 100);
});

test('results: zero total is 0% and zero votes, never a division', () => {
  const zero = rows([0, 0, 0]);
  assert.deepEqual(zero.map((row) => row.percentage), [0, 0, 0]);
  assert.deepEqual(zero.map((row) => row.leading), [false, false, false]);
  assert.equal(zero.reduce((sum, row) => sum + row.count, 0), 0);
});

test('results: percentages are whole numbers and never negative', () => {
  for (const counts of [[1], [2, 1], [1, 1, 1, 1], [10, 1, 1], [100, 1, 1], [7, 7, 7, 7]]) {
    const result = rows(counts);
    for (const row of result) {
      assert.equal(Number.isInteger(row.percentage), true);
      assert.ok(row.percentage >= 0 && row.percentage <= 100, `${counts}: ${row.percentage}`);
    }
    assert.equal(result.reduce((sum, row) => sum + row.percentage, 0), 100, `${counts}`);
  }
});
