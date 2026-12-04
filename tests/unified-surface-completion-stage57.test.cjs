'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'android', 'app', 'src', 'main', 'assets', 'index.html'), 'utf8');
const match = html.match(/<style id="mushrifi-universal-surface-stage57">([\\s\\S]*?)<\\/style>/);
assert.ok(match, 'Stage 57 universal surface stylesheet must be present');
const css = match[1];

for (const selector of [
  ':root', 'body', '.page{color:#eaf7fc;color-scheme:dark}',
  '.page :is(.panel,.stat,.tile)', '.page input:not([type=checkbox])',
  '.page select', '.page textarea', '.page .student-search',
  '.page .btn.primary', '.page .btn.danger',
  '.page table:not(.students-table) thead th',
  '.page table:not(.students-table) tbody tr',
  '.page .attendance-table tr', '#nav>button', '#nav>button.active'
]) {
  assert.ok(css.includes(selector), 'Stage 57 must style ' + selector);
}

assert.match(css, /--bg:#071522/);
assert.match(css, /background:linear-gradient\(145deg,#0d3045 0%,#092438 100%\)!important/);
assert.match(css, /color:#eaf7fc!important/);
assert.match(css, /color:#a8c6d5!important/);
assert.match(css, /color-scheme:dark/);
assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
assert.doesNotMatch(css, /#students\s+\.students-table|\.students-table\s+tbody\s+tr/,
  'Stage 55 arctic-blue student cards must remain untouched');
assert.doesNotMatch(css, /\.print-preview-paper|#mushrifiPrintPreview/,
  'On-screen print-preview paper must remain intentionally white');

const stage55 = html.match(/<style id="mushrifi-student-card-frost">([\\s\\S]*?)<\\/style>/);
assert.ok(stage55, 'Stage 55 student palette must remain available');
assert.match(stage55[1], /#dceaf0/);

const gradle = fs.readFileSync(path.join(root, 'android', 'app', 'build.gradle'), 'utf8');
assert.match(gradle, /versionCode 82/);
assert.match(gradle, /versionName '2\\.6'/);
assert.match(gradle, /applicationIdSuffix '\\.debug'/);
assert.match(html, /<meta name="theme-color" content="#071522">/);

function luminance(hex) {
  const channels = hex.match(/[0-9a-f]{2}/gi).map(value => parseInt(value, 16) / 255);
  const linear = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
assert.ok(contrast('#eaf7fc', '#092438') >= 7, 'Main dark-surface text must have strong contrast');
assert.ok(contrast('#a8c6d5', '#092438') >= 4.5, 'Secondary dark-surface text must meet WCAG AA');

console.log('Stage 57 universal surface and contrast tests passed.');
