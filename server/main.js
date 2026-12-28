// SPDX-License-Identifier: MIT
/**
 * Entry point of the copy server.
 *
 * `PORT` chooses the port, 3000 by default. The database is described by the
 * standard PostgreSQL variables: `PGHOST`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`.
 * @module server/main
 */

import pg from 'pg';
import { createApp } from './app.js';
import { postgresCopies } from './copies.js';
import { getLogger } from '../src/logger.js';
import { logInJson } from './logs.js';

const log = getLogger('server');
logInJson();
// Node.js would print these as plain text.
process.on('uncaughtException', error => {
  log.error('Stopping after an unexpected error: %s', error.code ?? error.name);
  process.exit(1);
});

const port = Number(process.env.PORT ?? 3000);
const pool = new pg.Pool({ connectionTimeoutMillis: 3000 });
// Without this listener, losing an idle connection would stop the process.
pool.on('error', error => log.error('Database connection lost: %s', error.code ?? error.name));

const copies = postgresCopies(pool);
await copies.prepare();

const server = createApp(copies);
server.listen(port, () => log.info('Listening on port %d', port));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    log.info('Stopping on %s', signal);
    server.close(() => pool.end());
    server.closeIdleConnections();
  });
}
