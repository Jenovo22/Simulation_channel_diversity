const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const css = fs.readFileSync('estilo.css', 'utf8');

// Source safeguards, not a browser, computed-style or visual accessibility audit.
test('glass is progressive enhancement over a solid panel fallback', () => {
  const fallback = css.indexOf('background: var(--panel-solid)');
  const enhancement = css.indexOf('@supports');
  assert.ok(fallback >= 0 && enhancement > fallback);
  assert.match(css, /@supports[^{}]*backdrop-filter/);
  assert.match(css, /-webkit-backdrop-filter: blur/);
  assert.match(css, /backdrop-filter: blur/);
});
test('interaction retains hidden states, visible focus and usable controls', () => {
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none\s*!important/);
  assert.match(css, /:focus-visible\s*\{[^}]*outline:\s*3px solid/);
  assert.match(css, /input, select, button\s*\{[^}]*min-height:\s*44px/s);
  assert.match(css, /#aviso:empty\s*\{[^}]*padding:\s*0/);
  assert.doesNotMatch(css, /#aviso:empty\s*\{[^}]*(display:\s*none|visibility:\s*hidden)/);
});
test('scientific surfaces stay opaque and long content stays contained', () => {
  assert.match(css, /\.grafica, pre, math, table\s*\{[^}]*background:\s*var\(--surface\)/s);
  assert.match(css, /\.tablaDesplazable\s*\{[^}]*overflow:\s*auto/s);
  assert.match(css, /article\s*\{[^}]*min-width:\s*0/s);
  assert.match(css, /@media\s*\(max-width:\s*850px\)/);
});
test('contrast, transparency, motion, forced colors and print have explicit fallbacks', () => {
  for (const preference of ['prefers-contrast: more', 'prefers-reduced-transparency: reduce', 'prefers-reduced-motion: reduce', 'forced-colors: active']) {
    assert.ok(css.includes(preference), preference);
  }
  assert.match(css, /@media print\s*\{[\s\S]*background:\s*white/);
  assert.match(css, /@media print\s*\{[\s\S]*backdrop-filter:\s*none/);
  assert.match(css, /@media\s*\(forced-colors: active\)[\s\S]*Highlight/);
});
