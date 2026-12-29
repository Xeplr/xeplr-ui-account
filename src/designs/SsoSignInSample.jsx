import { Link } from 'react-router-dom';
import LoginForm from './LoginForm.jsx';
import './auth.css';
import './login.css';

// Signed in by the person's own company system. Everything comes from
// useSsoSignInController: while it works, a line saying so; a second step,
// the sign-in form's own; a refusal, the reason and the way to the sign-in
// page. SSO_SIGN_IN_RULES needs the root id.
var SAY = {
  working: 'Signing you in…',
  done: 'Signed in.',
  nothing: 'This sign-in link has already been used. Open it again from your company\'s system, or sign in here.'
};

export default function SsoSignInSample(props) {
  var status = props.ssoStatus;
  return (
    <div id="xeplr-sso-signin" className="xeplr-auth-container">
      <h1>Signing in</h1>
      {status === 'second' ? (
        <LoginForm {...props} links={false} />
      ) : (
        <>
          <p className="xeplr-auth-note" role="status" aria-live="polite">
            {status === 'failed' ? (props.error || 'This sign-in did not work. Open it again from your company\'s system.') : SAY[status]}
          </p>
          {status !== 'working' && status !== 'done' && (
            <div className="xeplr-auth-links"><p><Link to={props.signInPath}>Sign in another way</Link></p></div>
          )}
        </>
      )}
    </div>
  );
}
