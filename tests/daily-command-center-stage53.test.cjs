const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');
const workflow=fs.readFileSync('.github/workflows/build-apk.yml','utf8');

const start=html.indexOf('function buildDailyCommandCenterSummary(');
const end=html.indexOf('function renderDailyCommandCenter(',start);
assert.ok(start>=0&&end>start,'daily command center summary helper is defined');
const source=html.slice(start,end);
const sandbox={Array,Number,String,Math,Object};
vm.createContext(sandbox);
vm.runInContext(source,sandbox);

const daily={
 totalTasks:8,
 summonsNext24h:2,
 agendaToday:1,
 followupReviews:{overdue:2,dueToday:1,upcoming7Days:3,unlinked:1},
 tasks:[
  {kind:'summons',priority:'urgent'},
  {kind:'followup-overdue',priority:'urgent'},
  {kind:'followup-dueToday',priority:'high'},
  {kind:'agenda',priority:'normal'},
  {kind:'today',priority:'high'}
 ]
};
const yesterday=[{id:'y1'},{id:'y2'},{id:'y3'},{id:'y4'}];
const result=sandbox.buildDailyCommandCenterSummary(daily,yesterday);
assert.deepEqual(JSON.parse(JSON.stringify(result)),{
 yesterday:4,
 appointments:3,
 followups:6,
 actions:8,
 urgent:2,
 high:2
},'the four dashboard cards count existing daily data without creating new records');

const empty=sandbox.buildDailyCommandCenterSummary(null,null);
assert.deepEqual(JSON.parse(JSON.stringify(empty)),{
 yesterday:0,appointments:0,followups:0,actions:0,urgent:0,high:0
},'missing or unavailable snapshots fail safely to zero');

assert.ok(html.includes('id="homeLeadershipPulse" class="home-leadership-pulse daily-command-center"'),'the daily command center reuses the existing leadership pulse root');
assert.ok(html.indexOf('id="homeLeadershipPulse"')<html.indexOf('id="globalStudentSearchPanel"'),'the command center appears immediately near the top of Home');
for(const id of ['dailyCommandYesterdayCount','dailyCommandFollowupCount','homePulseAppointmentCount','homePulseTaskCount','homePulseUrgentCount'])assert.ok(html.includes('id="'+id+'"'),'dashboard metric exists: '+id);
for(const target of ['yesterday','appointments','followups','tasks'])assert.ok(html.includes('data-command-center-open="'+target+'"'),'dashboard shortcut exists: '+target);
assert.ok(html.includes("function openDailyCommandCenterTarget(target){"),'dashboard shortcut routing is implemented');
assert.ok(html.includes("const panel=$('#homeAgendaDetails');if(panel)panel.open=true;"),'appointments shortcut opens the existing agenda summary');
assert.ok(html.includes("const panel=$('#dailyTasksDetails');if(panel)panel.open=true;"),'follow-up and task shortcuts open the existing daily task list');
assert.ok(html.includes("getYesterdayAbsenceRecords(db.attendance,today)"),'yesterday count reuses the existing read-only absence queue');
assert.ok(html.includes('renderDailyCommandCenter(leadership.date,leadership.daily);'),'the initial Home render refreshes the command center');
assert.ok(html.includes('renderDailyCommandCenter(today,leadership.daily);'),'the minute refresh also updates the command center');
assert.ok(!html.includes('class="home-leadership-pulse" id="homeLeadershipPulse"'),'the old separate pulse block is not duplicated');
assert.ok(html.includes('لا تنشئ غياباً أو استدعاءً أو متابعة جديدة'),'the command center clearly states it is read-only');
assert.match(gradle,/versionCode\s+78/,'the internal Android update build number advances to 78');
assert.ok(gradle.includes("versionName '2.6'"),'the visible app version remains 2.6');
assert.ok(workflow.includes('Run Stage 53 daily command center regression tests'),'the new regression test is part of CI');
console.log('PASS: Stage 53 daily command center aggregates yesterday absences, appointments, student follow-ups and daily actions from existing records only.');
