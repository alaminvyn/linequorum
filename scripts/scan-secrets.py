"""Scan the project files eligible for a local Git commit without printing values."""

import re
import subprocess
from pathlib import Path

PATTERNS = {
    "private key material": rb"-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----",
    "GitHub token": rb"(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{35,})",
    "AWS access identifier": rb"(?:AKIA|ASIA)[A-Z0-9]{16}",
    "service token": rb"(?:sk-proj-|sk-live-|sk_live_|xox[bpars]-)[A-Za-z0-9_-]{20,}",
    "wallet key assignment": rb"(?im)(?:PRIVATE_KEY|TEST_[A-Z]+_KEY)\s*[:=]\s*[\"']?(?:0x)?[0-9a-f]{64}\b",
}
output = subprocess.check_output(["git", "ls-files", "-z", "-c", "-o", "--exclude-standard"])
paths = sorted({path.decode() for path in output.split(b"\0") if path})
matches = []
for path in paths:
    file = Path(path)
    if file == Path(__file__).relative_to(Path.cwd()) or not file.is_file():
        continue
    content = file.read_bytes()
    if b"\0" in content:
        continue
    matches.extend((path, label) for label, pattern in PATTERNS.items() if re.search(pattern, content))
print("Scanned", len(paths), "eligible project files")
for path, label in matches:
    print(path, label)
raise SystemExit(bool(matches))
