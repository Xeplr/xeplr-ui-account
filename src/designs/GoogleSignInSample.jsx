import { Link } from 'react-router-dom';
import LoginForm from './LoginForm.jsx';
import './auth.css';
import './login.css';

// Back from Google. Everything comes from useGoogleSignInController: while it
// works, a line saying so; a second step, the sign-in form's own; a refusal or
// a cancel, the reason and the way back. GOOGLE_SIGN_IN_RULES needs the root id.
var SAY = {
  working: 'Signing you in with Google…',
  done: 'Signed in.',
  cancelled: 'Google sign-in was cancelled.',
  nothing: 'This sign-in link has already been used. Start again from the sign-in page.'
};

export default function GoogleSignInSample(props) {
  var status = props.googleStatus;
  return (
    <div id="xeplr-google-signin" className="xeplr-auth-container">
      <h1>Sign in with Google</h1>
      {status === 'second' ? (
        <LoginForm {...props} links={false} />
      ) : (
        <>
          <p className="xeplr-auth-note" role="status" aria-live="polite">
            {status === 'failed' ? (props.error || 'Google sign-in did not work. Start again.') : SAY[status]}
          </p>
          {status !== 'working' && status !== 'done' && (
            <div className="xeplr-auth-links"><p><Link to={props.signInPath}>Back to sign in</Link></p></div>
          )}
        </>
      )}
    </div>
  );
}
