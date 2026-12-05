const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const id='mushrifi-cinematic-digital-command-center';
const start=html.indexOf('<style id="'+id+'">');
const end=html.indexOf('</style>',start);
assert.ok(start>=0&&end>start,'cinematic command-center theme is present and closed');
assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'cinematic theme is included once');
const css=html.slice(start,end);
for(const token of ['--hud-cyan:#63e6ff','color:#172b3a;','body::after{','#home .home-heading.panel::before','MUSHRIFI  /  DIGITAL SCHOOL COMMAND','#voiceAssistant .voice-mic-button::before','#home .home-leadership-pulse::after','@keyframes mushrifi-hud-scan','@media(max-width:700px)','@media(prefers-reduced-motion:reduce)']){
 assert.ok(css.includes(token),'cinematic visual feature exists: '+token);
}
assert.match(html,/animation:mushrifi-credit-spin 10s linear infinite!important/,'original signature rotation is preserved');
assert.ok(html.includes('<animateMotion')&&html.includes('mushrifi-signature-upper'),'moving signature star paths are preserved');
for(const key of ['nav','home','globalStudentSearchPanel','globalStudentSearchInput','voiceAssistant','startVoiceBtn','voiceStatus','voiceTranscript','voiceConfirm','pageBackButton']){
 assert.equal((html.match(new RegExp('id="'+key+'"','g'))||[]).length,1,'existing interaction binding remains unique: '+key);
}
for(const destination of ['students','attendance','documents','more']){
 assert.ok(html.includes('data-page="'+destination+'"'),'main navigation destination remains intact: '+destination);
}

const accentId='mushrifi-programming-green-accent';
const accentStart=html.indexOf('<style id="'+accentId+'">');
const accentEnd=html.indexOf('</style>',accentStart);
assert.ok(accentStart>=0&&accentEnd>accentStart,'programming-green and orange accent layer exists and is closed');
assert.equal((html.match(new RegExp('id="'+accentId+'"','g'))||[]).length,1,'accent layer is included once');
const accentCss=html.slice(accentStart,accentEnd);
for(const token of ['--hud-green:#46ef9a','--hud-orange:#ff9b55','tile[data-go="attendance"]','home-pulse-status[data-level="clear"]','home-pulse-status[data-level="attention"]','home-pulse-status[data-level="urgent"]','home-leadership-pulse[data-level="urgent"]','.home-kpis .stat:nth-child(2)']){
 assert.ok(accentCss.includes(token),'programming accent is applied to a purposeful component: '+token);
}
assert.ok(accentCss.includes('rgba(99,230,255,.42)'),'electric-blue upcoming state remains part of the palette');
assert.ok(accentCss.includes('@media(prefers-reduced-motion:reduce)'),'accent layer respects reduced-motion preferences');


const stage61Tag='<style id="mushrifi-cinematic-command-deck-stage61">';
assert.equal((html.match(/id="mushrifi-cinematic-command-deck-stage61"/g)||[]).length,1,'Stage 61 command-deck composition exists exactly once');
const stage61Start=html.indexOf(stage61Tag),stage61End=html.indexOf('</style>',stage61Start);
assert.ok(stage61Start>=0&&stage61End>stage61Start,'Stage 61 composition style is closed');
const stage61Css=html.slice(stage61Start+stage61Tag.length,stage61End);
for(const token of ['#home:not(.hidden){','#home:not(.hidden)::before','#home:not(.hidden)>.home-heading','#home:not(.hidden)>.home-daily-command','#home:not(.hidden)>.mushrifi-orbit','#home:not(.hidden)>.institution-pulse-radar','#home:not(.hidden)>.yesterday-absence-review','#home:not(.hidden)>.daily-tasks-panel','#home:not(.hidden)>.home-agenda-disclosure','grid-template-columns:repeat(12,minmax(0,1fr))','@media(max-width:700px)','@media(prefers-reduced-motion:reduce)','@media print']){
 assert.ok(stage61Css.includes(token),'Stage 61 command-deck feature exists: '+token);
}
for(const token of ['id="homeDailyCommandCenter"','id="mushrifiOrbit"','id="institutionPulseRadar"','id="yesterdayAbsenceReview"','id="dailyTasksDetails"','id="homeAgendaDetails"','function renderAppRoute(route)','function go(page,addHistory=true)','function buildHomeCommandCenterMetrics','function renderInstitutionPulseRadar']){
 assert.ok(html.includes(token),'existing data and navigation feature remains intact: '+token);
}

console.log('PASS: cinematic dashboard theme, responsive motion, original signature stars and core interaction hooks.');
