# School roster onboarding and section assignment

Status: implementation specification; UI and runtime behavior are not yet implemented.
Target: the maintained Android/WebView source on `development/205-modernization`.

## Confirmed user workflow
1. Install the app and complete the existing license activation flow.
2. On a genuinely new installation with no roster and no completed setup, offer the institution roster setup flow.
3. Import the school's digitization workbook (XLS/XLSX); accept the known student roster sheet and normalize Arabic headers.
4. Validate the complete workbook and show a preview before changing local data: detected sheet, rows, new records, matched updates, duplicates, missing required fields, and invalid academic combinations.
5. Choose one or more assigned academic sections from the validated imported roster.
6. Commit roster updates and section assignment together; then show only assigned sections in day-to-day student workflows.
7. On later launches, open the normal app. A roster refresh or section reassignment remains available in settings and must not erase operational history.

## Backward compatibility and storage
- Keep the current JSON database object and SQLite encrypted persistence contract unchanged.
- Store setup state in the existing `db.settings` object, using additive keys only:
  - `rosterSetupComplete`: boolean, set only after a successful roster import and assignment save.
  - `assignedClasses`: array of canonical class keys/labels.
  - `rosterImportMeta`: optional import timestamp/source-sheet summary; never store workbook contents.
- Old databases with no keys must continue to load normally. Existing populated installations must not be forced into first-run onboarding or hidden behind an empty assignment.
- Keep institution-local data on the device. Do not introduce cross-school shared storage or sync in this feature.

## Workbook import rules
- Prefer a worksheet titled `قائمة التلاميذ`; otherwise show available sheets and require a user choice if multiple plausible roster sheets exist.
- Normalize Arabic header spelling, diacritics, tatweel, whitespace, and common Arabic/Latin aliases.
- Required roster identity and class fields: student identity number, surname, given name, academic year, branch, section.
- Optional fields include gender, schooling system, birth date/place, nationality, address, guardian, guardian phone, status, and notes.
- Match updates by normalized official identity number only. Do not guess a match by name alone.
- Stage all rows first. Reject a workbook with invalid structure before mutating the database; report row-level issues in the preview.
- Duplicate identity numbers inside one workbook are conflicts, not silently skipped or overwritten.
- Empty imported optional cells must not clear previously populated student fields.
- Do not delete students missing from the new workbook. A transfer/status field is data, not a command to erase the student's history.
- For matched students, update imported student-profile fields while preserving internal ID and all attendance, documents, violations, and other history references.
- If the database save fails, restore the full in-memory database snapshot and show that the import was not committed.

## Section assignment and filtering
- Use the existing academic normalization and branch alias helpers; do not create a second incompatible class naming convention.
- Assignment is a list of explicit academic class combinations (year + branch + section), not a branch-wide or numeric-section-only filter.
- Until setup is completed, keep current behavior for existing installations.
- The filter must be applied consistently to roster pickers, daily attendance, follow-up entry points, and class-based reports. Global historical records and backup export must remain intact.
- Provide a clear settings path to edit assignments later. Reassignment changes visibility, not data ownership or record deletion.

## Required regression coverage before enabling the flow
- Existing database without onboarding keys loads unchanged.
- Existing database with students is not forced through onboarding.
- First-run prompt appears only after successful activation and only when roster/setup is absent.
- Workbook sheet selection and Arabic header normalization.
- Correct mapping of all 16 columns in synthetic workbooks with different row counts (including small and larger cases; 558 is only one fixture, never a fixed limit).
- Duplicate IDs and missing required fields are previewed as errors; no partial writes occur.
- Date strings and Excel serial dates are handled explicitly and consistently.
- Import adds new records and updates ID-matched records without changing internal IDs.
- Empty optional values preserve old values.
- Attendance/documents/violations/history survive roster updates and assignment changes.
- Students absent from the incoming workbook are retained.
- Save failure rolls back the staged mutation.
- Assigned-section filtering is consistent across key student workflows.
- Old backup restore and new backup round-trip preserve additive settings.
- Debug APK builds and the full existing CI suite passes.

## Current code foundation (branch progress)\n- `roster-import.js`: pure staged worksheet parser and Arabic header/identity normalization; no database mutation.\n- `roster-merge.js`: pure ID-only merge planner and staged apply helper; preserves matched internal IDs and local/unmapped fields, ignores blank optional imports, reports duplicate-ID conflicts, and checks that the preview is not stale.\n- Regression tests cover variable row counts, mapping, duplicates, missing required fields, sheet selection, merge preservation, and conflict handling.\n- The parser and merge planner are not yet connected to the app UI or database save transaction; do not treat workbook import as user-ready until integration and CI/device validation are complete.\n\n## Implementation order
1. Add a local, pinned SheetJS build with its exact license notice and verify offline asset loading.
2. Extract workbook parsing, header mapping, row validation, and preview model into a testable module.
3. Add a staged import preview/apply flow without changing existing CSV behavior until parity tests pass.
4. Add additive onboarding state and first-run routing around the existing license callback.
5. Add section selection and apply the filter consistently to app workflows.
6. Run automated tests, inspect backup compatibility, build the debug APK, then test install/update and restore on device.

## Release cautions
- Do not claim production readiness, 205 parity, or update compatibility from unit tests alone.
- Keep application ID, encryption, database format, backup format, signing lineage, and version metadata unchanged unless separate compatibility tests authorize a change.
- Never commit signing keys, license codes, or real student records. Test rosters must remain synthetic.
