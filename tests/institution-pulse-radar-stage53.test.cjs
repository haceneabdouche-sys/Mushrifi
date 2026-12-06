const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('android/app/src/main/assets/index.html', 'utf8');
const gradle = fs.readFileSync('android/app/build.gradle', 'utf8');
const dateStart = html.indexOf('function smartDashboardDateShift(');
const dateEnd = html.indexOf('function smartDashboardMonthWindows(', dateStart);
const sectionStart = html.indexOf('function institutionPulseRecordSectionLabel(record){');
const modelStart = html.indexOf('function buildInstitutionPulseModel(records,today){');
const modelEnd = html.indexOf('function renderInstitutionPulseRadar(today){', modelStart);
assert.ok(dateStart >= 0 && dateEnd > dateStart);
assert.ok(modelStart >= 0 && modelEnd > modelStart);
const sandbox = {Array, Date, Intl, Map, Math, Number, Object, String};
vm.createContext(sandbox);
vm.runInContext(html.slice(dateStart, dateEnd) + String.fromCharCode(10) + html.slice(sectionStart, modelStart) + String.fromCharCode(10) + html.slice(modelStart, modelEnd), sandbox);
const rows = [
 {id:'p1',date:'2026-11-21',type:'غياب'},
 {id:'p2',date:'2026-11-21',type:'تأخر'},
 {id:'a1',date:'2026-11-28',type:'غياب'},
 {id:'a2',date:'2026-11-28',type:' غياب '},
 {id:'l1',date:'2026-11-28',type:'تأخر'},
 {id:'a3',date:'2026-12-01',type:'غياب'},
 {id:'l2',date:'2026-12-03',type:'تأخر'},
 {id:'x',date:'2026-12-02',type:'مخالفة'}
];
const before = JSON.stringify(rows);
const model = sandbox.buildInstitutionPulseModel(rows, '2026-12-03');
assert.equal(model.ok, true);
assert.equal(model.days.length, 7);
assert.equal(model.currentAbsences, 3);
assert.equal(model.currentLateness, 2);
assert.equal(model.currentTotal, 5);
assert.equal(model.previousTotal, 2);
assert.equal(model.trendLabel, 'زيادة 3 سجل');
assert.equal(model.days.find(day => day.date === '2026-11-28').absences, 2);
assert.equal(model.days.find(day => day.date === '2026-12-02').total, 0);
assert.equal(JSON.stringify(rows), before);
assert.equal(sandbox.buildInstitutionPulseModel(rows, 'bad-date').ok, false);
assert.ok(html.includes('id="institutionPulseRadar"'));
assert.ok(html.includes('renderInstitutionPulseRadar(overview.date);'));
assert.ok(html.includes('data-pulse-record-id'));
assert.ok(html.includes('data-pulse-student-id'));
assert.ok(html.includes('prefers-reduced-motion:reduce'));
assert.match(gradle, /versionCode\s+82/);
assert.ok(gradle.includes("versionName '2.6'"));
console.log('PASS: Stage 53 institution pulse radar data model, weekly comparison, drill-down hooks and accessibility.');
