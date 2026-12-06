'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const htmlPath = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'assets', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

// Reject unexpected text nodes before the branded header; do not hide or
// replace application content to make the symptom disappear.
const bodyOpen = html.match(/<body\\b[^>]*>/i);
assert.ok(bodyOpen, 'Android page must contain a body element.');
const bodyStart = html.indexOf(bodyOpen[0]) + bodyOpen[0].length;
const headerStart = html.indexOf('<header', bodyStart);
assert.ok(headerStart >= bodyStart, 'The branded app header must exist.');
assert.match(html.slice(bodyStart, headerStart), /^\\s*$/, 'No stray text may appear before the app header.');

assert.ok(html.includes('id="licenseAdvisory"'), 'Existing license advisory must remain.');
assert.ok(html.includes('id="licenseAdvisoryOpen"'), 'Existing license settings action must remain.');
assert.ok(html.includes('.page-context-bar{'), 'Existing page context styling must remain.');
assert.ok(html.includes('id="pageBackButton"'), 'Existing in-app back action must remain.');

const navStart = html.indexOf('<nav', bodyStart);
const navEnd = navStart >= 0 ? html.indexOf('</nav>', navStart) : -1;
assert.ok(navEnd > navStart, 'Primary navigation must remain present.');
const nav = html.slice(navStart, navEnd);
assert.equal((nav.match(/<button\\b[^>]*data-page=/g) || []).length, 5, 'All five primary navigation actions must remain.');

const cssStart = html.indexOf('<style id="mushrifi-2.6-sapphire-screen-polish">');
const cssEnd = html.indexOf('</style>', cssStart);
assert.ok(cssStart >= 0 && cssEnd > cssStart, 'The Sapphire screen polish must be embedded.');
const css = html.slice(cssStart, cssEnd);
assert.ok(css.includes('#licenseAdvisory:not(.hidden)'), 'License presentation must apply only while visible.');
assert.ok(css.includes('.page-back-button'), 'In-page back action must use the refined styling.');
assert.ok(!/localStorage|saveDatabase|restoreDatabase|activateLicense\\s*=|validateLicense\\s*=/.test(css), 'Visual CSS must not contain data or license logic.');

assert.ok(html.includes('function buildHomeLeadershipPulseModel'), 'V8 Orbit model must remain present.');
assert.ok(html.includes('function profileRecordBelongsToStudent'), 'V8 student identity guard must remain present.');
console.log('PASS: V8 baseline and isolated Sapphire screen presentation regression.');
