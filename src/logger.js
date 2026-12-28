// SPDX-License-Identifier: MIT
/**
 * Named loggers with levels, on top of loglevel.
 *
 * The threshold is `info` during development and `warn` in production. Override
 * it with `?log=debug` in the address of the page, or with the `LOG_LEVEL`
 * environment variable in Node.
 * @module logger
 */

import log from 'loglevel';

/** Accepted thresholds, from the most to the least verbose. */
export const LEVELS = Object.freeze(['trace', 'debug', 'info', 'warn', 'error', 'silent']);

/**
 * Choose the threshold.
 * @param {object} [options] Options.
 * @param {?string} [options.requested] The level asked for, in any case. An unknown level is ignored.
 * @param {boolean} [options.development] Whether this is a development build.
 * @returns {string} One of {@link module:logger.LEVELS}.
 */
export function resolveLevel({ requested, development = false } = {}) {
  const level = String(requested ?? '').toLowerCase();
  if (LEVELS.includes(level)) return level;
  return development ? 'info' : 'warn';
}

function requestedLevel() {
  if (globalThis.location) return new URLSearchParams(globalThis.location.search).get('log');
  return globalThis.process?.env.LOG_LEVEL;
}

let output = null;

// Put the level and module in front of the format string, so that the console
// still fills in %s and %d. Disabled levels stay no-ops and format nothing.
const originalFactory = log.methodFactory;
log.methodFactory = (method, level, name) => {
  const write = originalFactory(method, level, name);
  return (message, ...values) => {
    if (output) output({ level: method, logger: String(name), message, values });
    else write(`${method.toUpperCase()} [${String(name)}] ${message}`, ...values);
  };
};
log.setLevel(resolveLevel({ requested: requestedLevel(), development: import.meta.env?.DEV }), false);

/**
 * Send the records of every logger somewhere else than the console.
 * @param {?function({level: string, logger: string, message: string, values: Array}): void} write
 *   Called for each record of an enabled level. Null restores the console.
 */
export function sendRecordsTo(write) {
  output = write;
}

/**
 * Get the logger of a module. Pass values as arguments instead of building the
 * message yourself, so that a disabled level formats nothing.
 * @param {string} name Name of the module, shown in each record.
 * @returns {object} A logger with `trace`, `debug`, `info`, `warn` and `error`.
 * @example
 * const log = getLogger('store');
 * log.info('Saved %d transactions', 3); // INFO [store] Saved 3 transactions
 */
export function getLogger(name) {
  return log.getLogger(name);
}
