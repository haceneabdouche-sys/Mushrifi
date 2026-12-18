from pathlib import Path

source = Path("android/app/src/main/java/dz/mushrifi/app/MainActivity.java").read_text(encoding="utf-8")
method_start = source.find("@JavascriptInterface public boolean saveDatabase(String json)")
if method_start < 0:
    raise SystemExit("AndroidBridge.saveDatabase method not found")
method = source[method_start:source.find("@JavascriptInterface", method_start + 10)]
checks = [
    "if (json == null || !LicenseManager.canWrite(MainActivity.this)) return false;",
    "new org.json.JSONObject(json);",
    "catch (org.json.JSONException e)",
    "return localDb.write(json);",
]
missing = [snippet for snippet in checks if snippet not in method]
if missing:
    raise SystemExit("Database input validation missing: " + ", ".join(missing))
if method.find("new org.json.JSONObject(json);") > method.find("return localDb.write(json);"):
    raise SystemExit("JSON validation must occur before encrypted database write")
print("Native database JSON validation checks passed.")
