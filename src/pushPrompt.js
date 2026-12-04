// "GET ALERTS ON THIS DEVICE?" — the model of the prompt NavPage shows when
// the app asks for it (`push.prompt`): no React.
//
// Notifications are switched on per device, by the person, with a tap — a
// browser never lets an app do it for them — so most people never find the
// switch in the settings menu. The prompt asks once, on a device that can be
// switched on and is not:
//
//   off       "Turn on" — the same as the settings menu's switch
//   install   an iPhone in a Safari tab: how to add the app to the Home Screen
//             first (only from there can it get notifications)
//
// Never for on, blocked (a tap cannot undo it: the settings menu's hint says
// how), unsupported or unavailable. "Not now" (or "Got it") is remembered on
// the device, and it asks again only after `againDays` (default 30).

var STORE_KEY = 'xeplr-push-prompt';
export var PROMPT_AGAIN_DAYS = 30;
var DAY = 24 * 3600 * 1000;

/**
 * What to show, if anything.
 * @param {string} state        usePushController's state
 * @param {number|null} dismissedAt  when this device said "Not now" (ms), or null
 * @param {number} now          ms
 * @param {number} [againDays]
 * @returns {'enable'|'install'|null}
 */
export function promptFor(state, dismissedAt, now, againDays) {
  var days = againDays == null ? PROMPT_AGAIN_DAYS : againDays;
  if (dismissedAt && now - dismissedAt < days * DAY) return null;
  if (state === 'off') return 'enable';
  if (state === 'install') return 'install';
  return null;
}

/** When this device last said "Not now", or null. `storage` is for tests. */
export function promptDismissedAt(storage) {
  try {
    var s = storage || window.localStorage;
    var v = Number(s.getItem(STORE_KEY));
    return v > 0 ? v : null;
  } catch (e) { return null; }
}

/** "Not now": remembered on this device. */
export function dismissPrompt(now, storage) {
  try { (storage || window.localStorage).setItem(STORE_KEY, String(now)); } catch (e) { /* storage blocked: it asks next time */ }
}
