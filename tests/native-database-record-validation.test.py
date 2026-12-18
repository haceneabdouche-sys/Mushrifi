from pathlib import Path

source = Path("android/app/src/main/assets/index.html").read_text(encoding="utf-8")

guard = "if(isAndroidApp&&nativeJson&&['students','attendance','documents','violations'].some(key=>!db[key].every(record=>record&&typeof record==='object'&&!Array.isArray(record)))){"
if guard not in source:
    raise SystemExit("Native database record validation guard is missing")
if "Mushrifi native database contains an invalid record" not in source:
    raise SystemExit("Invalid-record diagnostic is missing")
if "لم يتم فتحها أو حفظ أي تعديل" not in source:
    raise SystemExit("Data-preservation warning is missing")

print("Native database record validation checks passed.")
