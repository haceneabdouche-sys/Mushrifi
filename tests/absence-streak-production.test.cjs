const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('android/app/src/main/assets/index.html', 'utf8');

const helperStart = html.indexOf('function scheduledHoursForGroupDate(group,date){');
const helperEnd = html.indexOf('function scheduledHoursForStudentDate', helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, 'production timetable-hours helper exists');
const helperSource = html.slice(helperStart, helperEnd);

let timetable = {};
const helperContext = {
  attendanceWeekdays: [['sun'], ['mon'], ['tue'], ['wed'], ['thu']],
  timetableForGroup: () => timetable,
  dateFromISO: value => {
    const [year, month, day] = String(value).split('-').map(Number);
    return new Date(year, month - 1, day, 12, 0, 0);
  }
};
vm.createContext(helperContext);
vm.runInContext(helperSource, helperContext);

const hoursFor = date => vm.runInContext(
  "scheduledHoursForGroupDate({key:'group-1'}, '" + date + "')",
  helperContext
);

timetable = { sun: 6, mon: 5 };
assert.equal(hoursFor('2026-11-29'), 6, 'a configured Sunday timetable value is used');
assert.equal(hoursFor('2026-11-30'), 5, 'a configured Monday timetable value is used');
timetable = { mon: 5 };
assert.equal(hoursFor('2026-11-29'), null, 'a missing timetable weekday is unknown, not a zero-hour school day');
timetable = { sun: 0 };
assert.equal(hoursFor('2026-11-29'), 0, 'an explicitly configured zero-hour day remains a non-school day');
timetable = { sun: '' };
assert.equal(hoursFor('2026-11-29'), null, 'a blank timetable field is unknown');
timetable = { sun: 'invalid' };
assert.equal(hoursFor('2026-11-29'), null, 'a malformed timetable field is unknown');
timetable = {};
assert.equal(hoursFor('2026-11-29'), null, 'an empty timetable is unknown');

// Execute the exact production streak implementation with deterministic local data.
const streakStart = html.indexOf('function getUnjustifiedStreaks(){');
const workflowMarker = html.indexOf('function absenceWorkflowGroupKey', streakStart);
const streakEnd = workflowMarker < 0 ? -1 : html.lastIndexOf('\n', workflowMarker);
assert.ok(streakStart >= 0 && streakEnd > streakStart, 'production consecutive-absence function exists');
const streakSource = html.slice(streakStart, streakEnd);

const studentRecord = { id: 'student-1' };
const runtime = {
  db: { attendance: [] },
  cache: { today: '2026-11-18', streaks: null },
  schedule: {},
  holidays: [],
  getAbsenceAnalysisCache: () => runtime.cache,
  student: id => String(id) === studentRecord.id ? studentRecord : null,
  parseHours: value => Number(value) || 0,
  scheduledHoursForStudentDate: (_student, date) =>
    Object.prototype.hasOwnProperty.call(runtime.schedule, date) ? runtime.schedule[date] : 6,
  isSchoolHolidayDate: date =>
    runtime.holidays.some(range => range.start <= date && date <= range.end),
  dateFromISO: value => {
    const [year, month, day] = String(value).split('-').map(Number);
    return new Date(year, month - 1, day, 12, 0, 0);
  },
  calendarDaysBetween: (a, b) => Math.round(
    (new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000
  )
};
vm.createContext(runtime);
vm.runInContext(streakSource, runtime);

function absence(date, extra = {}) {
  return { student: studentRecord.id, type: 'غياب', justified: 'غير مبرر', hours: 6, date, ...extra };
}
function run(rows, schedule = {}, holidays = []) {
  runtime.db.attendance = rows;
  runtime.schedule = schedule;
  runtime.holidays = holidays;
  runtime.cache = { today: '2026-11-18', streaks: null };
  return JSON.parse(vm.runInContext('JSON.stringify(getUnjustifiedStreaks())', runtime));
}

const weekendStreak = run([
  absence('2026-11-12'), // Thursday
  absence('2026-11-15'), // Sunday
  absence('2026-11-16'),
  absence('2026-11-17'),
  absence('2026-11-18')
]);
assert.equal(weekendStreak.length, 1);
assert.equal(weekendStreak[0].start, '2026-11-12');
assert.equal(weekendStreak[0].days, 7, 'Friday and Saturday remain included in calendar-day duration');

const unknownSchoolDay = run([
  absence('2026-11-16'),
  absence('2026-11-18')
], { '2026-11-17': null });
assert.equal(unknownSchoolDay.length, 1);
assert.equal(unknownSchoolDay[0].start, '2026-11-18');
assert.equal(unknownSchoolDay[0].days, 1, 'an unknown timetable weekday cannot silently extend a previous absence streak');

const explicitNonSchoolDay = run([
  absence('2026-11-16'),
  absence('2026-11-18')
], { '2026-11-17': 0 });
assert.equal(explicitNonSchoolDay.length, 1);
assert.equal(explicitNonSchoolDay[0].start, '2026-11-16');
assert.equal(explicitNonSchoolDay[0].days, 3, 'an explicitly non-school weekday is counted in calendar duration without requiring an absence record');

console.log('PASS: production absence-streak logic, weekend duration, and incomplete timetable handling are covered.');
