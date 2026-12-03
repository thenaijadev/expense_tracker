import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_AMOUNT, createTransaction, dailySpending, filterTransactions, mergeTransactions,
  moneyToCents, previousMonth, removeExpense, summarizeMonth, updateTransaction,
} from '../src/expenses.js';
import { emptyState, parseBackup, validateState } from '../src/store.js';

const entry = overrides => createTransaction({
  id: 'one', description: 'Groceries', amount: 10, category: 'Food & drink', date: '2026-11-07', ...overrides,
});

test('moneyToCents is exact for amounts that binary floats cannot represent', () => {
  for (const [amount, cents] of [[0.29, 29], [1.15, 115], [19.99, 1999], ['4.35', 435], ['7', 700]]) {
    assert.equal(moneyToCents(amount), cents);
  }
});

test('moneyToCents accepts the maximum, rejects one cent more, and allows zero only on request', () => {
  assert.equal(moneyToCents(MAX_AMOUNT), 99999999999);
  assert.throws(() => moneyToCents('1000000000.00'), /too large/);
  assert.equal(moneyToCents(0, { allowZero: true }), 0);
  assert.throws(() => moneyToCents(0), /must be positive/);
  assert.throws(() => moneyToCents(-1, { allowZero: true }), /zero or positive/);
  assert.throws(() => moneyToCents(null), /two decimal places/);
});

test('text limits accept the last allowed character and reject the next', () => {
  assert.equal(entry({ description: 'x'.repeat(120) }).description.length, 120);
  assert.throws(() => entry({ description: 'x'.repeat(121) }), /120 characters or fewer/);
  assert.equal(entry({ note: 'x'.repeat(500) }).note.length, 500);
  assert.throws(() => entry({ note: 'x'.repeat(501) }), /500 characters or fewer/);
});

test('previousMonth crosses the year and rejects an impossible month', () => {
  assert.equal(previousMonth('2026-12'), '2026-11');
  assert.equal(previousMonth('2026-01'), '2025-12');
  assert.throws(() => previousMonth('2026-13'), /Invalid month/);
});

test('a month without transactions has zero totals, not NaN', () => {
  assert.deepEqual(summarizeMonth([], '2026-11'), {
    income: 0, expenses: 0, balance: 0, count: 0, byCategory: {}, previousExpenses: 0,
  });
  assert.equal(dailySpending([], '2026-11').values.length, 30);
});

test('spending more than the income gives a negative balance', () => {
  const summary = summarizeMonth([
    entry({ id: 'pay', type: 'income', category: 'Salary', amount: 100 }),
    entry({ id: 'rent', category: 'Home', amount: 250.5 }),
  ], '2026-11');
  assert.equal(summary.balance, -150.5);
});

test('sorting by amount breaks ties by newest date, and an unknown sort means newest', () => {
  const rows = [
    entry({ id: 'low', amount: 1, date: '2026-11-03' }),
    entry({ id: 'high-old', amount: 9, date: '2026-11-01' }),
    entry({ id: 'high-new', amount: 9, date: '2026-11-02' }),
  ];
  const order = sort => filterTransactions(rows, { sort }).map(item => item.id);
  assert.deepEqual(order('highest'), ['high-new', 'high-old', 'low']);
  assert.deepEqual(order('lowest'), ['low', 'high-new', 'high-old']);
  assert.deepEqual(order('oldest'), ['high-old', 'high-new', 'low']);
  assert.deepEqual(order('unknown'), ['low', 'high-new', 'high-old']);
});

test('merging a backup adds new records and keeps the current version of a shared ID', () => {
  const current = [entry({ id: 'shared', description: 'Edited here' })];
  const imported = [entry({ id: 'shared', description: 'Old copy' }), entry({ id: 'new' })];
  const merged = mergeTransactions(current, imported);
  assert.deepEqual(merged.map(item => [item.id, item.description]), [['shared', 'Edited here'], ['new', 'Groceries']]);
  assert.deepEqual(mergeTransactions(merged, imported), merged, 'restoring twice must not duplicate records');
  assert.equal(current.length, 1, 'the source array must not change');
});

test('editing a deleted transaction fails, and removing an unknown ID changes nothing', () => {
  assert.throws(() => updateTransaction([entry()], 'gone', entry()), /no longer exists/);
  assert.deepEqual(removeExpense([entry()], 'gone'), [entry()]);
  assert.deepEqual(removeExpense([entry()], 'one'), []);
});

test('a backup may hold 10,000 transactions and no more', () => {
  const rows = count => Array.from({ length: count }, (_, index) => entry({ id: `t${index}` }));
  assert.equal(validateState({ ...emptyState(), transactions: rows(10000) }).transactions.length, 10000);
  assert.throws(() => validateState({ ...emptyState(), transactions: rows(10001) }), /10,000 transaction limit/);
  assert.throws(() => parseBackup('x'.repeat(10000001)), /smaller than 10 MB/);
});
