'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'android', 'app', 'src', 'main', 'assets', 'index.html'), 'utf8');

const styleTag = '<style id="mushrifi-universal-surface-stage57">';
const styleStart = html.indexOf(styleTag);
const styleEnd = html.indexOf('</style>', styleStart);
assert.ok(styleStart >= 0 && styleEnd > styleStart, 'Stage 57 universal surface stylesheet must be present');
const css = html.slice(styleStart + styleTag.length, styleEnd);

for (const selector of [
  ':root', 'body', '.page{color:#eaf7fc;color-scheme:dark}',
  '.page :is(.panel,.stat,.tile)', '.page input:not([type=checkbox])',
  '.page select', '.page textarea', '.page .student-search',
  '.page label', '.page .muted',
  '.page .btn.primary', '.page .btn.danger',
  '.page table:not(.students-table) thead th',
  '.page table:not(.students-table) tbody tr',
  '.page .attendance-table tr', '#nav>button', '#nav>button.active',
  '.page .monthly-occurrence-dates span',
  '#reportOutput .student-profile-hub .student-profile-identity-grid>div',
  '#reportOutput .student-profile-hub .student-profile-private-flag'
]) {
  assert.ok(css.includes(selector), 'Stage 57 must style ' + selector);
}

assert.match(css, /--bg:#071522/);
assert.match(css, /background:linear-gradient\(145deg,#0d3045 0%,#092438 100%\)!important/);
assert.match(css, /color:#eaf7fc!important/);
assert.match(css, /color:#a8c6d5!important/);
assert.match(css, /\.page label\{color:#b9d5e1!important\}/);
assert.match(css, /color-scheme:dark/);
assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);

assert.match(css, /#reportOutput \.student-profile-hub \.student-profile-private-flags-head strong/);
assert.match(css, /background:linear-gradient\(145deg,#10334a,#0a263a\)!important/);
assert.ok(!css.includes('.students-table tbody tr'),
  'Stage 55 arctic-blue student cards must remain untouched');
assert.ok(!css.includes('.print-preview-paper') && !css.includes('#mushrifiPrintPreview'),
  'On-screen print-preview paper must remain intentionally white');

const stage55Tag = '<style id="mushrifi-student-card-frost">';
const stage55Start = html.indexOf(stage55Tag);
const stage55End = html.indexOf('</style>', stage55Start);
assert.ok(stage55Start >= 0 && stage55End > stage55Start, 'Stage 55 student palette must remain available');
assert.ok(html.slice(stage55Start, stage55End).includes('#dceaf0'));

const gradle = fs.readFileSync(path.join(root, 'android', 'app', 'build.gradle'), 'utf8');
assert.ok(gradle.includes('versionCode 82'));
assert.ok(gradle.includes("versionName '2.6'"));
assert.ok(gradle.includes("applicationIdSuffix '.debug'"));
assert.ok(html.includes('<meta name="theme-color" content="#071522">'));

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
