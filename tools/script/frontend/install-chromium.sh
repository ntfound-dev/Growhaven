#!/usr/bin/env bash
set -euo pipefail

# GitHub's Ubuntu runner includes an unrelated Microsoft product feed.
# Chromium needs Ubuntu packages, not this feed. Keep APT signature checks
# and every other repository intact. Do not modify developer machines.
if [[ "${GITHUB_ACTIONS:-}" == "true" && "${RUNNER_OS:-}" == "Linux" ]]; then
  sudo python3 - <<'PY'
from pathlib import Path
import re

feed = re.compile(r"https?://packages\.microsoft\.com/ubuntu/24\.04/prod/?(?=\s|$)")
directory = Path("/etc/apt/sources.list.d")
for path in [Path("/etc/apt/sources.list"), *directory.glob("*.list")]:
    if not path.is_file():
        continue
    original = path.read_text()
    lines = original.splitlines(keepends=True)
    updated = "".join("# Disabled for Chromium CI: " + line
                      if re.match(r"^\s*deb(?:-src)?\s", line) and feed.search(line)
                      else line for line in lines)
    if updated != original:
        path.write_text(updated)
        print(f"Disabled unused Microsoft feed in {path}")
for path in directory.glob("*.sources"):
    original = path.read_text()
    stanzas = re.split(r"(\n[ \t]*\n)", original)
    for i in range(0, len(stanzas), 2):
        stanza = stanzas[i]
        uris = re.search(r"(?im)^URIs:[^\n]*(?:\n[ \t]+[^\n]*)*", stanza)
        if not uris or not feed.search(uris.group()):
            continue
        remaining = [uri for uri in uris.group().split(":", 1)[1].split()
                     if not feed.fullmatch(uri)]
        if remaining:
            stanzas[i] = stanza[:uris.start()] + "URIs: " + " ".join(remaining) + stanza[uris.end():]
        else:
            enabled = re.compile(r"(?im)^Enabled:[^\n]*")
            stanzas[i] = enabled.sub("Enabled: no", stanza) if enabled.search(stanza) else stanza.rstrip("\n") + "\nEnabled: no\n"
    updated = "".join(stanzas)
    if updated != original:
        path.write_text(updated)
        print(f"Disabled unused Microsoft feed in {path}")
PY
fi

# Use the locked Playwright version; propagate any real install failure.
npx --no-install playwright install --with-deps chromium
