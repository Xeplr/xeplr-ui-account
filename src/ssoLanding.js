import { getMtConfig } from './mt.js';
import { getActiveScope, setActiveScope } from './activeScope.js';

/**
 * WHERE A COMPANY'S SIGN-IN OPENS. @xeplr/auth's /sso/redeem answers the
 * company the ticket was made in and the workspace its system asked for
 * ({ company, landing: { mtId2, … } }). Once signed in, those become the
 * active scope, so the person lands there and not in whatever company the
 * browser last had open. Only levels the app registered (registerMTs) are
 * set; the app's picker fills in names.
 *
 * → the levels set, e.g. ['l1', 'l2'].
 */
export function openLanding(where) {
  if (!where) return [];
  var slots = getMtConfig().slots;
  var wanted = {};
  if (where.company) wanted.l1 = String(where.company);
  Object.keys(where.landing || {}).forEach(function(k) {
    var m = /^mtId([2-4])$/.exec(k);
    if (m && where.landing[k] !== undefined && where.landing[k] !== null && where.landing[k] !== '') wanted['l' + m[1]] = String(where.landing[k]);
  });
  var before = getActiveScope('l1');
  var sameCompany = Boolean(before && wanted.l1 && String(before.id) === wanted.l1);
  var set = [];
  ['l1', 'l2', 'l3', 'l4'].forEach(function(level) {
    if (!slots[level] || !wanted[level]) return;
    var now = getActiveScope(level);
    setActiveScope(level, now && String(now.id) === wanted[level] ? now : { id: wanted[level], name: wanted[level] });
    set.push(level);
  });
  // Another company opened without a workspace: the workspaces open before
  // were the other company's, so they go.
  if (wanted.l1 && !sameCompany) {
    ['l2', 'l3', 'l4'].forEach(function(level) {
      if (slots[level] && !wanted[level] && getActiveScope(level)) setActiveScope(level, null);
    });
  }
  return set;
}
