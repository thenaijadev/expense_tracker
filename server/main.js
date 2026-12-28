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

const log = getLogger('server');
const port = Number(process.env.PORT ?? 3000);
const pool = new pg.Pool({ connectionTimeoutMillis: 3000 });
// Without this listener, losing an idle connection would stop the process.
pool.on('error', error => log.error('Database connection lost:', error.code ?? error.name));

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
