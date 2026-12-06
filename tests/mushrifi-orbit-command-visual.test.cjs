const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
assert.ok(html.includes('id="mushrifiOrbit"'),'orbit command visual is mounted on home');
assert.ok(html.includes('id="mushrifiOrbitTotal"'),'live total metric exists');
assert.ok(html.includes('id="mushrifiOrbitUrgent"'),'urgent metric exists');
assert.ok(html.includes('id="mushrifiOrbitAppointments"'),'appointment metric exists');
assert.ok(html.includes('id="mushrifiOrbitFollowups"'),'follow-up metric exists');
assert.ok(html.includes("put('mushrifiOrbitTotal',model.total.toLocaleString('ar-DZ'))"),'total is bound to the existing daily leadership model');
assert.ok(html.includes("put('mushrifiOrbitUrgent',model.urgent.toLocaleString('ar-DZ'))"),'urgent metric is live-bound');
assert.ok(html.includes("put('mushrifiOrbitAppointments',model.appointments.toLocaleString('ar-DZ'))"),'appointments are live-bound');
assert.ok(html.includes("put('mushrifiOrbitFollowups',model.high.toLocaleString('ar-DZ'))"),'follow-ups are live-bound');
assert.ok(html.includes("openHomeCommandTarget('tasks')"),'urgent node opens daily tasks');
assert.ok(html.includes("openHomeCommandTarget('appointments')"),'appointments node opens agenda');
assert.ok(html.includes("openHomeCommandTarget('students')"),'follow-up node opens student review');
assert.ok(html.includes('@media(prefers-reduced-motion:reduce){.mushrifi-orbit-ring{animation:none!important}'),'reduced-motion accessibility is respected');
assert.ok(html.includes('@media print{.mushrifi-orbit{display:none!important}'),'visual ornament is excluded from print');
assert.ok(html.includes('لا توجد مهام مسجلة'),'empty-state messaging is defined');
console.log('PASS: Mushrifi Orbit Command visual, live metrics, actionable nodes, reduced-motion and print behavior.');

const vm=require('node:vm');
const modelStart=html.indexOf('function buildHomeLeadershipPulseModel(snapshot,today,nowValue){');
const modelEnd=html.indexOf('function renderHomeLeadershipPulse(snapshot,today,nowValue){',modelStart);
assert.ok(modelStart>=0&&modelEnd>modelStart,'existing leadership model is present for live metrics');
const sandbox={Array,Date,Intl,Math,Number,String,Object};
vm.createContext(sandbox);
vm.runInContext(html.slice(modelStart,modelEnd),sandbox);
const snapshot={
 tasks:[
  {priority:'urgent',title:'معالجة غياب متكرر',detail:'ملف تلميذ'},
  {priority:'high',title:'مراجعة ملف',detail:'قسم 2'},
  {priority:'normal',title:'متابعة وثيقة',detail:'استقبال'}
 ],
 totalTasks:3,unlinkedPending:2,unlinkedSummons:1,
 followupReviews:{unlinked:1},summonsNext24h:1,agendaToday:2
};
const before=JSON.stringify(snapshot);
const model=sandbox.buildHomeLeadershipPulseModel(snapshot,'2026-12-04',Date.parse('2026-12-04T09:00:00+01:00'));
assert.equal(model.total,3,'total comes from the existing daily task model');
assert.equal(model.urgent,1,'urgent count is computed without a new data source');
assert.equal(model.high,1,'high-priority count is preserved');
assert.equal(model.appointments,3,'appointments combine existing summons and agenda metrics');
assert.equal(model.unlinked,4,'unlinked identity warnings remain visible in the source model');
assert.equal(model.level,'urgent','priority state derives from existing records');
assert.equal(model.nextTitle,'معالجة غياب متكرر','next action is the model’s original top item');
assert.equal(JSON.stringify(snapshot),before,'the orbit model does not mutate source records');
assert.ok(html.includes('id="mushrifi-sapphire-orbit-final"'),'Sapphire layer is appended as a presentation-only stylesheet');
assert.ok(html.includes('.student-profile-hub-head h2'),'student profile details receive the Sapphire palette');
assert.ok(html.includes('id="mushrifiOrbit"'),'orbit is present in the live home page');
assert.ok(html.includes('put(\'mushrifiOrbitTotal\',model.total.toLocaleString(\'ar-DZ\'))'),'live total is bound from the existing model');
assert.ok(html.includes('prefers-reduced-motion:reduce'),'reduced-motion preference remains supported');
assert.ok(html.includes('@media print{.mushrifi-orbit{display:none!important}'),'the decorative orbit is excluded from printed reports');
console.log('PASS: Orbit live-model parity, read-only behavior, Sapphire student profile, accessibility and print regression.');


// Stage 66: guard screenshot-level layout and untouched data/licensing controls.
require('./screenshot-ui-polish-stage66.test.cjs');
