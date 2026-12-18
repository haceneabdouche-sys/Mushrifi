from pathlib import Path

source = Path("android/app/src/main/assets/index.html").read_text(encoding="utf-8")
required = ["students", "attendance", "documents", "violations"]
guard_start = source.find("// Do not silently replace missing sections")
guard_end = source.find("db.students=Array.isArray(db.students)?db.students:[];", guard_start)
assert guard_start >= 0 and guard_end > guard_start, "Missing native database integrity guard"
guard = source[guard_start:guard_end]
assert "isAndroidApp&&nativeJson" in guard, "Guard must only apply to existing Android database"
assert "['students','attendance','documents','violations'].some(key=>!Array.isArray(db[key]))" in guard, "Missing required section array validation"
for key in required:
    assert key in guard, f"Missing array validation key: {key}"
assert "throw new Error" in guard, "Invalid database must halt startup"
assert "لم يتم حفظ أي تغيير" in guard, "User warning must state no data was saved"
assert "Array.isArray(db.settings)" in guard, "Settings object must be validated"
print("PASS: incomplete existing Android database is blocked before normalization")
