import { memo, useState } from 'react';
import { usePushController } from '../usePushController.js';
import { promptFor, promptDismissedAt, dismissPrompt } from '../pushPrompt.js';

// "Get alerts on this device?" — a card at the foot of the page, shown by
// NavPage when the app's `push` has `prompt` (pushPrompt.js says when).
// Turn on is the settings menu's switch; Not now asks again only much later.
var DEFAULT_TEXT = 'Get notified on this device, even when the app is closed.';
var INSTALL_TEXT = 'To get notifications on this iPhone, tap Share, then Add to Home Screen, and open the app from there.';

function PushPrompt({ push }) {
  var c = usePushController(push || null);
  var [gone, setGone] = useState(false);
  var prompt = push && push.prompt ? push.prompt : null;
  var settings = prompt && typeof prompt === 'object' ? prompt : {};
  var shows = !gone && prompt ? promptFor(c.state, promptDismissedAt(), Date.now(), settings.againDays) : null;
  if (!shows) return null;
  var later = function() { dismissPrompt(Date.now()); setGone(true); };
  return (
    <div className="xeplr-push-prompt" role="dialog" aria-labelledby="xeplr-push-prompt-title">
      <div className="xeplr-push-prompt-text">
        <strong id="xeplr-push-prompt-title">{settings.title || 'Turn on notifications?'}</strong>
        <span>{shows === 'install' ? INSTALL_TEXT : (settings.text || DEFAULT_TEXT)}</span>
        {c.error && <span className="xeplr-push-prompt-error" role="alert">{c.error}</span>}
      </div>
      <div className="xeplr-push-prompt-actions">
        {shows === 'enable' ? (
          <>
            <button type="button" className="xeplr-push-prompt-later" onClick={later} disabled={c.busy}>Not now</button>
            <button type="button" className="xeplr-push-prompt-on" onClick={c.toggle} disabled={c.busy}>{c.busy ? 'Turning on…' : 'Turn on'}</button>
          </>
        ) : (
          <button type="button" className="xeplr-push-prompt-on" onClick={later}>Got it</button>
        )}
      </div>
    </div>
  );
}

export default memo(PushPrompt);
