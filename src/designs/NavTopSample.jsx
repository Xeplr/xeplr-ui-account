import { memo } from 'react';
import AccountMenu from './AccountMenu.jsx';
import NotificationsBell from './NotificationsBell.jsx';
import TasksButton from './TasksButton.jsx';
import './nav.css';

// The (default, swappable via NavPage's `design` prop) top bar: 10% / 80% / 10%
// columns. Only ever rendered when there's NO drawer — NavPage renders the
// drawer instead of this, never both (see pages.jsx). Left holds the small
// `logo` (a link to `homePath` when the app gives one — the way Home when
// there is no side rail), middle is `navMiddle` (a fully exposed slot, e.g.
// an app's company/workspace picker), right is always the settings trigger
// plus the notifications bell when `notifications` is set.
function NavTopSample({
  logo, navMiddle, homePath, onHome,
  user, accountItems, notifications, tasks, accountOpen, toggleAccount, closeAccount, accountRef, logout, push, themeChoice
}) {
  return (
    <header className="xeplr-nav xeplr-nav-top">
      <div className="xeplr-nav-left">
        {logo && homePath ? (
          // The way back to the app's Home (NavPage `homePath`): a real link
          // (⌘/ctrl-click opens a tab); a plain click goes through `onHome`
          // when the app gives one (its router), so the page is not reloaded.
          <a
            href={homePath}
            className="xeplr-nav-home"
            aria-label="Home"
            onClick={(e) => {
              if (!onHome || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              onHome();
            }}
          >
            <img src={logo} alt="" className="xeplr-nav-logo" />
          </a>
        ) : logo && <img src={logo} alt="" className="xeplr-nav-logo" />}
      </div>
      <div className="xeplr-nav-middle">{navMiddle}</div>
      <div className="xeplr-nav-right">
        <TasksButton tasks={tasks} />
        <NotificationsBell notifications={notifications} />
        <AccountMenu
          user={user} accountItems={accountItems}
          accountOpen={accountOpen} toggleAccount={toggleAccount} closeAccount={closeAccount}
          accountRef={accountRef} logout={logout} push={push} themeChoice={themeChoice}
        />
      </div>
    </header>
  );
}

export default memo(NavTopSample);
