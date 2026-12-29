// WHAT AN ADMIN MAY CHANGE ON THE ADMIN PAGES. Pure: no React.
//
// @xeplr/auth (1.11.2+) holds everyone but the Super Admin to the company
// they work in: they see its members, give roles inside it, and change only
// what the company's OWN roles reach. Shared roles (generic, mtId1 '*':
// Viewer, Creator, …), system roles, a role given for the whole install and
// the catalog itself (Master Settings) are the Super Admin's. The server
// refuses them anyway; these say so on screen first, with the reason, so a
// click never fails for a rule the page could have shown.

import { adminPageList } from './adminPaths.js';

export var SUPER_ADMIN = 'Super Admin';

/** Whether the signed-in person is the Super Admin, from useAccess()'s value (null-safe). */
export function isSuperAdminOf(access) {
  return !!(access && access.hasRole && access.hasRole(SUPER_ADMIN));
}

/** The admin tabs to show: Master Settings (the catalog, every company's) is the Super Admin's. */
export function adminPagesFor(superAdmin) {
  var all = adminPageList();
  return superAdmin ? all : all.filter(function(p) { return p.key !== 'masterSettings' && !p.superAdminOnly; });
}

/** A role every company shares: generic ('*', or older rows with no company), or a system role. */
export function isSharedRole(role) {
  return !!role && (role.scope === 'system' || !role.mtId1 || role.mtId1 === '*');
}

/**
 * Why this role's grants (Access Matrix) cannot be changed here, or null
 * when they can: the Super Admin changes every role; anyone else their
 * company's own roles only.
 */
export function roleGrantLock(role, superAdmin) {
  if (superAdmin || !role) return null;
  if (role.scope === 'system') return 'Only the Super Admin changes this role';
  if (isSharedRole(role)) return 'Every company shares this role: only the Super Admin changes what it reaches';
  return null;
}

/**
 * Why this person's role cannot be given or taken here, or null (User
 * Roles). A role the Super Admin gave for the whole install is theirs to
 * take away; anything else a company's admin gives and takes in their
 * company.
 */
export function userRoleLock(user, role, superAdmin) {
  if (superAdmin || !user || !role) return null;
  if (role.scope === 'system') return 'Only the Super Admin gives this role';
  var held = (user.roles || []).filter(function(r) { return r.id === role.id; })[0];
  if (held && held.heldIn === 'install') return 'Given for the whole install by the Super Admin';
  return null;
}

/** Adding a role is the Super Admin's. Null when they may; else why not. */
export function addRoleLock(superAdmin) {
  return superAdmin ? null : 'Only the Super Admin adds roles';
}

/** The line above the Access Matrix for a company's admin, or null for the Super Admin. */
export function sharedRolesNote(superAdmin) {
  return superAdmin ? null
    : 'Shared roles are the same in every company, so only the Super Admin changes what they reach. Your company\'s own roles are yours to change.';
}
