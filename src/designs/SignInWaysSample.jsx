import './auth.css';

// Ways you sign in, under the profile: a password or not, and Google.
// Everything comes from useSignInWaysController; feedback is a snackbar. The
// root keeps id="xeplr-sign-in-ways" (SIGN_IN_WAYS_RULES) even when there is
// nothing to show — Google off and a password already set — so a custom
// design is checked the same way.

function PasswordForm(props) {
  return (
    <form className="xeplr-security-setup" onSubmit={props.savePassword}>
      <p className="xeplr-security-text">You sign in with Google and have no password yet. Set one to sign in with your email too.</p>
      <div className="xeplr-auth-form-group">
        <label htmlFor="xeplr-ways-new-password">New password</label>
        <input id="xeplr-ways-new-password" type="password" autoComplete="new-password" required
          value={props.newPassword} onChange={function(e) { props.setNewPassword(e.target.value); }} />
      </div>
      <div className="xeplr-auth-form-group">
        <label htmlFor="xeplr-ways-confirm-password">Type it again</label>
        <input id="xeplr-ways-confirm-password" type="password" autoComplete="new-password" required
          value={props.confirmPassword} onChange={function(e) { props.setConfirmPassword(e.target.value); }} />
      </div>
      <div className="xeplr-security-row">
        <button type="submit" disabled={props.busy === 'password'}>{props.busy === 'password' ? 'Saving…' : 'Set password'}</button>
      </div>
    </form>
  );
}

export default function SignInWaysSample(props) {
  var show = props.available && (props.googleOn || Boolean(props.google) || !props.hasPassword);
  return (
    <section id="xeplr-sign-in-ways" className={show ? 'xeplr-auth-container xeplr-security' : 'xeplr-security-none'} hidden={!show}>
      {show && (
        <div className="xeplr-security-block">
          <h2>Ways you sign in</h2>
          {props.hasPassword
            ? <p className="xeplr-security-text">Password: set ✓ — change it from “Change password”.</p>
            : <PasswordForm {...props} />}
          {props.google ? (
            <div className="xeplr-security-row">
              <p className="xeplr-security-text">Google: linked to <strong>{props.google.email}</strong>.</p>
              <button type="button" className="xeplr-security-plain" disabled={props.busy === 'google'} onClick={props.unlinkGoogle}>
                {props.busy === 'google' ? 'Unlinking…' : 'Unlink'}
              </button>
            </div>
          ) : props.googleOn ? (
            <p className="xeplr-security-text">Google: not linked. Choose “Continue with Google” at sign-in, with this account's email, to link it.</p>
          ) : null}
        </div>
      )}
    </section>
  );
}
