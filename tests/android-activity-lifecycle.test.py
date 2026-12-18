from pathlib import Path

source = Path("android/app/src/main/java/dz/mushrifi/app/MainActivity.java").read_text(encoding="utf-8")

checks = {
    "Activity destruction override": "@Override protected void onDestroy()",
    "cancel pending chooser callback": "fileCallback.onReceiveValue(null)",
    "stop WebView loading": "web.stopLoading()",
    "remove JavaScript bridge": "web.removeJavascriptInterface(\"AndroidBridge\")",
    "destroy WebView": "web.destroy()",
    "release license worker": "licenseExecutor.shutdownNow()",
    "call superclass teardown": "super.onDestroy();",
}
missing = [name for name, snippet in checks.items() if snippet not in source]
if missing:
    raise SystemExit("Activity lifecycle cleanup missing: " + ", ".join(missing))
print("Android Activity lifecycle cleanup regression test passed.")
