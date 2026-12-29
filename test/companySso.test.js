// Company single sign-on, the browser's side: what each call sends (real HTTP
// to a local recorder standing in for @xeplr/auth), where a sign-in opens, and
// the admin page's words. The flows themselves run against @xeplr/auth in its
// own tests (companySso.test.js there).
import test, { before, after } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import fs from 'node:fs';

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
      seen.push({ method: req.method, url: req.url, auth: req.headers.authorization || null, company: req.headers['x-company-id'] || null, body: body ? JSON.parse(body) : null });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(req.url === '/auth/api/sso/redeem'
        ? { accessToken: 'a', refreshToken: 'r', user: { id: 'u1' }, company: 'c1', landing: { mtId2: 'w1' } }
        : { ok: true }));
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + server.address().port;
  const { configure } = await import('../src/api.js');
  configure(base);
  const { registerMTs } = await import('../src/mt.js');
  registerMTs({ l1: { name: 'companyId', header: 'x-company-id' }, l2: { name: 'workspaceId', header: 'x-workspace-id' } });
});

after(() => server.close());

function last() { return seen[seen.length - 1]; }

test('redeeming a ticket carries no token and sends what @xeplr/auth reads', async () => {
  const api = await import('../src/api.js');
  const { setToken } = await import('../src/token.js');
  setToken('stale-token-from-before');
  const out = await api.redeemSsoTicket({ ticket: 'tk1', trustToken: 't1' });
  assert.deepEqual([last().method, last().url, last().body, last().auth], ['POST', '/auth/api/sso/redeem', { ticket: 'tk1', trustToken: 't1' }, null]);
  assert.deepEqual(out.landing, { mtId2: 'w1' });
  await api.redeemSsoTicket({ ticket: 'tk2' });
  assert.deepEqual(last().body, { ticket: 'tk2' }, 'no trustToken key when there is none');
});

test('the admin calls are signed and go to the open company', async () => {
  const sso = await import('../src/ssoAdmin.js');
  const { setToken } = await import('../src/token.js');
  const { setActiveScope } = await import('../src/activeScope.js');
  setToken('tok');
  setActiveScope('l1', { id: 'c1', name: 'Acme' });
  await sso.getSsoKeys();
  assert.deepEqual([last().method, last().url, last().auth, last().company], ['GET', '/auth/api/admin/sso/keys', 'Bearer tok', 'c1']);
  await sso.makeSsoKey('HR system');
  assert.deepEqual([last().method, last().url, last().body], ['POST', '/auth/api/admin/sso/keys', { name: 'HR system' }]);
  await sso.revokeSsoKey('k/1');
  assert.deepEqual([last().method, last().url], ['DELETE', '/auth/api/admin/sso/keys/k%2F1']);
  await sso.getSsoCalls(50);
  assert.equal(last().url, '/auth/api/admin/sso/calls?limit=50');
  await sso.getSsoCompanies();
  assert.equal(last().url, '/auth/api/admin/sso/companies');
  await sso.setSsoCompany('c2', { enabled: true, provider: 'acme' });
  assert.deepEqual([last().method, last().url, last().body], ['PUT', '/auth/api/admin/sso/companies/c2', { enabled: true, provider: 'acme' }]);
});

test('a sign-in opens the company and workspace it was made for; another company\'s workspace is closed', async () => {
  const { openLanding } = await import('../src/ssoLanding.js');
  const { getActiveScope, setActiveScope } = await import('../src/activeScope.js');
  setActiveScope('l1', { id: 'c9', name: 'Old' });
  setActiveScope('l2', { id: 'w9', name: 'Old place' });
  assert.deepEqual(openLanding({ company: 'c1', landing: { mtId2: 'w1', mtId3: 'not-registered' } }), ['l1', 'l2']);
  assert.equal(getActiveScope('l1').id, 'c1');
  assert.equal(getActiveScope('l2').id, 'w1');

  setActiveScope('l2', { id: 'w9', name: 'Old place' });
  setActiveScope('l1', { id: 'c9', name: 'Old' });
  openLanding({ company: 'c1', landing: {} });
  assert.equal(getActiveScope('l1').id, 'c1');
  assert.equal(getActiveScope('l2'), null, 'c9\'s workspace is not c1\'s');

  setActiveScope('l1', { id: 'c1', name: 'Acme' });
  setActiveScope('l2', { id: 'w1', name: 'Sales' });
  openLanding({ company: 'c1', landing: {} });
  assert.deepEqual(getActiveScope('l1'), { id: 'c1', name: 'Acme' }, 'the same company keeps its name');
  assert.deepEqual(getActiveScope('l2'), { id: 'w1', name: 'Sales' }, 'and its open workspace');
  assert.deepEqual(openLanding(null), []);
});

test('the Super Admin\'s list: every company of the app, with what auth holds; ones only auth knows kept', async () => {
  const { companyRows, providerOptions } = await import('../src/ssoAdmin.js');
  const rows = companyRows(
    [{ companyId: 'c2', enabled: true, provider: 'acme', providerLoaded: false, liveKeys: 1 }, { companyId: 'gone', enabled: true, liveKeys: 0 }],
    [{ id: 'c1', name: 'Zeta' }, { id: 'c2', name: 'Acme' }]);
  assert.deepEqual(rows.map((r) => [r.name, r.enabled, r.provider, r.providerLoaded, r.liveKeys]),
    [['Acme', true, 'acme', false, 1], ['gone', true, null, true, 0], ['Zeta', false, null, true, 0]]);
  assert.deepEqual(providerOptions(['acme'], null).map((o) => o.value), ['', 'acme']);
  // Names repeat: the code and maker tell them apart, and order them.
  const { companyDetail } = await import('../src/ssoAdmin.js');
  const twins = companyRows([], [{ id: 'b', name: 'xeplr labs', code: 'XL-9ZZZ', createdBy: 'ravi@x.test' }, { id: 'a', name: 'xeplr labs', code: 'XL-2M9D', createdBy: 'asha@x.test' }]);
  assert.deepEqual(twins.map(companyDetail), ['XL-2M9D · made by asha@x.test', 'XL-9ZZZ · made by ravi@x.test']);
  assert.equal(companyDetail({ code: null, createdBy: null }), '');
  assert.deepEqual(providerOptions([], 'old').map((o) => o.label), ['None — the common steps only', 'old (not loaded on this server)']);
});

test('calls and refusals in words', async () => {
  const { callRow, ssoErrorWords, keyNameProblem } = await import('../src/ssoAdmin.js');
  assert.deepEqual(callRow({ id: 1, operation: 'register', externalId: 'HR-1', status: 201 }), { id: 1, at: undefined, what: 'Register a person', who: 'HR-1', ok: true, result: 'Done' });
  assert.equal(callRow({ operation: 'own POST /subscribe', status: 404, code: 'NOT_FOUND' }).what, 'Own call: POST /subscribe');
  assert.equal(callRow({ operation: 'sign-in', status: 403, code: 'SSO_OFF' }).result, 'Refused (SSO_OFF) — 403');
  assert.match(ssoErrorWords({ code: 'SSO_OFF' }), /Super Admin switches it on/);
  assert.match(ssoErrorWords({ code: 'TOO_MANY_KEYS' }), /Revoke one first/);
  assert.equal(ssoErrorWords({ status: 403 }), 'You cannot manage single sign-on here.');
  assert.ok(keyNameProblem('  '));
  assert.equal(keyNameProblem('HR'), null);
});

test('the designs carry what their rules require, and the pages are routed', async () => {
  const { SSO_ADMIN_RULES, SSO_SIGN_IN_RULES } = await import('../src/validateDesign.js');
  const admin = fs.readFileSync(new URL('../src/designs/SsoAdminSample.jsx', import.meta.url), 'utf8');
  SSO_ADMIN_RULES.forEach((r) => assert.ok(admin.indexOf('id="' + r.id + '"') !== -1, r.id));
  const signIn = fs.readFileSync(new URL('../src/designs/SsoSignInSample.jsx', import.meta.url), 'utf8');
  SSO_SIGN_IN_RULES.forEach((r) => assert.ok(signIn.indexOf('id="' + r.id + '"') !== -1, r.id));
  const routes = fs.readFileSync(new URL('../src/authRoutes.jsx', import.meta.url), 'utf8');
  assert.match(routes, /path: '\/auth\/sso',\s+Page: SsoSignInPage,\s+group: 'public'/, '/auth/sso is public: auth\'s ticket url');
  const { ADMIN_PAGES } = await import('../src/adminPaths.js');
  assert.ok(ADMIN_PAGES.some((p) => p.key === 'sso' && p.path === '/auth/admin/sso'));
});
