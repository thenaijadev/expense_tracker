// SPDX-License-Identifier: MIT
/**
 * Metrics of the server, for Prometheus.
 *
 * | Metric | Type | Labels |
 * |---|---|---|
 * | `http_requests_total` | Counter | `method`, `route`, `status` |
 * | `http_request_duration_seconds` | Histogram | `method`, `route` |
 * | `penny_copies_total` | Counter | `operation`: `save` or `restore`; `result`: `success`, `refused` or `failed` |
 *
 * Labels only take a few known values, and never contain personal data.
 * @module server/metrics
 */

import { Counter, Histogram, Registry } from 'prom-client';

const OPERATIONS = { PUT: 'save', GET: 'restore' };
const RESULTS = ['success', 'refused', 'failed'];

function resultOf(status) {
  if (status >= 500) return 'failed';
  return status >= 400 ? 'refused' : 'success';
}

/**
 * @typedef {object} Metrics
 * @property {string} contentType Type of the text.
 * @property {function(): Promise<string>} text The metrics, in the Prometheus text format.
 * @property {function({method: string, route: string, status: number, seconds: number}): void} record Count an answered request.
 */

/**
 * Create the metrics of one server, starting from zero.
 * @returns {module:server/metrics~Metrics} The metrics.
 */
export function createMetrics() {
  const registers = [new Registry()];
  const requests = new Counter({
    name: 'http_requests_total', help: 'Requests answered.', labelNames: ['method', 'route', 'status'], registers,
  });
  const duration = new Histogram({
    name: 'http_request_duration_seconds', help: 'Time to answer a request.', labelNames: ['method', 'route'], registers,
  });
  const copies = new Counter({
    name: 'penny_copies_total', help: 'Copies of a workspace saved or restored.', labelNames: ['operation', 'result'], registers,
  });
  // Prometheus only sees an increase if the counter was there before it.
  for (const operation of Object.values(OPERATIONS)) for (const result of RESULTS) copies.inc({ operation, result }, 0);

  return {
    contentType: registers[0].contentType,
    text: () => registers[0].metrics(),
    record({ method, route, status, seconds }) {
      requests.inc({ method, route, status });
      duration.observe({ method, route }, seconds);
      const operation = route === '/api/workspace' && OPERATIONS[method];
      if (operation) copies.inc({ operation, result: resultOf(status) });
    },
  };
}
