'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');

const detailsStart=html.indexOf('<details class="home-secondary-disclosure" id="absenceStageDetails">');
const detailsEnd=html.indexOf('</details>',detailsStart);
assert.ok(detailsStart>=0&&detailsEnd>detailsStart,
  'the existing absence-stage dashboard remains inside a progressive-disclosure panel');
const details=html.slice(detailsStart,detailsEnd);
assert.ok(!/^<details[^>]*\sopen(?:\s|>)/.test(details),
  'the heavier legal follow-up analysis stays collapsed on initial Home load');
assert.ok(details.includes('افتح للتحليل'),
  'the collapsed summary does not display a misleading zero count before analysis');
for(const id of ['absenceStageDashboardHeading','absenceStageAlertCount','absenceStageDashboard','absenceStageDashboardList'])
  assert.ok(details.includes('id="'+id+'"'),'existing absence-stage target remains available: '+id);
assert.ok(details.includes('المادة 17 للتكرار الشهري')&&details.includes('المادة 21 للغياب المتواصل'),
  'the two independent legal workflows remain clearly distinguished');

const scriptStart=html.indexOf('<script');
const scriptOpen=html.indexOf('>',scriptStart);
const scriptEnd=html.indexOf('</script>',scriptOpen);
assert.ok(scriptStart>=0&&scriptOpen>scriptStart&&scriptEnd>scriptOpen,'the inline application script exists');
const js=html.slice(scriptOpen+1,scriptEnd);
const refreshStart=js.indexOf('function refreshHomeDisclosure(target){');
const refreshEnd=js.indexOf('\nfunction renderSmartDashboard',refreshStart);
assert.ok(refreshStart>=0&&refreshEnd>refreshStart,'the Home progressive-disclosure dispatcher is present');
const refresh=js.slice(refreshStart,refreshEnd);
assert.ok(refresh.includes("}else if(target==='absenceStages'){") &&
  refresh.includes("if(!$('#absenceStageDetails')?.open)return;") &&
  refresh.includes('renderAbsenceStageDashboard();'),
  'absence-stage analysis runs only when its own details panel is open');
assert.ok(js.includes("$('#absenceStageDetails')?.addEventListener('toggle',()=>refreshHomeDisclosure('absenceStages'));"),
  'opening the legal follow-up disclosure triggers the lazy renderer');

const lazyRender="if(activePage==='home'&&$('#absenceStageDetails')?.open)renderAbsenceStageDashboard();";
assert.ok(js.includes(lazyRender),
  'Home refreshes the analysis only while the user has chosen to keep its panel open');
assert.ok(!js.includes("if(activePage==='home')renderAbsenceStageDashboard();"),
  'the previous unconditional analysis on every Home render is removed');

const dashboardStart=js.indexOf('function renderAbsenceStageDashboard(){');
const dashboardEnd=js.indexOf('\nfunction renderAbsenceFollowup(){',dashboardStart);
assert.ok(dashboardStart>=0&&dashboardEnd>dashboardStart,'the original two-article dashboard renderer remains intact');
const dashboard=js.slice(dashboardStart,dashboardEnd);
assert.ok(dashboard.includes('getUnjustifiedStreaks().filter(item=>Number(item.days)>=4)'),
  'continuous absence analysis retains its four-day threshold');
assert.ok(dashboard.includes('getMonthlyUnjustifiedOccurrences(dateISO().slice(0,7))'),
  'monthly recurrence analysis remains independent and date-scoped');
assert.ok(dashboard.includes('absenceStageCurrentStatus(streak)') &&
  dashboard.includes('renderMonthlyAbsenceDateDetails(item)'),
  'both existing status and monthly date explanations are preserved');
assert.ok(dashboard.includes('data-open-absence-doc=') &&
  dashboard.includes('bindAbsenceDocumentButtons(box)'),
  'existing review/print-document actions remain wired');
assert.ok(!/db\.(attendance|documents|students)\.(?:push|splice|pop|shift)\s*\(/.test(dashboard),
  'the read-only dashboard never creates or deletes student or attendance records');

let currentPage='home',panelOpen=false,renderCount=0;
const sandbox={
  document:{querySelector:()=>({id:currentPage})},
  dateISO:()=> '2026-12-06',
  $:selector=>selector==='#absenceStageDetails'?{open:panelOpen}:null,
  renderAbsenceStageDashboard:()=>{renderCount++;}
};
vm.createContext(sandbox);
vm.runInContext(refresh,sandbox);
sandbox.refreshHomeDisclosure('absenceStages');
assert.equal(renderCount,0,'a closed panel performs no legal follow-up analysis');
panelOpen=true;
sandbox.refreshHomeDisclosure('absenceStages');
assert.equal(renderCount,1,'opening the panel triggers the analysis exactly on demand');
currentPage='students';
sandbox.refreshHomeDisclosure('absenceStages');
assert.equal(renderCount,1,'a background toggle cannot trigger Home analysis from another page');

assert.ok(gradle.includes("versionName '2.6'"),'the public app version remains 2.6');
assert.ok(gradle.includes('versionCode 82'),'the preview remains an update-compatible 2.6 build');
assert.ok(gradle.includes("versionNameSuffix '-stage68-preview'") &&
  gradle.includes("manifestPlaceholders = [appLabel: 'مُشرِفي - معاينة 68']"),
  'the next preview is clearly labelled Stage 68');

console.log('PASS: Stage 68 lazy legal absence analysis, Stage 17/21 separation, existing document actions and read-only data contract.');
