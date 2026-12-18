from pathlib import Path

source = Path("android/app/src/main/assets/index.html").read_text(encoding="utf-8")

marker = "// Preserve malformed native settings instead of silently replacing them with defaults."
if marker not in source:
    raise SystemExit("Native database settings integrity guard is missing")

checks = [
    "db.settings!==undefined&&(!db.settings||typeof db.settings!=='object'||Array.isArray(db.settings))",
    "Mushrifi native database settings are invalid",
    "إعدادات قاعدة البيانات غير صالحة",
    "لم يتم فتحها أو حفظ أي تعديل",
]
for item in checks:
    if item not in source:
        raise SystemExit(f"Missing settings preservation check: {item}")

print("Native database settings integrity regression test passed.")
