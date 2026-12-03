const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');
const workflow=fs.readFileSync('.github/workflows/build-apk.yml','utf8');
const helperStart=html.indexOf('function backupPayloadCounts(data){');
const helperEnd=html.indexOf('function backupUtf8ByteLength(value){',helperStart);
assert.ok(helperStart>=0&&helperEnd>helperStart,'backup count comparison helpers exist before hashing and restore');
const sandbox={Array,Number,String,Object,Math};
vm.createContext(sandbox);
vm.runInContext(html.slice(helperStart,helperEnd),sandbox);
const current={
 students:[{id:'s1'},{id:'s2'},{id:'s3'}],
 attendance:[{id:'a1'},{id:'a2'},{id:'a3'},{id:'a4'}],
 documents:[{id:'d1'}],violations:[{id:'v1'},{id:'v2'}],
 agenda:[{id:'g1'}],followups:[{id:'f1'},{id:'f2'}],
 supervisionLogs:[{id:'sl1'}],guardianReceptions:[],
 absenceReviews:[{id:'r1'}],auditLog:[{id:'l1'}]
};
const incoming={
 students:[{id:'s1'},{id:'s2'}],attendance:[{id:'a1'},{id:'a2'}],
 documents:[{id:'d1'},{id:'d2'}],violations:[{id:'v1'}],
 agenda:[{id:'g1'}],followups:[{id:'f1'}],
 supervisionLogs:[],guardianReceptions:[],absenceReviews:[],
 auditLog:[{id:'l1'}]
};
const currentBefore=JSON.stringify(current),incomingBefore=JSON.stringify(incoming);
const comparison=sandbox.buildBackupRestoreComparison(current,incoming);
assert.equal(comparison.studentsBefore,3);
assert.equal(comparison.studentsAfter,2);
assert.equal(comparison.recordsBefore,12);
assert.equal(comparison.recordsAfter,7);
assert.equal(comparison.recordDelta,-5);
assert.ok(comparison.losses.some(row=>row.key==='students'&&row.delta===-1));
assert.ok(comparison.losses.some(row=>row.key==='attendance'&&row.delta===-2));
assert.ok(comparison.gains.some(row=>row.key==='documents'&&row.delta===1));
assert.equal(JSON.stringify(current),currentBefore,'current database snapshot is not mutated');
assert.equal(JSON.stringify(incoming),incomingBefore,'incoming backup is not mutated');
assert.equal(sandbox.verifyPersistedBackupCounts(incoming,JSON.parse(JSON.stringify(incoming))).ok,true,'matching persisted counts validate');
const mismatch=JSON.parse(JSON.stringify(incoming));mismatch.attendance.pop();
const checked=sandbox.verifyPersistedBackupCounts(incoming,mismatch);
assert.equal(checked.ok,false,'persisted record-count loss is detected');
assert.ok(checked.mismatches.some(row=>row.key==='attendance'&&row.expected===2&&row.actual===1));
const refreshStart=html.indexOf('function refreshProtectedBackupSnapshots(){');
const refreshEnd=html.indexOf('function previewProtectedBackupSnapshot(id){',refreshStart);
const refresher=html.slice(refreshStart,refreshEnd);
assert.ok(refresher.includes('readProtectedBackupSnapshot(String(latest.id||\'\'))'),'latest encrypted backup is opened and verified before counts are shown');
assert.ok(refresher.includes('latest.createdAt'),'latest protected-backup timestamp is shown');
assert.ok(html.includes('id="protectedBackupLatestSummary"'),'latest backup summary is rendered');
assert.ok(html.includes('buildBackupRestoreComparison(archived,db)'),'current database is compared to the latest protected snapshot');
assert.ok(html.includes('مقارنة أعداد البيانات قبل وبعد الاستعادة'),'external restore preview presents before/after counts');
assert.ok(html.includes('data-count-change="loss"'),'reduced categories are marked in the preview');
assert.ok(html.includes('أوافق على الاستعادة مع انخفاض السجلات'),'a lossy restore requires typed acknowledgement');
assert.ok(html.includes('saveUndoSnapshot(\'قبل الاستعادة'),'a protected snapshot is created before restore writes');
const restoreStart=html.indexOf('function restorePendingBackup(){');
const restoreEnd=html.indexOf('window.onNativeBackupLoaded=importBackupText;',restoreStart);
const restore=html.slice(restoreStart,restoreEnd);
assert.ok(restore.indexOf('saveUndoSnapshot(')<restore.indexOf('save({restore:true})'),'safety snapshot precedes restore write');
assert.ok(restore.includes('verifyPersistedBackupCounts(db,persistedDatabase)'),'saved database is read back and its counts are verified');
assert.ok(restore.includes('preserveUndoOnNextSave=true'),'recovery point is retained during automatic rollback');
assert.ok(restore.includes('rollbackVerified'),'automatic rollback is itself read back and checked');
const csvSnapshot=html.indexOf("if(!saveUndoSnapshot('قبل استيراد قائمة التلاميذ'))return;");
const csvReplacement=html.indexOf('const previousDb=db;',csvSnapshot);
assert.ok(csvSnapshot>0&&csvReplacement>csvSnapshot,'CSV student import creates a protected point before replacing data');
assert.match(gradle,/versionCode\s+79/);
assert.ok(gradle.includes("versionName '2.6'"));
assert.ok(workflow.includes('Run Stage 52 data protection and smart restore tests'));
assert.ok(workflow.includes("github.event.pull_request.head.ref == 'feature/data-protection-smart-restore-stage52'"));
console.log('PASS: Stage 52 protected backup date and count summary, before/after restore comparison, loss acknowledgement, persisted count verification, safe rollback and pre-import protection.');
