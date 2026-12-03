// SPDX-License-Identifier: MIT
/**
 * Loading, saving, backing up and validating the state of the tracker.
 *
 * Data that cannot be read is never overwritten: {@link module:store.loadState}
 * reports it as read-only, and {@link module:store.saveState} refuses to replace
 * it until the user restores a valid backup.
 * @module store
 */

/**
 * Everything the tracker saves.
 * @typedef {object} State
 * @property {2} version Version of the storage format.
 * @property {module:expenses~Transaction[]} transactions At most 10,000 transactions with unique IDs.
 * @property {string} currency One of {@link module:store.CURRENCIES}. It is a label; amounts are never converted.
 * @property {Object<string, {total: number, categories: Object<string, number>}>} budgets
 *   Limits per `YYYY-MM` month. Zero means no limit.
 */

import { createTransaction, EXPENSE_CATEGORIES, moneyToCents, validMonth } from './expenses.js';
import { getLogger } from './logger.js';

// Log counts and error names only, never descriptions, notes or amounts.
const log = getLogger('store');

/** Local storage key of the current format. */
export const STORAGE_KEY = 'expense-tracker-state-v2';
/** Local storage key of the first format, which is read but never written. */
export const LEGACY_STORAGE_KEY = 'expense-tracker-expenses';
/** Currency codes the tracker can display. */
export const CURRENCIES = Object.freeze(['EUR', 'USD', 'GBP', 'NGN', 'CAD', 'AUD']);
const MAX_TRANSACTIONS = 10000;
const MAX_BACKUP_LENGTH = 10000000;

/**
 * Build the state of a new tracker.
 * @returns {module:store~State} A state without transactions or budgets, in euros.
 */
export function emptyState() {
  return { version: 2, transactions: [], currency: 'EUR', budgets: {} };
}

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Check a whole state and return a clean copy of it.
 * @param {*} value The value to check, for example a parsed backup.
 * @returns {module:store~State} A new state with only known properties.
 * @throws {Error} If any part is invalid. Nothing is repaired silently.
 */
export function validateState(value) {
  if (!object(value) || value.version !== 2 || !Array.isArray(value.transactions)) {
    throw new Error('Choose a valid expense tracker backup (version 2).');
  }
  if (value.transactions.length > MAX_TRANSACTIONS) throw new Error('This backup exceeds the 10,000 transaction limit.');
  if (!CURRENCIES.includes(value.currency)) throw new Error('The backup contains an unsupported currency.');
  const ids = new Set();
  const transactions = value.transactions.map((item, index) => {
    if (!object(item) || typeof item.id !== 'string') throw new Error(`Transaction ${index + 1} has no valid ID.`);
    const transaction = createTransaction(item);
    if (ids.has(transaction.id)) throw new Error('The backup contains duplicate transaction IDs.');
    ids.add(transaction.id);
    return transaction;
  });
  if (!object(value.budgets)) throw new Error('The backup contains invalid budgets.');
  const budgets = {};
  for (const [month, budget] of Object.entries(value.budgets)) {
    if (!validMonth(month) || !object(budget) || !object(budget.categories)) throw new Error('The backup contains an invalid monthly budget.');
    const categories = {};
    for (const [category, amount] of Object.entries(budget.categories)) {
      if (!EXPENSE_CATEGORIES.includes(category)) throw new Error('The backup contains an unknown budget category.');
      categories[category] = moneyToCents(amount, { allowZero: true }) / 100;
    }
    budgets[month] = { total: moneyToCents(budget.total, { allowZero: true }) / 100, categories };
  }
  return { version: 2, transactions, currency: value.currency, budgets };
}

/**
 * Read a JSON backup.
 * @param {string} text The content of the file, at most 10 million characters.
 * @returns {module:store~State} The validated state.
 * @throws {Error} If the text is too long, is not JSON, or is not a valid state.
 */
export function parseBackup(text) {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_LENGTH) throw new Error('Choose a JSON backup smaller than 10 MB.');
  let parsed;
  try { parsed = JSON.parse(text); }
  catch { throw new Error('This file is not valid JSON. Choose an expense tracker backup.'); }
  return validateState(parsed);
}

/**
 * Write a JSON backup that {@link module:store.parseBackup} can read.
 * @param {module:store~State} state The state to export.
 * @returns {string} Indented JSON.
 * @throws {Error} If the state is invalid.
 */
export function exportBackup(state) {
  return JSON.stringify(validateState(state), null, 2) + '\n';
}

function readLegacy(raw) {
  let items;
  try { items = JSON.parse(raw); }
  catch { throw new Error('Existing expenses cannot be read.'); }
  if (!Array.isArray(items) || items.length > MAX_TRANSACTIONS) throw new Error('Existing expenses have an invalid format.');
  const ids = new Set();
  const transactions = items.map(item => {
    if (!object(item)) throw new Error('An existing expense is invalid.');
    const next = createTransaction({ ...item, type: 'expense' });
    if (ids.has(next.id)) throw new Error('Existing expenses contain duplicate IDs.');
    ids.add(next.id);
    return next;
  });
  return { ...emptyState(), transactions };
}

function getStorage(storage) {
  try { return storage ?? globalThis.localStorage; }
  catch { throw new Error('Browser storage is unavailable. Allow local storage to save your changes.'); }
}

/**
 * Load the saved state. This function does not throw: if the data is unreadable
 * it returns an empty, read-only state and leaves the storage untouched.
 * @param {Storage} [storage] Where to read; `localStorage` by default.
 * @returns {{state: module:store~State, warning: ?string, readOnly: boolean}}
 *   The state, a message for the user, and whether saving must be blocked.
 */
export function loadState(storage) {
  try {
    const target = getStorage(storage);
    if (!target) throw new Error('Browser storage is unavailable.');
    const current = target.getItem(STORAGE_KEY);
    if (current !== null) {
      const state = parseBackup(current);
      log.info('Loaded %d transactions and %d monthly budgets', state.transactions.length, Object.keys(state.budgets).length);
      return { state, warning: null, readOnly: false };
    }
    const legacy = target.getItem(LEGACY_STORAGE_KEY);
    if (legacy !== null) {
      const state = readLegacy(legacy);
      log.warn('Using %d transactions in the old storage format; the next save writes version 2', state.transactions.length);
      return { state, warning: state.transactions.length ? 'Your existing expenses have been preserved in the updated tracker.' : null, readOnly: false };
    }
    log.debug('No saved data under %s or %s; starting empty', STORAGE_KEY, LEGACY_STORAGE_KEY);
    return { state: emptyState(), warning: null, readOnly: false };
  } catch (error) {
    log.error('Saved data could not be loaded; the tracker is now read-only:', error.message);
    return {
      state: emptyState(),
      warning: `Your saved data could not be loaded. It has not been overwritten. ${error.message} Restore a valid backup in Settings to recover.`,
      readOnly: true,
    };
  }
}

/**
 * Validate and save the state.
 * @param {module:store~State} state The state to save.
 * @param {Storage} [storage] Where to write; `localStorage` by default.
 * @param {object} [options] Options.
 * @param {boolean} [options.replaceCorrupt] Overwrite data that cannot be read.
 *   Use it only after the user has confirmed a restore.
 * @returns {module:store~State} The state as it was saved.
 * @throws {Error} If the state is invalid, the existing data is unreadable, or
 *   the browser refuses the write. `cause` holds the original error.
 */
export function saveState(state, storage, { replaceCorrupt = false } = {}) {
  const normalized = validateState(state);
  const target = getStorage(storage);
  if (!target) throw new Error('Browser storage is unavailable. Changes were not saved.');
  try {
    if (!replaceCorrupt) {
      const current = target.getItem(STORAGE_KEY);
      if (current !== null) parseBackup(current);
      else {
        const legacy = target.getItem(LEGACY_STORAGE_KEY);
        if (legacy !== null) readLegacy(legacy);
      }
    }
  } catch (error) {
    log.error('Save refused, because it would overwrite unreadable data:', error.message);
    throw new Error('Existing saved data cannot be read. Restore a valid backup in Settings before making changes.', { cause: error });
  }
  try {
    target.setItem(STORAGE_KEY, JSON.stringify(normalized));
  } catch (error) {
    log.error('Browser storage rejected the write of %d transactions:', normalized.transactions.length, error.name);
    throw new Error('Changes could not be saved. Browser storage may be full or disabled. Export a backup and free some space.', { cause: error });
  }
  log.info('Saved %d transactions', normalized.transactions.length);
  return normalized;
}
