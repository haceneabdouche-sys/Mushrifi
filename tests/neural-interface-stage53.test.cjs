const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const id='mushrifi-neural-interface-stage53';
const start=html.indexOf('<style id="'+id+'">');
const end=html.indexOf('</style>',start);
assert.ok(start>=0&&end>start,'the Neural Command Bridge visual layer exists and is closed');
assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'the new visual layer is inserted exactly once');
assert.ok(end<html.indexOf('</head>'),'the visual layer is loaded with the packaged application');
const css=html.slice(start,end);
for(const token of [
 '--m53-cyan:#68e9ff','.mushrifi-neural-orb','.orbital-ring-a','.orbital-ring-b',
 '.orbital-ring-c','.orbital-satellite','.orbital-core','#home .home-daily-command',
 '#home .home-command-card:nth-child(1)','#home .home-command-card:nth-child(4)',
 '@keyframes m53-orbit-a','@keyframes m53-status-beacon',
 '@media(max-width:560px)','@media(max-width:380px)',
 '@media(prefers-reduced-motion:reduce)','@media print'
])assert.ok(css.includes(token),'the Neural Command Bridge includes: '+token);
assert.ok(html.includes('class="mushrifi-core-caption"'),'the local-engine caption is present');
assert.ok(html.includes('aria-label="محرك البيانات المحلي، الإصدار 2.6"'),'decorative system caption has an accessible Arabic label');
assert.ok(html.includes('aria-hidden="true"><i class="orbital-ring'),'the orbital artwork is hidden from screen readers');
for(const id of ['homeDailyCommandCenter','homeCommandGlance','homeLeadershipPulse','homeCommandYesterdayCount','homeCommandSummonsCount','homeCommandStudentsCount','homeCommandTasksCount','yesterdayAbsenceReview','dailyTasksDetails','voiceAssistant','startVoiceBtn','pageBackButton'])
 assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'existing interactive element remains unique: '+id);
for(const destination of ['home','students','attendance','documents','more'])
 assert.ok(html.includes('data-page="'+destination+'"'),'existing navigation remains available: '+destination);
for(const hook of ['openHomeCommandTarget','save({restore:true})','restoreDatabaseSafely','readProtectedBackupSnapshot','function importBackupText'])
 assert.ok(html.includes(hook),'existing app/data behavior remains in source: '+hook);
assert.match(html,/animation:mushrifi-credit-spin 10s linear infinite!important/,'the rotating signature remains intact');
assert.ok(html.includes('<animateMotion')&&html.includes('mushrifi-signature-upper'),'the original signature star trails remain intact');
console.log('PASS: Stage 53 Neural Command Bridge orbital identity, semantic action colors, mobile layout, reduced-motion, print, and unchanged core interactions.');
