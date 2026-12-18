# Mushrifi 205 APK parity audit — 2026-12-18

## Inspection inputs
- Reference package: `Mushrifi-2.7-205-UNSIGNED.apk` from the supplied signing-test ZIP.
- Maintained source: branch `development/205-modernization`.
- This is an asset/package inventory comparison, not a full behavioral or device test.

## Confirmed reference package contents
- `assets/index.html`: 1,745,759 bytes in APK; extracted text length approximately 1,617,714 characters.
- `assets/vendor/sheetjs-0.20.3.min.js`: 951,904 bytes (SheetJS spreadsheet library).
- `assets/roster16.js`: 12,878 bytes.
- `assets/moonshine-notices/`: Moonshine and third-party license notices.
- Native libraries include `libmoonshine.so` and `libonnxruntime.so` for arm64-v8a and armeabi-v7a, plus `libmoonshine-jni.so` for arm64-v8a. These indicate bundled offline speech-recognition components.
- Signature assets include `signature-color.png`, `signature-real.jpg`, `signature-gold.svg`, and other signature variants.

## Current source branch inventory
- Bundled UI: `android/app/src/main/assets/index.html`, currently about 168,866 characters.
- Signature image/SVG assets are present.
- The checked-in Android assets directory currently has no `vendor/sheetjs-0.20.3.min.js`, no `roster16.js`, no Moonshine license-notice directory, and no Moonshine/ONNX Runtime native libraries.

## Parity gaps requiring implementation or explicit disposition
1. Reference APK's substantially larger UI bundle must be functionally diffed and its missing workflows ported carefully; size alone does not identify every feature.
2. SheetJS 0.20.3 dependency is absent from the maintained Android assets; verify Excel import/export paths and bundle the compatible library if required.
3. Roster-16 helper is absent; compare the relevant roster/attendance flows and port only after validating behavior/data shape.
4. Offline Moonshine speech recognition and its native runtime are absent from source assets. Speech capability parity is not established. Porting requires compatible ABI packaging, native integration, licensing review, offline/device tests, and resource/performance checks.
5. Signature artwork variants need visual and usage comparison; avoid replacing current assets until checked against the reference.

## Compatibility and release cautions
- Current Gradle metadata remains applicationId `dz.mushrifi.app.offline`, versionCode 8, versionName 2.2.5. Do not change these based on the APK filename alone.
- The reference APK in the ZIP is explicitly unsigned. It cannot establish the release signing certificate or prove upgrade compatibility.
- No claim of complete 205 parity, release signing, or real-device upgrade testing is made by this inventory.

## Recommended next sequence
1. Extract and compare the reference HTML's feature/menu/function inventory with current HTML; create a traceable checklist.
2. Resolve spreadsheet library and roster helper dependencies with isolated tests.
3. Investigate offline speech integration separately, preserving ABI coverage and license notices.
4. Compare manifest/version/signature metadata using a signed reference build or owner-provided certificate fingerprint.
5. Run backup/restore roundtrip and install-over-205 test on a device before release.
