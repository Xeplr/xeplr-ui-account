import { memo } from 'react';

// "Theme" in the settings menu: one swatch per theme. Each swatch carries its
// own `xeplr-theme-<name>` class, so it is painted with THAT theme's colours
// (page, panel, accent) while its label stays in the current theme. Props only:
// `themeChoice` = { current, choices: [{ name, label }], pick(name) }.
function ThemePicker({ themeChoice }) {
  var current = themeChoice.current;
  return (
    <div className="xeplr-nav-theme" role="group" aria-label="Theme">
      <div className="xeplr-nav-theme-title">Theme</div>
      <div className="xeplr-nav-theme-grid">
        {themeChoice.choices.map(function(choice) {
          var on = choice.name === current;
          return (
            <button
              key={choice.name}
              type="button"
              role="menuitemradio"
              aria-checked={on}
              className={'xeplr-nav-theme-option' + (on ? ' xeplr-nav-theme-option-on' : '')}
              onClick={function() { themeChoice.pick(choice.name); }}
            >
              <span className={'xeplr-nav-theme-swatch xeplr-theme-' + choice.name} aria-hidden="true">
                <span className="xeplr-nav-theme-swatch-panel" />
                <span className="xeplr-nav-theme-swatch-accent" />
              </span>
              <span className="xeplr-nav-theme-name">{choice.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default memo(ThemePicker);
