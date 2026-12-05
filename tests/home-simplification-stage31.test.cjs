const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');

const navStart=html.indexOf('<nav class="no-print" id="nav"');
const navEnd=html.indexOf('</nav>',navStart);
assert.ok(navStart>=0&&navEnd>navStart,'main navigation exists');
const nav=html.slice(navStart,navEnd);
const destinations=[...nav.matchAll(/data-page="([^"]+)"/g)].map(match=>match[1]);
assert.deepEqual(destinations,['home','students','attendance','documents','more']);
assert.doesNotMatch(nav,/data-page="records"/,'records are reached through More instead of crowding the main navigation');

const moreStart=html.indexOf('<section id="more" class="page hidden">');
const moreEnd=html.indexOf('</section>',moreStart);
assert.ok(moreStart>=0&&moreEnd>moreStart,'More page exists');
const more=html.slice(moreStart,html.indexOf('<section id="records"',moreStart));
assert.match(more,/data-go="records"/,'the records hub remains available from More');
assert.match(html,/const secondary=\['records','reports','settings','audit','agenda','supervisionLog','guardianReceptions'\]\.includes\(route\)/,'the More navigation item stays active while viewing records');

const quickStart=html.indexOf('<div class="panel quick-panel home-quick-actions"');
const quickEnd=html.indexOf('<details class="home-secondary-disclosure home-today-stats"',quickStart);
assert.ok(quickStart>=0&&quickEnd>quickStart,'quick actions are present');
const quick=html.slice(quickStart,quickEnd);
for(const label of ['البحث عن تلميذ','تسجيل الغياب','إشعار أو استدعاء','موعد أو استقبال']){
 assert.ok(quick.includes(label),'plain-language quick action exists: '+label);
}

assert.match(html,/<details class="home-secondary-disclosure home-today-stats" id="homeTodayStats">/,'daily counts are collapsed by default');
assert.match(html,/<details class="home-pulse-details">\s*<summary>تفاصيل المتابعة<\/summary>/,'leadership metrics are behind a clear disclosure');
assert.match(html,/<details class="home-secondary-disclosure home-agenda-disclosure" id="homeAgendaDetails">/,'upcoming agenda remains available in the collapsed Stage 51 daily command center');
assert.doesNotMatch(html,/<details class="home-secondary-disclosure home-agenda-disclosure" id="homeAgendaDetails" open>/,'upcoming agenda does not expand on initial home load');
assert.match(html,/<details class="panel daily-tasks-panel" id="dailyTasksDetails"/,'priority tasks remain available in an expandable home panel');
assert.doesNotMatch(html,/<details class="panel daily-tasks-panel" id="dailyTasksDetails"[^>]*\bopen(?:\s|>)/,'priority tasks are not expanded on initial home load');
assert.match(html,/<section class="home-daily-command" id="homeDailyCommandCenter"/,'the Stage 51 command center is first on Home');
const mobileBrandOverride=html.slice(html.lastIndexOf('/* Final Android motion settings:'));
assert.match(mobileBrandOverride,/header \.credit-name-glint,header \.credit-signature-glint\{\s*display:block!important;visibility:visible!important/,'name and signature star overlays remain visible on phones');
assert.match(mobileBrandOverride,/header \.glint-point,header \.signature-glint-point\{\s*display:inline!important;visibility:visible!important/,'individual star glints remain visible on phones');
assert.doesNotMatch(mobileBrandOverride,/header \.credit-name-glint,header \.credit-signature-glint\{display:none!important/,'mobile performance rules do not hide the stars');
assert.equal((html.match(/class="glint-point signature-glint-point" data-glint="/g)||[]).length,10,'all ten signature stars remain in the overlay');
assert.equal((html.match(/<animateMotion\b/g)||[]).length,11,'the original name star and ten signature stars animate along their paths');
assert.match(mobileBrandOverride,/animation:mushrifi-credit-spin 10s linear infinite!important/,'the signature plaque completes its original ten-second rotation on phones');
assert.match(html,/mushrifi-signature-upper/,'signature star paths remain in the SVG');
assert.match(html,/prefers-reduced-motion:reduce\)\{\s*header \.credit-wrap\{animation:none!important\}/,'reduced-motion preference is respected');
for(const id of ['sStudents','todayAbs','todayLate','todaySummons','homePulseTaskCount','homePulseUrgentCount','homePulseAppointmentCount','homePulseNext','upcomingAgenda']){
 assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'existing dashboard binding remains unique: '+id);
}
assert.match(html,/function renderHomeLeadershipPulse\(/,'the existing daily priority calculation remains in place');
assert.match(html,/function renderAgendaHome\(/,'the existing agenda rendering remains in place');
console.log('PASS: simplified home actions, collapsed secondary details and five-destination navigation.');
