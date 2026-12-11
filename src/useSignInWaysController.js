import { useState, useEffect, useCallback } from 'react';
import { raiseSnackbar } from '@xeplr/ui-utils';
import { getSignInWays, setFirstPassword, unlinkSignInWay } from './api.js';

/**
 * MY WAYS IN (@xeplr/auth GET /sign-in-ways): a password or not, the Google
 * account linked, the mobile number. An account that came by Google sets a
 * first password here (no old one to ask for); Google is unlinked here —
 * refused by the server when it is the only way in. An older server without
 * the route shows nothing (`available: false`).
 */
export function useSignInWaysController() {
  var [ways, setWays] = useState(null);
  var [fetching, setFetching] = useState(true);
  var [busy, setBusy] = useState('');
  var [error, setError] = useState('');
  var [newPassword, setNewPassword] = useState('');
  var [confirmPassword, setConfirmPassword] = useState('');

  var reload = useCallback(function() {
    return getSignInWays().then(setWays);
  }, []);

  useEffect(function() {
    var live = true;
    getSignInWays()
      .then(function(w) { if (live) setWays(w); })
      .catch(function() { if (live) setWays(null); })
      .finally(function() { if (live) setFetching(false); });
    return function() { live = false; };
  }, []);

  async function act(key, fn, done) {
    setBusy(key);
    setError('');
    try {
      await fn();
      await reload();
      if (done) raiseSnackbar(done, { design: 'success' });
    } catch (err) {
      setError(err.message);
      raiseSnackbar(err.message, { design: 'error' });
    } finally {
      setBusy('');
    }
  }

  function savePassword(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('The two passwords are not the same.');
      raiseSnackbar('The two passwords are not the same.', { design: 'error' });
      return Promise.resolve();
    }
    return act('password', async function() {
      await setFirstPassword({ newPassword: newPassword });
      setNewPassword('');
      setConfirmPassword('');
    }, 'Password set. You can sign in with it too.');
  }

  function unlinkGoogle() {
    return act('google', function() { return unlinkSignInWay('google'); }, 'Google is no longer linked to this account.');
  }

  var methods = (ways && ways.methods) || [];
  return {
    available: Boolean(ways),
    fetching: fetching,
    busy: busy,
    error: error,
    hasPassword: Boolean(ways && ways.password),
    google: ways ? ways.google : null,
    googleOn: methods.indexOf('google') !== -1,
    phone: ways ? ways.phone : null,
    newPassword: newPassword, setNewPassword: setNewPassword,
    confirmPassword: confirmPassword, setConfirmPassword: setConfirmPassword,
    savePassword: savePassword,
    unlinkGoogle: unlinkGoogle,
  };
}
