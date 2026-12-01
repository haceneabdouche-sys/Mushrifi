const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
process.env.TZ='Africa/Algiers';
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');
const dateStart=html.indexOf('function smartDashboardDateShift(');
const dateEnd=html.indexOf('function smartDashboardMonthWindows(',dateStart);
const patternStart=html.indexOf('function buildAttendancePatternInsights(',dateEnd);
const patternEnd=html.indexOf('function smartDashboardTrend(',patternStart);
assert.ok(dateStart>=0&&dateEnd>dateStart,'shared dashboard date helpers exist');
assert.ok(patternStart>=0&&patternEnd>patternStart,'attendance pattern analyzer exists before dashboard rendering');
const sandbox={Date,Map,Set,Number,String,Array,Math};
vm.createContext(sandbox);
vm.runInContext(html.slice(dateStart,dateEnd)+'\n'+html.slice(patternStart,patternEnd),sandbox);
const students=[
 {id:'s1',last:'أحمد',first:'أمين',class:'1'},{id:'s2',last:'ليلى',first:'سارة',class:'2'},
 {id:'s3',last:'يوسف',first:'علي',class:'3'},{id:'s4',last:'مريم',first:'نور',class:'4'},
 {id:'s5',last:'خالد',first:'محمود',class:'5'},{id:'s6',last:'هبة',first:'نور',class:'6'},
 {id:'s7',last:'سعيد',first:'ياسين',class:'7'},{id:'s8',last:'سميرة',first:'أمل',class:'8'}
];
const resolve=id=>students.find(st=>String(st.id)===String(id))||null;
const records=[];
function add(student,date,justified='غير مبرر',type='غياب',copies=1){for(let i=0;i<copies;i++)records.push({id:'r'+records.length,student,date,type,justified});}
['2026-10-26','2026-11-02','2026-11-09','2026-11-16','2026-11-30','2026-11-19','2026-11-20','2026-11-25','2026-11-27'].forEach(date=>add('s1',date));
add('s1','2026-11-30','غير مبرر','غياب',3);
['2026-10-30','2026-11-06','2026-11-13','2026-11-20'].forEach(date=>add('s2',date));
['2026-11-15','2026-11-22'].forEach(date=>add('s3',date));
add('s4','2026-11-16','غير مبرر','غياب',3);
['2026-10-26','2026-11-02','2026-11-09','2026-11-16'].forEach(date=>add('s5',date,'قيد التبرير'));
['2026-10-26','2026-11-02','2026-11-09','2026-11-16'].forEach(date=>add('s6',date,'مبرر'));
['2026-10-27','2026-11-03','2026-11-10','2026-11-17','2026-11-24'].forEach(date=>add('s7',date,'غير مبرر','تأخر'));
add('s8','2026-11-10','غير مبرر','تأخر');
['2026-11-19','2026-11-22','2026-11-25','2026-11-29'].forEach(date=>add('s8',date,'غير مبرر','تأخر'));
['2026-10-27','2026-11-03','2026-11-10','2026-11-17'].forEach(date=>add('deleted-student',date));
add('s1','2026-02-31');add('s1','2026-12-02');add('s1','2026-11-26','غير مبرر','حضور');
const original=JSON.stringify(records),result=sandbox.buildAttendancePatternInsights(records,'2026-12-01',resolve);
assert.equal(result.studentCount,4,'only four active students meet a transparent pattern threshold');
assert.equal(JSON.stringify(records),original,'analysis never mutates attendance records');
const byId=new Map(result.items.map(item=>[String(item.student.id),item]));
assert.ok(byId.has('s1')&&byId.has('s2')&&byId.has('s7')&&byId.has('s8'),'recurring weekday and rising-trend cases are surfaced');
assert.ok(!byId.has('s3'),'two repeated weeks do not meet the three-week threshold');
assert.ok(!byId.has('s4'),'duplicate same-day rows do not create a repeated-week pattern');
assert.ok(!byId.has('s5')&&!byId.has('s6'),'pending and justified records are excluded');
assert.ok(!byId.has('deleted-student'),'unlinked records are never assigned by guesswork');
const s1=byId.get('s1'),s1Weekday=s1.signals.find(signal=>signal.kind==='weekday'&&signal.type==='غياب'),s1Trend=s1.signals.find(signal=>signal.kind==='trend'&&signal.type==='غياب');
assert.equal(s1Weekday.weekday,1,'Monday uses the local calendar weekday index');
assert.equal(s1Weekday.weeks,5,'five separate Monday weeks are counted once each');
assert.equal(s1Trend.recentDays,5,'recent distinct absence days are counted once despite duplicates');
assert.equal(s1Trend.previousDays,2,'the prior 14-day comparison window is exact');
const s2Weekday=byId.get('s2').signals.find(signal=>signal.kind==='weekday');
assert.equal(s2Weekday.weekday,5,'Friday pattern is identified correctly');
assert.equal(s2Weekday.weeks,4,'four distinct Friday weeks are counted');
assert.ok(!byId.get('s2').signals.some(signal=>signal.kind==='trend'),'stable or falling counts do not create an increase signal');
const s7Weekday=byId.get('s7').signals.find(signal=>signal.kind==='weekday');
assert.equal(s7Weekday.type,'تأخر','lateness patterns are analyzed separately');
assert.equal(s7Weekday.weekday,2,'Tuesday pattern is identified correctly');
assert.equal(s7Weekday.weeks,5,'repeated lateness is counted across distinct weeks');
assert.equal(byId.get('s8').signals[0].kind,'trend','a rising lateness pattern is surfaced');
const invalid=sandbox.buildAttendancePatternInsights(records,'2026-02-31',resolve);
assert.deepEqual(JSON.parse(JSON.stringify(invalid)),{items:[],studentCount:0,window:null},'invalid current date returns a safe empty result');
assert.ok(html.includes('id="attendancePatternDetails"'),'the new insights panel is present');
assert.ok(html.includes('id="attendancePatternCount"')&&html.includes('id="attendancePatternList"'),'count and actionable list are present');
assert.ok(html.includes('renderAttendancePatternInsights(patternSnapshot||buildAttendancePatternInsights(db.attendance,today,id=>student(id)))'),'the UI displays the local analyzer');
assert.ok(html.includes('renderSmartDashboard(overview.date,overview.monthly,overview.patterns);'),'the analyzer is part of the cached home snapshot');
assert.ok(html.includes('ليست أحكامًا على التلميذ'),'the UI labels results as review-only');
assert.match(gradle,/versionCode\s+76/,'APK version code increases to 76');
assert.ok(gradle.includes("versionName '2.6'"),'public version remains 2.6');
console.log('PASS: offline attendance pattern insights, weekly recurrence, recent trend comparison and identity/justification safety.');
