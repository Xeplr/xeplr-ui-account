// PEOPLE IN A COMPANY — the User Roles page's "Add a person" and "Where they
// work", without React. The server is @xeplr/auth's /admin/members (1.13):
//
//   POST   /auth/api/admin/members            { email, name?, roles?, workspaces?: [{ mtId2, roles? }] }
//   GET    /auth/api/admin/members/:userId     → { userId, memberships: [{ level, value, role }] }
//   DELETE /auth/api/admin/members/:userId     ?mtId2=…  (none: out of the company and all its workspaces)
//
// Roles are sent by NAME, as the server matches them. Someone with no account
// is invited by email; someone with one is only added.

/**
 * The request body for a form { email, name, roles: [names], places: [workspace ids] }.
 * No place: the roles are held in the whole company. Places: a member of each,
 * holding the roles there.
 */
export function memberBody(form) {
  form = form || {};
  var body = { email: String(form.email || '').trim().toLowerCase() };
  var name = String(form.name || '').trim();
  if (name) body.name = name;
  var roles = (form.roles || []).filter(Boolean);
  var places = (form.places || []).filter(Boolean);
  if (places.length) {
    body.roles = [];
    body.workspaces = places.map(function(id) { return { mtId2: id, roles: roles.slice() }; });
  } else {
    body.roles = roles.slice();
  }
  return body;
}

var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Why the form cannot be sent yet, or null. */
export function memberFormProblem(form) {
  if (!EMAIL.test(String((form && form.email) || '').trim())) return 'Type their email address.';
  return null;
}

/** A refusal from the members routes, in plain words. */
export function memberErrorWords(err, workspaceLabel, companyLabel) {
  var place = String(workspaceLabel || 'workspace').toLowerCase();
  var whole = String(companyLabel || 'client').toLowerCase();
  var code = err && err.code;
  if (code === 'WORKSPACE_UNCHECKED') return 'Only the Super Admin can add people to a ' + place + ' in this app: it cannot yet check which ' + whole + ' a ' + place + ' belongs to.';
  if (code === 'DEACTIVATED') return 'This person\'s account is switched off. It has to be switched back on before they can be added.';
  if (code === 'NO_COMPANY') return 'Choose a ' + whole + ' first, then add people to it.';
  if (code === 'USER_NOT_FOUND') return 'This person is not in this ' + whole + '.';
  if (code === 'ROLE_NOT_FOUND') return (err.message || 'That role does not exist') + '.';
  if (err && err.status === 503) return 'The invitation could not be sent: email is not set up yet. Set up the mail server (App Settings), then try again.';
  if (err && err.status === 403) return 'You cannot do that here: ' + (err.message || 'not allowed') + '.';
  return (err && err.message) || 'Something went wrong.';
}

/** What happened, after adding someone. */
export function memberAddedWords(result, email) {
  var who = (result && result.user && (result.user.name || result.user.email)) || email || 'They';
  if (result && result.invited) return 'Invitation sent to ' + ((result.user && result.user.email) || email) + '. They set a password from the email.';
  if (result && result.resent) return 'Invitation sent again to ' + ((result.user && result.user.email) || email) + '.';
  return who + ' added.';
}

/**
 * Memberships as rows to show — one per place, with the roles held there:
 * [{ key, label, roles: [names], mtId2 | null }], the company first.
 */
export function membershipRows(memberships, workspaces, companyLabel) {
  var nameOf = {};
  (workspaces || []).forEach(function(w) { nameOf[w.id] = w.name; });
  var byPlace = {};
  var order = [];
  (memberships || []).forEach(function(m) {
    var company = m.level === 'company';
    var key = company ? 'company' : m.level + ':' + m.value;
    if (!byPlace[key]) {
      byPlace[key] = { key: key, label: company ? ('The whole ' + String(companyLabel || 'client').toLowerCase()) : (nameOf[m.value] || m.value), roles: [], mtId2: company ? null : (m.level === 'mtId2' ? m.value : null), level: m.level, value: m.value };
      order.push(key);
    }
    if (m.role && byPlace[key].roles.indexOf(m.role) === -1) byPlace[key].roles.push(m.role);
  });
  order.sort(function(a, b) { return a === 'company' ? -1 : b === 'company' ? 1 : 0; });
  return order.map(function(k) { return byPlace[k]; });
}
