const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('android/app/src/main/assets/index.html', 'utf8');

function extract(startMarker, endMarker) {
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker, start + startMarker.length);
  assert.ok(start >= 0 && end > start, 'Expected source block: ' + startMarker);
  return html.slice(start, end);
}

const dashboard = extract('function renderAbsenceStageDashboard(){', 'function renderAbsenceFollowup()');
const followup = extract('function renderAbsenceFollowup(){', 'function renderSchoolHolidays()');
const documents = extract('function renderAbsenceWorkflowBoard(){', 'function absenceStageLabel(');

for (const [name, source] of [['home dashboard', dashboard], ['settings follow-up', followup]]) {
  assert.ok(source.includes('absence-rule-section article21-rule'), name + ' has a separate Article 21 section');
  assert.ok(source.includes('absence-rule-section article17-rule'), name + ' has a separate Article 17 section');
  assert.ok(source.includes('المادة 21'), name + ' labels continuous absence as Article 21');
  assert.ok(source.includes('المادة 17'), name + ' labels monthly recurrence as Article 17');
  assert.ok(source.includes('ليس عدد أيام غياب متتالية') || source.includes('ولا تعني أياماً متتالية') || source.includes('ليس مدة غياب متواصل'), name + ' explains that monthly dates are not a continuous streak');
}

assert.ok(documents.includes('const monthlyOrdered=ordered.filter(isArticle17)'), 'document workflow separates Article 17 groups');
assert.ok(documents.includes('const continuousOrdered=ordered.filter(records=>!isArticle17(records))'), 'document workflow separates Article 21 groups');
assert.ok(documents.includes('المادة 21 — ملفات الغياب المتواصل'), 'documents heading identifies Article 21');
assert.ok(documents.includes('المادة 17 — إنذارات التكرار الشهري'), 'documents heading identifies Article 17');
assert.ok(documents.includes('لا تتبع مراحل الإشعار الأول والثاني أو الإعذار المضمون'), 'Article 17 documents are not shown as Article 21 escalation stages');

assert.ok(html.includes('متابعة الغياب: مساران مستقلان'), 'home entry point announces two independent paths');
assert.ok(html.includes('فصل المادة 17 عن المادة 21'), 'settings page announces the separation');
assert.ok(html.includes('id="absenceStageDashboardList"'), 'existing home dashboard target ID is preserved');
assert.ok(html.includes('id="absenceFollowup"'), 'existing settings target ID is preserved');
assert.ok(html.includes('id="absenceWorkflowBoard"'), 'existing document workflow target ID is preserved');
assert.ok(html.includes('renderMonthlyAbsenceDateDetails(item)'), 'expandable source dates remain accessible');

console.log('PASS: Articles 17 and 21 are presented as separate paths in home, settings, and document follow-up.');
