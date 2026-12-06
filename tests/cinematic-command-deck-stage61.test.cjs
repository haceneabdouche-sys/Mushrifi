'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const htmlPath = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'assets', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

function readStyle(id) {
  const marker = '<style id="' + id + '">';
  const start = html.indexOf(marker);
  assert.ok(start >= 0, 'Expected stylesheet "' + id + '" to be present.');
  const bodyStart = start + marker.length;
  const end = html.indexOf('</style>', bodyStart);
  assert.ok(end > bodyStart, 'Stylesheet "' + id + '" must be closed.');
  return html.slice(bodyStart, end);
}

const deck = readStyle('mushrifi-sci-fi-command-deck');
assert.ok(deck.includes('body{'), 'Command-deck composition must style the app canvas.');
assert.ok(deck.includes('header{'), 'Command-deck composition must style the identity header.');
assert.ok(deck.includes('#nav{'), 'Command-deck composition must style the fixed navigation shell.');
assert.ok(deck.includes('.page-context-bar{'), 'Command-deck composition must include in-page context styling.');
assert.ok(deck.includes('#home .home-heading.panel{'), 'Command-deck composition must style the main dashboard hero.');
assert.ok(deck.includes('prefers-reduced-motion:reduce'), 'Command-deck motion must respect accessibility preferences.');
assert.ok(html.includes('@media print{.mushrifi-orbit{display:none!important}'), 'Decorative command graphics must stay out of printed forms.');

const polish = readStyle('mushrifi-2.6-sapphire-screen-polish');
assert.ok(polish.includes('#licenseAdvisory:not(.hidden)'), 'The Stage 66 polish must only style the visible license warning.');
assert.ok(polish.includes('.page-back-button'), 'The contextual return control must receive the same visual system.');
console.log('Mushrifi Stage 61 command-deck composition checks passed.');

// Stage 66: run screenshot-specific layout and untouched-control assertions.
require('./screenshot-ui-polish-stage66.test.cjs');
