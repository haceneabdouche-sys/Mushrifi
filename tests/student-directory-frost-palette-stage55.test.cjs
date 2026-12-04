'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(
  path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'assets', 'index.html'),
  'utf8'
);

const styleMatch = html.match(/<style id="mushrifi-student-card-frost">([\\s\\S]*?)<\\/style>/);
assert.ok(styleMatch, 'Stage 55 student-card palette must be present in the document head');

const css = styleMatch[1];
assert.match(css, /#students \\.students-table tbody tr/, 'Card styling must be scoped to the students directory');
assert.match(css, /#dceaf0/);
assert.match(css, /#c8dce5/);
assert.match(css, /#b7d2de/);
assert.match(css, /#173b58/, 'Dark navy text must remain on the light card surface');
assert.match(css, /#students \\.students-table tbody td::before/, 'Mobile labels need a readable slate color');
assert.match(css, /@media print/, 'Printed student cards must remain white with dark text');
assert.doesNotMatch(css, /(^|\\n)\\s*(?:body|header|\\.page|input|select|textarea)\\s*\\{/,
  'The palette must not recolor unrelated pages or form controls');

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
assert.ok(contrast('#173b58', '#dceaf0') >= 4.5, 'Card text must meet WCAG AA contrast');
assert.ok(contrast('#173b58', '#c8dce5') >= 4.5, 'Value text must meet WCAG AA contrast');

console.log('Stage 55 student directory palette tests passed.');
