from pathlib import Path

source = Path("android/app/src/main/assets/index.html").read_text(encoding="utf-8")

checks = {
    "backup must contain student list": "||!Array.isArray(obj.students)",
    "backup must contain all record arrays": "if(!Array.isArray(obj[key]))throw new Error('النسخة غير مكتملة",
    "backup settings must be an object": "if(!obj.settings||typeof obj.settings!=='object'||Array.isArray(obj.settings))",
    "backup records must be objects": "!obj[key].every(x=>x&&typeof x==='object'&&!Array.isArray(x))",
    "preview before restore": "showBackupPreview(normalized,bytes||new Blob([raw]).size)",
    "double confirmation before replacing local data": "تأكيد أخير: هل توافق على استبدال بيانات الهاتف",
    "rollback in-memory state if save fails": "if(!save()){db=oldDb;render();alert('تعذر حفظ النسخة المستوردة؛ بقيت البيانات السابقة كما هي.');return;}",
}
missing = [label for label, snippet in checks.items() if snippet not in source]
if missing:
    raise SystemExit("Backup/restore safety checks missing: " + ", ".join(missing))
print("Backup and restore safety checks passed.")
