import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { createTransaction } from '../src/expenses.js';
import { emptyState } from '../src/store.js';

const state = {
  ...emptyState(),
  transactions: [createTransaction({ id: 'one', description: 'Lunch', amount: 12.5, category: 'Food & drink', date: '2026-12-01' })],
};

function memoryCopies() {
  const saved = [];
  return {
    saved,
    ping: async () => {},
    save: async value => { saved.push(value); return '2026-12-28T10:00:00.000Z'; },
    latest: async () => (saved.length ? { savedAt: '2026-12-28T10:00:00.000Z', state: saved.at(-1) } : null),
  };
}

async function start(t, copies) {
  const server = createApp(copies);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  return (path, options) => fetch(`http://127.0.0.1:${server.address().port}/api/${path}`, options);
}

const put = (body, type = 'application/json') => ({ method: 'PUT', headers: { 'content-type': type }, body });

test('a saved copy is returned unchanged', async t => {
  const call = await start(t, memoryCopies());
  assert.equal((await call('workspace')).status, 404);
  assert.equal((await call('workspace', put(JSON.stringify(state)))).status, 201);
  const answer = await call('workspace');
  assert.equal(answer.status, 200);
  assert.deepEqual((await answer.json()).state, state);
});

test('invalid copies are refused and not stored', async t => {
  const copies = memoryCopies();
  const call = await start(t, copies);
  assert.equal((await call('workspace', put('{broken'))).status, 400);
  assert.equal((await call('workspace', put(JSON.stringify({ ...state, currency: 'XXX' })))).status, 400);
  assert.equal((await call('workspace', put(JSON.stringify(state), 'text/plain'))).status, 415);
  assert.equal((await call('workspace', put('x'.repeat(10_000_001)))).status, 413);
  assert.deepEqual(copies.saved, []);
});

test('unknown addresses and methods are refused', async t => {
  const call = await start(t, memoryCopies());
  assert.equal((await call('nothing')).status, 404);
  assert.equal((await call('workspace', { method: 'DELETE' })).status, 405);
});

test('health and errors follow the database, without exposing its message', async t => {
  assert.equal((await (await start(t, memoryCopies()))('health')).status, 200);
  const down = async () => { throw new Error('password of user penny'); };
  const call = await start(t, { ping: down, latest: down, save: down });
  assert.equal((await call('health')).status, 503);
  const answer = await call('workspace');
  assert.equal(answer.status, 500);
  assert.doesNotMatch(await answer.text(), /password/);
});
