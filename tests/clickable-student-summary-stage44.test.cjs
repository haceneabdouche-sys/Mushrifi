const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');

const detailStart=html.indexOf('function renderGlobalStudentSearchDetail(studentId){');
const detailEnd=html.indexOf('function renderGlobalStudentSearchResults(){',detailStart);
assert.ok(detailStart>=0&&detailEnd>detailStart,'the global student summary renderer exists');
const detail=html.slice(detailStart,detailEnd);

const targets=[
 ['studentProfileAbsences','الغيابات'],
 ['studentProfileLateness','التأخرات'],
 ['studentProfileDocuments','استدعاءات الأولياء'],
 ['studentProfileViolations','المخالفات'],
 ['studentProfileFollowups','المتابعات التربوية']
];
for(const [target,label] of targets){
 assert.ok(detail.includes('data-global-student-target="'+target+'"'),
  'summary card routes to the matching detailed section: '+label);
 assert.ok(detail.includes('aria-label="عرض '+(target==='studentProfileDocuments'?'الاستدعاءات والوثائق':'تفاصيل '+label)+'"') ||
  detail.includes('aria-label="عرض تفاصيل '+label+'"'),
  'summary card has a descriptive accessible label: '+label);
}
assert.ok(detail.includes('output.dataset.studentId=String(target.id)'),
 'the selected student identity is retained on the detail panel before card interactions');
assert.ok(detail.includes('data-global-student-target="studentProfileTimeline"'),
 'the latest action panel and recent events route to the student timeline');
assert.ok(detail.includes('role="button" tabindex="0"'),
 'summary cards and timeline items are keyboard-focusable button-like controls');

const helperStart=html.indexOf('function openGlobalStudentDetailTarget(studentId,targetId){');
const helperEnd=html.indexOf('const globalStudentDetail=',helperStart);
assert.ok(helperStart>=0&&helperEnd>helperStart,'a shared detail navigation helper is installed');
const helperSource=html.slice(helperStart,helperEnd);
let openedStudent='';
const clickedTargets=[];
const navButtons=targets.map(([target])=>({
 dataset:{profileTarget:target},
 click(){clickedTargets.push(target);}
}));
const sandbox={
 window:{studentHistory(id){openedStudent=String(id);}},
 $(selector){
  return selector==='#studentProfileNav'?{
   querySelectorAll(){return navButtons;}
  }:null;
 }
};
vm.createContext(sandbox);
vm.runInContext(helperSource,sandbox);
for(const [target] of targets){
 assert.equal(sandbox.openGlobalStudentDetailTarget('student-001',target),true,
  'card navigation succeeds for '+target);
 assert.equal(openedStudent,'student-001','the exact selected student is opened');
 assert.equal(clickedTargets.at(-1),target,'the existing matching profile navigation button is activated');
}
assert.equal(sandbox.openGlobalStudentDetailTarget('',targets[0][0]),false,
 'an empty student ID cannot open or alter a profile');
assert.equal(sandbox.openGlobalStudentDetailTarget('student-001','unknown-panel'),false,
 'a missing panel target is rejected instead of opening an unrelated section');
assert.doesNotMatch(helperSource,/\bdb\.|\bsave\s*\(/,
 'opening a summary card only navigates; it does not write student data');

const listenersStart=html.indexOf("const globalStudentDetail=$('#globalStudentSearchDetail');");
const listenersEnd=html.indexOf('// Refresh the leadership view',listenersStart);
assert.ok(listenersStart>=0&&listenersEnd>listenersStart,'global summary click and keyboard listeners are installed');
const listeners=html.slice(listenersStart,listenersEnd);
assert.ok(listeners.includes("addEventListener('click'")&&listeners.includes('openGlobalStudentDetailTarget('),
 'touch and pointer activation open the matching details');
assert.ok(listeners.includes("addEventListener('keydown'")&&listeners.includes("event.key!=='Enter'&&event.key!==' '")&&listeners.includes('event.preventDefault()'),
 'Enter and Space keyboard activation are supported without page scrolling');
assert.ok(listeners.includes("event.target.closest('[data-global-student-open-profile]')"),
 'the existing full-profile button remains independently available');

const cssStart=html.indexOf('.global-student-search-kpi[data-global-student-target]');
assert.ok(cssStart>=0,'interactive cards have a visible hover and focus treatment');
const workflow=fs.readFileSync('.github/workflows/build-apk.yml','utf8');
assert.ok(workflow.includes('node tests/clickable-student-summary-stage44.test.cjs'),
 'the regression test is included in the Android build workflow');

console.log('PASS: student summary cards, latest action and recent activities open the matching student details by touch or keyboard without changing records.');
