from pathlib import Path

source = Path("android/app/src/main/java/dz/mushrifi/app/MainActivity.java").read_text(encoding="utf-8")
checks = [
    "if (packed.length < 28) throw new IOException",
    "AES-GCM requires a 12-byte IV and at least a 16-byte authentication tag.",
    "Arrays.copyOfRange(packed,0,12)",
    "Arrays.copyOfRange(packed,12,packed.length)",
    "return \"!MUSHRIFI_DB_ERROR!\"",
]
for snippet in checks:
    if snippet not in source:
        raise SystemExit("Missing encrypted database truncation safeguard: " + snippet)
print("Encrypted database payload length regression test passed.")
