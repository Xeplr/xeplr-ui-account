import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLoginController } from './useLoginController.js';

/**
 * THE PAGE GOOGLE SENDS PEOPLE BACK TO — /auth/google?code=…&state=…
 * (@xeplr/auth's redirect address: the activation page's site + /auth/google).
 *
 * It hands the code and state to auth once (POST /auth/api/login/google), on
 * the sign-in controller, so what follows is the sign-in page's own: tokens →
 * signed in and on to where they were going; a second step → asked here, the
 * same form; a refusal → its reason, and the way back to the sign-in page.
 *
 * googleStatus:
 *   'working'    talking to auth
 *   'second'     a second step is asked (draw the sign-in form's second step)
 *   'failed'     auth refused — `error` says why (not verified, not proven, …)
 *   'done'       signed in (an onSuccess that does not navigate away)
 *   'cancelled'  the person backed out at Google (?error=access_denied)
 *   'nothing'    opened without a code (a bookmark, a refresh after it was used)
 */

// The server takes a state ONCE. React may run the effect twice (StrictMode)
// or draw the page again; the first run is the only one that sends it.
var _sent = {};

export function useGoogleSignInController(options = {}) {
  var login = useLoginController(options);
  var [params, setParams] = useSearchParams();
  var [arrived] = useState(function() {
    return { code: params.get('code'), state: params.get('state'), error: params.get('error') };
  });
  var [finished, setFinished] = useState(false);

  useEffect(function() {
    if (arrived.error || !arrived.code || !arrived.state || _sent[arrived.state]) return;
    _sent[arrived.state] = true;
    // Off the address bar: the code is used up, and a refresh must not send it again.
    setParams({}, { replace: true });
    login.finishGoogle(arrived.code, arrived.state).then(function() { setFinished(true); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  var googleStatus = arrived.error ? 'cancelled'
    : (!arrived.code || !arrived.state) ? 'nothing'
    : login.step === 'second' ? 'second'
    : login.error ? 'failed'
    : finished ? 'done'
    : 'working';

  return Object.assign({}, login, {
    googleStatus: googleStatus,
    signInPath: options.signInPath || '/auth/login',
  });
}
