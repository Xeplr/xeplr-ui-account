import './admin.css';
import AdminTabs from './AdminTabs.jsx';

// What a person's second step uses, as the badge says it.
var TWO_STEP_LABEL = { authenticator: 'Two-step: app', email: 'Two-step: email', sms: 'Two-step: text' };

export default function UserRolesMatrixSample({
  users, roles, search, setSearch, loading, error, saving, handleToggle, handleActivate, handleResetTwoFactor, isAssigned, reload,
  newRoleName, setNewRoleName, creatingRole, createRole, adminPages, cellLock, addRoleLock
}) {
  return (
    <div className="xeplr-admin-container">
      <AdminTabs pages={adminPages} />
      <div className="xeplr-admin-header">
        <h2>User Roles</h2>
        <div className="xeplr-admin-toolbar">
          <input
            id="xeplr-admin-user-search"
            type="text"
            placeholder="Search users by name or email..."
            value={search}
            onChange={function(e) { setSearch(e.target.value); }}
            className="xeplr-admin-search"
          />
          <button type="button" onClick={reload} className="xeplr-admin-btn-secondary">Refresh</button>
        </div>
      </div>

      <form className="xeplr-admin-new-role"
        onSubmit={function(e) { e.preventDefault(); createRole(); }}>
        <input
          id="xeplr-admin-new-role"
          type="text"
          placeholder={addRoleLock || 'New role, e.g. Workspace Admin'}
          title={addRoleLock || undefined}
          disabled={!!addRoleLock}
          value={newRoleName}
          onChange={function(e) { setNewRoleName(e.target.value); }}
          className="xeplr-admin-search"
        />
        <button type="submit" className="xeplr-admin-btn-primary" disabled={!!addRoleLock || creatingRole || !newRoleName.trim()}>
          {creatingRole ? 'Adding…' : 'Add role'}
        </button>
      </form>

      {error && <div className="xeplr-admin-alert xeplr-admin-alert-error">{error}</div>}

      {loading ? (
        <div className="xeplr-admin-loading">Loading...</div>
      ) : (
        <div className="xeplr-admin-matrix-wrapper">
          <table className="xeplr-admin-matrix" role="grid">
            <thead>
              <tr>
                <th className="xeplr-admin-sticky-col">User</th>
                {roles.map(function(role) {
                  return <th key={role.id} className="xeplr-admin-role-header">{role.name}</th>;
                })}
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr><td colSpan={roles.length + 1} className="xeplr-admin-empty">No users found</td></tr>
              ) : (
                users.map(function(user) {
                  return (
                    <tr key={user.id}>
                      <td className="xeplr-admin-sticky-col xeplr-admin-user-cell">
                        <div className="xeplr-admin-user-name">{user.name || '—'}</div>
                        <div className="xeplr-admin-user-email">{user.email}</div>
                        {user.isActivated === false && user.invitePending && (
                          <div className="xeplr-admin-user-pending">
                            <span className="xeplr-admin-pending-badge">Invited</span>
                          </div>
                        )}
                        {user.isActivated === false && !user.invitePending && handleActivate && (
                          <div className="xeplr-admin-user-pending">
                            <span className="xeplr-admin-pending-badge">Not activated</span>
                            <button type="button" className="xeplr-admin-btn-link"
                              disabled={!!saving[user.id + ':activate']}
                              onClick={function() { handleActivate(user.id); }}>
                              {saving[user.id + ':activate'] ? 'Activating…' : 'Activate'}
                            </button>
                          </div>
                        )}
                        {(user.twoFactorMethod || user.hasAuthenticator) && (
                          <div className="xeplr-admin-user-pending">
                            <span className="xeplr-admin-pending-badge">{TWO_STEP_LABEL[user.twoFactorMethod] || 'Two-step off'}</span>
                            {handleResetTwoFactor && (
                              <button type="button" className="xeplr-admin-btn-link"
                                disabled={!!saving[user.id + ':2fa']}
                                onClick={function() {
                                  if (window.confirm('Reset two-step sign-in for ' + (user.name || user.email) + '? Their authenticator app is removed and every device they trusted asks again.')) handleResetTwoFactor(user.id);
                                }}>
                                {saving[user.id + ':2fa'] ? 'Resetting…' : 'Reset two-step'}
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                      {roles.map(function(role) {
                        var assigned = isAssigned(user, role.id);
                        var key = user.id + ':' + role.id;
                        var isSaving = !!saving[key];
                        var lock = cellLock ? cellLock(user, role) : null;
                        return (
                          <td key={role.id} className={'xeplr-admin-cell' + (lock ? ' xeplr-admin-cell-locked' : '')} title={lock || undefined}>
                            <label className="xeplr-admin-toggle">
                              <input
                                type="checkbox"
                                checked={assigned}
                                aria-label={role.name + ' for ' + (user.name || user.email) + (lock ? ' (' + lock + ')' : '')}
                                disabled={isSaving || !!lock}
                                onChange={function() { handleToggle(user.id, role.id, assigned); }}
                              />
                              <span className={'xeplr-admin-checkmark' + (isSaving ? ' xeplr-admin-saving' : '')} />
                            </label>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
