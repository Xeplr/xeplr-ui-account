/**
 * The admin pages, in the order the admin view's tabs show them.
 * One list, read by authRoutes' manifest and by the AdminTabs design, so the
 * tabs and the routes cannot disagree about where a page lives.
 */
export var ADMIN_PAGES = [
  { key: 'userRoles',      label: 'User Roles',      path: '/auth/admin/user-roles' },
  { key: 'accessMatrix',   label: 'Access Matrix',   path: '/auth/admin/access-matrix' },
  { key: 'masterSettings', label: 'Master Settings', path: '/auth/admin/master-settings' },
  { key: 'sso',            label: 'Single sign-on',  path: '/auth/admin/sso' }
];

// The app's own admin pages (BI's Branding, say), after ours. The app
// renders the page at `path` itself; this only puts its tab beside ours.
var _appPages = [];

/**
 * Adds an app's own page to the admin tabs: { key, label, path, superAdminOnly? }.
 * Once, at start-up. The same key again replaces it.
 */
export function addAdminPage(page) {
  if (!page || !page.key || !page.label || !page.path) throw new Error('addAdminPage: key, label and path are required');
  if (ADMIN_PAGES.some(function(p) { return p.key === page.key; })) throw new Error('addAdminPage: "' + page.key + '" is one of ours');
  var entry = { key: String(page.key), label: String(page.label), path: String(page.path), superAdminOnly: page.superAdminOnly === true };
  var at = _appPages.findIndex(function(p) { return p.key === entry.key; });
  // Replaced in its place: a tab does not jump to the end.
  _appPages = at === -1 ? _appPages.concat([entry]) : _appPages.map(function(p, i) { return i === at ? entry : p; });
}

/** Every admin page: ours, then the app's. */
export function adminPageList() {
  return ADMIN_PAGES.concat(_appPages);
}

/** Forget the app's pages (tests). */
export function clearAdminPages() { _appPages = []; }
