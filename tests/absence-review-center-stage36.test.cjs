const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');
const helperStart=html.indexOf('const ABSENCE_REVIEW_STATES=');
const helperEnd=html.indexOf('function renderAbsenceReviewCenter()',helperStart);
assert.ok(helperStart>=0&&helperEnd>helperStart,'independent absence review policy helpers exist before the UI renderer');

const validDate=value=>{
 const m=String(value??'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return false;
 const y=Number(m[1]),mo=Number(m[2]),d=Number(m[3]),date=new Date(Date.UTC(y,mo-1,d));
 return date.getUTCFullYear()===y&&date.getUTCMonth()===mo-1&&date.getUTCDate()===d;
};
const context={Date,String,Array,Number,Math,isValidISODate:validDate};
vm.createContext(context);
vm.runInContext(html.slice(helperStart,helperEnd),context,{timeout:1000});

const absence={id:'a-1',student:'s-1',type:'غياب',date:'2026-11-29',justified:'قيد التبرير',hours:2,notes:'موعد طبي'};
const untouched=JSON.stringify(absence);
const created=context.buildAbsenceReviewTransition(null,absence,{state:'تم التحقق من التبرير',note:'تمت مراجعة الوثيقة الأولية',justificationDecision:'مبرر',decisionDate:'2026-11-30',decisionReason:'تم فحص الوثيقة الأولية والتأكد من صحتها'},'2026-11-30','2026-11-30T09:00:00.000Z','المشرف',()=> 'review-a1');
assert.equal(created.ok,true);
assert.equal(created.changed,true);
assert.equal(created.value.attendanceId,'a-1');
assert.equal(created.value.state,'تم التحقق من التبرير');
assert.equal(created.value.justificationDecision,'مبرر');
assert.equal(created.value.decisionDate,'2026-11-30');
assert.equal(created.value.decisionOwner,'المشرف');
assert.equal(created.value.history.length,1);
assert.equal(absence.justified,'قيد التبرير');
assert.equal(JSON.stringify(absence),untouched,'processing state never mutates the original attendance record');

const noConfirmation=context.buildAbsenceReviewTransition(created.value,absence,{state:'تم إشعار الولي',notificationDate:'2026-11-30',notificationMethod:'اتصال هاتفي',confirmed:false,note:''},'2026-11-30','2026-11-30T09:10:00.000Z','المشرف');
assert.equal(noConfirmation.ok,false,'notification is never asserted without explicit confirmation');
const noDate=context.buildAbsenceReviewTransition(created.value,absence,{state:'تم إشعار الولي',notificationMethod:'اتصال هاتفي',confirmed:true},'2026-11-30','2026-11-30T09:10:00.000Z','المشرف');
assert.equal(noDate.ok,false,'notification requires a recorded date');
const future=context.buildAbsenceReviewTransition(created.value,absence,{state:'تم إشعار الولي',notificationDate:'2026-12-01',notificationMethod:'اتصال هاتفي',confirmed:true},'2026-11-30','2026-11-30T09:10:00.000Z','المشرف');
assert.equal(future.ok,false,'future notification dates are rejected');
const notified=context.buildAbsenceReviewTransition(created.value,absence,{state:'تم إشعار الولي',notificationDate:'2026-11-30',notificationMethod:'اتصال هاتفي',confirmed:true,note:'تم الاتصال بالولي'},'2026-11-30','2026-11-30T09:10:00.000Z','المشرف');
assert.equal(notified.ok,true);
assert.equal(notified.value.notificationDate,'2026-11-30');
assert.equal(notified.value.notificationMethod,'اتصال هاتفي');
assert.equal(notified.value.history.length,2);
assert.equal(notified.value.history[1].from,'تم التحقق من التبرير');
assert.equal(notified.value.history[1].to,'تم إشعار الولي');

const missingOutcome=context.buildAbsenceReviewTransition(notified.value,absence,{state:'تمت المعالجة',note:'قصير'},'2026-11-30','2026-11-30T09:20:00.000Z','المشرف');
assert.equal(missingOutcome.ok,false,'closure requires a meaningful documented outcome');
const completed=context.buildAbsenceReviewTransition(notified.value,absence,{state:'تمت المعالجة',note:'تمت مراجعة الغياب والتأكد من استقرار الوضع'},'2026-11-30','2026-11-30T09:20:00.000Z','المشرف');
assert.equal(completed.ok,true);
assert.equal(completed.value.state,'تمت المعالجة');
assert.equal(completed.value.notificationDate,'2026-11-30','closure retains notification evidence');
const reopenWithoutReason=context.buildAbsenceReviewTransition(completed.value,absence,{state:'بانتظار المعالجة',note:''},'2026-11-30','2026-11-30T09:30:00.000Z','المشرف');
assert.equal(reopenWithoutReason.ok,false,'reopening a completed review requires a reason');
const reopened=context.buildAbsenceReviewTransition(completed.value,absence,{state:'بانتظار المعالجة',note:'ظهرت وثيقة جديدة تستوجب إعادة المراجعة'},'2026-11-30','2026-11-30T09:30:00.000Z','المشرف');
assert.equal(reopened.ok,true);
assert.equal(reopened.value.history.length,4);

const noStableId=context.buildAbsenceReviewTransition(null,{type:'غياب'}, {state:'تم التحقق من التبرير'},'2026-11-30','2026-11-30T09:00:00.000Z');
assert.equal(noStableId.ok,false,'records without stable IDs are visible but cannot receive detached metadata');
const late=context.buildAbsenceReviewTransition(null,{id:'late-1',type:'تأخر'}, {state:'تم التحقق من التبرير'},'2026-11-30','2026-11-30T09:00:00.000Z');
assert.equal(late.ok,false,'absence-review metadata cannot attach to lateness records');

const records=[
 {...absence,id:'a-1',justified:'قيد التبرير'},
 {id:'a-2',student:'s-2',type:'غياب',date:'2026-11-28',justified:'مبرر'},
 {id:'a-3',student:'s-1',type:'غياب',date:'2026-11-27',justified:'غير مبرر'},
 {id:'l-1',student:'s-1',type:'تأخر',date:'2026-11-30',justified:'غير مبرر'}
];
const reviews=[
 {id:'r-1',attendanceId:'a-1',student:'s-1',state:'تم إشعار الولي',note:'تم الاتصال بولي التلميذ',notificationDate:'2026-11-30',notificationMethod:'اتصال هاتفي',updatedAt:'2026-11-30T09:00:00Z'},
 {id:'r-2',attendanceId:'a-2',student:'s-2',state:'تمت المعالجة',updatedAt:'2026-11-30T10:00:00Z'}
];
const summary=context.summarizeAbsenceReviewQueue(records,reviews);
assert.deepEqual(JSON.parse(JSON.stringify(summary)),{total:3,pending:2,justified:1,unjustified:1,awaitingReason:1,notified:1,completed:1});
const filtered=context.filterAbsenceReviewQueue(records,reviews,{query:'ليلى',state:'تم إشعار الولي',justification:'قيد التبرير',from:'2026-11-29',to:'2026-11-30'},id=>id==='s-1'?{last:'بن عيسى',first:'ليلى',class:'2 علوم'}:null,value=>String(value||'').toLocaleLowerCase('ar'));
assert.equal(filtered.length,1);
assert.equal(filtered[0].id,'a-1');
const byProcessingNote=context.filterAbsenceReviewQueue(records,reviews,{query:'تم الاتصال بولي التلميذ',state:'all',justification:'all',from:'',to:''},id=>id==='s-1'?{last:'بن عيسى',first:'ليلى',class:'2 علوم'}:null,value=>String(value||'').toLocaleLowerCase('ar'));
assert.equal(byProcessingNote.length,1,'search includes the independent processing note');
assert.equal(byProcessingNote[0].id,'a-1','processing-note search resolves to the original absence row');
assert.equal(context.absenceReviewState({state:'bad-stage'}),'بانتظار المعالجة','unknown stored values are rendered conservatively');
assert.equal(JSON.stringify(absence),untouched,'queue filtering and status calculations are read-only');

const parserStart=html.indexOf('function parseMushrifiDatabase(raw){');
const parserEnd=html.indexOf('let db;',parserStart);
assert.ok(parserStart>=0&&parserEnd>parserStart);
const parserContext={JSON,Array,Object,Error};
vm.createContext(parserContext);
vm.runInContext(html.slice(parserStart,parserEnd),parserContext);
const legacy=parserContext.parseMushrifiDatabase('{"students":[{"id":"s1"}],"attendance":[{"id":"a1"}]}');
assert.deepEqual(JSON.parse(JSON.stringify(legacy.absenceReviews)),[]);
assert.equal(legacy.attendance[0].id,'a1');

const integrityStart=html.indexOf('function inspectBackupIdentityIntegrity(data){');
const integrityEnd=html.indexOf('async function importBackupText(raw,bytes){',integrityStart);
assert.ok(integrityStart>=0&&integrityEnd>integrityStart);
const integrityContext={String,Array,Object,Set};
vm.createContext(integrityContext);
vm.runInContext(html.slice(integrityStart,integrityEnd),integrityContext);
const duplicateReview=integrityContext.inspectBackupIdentityIntegrity({
 students:[{id:'s1'}],attendance:[{id:'a1',student:'s1'}],documents:[],violations:[],
 absenceReviews:[{id:'same'},{id:'same'}]
});
assert.equal(duplicateReview.ok,false);
assert.ok(duplicateReview.duplicateRecordIds.some(item=>item.collection==='absenceReviews'));
const validBackup=integrityContext.inspectBackupIdentityIntegrity({
 students:[{id:'s1'}],attendance:[{id:'a1',student:'s1'}],documents:[],violations:[],
 absenceReviews:[{id:'r1',attendanceId:'a1',student:'s1',state:'تم إشعار الولي'}]
});
assert.equal(validBackup.ok,true);

assert.ok(html.includes('id="absenceReviewCenter"'));
for(const id of ['absenceReviewStats','absenceReviewSearch','absenceReviewStateFilter','absenceReviewJustificationFilter','absenceReviewFrom','absenceReviewTo','absenceReviewItems','absenceReviewPagination']){
 assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'review center element appears once: '+id);
}
assert.ok(html.includes('data-absence-review-save')&&html.includes('data-absence-review-open'));
assert.ok(html.includes('option value="absenceReviews">متابعة معالجة الغيابات</option>'),'audit filter exposes absence review entries');
assert.ok(html.includes('obj.absenceReviews!==undefined&&(!Array.isArray(obj.absenceReviews)'),'backup import validates optional absence review records');
assert.ok(html.includes('absenceReviewsMissingInBackup'),'legacy backup restore retains current detached review records');
assert.ok(html.includes('absenceReviewRecoveryNote'),'backup preview warns when a legacy backup lacks the review collection');
assert.ok(html.includes("absenceReviews:['state','justificationDecision','decisionDate','decisionOwner','notificationDate','notificationMethod']"));
assert.match(html,/absenceReviews:Array\.isArray\(pendingBackupData\.absenceReviews\)/);
assert.match(html,/absenceReviews:Array\.isArray\(data\.absenceReviews\)/);

const countsStart=html.indexOf('function backupPayloadCounts(data){');
const countsEnd=html.indexOf('function backupUtf8ByteLength',countsStart);
assert.ok(countsStart>=0&&countsEnd>countsStart);
const countsContext={Array,Object};vm.createContext(countsContext);vm.runInContext(html.slice(countsStart,countsEnd),countsContext);
assert.equal(countsContext.backupPayloadCounts({students:[],attendance:[],documents:[],violations:[],absenceReviews:[{id:'r1'}]}).absenceReviews,1,'backup manifest records the detached review count when present');
assert.equal(Object.hasOwn(countsContext.backupPayloadCounts({students:[],attendance:[],documents:[],violations:[]}), 'absenceReviews'),false,'legacy backup manifests without the optional collection remain compatible');

const recoveryStart=html.indexOf('function parseRecoverySnapshot(raw){');
const recoveryEnd=html.indexOf('function refreshUndoPanel(knownEmpty=false){',recoveryStart);
assert.ok(recoveryStart>=0&&recoveryEnd>recoveryStart);
const recoveryContext={JSON,Array,Object};vm.createContext(recoveryContext);vm.runInContext(html.slice(recoveryStart,recoveryEnd),recoveryContext);
const oldRecovery={version:1,createdAt:'2026-11-30T09:00:00Z',database:{students:[],attendance:[],documents:[],violations:[],settings:{}}};
assert.ok(recoveryContext.parseRecoverySnapshot(JSON.stringify(oldRecovery)),'legacy undo snapshots without absenceReviews remain readable');
const malformedRecovery=JSON.parse(JSON.stringify(oldRecovery));malformedRecovery.database.absenceReviews='broken';
assert.equal(recoveryContext.parseRecoverySnapshot(JSON.stringify(malformedRecovery)),null,'malformed detached review data in an undo snapshot is rejected');
assert.match(gradle,/versionCode\s+77/);
assert.ok(gradle.includes("versionName '2.6'"));
console.log('PASS: Stage 36 detached absence review lifecycle, notification confirmation, date validation, documented closure/reopening, read-only original records, searchable queue, legacy database and backup compatibility, audit registration and identity safety.');
