const assert=require('node:assert/strict');
const fs=require('node:fs');

const workflow=fs.readFileSync('.github/workflows/build-apk.yml','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');

const baseBranch='fix/backup-student-roster-recovery';
const expectedFingerprint='D2:6A:A6:EB:A4:BF:B9:1D:70:12:C1:93:28:F9:01:12:51:84:BA:20:01:17:71:75:43:93:61:92:30:F5:FE:43';

assert.ok(workflow.includes('branches:\n      - '+baseBranch),
 'the APK workflow only publishes test builds from the 2.6 branch that owns the established signing cache');
assert.ok(workflow.includes("if: github.ref == 'refs/heads/"+baseBranch+"'"),
 'manual workflow dispatch from another branch cannot create a different signing identity');
assert.ok(workflow.includes("github.event_name == 'pull_request' && github.event.pull_request.base.ref == '"+baseBranch+"' && github.event.pull_request.head.ref == 'feature/voice-supervisor-assistant-stage50'"),
 'the Stage 50 PR may validate using the base branch signing cache');
assert.ok(!workflow.slice(0,workflow.indexOf('  pull_request:')).includes('      - feature/voice-supervisor-assistant-stage50'),
 'the feature branch cannot run a direct push build outside the base branch cache scope');
assert.ok(workflow.includes('group: mushrifi-android-debug-\${{ github.ref }}') &&
 workflow.includes('cancel-in-progress: false'),
 'APK builds on the same branch are serialized to prevent cache creation races');

assert.ok(workflow.includes('key: mushrifi-android-debug-signing-v1'),
 'the original persistent debug keystore cache key is preserved');
const verifyStart=workflow.indexOf('      - name: Verify the persistent Mushrifi debug signing identity');
const verifyEnd=workflow.indexOf('      - name: Prepare transparent full-color signature logo',verifyStart);
assert.ok(verifyStart>=0&&verifyEnd>verifyStart,
 'the restored debug certificate is verified before preparing the APK');
const verifyStep=workflow.slice(verifyStart,verifyEnd);
assert.ok(verifyStep.includes('if [ ! -s "$KEYSTORE" ]') &&
 verifyStep.includes('Refusing to generate a replacement key'),
 'a cache miss fails safely instead of silently rotating the signing identity');
assert.ok(!verifyStep.includes('keytool -genkeypair'),
 'the CI verification step cannot generate a replacement debug key');
assert.ok(verifyStep.includes(expectedFingerprint),
 'the existing installed debug certificate fingerprint is pinned');
assert.ok(verifyStep.includes('keytool -list -v')&&verifyStep.includes('if [ "$ACTUAL_SHA256" != "$EXPECTED_SHA256" ]'),
 'CI compares the restored keystore certificate against the known installation identity');

assert.ok(gradle.includes("applicationId 'dz.mushrifi.app.offline'"),
 'production package name remains unchanged');
assert.ok(gradle.includes("applicationIdSuffix '.debug'"),
 'test APK remains a separate package from production');
assert.ok(gradle.includes("versionName '2.6'"),
 'the app remains on the requested 2.6 version line');

console.log('PASS: Mushrifi 2.6 debug APK keeps its established package-signing identity and cannot silently rotate keys.');
