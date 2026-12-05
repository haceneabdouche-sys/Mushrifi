'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');

const workflow=fs.readFileSync('.github/workflows/build-apk.yml','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');

assert.ok(workflow.includes('key: mushrifi-stage65-preview-signing-v1'),
  'Stage 65 preview uses its own versioned signing cache key');
assert.ok(workflow.includes('path: ~/.android/mushrifi-stage65-preview'),
  'preview keystore and fingerprint are persisted together in the branch-scoped cache');
const initStart=workflow.indexOf('      - name: Initialize or verify Stage 65 preview signing identity');
const initEnd=workflow.indexOf('      - name: Prepare transparent full-color signature logo',initStart);
assert.ok(initStart>=0&&initEnd>initStart,'preview signing identity is prepared before the build');
const init=workflow.slice(initStart,initEnd);
assert.ok(init.includes('keytool -genkeypair'),'a key is generated only for the isolated preview when its cache is empty');
assert.ok(init.includes('mushrifi-stage65-preview.sha256'),'the certificate fingerprint is stored beside the preview key');
assert.ok(init.includes('if [ "$ACTUAL_SHA256" != "$EXPECTED_SHA256" ]'),'restored preview identity is checked against its cached fingerprint');
assert.ok(!init.includes('mushrifi-debug.keystore'),'the previous installed debug key is never overwritten or reused');

assert.ok(gradle.includes("applicationId 'dz.mushrifi.app.offline'"),
  'production application ID remains unchanged');
assert.ok(gradle.includes("applicationIdSuffix '.stage65preview'"),
  'preview package is isolated from both production and previous debug builds');
assert.ok(gradle.includes("versionNameSuffix '-stage66-preview'"),
  'preview app is visibly marked as a Stage 66 build');
assert.ok(gradle.includes("manifestPlaceholders = [appLabel: 'مُشرِفي - معاينة 66']"),
  'launcher name clearly identifies the updated preview build');
assert.ok(gradle.includes('signingConfig signingConfigs.mushrifiStage65Preview'),
  'only the preview build uses the new preview signing identity');
const verifyStart=workflow.indexOf('      - name: Verify Stage 65 preview APK signature and package identity');
const verifyEnd=workflow.indexOf('      - name: Name isolated Stage 65 preview APK',verifyStart);
assert.ok(verifyStart>=0&&verifyEnd>verifyStart,'the built APK is verified before it is uploaded');
const verifyStep=workflow.slice(verifyStart,verifyEnd);
assert.ok(verifyStep.includes('"$APKSIGNER" verify --verbose --print-certs') && verifyStep.includes('find "$SDK_ROOT/build-tools" -type f -name apksigner'),'Android verifies the actual APK signature with the SDK apksigner binary');
assert.ok(verifyStep.includes('mushrifi-stage65-preview.sha256'),'the built APK is compared with the persistent preview certificate fingerprint');
assert.ok(verifyStep.includes('"$AAPT" dump badging') && verifyStep.includes('find "$SDK_ROOT/build-tools" -type f -name aapt'),'the actual APK manifest package name is inspected with the Android SDK aapt binary');
assert.ok(verifyStep.includes('dz.mushrifi.app.offline.stage65preview'),'the uploaded package ID must be the isolated Stage 65 preview ID');
const releaseStart=gradle.indexOf('        release {',gradle.indexOf('        debug {'));
const releaseEnd=gradle.indexOf('\n        }\n    }',releaseStart);
assert.ok(releaseStart>=0&&releaseEnd>releaseStart,'release build type remains declared');
assert.ok(!gradle.slice(releaseStart,releaseEnd).includes('applicationIdSuffix'),
  'production release package ID is not changed');

assert.ok(workflow.includes('name: mushrifi-stage66-preview-isolated') &&
  workflow.includes('Mushrifi-2.6-stage66-preview.apk'),
  'the uploaded build artifact is labelled as the Stage 66 preview');
console.log('PASS: Stage 66 preview retains its isolated cached signing identity and Android package; production and previous debug installations remain untouched.');
