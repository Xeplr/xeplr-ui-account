import './admin.css';
import './sso.css';
import AdminTabs from './AdminTabs.jsx';

// Single sign-on (/auth/admin/sso). Everything comes from useSsoAdminController:
// the open company's switch, its keys and the calls made with them; for the
// Super Admin, every company's switch and its company code. SSO_ADMIN_RULES
// needs the root, the key name box and the "Make a key" button.

function when(v) {
  if (!v) return '—';
  var d = new Date(v);
  return isNaN(d.getTime()) ? String(v) : d.toLocaleString();
}

function NewKey({ newKey, onDone }) {
  if (!newKey) return null;
  function copy() { try { navigator.clipboard.writeText(newKey.key); } catch (e) {} }
  return (
    <div className="xeplr-sso-newkey" role="alert">
      <strong>The key for “{newKey.name}”</strong>
      <p className="xeplr-admin-note">Copy it now and give it to that system. It is shown only this once: if it is lost, make another and revoke this one.</p>
      <div className="xeplr-sso-newkey-row">
        <code id="xeplr-sso-new-key">{newKey.key}</code>
        <button type="button" className="xeplr-admin-btn-secondary" onClick={copy}>Copy</button>
        <button type="button" className="xeplr-admin-btn-primary" onClick={onDone}>Done</button>
      </div>
    </div>
  );
}

function Companies(p) {
  return (
    <section className="xeplr-sso-section" aria-label="Every company">
      <h3>Every {p.companyLabel.toLowerCase()} (Super Admin)</h3>
      <p className="xeplr-admin-note">Switch single sign-on on for a {p.companyLabel.toLowerCase()} before its admin can make a key. Its own code, when one was written for it, is picked here.</p>
      {p.companiesError && <div className="xeplr-admin-alert xeplr-admin-alert-error">{p.companiesError}</div>}
      <table className="xeplr-admin-matrix xeplr-sso-table">
        <thead><tr><th>{p.companyLabel}</th><th>Single sign-on</th><th>Its own code</th><th>Live keys</th></tr></thead>
        <tbody>
          {p.companies.length === 0 && <tr><td colSpan={4} className="xeplr-admin-empty">No {p.companyLabel.toLowerCase()} to show.</td></tr>}
          {p.companies.map(function(c) {
            var busy = p.busy === 'company:' + c.companyId;
            return (
              <tr key={c.companyId}>
                <td>
                  <div>{c.name}</div>
                  {p.companyDetail(c) && <div className="xeplr-sso-detail">{p.companyDetail(c)}</div>}
                </td>
                <td>
                  <label className="xeplr-sso-switch">
                    <input type="checkbox" checked={c.enabled} disabled={busy}
                      onChange={function(e) { p.switchCompany(c.companyId, e.target.checked); }} />
                    <span>{c.enabled ? 'On' : 'Off'}</span>
                  </label>
                </td>
                <td>
                  <select className="xeplr-admin-select" value={c.provider || ''} disabled={busy}
                    onChange={function(e) { p.linkProvider(c.companyId, e.target.value); }}>
                    {p.providerOptions(c.provider).map(function(o) { return <option key={o.value} value={o.value}>{o.label}</option>; })}
                  </select>
                  {!c.providerLoaded && <div className="xeplr-sso-warn">Not loaded on this server: its calls are refused.</div>}
                </td>
                <td>{c.liveKeys}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

export default function SsoAdminSample(p) {
  var company = p.companyName || ('the open ' + p.companyLabel.toLowerCase());
  return (
    <div id="xeplr-sso-admin" className="xeplr-admin-container">
      <AdminTabs pages={p.adminPages} />
      <div className="xeplr-admin-header">
        <h2>Single sign-on</h2>
        <button type="button" onClick={p.reload} className="xeplr-admin-btn-secondary">Refresh</button>
      </div>

      {p.isSuperAdmin && <Companies {...p} />}

      <section className="xeplr-sso-section" aria-label="Keys">
        <h3>Keys for {company}</h3>
        <p className="xeplr-admin-note">
          {p.enabled
            ? 'Your own system (an HR system, an intranet) uses a key to add people and sign them in here. At most ' + p.liveKeysAllowed + ' live at once, so one can replace the other without a gap.'
            : 'Single sign-on is off for ' + company + '. The Super Admin switches it on; then keys can be made here.'}
        </p>
        {p.error && <div className="xeplr-admin-alert xeplr-admin-alert-error">{p.error}</div>}
        <NewKey newKey={p.newKey} onDone={p.dismissNewKey} />
        <div className="xeplr-admin-toolbar">
          <input id="xeplr-sso-key-name" className="xeplr-admin-search" placeholder="Which system uses it, e.g. HR system"
            value={p.keyName} disabled={!p.enabled} onChange={function(e) { p.setKeyName(e.target.value); }}
            onKeyDown={function(e) { if (e.key === 'Enter') p.makeKey(); }} />
          <button id="xeplr-sso-make-key" type="button" className="xeplr-admin-btn-primary" disabled={!p.canMakeKey} onClick={p.makeKey}>
            Make a key
          </button>
        </div>
        {p.keyProblem && <div className="xeplr-sso-warn">{p.keyProblem}</div>}
        <table className="xeplr-admin-matrix xeplr-sso-table">
          <thead><tr><th>Name</th><th>Starts with</th><th>Made</th><th>Last used</th><th>State</th><th></th></tr></thead>
          <tbody>
            {p.keys.length === 0 && <tr><td colSpan={6} className="xeplr-admin-empty">No keys yet.</td></tr>}
            {p.keys.map(function(k) {
              return (
                <tr key={k.id}>
                  <td>{k.name}</td>
                  <td><code>{k.keyPrefix}…</code></td>
                  <td>{when(k.createdOn)}</td>
                  <td>{when(k.lastUsedOn)}</td>
                  <td>{k.live ? 'Live' : 'Revoked ' + when(k.revokedOn)}</td>
                  <td>{k.live && (
                    <button type="button" className="xeplr-admin-btn-secondary" disabled={p.busy === 'revoke:' + k.id}
                      onClick={function() { p.revokeKey(k.id); }}>Revoke</button>
                  )}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="xeplr-sso-section" aria-label="Recent calls">
        <h3>Recent calls</h3>
        <table className="xeplr-admin-matrix xeplr-sso-table">
          <thead><tr><th>When</th><th>What</th><th>Their id for the person</th><th>Result</th></tr></thead>
          <tbody>
            {p.calls.length === 0 && <tr><td colSpan={4} className="xeplr-admin-empty">No calls yet.</td></tr>}
            {p.calls.map(function(c) {
              return (
                <tr key={c.id}>
                  <td>{when(c.at)}</td><td>{c.what}</td><td>{c.who}</td>
                  <td className={c.ok ? 'xeplr-sso-ok' : 'xeplr-sso-refused'}>{c.result}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
