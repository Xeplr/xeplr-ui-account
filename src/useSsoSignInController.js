import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLoginController } from './useLoginController.js';

/**
 * THE PAGE A COMPANY'S SYSTEM SENDS PEOPLE TO — /auth/sso?ticket=…
 * (@xeplr/auth's POST /sso/sign-in answers this url: the activation page's
 * site + /auth/sso).
 *
 * It hands the ticket to auth once (POST /auth/api/sso/redeem), on the
 * sign-in controller, so what follows is the sign-in page's own: tokens →
 * signed in, the company (and workspace) the company's system asked for
 * opened, and on to where they were going; a second step → asked here; a
 * refusal → its reason, and the way to the sign-in page.
 *
 * ssoStatus:
 *   'working'  talking to auth
 *   'second'   a second step is asked (draw the sign-in form's second step)
 *   'failed'   auth refused — `error` says why (expired, switched off, …)
 *   'done'     signed in (an onSuccess that does not navigate away)
 *   'nothing'  opened without a ticket (a bookmark, a refresh after it was used)
 */

// The server takes a ticket ONCE. React may run the effect twice (StrictMode)
// or draw the page again; the first run is the only one that sends it.
var _sent = {};

export function useSsoSignInController(options = {}) {
  var login = useLoginController(options);
  var [params, setParams] = useSearchParams();
  var [ticket] = useState(function() { return params.get('ticket'); });
  var [finished, setFinished] = useState(false);

  useEffect(function() {
    if (!ticket || _sent[ticket]) return;
    _sent[ticket] = true;
    // Off the address bar: the ticket is used up, and a refresh must not send it again.
    setParams({}, { replace: true });
    login.finishSso(ticket).then(function() { setFinished(true); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  var ssoStatus = !ticket ? 'nothing'
    : login.step === 'second' ? 'second'
    : login.error ? 'failed'
    : finished ? 'done'
    : 'working';

  return Object.assign({}, login, {
    ssoStatus: ssoStatus,
    signInPath: options.signInPath || '/auth/login',
  });
}
