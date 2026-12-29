import { useCallback, useEffect, useState } from 'react';
import { useAccess } from './AccessContext.jsx';
import { isSuperAdminOf, adminPagesFor } from './adminReach.js';
import { getActiveScope } from './activeScope.js';
import { getSsoKeys, makeSsoKey, revokeSsoKey, getSsoCalls, getSsoCompanies, setSsoCompany,
  companyRows, companyDetail, providerOptions, callRow, ssoErrorWords, keyNameProblem } from './ssoAdmin.js';

/**
 * SINGLE SIGN-ON, the admin page (/auth/admin/sso).
 *
 * The company's admin, in the open company: whether the Super Admin has
 * switched SSO on, the company's keys (make one — shown once — and revoke),
 * and the calls made with them.
 * The Super Admin, besides: every company's switch and its company code.
 *
 * @param props.listCompanies   () → Promise<[{ id, name, code?, createdBy? }]>: the app's companies, for the Super Admin's
 *                              list. Without it: the open company and those auth already holds.
 * @param props.companyLabel    what a company is called ('Company'); default 'Company'
 */
export function useSsoAdminController(props = {}) {
  var access = useAccess();
  var superAdmin = isSuperAdminOf(access);
  var companyLabel = props.companyLabel || 'Company';
  var listCompanies = props.listCompanies || null;

  var [keys, setKeys] = useState([]);
  var [enabled, setEnabled] = useState(false);
  var [liveKeysAllowed, setLiveKeysAllowed] = useState(2);
  var [calls, setCalls] = useState([]);
  var [loading, setLoading] = useState(true);
  var [error, setError] = useState('');
  var [keyName, setKeyName] = useState('');
  var [keyProblem, setKeyProblem] = useState('');
  var [newKey, setNewKey] = useState(null);       // { name, key } — shown this once
  var [busy, setBusy] = useState('');

  var [companies, setCompanies] = useState([]);
  var [providers, setProviders] = useState([]);
  var [companiesError, setCompaniesError] = useState('');

  var openCompany = getActiveScope('l1');

  var loadKeys = useCallback(async function() {
    setError('');
    try {
      var k = await getSsoKeys();
      setKeys(k.keys || []);
      setEnabled(Boolean(k.enabled));
      setLiveKeysAllowed(k.liveKeysAllowed || 2);
      var c = await getSsoCalls(50);
      setCalls((c.calls || []).map(callRow));
    } catch (err) {
      setKeys([]);
      setCalls([]);
      setError(ssoErrorWords(err));
    }
  }, []);

  var loadCompanies = useCallback(async function() {
    if (!superAdmin) return;
    setCompaniesError('');
    try {
      var server = await getSsoCompanies();
      var app = listCompanies ? await listCompanies() : (openCompany ? [{ id: openCompany.id, name: openCompany.name }] : []);
      setCompanies(companyRows(server.companies, app));
      setProviders(server.providers || []);
    } catch (err) {
      setCompaniesError(ssoErrorWords(err));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [superAdmin, listCompanies, openCompany && openCompany.id]);

  var reload = useCallback(async function() {
    setLoading(true);
    await Promise.all([loadKeys(), loadCompanies()]);
    setLoading(false);
  }, [loadKeys, loadCompanies]);

  useEffect(function() { reload(); }, [reload]);

  async function makeKey() {
    var problem = keyNameProblem(keyName);
    setKeyProblem(problem || '');
    if (problem) return;
    setBusy('make');
    setError('');
    try {
      var made = await makeSsoKey(keyName.trim());
      setNewKey({ name: made.name, key: made.key });
      setKeyName('');
      await loadKeys();
    } catch (err) {
      setError(ssoErrorWords(err));
    } finally { setBusy(''); }
  }

  async function revokeKey(id) {
    setBusy('revoke:' + id);
    setError('');
    try {
      await revokeSsoKey(id);
      await loadKeys();
    } catch (err) {
      setError(ssoErrorWords(err));
    } finally { setBusy(''); }
  }

  async function changeCompany(companyId, change) {
    setBusy('company:' + companyId);
    setCompaniesError('');
    try {
      await setSsoCompany(companyId, change);
      await loadCompanies();
      if (openCompany && String(openCompany.id) === String(companyId)) await loadKeys();
    } catch (err) {
      setCompaniesError(ssoErrorWords(err));
    } finally { setBusy(''); }
  }

  var liveKeys = keys.filter(function(k) { return k.live; }).length;

  return {
    // the open company
    companyName: openCompany ? (openCompany.name || openCompany.id) : null,
    companyLabel: companyLabel,
    enabled: enabled,
    keys: keys,
    liveKeys: liveKeys,
    liveKeysAllowed: liveKeysAllowed,
    canMakeKey: enabled && liveKeys < liveKeysAllowed && busy !== 'make',
    keyName: keyName,
    setKeyName: function(v) { setKeyName(v); setKeyProblem(''); },
    keyProblem: keyProblem,
    makeKey: makeKey,
    revokeKey: revokeKey,
    newKey: newKey,
    dismissNewKey: function() { setNewKey(null); },
    calls: calls,
    // the Super Admin's
    isSuperAdmin: superAdmin,
    companies: companies,
    companyDetail: companyDetail,
    providerOptions: function(current) { return providerOptions(providers, current); },
    switchCompany: function(companyId, on) { return changeCompany(companyId, { enabled: on }); },
    linkProvider: function(companyId, name) { return changeCompany(companyId, { provider: name || null }); },
    companiesError: companiesError,
    // the page
    busy: busy,
    loading: loading,
    error: error,
    reload: reload,
    adminPages: adminPagesFor(superAdmin)
  };
}
