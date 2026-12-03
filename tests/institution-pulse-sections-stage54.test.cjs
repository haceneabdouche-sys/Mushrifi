const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('android/app/src/main/assets/index.html', 'utf8');
const gradle = fs.readFileSync('android/app/build.gradle', 'utf8');
const dateStart = html.indexOf('function smartDashboardDateShift(');
const dateEnd = html.indexOf('function smartDashboardMonthWindows(', dateStart);
const sectionStart = html.indexOf('function institutionPulseRecordSectionLabel(');
const sectionEnd = html.indexOf('function renderInstitutionPulseRadar(today){', sectionStart);
assert.ok(dateStart >= 0 && dateEnd > dateStart, 'date helpers are available');
assert.ok(sectionStart >= 0 && sectionEnd > sectionStart, 'section model and filter helpers are available');

const roster = {
 s1: {id:'s1', group:'أولى ثانوي · جذع مشترك علوم 1'},
 s2: {id:'s2', group:'ثانية ثانوي · آداب 2'}
};
const sandbox = {
 Array, Date, Intl, Map, Math, Number, Object, String, Set,
 student: id => roster[String(id)] || null,
 attendanceGroupLabel: item => item.group
};
vm.createContext(sandbox);
vm.runInContext(html.slice(dateStart, dateEnd) + '\n' + html.slice(sectionStart, sectionEnd), sandbox);

const rows = [
 {id:'previous', date:'2026-11-21', type:'غياب', student:'s1'},
 {id:'a1', date:'2026-11-28', type:'غياب', student:'s1'},
 {id:'a2', date:'2026-11-28', type:' غياب ', student:'s1'},
 {id:'l1', date:'2026-11-28', type:'تأخر', student:'s2'},
 {id:'a3', date:'2026-12-01', type:'غياب', student:'s1'},
 {id:'l2', date:'2026-12-02', type:'تأخر', student:'s2'},
 {id:'unknown', date:'2026-12-02', type:'غياب', class:'ثالثة ثانوي · رياضي'},
 {id:'ignored', date:'2026-12-02', type:'مخالفة', student:'s1'}
];
const before = JSON.stringify(rows);
const model = sandbox.buildInstitutionPulseModel(rows, '2026-12-03');
assert.equal(model.ok, true);
assert.equal(model.currentAbsences, 4);
assert.equal(model.currentLateness, 2);
assert.equal(model.currentTotal, 6);
assert.deepEqual(JSON.parse(JSON.stringify(model.sections)), [
 {label:'أولى ثانوي · جذع مشترك علوم 1', absences:3, lateness:0, total:3},
 {label:'ثانية ثانوي · آداب 2', absences:0, lateness:2, total:2},
 {label:'ثالثة ثانوي · رياضي', absences:1, lateness:0, total:1}
]);
assert.equal(JSON.stringify(rows), before, 'section analytics never mutate source attendance records');

const selectedDay = model.days.find(day => day.date === '2026-11-28');
assert.equal(selectedDay.records.length, 3);
assert.equal(sandbox.filterInstitutionPulseRecordsBySection(selectedDay.records, 'أولى ثانوي · جذع مشترك علوم 1').length, 2);
assert.equal(sandbox.filterInstitutionPulseRecordsBySection(selectedDay.records, 'ثانية ثانوي · آداب 2').length, 1);
assert.equal(sandbox.filterInstitutionPulseRecordsBySection(selectedDay.records, '').length, 3, 'the all-sections view preserves every record');
assert.equal(sandbox.filterInstitutionPulseRecordsBySection(selectedDay.records, 'قسم غير موجود').length, 0);
assert.equal(sandbox.buildInstitutionPulseModel(rows, 'not-a-date').ok, false);

for (const marker of [
 'id="institutionPulseSections"',
 'data-pulse-section',
 'institutionPulseSelectedSection',
 'filterInstitutionPulseRecordsBySection(selected.records,institutionPulseSelectedSection)',
 'اختر قسمًا لتصفية سجلات اليوم المحدد',
 'المصدر: سجلات المتابعة المحفوظة',
 'aria-pressed='
]) assert.ok(html.includes(marker), 'missing section compass UI marker: ' + marker);
assert.ok(html.includes('.institution-pulse-section[aria-pressed="true"]'), 'active section is visibly highlighted');
assert.ok(html.includes('@media(max-width:620px)'), 'the section compass has a compact mobile layout');
assert.match(gradle, /versionCode\s+81/);
assert.ok(gradle.includes("versionName '2.6'"));
console.log('PASS: Stage 54 read-only section compass, section grouping, previous-week exclusion, cross-filtering, empty states, and Android 2.6 patch compatibility.');
