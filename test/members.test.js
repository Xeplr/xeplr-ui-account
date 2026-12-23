// People in a company — the User Roles page's Add a person / Where they work:
// the body sent, the words shown for each refusal, the places listed, and the
// three calls over real HTTP to a local stand-in for @xeplr/auth.
import test, { before, after } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { memberBody, memberFormProblem, memberErrorWords, memberAddedWords, membershipRows } from '../src/membersModel.js';

function storage() {
  const store = new Map();
  return { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() };
}
global.localStorage = storage();
global.sessionStorage = storage();

test('the body: roles in the client, or in each place ticked', () => {
  assert.deepEqual(memberBody({ email: ' Riya@X.Y ', name: ' Riya ', roles: ['User'], places: [] }),
    { email: 'riya@x.y', name: 'Riya', roles: ['User'] });
  assert.deepEqual(memberBody({ email: 'a@x.y', name: '', roles: ['Controller'], places: ['p1', 'p2'] }),
    { email: 'a@x.y', roles: [], workspaces: [{ mtId2: 'p1', roles: ['Controller'] }, { mtId2: 'p2', roles: ['Controller'] }] });
  assert.deepEqual(memberBody({ email: 'a@x.y' }), { email: 'a@x.y', roles: [] });
  assert.deepEqual(memberBody(null), { email: '', roles: [] });
});

test('the form needs an email', () => {
  assert.equal(memberFormProblem({ email: 'nope' }), 'Type their email address.');
  assert.equal(memberFormProblem(null), 'Type their email address.');
  assert.equal(memberFormProblem({ email: 'a@x.y' }), null);
});

test('each refusal in plain words', () => {
  const e = (props) => Object.assign(new Error(props.message || 'x'), props);
  assert.match(memberErrorWords(e({ code: 'WORKSPACE_UNCHECKED', status: 403 }), 'Plant'), /Only the Super Admin can add people to a plant/);
  assert.match(memberErrorWords(e({ code: 'DEACTIVATED', status: 409 })), /switched off/);
  assert.match(memberErrorWords(e({ code: 'EMAIL_NOT_SET_UP', status: 503 })), /email is not set up/);
  assert.match(memberErrorWords(e({ code: 'NO_COMPANY', status: 400 })), /Choose a client first/);
  assert.match(memberErrorWords(e({ code: 'USER_NOT_FOUND', status: 404 })), /not in this client/);
  assert.equal(memberErrorWords(e({ code: 'ROLE_NOT_FOUND', status: 404, message: 'No role "Boss"' })), 'No role "Boss".');
  assert.match(memberErrorWords(e({ code: 'SYSTEM_SCOPE', status: 403, message: 'A system role' })), /^You cannot do that here: A system role/);
  assert.equal(memberErrorWords(e({ status: 400, message: 'A valid email is required' })), 'A valid email is required');
  // The whole is named as the app calls it (companyLabel), "client" when it says nothing.
  assert.match(memberErrorWords(e({ code: 'NO_COMPANY', status: 400 }), 'Workspace', 'Company'), /Choose a company first/);
  assert.match(memberErrorWords(e({ code: 'USER_NOT_FOUND', status: 404 }), 'Workspace', 'Company'), /not in this company/);
  assert.match(memberErrorWords(e({ code: 'WORKSPACE_UNCHECKED', status: 403 }), 'Workspace', 'Company'), /which company a workspace belongs to/);
  assert.equal(memberErrorWords(null), 'Something went wrong.');
  assert.match(memberErrorWords(e({ code: 'WORKSPACE_UNCHECKED' })), /to a workspace/);
});

test('what happened, after adding', () => {
  assert.match(memberAddedWords({ invited: true, user: { email: 'n@x.y' } }), /^Invitation sent to n@x.y\./);
  assert.equal(memberAddedWords({ resent: true, user: { email: 'n@x.y' } }), 'Invitation sent again to n@x.y.');
  assert.equal(memberAddedWords({ user: { name: 'Kavya', email: 'k@x.y' } }), 'Kavya added.');
  assert.equal(memberAddedWords(null, 'k@x.y'), 'k@x.y added.');
  assert.equal(memberAddedWords(null), 'They added.');
});

test('places: the client first, one row per place with its roles, named from the workspaces', () => {
  const rows = membershipRows([
    { level: 'mtId2', value: 'p1', role: 'Controller' },
    { level: 'company', value: 'c1', role: null },
    { level: 'mtId2', value: 'p1', role: 'User' },
    { level: 'mtId2', value: 'p1', role: 'User' },
    { level: 'mtId2', value: 'p9', role: null },
    { level: 'mtId3', value: 'l1', role: 'User' }
  ], [{ id: 'p1', name: 'Pune' }]);
  assert.deepEqual(rows.map((r) => [r.key, r.label, r.roles, r.mtId2]), [
    ['company', 'The whole client', [], null],
    ['mtId2:p1', 'Pune', ['Controller', 'User'], 'p1'],
    ['mtId2:p9', 'p9', [], 'p9'],
    ['mtId3:l1', 'l1', ['User'], null]
  ]);
  assert.deepEqual(membershipRows(null), []);
  assert.equal(membershipRows([{ level: 'company', value: 'c1', role: null }], [], 'Company')[0].label, 'The whole company', 'named as the app calls it');
});

let server, seen = [], answer = null;
before(async () => {
  server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      seen.push({ method: req.method, url: req.url, body: body ? JSON.parse(body) : null });
      const a = answer || { status: 200, body: { ok: true } };
      res.writeHead(a.status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(a.body));
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { configure } = await import('../src/api.js');
  configure('http://127.0.0.1:' + server.address().port);
});
after(() => server.close());

test('add, list and remove send what /admin/members expects', async () => {
  const api = await import('../src/adminApi.js');
  seen = [];
  answer = { status: 201, body: { user: { id: 'u1', email: 'a@x.y' }, invited: true, memberships: [] } };
  const made = await api.addMember(memberBody({ email: 'a@x.y', roles: ['User'], places: ['p1'] }));
  assert.equal(made.invited, true);
  answer = { status: 200, body: { userId: 'u/1', memberships: [{ level: 'company', value: 'c1', role: 'User' }] } };
  const where = await api.getMemberships('u/1');
  assert.equal(where.memberships.length, 1);
  answer = { status: 200, body: { removed: 1, from: 'mtId2' } };
  await api.removeMembership('u1', 'p 1');
  await api.removeMembership('u1');
  assert.deepEqual(seen.map((s) => s.method + ' ' + s.url), [
    'POST /auth/api/admin/members',
    'GET /auth/api/admin/members/u%2F1',
    'DELETE /auth/api/admin/members/u1?mtId2=p%201',
    'DELETE /auth/api/admin/members/u1'
  ]);
  assert.deepEqual(seen[0].body, { email: 'a@x.y', roles: [], workspaces: [{ mtId2: 'p1', roles: ['User'] }] });
});

test('a refusal reaches the words with its code', async () => {
  const api = await import('../src/adminApi.js');
  answer = { status: 403, body: { error: 'This app does not tell…', code: 'WORKSPACE_UNCHECKED' } };
  await assert.rejects(api.addMember({ email: 'a@x.y' }), (err) => {
    assert.equal(err.code, 'WORKSPACE_UNCHECKED');
    assert.match(memberErrorWords(err, 'Plant'), /plant/);
    return true;
  });
  answer = { status: 503, body: { error: 'The invitation could not be sent: email is not set up', code: 'EMAIL_NOT_SET_UP' } };
  await assert.rejects(api.addMember({ email: 'a@x.y' }), (err) => /email is not set up yet/.test(memberErrorWords(err)));
  answer = null;
});
