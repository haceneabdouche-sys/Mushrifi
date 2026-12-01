const assert=require('node:assert/strict');
const fs=require('node:fs');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');
const start=html.lastIndexOf('<style id="mushrifi-mobile-home-layout-fix">');
const end=html.indexOf('</style>',start);
assert.ok(start>=0&&end>start,'Stage 32 mobile dashboard layout patch exists');
const css=html.slice(start,end);

assert.ok(html.includes('<section id="home" class="page">'),'the home dashboard remains present');
assert.ok(html.includes('id="voiceStatus"')&&html.includes('id="voiceTranscript"')&&html.includes('id="voiceConfirm"'),
  'voice feedback elements and their existing IDs remain unchanged');
assert.ok(css.includes('.home-heading{display:grid!important;grid-template-columns:minmax(0,1fr)!important'),
  'the dashboard heading uses the full phone width rather than squeezing the title');
assert.ok(css.includes('#voiceAssistant.voice-launch{display:grid!important'),
  'voice feedback is laid out in a dedicated full-width row');
assert.ok(css.includes('#voiceAssistant .voice-transcript{font-size:14px!important')&&css.includes('max-height:132px!important;overflow:auto!important'),
  'long recognized speech is readable and cannot dominate the screen');
assert.ok(css.includes('.home-quick-actions .home-quick-tiles{grid-template-columns:repeat(2,minmax(0,1fr))!important'),
  'the four most-used actions remain in a readable two-column mobile grid');
assert.ok(css.includes('#nav{grid-template-rows:25px 48px!important'),
  'the fixed bottom navigation and signature strip are compact on phones');
assert.ok(css.includes('body{padding-bottom:calc(86px + env(safe-area-inset-bottom))!important'),
  'the page leaves room for the compact fixed navigation without a large blank footer');
assert.match(gradle,/versionCode\s+72/,'the correction can be installed as an update over build 71');
assert.match(gradle,/versionName\s+'2\.6'/,'the user-facing app version remains 2.6');

console.log('PASS: Stage 32 mobile dashboard layout, readable voice feedback, compact navigation and safe update version.');
