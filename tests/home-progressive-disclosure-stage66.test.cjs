'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');

assert.match(html,/<details class="home-secondary-disclosure home-radar-disclosure" id="institutionPulseDetails">/,
  'weekly radar is a collapsed progressive-disclosure panel');
assert.match(html,/<details class="panel daily-tasks-panel" id="dailyTasksDetails" aria-labelledby="dailyTasksHeading">/,
  'daily task details do not expand on initial dashboard load');
assert.match(html,/<details class="home-secondary-disclosure home-agenda-disclosure" id="homeAgendaDetails">/,
  'weekly agenda details do not expand on initial dashboard load');
for(const id of ['institutionPulseDetails','institutionPulseRadar','attendancePatternDetails','dailyTasksDetails','homeAgendaDetails']) {
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'exactly one '+id+' target exists');
}
assert.ok(html.includes("if($('#attendancePatternDetails')?.open)renderAttendancePatternInsights(getHomeAttendancePatternSnapshot(overview));"),
  'attendance pattern analysis is skipped while its detail panel is closed');
assert.ok(html.includes("if($('#institutionPulseDetails')?.open)renderInstitutionPulseRadar(overview.date);"),
  'weekly radar analysis is skipped while its detail panel is closed');
assert.ok(html.includes("if($('#homeAgendaDetails')?.open)renderAgendaHome(leadership.date);"),
  'agenda preview rendering is skipped while its detail panel is closed');
assert.ok(html.includes("$('#attendancePatternDetails')?.addEventListener('toggle',()=>refreshHomeDisclosure('patterns'));") &&
  html.includes("$('#institutionPulseDetails')?.addEventListener('toggle',()=>refreshHomeDisclosure('radar'));") &&
  html.includes("$('#homeAgendaDetails')?.addEventListener('toggle',()=>refreshHomeDisclosure('agenda'));") &&
  html.includes("$('#dailyTasksDetails')?.addEventListener('toggle',()=>refreshHomeDisclosure('tasks'));"),
  'opening each panel triggers its corresponding lazy renderer');
assert.ok(html.includes("if($('#dailyTasksDetails')?.open){"),
  'daily task cards and event bindings are generated only while the panel is open');
assert.ok(html.includes("renderDailyFollowupDashboard(leadership.date,leadership.now,leadership.daily);"),
  'opening the task panel reuses the cached daily snapshot rather than rebuilding the source records');
assert.ok(!html.includes('snapshot.patterns=buildAttendancePatternInsights(db.attendance,today,id=>student(id));'),
  'pattern analysis is not attached to every initial home snapshot');
assert.ok(html.includes("else if(target==='appointments')panel=$('#homeAgendaDetails');") &&
  html.includes("else if(target==='tasks')panel=$('#dailyTasksDetails');"),
  'top-level command cards still expand the correct details');
assert.ok(html.indexOf('id="homeCommandGlance"')<html.indexOf('id="yesterdayAbsenceReview"'),
  'daily command overview remains near the top of the page');
assert.ok(html.includes('غيابات الأمس — للمراجعة اليوم'),
  'the daily absence review queue remains visible and is not deferred');
assert.ok(gradle.includes("versionNameSuffix '-stage66-preview'") &&
  gradle.includes("manifestPlaceholders = [appLabel: 'مُشرِفي - معاينة 66']"),
  'the new build is identifiable as the Stage 66 preview');

function extractFunction(name,nextName) {
  const start=html.indexOf('function '+name+'(');
  const end=html.indexOf('function '+nextName+'(',start+1);
  assert.ok(start>=0&&end>start,'function '+name+' exists');
  return html.slice(start,end);
}
const sandbox={
  db:{attendance:[{id:'a1'}]},
  student:id=>({id}),
  buildAttendancePatternInsights:(records,today,resolve)=>{
    sandbox.calls++;
    assert.equal(records.length,1);
    assert.equal(today,'2026-12-05');
    assert.equal(resolve('s1').id,'s1');
    return {items:[{student:{id:'s1'}}],studentCount:1,window:{start:'2026-10-11',end:today}};
  },
  calls:0
};
vm.createContext(sandbox);
vm.runInContext(extractFunction('getHomeAttendancePatternSnapshot','refreshHomeDisclosure'),sandbox);
const overview={date:'2026-12-05'};
const first=sandbox.getHomeAttendancePatternSnapshot(overview);
const second=sandbox.getHomeAttendancePatternSnapshot(overview);
assert.equal(sandbox.calls,1,'pattern analyzer runs once on demand and is cached');
assert.equal(first,second,'repeated requests reuse the exact derived snapshot');
assert.equal(overview.patterns,first,'derived insight cache is attached only after the panel requests it');

console.log('PASS: Stage 66 progressive dashboard disclosure defers secondary analytics, retains quick access and preserves read-only analysis.');
