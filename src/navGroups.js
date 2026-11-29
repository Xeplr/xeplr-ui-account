// DRAWER SECTIONS — no React.
//
// How the drawer's items are laid out: which items sit together under which
// heading, which headings are folded shut, and which items are pinned to the
// bottom of the drawer (Help).
//
// Two shapes, and the first one is what every app that existed before
// grouped nav still gets, unchanged:
//
//   1. FLAT (no `drawerGroups`): items without a `group` first, then one plain
//      section per `group` string in first-seen order, under a small heading.
//      No folding, nothing remembered, the drawer starts as the icon rail.
//   2. GROUPED (`drawerGroups` given): the app declares its sections —
//      [{ key, label?, icon?, collapsible?, defaultOpen? }] — in the order they
//      are drawn. Each heading can fold its section shut (remembered per
//      browser), and the drawer starts open and docked beside the page.
//
// Either way an item is still matched by its KEY against the menus rows
// (menuLabels.js) before it gets here — a section is only a place to draw an
// item, never a reason to show one. A section left with no items after that
// filter is not drawn.

/** Where a section's fold state is kept (localStorage), per browser. */
export var GROUPS_OPEN_KEY = 'xeplr-nav-groups-open';
/** Where the grouped drawer's open/rail choice is kept (localStorage), per browser. */
export var DRAWER_OPEN_KEY = 'xeplr-nav-drawer-open';

function isBottom(item) {
  return item && item.pin === 'bottom';
}

/**
 * @param items   the drawer items this person may see (already labelled, in order)
 * @param groups  the app's declared sections, or nothing for the flat drawer
 * @returns {{ sections: Array<{ key, label, icon, collapsible, defaultOpen, declared, items }>, bottom: Array }}
 *   A section with key null is the unheaded run of items at the top.
 */
export function layoutDrawer(items, groups) {
  var list = items || [];
  var bottom = list.filter(isBottom);
  var main = list.filter(function(item) { return !isBottom(item); });

  var declared = {};
  var declaredOrder = [];
  (groups || []).forEach(function(g) {
    if (!g || !g.key || declared[g.key]) return;
    declared[g.key] = g;
    declaredOrder.push(g.key);
  });

  var ungrouped = [];
  var byGroup = {};
  var undeclaredOrder = [];
  main.forEach(function(item) {
    if (!item.group) { ungrouped.push(item); return; }
    if (!byGroup[item.group]) {
      byGroup[item.group] = [];
      if (!declared[item.group]) undeclaredOrder.push(item.group);
    }
    byGroup[item.group].push(item);
  });

  var sections = [];
  if (ungrouped.length) sections.push(section(null, null, ungrouped));
  declaredOrder.forEach(function(key) {
    if (byGroup[key]) sections.push(section(key, declared[key], byGroup[key]));
  });
  // An item naming a section the app did not declare still shows — under a
  // plain heading, as in the flat drawer — rather than vanishing.
  undeclaredOrder.forEach(function(key) {
    sections.push(section(key, null, byGroup[key]));
  });
  return { sections: sections, bottom: bottom };
}

function section(key, decl, items) {
  return {
    key: key,
    label: key == null ? null : ((decl && decl.label) || key),
    icon: (decl && decl.icon) || null,
    // Only a declared section folds: a flat drawer's headings stay what they were.
    collapsible: !!decl && decl.collapsible !== false,
    defaultOpen: !decl || decl.defaultOpen !== false,
    declared: !!decl,
    items: items
  };
}

/** Items whose label (or key) contains the query, case-insensitive. Empty query = all. */
export function filterDrawerItems(items, query) {
  var q = String(query || '').trim().toLowerCase();
  if (!q) return items || [];
  return (items || []).filter(function(item) {
    return String(item.label || item.key || item.name || '').toLowerCase().indexOf(q) !== -1;
  });
}

/**
 * Is this section unfolded? `openState` is { [key]: boolean } as remembered;
 * a key never touched follows the section's `defaultOpen`. A section that
 * cannot fold is always open, and so is everything while a search is typed —
 * a match hidden inside a folded section is a match not found.
 */
export function isSectionOpen(sec, openState, searching) {
  if (!sec.collapsible || searching) return true;
  var v = openState && openState[sec.key];
  return typeof v === 'boolean' ? v : sec.defaultOpen;
}

/** The fold state with one section flipped — a new object, the old one untouched. */
export function toggleSection(openState, sec) {
  var next = Object.assign({}, openState || {});
  next[sec.key] = !isSectionOpen(sec, openState, false);
  return next;
}

// localStorage THROWS (not returns null) in Safari private mode and under a
// blocked-storage policy, so every read and write is guarded: the nav works
// either way, it just does not remember.
function storageOf(storage) {
  if (storage) return storage;
  try { return typeof window !== 'undefined' ? window.localStorage : null; } catch (err) { return null; }
}

/** The remembered fold state, or {} when none or unreadable. */
export function readSectionsOpen(storage) {
  try {
    var raw = storageOf(storage).getItem(GROUPS_OPEN_KEY);
    var parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    return {};
  }
}

export function writeSectionsOpen(openState, storage) {
  try { storageOf(storage).setItem(GROUPS_OPEN_KEY, JSON.stringify(openState || {})); } catch (err) { /* not remembered */ }
}

/**
 * Does the drawer start open? Flat drawer: never (the icon rail, as always).
 * Grouped: open, unless this browser chose the rail last time. A phone always
 * starts closed — there the open drawer is a sheet over the page.
 */
export function initialDrawerOpen(grouped, phone, storage) {
  if (!grouped || phone) return false;
  try {
    var raw = storageOf(storage).getItem(DRAWER_OPEN_KEY);
    return raw === null || raw === undefined ? true : raw !== 'false';
  } catch (err) {
    return true;
  }
}

export function writeDrawerOpen(open, storage) {
  try { storageOf(storage).setItem(DRAWER_OPEN_KEY, open ? 'true' : 'false'); } catch (err) { /* not remembered */ }
}

/** Does this section hold the page you are on? (`isCurrent` decides per item.) */
export function sectionHoldsCurrent(sec, isCurrent) {
  return sec.items.some(isCurrent);
}
