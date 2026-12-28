// SPDX-License-Identifier: MIT
/**
 * HTTP interface of the copy server.
 *
 * | Request | Answer |
 * |---|---|
 * | `GET /api/health` | 200 if the database answers, 503 otherwise |
 * | `GET /api/workspace` | 200 with the latest copy, or 404 |
 * | `PUT /api/workspace` | 201 after storing a new copy, or 400 if it is invalid |
 * | `GET /metrics` | 200 with the metrics, in the Prometheus text format |
 *
 * Each request gets a trace ID when it arrives. It is in every log line of the
 * request, and in the `X-Trace-Id` header of the answer.
 *
 * There is no authentication: publish the server on a trusted address only.
 * @module server/app
 */

import { createServer } from 'node:http';
import { parseBackup } from '../src/store.js';
import { getLogger } from '../src/logger.js';
import { createMetrics } from './metrics.js';
import { newTraceId, withTraceId } from './logs.js';

const log = getLogger('api');
const MAX_BYTES = 10_000_000;

/** An error whose message and status can be shown to the client. */
class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function send(response, status, body) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  response.end(JSON.stringify(body));
}

async function readBody(request) {
  // A web page of another site cannot send this type without a CORS preflight, which is never granted.
  if (!request.headers['content-type']?.startsWith('application/json')) throw new RequestError(415, 'Send JSON.');
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new RequestError(413, 'The copy is larger than 10 MB.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function health(copies) {
  try {
    await copies.ping();
    return [200, { status: 'ok' }];
  } catch (error) {
    log.error('The database does not answer: %s', error.code ?? error.name);
    return [503, { status: 'unavailable' }];
  }
}

async function latest(copies) {
  const copy = await copies.latest();
  if (!copy) throw new RequestError(404, 'No copy has been saved yet.');
  return [200, copy];
}

async function save(copies, request) {
  const text = await readBody(request);
  let state;
  try { state = parseBackup(text); }
  catch (error) { throw new RequestError(400, error.message); }
  const savedAt = await copies.save(state);
  log.info('Stored a copy of %d transactions', state.transactions.length);
  return [201, { savedAt }];
}

const ROUTES = {
  '/api/health': { GET: health },
  '/api/workspace': { GET: latest, PUT: save },
};

async function answer(copies, request, path) {
  const route = Object.hasOwn(ROUTES, path) ? ROUTES[path] : null;
  if (!route) throw new RequestError(404, 'Unknown address.');
  const handler = route[request.method];
  if (!handler) throw new RequestError(405, 'Unsupported method.');
  return handler(copies, request);
}

function levelFor(status, path) {
  if (status >= 500) return 'error';
  if (status >= 400) return 'warn';
  // Docker checks the health every few seconds, which would hide the other requests.
  return path === '/api/health' ? 'debug' : 'info';
}

async function handle(copies, metrics, request, response, path) {
  const start = performance.now();
  const { method } = request;
  // One name for all unknown addresses: each label value is a new time series.
  const route = Object.hasOwn(ROUTES, path) ? path : 'unknown';
  log[levelFor(200, path)]('Received %s %s', method, path);
  let status, body;
  try {
    [status, body] = await answer(copies, request, path);
  } catch (error) {
    if (error instanceof RequestError) {
      [status, body] = [error.status, { error: error.message }];
      // The rest of a refused body is not read, so the connection cannot be reused.
      response.setHeader('connection', 'close');
    } else {
      log.error('%s %s failed: %s', method, route, error.code ?? error.name);
      [status, body] = [500, { error: 'The server could not complete the request.' }];
    }
  }
  const seconds = (performance.now() - start) / 1000;
  metrics.record({ method, route, status, seconds });
  log[levelFor(status, path)]('Answered %s %s with %d', method, path, status, { method, route, status, duration_ms: Math.round(seconds * 1000) });
  send(response, status, body);
}

/**
 * Create the HTTP server, without starting it.
 * @param {module:server/copies~Copies} copies Where the copies are kept.
 * @returns {object} A Node.js `http.Server`.
 */
export function createApp(copies) {
  const metrics = createMetrics();
  return createServer(async (request, response) => {
    const path = request.url.split('?')[0];
    if (path === '/metrics') {
      response.writeHead(200, { 'content-type': metrics.contentType });
      response.end(await metrics.text());
      return;
    }
    const traceId = newTraceId();
    response.setHeader('x-trace-id', traceId);
    await withTraceId(traceId, () => handle(copies, metrics, request, response, path));
  });
}
