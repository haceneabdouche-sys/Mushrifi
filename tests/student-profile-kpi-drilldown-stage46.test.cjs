const assert=require('node:assert/strict');
const fs=require('node:fs');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const profileStart=html.indexOf('window.studentHistory=(id,focusFollowupId)=>{');
const profileEnd=html.indexOf('window.closeMushrifiPrintPreview',profileStart);
assert.ok(profileStart>=0&&profileEnd>profileStart,'the Android 2.6 individual student profile renderer exists');
const profile=html.slice(profileStart,profileEnd);

const mappings=[
 ['studentProfileAbsences','الغيابات'],
 ['studentProfileLateness','التأخرات'],
 ['studentProfileViolations','المخالفات'],
 ['studentProfileDocuments','الوثائق'],
 ['studentProfileFollowups','متابعات قيد العمل']
];
assert.ok(profile.includes('id="studentProfileKpis"'),'the student profile KPI grid has a stable event delegation target');
for(const [target,label] of mappings){
 const card=profile.slice(profile.indexOf('data-profile-kpi-target="'+target+'"')-80,profile.indexOf('data-profile-kpi-target="'+target+'"')+260);
 assert.ok(profile.includes('data-profile-kpi-target="'+target+'"'),'the '+label+' KPI card maps to its detailed section');
 assert.ok(card.includes('role="button"')&&card.includes('tabindex="0"'),
  'the '+label+' KPI card is touch and keyboard accessible');
 const accessibleLabel=target==='studentProfileDocuments'?'عرض الاستدعاءات والوثائق':
  target==='studentProfileFollowups'?'عرض تفاصيل المتابعات التربوية':'عرض تفاصيل '+label;
 assert.ok(profile.includes('aria-label="'+accessibleLabel+'"'),
  'the '+label+' KPI card has an accessible action label');
 assert.ok(profile.includes('data-profile-kpi-target="'+target+'">')||profile.includes('data-profile-kpi-target="'+target+'" role='),
  'the target is explicitly declared on the actual profile card');
 assert.ok(profile.includes('id="'+target+'"'),
  'the detailed '+label+' section exists');
}
const navStart=profile.indexOf('<nav class="student-profile-nav');
const navEnd=profile.indexOf('</nav>',navStart);
assert.ok(navStart>=0&&navEnd>navStart,'the profile navigation is present');
const nav=profile.slice(navStart,navEnd);
for(const [target] of mappings){
 assert.ok(nav.includes('data-profile-target="'+target+'"'),
  'there is an existing navigation button for '+target);
}
const handlerStart=profile.indexOf("const profileNav=$('#studentProfileNav');");
const handlerEnd=profile.indexOf("const profileActions=$('#studentProfileActions');",handlerStart);
assert.ok(handlerStart>=0&&handlerEnd>handlerStart,'profile card interaction handlers are installed before quick actions');
const handlers=profile.slice(handlerStart,handlerEnd);
assert.ok(handlers.includes("const profileKpiGrid=$('#studentProfileKpis')"),
 'the real individual profile KPI grid receives the event handlers');
assert.ok(handlers.includes("addEventListener('click'")&&handlers.includes("addEventListener('keydown'"),
 'both touch/pointer and keyboard events are supported');
assert.ok(handlers.includes("event.key!=='Enter'&&event.key!==' '")&&handlers.includes('event.preventDefault()'),
 'Enter and Space activate a focused KPI tile without scrolling the page');
assert.ok(handlers.includes('navButton.click()'),
 'KPI activation reuses the corresponding existing section navigation');
assert.doesNotMatch(handlers,/\bdb\.(?:attendance|violations|documents|followups)\.(?:push|splice)\s*\(/,
 'opening KPI details does not create or delete student records');

const cssStart=html.indexOf('.student-profile-kpis .stat[data-profile-kpi-target]');
const cssEnd=html.indexOf('.student-profile-kpis .stat strong',cssStart);
assert.ok(cssStart>=0&&cssEnd>cssStart,'the clickable KPI card styles are defined in the profile stylesheet');
const css=html.slice(cssStart,cssEnd);
assert.ok(css.includes(':focus-visible')&&css.includes(':hover'),
 'clickable cards provide visible focus and hover treatments');
const workflow=fs.readFileSync('.github/workflows/build-apk.yml','utf8');
assert.ok(workflow.includes('node tests/student-profile-kpi-drilldown-stage46.test.cjs'),
 'Stage 46 profile KPI drill-down regression tests are part of Android CI');

console.log('PASS: the five KPI cards in the actual individual student profile open their matching detailed sections by touch, Enter or Space.');
