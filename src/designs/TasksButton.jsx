import { memo } from 'react';

// THE TASKS BUTTON, beside the bell: what is waiting for YOU to do (approve,
// answer, fill in) — kept apart from notifications, which are things to know.
// `tasks` = { count, urgent?, onClick }: the number waiting, whether any is
// urgent (the badge turns red), and what pressing it does (the app opens its
// Tasks panel). Omit it to hide the button. `label` as NotificationsBell's.
function TasksButton({ tasks, label }) {
  if (!tasks) return null;
  var count = tasks.count || 0;
  var urgent = Boolean(tasks.urgent) && count > 0;
  return (
    <button
      type="button"
      className={'xeplr-nav-bell xeplr-nav-tasks' + (label ? ' xeplr-nav-bell-labeled' : '')}
      onClick={tasks.onClick}
      aria-label={count > 0 ? count + ' tasks waiting for you' + (urgent ? ', some urgent' : '') : 'Tasks'}
      title="Tasks waiting for you"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="m8.5 12.5 2.5 2.5 4.5-5" />
      </svg>
      {count > 0 && <span className={'xeplr-nav-badge' + (urgent ? ' is-urgent' : '')}>{count > 9 ? '9+' : count}</span>}
      {label && <span className="xeplr-nav-bell-label">{label}</span>}
    </button>
  );
}

export default memo(TasksButton);
