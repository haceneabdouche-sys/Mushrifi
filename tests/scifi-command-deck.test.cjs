const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const id='mushrifi-sci-fi-command-deck';
const start=html.indexOf('<style id="'+id+'">');
const end=html.indexOf('</style>',start);
assert.ok(start>=0&&end>start,'science-fiction command-deck theme exists and is closed');
assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'sci-fi theme is included exactly once');
assert.ok(end<html.indexOf('</head>'),'theme loads before the application body');
const css=html.slice(start,end);
for(const token of [
 '--scifi-void:#030d18','header::before','header::after','#nav>button.active',
 '#home .home-heading.panel::before','mushrifi-scifi-radar','#voiceAssistant .voice-mic-button',
 '#home .home-leadership-pulse::after','#home .home-quick-actions .tile[data-go="attendance"]',
 '.page:not(#home) .panel','.page:not(#home) table th','.page:not(#home) input:focus-visible',
 'mushrifi-scifi-materialize','@media(max-width:700px)','@media(max-width:380px)',
 '@media(prefers-reduced-motion:reduce)','@media print'
])assert.ok(css.includes(token),'science-fiction visual system includes: '+token);
for(const color of ['--scifi-cyan:#63e6ff','--scifi-green:#46ef9a','--scifi-orange:#ff9b55','--scifi-violet:#9c91ff'])
 assert.ok(css.includes(color),'semantic neon color is defined: '+color);
assert.ok(css.includes('color:#d8ebf3!important'),'dark-mode table text remains readable');
assert.ok(css.includes('background:#fff!important;color:#111!important'),'print views restore legible paper styling');
assert.match(html,/animation:mushrifi-credit-spin 10s linear infinite!important/,'the rotating signature stays intact');
assert.ok(html.includes('<animateMotion')&&html.includes('mushrifi-signature-upper'),'signature star-trails stay intact');
for(const key of ['nav','home','globalStudentSearchPanel','globalStudentSearchInput','voiceAssistant','startVoiceBtn','voiceStatus','voiceTranscript','voiceConfirm','pageBackButton','homeLeadershipPulse'])
 assert.equal((html.match(new RegExp('id="'+key+'"','g'))||[]).length,1,'existing app interaction remains unique: '+key);
for(const destination of ['home','students','attendance','documents','more'])
 assert.ok(html.includes('data-page="'+destination+'"'),'existing navigation destination stays intact: '+destination);
console.log('PASS: sci-fi command deck, dark workspaces, readable tables/forms, responsive UI, motion accessibility, print and app interaction hooks.');
