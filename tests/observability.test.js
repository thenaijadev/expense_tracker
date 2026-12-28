import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createApp } from '../server/app.js';
import { logInJson } from '../server/logs.js';
import { getLogger, sendRecordsTo } from '../src/logger.js';
import { emptyState } from '../src/store.js';

const wait = () => new Promise(resolve => setTimeout(resolve, 20));
const down = async () => { await wait(); throw Object.assign(new Error('password of user penny'), { code: 'ECONNREFUSED' }); };

async function start(t, copies) {
  const server = createApp({ ping: wait, save: async () => { await wait(); return 'now'; }, latest: down, ...copies });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  return (path, options) => fetch(`http://127.0.0.1:${server.address().port}${path}`, options);
}

function capture(t) {
  const names = ['api', 'store'];
  const lines = [];
  for (const name of names) getLogger(name).setLevel('info', false);
  logInJson(line => lines.push(line));
  t.after(() => { sendRecordsTo(null); for (const name of names) getLogger(name).resetLevel(); });
  return lines;
}

const put = body => ({ method: 'PUT', headers: { 'content-type': 'application/json' }, body });

test('every line is JSON, and the lines of a request share its trace ID', async t => {
  const lines = capture(t);
  const call = await start(t);
  const answers = await Promise.all([
    call('/api/workspace', put(JSON.stringify(emptyState()))),
    call('/api/workspace'),
    call('/api/workspace', put(JSON.stringify(emptyState()))),
  ]);
  const records = lines.map(line => JSON.parse(line));
  for (const record of records) {
    assert.ok(!Number.isNaN(Date.parse(record.timestamp)));
    assert.ok(record.level && record.message);
    assert.match(record.trace_id, /^[0-9a-f]{32}$/);
  }
  const ids = answers.map(answer => answer.headers.get('x-trace-id'));
  assert.equal(new Set(ids).size, 3);
  for (const [index, id] of ids.entries()) {
    const own = records.filter(record => record.trace_id === id);
    assert.ok(own.length >= 3, `${own.length} lines`);
    assert.equal(own.at(-1).status, answers[index].status);
  }
  assert.ok(records.some(record => record.level === 'error' && record.message.includes('ECONNREFUSED')));
  assert.doesNotMatch(lines.join(''), /password/);
});

test('a line break in a value cannot add a line', t => {
  const lines = capture(t);
  getLogger('api').info('Received %s', 'one\n{"level":"error"}');
  assert.equal(lines.length, 1);
  assert.equal(lines[0].trimEnd().split('\n').length, 1);
});

test('a server that cannot start says so in JSON', () => {
  const { status, stdout, stderr } = spawnSync(process.execPath, ['server/main.js'], {
    env: { ...process.env, LOG_LEVEL: 'info', PGHOST: '127.0.0.1', PGPORT: '1' }, encoding: 'utf8',
  });
  assert.equal(status, 1);
  assert.equal(stderr, '');
  const records = stdout.trim().split('\n').map(line => JSON.parse(line));
  assert.equal(records.at(-1).level, 'error');
  assert.match(records.at(-1).message, /ECONNREFUSED/);
});
