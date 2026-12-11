// Google sign-in's model: what each call sends (real HTTP to a local recorder
// standing in for @xeplr/auth) — the start and the return carry no token, the
// ways-in calls do. The flows themselves run against @xeplr/auth in its own
// tests (googleSignIn.test.js there).
import test, { before, after } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';

function storage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear()
  };
}
global.localStorage = storage();
global.sessionStorage = storage();

let server, base, seen = [];

before(async () => {
  server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      seen.push({ method: req.method, url: req.url, auth: req.headers.authorization || null, body: body ? JSON.parse(body) : null });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(req.url === '/auth/api/login/google/start'
        ? { url: 'https://accounts.google.com/o/oauth2/v2/auth?state=s1' }
        : req.url === '/auth/api/sign-in-ways'
          ? { methods: ['password', 'google'], password: false, google: { email: 'a@gmail.com' }, phone: null }
          : { ok: true }));
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + server.address().port;
  const { configure } = await import('../src/api.js');
  configure(base);
});

after(() => server.close());

function last() { return seen[seen.length - 1]; }

test('the start and the return from Google carry no token, and send what @xeplr/auth reads', async () => {
  const api = await import('../src/api.js');
  const { setToken } = await import('../src/token.js');
  setToken('stale-token-from-before');
  const started = await api.startGoogleSignIn();
  assert.equal(started.url, 'https://accounts.google.com/o/oauth2/v2/auth?state=s1');
  assert.deepEqual([last().method, last().url, last().auth], ['GET', '/auth/api/login/google/start', null]);

  await api.finishGoogleSignIn({ code: 'c1', state: 's1', trustToken: 't1' });
  assert.deepEqual([last().method, last().url, last().body, last().auth], ['POST', '/auth/api/login/google', { code: 'c1', state: 's1', trustToken: 't1' }, null]);
  await api.finishGoogleSignIn({ code: 'c2', state: 's2' });
  assert.deepEqual(last().body, { code: 'c2', state: 's2' }, 'no trustToken key when there is none');
});

test('my ways in: signed calls', async () => {
  const api = await import('../src/api.js');
  const { setToken } = await import('../src/token.js');
  setToken('acc');
  const ways = await api.getSignInWays();
  assert.equal(ways.google.email, 'a@gmail.com');
  assert.deepEqual([last().method, last().url, last().auth], ['GET', '/auth/api/sign-in-ways', 'Bearer acc']);
  await api.setFirstPassword({ newPassword: 'pw1' });
  assert.deepEqual([last().method, last().url, last().body, last().auth], ['POST', '/auth/api/set-password', { newPassword: 'pw1' }, 'Bearer acc']);
  await api.unlinkSignInWay('google');
  assert.deepEqual([last().method, last().url, last().auth], ['DELETE', '/auth/api/sign-in-ways/google', 'Bearer acc']);
});

test('the route table has the page Google sends people back to', async () => {
  const src = await import('node:fs').then((fs) => fs.readFileSync(new URL('../src/authRoutes.jsx', import.meta.url), 'utf8'));
  assert.match(src, /key: 'google',\s+path: '\/auth\/google',\s+Page: GoogleSignInPage,\s+group: 'public'/);
});
