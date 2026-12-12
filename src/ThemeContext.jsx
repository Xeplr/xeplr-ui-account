import { createContext, useContext, useState, useCallback, useEffect } from 'react';

var STORAGE_KEY = 'xeplr-theme';
var DEFAULT_THEME = 'dark';
var BUILT_IN_THEMES = ['dark', 'medium', 'forest', 'ocean', 'light', 'bright', 'sand', 'slate'];

// What the settings menu calls each theme. A host's own theme (a
// `.xeplr-theme-<name>` class in its CSS) is shown by its name, capitalised.
var THEME_LABELS = {
  dark: 'Dark', medium: 'Medium', forest: 'Forest', ocean: 'Ocean',
  light: 'Light', bright: 'Bright', sand: 'Sand', slate: 'Slate'
};

export function themeLabel(name) {
  if (THEME_LABELS[name]) return THEME_LABELS[name];
  var text = String(name || '');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

var ThemeContext = createContext(null);

/**
 * ThemeProvider — wraps your app to provide theme state.
 *
 * Props:
 *   theme       — initial theme name (default: 'dark', or last saved)
 *   persist     — save to localStorage (default: true)
 *   themes      — the themes a person may pick in the settings menu
 *                 (default: BUILT_IN_THEMES; add your own names here)
 *   children    — React children
 *
 * The provider applies a `xeplr-theme-{name}` class to a wrapper div.
 * Any xeplr-ui component inside will pick up the theme via CSS variables.
 *
 * Usage:
 *   <ThemeProvider theme="dark">
 *     <App />
 *   </ThemeProvider>
 *
 * Custom themes:
 *   1. Define `.xeplr-theme-corporate { --xeplr-bg-primary: ...; }` in your CSS
 *   2. Use <ThemeProvider theme="corporate">
 */
export function ThemeProvider({ theme: initialTheme, persist = true, themes, children }) {
  var [theme, setThemeState] = useState(function() {
    if (persist) {
      try {
        var saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return saved;
      } catch (e) {}
    }
    return initialTheme || DEFAULT_THEME;
  });

  var setTheme = useCallback(function(newTheme) {
    setThemeState(newTheme);
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, newTheme); } catch (e) {}
    }
  }, [persist]);

  var value = {
    theme: theme,
    setTheme: setTheme,
    themes: themes || BUILT_IN_THEMES,
    className: 'xeplr-theme-' + theme,
  };

  return (
    <ThemeContext.Provider value={value}>
      <div className={'xeplr-theme-' + theme}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

/**
 * useTheme — access current theme and setter.
 *
 * Returns null if no ThemeProvider is wrapping the app.
 * Use useThemeStrict() if you want it to throw.
 *
 * Returns: { theme, setTheme, themes, className }
 */
export function useTheme() {
  return useContext(ThemeContext);
}

/**
 * useThemeStrict — throws if no ThemeProvider found.
 */
export function useThemeStrict() {
  var ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('[xeplr] useThemeStrict() must be used inside <ThemeProvider>');
  return ctx;
}

export { BUILT_IN_THEMES, DEFAULT_THEME, THEME_LABELS };
