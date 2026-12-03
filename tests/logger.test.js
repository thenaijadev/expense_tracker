import test from 'node:test';
import assert from 'node:assert/strict';
import { format } from 'node:util';
import { createTransaction } from '../src/expenses.js';
import { getLogger, resolveLevel } from '../src/logger.js';
import { STORAGE_KEY, LEGACY_STORAGE_KEY, emptyState, loadState, saveState } from '../src/store.js';

const PRIVATE = { description: 'Clinic visit', note: 'Blood test', amount: 73.41 };
const transaction = createTransaction({ ...PRIVATE, id: 'one', category: 'Health', date: '2026-11-07' });
const stateWithOne = { ...emptyState(), transactions: [transaction] };

function storage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

/** Run `action` with the store logger at `level` and return the lines written to the console. */
function capture(t, level, action) {
  const lines = [];
  for (const method of ['log', 'info', 'warn', 'error']) {
    t.mock.method(console, method, (...args) => lines.push(format(...args)));
  }
  const logger = getLogger('store');
  const previous = logger.getLevel();
  t.after(() => logger.setLevel(previous, false));
  logger.setLevel(level, false);
  action();
  return lines;
}

test('an explicit level wins, and an unknown one falls back to the environment default', () => {
  assert.equal(resolveLevel({ requested: 'DEBUG' }), 'debug');
  assert.equal(resolveLevel({ requested: 'verbose' }), 'warn');
  assert.equal(resolveLevel({ requested: null, development: true }), 'info');
  assert.equal(resolveLevel(), 'warn');
});

test('DEBUG reports an empty start, which INFO hides', t => {
  assert.match(capture(t, 'debug', () => loadState(storage())).join('\n'), /^DEBUG \[store\] No saved data/);
  t.mock.restoreAll();
  assert.deepEqual(capture(t, 'info', () => loadState(storage())), []);
});

test('INFO reports a save and a load with the counts filled in', t => {
  const target = storage();
  const lines = capture(t, 'info', () => { saveState(stateWithOne, target); loadState(target); });
  assert.deepEqual(lines, [
    'INFO [store] Saved 1 transactions',
    'INFO [store] Loaded 1 transactions and 0 monthly budgets',
  ]);
});

test('WARN reports data still in the old storage format', t => {
  const target = storage({ [LEGACY_STORAGE_KEY]: JSON.stringify([transaction]) });
  const lines = capture(t, 'warn', () => loadState(target));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^WARN \[store\] Using 1 transactions in the old storage format/);
});

test('ERROR reports unreadable data and failed writes, and keeps the original cause', t => {
  const full = { getItem: () => null, setItem() { throw new DOMException('Full', 'QuotaExceededError'); } };
  const lines = capture(t, 'error', () => {
    loadState(storage({ [STORAGE_KEY]: '{invalid' }));
    assert.throws(() => saveState(stateWithOne, full), error => error.cause.name === 'QuotaExceededError');
  });
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^ERROR \[store\] Saved data could not be loaded/);
  assert.match(lines[1], /^ERROR \[store\] .*write of 1 transactions: QuotaExceededError$/);
});

test('no level leaks descriptions, notes or amounts', t => {
  const target = storage({ [LEGACY_STORAGE_KEY]: JSON.stringify([transaction]) });
  const output = capture(t, 'trace', () => {
    saveState(loadState(target).state, target);
    loadState(target);
    loadState(storage({ [STORAGE_KEY]: JSON.stringify({ ...stateWithOne, currency: 'XXX' }) }));
  }).join('\n');
  assert.ok(output.length > 0);
  for (const value of Object.values(PRIVATE)) assert.ok(!output.includes(String(value)), `leaked ${value}`);
});
