# Mushrifi 205 functional parity inventory

Date: 2026-12-18
Branch: `development/205-modernization`
Reference: `/mnt/data/mushrifi205_unsigned.apk` (APK asset inspection)

## Directly observed in reference APK
- Reference bundled `assets/index.html` is 1,745,759 bytes and contains roughly 547 named JavaScript functions.
- It loads `roster16.js` and includes SheetJS 0.20.3 under `assets/vendor/`.
- Its UI includes navigation for Today, Student Directory, Follow-up, Documents, and More.
- Additional workflows/IDs visible in the reference include:
  - agenda/calendar, recurring events, reminders, conflict detection and alternative time slots;
  - absence workflow/review queue, multi-stage follow-up, delivery evidence, settlement and history;
  - home command center, leadership/institution pulse, analytics and student profile timeline;
  - audit log with change comparison and protected revert/undo;
  - guardian address import and matching preview;
  - guardian reception log and supervision-task log;
  - protected backup archive, backup manifest/hash/CRC, restore comparison and recovery snapshots;
  - student CSV import preview/apply and global student search;
  - offline speech recognition/voice assistant with model controls, command guide and pending-review center;
  - legal/professional guide and self-quiz;
  - archive and deregistration workflows;
  - multiple version-specific attendance, notice, document, and print workflows.

## Current source branch
- Current Android asset UI is `android/app/src/main/assets/index.html` (about 168,866 characters).
- It contains core students, attendance/absence, lateness, notices/summons, violations, reports, schedules, holiday calendar, absence rates, alerts, license, settings, backup/restore, CSV parsing and voice-assisted commands.
- It has no local `roster16.js`, SheetJS vendor bundle, or Moonshine/ONNX Runtime assets.
- Its current function/DOM inventory is substantially smaller than the reference; therefore parity is not established.

## Priority gaps to implement in controlled stages
1. P0 — Excel import/export compatibility: inspect existing import/export UI, add a pinned local SheetJS dependency with license notice, and test XLS/XLSX roundtrips plus CSV fallback.
2. P0 — Robust backups: compare reference manifest/checksum/recovery workflow with current backup format; add integrity metadata in a backward-compatible wrapper and validate old backups before any migration.
3. P1 — Audit/undo: add a user-visible action log for important record/settings changes, with carefully scoped revert and no silent license/data edits.
4. P1 — Student profile/timeline and global search: add read-only unified view over existing student, attendance, notice, violation records, avoiding duplicate stored facts.
5. P1 — Follow-up workflow dashboard: expose pending stages, due dates and delivery/settlement evidence; preserve existing record schema until migration tests exist.
6. P2 — Agenda, supervision and guardian reception logs: separate modules with export/print and tests.
7. P2 — Speech parity: evaluate Moonshine native integration, ABI coverage, offline model storage, runtime permissions, license notices, battery/memory and device testing. Do not claim parity until packaged and tested.
8. P2 — Professional/legal guide and quiz: port content only after extracting and reviewing the reference source; content should remain versioned and searchable.

## Safe implementation constraints
- Do not replace the current HTML wholesale with the reference bundle; that risks incompatible database fields, license flow, Android bridge contracts and backup formats.
- Keep `applicationId dz.mushrifi.app.offline`, SQLite DB/table and AES-GCM Keystore alias intact until upgrade/migration tests prove compatibility.
- Keep work on `development/205-modernization`; leave `main` untouched.
- Reference APK supplied in the signing-test ZIP is unsigned; its package name/version/certificate cannot be treated as definitive release metadata or update lineage.
- CI passing proves source tests and debug compilation only, not feature parity, original-key release signing or install-over-205 data preservation.

## Next implementation unit
Implement P0 Excel compatibility as a self-contained offline module, first confirm how current import/export paths are wired, then add SheetJS and license notice plus regression checks. Avoid touching database format in that change.
