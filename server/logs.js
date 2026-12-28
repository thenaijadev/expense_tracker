// SPDX-License-Identifier: MIT
/**
 * Logs of the server: one JSON object per line, on the standard output.
 *
 * Each line has a `timestamp`, a `level`, the `logger`, a `message` and a
 * `trace_id`. All the lines of a request share its trace ID, even when several
 * requests are handled at the same time. The lines written outside a request,
 * for instance at startup, share an ID made for the process.
 * @module server/logs
 */

import { AsyncLocalStorage } from 'node:async_hooks';
import { randomBytes } from 'node:crypto';
import { format } from 'node:util';
import { sendRecordsTo } from '../src/logger.js';

const traces = new AsyncLocalStorage();
const processTraceId = newTraceId();

/**
 * Make a trace ID, in the format of W3C Trace Context.
 * @returns {string} 32 hexadecimal digits.
 */
export function newTraceId() {
  return randomBytes(16).toString('hex');
}

/**
 * Run a function whose log lines all carry the same trace ID.
 * @param {string} traceId The ID.
 * @param {Function} run The function; it can be asynchronous.
 * @returns {*} What the function returns.
 */
export function withTraceId(traceId, run) {
  return traces.run(traceId, run);
}

/**
 * Write the records of every logger in JSON. If the last value of a record is a
 * plain object, its properties become properties of the line.
 * @param {function(string): void} [write] Receives each line, with its line break.
 */
export function logInJson(write = line => process.stdout.write(line)) {
  sendRecordsTo(({ level, logger, message, values }) => {
    const last = values.at(-1);
    const hasFields = last !== null && typeof last === 'object' && Object.getPrototypeOf(last) === Object.prototype;
    write(`${JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      logger,
      message: format(message, ...(hasFields ? values.slice(0, -1) : values)),
      trace_id: traces.getStore() ?? processTraceId,
      ...(hasFields ? last : {}),
    })}\n`);
  });
}
