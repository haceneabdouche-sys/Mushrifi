'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const htmlPath = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'assets', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

const bodyOpen = html.match(/<body\b[^>]*>/i);
assert.ok(bodyOpen, 'Packaged Android page must contain a body element.');
const bodyStart = html.indexOf(bodyOpen[0]) + bodyOpen[0].length;
const headerStart = html.indexOf('<header', bodyStart);
assert.ok(headerStart >= bodyStart, 'The branded header must be the first body element.');
assert.match(html.slice(bodyStart, headerStart), /^\s*$/, 'No stray text or placeholder may render above the app header.');

const advisory = html.match(/<div\b(?=[^>]*\bid="licenseAdvisory")(?=[^>]*\bhidden\b)[^>]*>/i);
assert.ok(advisory, 'License advisory must remain hidden until license logic explicitly reveals it.');
assert.equal((html.match(/id="licenseAdvisory"/g) || []).length, 1, 'License advisory must have one stable target.');
assert.ok(html.includes('id="licenseAdvisoryOpen"'), 'The existing license-details action must remain available.');

const navStart = html.indexOf('<nav', headerStart);
const navEnd = navStart >= 0 ? html.indexOf('</nav>', navStart) : -1;
assert.ok(navStart >= 0 && navEnd > navStart, 'Bottom navigation markup must be present.');
const navMarkup = html.slice(navStart, navEnd);
assert.equal((navMarkup.match(/<button\b[^>]*data-page=/g) || []).length, 5, 'All five primary navigation actions must remain present.');
assert.ok(html.includes('id="pageBackButton"'), 'In-app back control must remain present.');

const prefixGuardStart = html.indexOf('<script id="mushrifi-prefix-text-guard">');
const prefixGuardEnd = html.indexOf('</script>', prefixGuardStart);
assert.ok(prefixGuardStart >= 0 && prefixGuardEnd > prefixGuardStart, 'A startup guard must be packaged for stray text before the header.');
const prefixGuard = html.slice(prefixGuardStart, prefixGuardEnd);
assert.ok(prefixGuard.includes('MutationObserver') && prefixGuard.includes('body.removeChild(node)'), 'The prefix guard must remove only stray leading text nodes if inserted at runtime.');

const polishStart = html.indexOf('<style id="mushrifi-2.6-sapphire-screen-polish">');
const polishEnd = html.indexOf('</style>', polishStart);
assert.ok(polishStart >= 0 && polishEnd > polishStart, 'Screenshot polish CSS must be packaged.');
const polish = html.slice(polishStart, polishEnd);
assert.ok(polish.includes('#licenseAdvisory:not(.hidden)'), 'License presentation must be scoped to its visible state.');
assert.ok(!/localStorage|saveDatabase|restoreDatabase|activateLicense\s*=|validateLicense\s*=/.test(polish), 'The visual layer must not contain persistence or licensing logic.');

console.log('Mushrifi 2.6 screenshot UI guard tests passed.');
