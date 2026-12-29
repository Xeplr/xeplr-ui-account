# @xeplr/ui-account

**The React sign-in UI and app shell for [`@xeplr/auth`](https://www.npmjs.com/package/@xeplr/auth).** Every auth screen — login, register, forgot password, reset password, activate, profile, change password — the RBAC admin screens (user roles, access matrix, master settings), and `NavPage`: the top bar or side rail/drawer with the settings menu and notifications bell. `AccessProvider`, `useAccess`, `ProtectedRoute` and `AccessGuard` decide what a signed-in person may see, from the access answer `@xeplr/auth` sends.

Each screen is split in three: a **page** that wires a **controller** hook (all state and calls) to a **design** (the look), over **model** files with no React (the API client, token storage, scope, menu labels). Use the page, swap only its design, or use the hooks and model directly.

(The package name on npm is `@xeplr/ui-account` — the GitHub repo and folder are named `xeplr-ui-account`.)

## Install

```sh
npm i @xeplr/ui-account react-router-dom
```

Peer dependencies: `react ^18 || ^19` and `react-router-dom ^6 || ^7`. [`@xeplr/ui-utils`](https://www.npmjs.com/package/@xeplr/ui-utils) `^1.1.2` comes as a dependency (the controllers report success and failure with its `raiseSnackbar`, and keep the admin pages' tabs in the URL with its `useUrlParams`).

The package ships its source: `.jsx` files and CSS imported from the designs. Your bundler must compile JSX from `node_modules` and import CSS (Vite does both).

## Setup (`main.jsx`)

```jsx
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom'
import {
  configure, ThemeProvider, AccessProvider, ProtectedRoute, NavPage, authRoutes, authPath
} from '@xeplr/ui-account'

configure('http://localhost:19001')          // where @xeplr/auth's /auth/api/* is served; '' = same origin

function Shell() {
  return (
    <div className="app">                    {/* page background goes HERE, not on body */}
      <NavPage logo="/logo.svg" drawerItems={drawerItems} />
      <main className="app-main"><Outlet /></main>
    </div>
  )
}

createRoot(document.getElementById('root')).render(
  <ThemeProvider theme="dark">
    <AccessProvider>
      <BrowserRouter>
        <Routes>
          {authRoutes({}, { layout: <Shell /> })}
          <Route element={<ProtectedRoute><Shell /></ProtectedRoute>}>
            <Route path="/" element={<Home />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AccessProvider>
  </ThemeProvider>
)
```

```css
.app { min-height: 100vh; background: var(--xeplr-bg-primary); color: var(--xeplr-text-primary); }
.app-main { padding-left: 48px; }            /* room for the collapsed rail */
```

Link to auth pages with `authPath(key)` rather than a literal URL: `<Link to={authPath('profile')}>`.

### Rules

- **`<ThemeProvider>` is required.** `theme.css` defines every `--xeplr-*` variable only inside the `.xeplr-theme-<name>` classes (dark, medium, forest, ocean, light, bright, sand, slate) — there is no `:root` fallback. Without a theme class above them, every screen renders unstyled and nothing reports an error. `ThemeProvider` renders that class on a wrapper `<div>` (you may instead put the class on a container yourself).
- **Set the page background on a container inside the theme wrapper, not on `body`.** `body` is outside the wrapper `<div>`, so `var(--xeplr-bg-primary)` there resolves to nothing.
- **Reserve room for the rail.** The drawer is `position: fixed` at the top-left, full height, `z-index: 500`, 48px wide when collapsed (compact, like VS Code's activity bar). It never pushes content, so the app must leave that space (e.g. `padding-left: 48px`). Expanded, it overlays the page — except the [grouped drawer](#grouped-drawer), which docks beside it and publishes its width as `--xeplr-nav-offset`. A full-screen modal must stack above 500 or the rail shows through it.
- **The rail only renders when the person may see at least one drawer item.** If none of `drawerItems` survives the access filter, `NavPage` renders the top bar instead (in normal flow, not fixed). If that can happen in your app, decide the padding with `labelMenuItems(drawerItems, access).length > 0`.

### Themes

| export | what it is |
|---|---|
| `ThemeProvider` | props `theme` (initial, default `'dark'`), `persist` (default `true`), `themes` (what the settings menu offers, default `BUILT_IN_THEMES`). With `persist`, the last choice saved in `localStorage` (`xeplr-theme`) wins over `theme`. |
| `useTheme()` | `{ theme, setTheme, themes, className }`, or `null` outside a provider |
| `useThemeStrict()` | the same, throws outside a provider |
| `BUILT_IN_THEMES`, `DEFAULT_THEME` | `['dark', 'medium', 'forest', 'ocean', 'light', 'bright', 'sand', 'slate']`, `'dark'` |
| `THEME_LABELS`, `themeLabel(name)` | what the menu calls each theme; a custom one shows its name, capitalised |

**Each person picks their own.** `NavPage`'s settings menu (the gear) shows a **Theme** row: one swatch per theme, painted in that theme's own colours. Picking one repaints the app at once, keeps the menu open so themes can be compared, and is remembered on that browser (`localStorage` `xeplr-theme`). Nothing is stored on the server. No `ThemeProvider` above the nav, or only one theme in `themes`, means no Theme row.

Four dark themes (Dark, Medium, Forest, Ocean) and four light (Light, Bright, Sand, Slate). Every one sets `color-scheme`, so scrollbars and native date pickers follow it. `test/themes.test.js` checks that each defines every variable Dark does and that its text is readable (WCAG AA 4.5:1: body, secondary and muted text on the backgrounds, button text on the accent, the status colours), computed from `theme.css` itself.

A custom theme is a class with the same variables — `.xeplr-theme-corporate { --xeplr-bg-primary: …; … }` — used as `<ThemeProvider theme="corporate">`; add its name to `themes` to offer it in the menu: `<ThemeProvider themes={[...BUILT_IN_THEMES, 'corporate']}>`.

## Auth routes

`authRoutes(overrides, opts)` returns an array of `<Route>` — spread it inside `<Routes>`.

| key | path | group |
|---|---|---|
| `login` | `/auth/login` | public |
| `register` | `/auth/register` | public |
| `forgotPassword` | `/auth/forgot-password` | public |
| `resetPassword` | `/auth/reset-password` | public |
| `activate` | `/auth/activate` | public |
| `notActivated` | `/auth/not-activated` | public |
| `resendActivation` | `/auth/resend-activation` | public |
| `acceptInvite` | `/auth/accept-invite` | public — where `@xeplr/auth`'s invite emails point (`AUTH_INVITE_URL`) |
| `google` | `/auth/google` | public — where Google sends people back after "Continue with Google"; `@xeplr/auth`'s redirect address is this path on the activation page's site |
| `sso` | `/auth/sso` | public — where a company's own system sends people to sign in (`@xeplr/auth`'s `/sso/sign-in` answers this path on the activation page's site) |
| `profile` | `/auth/profile` | account |
| `changePassword` | `/auth/change-password` | account |
| `userRoles` | `/auth/admin/user-roles` | admin |
| `accessMatrix` | `/auth/admin/access-matrix` | admin |
| `masterSettings` | `/auth/admin/master-settings` | admin |
| `ssoAdmin` | `/auth/admin/sso` | admin — single sign-on: the company's keys and calls; the Super Admin's switch per company |

**An app's own admin page** gets a tab beside these with `addAdminPage({ key, label, path, superAdminOnly? })`, called once at start-up. The app renders the page at `path` itself, and puts `<AdminTabs pages={adminPagesFor(isSuperAdminOf(access))} />` at its top so the tabs match. BI's Branding page is one.

Public pages are open and never wrapped in the layout. Account and admin pages require sign-in (`ProtectedRoute`); with `opts.layout` they are nested under that element, which must render an `<Outlet />`. The admin group only requires sign-in here — gate it further with an override.

```jsx
authRoutes({
  login: { design: 2, props: { brand: { name: 'Acme' } } }, // built-in login design 2 (of 1–5)
  register: { design: MyRegister },                    // framework controller + validation, your look
  notActivated: false,                                 // drop the route
  profile: <MyProfile />,                              // full replace (same as { element: <MyProfile /> })
  userRoles: { element: <ProtectedRoute roles={['Super Admin']}><UserRolesPage /></ProtectedRoute> },
  forgotPassword: { path: '/forgot', design: MyForgot }, // mount at another path
  accessMatrix: { props: { loadWorkspaces } }          // props for the page's controller
}, { layout: <Shell />, loginPath: '/auth/login', raw: true })
```

| opt | default | meaning |
|---|---|---|
| `layout` | none | element wrapping the account and admin pages |
| `loginPath` | `/auth/login` | where `ProtectedRoute` sends a signed-out visitor |
| `raw` | `true` | also mount every page untouched at `/_<name>` (`/_login`, `/_admin/user-roles`) — the framework page, ignoring overrides and the layout |

`authPath(key)` returns the manifest path for a key, or `null`. It does not follow a `path` override.

## Access

```jsx
const { user, access, authenticated, hasMenu, refreshAccess } = useAccess()
```

`AccessProvider` seeds `user` and `access` from `localStorage` (written at login), then re-reads them from `GET /auth/api/me` on mount when a token exists — once per page load. Without this, access would stay whatever it was at login until the person logged out.

| field | what it is |
|---|---|
| `user`, `access`, `authenticated` | current state; `access` is `{ roles, pages, apis, menus, menuItems, elements }` as `@xeplr/auth` sends it |
| `hasPage(name)`, `hasApi(name)`, `hasMenu(name)`, `hasElement(name)`, `hasRole(name)` | `true` when the name is in that list |
| `refreshAccess()` | re-reads `/auth/api/me` and **replaces** `user` and `access` (not merged, so a revoked page is gone). Resolves to the new access, or `null` on failure — then it keeps the current state and shows an error snackbar. |
| `onLogin(result)` | stores a login response (`useLoginController` calls it) |
| `logout()` | clears tokens, access and active scope, tells the server (best effort) |
| `setAccess(access)` | replace access by hand |

### Access follows the open company

A role can be held in one company or workspace only (`@xeplr/auth` ≥ 1.5): whoever creates a company is its CompanyAdmin **there** and keeps their own role (often Viewer) everywhere else. So access is asked for as the user is in the company and workspace they have open:

- `getMe()` sends `x-verify-tenant: { "l1": "<company>", "l2": "<workspace>" }` from the active scope, for the levels given to `registerMTs()`. With nothing open it asks for the user's own roles alone.
- If auth answers `NOT_A_MEMBER` (a stale pick, a removed membership), `getMe()` asks again without the company and answers with the user's own roles — not an error and not an empty nav, so they can still pick another company.
- `setActiveScope()` / `clearActiveScope()` fire `SCOPE_CHANGED_EVENT` on `window` when a level's **id** changes (the same id with a new name fires nothing). `AccessProvider` listens and calls `refreshAccess()` once for changes made together — picking a company and then its workspace is one request. When answers arrive out of order, only the latest question is applied.

**A company that is not theirs never traps anyone.** When any `authFetch` that named the active scope is answered `403 NOT_A_MEMBER`, the scope is dropped — the company and its workspace for an `l1` refusal, the workspace alone for `l2` — which fires `SCOPE_CHANGED_EVENT` so the app can send the person to pick a company. A read (GET) is asked again without it; a write is not retried (it was meant for that company), but the next one goes out clean. And on sign-in, a scope left open by a different user (`activeScopeOwner()`) is cleared.

**The last scope is the signed-in user's.** `setLastScope()` stores who set it; `getLastScope()` gives it back only to that user, and returns `null` for an entry written before 1.5.1 (owner unknown). A browser shared by two accounts never resumes one's company for the other.

Nothing to wire in an app that already sets the active scope through `setActiveScope()`. Against an auth older than 1.5 the header is ignored and the answer is the user's own roles, as before.

**Call `refreshAccess()` after anything that changes access** — a role granted, a menu renamed — so the signed-in UI shows it. The admin screens in this package do not call it themselves.

`useAccess()` returns `null` outside a provider (safe in optional places); `useAccessStrict()` throws. `AccessProvider` also registers `logout` as the handler `authFetch` calls when the session is dead, so a failed refresh sends `ProtectedRoute` to login instead of leaving a stale `authenticated: true`.

### Guards

```jsx
<ProtectedRoute page="/reports" roles={['admin']} deniedPath="/"><Reports /></ProtectedRoute>

<AccessGuard element="btn-delete-user" fallback={null}>
  <button onClick={remove}>Delete</button>
</AccessGuard>
```

| component | props | behaviour |
|---|---|---|
| `ProtectedRoute` | `page`, `roles` (any one), `loginPath` (default `/auth/login`), `deniedPath` (default `/auth/login`) | signed out → saves the current location (`saveReturnTo`) and redirects to `loginPath`; missing page or roles → `deniedPath`; else renders children |
| `AccessGuard` | `element`, `menu`, `page`, `role`, `fallback` (default `null`) | renders children only when every given check passes |

These only shape the UI. The server's own middleware decides what an API returns.

## `renewSession`

`renewSession() → Promise<boolean>` renews the sign-in with the refresh token — the same single renewal `authFetch` makes on a 401 — and stores the fresh tokens. For requests that cannot go through `authFetch`, such as an XHR file upload with progress: hand it to `@xeplr/ui-utils` as `configureUpload({ getHeaders, renew: renewSession })`, so an upload sent with a token that ran out (the person sat on the page) renews and sends again instead of failing with "token expired". `false` when the session is dead (the refresh was refused), which also signs out as `authFetch` does.

## `authFetch`

```js
import { authFetch } from '@xeplr/ui-account'

const rows = await authFetch('/api/tasks')                                        // the parsed body
const saved = await authFetch('/api/tasks', { method: 'POST', body: JSON.stringify(task) })
```

**It returns the parsed JSON body, not a `Response`** — there is no `.json()` to call. It:

- prefixes the `configure()` base URL (a URL starting with `http` is used as is) and sends `Content-Type: application/json` unless you pass your own — **except for a `FormData` body**, which describes itself (multipart, with a boundary), so an upload can go through `authFetch` like anything else:

  ```js
  const form = new FormData()
  form.append('file', file)
  const saved = await authFetch('/factory/files/task_edit/brief', { method: 'POST', body: form })
  ```

- attaches `Authorization: Bearer <token>`;
- attaches one header per registered multi-tenant level whose active scope has an `id` (see [Multi-tenancy](#multi-tenancy));
- stores the token from an `X-New-Token` response header — `@xeplr/auth`'s sliding refresh, so most expiries never become a 401;
- on a 401, rotates tokens once through `POST /auth/api/refresh` (concurrent calls share one refresh) and retries the request once. If the server refuses the refresh, it clears the stored auth and calls the session-expired handler. If the server cannot be reached at all, the session is kept and the call fails with "Could not reach the server" — a network blip does not sign anyone out.

On failure it **throws an `Error`**:

| field | when | what |
|---|---|---|
| `message` | always | the server's `error` string, else `error.message`, else `message`, else `Something went wrong` |
| `status` | always | HTTP status |
| `body` | non-2xx | the parsed error body |
| `code`, `busy` | when the body has them | copied from the body |
| `request` | always | `"POST http://…/api/tasks"` |
| `rawBody`, `contentType`, `bodyLength`, `parseError` | the reply was not JSON | the first 600 characters and what was wrong |

Every reply must be JSON: an empty body (a `204`, say) throws too. Each failure is also logged with `console.error`, naming the request.

### `authFetchFile` — a file behind sign-in

```js
import { authFetchFile } from '@xeplr/ui-account'

const blob = await authFetchFile('/api/factory/files/orders/k3v__photo.jpg')
img.src = URL.createObjectURL(blob)
```

An `<img src>` or a link cannot send the token, so a protected attachment is fetched and shown from a Blob. Same token, active-scope headers and one refresh as `authFetch`; it returns the **Blob** instead of parsed JSON. A refusal (404, 403…) is JSON from the server, so it throws the same `Error` as above. `@xeplr/ui-factory`'s file field uses it for picture previews (pass it as `fetchFile` to `createFactoryApi`).

### `authEventStream` — a live stream behind sign-in

```js
import { authEventStream } from '@xeplr/ui-account'

const close = authEventStream('/api/monitor/services/xeplr-bi-api.service/logs/live', {
  onOpen: () => setState('live'),
  onEvent: ({ event, data }) => { if (event === 'message') add(JSON.parse(data)) },
  onError: (err) => setError(err.message)      // refused (err.status), dropped, or ended
})
// later: close() — ends the request, so the server stops what it was reading for it
```

Server-sent events from a route that needs the token, which `EventSource` cannot send. Same token, active-scope headers and one refresh as `authFetch`; a refusal throws the same `Error`, to `onError`. Comment lines (`: still here`) are dropped. It does **not** reconnect by itself: what to do after a drop is the caller's choice. `parseEventStream(text)` is the frame parser on its own (`{ events, rest }`).

`configure(baseUrl, { onSessionExpired })` sets the base URL and optionally a handler; `setSessionExpiredHandler(fn)` sets the handler on its own (`AccessProvider` does this for you).

## Menu keys and labels

`NavPage`'s `drawerItems` and `settingsOverrides` are matched by **`key`** (the legacy `name` is still accepted) against `access.menus`. The text shown is the **label from `access.menuItems`** — set by the Super Admin and stored in `@xeplr/auth`'s `menus.label` — and items appear **in the server's order**, not the array's.

**Never write labels in code.** The key is what code and roles match on and never changes; the label is what people read and is renamed from the app without a code change or a restart. (An item's own `label`, or its key, is shown only when the server sends no label.)

```jsx
const navigate = useNavigate()
const drawerItems = [
  { key: 'Tasks',   icon: <TaskIcon />,   path: '/tasks',   clickHandler: () => navigate('/tasks') },
  { key: 'Reports', icon: <ReportIcon />, path: '/reports', clickHandler: () => navigate('/reports'), group: 'Insights', badge: 3 },
]
const settingsOverrides = [{ key: 'Admin', path: '/admin' }]
```

- **An unknown key is dropped silently.** A key that is not in `access.menus` — not seeded, not granted to this role, hidden, or misspelled — simply does not render, with no warning. Seed the menu row in `@xeplr/auth` and grant it before looking anywhere else.
- **Give every drawer item an `icon`.** The collapsed rail shows icons only; an item without one is an empty button there.
- `group` is a section header, written in code and shown as is. Ungrouped items come first. With `drawerGroups` (below) the section is a foldable heading instead.
- `pin: 'bottom'` puts the item in the slot under the links, above the footer — Help, for one. It is still matched by its key like every other item.
- `path` marks the item as **the current page** (accent icon on a tinted tile, `aria-current="page"`) when the URL is that path or under it — `/tasks` stays marked on `/tasks/12`. `active: true|false` overrides it. An item with neither is never marked. Give every item one: a rail that does not say where you are makes every click feel unconfirmed.
- Every rail control (links, logo, bell, settings) is a 36px tile with a hover, a visible press (`:active` shrink), and a keyboard-only focus ring; settings stays pressed while its menu is open.
- `badge` (number or short string) shows as a pill when expanded and a dot on the icon when collapsed; `0`, `''` and `null` show nothing.

`labelMenuItems(catalog, access)` is the pure function behind this — it returns the items the person may see, each with `key` and `label`, in the server's order.

### Changing the menu

| call | server | |
|---|---|---|
| `listMenuItems()` | `GET /auth/api/admin/menu-items` | every item, hidden ones included: `[{ name, label, shown, sortOrder, isHidden, isPublic }]` |
| `saveMenuItems(items)` | `POST /auth/api/admin/menu-items` | rename / reorder / hide by key: `[{ name, label?, sortOrder?, isHidden? }]` |
| `addMenuItem({ name, label })` | `POST /auth/api/admin/menu-items/add` | a new item; `name` is its key |
| `removeMenuItem(name)` | `POST /auth/api/admin/menu-items/remove` | |

All four are **Super Admin only** on the server (anyone else gets 403). Access answers are cached server-side; saving through these calls clears that cache, so call `refreshAccess()` straight after to show the change.

## NavPage

```jsx
<NavPage
  logo="/icon.svg" expandedLogo="/lockup.svg"
  drawerItems={drawerItems}
  settingsOverrides={settingsOverrides}
  notifications={{ count: unread, onClick: openFeed }}
/>
```

Exactly one of two things renders: with at least one visible drawer item, the **drawer rail** is the whole nav (settings and bell in its footer); otherwise the **top bar**. `NavPage` is memoized and owns its own open/closed state, so it does not re-render when the routed page changes — keep it in the layout next to `<Outlet />`.

| prop | applies to | meaning |
|---|---|---|
| `drawerItems` | drawer | `[{ key, icon, clickHandler, path?, active?, group?, badge?, pin? }]` — a non-empty visible list turns the drawer on |
| `drawerGroups` | drawer | `[{ key, label?, icon?, collapsible?, defaultOpen? }]` — turns on the **grouped drawer** (see [Grouped drawer](#grouped-drawer)). Left out: the flat drawer, unchanged. Hoist or memo it |
| `settingsOverrides` | both | `[{ key, path }]`, shown above the built-in items in the settings menu |
| `notifications` | both | `{ count, onClick }` — the bell shows only when this is given **and** `access.menus` contains `Notifications`; a count above 9 shows `9+` |
| `tasks` | both | `{ count, urgent?, onClick }` — the **Tasks** button beside the bell: what waits for this person to *do* (approve, answer, fill in), kept apart from notifications (things to know). Its badge is the count (`9+` above 9), red when `urgent`; shown whenever this is given |
| `push` | both | `{ apiBase, workerUrl?, prompt? }` — **Notifications on this device** in the settings menu (and, with `prompt`, a card asking to turn them on): where the app mounted [`@xeplr/push`](https://www.npmjs.com/package/@xeplr/push)'s routes (e.g. `'/api/push'`). Left out: no switch. See [Push notifications](#push-notifications-on-this-device) |
| `logo` | both | image URL: the top bar's logo, the open drawer's mark (the phone bar shows it beside ☰). **Left out: the xeplr X** (`XEPLR_MARK`, exported), so no app has an empty corner |
| `expandedLogo` | drawer | image URL shown when expanded |
| `drawerPromo` | drawer | node shown under the links when expanded |
| `floatingSettings` | drawer | `true` moves the bell and settings out of the rail footer to the page's top-right corner |
| `homePath`, `onHome` | top bar | the logo becomes a link to the app's Home — the way back when the app has no side rail (no `drawerItems`). `href` is `homePath` (⌘/ctrl-click opens a tab); a plain click calls `onHome()` (e.g. `() => navigate('/home')`) |
| `navMiddle` | top bar | node for the middle column (e.g. a company picker) |
| `design` | top bar | your own top bar component (default `NavTopSample`) |

The settings menu lists `settingsOverrides`, then **Profile** and **Change Password** when those keys are in `access.menus` (shown by their label, like every other item, and linking to `authPath('profile')` / `authPath('changePassword')`), then **Notifications on this device** when `push` is given, then Logout.

### Push notifications on this device

A notification on the phone or computer even when the app is closed, sent by the app's API through [`@xeplr/push`](https://www.npmjs.com/package/@xeplr/push). This package is the browser side:

1. **The service worker**, `sw/xeplr-push-sw.js`, shows each notification and opens the app on a tap (at the message's `url`, always a page of the app). It must be served at the site's **root**, since a worker only covers the pages under its own path. The Vite plugin does that, in dev and in the build:
   ```js
   // vite.config.js
   import { xeplrPushWorker } from '@xeplr/ui-account/vite.js'
   export default defineConfig({ plugins: [react(), xeplrPushWorker()] })
   ```
   An icon goes in its address: `push={{ apiBase: '/api/push', workerUrl: '/xeplr-push-sw.js?icon=/icons/icon-192.png' }}`.
2. **The switch.** `<NavPage push={{ apiBase: '/api/push' }} />` adds **Notifications on this device** to the settings menu. Switching it on asks the person's permission (a phone only allows that question after a tap) and registers the device with the server. It shows what applies instead of the switch:

   | state | shown |
   |---|---|
   | `on` / `off` | the switch |
   | `install` | an iPhone or iPad in a Safari tab: "add this app to your Home Screen first" (iOS 16.4+, Home Screen app only) |
   | `blocked` | notifications blocked: allow them in the browser or phone settings |
   | `unsupported` | this browser cannot show notifications |
   | `unavailable` | the server has no push keys: nothing is shown at all |

3. **Signing out** switches the device off (`forgetPushDevice`, called by Logout before the token is cleared), so a shared phone stops getting the last person's notifications.
4. **Asking — `prompt`.** Most people never open the settings menu, so a device nobody switched on gets nothing. `push={{ apiBase: '/api/push', prompt: true }}` makes NavPage also **ask**, once, with a card at the foot of the page — **Turn on** (the switch) or **Not now**:

   | state | the card |
   |---|---|
   | `off` | the question, with Turn on / Not now |
   | `install` | how to add the app to the Home Screen first (an iPhone in a Safari tab), with Got it |
   | anything else | nothing — on already, blocked (a tap cannot undo it), unsupported or no keys |

   Not now (or Got it) is remembered on the device and it asks again after 30 days. Words and timing are the app's: `prompt: { title, text, againDays }`. The model is `pushPrompt.js` (`promptFor`, `promptDismissedAt`, `dismissPrompt`), the design `PushPrompt`.

The model is `push.js` (`pushSupport`, `pushStatus`, `enablePush`, `disablePush`, `forgetPushDevice`, `keyBytes`), the controller is `usePushController(push)`, and the design is `PushToggle`. Use them directly to put the switch somewhere else.

The drawer opens with the **three lines (☰) at the top of the rail** — not the logo, which there reads as Home — and closes with its logo / « button or **a click anywhere outside it** (the click still reaches what it landed on; the docked [grouped drawer](#grouped-drawer) stays open, since it hides nothing). It has a search box when expanded, and its expanded width is resizable by dragging or with the keyboard (arrows, Home/End, Enter or double-click to reset): 180–480px, default 240, remembered per browser in `localStorage` (`xeplr-nav-drawer-width`).

### Grouped drawer

Pass `drawerGroups` and the drawer becomes a labelled left menu in sections — Workspace, Data ▾, Build, … — instead of an icon rail:

```jsx
const drawerGroups = [
  { key: 'Workspace', icon: <HomeIcon />, collapsible: false },
  { key: 'Data', icon: <DbIcon /> },                       // foldable, open by default
  { key: 'Build', icon: <ChartIcon />, defaultOpen: false },
]
const drawerItems = [
  { key: 'Home', group: 'Workspace', icon: <HomeIcon />, path: '/', clickHandler: … },
  { key: 'Connections', group: 'Data', icon: <PlugIcon />, path: '/connections', clickHandler: … },
  { key: 'Help', pin: 'bottom', icon: <HelpIcon />, clickHandler: () => window.open(GUIDE_URL, '_blank', 'noopener') },
]
<NavPage drawerItems={drawerItems} drawerGroups={drawerGroups} … />
```

- **Sections are drawn in `drawerGroups` order**, each under a heading with its `icon` and `label` (defaults to `key`). Inside a section items keep the server's order. A section is a place to draw an item, never a reason to show one: items are still matched by **key** against `access.menus` first, and a section with nothing left is not drawn. Section names are written in code (there is no `menus` row for a heading).
- **Headings fold.** Click to fold a section shut (chevron right) or open (down); `collapsible: false` makes a heading that never folds, `defaultOpen: false` starts one folded. The choice is remembered per browser in `localStorage` (`xeplr-nav-groups-open`, `{ [key]: boolean }`). While a search is typed every section is open. A folded section that holds the current page tints its heading.
- **It starts open and docked.** The open grouped drawer sits *beside* the page rather than over it: it sets `--xeplr-nav-offset` on `<html>` (its width when open, `48px` as a rail, `0px` on a phone) and adds `html.xeplr-nav-docked`. Reserve it in the app: `.main { margin-left: var(--xeplr-nav-offset, 48px); }`.
- **Collapse to icons** with the logo / « toggle (☰ opens it again): the rail is today's rail — every icon, sections set apart by a gap, folded sections ignored (a rail that hid icons would hide pages). The choice is remembered per browser (`xeplr-nav-drawer-open`); a phone always starts closed.
- An item naming a `group` that is not declared still shows, under a plain heading after the declared sections.
- The layout is plain functions in `src/navGroups.js` (`layoutDrawer`, `filterDrawerItems`, `isSectionOpen`, `toggleSection`, `readSectionsOpen`/`writeSectionsOpen`, `initialDrawerOpen`/`writeDrawerOpen`), exported for a custom design.

**Without `drawerGroups`**: same sections, same rail that starts closed (and closes again on a click outside it), nothing written to `localStorage` beyond the width, no `--xeplr-nav-offset`.

### On a phone

Below **640px wide** the drawer changes shape, because a 48px rail is an eighth of a phone's screen gone for good:

- **Closed, it is a bar across the top**, `--xeplr-nav-bar-height` tall (52px): the logo and a ☰ menu button on the left, the bell and settings on the right. Settings opens downward from it.
- **Open, it is a sheet over the page** — `min(85vw, 320px)` wide, full height, over a backdrop. Tapping the backdrop closes it, and so does picking a page (otherwise the page you asked for opens hidden under the menu). There is no resize handle.
- With `floatingSettings`, the bell and settings sit on the bar.
- The top bar (no drawer) keeps its logo and controls at their own size and lets the middle scroll.

**The page has to make room, as it does for the rail.** On a desktop the app pads its left edge by the rail's 48px; on a phone it pads its **top** by the bar instead:

```css
.app { padding-left: 48px; }
@media (max-width: 640px) {
  .app { padding-left: 0; padding-top: var(--xeplr-nav-bar-height); }
}
```

Apps made by `@xeplr/cli` (0.3.6 and later) do this in `ui/src/index.css`; an older app needs those lines added. Without them a phone's first 52px of every page sit under the bar.

Nothing changes above 640px.

## Multi-tenancy

```js
import { registerMTs, setActiveScope } from '@xeplr/ui-account'

registerMTs({
  l1: { name: 'companyId',   header: 'x-company-id' },
  l2: { name: 'workspaceId', header: 'x-workspace-id' }
})

setActiveScope('l1', { id: 'acme-co', name: 'Acme Co' })   // every authFetch now sends x-company-id: acme-co
```

Call `registerMTs(slots)` once at boot with **the same shape** passed to `@xeplr/db`'s `registerMTs` on the API. Nothing shares it at runtime, so keep one literal config in your app and import it into both entry points so they cannot drift. Levels `l1`–`l4` are read; headers are lowercased. It only tells `authFetch` which header to send — it validates nothing.

**`perTab: true`** on a level keeps its active value **per browser tab** (`sessionStorage`) instead of per browser (`localStorage`). Use it for a level each page sets for itself, like the project a tab has open (`l2: { name: 'projectId', header: 'x-project-id', perTab: true }`), so two tabs on two projects never send each other's. A new tab starts without it; the other levels are shared as before. `clearActiveScope()` clears both.

| export | what it does |
|---|---|
| `getActiveScope(level)` / `setActiveScope(level, scope)` | the active value per level, in `localStorage` (`xeplr:activeScope:<level>`; `sessionStorage` for a `perTab` level); `authFetch` sends its `id`. `null` removes it. |
| `clearActiveScope(level?)` | one level, or every level when omitted (`logout` does this) |
| `getLastScope(level)` / `setLastScope(level, scope)` | the signed-in user's last value per level (`xeplr:lastScope:<level>`, stored with its owner), **not** cleared by `clearActiveScope` or logout — so an app can offer to resume after signing in. Given back only to the user who set it. |
| `activeScopeOwner()` | the user id the active scope was set by, or `null` |
| `activeTenants(levels)` | the active scope as `{ l1: '<id>', … }` for those levels, or `null` — what `getMe()` sends as `x-verify-tenant` |
| `SCOPE_CHANGED_EVENT` | the `window` event fired when a level's active id changes, `{ detail: { level } }` |
| `getMtConfig()` | a copy of the registered slots |

### Choosing where to work — `useScopeChoice`

The company (and workspace, …) picker's logic, once, for every view of it — the
website's picker page and a phone app's `NativeScopePicker` only draw it:

```jsx
const choice = useScopeChoice({ levels: tenancy.levels })   // [{ key: 'l1', label: 'Company' }, …]
choice.levels   // [{ key, label, noun, enabled, items, error, value, adding, busy }]
choice.choose(i, item)   // active at once; every level under it cleared, and listed again
choice.setAdding(i, 'Acme'); choice.add(i)   // created, put on the list, chosen
choice.finish()          // every level chosen → active, and remembered as this person's last choice
scopeChosen(levels)      // every level has an active choice: the app may show its pages
```

- Each level is listed only once the levels above it are chosen, and asked
  **with them as headers**, so the server answers only that company's
  workspaces. The lists come from the app's `/api/tenants/<level>` (what
  `@xeplr/cli` writes); `createScopeChoice({ levels, list, add })` takes others.
- A remembered choice no longer on its list is dropped; a list of one is chosen
  for the person.
- `createScopeChoice` is the same without React (`subscribe` / `getState`).

### Returning after a gate

`saveReturnTo(location)` records `pathname + search`; `consumeReturnTo()` reads and clears it. `ProtectedRoute` saves before redirecting to login, and the login page's default `onSuccess` navigates to `consumeReturnTo() || '/'`. An app's own gate (a company picker, say) does the same: save before redirecting, consume where the person lands. It is kept in `sessionStorage` — per tab — because it is for "send me back to what I was doing", not a link revived days later.

## On a phone — `@xeplr/ui-account/native`

Signing in on a phone app (React Native / Expo), with this package's own calls —
the same login, ways in (password, a code by email or text), second step,
tokens and refresh as the website.

```jsx
import AsyncStorage from '@react-native-async-storage/async-storage'
import { hydrateStorage, startSession, useSession, NativeSignIn, signOut, authFetch } from '@xeplr/ui-account/native'

await hydrateStorage({ AsyncStorage, prefix: 'rental-desk', web: Platform.OS === 'web' })
startSession({ builtInServer: process.env.EXPO_PUBLIC_SERVER_URL, suggested: 'http://192.168.1.20:19300' })

const { server, signedIn, user, access } = useSession()
<NativeSignIn title="Rental Desk" tagline="Sign in to carry on." onSignedIn={() => router.replace('/')} />
```

- **`hydrateStorage`** gives the package a `localStorage` on a phone: kept in
  memory, written through to AsyncStorage under `<prefix>:`, read back once at
  start. AsyncStorage is **handed in** — this package imports no React Native
  module, so a web app installs nothing for it.
- **`startSession`**: the server is the build's own (`builtInServer`, e.g.
  `EXPO_PUBLIC_SERVER_URL` — then no address is asked) or the one remembered;
  `suggested` is offered when there is none (the developer's Mac).
  `access` (what this person may see — the menu) is read again from
  `/auth/api/me` when the app opens, so a role taken away is gone on the phone
  too.
- **`NativeSignIn`** is drawn with `@xeplr/ui-factory/native`'s parts (an
  optional peer) so it looks like every other screen of the app; what happens
  once signed in is the app's (`onSignedIn`).
- `authFetch` / `authFetchFile` are re-exported for the app's screens
  (`createFactoryApi({ fetch: authFetch, fetchFile: authFetchFile, base: '/api' })`).
- **`NativeScopePicker`** — where the person is working, for an app whose data
  is split by company (`registerMTs` first, as on the web): each level's list,
  the last choice already chosen, a list of one chosen for them, adding a new
  one. A different person signing in on the same phone chooses again.
  `goOnWhenOne`: someone with only one of each to choose never sees it, and
  `onChosen` runs at once. Leave it off when they came back to switch
  (`goOnWhenOne={!router.canGoBack()}`).

`@xeplr/cli` writes a phone app built on this into every new app (`mobile/`).

## Three ways to use it

1. **Ready-made** — `authRoutes()`, or the pages directly: `LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `ResendActivationPage`, `AcceptInvitePage`, `ActivatePage`, `NotActivatedPage`, `ChangePasswordPage`, `ProfilePage`, `UserRolesPage`, `AccessMatrixPage`, `MasterSettingsPage`, `NavPage`. Other props (`onSuccess`, …) go to the controller.
2. **Your own design** — `<LoginPage design={MyLogin} />` or `authRoutes({ login: { design: MyLogin } })`. Your component receives the controller's return value as props, and the page still checks it for the required elements (below).
3. **Hooks and model** — call a `use*Controller` hook in your own component, or use the React-free files (`api.js`, `adminApi.js`, `masterApi.js`, `token.js`, `mt.js`, `activeScope.js`, `returnTo.js`, `menuLabels.js`) alone.

### Controllers

| hook | options | returns |
|---|---|---|
| `useLoginController` | `onSuccess(result)`, `notActivatedPath` | `email, setEmail, password, setPassword, phoneNumber, setPhoneNumber, code, setCode, error, loading, handleSubmit, ways, way, chooseWay, step, resendCode, startOver, secondStep, switchToAuthenticator, trustDevice, setTrustDevice, signInOptions` — see [Other ways in](#other-ways-in-a-code-and-the-second-step) |
| `useSignInSecurityController` | `issuer` | `available, fetching, status, twoFactorOn, phoneUsed, busy, error, setup, setupCode, setSetupCode, startSetup, confirmSetup, cancelSetup, choose, phone, setPhone, phoneCode, setPhoneCode, phoneSent, sendPhoneCode, verifyPhone` |
| `useRegisterController` | `onSuccess` | `form, error, success, loading, handleChange, handleSubmit` |
| `useForgotPasswordController` | — | `email, setEmail, error, success, loading, handleSubmit` |
| `useResetPasswordController` | — | `token, password, setPassword, error, success, loading, handleSubmit` |
| `useActivateController` | — | `token, error, success, loading` |
| `useResendActivationController` | `onSuccess` | `email, setEmail, error, success, loading, handleSubmit` |
| `useAcceptInviteController` | `onSuccess` | `token, invitee, name, setName, password, setPassword, confirmPassword, setConfirmPassword, error, success, checking, loading, handleSubmit` |
| `useChangePasswordController` | `onSuccess`, `loginPath` | `currentPassword, setCurrentPassword, newPassword, setNewPassword, confirmPassword, setConfirmPassword, error, success, loading, handleSubmit` |
| `useProfileController` | `onSuccess` | `form, error, success, loading, fetching, handleChange, handleSubmit` |
| `useUserRolesController` | `workspaces` or `loadWorkspaces`, `workspaceLabel`, `companyLabel` | `users, roles, search, setSearch, loading, error, saving, handleToggle, handleActivate, handleResetTwoFactor, isAssigned, reload, newRoleName, setNewRoleName, creatingRole, createRole, workspaces, workspaceLabel, member, setMemberField, toggleMemberPick, submitMember, addingMember, memberError, memberNotice, placesOpenFor, togglePlaces, places, removePlace` |
| `useAccessMatrixController` | `workspaces` or `loadWorkspaces`, `urlKey` | `roles, modules, uncategorized, uncategorizedCount, uncatSubTab, setUncatSubTab, activeView, setActiveView, search, setSearch, loading, error, handleStateChange, handleModuleToggle, handleItemToggle, isItemAssigned, isModuleSaving, isItemSaving, reload, appliesTo, setAppliesTo, scopeId, setScopeId, workspaces, users, statesSupported` |
| `useMasterSettingsController` | `urlKey` | `tabs, activeTab, setActiveTab, currentTab, items, groupNames, search, setSearch, loading, error, saving, editingItem, editForm, startAdd, startEdit, cancelEdit, updateField, handleSave, handleDelete, reload, isSuperAdmin, handleScopeToggle, isScopeSaving` |
| `useNavController` | `drawerItems, drawerGroups, settingsOverrides, notifications` | `user, accountItems, notifications, logout, accountOpen, toggleAccount, closeAccount, accountRef, drawerOpen, toggleDrawer, closeDrawer, drawerItems, drawerGroups, drawerSectionsOpen, toggleDrawerSection, drawerWidth, drawerResizing, startDrawerResize, resetDrawerWidth, nudgeDrawerWidth, drawerWidthBounds` |

- Login stores the tokens and calls `AccessProvider`'s `onLogin` when a provider is present. A login refused as not activated (`403`, `code: 'NOT_ACTIVATED'`; the older server's sentence is still recognised) navigates to `notActivatedPath` (default `/auth/not-activated`). Supplying `onSuccess` replaces the default navigation entirely.
- **People in a client — Add a person, Where they work** (User roles; `@xeplr/auth` 1.13 `/admin/members`). **Add a person** takes an email (and a name for someone new), the roles, and — when the host passes its workspaces — the plants (branches…) to add them to: none ticked, the roles are held in the whole client; ticked, they are a member of each and hold the roles there. Someone with no account is **invited** (an email to set a password); someone with one is only added. **Where they work** under each person lists the client and each workspace with the roles held there, with **Remove** (that workspace) and **Remove from client** (the client and every workspace of it; asks first). Workspaces are the host's, as for the Access Matrix: `authRoutes({ userRoles: { props: { loadWorkspaces, workspaceLabel: 'Plant', companyLabel: 'Company' } } })`, or `workspaces`; `companyLabel` is what the whole is called on these screens ("the whole company", "Remove from company"; default "client"); without them, people are added to the whole client only. Refusals are said in plain words: only the Super Admin may add to a workspace when the app does not check which client it belongs to (`WORKSPACE_UNCHECKED`), a switched-off account (`DEACTIVATED`), email not set up (503). Model: `membersModel.js` (`memberBody`, `memberErrorWords`, `membershipRows`, …); calls `addMember`, `getMemberships`, `removeMembership` in `adminApi.js`. Below 640px: 16px inputs, 44px buttons and ticks.
- User roles shows each person's second step (**Two-step: app / email / text**) with a **Reset two-step** button (`handleResetTwoFactor(userId)`, asks first) — for someone who lost their phone.
- Register replaces the form with "Check your email" and a link to resend. Not-activated and a failed activation link both offer **Send the link again** (`/auth/resend-activation`).
- Accept invite reads `?token=`, shows who the invite is for (`invite-preview`), then sets name and password (`invite-accept`), which activates the account.
- Change password signs the person out afterwards and goes to `loginPath` (default `/auth/login`) — the server ends every session, this one included. With `onSuccess`, navigation is yours.
- User roles shows **Invited** on people who have not accepted their invite yet (they activate by accepting it), and **Not activated** on accounts waiting for activation, with an **Activate** button (`handleActivate(userId)`) for when the mail never arrived. The server also grants the app's sign-up roles, so the list reloads.
- Register, profile: `handleChange` reads `e.target.name`, so inputs need `name="email"` etc. `form` is `{ name, email, phoneNumber, password }` / `{ name, email, phoneNumber }`.
- Reset and activate read `?token=` (activate also passes `?workflowKey=` back to the server) and activate runs on mount.
- The access matrix groups items whose group is `module:action` (e.g. `account:view`) under Modules; the rest are Uncategorized. The Super Admin role is left out of its columns.
- **Super Admin only APIs.** On Master Settings → APIs, a Super Admin sees a "Super Admin only" switch per API (`handleScopeToggle`). Nobody else sees the column. An API pinned by a migration shows ticked and cannot be switched off, and a Super Admin only API cannot be renamed or deleted there. `isSuperAdmin` comes from `AccessProvider`'s `hasRole`.
- **Admin view tabs.** User Roles, Access Matrix and Master Settings each show a tab bar across the top (`AdminTabs`), so the three are one click apart. The pages and their paths are one list, `ADMIN_PAGES` (`adminPaths.js`), which the routes use too.
- **Adding a role.** The User Roles page has a New role field (`createRole`). The role appears as a column there and in the Access Matrix straight away. Only the Super Admin can add one: for anyone else the field is disabled and says so (`addRoleLock`).
- **A company's admin works in their company** (with `@xeplr/auth` 1.11.3+, which reads the app's company header on its own routes). Everything they can't change is shown greyed, with the reason as its tooltip, instead of a click that fails. The rules live in one model, `src/adminReach.js`, and match the server's:
  - **User Roles:** the company's members. A role the Super Admin gave for the whole install is locked (`cellLock`). Any other role, shared or the company's own, can be given and taken back in the company.
  - **Access Matrix:** a shared role's column (Viewer, Creator…: `mtId1 '*'`) and system roles are locked, marked "· shared", with a line explaining why (`roleLock`, `sharedNote`). The company's own roles can be changed.
  - **Master Settings** (the catalog, every company's) is not in their tabs (`adminPages`).
  - **A custom design** gets these as props from the controllers: `adminPages`, `cellLock(user, role)`, `addRoleLock`, `roleLock(role)`, `sharedNote`. Pass `adminPages` to `<AdminTabs pages={…} />`.
- **Access states.** Each Modules cell is three-way, not a checkbox: **Enabled** (shown and usable), **Disabled** (shown, greyed out, not usable) or **Hidden** (not shown). A role only partly granted shows **Mixed**. `handleStateChange(module, action, roleId, state)` saves a change; `handleModuleToggle` still works for designs written before.
- **Applies to: Roles, Workspace or User.** Roles are the defaults. A workspace or a user can override them per module and action, and an override may be **Inherit** (no override). Workspaces belong to the host product, not the auth service, so the host passes them: `authRoutes({ accessMatrix: { props: { loadWorkspaces } } })`, or `workspaces` directly.
- **Server support.** On roles, all three work: Enabled and Hidden are the role mapping (`module-role`), Disabled is the mapping row's state (`module-state`, `@xeplr/auth` 0013). Workspace and user overrides are not stored yet: the server answers `SCOPE_NOT_SUPPORTED`, and the matrix says so and refuses to save them rather than pretending they were saved.
- `MASTER_TYPES` is `['roles', 'apis', 'pages', 'elements', 'menus']`.

### Other ways in: a code, and the second step

What the sign-in page offers is the server's: it asks `GET /auth/api/sign-in-options` (`@xeplr/auth` 1.6: `AUTH_LOGIN_METHODS`, `AUTH_2FA`, `AUTH_2FA_METHODS`, `AUTH_2FA_TRUST_DAYS`). An older server answers nothing there, and the page is email and password, as before.

**The ways in.** When the server offers more than the password, a switch over the form offers them:
- **Password** — email and password.
- **Email code** — `#xeplr-email`, then "Send me a code", then `#xeplr-code`.
- **Mobile** — `#xeplr-phone`, the number verified on the account, then the code.

The way chosen is in the URL (`?with=email`, `?with=mobile`), so a refresh comes back to it. "Send a new code" and "Change email/number" are under the code.

**The second step.** When the server answers `{ secondStep }` instead of tokens, the same form asks for the code (`step === 'second'`):
- "Enter the 6-digit code from your authenticator app", or "We emailed / texted a code to a•••@…".
- **Email me a code instead** is always offered (the server always allows it). **Use my authenticator app** and **Text me a code instead** appear when those are set up.
- **Don't ask again on this device for N days** appears when the server allows it. The device keeps the server's `trustToken` in `localStorage` (`xeplrTrustToken`), sends it with each sign-in, and keeps it after sign-out, because it belongs to the device, not the session.
- A half-done second step does **not** survive a refresh: its ticket is a credential and is kept in memory only, so the sign-in starts again.

**Sign-in security on the profile page.** `ProfilePage` shows a second card under the profile (`SignInSecurityPage`, design `SignInSecuritySample`) when the server offers a second step or mobile sign-in:
- **Two-step sign-in:** choose Off (only when optional), Authenticator app, A code by email, or A code by text message. Methods not ready yet are greyed, with the reason.
- **Set up an authenticator app:** a QR code, drawn from `qrMatrix(otpauthUrl)` as SVG cells, the key grouped by fours for typing, and the first code to confirm it. "Set up the app again (new phone)" replaces it.
- **Mobile number:** send a code, then verify. A verified number is the one that signs in, and it belongs to one account only.

Props: `security={MyDesign}` re-skins the card, and `security={false}` leaves it out. `issuer` is the name the authenticator app lists the account under, the page's `<title>` when not given:

```jsx
authRoutes({ profile: { props: { issuer: 'GharArt CRM' } } })
```

**Turn `AUTH_2FA` on in `@xeplr/auth` only with this version (1.6) or newer.** An older sign-in page does not understand `{ secondStep }`.

### Signing in with Google

When the server offers Google (`@xeplr/auth` 1.13: `AUTH_LOGIN_METHODS` has `google`, with `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`), the sign-in page's first step shows **Continue with Google** under the form (`#xeplr-google`, the `GoogleButton` design part). Nothing to configure here.

1. The button (`signInWithGoogle`) asks auth for Google's address and sends the browser there. Where to land afterwards (`returnTo`) is in `sessionStorage`, so it survives the trip.
2. Google sends the person back to **`/auth/google`** (`GoogleSignInPage`, in `authRoutes()`). The page hands the code and state to auth **once** — React's double effect and a refresh do not resend it — and takes them off the address bar.
3. Tokens → signed in, on to where they were going. A second step → asked on that page, with the sign-in form's own second step. A refusal → its reason (e.g. Google has not verified the email; an account whose email was changed and not proven since) and **Back to sign in**. Cancelled at Google → said so.

`GoogleSignInPage` takes `design` like every page; the design gets the sign-in controller's props plus `googleStatus` (`working`, `second`, `failed`, `cancelled`, `nothing`, `done`) and `signInPath`. `useGoogleSignInController` is the controller.

**Ways you sign in, on the profile.** `ProfilePage` shows a card (`SignInWaysPage`, design `SignInWaysSample`, controller `useSignInWaysController`) when the server offers Google or the account has no password:
- **Password:** set ✓, or — for an account that came by Google — a form to set a first one (`#xeplr-ways-new-password`, `#xeplr-ways-confirm-password`); no old password is asked.
- **Google:** linked to which Gmail, with **Unlink**. The server refuses to unlink the only way in; the message says to set a password first.

`ways={MyDesign}` re-skins the card, `ways={false}` leaves it out.

**A custom sign-in design** must draw `#xeplr-google` in the first step when `googleOn` is true, calling `signInWithGoogle` — the design check warns otherwise (`LOGIN_GOOGLE_RULE`, applied only while Google is offered). `GoogleButton` from the designs is the ready-made one.

**Turn `google` on in `@xeplr/auth` only with this version or newer.** An older app has no `/auth/google` page, so Google would send people to a page that does not exist.

**Not on phones yet.** `NativeSignIn` does not offer Google: Google sends people back to a web address, and a phone app needs its own return (a deep link) and Google client. Planned separately.

### Company single sign-on

A company's own system (an HR system, an intranet) adds its people and signs them in with a key that belongs to the company (`@xeplr/auth` 1.16: README → Company SSO). Two pages here:

**`/auth/sso` — the sign-in.** The company's system asks auth for a one-time ticket and sends the browser to `/auth/sso?ticket=…` (`SsoSignInPage`, in `authRoutes()`). The page hands the ticket to auth **once** (React's double effect and a refresh do not resend it) and takes it off the address bar. Tokens → signed in, and the company (and workspace, when the company's system named one) the ticket was made for is opened (`openLanding`): the person lands there, not in whatever the browser last had open. A workspace already open in that same company stays open; another company's is closed. A second step → asked on that page. A refusal → its reason (expired or used, switched off) and **Sign in another way**. The design gets the sign-in controller's props plus `ssoStatus` (`working`, `second`, `failed`, `nothing`, `done`) and `signInPath`; the controller is `useSsoSignInController`.

**`/auth/admin/sso` — Single sign-on** (`SsoAdminPage`, an Admin tab; controller `useSsoAdminController`, design `SsoAdminSample`):
- **The company's admin**, in the open company: whether SSO is on; its keys — **Make a key** (the key is shown **once**, with Copy), **Revoke**; at most two live; and the recent calls made with them, in words ("Register a person", "Refused (SSO_OFF) — 403").
- **The Super Admin**, above that: every company with its **on/off** switch and **its own code** — a dropdown of the company code loaded on the server (`sso.provider` names), or none. A linked name not loaded is marked: its calls are refused.

Props: `listCompanies` — `() → Promise<[{ id, name, code?, createdBy? }]>`, the app's companies for the Super Admin's list (names repeat: `code` and `createdBy` show under each name — `companyDetail()`) (without it: the open company and the companies auth already holds); `companyLabel` (default `'Company'`). Pass them through `authRoutes({ ssoAdmin: { props: { listCompanies } } })`.

**Turn SSO on in `@xeplr/auth` only with this version or newer.** An older app has no `/auth/sso` page, so a company's sign-in would land on a page that does not exist.

### Where you are lives in the URL

The admin pages are routes of their own, so the tab you are on and the row you are editing are places: they are read from and written to the URL's query, and a refresh or a shared link lands on the same screen.

| page | key (default) | holds | history |
|---|---|---|---|
| Master Settings | `tab` | `roles` (absent), `apis`, `pages`, `elements`, `menus` | switching replaces the entry |
| Master Settings | `item` | the id of the row being edited, or `__new__` for the add row | opening or closing adds one, so Back closes the editor |
| Access Matrix | `view` | `modules` (absent) or `uncategorized` | replaces |
| Access Matrix | `uncat` | the Uncategorized sub-tab: `apis` (absent), `pages`, `elements`, `menus` | replaces |
| Access Matrix | `appliesTo` | who the module switches apply to: `role` (absent), `workspace`, `user` | replaces |
| Access Matrix | `scope` | the chosen workspace or user id (cleared when `appliesTo` changes) | replaces |

- **`urlKey` changes the keys.** Pass a prefix when the page shares its URL with keys of your own: `urlKey: 'ms'` → `msTab`, `msItem`; `urlKey: 'am'` → `amView`, `amUncat`. `urlKey: false` keeps everything in memory, as before. Pages take it as a prop (`<MasterSettingsPage urlKey="ms" />`, `authRoutes({ masterSettings: { props: { urlKey: 'ms' } } })`); the controllers as an option.
- **Ids, not rows.** `item` is resolved against the tab's rows once they have loaded, so `editingItem` stays `null` until then, and a row that is gone opens nothing. The form being typed is not in the URL; reopening a row starts from its saved values.
- **Values from the URL are checked.** An unknown tab, view or sub-tab falls back to the default, so an edited link never reaches the API as a type.
- The keys and checks are pure functions in `adminUrlState.js` (`adminUrlKey`, `oneOf`, `findItem`, `blankForm`, `itemForm`).

### Design validation

Each page (except activate and not-activated) checks its rendered design three seconds after mounting and, outside production, `console.warn`s what is missing. `useDesignValidator(name, rules)` does the check for your own components.

| rules | required |
|---|---|
| `LOGIN_RULES` | one of `#xeplr-email`, `#xeplr-phone`, `#xeplr-code` (whichever the step shows), `button[type="submit"]` |
| `REGISTER_RULES` | `#xeplr-name`, `#xeplr-email`, `#xeplr-password`, submit |
| `FORGOT_PASSWORD_RULES` | `#xeplr-email`, submit |
| `RESET_PASSWORD_RULES` | `#xeplr-password`, submit |
| `RESEND_ACTIVATION_RULES` | `#xeplr-email`, submit |
| `ACCEPT_INVITE_RULES` | `#xeplr-password`, `#xeplr-confirm-password`, submit |
| `CHANGE_PASSWORD_RULES` | `#xeplr-current-password`, `#xeplr-new-password`, `#xeplr-confirm-password`, submit |
| `PROFILE_RULES` | `#xeplr-profile-name`, `#xeplr-profile-email`, submit |
| `SECURITY_RULES` | `#xeplr-security` (the root, present even when the server offers nothing to show) |
| `LOGIN_GOOGLE_RULE` | `#xeplr-google` — added by `LoginPage` only while the server offers Google and the first step shows (a rule's `when()`, asked at check time) |
| `GOOGLE_SIGN_IN_RULES` | `#xeplr-google-signin` (the root of the page Google sends people back to) |
| `SSO_SIGN_IN_RULES` | `#xeplr-sso-signin` (the root of the page a company's system sends people to) |
| `SSO_ADMIN_RULES` | `#xeplr-sso-admin`, `#xeplr-sso-key-name`, `#xeplr-sso-make-key` |
| `SIGN_IN_WAYS_RULES` | `#xeplr-sign-in-ways` (the root, present even when there is nothing to show) |
| `USER_ROLES_MATRIX_RULES` | `#xeplr-admin-user-search`, `[role="grid"]`, `#xeplr-admin-new-role` |
| `ACCESS_MATRIX_RULES` | `#xeplr-admin-access-search`, `[role="tablist"]`, `#xeplr-admin-access-scope` (the Applies-to radiogroup) |
| `MASTER_SETTINGS_RULES` | `#xeplr-admin-master-search`, `[role="tablist"]` |
| `NAV_RULES` | `[aria-haspopup="menu"]` |

### Login designs

The login page comes in five built-in designs. Each fills the whole screen with the theme's colours, so it never shows as a dark box on the browser's white page — the theme variables live on the `ThemeProvider` wrapper, not on `body`, so a design that styles only a card leaves everything around it unstyled.

| `design` | Export | Look |
|---|---|---|
| `1` (default) | `LoginDesign1` | Card — a raised card on a soft dotted page |
| `2` | `LoginDesign2` | Split — a brand panel on the left, the form on the right (panel on top on phones) |
| `3` | `LoginDesign3` | Minimal — no card, a large heading and underlined fields |
| `4` | `LoginDesign4` | Glow — a frosted card over soft light in the accent colour |
| `5` | `LoginDesign5` | App bar — a product header, the form, a footer |

Pick one by number, or pass the component — both work in `authRoutes` and on `LoginPage`. `brand` is optional and only changes what the design shows:

```jsx
authRoutes({ login: { design: 3, props: { brand: { name: 'Acme', tagline: 'Reports your team can trust.', logo: '/logo.svg' } } } })
<LoginPage design={LoginDesign2} brand={{ name: 'Acme' }} />
```

Without a `logo`, the designs show the first letter of `name` as a mark. An unknown number warns and shows design 1. All five share one form, `LoginForm`, so they all pass `LOGIN_RULES`. It has `#xeplr-email`, `#xeplr-password` with a show/hide button, the submit button, and the forgot-password and register links. It also draws the [other ways in and the second step](#other-ways-in-a-code-and-the-second-step). Styles are namespaced `.xeplr-login-*`.

### Designs

`LoginDesign1`–`LoginDesign5` (above), `LoginSample` (the old plain login box with the shared form, no longer the default), `SignInSecuritySample`, `RegisterSample`, `ForgotPasswordSample`, `ResetPasswordSample`, `ResendActivationSample`, `AcceptInviteSample`, `ActivateSample`, `NotActivatedSample`, `ChangePasswordSample`, `ProfileSample`, `UserRolesMatrixSample`, `AccessMatrixSample`, `MasterSettingsSample`, `NavTopSample`, `NavDrawer`, `NavFloatingSettings`, `AccountMenu`, `NotificationsBell` — the defaults, exported as a reference or starting point. Styles are namespaced `.xeplr-auth-*`, `.xeplr-admin-*` and `.xeplr-nav-*`.

## API

Unauthenticated calls go straight to `fetch`; the rest use `authFetch`. All resolve to the parsed body and throw the same `Error` shape.

| function | request |
|---|---|
| `registerUser({ email, password, name, phoneNumber })` | `POST /auth/api/register` |
| `loginUser({ email, password, trustToken? })` | `POST /auth/api/login` → `{ accessToken, refreshToken, user, access }`, or `{ secondStep }` (does not store them — the login controller does) |
| `getSignInOptions()` | `GET /auth/api/sign-in-options` → `{ methods, twoFactor, twoFactorMethods, trustDays }` |
| `requestSignInCode({ email \| phoneNumber })` | `POST /auth/api/login/code` — the same answer whether or not an account matched |
| `verifySignInCode({ email \| phoneNumber, code, trustToken? })` | `POST /auth/api/login/code/verify` → tokens or `{ secondStep }` |
| `sendSecondStepCode({ ticket, method })` | `POST /auth/api/login/second-step/send` → `{ sent, method, sentTo }` |
| `verifySecondStep({ ticket, method, code, trustDevice })` | `POST /auth/api/login/second-step/verify` → tokens (+ `trustToken`) |
| `startGoogleSignIn()` | `GET /auth/api/login/google/start` → `{ url }` (Google's page) |
| `finishGoogleSignIn({ code, state, trustToken? })` | `POST /auth/api/login/google` → tokens or `{ secondStep }` |
| `redeemSsoTicket({ ticket, trustToken? })` | `POST /auth/api/sso/redeem` → tokens or `{ secondStep }`, with `{ company, landing }` |
| `getSsoKeys()`, `makeSsoKey(name)`, `revokeSsoKey(id)`, `getSsoCalls(limit?)` | `/auth/api/admin/sso/keys`, `/calls` — the open company's (`ssoAdmin.js`) |
| `getSsoCompanies()`, `setSsoCompany(companyId, { enabled?, provider? })` | `/auth/api/admin/sso/companies` — the Super Admin's |
| `openLanding({ company, landing })` | makes the ticket's company and workspace the active scope (only levels registered with `registerMTs`) |
| `getSignInWays()`, `setFirstPassword({ newPassword })`, `unlinkSignInWay('google')` | `/auth/api/sign-in-ways`, `/set-password`, `DELETE /sign-in-ways/:provider` (auth) — my ways in |
| `getTwoFactor()`, `startAuthenticator({ issuer })`, `confirmAuthenticator({ code })`, `chooseTwoFactorMethod({ method })` | `/auth/api/two-factor…` (auth) — my second step |
| `requestPhoneCode({ phoneNumber })`, `verifyPhoneCode({ code })` | `/auth/api/request-phone-otp`, `/verify-phone-otp` (auth) |
| `qrMatrix(text)`, `groupSecret(secret)` | a QR code as rows of dark/light cells; a key in fours — pure, no React |
| `activateAccount(token, workflowKey?)` | `GET /auth/api/activate?token=…` |
| `resendActivation({ email })` | `POST /auth/api/resend-activation` — the same answer for any address |
| `previewInvite(token)` | `GET /auth/api/invite-preview?token=…` → `{ email, name }` |
| `acceptInvite({ token, name, password })` | `POST /auth/api/invite-accept` |
| `forgotPassword({ email })` | `POST /auth/api/forgot-password` |
| `resetPassword({ token, newPassword })` | `POST /auth/api/reset-password` |
| `changePassword({ currentPassword, newPassword })` | `POST /auth/api/change-password` (auth) |
| `getMe()` | `GET /auth/api/me` → `{ user, access }` (auth), asked for the open company/workspace — see [Access follows the open company](#access-follows-the-open-company) |
| `getProfile()` / `updateProfile(fields)` | `GET` / `PUT /auth/api/profile` (auth) |
| `uploadAvatar(file)` | `POST /auth/api/profile/avatar`, multipart. Sends the token only — no scope headers, no refresh retry. |
| `logoutUser()` | clears stored auth and active scope, then `POST /auth/api/logout` without waiting |

Admin (auth):

| function | request |
|---|---|
| `getUsers()`, `getRoles()`, `getAccessItems()` | `GET /auth/api/admin/users`, `/roles`, `/access-items` |
| `activateUser(userId)` | `POST /auth/api/admin/users/:id/activate` |
| `resetUserTwoFactor(userId)` | `POST /auth/api/admin/users/:id/two-factor/reset` — clears their second step; trusted devices ask again |
| `toggleUserRole({ userId, roleId, assign })` | `POST /auth/api/admin/user-role` |
| `toggleAccessRole({ type, itemId, roleId, assign })` | `POST /auth/api/admin/access-role` |
| `toggleModuleRole({ module, action, roleId, assign })` | `POST /auth/api/admin/module-role` |
| `getModuleStates({ scope, scopeId })` | `GET /auth/api/admin/module-states?scope=role\|workspace\|user&scopeId=…` → `[{ module, action, roleId?, state }]`. `role` only so far; other scopes answer `400 SCOPE_NOT_SUPPORTED` |
| `setModuleState({ scope, scopeId, module, action, roleId, state })` | `POST /auth/api/admin/module-state`. `state` is `disabled`, or `enabled` / `null` to clear (hidden is removing the mapping, through `module-role`). `role` only so far |
| `setApiScope(id, scope)` | `POST /auth/api/admin/master/apis/scope`. Super Admin only; `scope` is `system` or `company` |
| `getMasterItems(type)`, `saveMasterItem(type, data)`, `deleteMasterItem(type, id)` | `GET` / `POST /auth/api/admin/master/<type>`, `POST …/<type>/delete` |
| `listMenuItems`, `saveMenuItems`, `addMenuItem`, `removeMenuItem` | see [Changing the menu](#changing-the-menu) |

Token storage (`localStorage` keys `accessToken`, `refreshToken`, `user`; `AccessProvider` adds `access`): `getToken`, `setToken`, `getRefreshToken`, `setRefreshToken`, `getUser`, `setUser`, `clearAuth`, `isAuthenticated`; `getTrustToken` / `setTrustToken` (`xeplrTrustToken`, "trust this device" — `clearAuth` leaves it).

## Files

```
src/
  index.js                 ─ every export
  api.js                   ─ configure, authFetch, the auth calls
  adminApi.js, masterApi.js ─ RBAC and master-data calls, menu items
  token.js                 ─ token and user storage, the trusted-device token
  qrCode.js                ─ qrMatrix (QR code cells, via qrcode-generator), groupSecret
  mt.js, activeScope.js    ─ multi-tenant levels and the scope per level
  returnTo.js              ─ where to go after a gate
  push.js                  ─ push notifications on this device: support, state, on / off, sign-out
  menuLabels.js            ─ labelMenuItems
  adminPaths.js            ─ ADMIN_PAGES: the admin pages, their labels and paths
  accessStates.js          ─ enabled / disabled / hidden / inherit: cell states and what a change sends
  adminUrlState.js         ─ the admin pages' URL keys (tab, item, view, uncat) and checks on values read back
  AccessContext.jsx        ─ AccessProvider, useAccess, useAccessStrict
  ProtectedRoute.jsx, AccessGuard.jsx
  ThemeContext.jsx         ─ ThemeProvider, useTheme, BUILT_IN_THEMES, themeLabel
  use*Controller.js        ─ one controller per screen, and useNavController
  validateDesign.js        ─ useDesignValidator and the *_RULES
  pages.jsx                ─ controller + design, per screen; NavPage
  authRoutes.jsx           ─ authRoutes, authPath
  designs/                 ─ the *Sample designs, LoginDesigns.jsx + LoginForm.jsx + login.css, nav parts (PushToggle too), theme.css, auth.css, admin.css, nav.css
sw/xeplr-push-sw.js        ─ the push service worker, served at the app's root
vite.js                    ─ xeplrPushWorker(): the Vite plugin that serves and builds it
dev/                       ─ the stand-in app for `npm run dev` and the phone check (not published)
```

## Tests

```sh
npm test        # node --test test/*.test.js
```

```sh
npx playwright install chromium-headless-shell   # once
npm run test:phone
```

`test/companySso.test.js` checks what the SSO calls send (a local recorder standing in for `@xeplr/auth`): redeem carries no token, the admin calls carry it and the open company; where a sign-in lands (`openLanding`); the admin page's words; and that the designs carry their rules' ids and `/auth/sso` is a public route. The flows run against `@xeplr/auth` in its own `companySso.test.js`.

`test/googleSignIn.test.js` checks what the Google calls send (a local recorder standing in for `@xeplr/auth`): the start and the return carry no token, the ways-in calls do, and `/auth/google` is in the route table. The flow itself is tested in `@xeplr/auth` (`googleSignIn.test.js`), and was run end to end in a browser (the real auth routes on Postgres and Redis, these pages through Vite, Google's page and endpoints stood in) before 1.11.

`test/phone.check.js` opens the nav's dev app (`dev/`, also `npm run dev` on http://localhost:19008) in a real browser at 360, 390 and 430px wide, signed in from `localStorage` with `/auth/api/me` answered in the browser the way `@xeplr/auth` would. It checks that the closed drawer is a bar across the top with the page starting below it; that menu, bell and settings are 44px targets on screen; that settings opens downward on screen; that the open menu is a sheet over a backdrop; that picking a page goes there **and** closes the menu, and tapping beside it closes it; and that the page never scrolls sideways. At 1280px it checks the rail is still 48px down the left. It needs a browser and starts a dev server, so it is not part of `npm test`; run it before releasing a change to how the nav is drawn.

## License

MIT
