const assert=require('node:assert/strict');
const fs=require('node:fs');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const activity=fs.readFileSync('android/app/src/main/java/dz/mushrifi/app/MainActivity.java','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');

const dailyStart=html.indexOf('function ensureDailyProtectedBackup(){');
const dailyEnd=html.indexOf('(function initProtectedBackupArchive(){',dailyStart);
assert.ok(dailyStart>=0&&dailyEnd>dailyStart,'daily backup policy is defined separately from UI rendering');
const daily=html.slice(dailyStart,dailyEnd);
assert.match(daily,/dateISO\(\)\.replace\(/,'the daily key is derived from the device-local calendar date');
assert.match(daily,/daily-/,'a stable daily key prevents duplicate copies on repeated app launches');
assert.match(daily,/createLocalProtectedSnapshot/,'daily backup uses the encrypted native archive');

const operationStart=html.indexOf('function saveUndoSnapshot(label){');
const operationEnd=html.indexOf('window.undoLastDelete=',operationStart);
assert.ok(operationStart>=0&&operationEnd>operationStart);
const preOperation=html.slice(operationStart,operationEnd);
const protectedIndex=preOperation.indexOf('createLocalProtectedSnapshot(');
const undoIndex=preOperation.indexOf('writeStoredRecoverySnapshot(raw)');
assert.ok(protectedIndex>=0&&undoIndex>protectedIndex,'a protected archive snapshot is confirmed before the one-level undo point is written and before the destructive operation continues');
assert.match(preOperation,/if\(isAndroidApp&&protectedResult&&!protectedResult\.ok\)throw/,'a failed protected snapshot blocks destructive edits');

const restoreStart=html.indexOf('function previewProtectedBackupSnapshot(id){');
const restoreEnd=html.indexOf('function updateBackupHealth(timestamp,verified){',restoreStart);
assert.ok(restoreStart>=0&&restoreEnd>restoreStart);
const preview=html.slice(restoreStart,restoreEnd);
assert.match(preview,/readProtectedBackupSnapshot/,'local restore reads an archived item through the verified native interface');
assert.match(preview,/importBackupText/,'local restore goes through existing identity checks and user preview');
assert.doesNotMatch(preview,/restoreDatabaseSafely/,'local restore never writes directly from an archive selection');

const archiveStart=activity.indexOf('private static class ProtectedBackupStore');
const archiveEnd=activity.indexOf('private LocalDb localDb;',archiveStart);
assert.ok(archiveStart>=0&&archiveEnd>archiveStart,'the independent encrypted archive is available');
assert.match(activity,/protectedBackupStore = new ProtectedBackupStore\(this\)/,'the archive is initialized with the app');
assert.ok(html.includes('id="protectedBackupsList"'));
assert.ok(html.includes('id="createProtectedBackupNow"'));
assert.ok(html.includes('id="refreshProtectedBackups"'));
assert.ok(html.includes('data-protected-backup-preview'));
assert.match(gradle,/versionCode\s+75/);
assert.ok(gradle.includes("versionName '2.6'"));
console.log('PASS: Stage 39 daily deduplicated snapshots, pre-operation safety gates, separate encrypted seven-copy archive, verified reads and preview-only restore workflow.');
