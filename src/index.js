// API client
export { configure, setSessionExpiredHandler, registerUser, loginUser, activateAccount, resendActivation, previewInvite, acceptInvite, forgotPassword, resetPassword, changePassword, getMe, getProfile, updateProfile, uploadAvatar, logoutUser, authFetch, authFetchFile, renewSession, authEventStream, parseEventStream,
  getSignInOptions, requestSignInCode, verifySignInCode, sendSecondStepCode, verifySecondStep,
  getTwoFactor, startAuthenticator, confirmAuthenticator, chooseTwoFactorMethod, requestPhoneCode, verifyPhoneCode,
  startGoogleSignIn, finishGoogleSignIn, redeemSsoTicket, getSignInWays, setFirstPassword, unlinkSignInWay } from './api.js';

// Token helpers
export { getToken, setToken, getRefreshToken, setRefreshToken, getUser, setUser, clearAuth, isAuthenticated, getTrustToken, setTrustToken } from './token.js';

// Multi-tenant levels — call registerMTs() once at app boot with the SAME
// shape passed to @xeplr/db's registerMTs() on the backend. Teaches authFetch
// which header to attach for each level, read from activeScope. See mt.js.
export { registerMTs, getMtConfig } from './mt.js';

// Active scope (e.g. company/workspace), keyed by MT level (l1, l2, ...) — a
// bare, app-interpreted value per level, attached to every authFetch call as
// that level's configured header. See activeScope.js.
export { getActiveScope, setActiveScope, clearActiveScope, getLastScope, setLastScope, activeTenants, activeScopeOwner, SCOPE_CHANGED_EVENT } from './activeScope.js';
// Choosing where to work (the company / workspace picker's logic, for any view of it). See scopeChoice.js.
export { createScopeChoice, scopeChosen } from './scopeChoice.js';
export { useScopeChoice } from './useScopeChoice.js';

// Where to send the user once a redirect-driven gate (auth, or an app's own
// gate) resolves — e.g. back to the exact dashboard a deep link pointed at,
// rather than always home. See returnTo.js.
export { saveReturnTo, consumeReturnTo, markDeliberateSignOut } from './returnTo.js';

// The QR code an authenticator app scans, as rows of cells — draw it anywhere.
export { qrMatrix, groupSecret } from './qrCode.js';

// Controller hooks
export { useLoginController } from './useLoginController.js';
export { useRegisterController } from './useRegisterController.js';
export { useForgotPasswordController } from './useForgotPasswordController.js';
export { useResetPasswordController } from './useResetPasswordController.js';
export { useActivateController } from './useActivateController.js';
export { useResendActivationController } from './useResendActivationController.js';
export { useAcceptInviteController } from './useAcceptInviteController.js';
export { useChangePasswordController } from './useChangePasswordController.js';
export { useProfileController } from './useProfileController.js';
export { useSignInSecurityController } from './useSignInSecurityController.js';
export { useSignInWaysController } from './useSignInWaysController.js';
export { useGoogleSignInController } from './useGoogleSignInController.js';
export { useSsoSignInController } from './useSsoSignInController.js';
export { useSsoAdminController } from './useSsoAdminController.js';
export { getSsoKeys, makeSsoKey, revokeSsoKey, getSsoCalls, getSsoCompanies, setSsoCompany, companyRows, companyDetail, providerOptions, callRow, ssoErrorWords, keyNameProblem } from './ssoAdmin.js';
export { openLanding } from './ssoLanding.js';
export { useUserRolesController } from './useUserRolesController.js';
export { useAccessMatrixController } from './useAccessMatrixController.js';
export { useMasterSettingsController } from './useMasterSettingsController.js';
export { useNavController } from './useNavController.js';
export { usePushController } from './usePushController.js';

// Push notifications on this device (server: @xeplr/push) — the model.
export { pushSupport, pushStatus, enablePush, disablePush, forgetPushDevice, keyBytes, PUSH_STATES, PUSH_WORKER_PATH } from './push.js';
export { promptFor, promptDismissedAt, dismissPrompt, PROMPT_AGAIN_DAYS } from './pushPrompt.js';

// Theme
export { ThemeProvider, useTheme, useThemeStrict, BUILT_IN_THEMES, DEFAULT_THEME, THEME_LABELS, themeLabel } from './ThemeContext.jsx';

// Access control
export { AccessProvider, useAccess, useAccessStrict } from './AccessContext.jsx';
export { ProtectedRoute } from './ProtectedRoute.jsx';
export { AccessGuard } from './AccessGuard.jsx';

// Admin API (model layer for RBAC management)
export { getUsers, activateUser, resetUserTwoFactor, getRoles, getAccessItems, toggleUserRole, toggleAccessRole, toggleModuleRole, listMenuItems, saveMenuItems, addMenuItem, removeMenuItem, addMember, getMemberships, removeMembership } from './adminApi.js';
export { memberBody, memberFormProblem, memberErrorWords, memberAddedWords, membershipRows } from './membersModel.js';
export { labelMenuItems } from './menuLabels.js';
export { layoutDrawer, filterDrawerItems, isSectionOpen, toggleSection, readSectionsOpen, writeSectionsOpen, initialDrawerOpen, writeDrawerOpen, GROUPS_OPEN_KEY, DRAWER_OPEN_KEY } from './navGroups.js';
export { getMasterItems, saveMasterItem, deleteMasterItem, MASTER_TYPES } from './masterApi.js';

// Design validation (use when building custom designs)
export { useDesignValidator, LOGIN_RULES, REGISTER_RULES, FORGOT_PASSWORD_RULES, RESET_PASSWORD_RULES, RESEND_ACTIVATION_RULES, ACCEPT_INVITE_RULES, CHANGE_PASSWORD_RULES, PROFILE_RULES, SECURITY_RULES, SIGN_IN_WAYS_RULES, GOOGLE_SIGN_IN_RULES, SSO_SIGN_IN_RULES, SSO_ADMIN_RULES, LOGIN_GOOGLE_RULE, USER_ROLES_MATRIX_RULES, ACCESS_MATRIX_RULES, MASTER_SETTINGS_RULES, NAV_RULES } from './validateDesign.js';

// Sample designs (use as reference or starting point)
export { LoginSample, LoginDesign1, LoginDesign2, LoginDesign3, LoginDesign4, LoginDesign5, RegisterSample, ForgotPasswordSample, ResetPasswordSample, ResendActivationSample, AcceptInviteSample, ActivateSample, NotActivatedSample, ChangePasswordSample, ProfileSample, SignInSecuritySample, UserRolesMatrixSample, AccessMatrixSample, MasterSettingsSample, NavTopSample, AdminTabs, AccountMenu, NavDrawer, NavFloatingSettings, NotificationsBell, TasksButton, PushToggle, PushPrompt } from './designs/index.js';

// Ready-made pages (controller + sample design wired together; each takes an optional `design` prop)
export { LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage, ResendActivationPage, AcceptInvitePage, ActivatePage, NotActivatedPage, ChangePasswordPage, ProfilePage, SignInSecurityPage, SignInWaysPage, GoogleSignInPage, SsoSignInPage, SsoAdminPage, UserRolesPage, AccessMatrixPage, MasterSettingsPage, NavPage, XEPLR_MARK } from './pages.jsx';

// One-call auth routing — mount every auth page with no boilerplate; override just what you want
export { authRoutes, authPath } from './authRoutes.jsx';
export { ADMIN_PAGES, addAdminPage, adminPageList } from './adminPaths.js';
export { adminPagesFor, isSuperAdminOf } from './adminReach.js';
