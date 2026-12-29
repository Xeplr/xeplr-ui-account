// What an admin may change on the Admin pages (src/adminReach.js): the same
// lines @xeplr/auth 1.11.2+ draws on the server, said on screen first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as r from '../src/adminReach.js';

test('adminReach', function() {
  var sa = { hasRole: function(n) { return n === 'Super Admin'; } };
  var ca = { hasRole: function(n) { return n === 'CompanyAdmin'; } };
  assert.equal(r.isSuperAdminOf(sa), true);
  assert.equal(r.isSuperAdminOf(ca), false);
  assert.equal(r.isSuperAdminOf(null), false, 'no AccessProvider: not the Super Admin');

  assert.deepEqual(r.adminPagesFor(true).map(function(p) { return p.key; }), ['userRoles', 'accessMatrix', 'masterSettings', 'sso']);
  assert.deepEqual(r.adminPagesFor(false).map(function(p) { return p.key; }), ['userRoles', 'accessMatrix', 'sso'], 'the catalog is the Super Admin\'s; a company\'s keys are its admin\'s');

  var viewer = { id: 'v', name: 'Viewer', scope: 'company', mtId1: '*' };
  var old = { id: 'o', name: 'Old', scope: 'company', mtId1: null };
  var own = { id: 'a', name: 'C1 Analyst', scope: 'company', mtId1: 'c1' };
  var sys = { id: 's', name: 'Licence Manager', scope: 'system', mtId1: '*' };
  assert.equal(r.roleGrantLock(viewer, true), null, 'the Super Admin changes every role');
  assert.match(r.roleGrantLock(viewer, false), /Every company shares this role/);
  assert.match(r.roleGrantLock(old, false), /Every company shares/, 'a role with no company is shared');
  assert.match(r.roleGrantLock(sys, false), /Only the Super Admin/);
  assert.equal(r.roleGrantLock(own, false), null, 'the company\'s own role is its admin\'s');

  var alice = { id: 'u', roles: [{ id: 'v', heldIn: 'install' }, { id: 'a', heldIn: 'company' }] };
  assert.match(r.userRoleLock(alice, viewer, false), /whole install by the Super Admin/);
  assert.equal(r.userRoleLock(alice, own, false), null, 'given in the company: taken back there');
  assert.equal(r.userRoleLock({ id: 'u', roles: [] }, viewer, false), null, 'a shared role can be given in the company');
  assert.match(r.userRoleLock(alice, sys, false), /Only the Super Admin/);
  assert.equal(r.userRoleLock(alice, viewer, true), null);

  assert.equal(r.addRoleLock(true), null);
  assert.match(r.addRoleLock(false), /Only the Super Admin adds roles/);
  assert.equal(r.sharedRolesNote(true), null);
  assert.match(r.sharedRolesNote(false), /Your company's own roles are yours/);
});

test('an app adds its own admin page: after ours, for every admin unless Super Admin only; ours cannot be taken over', async () => {
  const paths = await import('../src/adminPaths.js');
  const r = await import('../src/adminReach.js');
  paths.addAdminPage({ key: 'branding', label: 'Branding', path: '/admin/branding' });
  paths.addAdminPage({ key: 'audit', label: 'Audit', path: '/admin/audit', superAdminOnly: true });
  paths.addAdminPage({ key: 'branding', label: 'Branding', path: '/admin/brand' });
  try {
    assert.deepEqual(r.adminPagesFor(true).map((p) => p.key), ['userRoles', 'accessMatrix', 'masterSettings', 'sso', 'branding', 'audit']);
    assert.deepEqual(r.adminPagesFor(false).map((p) => p.key), ['userRoles', 'accessMatrix', 'sso', 'branding']);
    assert.equal(paths.adminPageList().filter((p) => p.key === 'branding')[0].path, '/admin/brand', 'the same key again replaces it');
    assert.throws(() => paths.addAdminPage({ key: 'sso', label: 'Mine', path: '/x' }), /one of ours/);
    assert.throws(() => paths.addAdminPage({ key: 'x' }), /required/);
  } finally {
    paths.clearAdminPages();
  }
  assert.deepEqual(r.adminPagesFor(true).map((p) => p.key), ['userRoles', 'accessMatrix', 'masterSettings', 'sso']);
});
