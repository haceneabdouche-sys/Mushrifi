'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const htmlPath = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'assets', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

// The V8 baseline already begins with the branded header. Reject unexpected
// text nodes before it instead of masking or replacing application content.
const bodyOpen = html.match(/<body\\b[^>]*>/i);
assert.ok(bodyOpen, 'Android page must contain a body element.');
const bodyStart = html.indexOf(bodyOpen[0]) + bodyOpen[0].length;
const headerStart = html.indexOf('<header', bodyStart);
assert.ok(headerStart >= bodyStart, 'The branded app header must exist.');
assert.match(html.slice(bodyStart, headerStart), /^\\s*$/, 'No stray text may appear before the app header.');

assert.ok(html.includes('id="licenseAdvisory"'), 'Existing license advisory must remain.');
assert.ok(html.includes('id="licenseAdvisoryOpen"'), 'Existing license settings action must remain.');
assert.ok(html.includes('class="page-context-bar"'), 'Existing page context navigation must remain.');
assert.ok(html.includes('id="pageBackButton"'), 'Existing in-app back action must remain.');
assert.equal((html.match(/data-page="/g) || []).length, 5, 'All five primary navigation destinations must remain.');

const cssStart = html.indexOf('<style id="mushrifi-2.6-sapphire-screen-polish">');
const cssEnd = html.indexOf('</style>', cssStart);
assert.ok(cssStart >= 0 && cssEnd > cssStart, 'The Sapphire screen polish must be embedded.');
const css = html.slice(cssStart, cssEnd);
assert.ok(css.includes('#licenseAdvisory:not(.hidden)'), 'License presentation must apply only while visible.');
assert.ok(css.includes('.page-back-button'), 'In-page back action must use the refined styling.');
assert.ok(!/localStorage|saveDatabase|restoreDatabase|activateLicense\\s*=|validateLicense\\s*=/.test(css), 'Visual CSS must not introduce data or license logic.');

assert.ok(html.includes('function buildHomeLeadershipPulseModel'), 'V8 Orbit model must remain present.');
assert.ok(html.includes('function profileRecordBelongsToStudent'), 'V8 student record identity guard must remain present.');
console.log('PASS: V8 baseline and isolated Sapphire screen presentation regression.');
