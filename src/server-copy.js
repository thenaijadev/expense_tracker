// SPDX-License-Identifier: MIT
/**
 * Optional copy of the workspace on the user's own server.
 *
 * The tracker works without it. Nothing is sent until the user asks for it.
 * @module server-copy
 */

import { validateState } from './store.js';

async function request(path, options) {
  let response;
  try { response = await fetch(`./api/${path}`, { signal: AbortSignal.timeout(10000), ...options }); }
  catch (error) { throw new Error('Your server does not answer.', { cause: error }); }
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error ?? `Your server answered with status ${response.status}.`);
  if (!body) throw new Error('Your server sent an unreadable answer.');
  return body;
}

/**
 * Find out whether this page comes with a server.
 * @returns {Promise<boolean>} False on a static site, or if the server or its database is down.
 */
export async function serverAvailable() {
  try { return (await request('health')).status === 'ok'; }
  catch { return false; }
}

/**
 * Save a new copy on the server.
 * @param {module:store~State} state The state to copy.
 * @returns {Promise<string>} The ISO date of the copy.
 * @throws {Error} If the server refuses the copy or does not answer.
 */
export async function saveCopy(state) {
  const { savedAt } = await request('workspace', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(state),
  });
  return savedAt;
}

/**
 * Get the latest copy from the server.
 * @returns {Promise<module:store~State>} The validated state.
 * @throws {Error} If there is no copy, it is invalid, or the server does not answer.
 */
export async function latestCopy() {
  return validateState((await request('workspace')).state);
}
