// Every built-in theme defines every colour the Dark theme does, and its text
// is readable: body and muted text on each background, button text on the
// accent, status colours on the page. WCAG AA (4.5:1 for text, 3:1 for the
// focus ring) — computed from theme.css itself, so a new or edited theme is
// checked the moment it is saved.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

var __dirname = path.dirname(fileURLToPath(import.meta.url));

var css = fs.readFileSync(path.join(__dirname, '../src/designs/theme.css'), 'utf8');
var ctx = fs.readFileSync(path.join(__dirname, '../src/ThemeContext.jsx'), 'utf8');
var names = JSON.parse(ctx.match(/var BUILT_IN_THEMES = (\[[^\]]*\])/)[1].replace(/'/g, '"'));

function theme(name) {
  var m = css.match(new RegExp('\\.xeplr-theme-' + name + ' \\{([^}]*)\\}'));
  assert.ok(m, 'theme.css has .xeplr-theme-' + name);
  var vars = {};
  m[1].replace(/--xeplr-([\w-]+):\s*([^;]+);/g, function(_, k, v) { vars[k] = v.trim(); });
  vars.scheme = (m[1].match(/color-scheme:\s*(\w+)/) || [])[1];
  return vars;
}
function lum(hex) {
  var h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(function(c) { return c + c; }).join('');
  return [0, 2, 4].map(function(i) {
    var c = parseInt(h.substr(i, 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }).reduce(function(sum, c, i) { return sum + c * [0.2126, 0.7152, 0.0722][i]; }, 0);
}
function ratio(a, b) {
  var x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test('the eight themes, in the order the menu shows them', function() {
  assert.deepStrictEqual(names, ['dark', 'medium', 'forest', 'ocean', 'light', 'bright', 'sand', 'slate']);
});

var base = Object.keys(theme('dark'));
names.forEach(function(name) {
  test(name + ': every colour Dark has, and a color-scheme', function() {
    var t = theme(name);
    var missing = base.filter(function(k) { return !t[k]; });
    assert.deepStrictEqual(missing, []);
    assert.ok(t.scheme === 'dark' || t.scheme === 'light', 'color-scheme set');
  });

  test(name + ': text is readable', function() {
    var t = theme(name);
    var pairs = [
      ['text-primary', 'bg-primary'], ['text-primary', 'bg-secondary'], ['text-primary', 'bg-tertiary'],
      ['text-secondary', 'bg-primary'], ['text-secondary', 'bg-tertiary'],
      ['text-muted', 'bg-primary'], ['text-muted', 'bg-secondary'],
      ['accent-text', 'accent'], ['accent', 'bg-primary'], ['input-text', 'input-bg'],
      ['success', 'bg-primary'], ['danger', 'bg-primary'], ['warning', 'bg-primary']
    ];
    var low = pairs.filter(function(p) { return ratio(t[p[0]], t[p[1]]) < 4.5; })
      .map(function(p) { return p[0] + ' on ' + p[1] + ' ' + ratio(t[p[0]], t[p[1]]).toFixed(2); });
    assert.deepStrictEqual(low, []);
    assert.ok(ratio(t['border-focus'], t['bg-primary']) >= 3, 'focus ring visible');
  });
});
