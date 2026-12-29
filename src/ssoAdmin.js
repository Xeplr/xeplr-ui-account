import { authFetch } from './api.js';

// COMPANY SINGLE SIGN-ON — the admin side, without React. The server is
// @xeplr/auth (1.16+):
//
//   the company's admin (sso:manage), in the open company:
//     GET    /auth/api/admin/sso/keys        → { companyId, enabled, keys, liveKeysAllowed }
//     POST   /auth/api/admin/sso/keys        { name } → { id, name, key, keyPrefix }  (the key, this once)
//     DELETE /auth/api/admin/sso/keys/:id
//     GET    /auth/api/admin/sso/calls       → { calls }
//   the Super Admin:
//     GET    /auth/api/admin/sso/companies             → { companies, providers }
//     PUT    /auth/api/admin/sso/companies/:companyId  { enabled, provider }

export function getSsoKeys() { return authFetch('/auth/api/admin/sso/keys'); }

export function makeSsoKey(name) {
  return authFetch('/auth/api/admin/sso/keys', { method: 'POST', body: JSON.stringify({ name: name }) });
}

export function revokeSsoKey(id) {
  return authFetch('/auth/api/admin/sso/keys/' + encodeURIComponent(id), { method: 'DELETE' });
}

export function getSsoCalls(limit) {
  return authFetch('/auth/api/admin/sso/calls' + (limit ? '?limit=' + encodeURIComponent(limit) : ''));
}

export function getSsoCompanies() { return authFetch('/auth/api/admin/sso/companies'); }

export function setSsoCompany(companyId, change) {
  return authFetch('/auth/api/admin/sso/companies/' + encodeURIComponent(companyId), { method: 'PUT', body: JSON.stringify(change || {}) });
}

/**
 * The Super Admin's list: every company of the app (names, and the code and
 * maker that tell same-named ones apart, from the app's own list), with what
 * auth holds for it. A company auth has never heard of is
 * off with no code. Companies only auth knows (deleted in the app, say) are
 * kept, named by their id.
 */
export function companyRows(serverRows, appCompanies) {
  var held = {};
  (serverRows || []).forEach(function(r) { held[String(r.companyId)] = r; });
  var rows = (appCompanies || []).map(function(c) {
    var r = held[String(c.id)] || {};
    delete held[String(c.id)];
    return { companyId: String(c.id), name: c.name || String(c.id), code: c.code || null, createdBy: c.createdBy || null,
      enabled: Boolean(r.enabled), provider: r.provider || null, providerLoaded: r.providerLoaded !== false, liveKeys: r.liveKeys || 0 };
  });
  Object.keys(held).forEach(function(id) {
    var r = held[id];
    rows.push({ companyId: id, name: id, code: null, createdBy: null, enabled: Boolean(r.enabled), provider: r.provider || null,
      providerLoaded: r.providerLoaded !== false, liveKeys: r.liveKeys || 0 });
  });
  return rows.sort(function(a, b) { return a.name.localeCompare(b.name) || String(a.code || '').localeCompare(String(b.code || '')); });
}

/** What tells a company apart from others of the same name: "XL-7K3Q · made by asha@…", or ''. */
export function companyDetail(row) {
  return [row && row.code, row && row.createdBy ? 'made by ' + row.createdBy : null].filter(Boolean).join(' · ');
}

/** The company code options: none, then each loaded name; a linked name not loaded is kept, marked. */
export function providerOptions(names, current) {
  var out = [{ value: '', label: 'None — the common steps only' }];
  (names || []).forEach(function(n) { out.push({ value: n, label: n }); });
  if (current && (names || []).indexOf(current) === -1) out.push({ value: current, label: current + ' (not loaded on this server)' });
  return out;
}

var CALL_WORDS = {
  'register': 'Register a person', 'get-user': 'Look up a person', 'give-role': 'Give a role', 'take-role': 'Take a role away',
  'sign-out': 'Sign out everywhere', 'sign-in': 'Sign in', 'remove': 'Take out of the company', 'roles': 'List roles'
};

/** A recorded call, in words: what was asked, for whom, and how it went. */
export function callRow(call) {
  var op = String(call.operation || '');
  var what = CALL_WORDS[op] || (op.indexOf('own ') === 0 ? 'Own call: ' + op.slice(4) : op);
  var ok = call.status >= 200 && call.status < 300;
  return { id: call.id, at: call.at, what: what, who: call.externalId || '', ok: ok,
    result: ok ? 'Done' : 'Refused' + (call.code ? ' (' + call.code + ')' : '') + ' — ' + call.status };
}

/** A refusal from the SSO admin routes, in plain words. */
export function ssoErrorWords(err) {
  var code = err && err.code;
  if (code === 'SSO_OFF') return 'Single sign-on is switched off for this company. The Super Admin switches it on.';
  if (code === 'TOO_MANY_KEYS') return 'This company already has two live keys. Revoke one first.';
  if (code === 'PROVIDER_UNKNOWN') return (err.message || 'That company code is not loaded on this server') + '.';
  if (code === 'NO_COMPANY') return 'Choose a company first.';
  if (err && err.status === 403) return 'You cannot manage single sign-on here.';
  return (err && err.message) || 'Something went wrong.';
}

/** Why a key cannot be made yet, or null. */
export function keyNameProblem(name) {
  return String(name || '').trim() ? null : 'Name the system that will use the key (e.g. "HR system").';
}
