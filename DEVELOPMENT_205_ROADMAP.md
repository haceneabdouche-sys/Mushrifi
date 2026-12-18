# Mushrifi 205 modernization — development roadmap

## Objective
Bring the maintained source project up to the verified feature set of the 205 test package, then improve reliability, privacy, maintainability, and future update compatibility. The source project—not a decompiled APK—remains the foundation.

## Baseline findings (2026-12-18)
- Android application is a WebView wrapper around an Arabic HTML/JavaScript app, with native Java bridges for file picking, backup/restore, speech, reminders, SQLite persistence, and licensing.
- Android build currently declares `versionCode 8` and `versionName 2.2.5`; these must be updated only after confirming the 205 package's actual application ID, signing certificate, and version metadata.
- Android loads its bundled UI from `file:///android_asset/index.html` while enabling JavaScript and file/content access. This is a security hardening priority; Android recommends WebViewAssetLoader and disabling broad file access. See official guidance: https://developer.android.com/develop/ui/views/layout/webapps/load-local-content
- The repository has existing regression tests for absence streaks, academic branch aliases, and license/backup read-only safety. Preserve and expand them.
- License worker documentation says successful staging smoke tests do not prove valid-code activation, renewal, production signing, or real-device behavior. Do not treat licensing as production-ready until those tests pass.

## Safe implementation sequence
1. Compare source functionality and metadata with the supplied 205 APK/package; establish a feature and compatibility checklist.
2. Preserve the existing database, JSON backup format, application ID, and signing lineage. Never perform destructive schema/data changes without a tested migration and restore path.
3. Harden WebView asset loading and bridge exposure with compatibility tests for local assets, imports/exports, speech, and offline operation.
4. Improve maintainability by separating embedded UI logic into testable modules and documenting native bridge contracts, without changing user-facing behavior in the same patch.
5. Add automated checks for backup integrity, import validation, data migration, reminder scheduling, licensing read-only behavior, and critical student-record flows.
6. Set version metadata and release signing only after APK comparison and a clean CI + device test pass.

## Release gates
- Existing regression tests pass.
- Debug APK builds in CI.
- Backup export/import round-trip passes on a test device and existing data remains intact.
- No production license or release claims until worker configuration and signing are verified.
- Final install/update compatibility is tested against the actual 205 APK certificate and package metadata.


## School-wide onboarding and roster import (2026-12-18)
- Added `SCHOOL_ROSTER_ONBOARDING_SPEC.md` describing the agreed first-run activation → workbook import/preview → assigned-section selection → normal app workflow.
- The specification defines additive `db.settings` state, old-installation behavior, safe ID-based update matching, no-delete import policy, preservation of operational history, staged rollback, and regression/release gates.
- Current app still has CSV import only; XLS/XLSX, preview/apply, first-run routing, and assigned-section filtering are not yet implemented.
- Next coding unit: vendor the official SheetJS CE 0.20.3 full browser build locally with Apache-2.0 notice, then implement and test workbook parsing/preview independently before wiring the UI.


## Roster import parser foundation (2026-12-18)
- Added `android/app/src/main/assets/roster-import.js`: isolated, non-mutating workbook sheet reader and staged row parser with Arabic header aliases, required-field validation, normalized identity duplicate detection, and academic section enumeration.
- Added `tests/roster-import.test.cjs` for the synthetic 558-row / 16-column template, seven-section extraction, duplicate and missing-field handling, Arabic digit normalization, and worksheet selection.
- CI now runs the parser regression test. This is a parser foundation only; the official SheetJS 0.20.3 runtime asset, import preview/apply UI, first-run routing, and section filters remain pending.
