// SPDX-License-Identifier: MIT
/**
 * Copies of the workspace, kept in PostgreSQL.
 *
 * Saving adds a row instead of replacing one, so a wrong save does not destroy
 * the previous copies. Only the most recent ones are kept.
 * @module server/copies
 */

/**
 * @typedef {object} Copies
 * @property {function(): Promise<void>} prepare Create the table if it is missing.
 * @property {function(): Promise<void>} ping Reject if the database does not answer.
 * @property {function(module:store~State): Promise<string>} save Store a valid state; resolves to its ISO date.
 * @property {function(): Promise<?{savedAt: string, state: module:store~State}>} latest The latest copy, or null.
 */

/** Number of copies kept. */
export const KEPT_COPIES = 20;

/**
 * Keep copies in a PostgreSQL database.
 * @param {object} pool A `Pool` of the `pg` package.
 * @returns {module:server/copies~Copies} The copies.
 */
export function postgresCopies(pool) {
  return {
    async prepare() {
      await pool.query(`CREATE TABLE IF NOT EXISTS workspace_copies (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        saved_at timestamptz NOT NULL DEFAULT now(),
        state jsonb NOT NULL
      )`);
    },
    async ping() {
      await pool.query('SELECT 1');
    },
    async save(state) {
      const { rows } = await pool.query('INSERT INTO workspace_copies (state) VALUES ($1) RETURNING saved_at', [JSON.stringify(state)]);
      await pool.query('DELETE FROM workspace_copies WHERE id NOT IN (SELECT id FROM workspace_copies ORDER BY id DESC LIMIT $1)', [KEPT_COPIES]);
      return rows[0].saved_at.toISOString();
    },
    async latest() {
      const { rows } = await pool.query('SELECT saved_at, state FROM workspace_copies ORDER BY id DESC LIMIT 1');
      return rows.length ? { savedAt: rows[0].saved_at.toISOString(), state: rows[0].state } : null;
    },
  };
}
