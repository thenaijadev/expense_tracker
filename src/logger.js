// SPDX-License-Identifier: MIT
import log from 'loglevel';

export const LEVELS = Object.freeze(['trace', 'debug', 'info', 'warn', 'error', 'silent']);

export function resolveLevel({ requested, development = false } = {}) {
  const level = String(requested ?? '').toLowerCase();
  if (LEVELS.includes(level)) return level;
  return development ? 'info' : 'warn';
}

function requestedLevel() {
  if (globalThis.location) return new URLSearchParams(globalThis.location.search).get('log');
  return globalThis.process?.env.LOG_LEVEL;
}

// Put the level and module in front of the format string, so that the console
// still fills in %s and %d. Disabled levels stay no-ops and format nothing.
const originalFactory = log.methodFactory;
log.methodFactory = (method, level, name) => {
  const write = originalFactory(method, level, name);
  return (message, ...values) => write(`${method.toUpperCase()} [${String(name)}] ${message}`, ...values);
};
log.setLevel(resolveLevel({ requested: requestedLevel(), development: import.meta.env?.DEV }), false);

export function getLogger(name) {
  return log.getLogger(name);
}
