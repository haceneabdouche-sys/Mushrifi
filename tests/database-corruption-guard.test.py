from pathlib import Path

source = Path("android/app/src/main/assets/index.html").read_text(encoding="utf-8")

# A malformed database root must never be silently normalized into empty data.
guard = "if(!db||typeof db!=='object'||Array.isArray(db)){"
if guard not in source:
    raise SystemExit("Database root validation guard is missing")
if "Mushrifi database root is not a valid object" not in source:
    raise SystemExit("Database corruption diagnostic is missing")
if "لم يتم استبدال البيانات بقاعدة فارغة" not in source:
    raise SystemExit("User-facing data-preservation warning is missing")

print("Database corruption guard checks passed.")
