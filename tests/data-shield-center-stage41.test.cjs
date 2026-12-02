const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const activity=fs.readFileSync('android/app/src/main/java/dz/mushrifi/app/MainActivity.java','utf8');
const id='mushrifi-neural-guardian';
const cssStart=html.indexOf('<style id="'+id+'">');
const cssEnd=html.indexOf('</style>',cssStart);
assert.ok(cssStart>=0&&cssEnd>cssStart,'the unified data-shield visual layer exists');
assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'the shield style is added exactly once');
const css=html.slice(cssStart,cssEnd);
for(const token of ['data-shield-panel[data-level="healthy"]','data-shield-panel[data-level="warning"]','data-shield-panel[data-level="critical"]','@media(prefers-reduced-motion:reduce)'])
 assert.ok(css.includes(token),'data-shield styling supports '+token);

for(const id of ['dataShieldPanel','dataShieldBadge','dataShieldSummary','dataShieldResults','runDataShield'])
 assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'one shield element exists: '+id);
assert.match(html,/لا يعتبر تشابه أسماء التلاميذ تكراراً/,'the UI explains that similar names alone are not duplicates');

const start=html.indexOf('function inspectBackupIdentityIntegrity(data){');
const end=html.indexOf('function backupPayloadCounts(data){',start);
assert.ok(start>=0&&end>start,'the existing stable-ID identity scanner is available');
const context={db:{students:[]}};
vm.createContext(context);
vm.runInContext(html.slice(start,end),context);
const sameNamesDifferentIds={
 students:[{id:'s-1',last:'وائل',first:'عيسو'},{id:'s-2',last:'وائل',first:'عيسو'}],
 attendance:[],documents:[],violations:[]
};
const before=JSON.stringify(sameNamesDifferentIds);
const sameNameResult=context.inspectBackupIdentityIntegrity(sameNamesDifferentIds);
assert.equal(sameNameResult.ok,true,'same display names with distinct stable IDs are not flagged as duplicates');
assert.equal(JSON.stringify(sameNamesDifferentIds),before,'the identity scan is read-only');

const orphanAndLegacy={
 students:[{id:'s-1'}],
 attendance:[{student:'deleted-student'},{student:'s-1'}],
 documents:[],violations:[]
};
const orphanResult=context.inspectBackupIdentityIntegrity(orphanAndLegacy);
assert.equal(orphanResult.ok,true,'historical orphan links do not become critical blockers automatically');
assert.equal(orphanResult.unresolvedStudentReferences,1);
assert.equal(orphanResult.legacyRecordsWithoutIds,2);

const collision=context.inspectBackupIdentityIntegrity({
 students:[{id:'same'},{id:'same'}],attendance:[],documents:[],violations:[]
});
assert.equal(collision.ok,false,'duplicate stable student IDs are blockers');
const missing=context.inspectBackupIdentityIntegrity({
 students:[{last:'تلميذ بلا معرّف'}],attendance:[],documents:[],violations:[]
});
assert.equal(missing.ok,false,'student records with no stable ID are blockers');

const assessStart=html.indexOf('function assessDataShield(databaseHealth,identity,archive,externalBackupAt,now){');
const assessEnd=html.indexOf('function renderDataShield(report){',assessStart);
assert.ok(assessStart>=0&&assessEnd>assessStart,'the single severity assessment function exists');
const assessmentContext={db:{students:[{id:'s-1'}]}};
vm.createContext(assessmentContext);
vm.runInContext(html.slice(assessStart,assessEnd),assessmentContext);
const assess=assessmentContext.assessDataShield;
const green=assess({status:'healthy'},{ok:true,unresolvedStudentReferences:0,legacyRecordsWithoutIds:0},{available:true,count:2,latestValid:true},1000000,1000001);
assert.equal(green.level,'healthy','all verified components yield a healthy state');
const duplicateIsRed=assess({status:'healthy'},{ok:false,blockers:['معرّفات مكررة']},{available:true,count:2,latestValid:true},1000000,1000001);
assert.equal(duplicateIsRed.level,'critical','proven identifier collisions are critical');
const databaseErrorIsRed=assess({status:'error'},{ok:true},{available:true,count:1,latestValid:true},1000000,1000001);
assert.equal(databaseErrorIsRed.level,'critical','native database inspection failure is critical');
const oldBackupWarning=assess({status:'healthy'},{ok:true,unresolvedStudentReferences:0,legacyRecordsWithoutIds:0},{available:true,count:1,latestValid:true},1000000,1000000+8*86400000);
assert.equal(oldBackupWarning.level,'warning','an old external backup prompts attention but is not marked as data corruption');
const orphanWarning=assess({status:'healthy'},{ok:true,unresolvedStudentReferences:1,legacyRecordsWithoutIds:0},{available:true,count:1,latestValid:true},1000000,1000001);
assert.equal(orphanWarning.level,'warning','unresolved historical references are warnings, not fabricated corruption');
const noArchiveWarning=assess({status:'healthy'},{ok:true,unresolvedStudentReferences:0,legacyRecordsWithoutIds:0},{available:true,count:0,latestValid:false},1000000,1000001);
assert.equal(noArchiveWarning.level,'warning','a missing local snapshot is a warning, not a critical database failure');

assert.match(activity,/SQLiteDatabase\.OPEN_READONLY/,'the shield reuses the existing read-only native database diagnostic');
const archiveInspectStart=activity.indexOf('synchronized String inspectReadOnly()');
const archiveInspectEnd=activity.indexOf('synchronized String create(String json, String reason, String id)',archiveInspectStart);
assert.ok(archiveInspectStart>=0&&archiveInspectEnd>archiveInspectStart,'native protected-archive inspector exists');
const archiveInspect=activity.slice(archiveInspectStart,archiveInspectEnd);
assert.match(archiveInspect,/getDatabasePath\("mushrifi_backup_archive\.db"\)/,'archive presence is checked without creating a database');
assert.match(archiveInspect,/SQLiteDatabase\.openDatabase[\s\S]*?SQLiteDatabase\.OPEN_READONLY/,'existing protected archive is opened strictly read-only');
assert.match(archiveInspect,/validatePayload\(json\)[\s\S]*?BackupIntegrity\.sha256Hex\(json\)/,'latest archive item is decrypted, structurally checked and digest verified');
assert.doesNotMatch(archiveInspect,/getReadableDatabase|getWritableDatabase|execSQL|\.insert\s*\(|\.delete\s*\(/,'read-only archive inspection cannot create, mutate or prune snapshots');
assert.match(activity,/@JavascriptInterface public String inspectProtectedBackupArchive\(\)[\s\S]*?protectedBackupStore\.inspectReadOnly\(\)/,'WebView bridge exposes the read-only archive inspection');
const collectStart=html.indexOf('function collectDataShieldContext(){');
const collectEnd=html.indexOf('window.onMushrifiDatabaseHealth=',collectStart);
const collection=html.slice(collectStart,collectEnd);
assert.match(collection,/AndroidBridge\.inspectProtectedBackupArchive\(\)/,'the shield uses the dedicated read-only archive diagnostic');
assert.doesNotMatch(collection,/listProtectedBackupSnapshots|readProtectedBackupSnapshot/,'the shield avoids the legacy archive APIs that can initialize an absent archive');
assert.match(html,/AndroidBridge.readProtectedBackupSnapshot/,'the shield verifies its newest protected snapshot through the existing verified reader');
assert.match(html,/AndroidBridge.getLastVerifiedBackupTime/,'the shield reads the verified external backup timestamp');
assert.match(html,/لا يصلحها أو يحذفها أو يستبدلها/,'the shield explicitly promises no automatic repair or deletion');
assert.doesNotMatch(html,/id="inspectDatabaseHealth"|id="databaseIntegrityStatus"/,'the duplicate standalone diagnostic entry point is removed');
assert.match(html,/window\.onMushrifiDatabaseHealth=\(callbackId,result\)=>/,'native health completion is routed into the unified shield');
assert.match(html,/results.replaceChildren()/,'shield output uses DOM nodes and replaces only its own report');
assert.match(html,/if\(pendingDatabaseHealthId\)\{/,'overlapping diagnostics are prevented while a native callback is pending');
console.log('PASS: unified read-only data shield, ID-based checks, non-critical legacy warnings, backup verification, and no automatic mutations.');
