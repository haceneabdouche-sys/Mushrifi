const assert=require('node:assert/strict');
const fs=require('node:fs');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');
const manifest=fs.readFileSync('android/app/src/main/AndroidManifest.xml','utf8');

assert.ok(gradle.includes("applicationId 'dz.mushrifi.app.offline'"),'production package ID remains unchanged');
assert.ok(gradle.includes('versionCode 76'),'production version code remains unchanged');
assert.ok(gradle.includes("versionName '2.6'"),'production version name remains 2.6');
assert.ok(gradle.includes("manifestPlaceholders = [appLabel: 'مُشرِفي']"),'release keeps the production app label');

const debugStart=gradle.indexOf('        debug {');
const releaseStart=gradle.indexOf('        release {',debugStart);
assert.ok(debugStart>=0&&releaseStart>debugStart,'debug and release build types are declared separately');
const debug=gradle.slice(debugStart,releaseStart);
const releaseEnd=gradle.indexOf("\n        }\n    }",releaseStart);
assert.ok(releaseEnd>releaseStart,'release block is complete');
const release=gradle.slice(releaseStart,releaseEnd);

assert.ok(debug.includes("applicationIdSuffix '.debug'"),'debug APK receives a distinct package ID');
assert.ok(debug.includes("versionNameSuffix '-debug'"),'debug APK is visibly marked as a development build');
assert.ok(debug.includes("manifestPlaceholders = [appLabel: 'مُشرِفي - اختبار']"),'debug launcher label identifies it as a test app');
assert.ok(!release.includes('applicationIdSuffix'),'release package ID is not changed');
assert.ok(manifest.includes('android:label="\${appLabel}"'),'manifest uses the build-specific app label');

console.log('PASS: Debug APK is isolated from the permanently signed production package.');
