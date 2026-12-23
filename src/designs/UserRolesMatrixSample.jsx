import './admin.css';
import AdminTabs from './AdminTabs.jsx';

// What a person's second step uses, as the badge says it.
var TWO_STEP_LABEL = { authenticator: 'Two-step: app', email: 'Two-step: email', sms: 'Two-step: text' };

export default function UserRolesMatrixSample({
  users, roles, search, setSearch, loading, error, saving, handleToggle, handleActivate, handleResetTwoFactor, isAssigned, reload,
  newRoleName, setNewRoleName, creatingRole, createRole, adminPages, cellLock, addRoleLock,
  workspaces, workspaceLabel, companyLabel, member, setMemberField, toggleMemberPick, submitMember, addingMember, memberError, memberNotice,
  placesOpenFor, togglePlaces, places, removePlace
}) {
  var canAdd = !!(member && setMemberField && submitMember);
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

      {canAdd && (
        <AddPerson roles={roles} workspaces={workspaces || []} workspaceLabel={workspaceLabel || 'Workspace'} companyLabel={companyLabel || 'Client'}
          member={member} setMemberField={setMemberField} toggleMemberPick={toggleMemberPick}
          submitMember={submitMember} addingMember={addingMember} memberError={memberError} memberNotice={memberNotice} />
      )}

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
                  var open = togglePlaces && placesOpenFor === user.id;
                  return [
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
                        {togglePlaces && (
                          <div className="xeplr-admin-user-pending">
                            <button type="button" className="xeplr-admin-btn-link" aria-expanded={open}
                              onClick={function() { togglePlaces(user.id); }}>
                              {open ? 'Hide where they work' : 'Where they work'}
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
                    </tr>,
                    open ? (
                      <tr key={user.id + ':places'} className="xeplr-admin-places-row">
                        <td colSpan={roles.length + 1}>
                          <Places user={user} rows={places && places[user.id]} workspaceLabel={workspaceLabel || 'Workspace'} companyLabel={companyLabel || 'Client'}
                            saving={saving} removePlace={removePlace} />
                        </td>
                      </tr>
                    ) : null
                  ];
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ADD A PERSON — by email: invited when they have no account yet. The roles
// ticked are held in the whole client, or in each {workspace} ticked.
function AddPerson({ roles, workspaces, workspaceLabel, companyLabel, member, setMemberField, toggleMemberPick, submitMember, addingMember, memberError, memberNotice }) {
  var noun = workspaceLabel.toLowerCase();
  var whole = companyLabel.toLowerCase();
  return (
    <details className="xeplr-admin-members">
      <summary className="xeplr-admin-members-summary">Add a person</summary>
      <form className="xeplr-admin-members-form" onSubmit={function(e) { e.preventDefault(); submitMember(); }}>
        <div className="xeplr-admin-members-fields">
          <label className="xeplr-admin-members-field">
            <span>Email</span>
            <input id="xeplr-admin-member-email" type="email" autoComplete="off" required className="xeplr-admin-search"
              placeholder="name@company.com" value={member.email}
              onChange={function(e) { setMemberField('email', e.target.value); }} />
          </label>
          <label className="xeplr-admin-members-field">
            <span>Name <small>(for a new person)</small></span>
            <input id="xeplr-admin-member-name" type="text" autoComplete="off" className="xeplr-admin-search"
              value={member.name} onChange={function(e) { setMemberField('name', e.target.value); }} />
          </label>
        </div>

        {workspaces.length > 0 && (
          <fieldset className="xeplr-admin-members-picks">
            <legend>Where — none ticked: the whole {whole}</legend>
            {workspaces.map(function(w) {
              return (
                <label key={w.id} className="xeplr-admin-members-pick">
                  <input type="checkbox" checked={member.places.indexOf(w.id) > -1}
                    onChange={function() { toggleMemberPick('places', w.id); }} />
                  <span>{w.name}</span>
                </label>
              );
            })}
          </fieldset>
        )}

        <fieldset className="xeplr-admin-members-picks">
          <legend>{member.places.length ? 'Roles in each ' + noun + ' ticked' : 'Roles in the ' + whole}</legend>
          {roles.map(function(r) {
            return (
              <label key={r.id} className="xeplr-admin-members-pick">
                <input type="checkbox" checked={member.roles.indexOf(r.name) > -1}
                  onChange={function() { toggleMemberPick('roles', r.name); }} />
                <span>{r.name}</span>
              </label>
            );
          })}
        </fieldset>

        {memberError && <div className="xeplr-admin-alert xeplr-admin-alert-error" role="alert">{memberError}</div>}
        {memberNotice && <div className="xeplr-admin-alert xeplr-admin-alert-success" role="status">{memberNotice}</div>}

        <div className="xeplr-admin-members-actions">
          <button type="submit" className="xeplr-admin-btn-primary" disabled={addingMember || !member.email.trim()}>
            {addingMember ? 'Adding…' : 'Add person'}
          </button>
          <span className="xeplr-admin-members-hint">Someone new gets an email to set their password.</span>
        </div>
      </form>
    </details>
  );
}

// WHERE THEY WORK — each place, the roles held there, and Remove.
function Places({ user, rows, workspaceLabel, companyLabel, saving, removePlace }) {
  var whole = companyLabel.toLowerCase();
  if (!rows || rows === 'loading') return <div className="xeplr-admin-loading">Loading…</div>;
  if (rows.error) return <div className="xeplr-admin-alert xeplr-admin-alert-error">{rows.error}</div>;
  if (!rows.length) return <div className="xeplr-admin-empty">Not a member anywhere in this {whole}.</div>;
  var who = user.name || user.email;
  return (
    <ul className="xeplr-admin-places">
      {rows.map(function(row) {
        var busy = !!(saving && saving[user.id + ':place:' + row.key]);
        var company = row.key === 'company';
        var removable = removePlace && (company || row.mtId2);
        return (
          <li key={row.key} className="xeplr-admin-place">
            <span className="xeplr-admin-place-name">{company ? 'The whole ' + whole : row.label}</span>
            <span className="xeplr-admin-place-roles">{row.roles.length ? row.roles.join(', ') : 'Member, no role here'}</span>
            {removable && (
              <button type="button" className="xeplr-admin-btn-secondary" disabled={busy}
                onClick={function() {
                  var ask = company
                    ? 'Take ' + who + ' out of this ' + whole + '? They lose every role here and every ' + workspaceLabel.toLowerCase() + ' of it.'
                    : 'Take ' + who + ' out of ' + row.label + '?';
                  if (window.confirm(ask)) removePlace(user.id, row);
                }}>
                {busy ? 'Removing…' : company ? 'Remove from ' + whole : 'Remove'}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
