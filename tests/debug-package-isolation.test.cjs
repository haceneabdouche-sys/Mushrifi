const assert=require('node:assert/strict');
const fs=require('node:fs');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');
const manifest=fs.readFileSync('android/app/src/main/AndroidManifest.xml','utf8');

assert.ok(gradle.includes("applicationId 'dz.mushrifi.app.offline'"),'the installed package ID remains unchanged');
assert.ok(gradle.includes('versionCode 76'),'update build number is greater than Build 75');
assert.ok(gradle.includes("versionName '2.6'"),'visible version remains 2.6');
assert.ok(gradle.includes("storeFile file(System.getProperty('user.home') + '/.android/mushrifi-debug.keystore')"),'persistent Build 75 debug keystore path is retained');
assert.ok(gradle.includes("keyAlias 'mushrifi'"),'persistent Build 75 debug alias is retained');

const debugStart=gradle.indexOf('        debug {');
const releaseStart=gradle.indexOf('        release {',debugStart);
assert.ok(debugStart>=0&&releaseStart>debugStart,'debug and release build types are declared separately');
const debug=gradle.slice(debugStart,releaseStart);
const releaseEnd=gradle.indexOf("\n        }\n    }",releaseStart);
assert.ok(releaseEnd>releaseStart,'release block is complete');
const release=gradle.slice(releaseStart,releaseEnd);

assert.ok(debug.includes('signingConfig signingConfigs.mushrifiDebug'),'compatible update uses the persistent Build 75 debug key');
assert.doesNotMatch(debug,/applicationIdSuffix|versionNameSuffix/,'compatible update retains the exact package and version naming');
assert.ok(!release.includes('applicationIdSuffix'),'release package ID is not altered');
assert.ok(manifest.includes('android:label="\${appLabel}"'),'manifest uses build-specific label placeholder');
assert.ok(gradle.includes("manifestPlaceholders = [appLabel: 'مُشرِفي']"),'app launcher label remains unchanged');

console.log('PASS: update APK retains Build 75 package identity and persistent signing key.');
