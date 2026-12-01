const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

process.env.TZ='Africa/Algiers';
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');

const helperStart=html.indexOf('function getYesterdayAbsenceRecords(records,today){');
const helperEnd=html.indexOf('function openDailyDashboardTask(button){',helperStart);
assert.ok(helperStart>=0&&helperEnd>helperStart,'yesterday queue helpers and safe processing route exist before dashboard actions');
const helperSource=html.slice(html.indexOf('function smartDashboardDateShift('),helperEnd);
const sandbox={
 Date,Map,Set,Number,String,Array,Math,
 $:()=>null,
 smartDashboardValidDate(v){return /^\d{4}-\d{2}-\d{2}$/.test(String(v||''))&&this.smartDashboardDateShift(v,0)===v;},
 $:()=>null,
 document:{querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null},
 db:{attendance:[],students:[]},
 student:id=>null,attendanceGroupLabel:st=>st.class||'',
 esc:value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])),
 orderedRecords:()=>[],showMushrifiWorkspace:()=>true,go:()=>{},
 attendanceLogPage:0,ATTENDANCE_LOG_PAGE_SIZE:40,licenseReadOnly:false,
 alert:()=>{},window:{editAttendance:()=>{}},CSS:{escape:value=>String(value)}
};
vm.createContext(sandbox);
vm.runInContext(helperSource,sandbox);

const sample=[
 {id:'a1',date:'2026-11-30',type:'غياب',student:'s1',justified:'قيد التبرير',class:'1'},
 {id:'a2',date:'2026-11-30',type:' غياب ',student:'s2',justified:'غير مبرر',class:'1'},
 {id:'a3',date:'2026-11-30',type:'تأخر',student:'s1',justified:'غير مبرر'},
 {id:'a4',date:'2026-11-30',type:'حضور',student:'s3'},
 {id:'a5',date:'2026-12-01',type:'غياب',student:'s4'},
 {id:'a6',date:'2026-11-29',type:'غياب',student:'s5'},
 {id:'a7',date:'2026-11-30',type:'غياب',student:'orphan',studentName:'تلميذ غير مرتبط'}
];
const original=JSON.stringify(sample);
const result=sandbox.getYesterdayAbsenceRecords(sample,'2026-12-01');
assert.equal(result.date,'2026-11-30','yesterday is calculated from the current local calendar date');
assert.deepEqual(JSON.parse(JSON.stringify(result.items.map(x=>x.id))),['a7','a1','a2'],'only absences dated yesterday appear, with unclassified identity-review records first');
assert.equal(JSON.stringify(sample),original,'the daily review queue does not mutate attendance records');
assert.deepEqual(JSON.parse(JSON.stringify(sandbox.getYesterdayAbsenceRecords(sample,'2026-03-01').date)),'2026-02-28','date arithmetic handles a month boundary and leap-year-safe calendar rules');
assert.equal(sandbox.getYesterdayAbsenceRecords(sample,'2026-01-01').date,'2025-12-31','date arithmetic handles the year boundary');
assert.deepEqual(JSON.parse(JSON.stringify(sandbox.getYesterdayAbsenceRecords(sample,'invalid'))),{date:'',items:[]},'invalid current dates yield a safe empty list');

const markupStart=html.indexOf('<section class="panel yesterday-absence-review" id="yesterdayAbsenceReview"');
const markupEnd=html.indexOf('</section>',markupStart);
assert.ok(markupStart>=0&&markupEnd>markupStart,'the yesterday absence queue is visible as a home page panel');
const markup=html.slice(markupStart,markupEnd);
for(const id of ['yesterdayAbsenceDate','yesterdayAbsenceCount','yesterdayAbsenceQueue'])assert.ok(markup.includes('id="'+id+'"'),'yesterday queue element exists: '+id);
assert.ok(markup.includes('غيابات الأمس — للمراجعة اليوم'),'the panel explains the yesterday-to-today review workflow');
assert.ok(markup.includes('data-yesterday-absence-id='),'each record has a dedicated process action');
assert.ok(html.includes('renderYesterdayAbsenceQueue(overview.date);'),'the queue is refreshed whenever the home dashboard is rendered');
assert.ok(html.includes('حالة التبرير:'),'the list displays current justification status');
assert.ok(html.includes('يبقى تاريخ كل سجل كما أُدخل'),'the UI clearly states original absence dates are preserved');

const routerStart=html.indexOf('window.openYesterdayAbsenceForProcessing=function(recordId){');
const routerEnd=html.indexOf("$('#yesterdayAbsenceQueue')?.addEventListener",routerStart);
assert.ok(routerStart>=0&&routerEnd>routerStart,'the process action has a dedicated route');
const router=html.slice(routerStart,routerEnd);
assert.ok(router.includes("showMushrifiWorkspace('attendance','history')")&&router.includes("go('attendance')"),'process action opens the existing attendance history view');
assert.ok(router.includes("attendanceLogPage=Math.floor(index/ATTENDANCE_LOG_PAGE_SIZE)"),'process action opens the correct paginated record');
assert.ok(router.includes("window.editAttendance(id)"),'the original existing inline editor is used to process the absence');
assert.ok(router.includes("if(licenseReadOnly)"),'read-only license status is respected before editing');
assert.ok(!router.includes('db.attendance.push')&&!router.includes('db.attendance.splice'),'the process route never creates or deletes attendance records');
assert.ok(!router.includes('record.date=dateISO()'),'the original absence date is not overwritten with today');

const clickHandler=html.slice(routerEnd,html.indexOf('function openDailyDashboardTask(button){',routerEnd));
assert.ok(clickHandler.includes('event.target.closest'), 'the list uses delegated click handling on the process buttons');
assert.equal((html.match(/id="yesterdayAbsenceReview"/g)||[]).length,1,'the home queue ID is unique');
assert.match(gradle,/versionCode\s+70/,'build 70 is a safe update over build 69');
assert.ok(gradle.includes("versionName '2.6'"),'public app version remains 2.6');

console.log('PASS: Stage 35 yesterday-only absence queue, local date boundaries, no-duplicate records, pagination-aware processing, original date preservation and license safety.');
