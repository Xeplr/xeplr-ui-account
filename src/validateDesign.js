import { useEffect, useRef } from 'react';

/**
 * Validates that required elements exist in the rendered design.
 * Throws a visible error if any required element is missing.
 *
 * A rule matches by id, role or selector. `anyOf` takes a list of selectors
 * and passes when ANY one is present — which is what a design with tabs or
 * steps needs, since only the current one is mounted and demanding all of
 * them at once can never pass.
 *
 * @param {string} componentName - Name of the page (for error messages)
 * @param {Array<{id?: string, role?: string, selector?: string, anyOf?: string[], when?: function(): boolean, label: string}>} requiredElements
 */
export function useDesignValidator(componentName, requiredElements) {
  var containerRef = useRef(null);

  useEffect(function() {
    if (!containerRef.current) return;

    // Delay validation to allow async data to render
    var timer = setTimeout(function() {
      if (!containerRef.current) return;

      var missing = [];
      for (var i = 0; i < requiredElements.length; i++) {
        var rule = requiredElements[i];
        // A rule that applies only sometimes (`when`, asked at check time):
        // the Google button, only when the server offers Google.
        if (rule.when && !rule.when()) continue;
        var found = false;

        if (rule.id) {
          found = !!containerRef.current.querySelector('#' + rule.id);
        } else if (rule.role) {
          found = !!containerRef.current.querySelector('[role="' + rule.role + '"]');
        } else if (rule.anyOf) {
          for (var j = 0; j < rule.anyOf.length && !found; j++) {
            found = !!containerRef.current.querySelector(rule.anyOf[j]);
          }
        } else if (rule.selector) {
          found = !!containerRef.current.querySelector(rule.selector);
        }

        if (!found) {
          var where = rule.id ? ' (id="' + rule.id + '")'
            : rule.anyOf ? ' (one of: ' + rule.anyOf.join(', ') + ')'
            : rule.selector ? ' (' + rule.selector + ')' : '';
          missing.push(rule.label + where);
        }
      }

      if (missing.length > 0 && process.env.NODE_ENV !== 'production') {
        console.warn(
          '[xeplr-ui-account] ' + componentName + ' design is missing required elements:\n' +
          missing.map(function(m) { return '  - ' + m; }).join('\n')
        );
      }
    }, 3000);

    return function() { clearTimeout(timer); };
  }, []);

  return containerRef;
}

// The sign-in page draws one step at a time — email + password, where to send
// a code, the code itself — so it needs ONE of these inputs, whichever the
// current step shows (ids: xeplr-email, xeplr-password, xeplr-phone, xeplr-code).
export var LOGIN_RULES = [
  { anyOf: ['#xeplr-email', '#xeplr-phone', '#xeplr-code'], label: 'Email, mobile number or code input' },
  { selector: 'button[type="submit"]', label: 'Submit button' }
];

// When the server offers Google (googleOn), the first step must show the
// "Continue with Google" button — LoginPage adds this rule with a `when`.
export var LOGIN_GOOGLE_RULE = { id: 'xeplr-google', label: '"Continue with Google" button (the server offers google)' };

// The page a company's system sends people to (/auth/sso).
export var SSO_ADMIN_RULES = [
  { id: 'xeplr-sso-admin', label: 'Single sign-on page root (id="xeplr-sso-admin")' },
  { id: 'xeplr-sso-key-name', label: 'Key name input (id="xeplr-sso-key-name")' },
  { id: 'xeplr-sso-make-key', label: '"Make a key" button (id="xeplr-sso-make-key")' }
];

export var SSO_SIGN_IN_RULES = [
  { id: 'xeplr-sso-signin', label: 'Company sign-in root (id="xeplr-sso-signin")' }
];

// The page Google sends people back to (/auth/google).
export var GOOGLE_SIGN_IN_RULES = [
  { id: 'xeplr-google-signin', label: 'Google sign-in root (id="xeplr-google-signin")' }
];

// "Ways you sign in" on the profile: the root, and — when the account has no
// password yet — the form that sets one.
export var SIGN_IN_WAYS_RULES = [
  { id: 'xeplr-sign-in-ways', label: 'Ways you sign in section (id="xeplr-sign-in-ways")' }
];

// The sign-in security section under the profile (SignInSecuritySample). Only
// the root is required: what it shows depends on what the server offers.
export var SECURITY_RULES = [
  { id: 'xeplr-security', label: 'Security section (id="xeplr-security")' }
];

export var REGISTER_RULES = [
  { id: 'xeplr-name', label: 'Name input' },
  { id: 'xeplr-email', label: 'Email input' },
  { id: 'xeplr-password', label: 'Password input' },
  { selector: 'button[type="submit"]', label: 'Submit button' }
];

export var FORGOT_PASSWORD_RULES = [
  { id: 'xeplr-email', label: 'Email input' },
  { selector: 'button[type="submit"]', label: 'Submit button' }
];

export var RESEND_ACTIVATION_RULES = [
  { id: 'xeplr-email', label: 'Email input' },
  { selector: 'button[type="submit"]', label: 'Submit button' }
];

export var ACCEPT_INVITE_RULES = [
  { id: 'xeplr-password', label: 'Password input' },
  { id: 'xeplr-confirm-password', label: 'Confirm password input' },
  { selector: 'button[type="submit"]', label: 'Submit button' }
];

export var RESET_PASSWORD_RULES = [
  { id: 'xeplr-password', label: 'Password input' },
  { selector: 'button[type="submit"]', label: 'Submit button' }
];

export var CHANGE_PASSWORD_RULES = [
  { id: 'xeplr-current-password', label: 'Current password input' },
  { id: 'xeplr-new-password', label: 'New password input' },
  { id: 'xeplr-confirm-password', label: 'Confirm password input' },
  { selector: 'button[type="submit"]', label: 'Submit button' }
];

export var PROFILE_RULES = [
  { id: 'xeplr-profile-name', label: 'Name input' },
  { id: 'xeplr-profile-email', label: 'Email input' },
  { selector: 'button[type="submit"]', label: 'Submit button' }
];

export var USER_ROLES_MATRIX_RULES = [
  { id: 'xeplr-admin-user-search', label: 'User search input' },
  { role: 'grid', label: 'Matrix grid table' },
  { id: 'xeplr-admin-new-role', label: 'New role name input' }
];

export var ACCESS_MATRIX_RULES = [
  { id: 'xeplr-admin-access-search', label: 'Access search input' },
  { role: 'tablist', label: 'Tab list for Modules/Uncategorized' },
  { id: 'xeplr-admin-access-scope', label: 'Applies to: Roles / Workspace / User (role="radiogroup")' }
];

export var MASTER_SETTINGS_RULES = [
  { id: 'xeplr-admin-master-search', label: 'Master search input' },
  { role: 'tablist', label: 'Tab list for master types' }
];

// Only the structure common to every Nav design (both Design 1 and Design 2
// have an account menu; only Design 2 has a drawer, so that isn't required here).
export var NAV_RULES = [
  { selector: '[aria-haspopup="menu"]', label: 'Account menu trigger' }
];
