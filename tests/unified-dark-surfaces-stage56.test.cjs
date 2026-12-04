'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(
  path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'assets', 'index.html'),
  'utf8'
);
const match = html.match(/<style id="mushrifi-unified-surface-stage56">([\s\S]*?)<\/style>/);
assert.ok(match, 'Stage 56 unified dark-surface stylesheet must be present');
const css = match[1];

for (const selector of [
  '.student-followup-form', '.student-followup-item', '.student-followup-panel',
  '.student-timeline-panel', '.student-timeline-item', '.student-profile-private-flags',
  '.analytics-chart', '.agenda-month-day', '.agenda-event', '.agenda-alternative-group',
  '.csv-import-preview', '.protected-backup-panel', '.protected-backup-item',
  '.absence-review-card', '.guardian-reception-entry', '.task-assistant-result',
  '.global-student-search-result', '.yesterday-absence-item', '.voice-panel',
  '.more-intro', '.followup-tabs', '.settings-tab', '.page-context-bar',
  '.global-student-search', '.yesterday-absence-review', '.agenda-repeat-chip',
  '#settings.page .panel[style*="background"]',
  '#docsRows .documents-table tbody tr', '#violations .violations-table tbody tr'
]) {
  assert.ok(css.includes(selector), 'Stage 56 must include ' + selector);
}

assert.match(css, /--surface:\s*#0b273a/);
assert.match(css, /--card:\s*#0d2d43/);
assert.match(css, /background:linear-gradient\(145deg,rgba\(13,49,70/);
assert.match(css, /color:#eaf7fc!important/);
assert.match(css, /color:#a8c6d5!important/);
assert.match(css, /\.backup-count-row\[data-count-change="loss"\]/);
assert.match(css, /\.backup-count-row\[data-count-change="gain"\]/);
assert.match(css, /\.agenda-conflict-focus/);
assert.match(css, /@media print/);
assert.match(css, /background:#fff!important;color:#111!important/);

const stage55 = html.match(/<style id="mushrifi-student-card-frost">([\s\S]*?)<\/style>/);
assert.ok(stage55, 'Stage 55 student palette must remain available');
assert.match(stage55[1], /#dceaf0/, 'Stage 55 frost-blue student directory palette must be preserved');

const gradle = fs.readFileSync(
  path.join(__dirname, '..', 'android', 'app', 'build.gradle'),
  'utf8'
);
assert.match(gradle, /versionCode 82/);
assert.match(gradle, /versionName '2\.6'/);
assert.match(gradle, /applicationIdSuffix '\.debug'/);

console.log('Stage 56 unified dark-surface regression tests passed.');
