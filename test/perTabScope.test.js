// A level registered perTab keeps its active value in this tab
// (sessionStorage), the others in the browser (localStorage): two tabs on two
// projects never send each other's, while the studio stays the same in both.
import test from 'node:test';
import assert from 'node:assert';

function memoryStore() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    key: (i) => Array.from(m.keys())[i] ?? null,
    get length() { return m.size; }
  };
}
global.localStorage = memoryStore();
global.sessionStorage = memoryStore();
global.window = new EventTarget();
const sent = [];
global.fetch = async (url, options) => {
  sent.push({ studio: options.headers['x-studio-id'], project: options.headers['x-project-id'] });
  return new Response('{"dataArray":[]}', { status: 200, headers: { 'content-type': 'application/json' } });
};

const { authFetch, configure } = await import('../src/api.js');
const { registerMTs, getMtConfig } = await import('../src/mt.js');
const { setActiveScope, getActiveScope, clearActiveScope } = await import('../src/activeScope.js');
configure({ baseUrl: '' });
registerMTs({ l1: { name: 'studioId', header: 'x-studio-id' }, l2: { name: 'projectId', header: 'x-project-id', perTab: true } });

test('the config keeps perTab', () => {
  assert.equal(getMtConfig().slots.l2.perTab, true);
  assert.equal(getMtConfig().slots.l1.perTab, undefined);
});

test('a perTab level is kept in this tab, the others in the browser — and both are sent', async () => {
  setActiveScope('l1', { id: 's1' });
  setActiveScope('l2', { id: 'p1' });
  assert.ok(localStorage.getItem('xeplr:activeScope:l1'));
  assert.equal(localStorage.getItem('xeplr:activeScope:l2'), null, 'not in the browser');
  assert.ok(sessionStorage.getItem('xeplr:activeScope:l2'));
  assert.deepEqual(getActiveScope('l2'), { id: 'p1' });
  await authFetch('/x');
  assert.deepEqual(sent.at(-1), { studio: 's1', project: 'p1' });
});

test('another tab (a fresh sessionStorage) has the studio but not the project', async () => {
  global.sessionStorage = memoryStore();
  assert.equal(getActiveScope('l2'), null);
  assert.deepEqual(getActiveScope('l1'), { id: 's1' });
  await authFetch('/x');
  assert.deepEqual(sent.at(-1), { studio: 's1', project: undefined });
});

test('clearing every level clears this tab\'s too', () => {
  setActiveScope('l2', { id: 'p2' });
  clearActiveScope();
  assert.equal(getActiveScope('l1'), null);
  assert.equal(getActiveScope('l2'), null);
});
