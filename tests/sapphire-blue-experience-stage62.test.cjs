const fs = require('node:fs');
const assert = require('node:assert/strict');
const html = fs.readFileSync('android/app/src/main/assets/index.html', 'utf8');
const start = html.indexOf('<style id="mushrifi-sapphire-experience-stage62">');
const end = html.indexOf('</style>', start);
assert.ok(start > 0 && end > start, 'Stage 62 final visual layer must be embedded in the Android WebView asset');
assert.ok(end < html.indexOf('</head>'), 'Stage 62 must load in the document head after all legacy visual layers');
const css = html.slice(start, end);
for (const selector of [
  'body::before', 'mushrifiStarDrift62', '#nav>button.active',
  '.page :is(.panel,.stat,.tile', '#students .students-table tbody tr',
  '#reportOutput .student-profile-hub', '@media(prefers-reduced-motion:reduce)',
  '@media print'
]) assert.ok(css.includes(selector), `Missing final visual contract: ${selector}`);
assert.match(css, /linear-gradient\(145deg,#020b19 0%,#061d3b 48%,#03142a 100%\)/);
assert.match(css, /background:linear-gradient\(145deg,#0b3e6a,#041d3b\)/);
assert.match(css, /color-scheme:dark/);
assert.ok(!/localStorage|DBKEY|function\s+save|function\s+loadDatabase/.test(css), 'Stage 62 must remain CSS-only and must not touch data or storage');

const performanceStart = html.indexOf('<style id="mushrifi-android-performance-stage63">');
const performanceEnd = html.indexOf('</style>', performanceStart);
assert.ok(performanceStart > end && performanceEnd > performanceStart, 'Stage 63 performance guard must load after Stage 62');
assert.ok(performanceEnd < html.indexOf('</head>'), 'Stage 63 must load before the document head closes');
const lowPower = html.slice(performanceStart, performanceEnd);
for (const rule of [
  'header .credit-wrap{animation:none!important',
  'header svg animateMotion{display:none!important}',
  '.page:not(#home){animation:none!important',
  '.students-table tbody tr,.student-value,.student-primary-cell .student-name-value){box-shadow:none!important',
  '.mushrifi-orbit-ring'
]) assert.ok(lowPower.includes(rule), `Missing Android performance rule: ${rule}`);
assert.ok(lowPower.includes('@media(prefers-reduced-motion:no-preference)'), 'Normal-motion devices retain a restrained orbit animation');
assert.ok(lowPower.includes('.page #home .mushrifi-orbit-ring.ring-one{animation:mushrifiOrbitSpin 52s linear infinite!important'), 'Only one low-cost transform-based orbit remains animated');
assert.ok(lowPower.includes('@media(prefers-reduced-motion:reduce)'), 'Reduced-motion users keep all animations disabled');
assert.ok(!/localStorage|DBKEY|function\s+save|function\s+loadDatabase/.test(lowPower), 'Performance layer must not touch data or storage');

const pulseStart = html.indexOf('function renderInstitutionPulseRadar(today){');
const pulseEnd = html.indexOf('\nfunction ', pulseStart + 1);
assert.ok(pulseStart > 0 && pulseEnd > pulseStart, 'Institution pulse renderer remains available');
const pulseRenderer = html.slice(pulseStart, pulseEnd);
assert.ok(pulseRenderer.includes('cache.institutionPulseModel'), 'Weekly pulse analysis is cached rather than rescanned on every home render');
assert.ok(pulseRenderer.includes('cache.attendance===db.attendance&&cache.attendanceCount===db.attendance.length'), 'Pulse cache is tied to the current attendance snapshot');
assert.ok(html.includes("if(['students','attendance','documents','violations'].some(entity=>changedEntities.has(entity)))homeOverviewCache=null;"), 'Saving attendance changes invalidates the shared home snapshot and pulse cache');

console.log('Mushrifi Stage 62/63 Sapphire visual and Android performance contract: PASS');
