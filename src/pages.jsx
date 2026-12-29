import { memo, useRef } from 'react';
import { useLoginController } from './useLoginController.js';
import { useRegisterController } from './useRegisterController.js';
import { useForgotPasswordController } from './useForgotPasswordController.js';
import { useResetPasswordController } from './useResetPasswordController.js';
import { useActivateController } from './useActivateController.js';
import { useResendActivationController } from './useResendActivationController.js';
import { useAcceptInviteController } from './useAcceptInviteController.js';
import { useChangePasswordController } from './useChangePasswordController.js';
import { useProfileController } from './useProfileController.js';
import { useSignInSecurityController } from './useSignInSecurityController.js';
import { useSignInWaysController } from './useSignInWaysController.js';
import { useGoogleSignInController } from './useGoogleSignInController.js';
import { useSsoSignInController } from './useSsoSignInController.js';
import { useSsoAdminController } from './useSsoAdminController.js';
import { useUserRolesController } from './useUserRolesController.js';
import { useAccessMatrixController } from './useAccessMatrixController.js';
import { useMasterSettingsController } from './useMasterSettingsController.js';
import { useNavController } from './useNavController.js';
import { LoginDesign1, LoginDesign2, LoginDesign3, LoginDesign4, LoginDesign5, RegisterSample, ForgotPasswordSample, ResetPasswordSample, ResendActivationSample, AcceptInviteSample, ActivateSample, NotActivatedSample, ChangePasswordSample, ProfileSample, SignInSecuritySample, SignInWaysSample, GoogleSignInSample, SsoSignInSample, SsoAdminSample, UserRolesMatrixSample, AccessMatrixSample, MasterSettingsSample, NavTopSample, NavDrawer, NavFloatingSettings } from './designs/index.js';
import { useDesignValidator, LOGIN_RULES, LOGIN_GOOGLE_RULE, GOOGLE_SIGN_IN_RULES, SSO_SIGN_IN_RULES, SSO_ADMIN_RULES, SIGN_IN_WAYS_RULES, REGISTER_RULES, FORGOT_PASSWORD_RULES, RESET_PASSWORD_RULES, RESEND_ACTIVATION_RULES, ACCEPT_INVITE_RULES, CHANGE_PASSWORD_RULES, PROFILE_RULES, SECURITY_RULES, USER_ROLES_MATRIX_RULES, ACCESS_MATRIX_RULES, MASTER_SETTINGS_RULES, NAV_RULES } from './validateDesign.js';
import PushPrompt from './designs/PushPrompt.jsx';

/**
 * Ready-made pages: controller (the logic) + sample design (the look), wired together.
 *
 * Every page takes an optional `design` prop — pass your OWN design component to
 * re-skin the page while keeping the framework's controller + validation. The design
 * receives the controller's output as props (the same contract the sample honours), e.g.
 * LoginDesign1 gets { email, setEmail, password, setPassword, error, loading, handleSubmit }.
 *
 *   <LoginPage design={MyLogin} onSuccess={...} />   // my look, framework logic
 *   <LoginPage onSuccess={...} />                     // framework look
 *
 * Any other props (onSuccess, etc.) flow through to the controller.
 */

var LOGIN_DESIGNS = { 1: LoginDesign1, 2: LoginDesign2, 3: LoginDesign3, 4: LoginDesign4, 5: LoginDesign5 };

// `design` is your own component or a built-in design's number (1–5, default 1).
// `brand` ({ name, tagline, logo }) is for the view only — LoginDesign1–5 show it.
export function LoginPage({ design, brand, ...props }) {
  var controller = useLoginController(props);
  // The Google button is required only while the server offers Google and
  // the first step shows — asked when the check runs, not when the page mounts.
  var now = useRef(controller);
  now.current = controller;
  var rules = useRef(LOGIN_RULES.concat([Object.assign({}, LOGIN_GOOGLE_RULE, {
    when: function() { return now.current.googleOn && now.current.step === 'first'; }
  })]));
  var ref = useDesignValidator('LoginPage', rules.current);
  var View = typeof design === 'number' ? LOGIN_DESIGNS[design] : design;
  if (!View) {
    if (design != null) console.warn('[xeplr-ui-account] LoginPage: no built-in design ' + design + ' (use 1–5); showing design 1.');
    View = LoginDesign1;
  }
  return <div ref={ref}><View {...controller} brand={brand} /></div>;
}

export function RegisterPage({ design, ...props }) {
  var controller = useRegisterController(props);
  var ref = useDesignValidator('RegisterPage', REGISTER_RULES);
  var View = design || RegisterSample;
  return <div ref={ref}><View {...controller} /></div>;
}

export function ForgotPasswordPage({ design, ...props }) {
  var controller = useForgotPasswordController(props);
  var ref = useDesignValidator('ForgotPasswordPage', FORGOT_PASSWORD_RULES);
  var View = design || ForgotPasswordSample;
  return <div ref={ref}><View {...controller} /></div>;
}

export function ResetPasswordPage({ design, ...props }) {
  var controller = useResetPasswordController(props);
  var ref = useDesignValidator('ResetPasswordPage', RESET_PASSWORD_RULES);
  var View = design || ResetPasswordSample;
  return <div ref={ref}><View {...controller} /></div>;
}

export function ActivatePage({ design, ...props }) {
  var controller = useActivateController(props);
  var View = design || ActivateSample;
  return <View {...controller} />;
}

export function ResendActivationPage({ design, ...props }) {
  var controller = useResendActivationController(props);
  var ref = useDesignValidator('ResendActivationPage', RESEND_ACTIVATION_RULES);
  var View = design || ResendActivationSample;
  return <div ref={ref}><View {...controller} /></div>;
}

export function AcceptInvitePage({ design, ...props }) {
  var controller = useAcceptInviteController(props);
  var ref = useDesignValidator('AcceptInvitePage', ACCEPT_INVITE_RULES);
  var View = design || AcceptInviteSample;
  return <div ref={ref}><View {...controller} /></div>;
}

export function NotActivatedPage({ design }) {
  var View = design || NotActivatedSample;
  return <View />;
}

export function ChangePasswordPage({ design, ...props }) {
  var controller = useChangePasswordController(props);
  var ref = useDesignValidator('ChangePasswordPage', CHANGE_PASSWORD_RULES);
  var View = design || ChangePasswordSample;
  return <div ref={ref}><View {...controller} /></div>;
}

// The profile, and under it "Ways you sign in" (password, Google) and the
// sign-in security section (the second step, the mobile number) — each shown
// only when the server offers any of it. `ways={MyDesign}` / `security={MyDesign}`
// re-skin those sections; `false` leaves one out; `issuer` names the account
// in the authenticator app (the page title when not given).
export function ProfilePage({ design, ways, security, issuer, ...props }) {
  var controller = useProfileController(props);
  var ref = useDesignValidator('ProfilePage', PROFILE_RULES);
  var View = design || ProfileSample;
  return (
    <div ref={ref}>
      <View {...controller} />
      {ways !== false && <SignInWaysPage design={ways} />}
      {security !== false && <SignInSecurityPage design={security} issuer={issuer} />}
    </div>
  );
}

export function SignInWaysPage({ design, ...props }) {
  var controller = useSignInWaysController(props);
  var ref = useDesignValidator('SignInWaysPage', SIGN_IN_WAYS_RULES);
  var View = design || SignInWaysSample;
  return <div ref={ref}><View {...controller} /></div>;
}

// Where Google sends people back (/auth/google). `design` re-skins it; it
// receives the sign-in controller's props plus googleStatus and signInPath.
export function GoogleSignInPage({ design, ...props }) {
  var controller = useGoogleSignInController(props);
  var ref = useDesignValidator('GoogleSignInPage', GOOGLE_SIGN_IN_RULES);
  var View = design || GoogleSignInSample;
  return <div ref={ref}><View {...controller} /></div>;
}

// Where a company's system sends people (/auth/sso?ticket=…). `design`
// re-skins it; it receives the sign-in controller's props plus ssoStatus and signInPath.
export function SsoSignInPage({ design, ...props }) {
  var controller = useSsoSignInController(props);
  var ref = useDesignValidator('SsoSignInPage', SSO_SIGN_IN_RULES);
  var View = design || SsoSignInSample;
  return <div ref={ref}><View {...controller} /></div>;
}

// Single sign-on (/auth/admin/sso): the company's keys and calls; the Super
// Admin's per-company switch. Props: listCompanies, companyLabel (see the controller).
export function SsoAdminPage({ design, ...props }) {
  var controller = useSsoAdminController(props);
  var ref = useDesignValidator('SsoAdminPage', SSO_ADMIN_RULES);
  var View = design || SsoAdminSample;
  return <div ref={ref}><View {...controller} /></div>;
}

export function SignInSecurityPage({ design, ...props }) {
  var controller = useSignInSecurityController(props);
  var ref = useDesignValidator('SignInSecurityPage', SECURITY_RULES);
  var View = design || SignInSecuritySample;
  return <div ref={ref}><View {...controller} /></div>;
}

export function UserRolesPage({ design, ...props }) {
  var controller = useUserRolesController(props);
  var ref = useDesignValidator('UserRolesPage', USER_ROLES_MATRIX_RULES);
  var View = design || UserRolesMatrixSample;
  return <div ref={ref}><View {...controller} /></div>;
}

export function AccessMatrixPage({ design, ...props }) {
  var controller = useAccessMatrixController(props);
  var ref = useDesignValidator('AccessMatrixPage', ACCESS_MATRIX_RULES);
  var View = design || AccessMatrixSample;
  return <div ref={ref}><View {...controller} /></div>;
}

export function MasterSettingsPage({ design, ...props }) {
  var controller = useMasterSettingsController(props);
  var ref = useDesignValidator('MasterSettingsPage', MASTER_SETTINGS_RULES);
  var View = design || MasterSettingsSample;
  return <div ref={ref}><View {...controller} /></div>;
}

// NavPage is memoized — unlike the other pages, it lives in your app's layout
// route alongside <Outlet/>, so it must not re-render when the routed page
// changes. Exactly ONE of two things renders, never both: if `drawerItems` is
// non-empty, the drawer rail (NavDrawer) IS the nav — it hosts settings,
// notifications, and everything else that would otherwise be in the top bar.
// Otherwise the top bar (`design`, defaults to NavTopSample) renders alone.
// `navMiddle` has no equivalent in the drawer (there's no middle slot in a
// vertical rail) — it's simply unused whenever a drawer is present.
// See useNavController.js for the drawerItems/settingsOverrides/notifications
// props this accepts.
//
// `homePath` / `onHome` (optional): the top bar's logo becomes a link to the
// app's Home — the way back when the app has no side rail (no drawerItems).
// `onHome()` is a plain click's navigation (the app's router); the link's
// href is `homePath`, so ⌘/ctrl-click still opens a tab.
//
// `floatingSettings` (optional, default false): when true AND a drawer is in
// use, the drawer's own bottom-pinned bell/settings are suppressed and
// replaced by NavFloatingSettings — the same two controls floating in the
// page's top-right corner instead. A no-op without a drawer: the plain
// top-bar path already renders them inline at top-right (NavTopSample's
// `.xeplr-nav-right`), so there's nothing to move there.
// The xeplr X: the nav's logo when an app gives none, so an app is never
// left with an empty corner (and people learn the mark).
export var XEPLR_MARK = new URL('./designs/xeplr-mark.png', import.meta.url).href;

function NavPageImpl({ design, logo: givenLogo, expandedLogo, navMiddle, drawerPromo, floatingSettings, homePath, onHome, ...props }) {
  var logo = givenLogo || XEPLR_MARK;
  var controller = useNavController(props);
  var ref = useDesignValidator('NavPage', NAV_RULES);
  var TopBar = design || NavTopSample;
  var hasDrawer = controller.drawerItems.length > 0;
  var floating = floatingSettings && hasDrawer;
  return (
    <div ref={ref}>
      {hasDrawer ? (
        <NavDrawer
          {...controller}
          logo={logo}
          expandedLogo={expandedLogo}
          drawerPromo={drawerPromo}
          hideFooterIcons={floating}
        />
      ) : (
        <TopBar
          {...controller}
          logo={logo}
          navMiddle={navMiddle}
          homePath={homePath}
          onHome={onHome}
        />
      )}
      {floating && <NavFloatingSettings {...controller} />}
      {controller.push && controller.push.prompt && <PushPrompt push={controller.push} />}
    </div>
  );
}

export var NavPage = memo(NavPageImpl);
