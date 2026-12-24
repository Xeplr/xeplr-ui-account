import { memo, useState, useMemo, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import AccountMenu from './AccountMenu.jsx';
import { layoutDrawer, filterDrawerItems, isSectionOpen, sectionHoldsCurrent } from '../navGroups.js';
import NotificationsBell from './NotificationsBell.jsx';
import TasksButton from './TasksButton.jsx';

// The ENTIRE nav when drawerItems is non-empty — NavPage renders this instead
// of (never alongside) the top bar, see pages.jsx. A pure overlay: `position:
// fixed` (nav.css), pinned to (0,0), full height — it never pushes or resizes
// anything else on the page, completely decoupled from the app's own content.
// Two states: icon-only (collapsed, `drawerOpen=false`) and
// icon+label+groups+search+promo (expanded). Toggled by clicking its own
// logo. Settings + notifications live in its footer (bottom-pinned) instead
// of a top bar, since there isn't one — same accountItems/notifications the
// top bar would have gotten, just rendered here instead.
//
// Sections come from navGroups.js: the FLAT drawer (no drawerGroups) is
// bucketed exactly as it always was — ungrouped items first, then a small
// heading per `group` in first-seen order. The GROUPED drawer draws the app's
// declared sections with foldable headings, docks beside the page when open,
// and keeps `pin: 'bottom'` items (Help) above the footer.
// A phone: below this the drawer is a bar across the top, and opening it lays
// the menu over the page (nav.css). Same number as the stylesheet's.
function isPhone() {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(max-width: 640px)').matches;
}

function NavDrawer({
  drawerOpen, toggleDrawer, closeDrawer, drawerItems, expandedLogo, logo, drawerPromo,
  user, accountItems, notifications, tasks, accountOpen, toggleAccount, closeAccount, accountRef, logout, push, themeChoice,
  hideFooterIcons, drawerGroups, drawerSectionsOpen, toggleDrawerSection,
  drawerWidth, drawerResizing, startDrawerResize, resetDrawerWidth, nudgeDrawerWidth, drawerWidthBounds
}) {
  var [query, setQuery] = useState('');
  var pathname = useLocation().pathname;

  var bounds = drawerWidthBounds || { min: 180, max: 480, step: 16 };

  // Arrow keys resize, Home/End jump to the stops — the handle is focusable,
  // so everything the drag does has to be reachable from the keyboard too.
  function onResizeKeyDown(e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); nudgeDrawerWidth(-bounds.step); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); nudgeDrawerWidth(bounds.step); }
    else if (e.key === 'Home') { e.preventDefault(); nudgeDrawerWidth(-Infinity); }
    else if (e.key === 'End') { e.preventDefault(); nudgeDrawerWidth(Infinity); }
    else if (e.key === 'Enter') { e.preventDefault(); resetDrawerWidth(); }
  }

  var searching = drawerOpen && !!query.trim();
  var visibleItems = useMemo(function() {
    return searching ? filterDrawerItems(drawerItems, query) : drawerItems;
  }, [drawerItems, query, searching]);

  var layout = useMemo(function() { return layoutDrawer(visibleItems, drawerGroups); }, [visibleItems, drawerGroups]);

  // DOCKED. The grouped drawer sits BESIDE the page, not over it: it publishes
  // the room it takes as --xeplr-nav-offset on <html> (its width open, the
  // 48px rail closed; nav.css turns it to 0 on a phone, where the drawer is a
  // bar on top). The page reserves it with margin-left: var(--xeplr-nav-offset).
  // The flat drawer never sets it — those apps reserve their own 48px as before.
  var docked = !!drawerGroups;
  useEffect(function() {
    if (!docked || typeof document === 'undefined') return;
    var root = document.documentElement;
    root.classList.add('xeplr-nav-docked');
    root.style.setProperty('--xeplr-nav-offset', drawerOpen ? (drawerWidth || 240) + 'px' : '48px');
    return function() {
      root.classList.remove('xeplr-nav-docked');
      root.style.removeProperty('--xeplr-nav-offset');
    };
  }, [docked, drawerOpen, drawerWidth]);

  // A CLICK BESIDE THE OPEN MENU CLOSES IT. The flat drawer opens OVER the
  // page, so while it is open the page underneath is half hidden; leaving it
  // open until its own button is found again is the inconvenience. The click
  // still reaches what it landed on. Not the docked drawer: it sits beside
  // the page, hides nothing, and stays open by choice. Not a phone: there the
  // backdrop catches the tap (and a second close here would reopen it).
  var asideRef = useRef(null);
  useEffect(function() {
    if (!drawerOpen || docked || typeof document === 'undefined') return;
    function onDown(e) {
      var aside = asideRef.current;
      if (!aside || isPhone() || aside.contains(e.target)) return;
      // The bell and settings floated to the page's corner belong to the nav.
      if (e.target && e.target.closest && e.target.closest('.xeplr-nav-floating')) return;
      if (closeDrawer) closeDrawer(); else toggleDrawer();
    }
    document.addEventListener('pointerdown', onDown, true);
    return function() { document.removeEventListener('pointerdown', onDown, true); };
  }, [drawerOpen, docked, closeDrawer, toggleDrawer]);

  // WHERE YOU ARE. An item is the current page when it says so (`active`) or
  // when the URL is its `path` or under it — /tasks is current on /tasks/12
  // too, because the form you opened from the list is still that section. An
  // item with neither is never highlighted.
  function isCurrent(item) {
    if (typeof item.active === 'boolean') return item.active;
    if (!item.path) return false;
    return pathname === item.path || pathname.indexOf(item.path.replace(/\/$/, '') + '/') === 0;
  }

  function renderItem(item) {
    // A COUNT THAT HAS TO BE SEEN FROM WHEREVER YOU ARE.
    //
    // Optional `item.badge` — a number or a short string. It renders as a pill
    // beside the label when the drawer is expanded and as a dot on the icon
    // when it is collapsed, because the collapsed rail is the state most
    // people leave it in and a badge only visible when expanded is a badge
    // that does not do its job.
    //
    // 0, null and undefined all render NOTHING. A pill reading "0" is noise
    // that trains people to stop looking at the pill.
    var badge = item.badge === 0 || item.badge == null || item.badge === '' ? null : item.badge;
    var current = isCurrent(item);
    return (
      <button
        key={item.key || item.name}
        type="button"
        className={'xeplr-nav-drawer-link' + (badge ? ' xeplr-nav-drawer-link-badged' : '') + (current ? ' is-current' : '')}
        aria-current={current ? 'page' : undefined}
        // On a phone the open menu covers the page, so going somewhere closes
        // it — or the page you asked for opens hidden underneath.
        onClick={function(e) {
          if (item.clickHandler) item.clickHandler(e);
          if (drawerOpen && closeDrawer && isPhone()) closeDrawer();
        }}
        // The count belongs in the tooltip too — the collapsed dot says
        // "something", and the hover has to say how many.
        title={badge ? (item.label || item.name) + ' (' + badge + ')' : (item.label || item.name)}
      >
        {item.icon && (
          <span className="xeplr-nav-drawer-icon">
            {item.icon}
            {badge && !drawerOpen && <span className="xeplr-nav-drawer-dot" aria-hidden="true" />}
          </span>
        )}
        {drawerOpen && <span className="xeplr-nav-drawer-label">{item.label || item.name}</span>}
        {drawerOpen && badge && <span className="xeplr-nav-drawer-badge">{badge}</span>}
      </button>
    );
  }

  function renderSection(sec) {
    // The unheaded run at the top: items, nothing around them.
    if (sec.key == null) return sec.items.map(renderItem);
    // A flat drawer's section, exactly as before: a small heading when open.
    if (!sec.declared) {
      return (
        <div key={sec.key} className="xeplr-nav-drawer-group">
          {drawerOpen && <div className="xeplr-nav-drawer-group-label">{sec.label}</div>}
          {sec.items.map(renderItem)}
        </div>
      );
    }
    // The rail is today's rail: every icon, sections set apart by a gap. A
    // folded section is folded in the open drawer only — hiding icons from
    // the rail would hide pages with nothing to say they are there.
    if (!drawerOpen) {
      return (
        <div key={sec.key} className="xeplr-nav-drawer-group xeplr-nav-drawer-section">
          {sec.items.map(renderItem)}
        </div>
      );
    }
    var open = isSectionOpen(sec, drawerSectionsOpen, searching);
    // Folded over the page you are on: the heading carries the mark instead.
    var holdsCurrent = !open && sectionHoldsCurrent(sec, isCurrent);
    var headClass = 'xeplr-nav-drawer-section-head' + (holdsCurrent ? ' is-current-within' : '');
    var headInner = (
      <>
        {sec.icon && <span className="xeplr-nav-drawer-icon">{sec.icon}</span>}
        <span className="xeplr-nav-drawer-section-label">{sec.label}</span>
        {sec.collapsible && <span className={'xeplr-nav-drawer-chevron' + (open ? ' is-open' : '')} aria-hidden="true" />}
      </>
    );
    return (
      <div key={sec.key} className="xeplr-nav-drawer-group xeplr-nav-drawer-section">
        {sec.collapsible ? (
          <button
            type="button"
            className={headClass}
            aria-expanded={open}
            onClick={function() { if (toggleDrawerSection) toggleDrawerSection(sec); }}
          >{headInner}</button>
        ) : (
          <div className={headClass}>{headInner}</div>
        )}
        {open && <div className="xeplr-nav-drawer-section-items">{sec.items.map(renderItem)}</div>}
      </div>
    );
  }

  return (
    <>
    {/* Only drawn on a phone (nav.css): the open menu is over the page, and a
        tap beside it closes it. */}
    {drawerOpen && <div className="xeplr-nav-drawer-backdrop" onClick={toggleDrawer} aria-hidden="true" />}
    <aside
      ref={asideRef}
      className={
        'xeplr-nav-drawer'
        + (drawerOpen ? ' xeplr-nav-drawer-expanded' : ' xeplr-nav-drawer-collapsed')
        + (drawerResizing ? ' xeplr-nav-drawer-resizing' : '')
        + (docked ? ' xeplr-nav-drawer-docked' : '')
      }
      /* The dragged width ONLY when expanded — collapsed is the fixed icon rail
         and nav.css keeps owning that number. Inline because it changes per
         pointermove; a stylesheet cannot express a live drag. A variable, not a
         width, so on a phone nav.css can size the menu to the screen instead. */
      style={drawerOpen && drawerWidth ? { '--xeplr-nav-drawer-w': drawerWidth + 'px' } : undefined}
    >
      <button
        type="button"
        className="xeplr-nav-drawer-toggle"
        onClick={toggleDrawer}
        aria-label={drawerOpen ? 'Collapse menu' : 'Expand menu'}
        aria-expanded={drawerOpen}
      >
        {/* ONE MARK AT A TIME.
            expandedLogo is a stacked icon+wordmark lockup — it CONTAINS this
            icon — so rendering both put the same mark on screen twice, one
            above the other. Collapsed, the icon is the brand and the thing you
            click to expand; open, the lockup is the brand and this is only the
            collapse control, which the chevron says better than a second copy
            of the logo. */}
        {drawerOpen && expandedLogo
          ? <span className="xeplr-nav-drawer-collapse" aria-hidden="true">«</span>
          : (logo && <img src={logo} alt="" className="xeplr-nav-drawer-logo" />)}
        {/* Three lines: what says "this opens the menu". On a computer they
            take the logo's place at the top of the rail (a logo there reads as
            Home); on a phone's top bar they sit beside the logo (nav.css). */}
        {!drawerOpen && <span className="xeplr-nav-drawer-burger" aria-hidden="true"><span /><span /><span /></span>}
      </button>
      {/* Own row below the toggle, not squeezed inline beside it — a stacked
          lockup needs real height to stay legible, not the icon's 22px. */}
      {drawerOpen && expandedLogo && (
        <img src={expandedLogo} alt="" className="xeplr-nav-drawer-expanded-logo" />
      )}

      {drawerOpen && (
        <input
          type="search"
          className="xeplr-nav-drawer-search"
          placeholder="Search"
          value={query}
          onChange={function(e) { setQuery(e.target.value); }}
        />
      )}

      <nav className="xeplr-nav-drawer-links">
        {layout.sections.map(renderSection)}
        {visibleItems.length === 0 && drawerOpen && <div className="xeplr-nav-drawer-empty">No matches</div>}
      </nav>

      {/* The bottom slot (`pin: 'bottom'`, e.g. Help): under the links, above
          the footer, in the rail too. */}
      {layout.bottom.length > 0 && (
        <div className="xeplr-nav-drawer-bottom">{layout.bottom.map(renderItem)}</div>
      )}

      {drawerOpen && drawerPromo && <div className="xeplr-nav-drawer-promo">{drawerPromo}</div>}

      {!hideFooterIcons && (
        <div className="xeplr-nav-drawer-footer">
          <TasksButton tasks={tasks} label={drawerOpen ? 'Tasks' : undefined} />
          <NotificationsBell notifications={notifications} label={drawerOpen ? 'Notifications' : undefined} />
          <AccountMenu
            placement="top" triggerLabel={drawerOpen ? 'Settings' : undefined}
            user={user} accountItems={accountItems}
            accountOpen={accountOpen} toggleAccount={toggleAccount} closeAccount={closeAccount}
            accountRef={accountRef} logout={logout} push={push} themeChoice={themeChoice}
          />
        </div>
      )}

      {/* LAST child and absolutely positioned, so it sits over the drawer's
          right border at any height without taking part in the column layout
          above it. Only when expanded: there is nothing to widen on a 48px
          icon rail, and a resize handle there would just fight the toggle. */}
      {drawerOpen && (
        <div
          className="xeplr-nav-drawer-resize"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize menu"
          aria-valuenow={drawerWidth}
          aria-valuemin={bounds.min}
          aria-valuemax={bounds.max}
          tabIndex={0}
          onPointerDown={startDrawerResize}
          onDoubleClick={resetDrawerWidth}
          onKeyDown={onResizeKeyDown}
          title="Drag to resize — double-click to reset"
        />
      )}
    </aside>
    </>
  );
}

export default memo(NavDrawer);
