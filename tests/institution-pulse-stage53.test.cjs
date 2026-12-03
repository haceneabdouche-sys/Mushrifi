const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');
const workflow=fs.readFileSync('.github/workflows/build-apk.yml','utf8');

const start=html.indexOf('function buildHomeLeadershipPulseModel(');
const end=html.indexOf('function renderHomeLeadershipPulse(',start);
assert.ok(start>=0&&end>start,'live leadership pulse model is isolated and testable');

const sandbox={Date,Intl,Number,String,Array,Math};
vm.createContext(sandbox);
vm.runInContext(html.slice(start,end),sandbox);

const today='2026-12-03';
const urgent=sandbox.buildHomeLeadershipPulseModel({
 tasks:[{priority:'urgent',title:'غياب يحتاج معالجة',detail:'تلميذ ينتظر المراجعة'}],
 totalTasks:3,summonsNext24h:1,agendaToday:0
},today,new Date('2026-12-03T09:00:00').getTime());
assert.equal(urgent.level,'urgent');
assert.equal(urgent.urgent,1);
assert.equal(urgent.total,3);

const attention=sandbox.buildHomeLeadershipPulseModel({
 tasks:[{priority:'high',title:'مراجعة ملف'}],totalTasks:1
},today,new Date('2026-12-03T14:00:00').getTime());
assert.equal(attention.level,'attention');
assert.equal(attention.urgent,0);

const upcoming=sandbox.buildHomeLeadershipPulseModel({
 tasks:[{priority:'normal',title:'متابعة قريبة'}],totalTasks:1
},today,new Date('2026-12-03T18:00:00').getTime());
assert.equal(upcoming.level,'upcoming');

const clear=sandbox.buildHomeLeadershipPulseModel({tasks:[],totalTasks:0},today,0);
assert.equal(clear.level,'clear');
assert.equal(clear.urgent,0);

assert.ok(html.includes('id="homePulseRadar"'),'the new radar is present in the existing home command center');
assert.ok(html.includes('id="homePulseRadarUrgentCount"'),'the radar displays the actual urgent task count');
assert.ok(html.includes('id="homePulseRadarCaption"'),'the radar caption is state-aware');
assert.equal((html.match(/id="homePulseRadar"/g)||[]).length,1,'radar root ID is unique');
assert.equal((html.match(/id="homePulseRadarUrgentCount"/g)||[]).length,1,'radar count ID is unique');
assert.ok(html.includes("radar.dataset.level=model.level"),'radar glow follows the real attention state');
assert.ok(html.includes("put('homePulseRadarUrgentCount',model.urgent)"),'rendering writes the calculated urgent count');
assert.ok(html.includes('aria-label="نبض المؤسسة:'),'the radar is accessible to assistive technologies');
assert.ok(html.includes('@keyframes mushrifiPulseSweep'),'the scanning sweep has its own motion');
assert.ok(html.includes('@media(prefers-reduced-motion:reduce)'),'motion is disabled for reduced-motion preferences');
assert.ok(html.includes('id="homeDailyCommandCenter"'),'Stage 53 reuses the existing daily command center');

assert.match(gradle,/versionCode\s+80/,'Android build number advances for a compatible patch update');
assert.ok(gradle.includes("versionName '2.6'"),'public product version remains 2.6');
assert.ok(workflow.includes('Run Stage 53 institution pulse radar tests'));
assert.ok(workflow.includes("github.event.pull_request.head.ref == 'feature/institution-pulse-stage53'"));
assert.ok(workflow.includes("github.event.pull_request.base.ref == 'feature/data-protection-smart-restore-stage52'"));

console.log('PASS: Stage 53 live institution pulse radar, urgent-count binding, state colors, accessible labeling, reduced-motion support and build version 80.');
