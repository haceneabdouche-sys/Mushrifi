const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');
const helperStart=html.indexOf('function buildVoiceFrequentAbsenceSummary(');
const helperEnd=html.indexOf('function showVoiceSuggestedActions(',helperStart);
assert.ok(helperStart>=0&&helperEnd>helperStart,'voice analytics helpers are defined before voice actions');
const source=html.slice(helperStart,helperEnd);
const sandbox={
 Date,Map,Set,Array,String,Number,Math,Object,RegExp,
 smartDashboardValidDate(value){
  const match=String(value||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!match)return false;
  const date=new Date(Number(match[1]),Number(match[2])-1,Number(match[3]));
  return date.getFullYear()===Number(match[1])&&date.getMonth()===Number(match[2])-1&&date.getDate()===Number(match[3]);
 },
 absenceReviewForAttendance(reviews,id){
  return (Array.isArray(reviews)?reviews:[]).filter(item=>String(item.attendanceId||'')===String(id||'')).sort((a,b)=>String(a.updatedAt||'').localeCompare(String(b.updatedAt||''))).at(-1)||null;
 },
 absenceReviewState(review){
  const states=['بانتظار المعالجة','تم التحقق من التبرير','تم إشعار الولي','تمت المعالجة'];
  const state=String(review&&review.state||'بانتظار المعالجة');return states.includes(state)?state:'بانتظار المعالجة';
 }
};
vm.createContext(sandbox);vm.runInContext(source,sandbox);
const students=[{id:'s1',last:'بن عيسى',first:'ليلى',class:'1 علوم'},{id:'s2',last:'عماري',first:'سليم',class:'2 آداب'}];
const resolve=id=>students.find(item=>String(item.id)===String(id))||null;
const attendance=[
 {id:'a1',student:'s1',date:'2026-12-01',type:'غياب',hours:'2',justified:'غير مبرر'},
 {id:'a2',student:'s1',date:'2026-12-01',type:'غياب',hours:'1',justified:'غير مبرر'},
 {id:'a3',student:'s1',date:'2026-12-02',type:'غياب',hours:'3',justified:'مبرر'},
 {id:'a4',student:'s1',date:'2026-12-03',type:'غياب',hours:'2',justified:'قيد التبرير'},
 {id:'a5',student:'s2',date:'2026-12-02',type:'غياب',hours:'1',justified:'غير مبرر'},
 {id:'a6',student:'s2',date:'2026-11-30',type:'غياب',hours:'1',justified:'غير مبرر'},
 {id:'a7',student:'unknown',studentName:'غير مربوط',date:'2026-12-02',type:'غياب',hours:'2'},
 {id:'a8',student:'s2',date:'2026-12-02',type:'تأخر',hours:'0.5'},
 {id:'a9',student:'s2',date:'2026-12-04',type:'غياب',hours:'1'}
];
const original=JSON.stringify(attendance);
const frequent=sandbox.buildVoiceFrequentAbsenceSummary(attendance,resolve,'2026-12','2026-12-03',record=>Number(record.hours));
assert.equal(frequent.length,1,'only students with at least two distinct absence dates appear');
assert.equal(frequent[0].student.id,'s1','the recurrent absence record is ranked first');
assert.equal(frequent[0].days,3,'same-day duplicate rows count as one distinct day');
assert.equal(frequent[0].records,4,'raw absence records remain separately visible');
assert.equal(frequent[0].hours,8,'absence hours are totalled');
assert.equal(frequent[0].justified,1);assert.equal(frequent[0].unjustified,2);assert.equal(frequent[0].pending,1);
assert.equal(JSON.stringify(attendance),original,'monthly frequency analysis does not mutate attendance');
assert.deepEqual(JSON.parse(JSON.stringify(sandbox.buildVoiceFrequentAbsenceSummary(attendance,resolve,'2026-11','2026-12-03',record=>Number(record.hours)))),[],'a month without recurrent cases returns no rows');
assert.deepEqual(JSON.parse(JSON.stringify(sandbox.buildVoiceFrequentAbsenceSummary(attendance,resolve,'2026-99','2026-12-03',record=>Number(record.hours)))),[],'an invalid month safely returns no rows');
const reviews=[{id:'r1',attendanceId:'a1',state:'تم إشعار الولي'},{id:'r2',attendanceId:'a3',state:'تمت المعالجة'}];
const pending=sandbox.buildVoicePendingAbsenceSummary(attendance,reviews,resolve);
assert.equal(pending.pendingRecords,7,'all open historical records are counted, completed rows and lateness are excluded');
assert.equal(pending.studentCount,3,'unlinked identities remain separate rather than being guessed');
const s1Pending=pending.items.find(item=>item.student&&item.student.id==='s1');
const s2Pending=pending.items.find(item=>item.student&&item.student.id==='s2');
assert.equal(s1Pending.records,3,'all open absence rows for one confirmed student are grouped');
assert.equal(s2Pending.records,3,'the summary includes historical and future-dated open rows without silently discarding source records');
assert.equal(s1Pending.notified,1,'guardian notification is not equal to final processing');
assert.equal(pending.items[0].records,3,'pending groups are ordered by open record count');
assert.equal(pending.items.find(item=>!item.student).studentName,'غير مربوط');
assert.equal(JSON.stringify(attendance),original,'pending aggregation does not mutate attendance');
assert.ok(html.includes('function handleVoiceSupervisorQuery(raw){'),'voice query routing is present');
assert.ok(html.includes('if(handleVoiceSupervisorQuery(raw))return;'),'query intents run before the attendance-writing command');
assert.ok(html.includes('window.openVoicePendingReviewCenter=openVoicePendingReviewCenter;'),'the pending action reuses the existing review center');
assert.ok(html.includes('getYesterdayAbsenceRecords(db.attendance,dateISO())'),'yesterday review reuses the existing queue');
assert.ok(html.includes('directProfile=/^(?:افتح|اعرض|ارني|وريني)'),'explicit open-file phrases route directly to student profile');
assert.ok(html.includes('window.studentHistory(st.id);'),'the existing profile renderer is reused');
assert.ok(html.includes("$('#voiceConfirm [data-voice-student-id]').forEach"),'all visible query result buttons receive click handlers');
assert.match(gradle,/versionCode\s+82/,'the internal Android build number advances for an installable update');
assert.ok(gradle.includes("versionName '2.6'"),'the public product version remains 2.6');
assert.ok(html.includes('قل: «اعرض كثيري الغياب هذا الشهر»'),'the microphone displays Arabic voice examples');
console.log('PASS: Stage 50 voice assistant read-only monthly absence ranking, open processing queue, yesterday queue and direct student profile routing.');
