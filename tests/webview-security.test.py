from pathlib import Path

source = Path("android/app/src/main/java/dz/mushrifi/app/MainActivity.java").read_text(encoding="utf-8")
required = [
    "settings.setAllowFileAccessFromFileURLs(false);",
    "settings.setAllowUniversalAccessFromFileURLs(false);",
    "settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);",
    "settings.setSafeBrowsingEnabled(true);",
]
missing = [item for item in required if item not in source]
if missing:
    raise SystemExit("WebView security regression: missing " + ", ".join(missing))
print("WebView local-file and mixed-content hardening checks passed.")

manifest = Path("android/app/src/main/AndroidManifest.xml").read_text(encoding="utf-8")
if 'android:usesCleartextTraffic="false"' not in manifest:
    raise SystemExit("Network security regression: cleartext traffic must remain disabled")
print("Android manifest cleartext-traffic check passed.")
