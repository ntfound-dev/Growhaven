#!/usr/bin/env bash
# Prepare a pinned, local OpenZeppelin SDK 30 dependency port (not an audited upstream release).
set -euo pipefail
repo_root="$(cd "$(dirname "$0")/../../.." && pwd)"
root="$(realpath -m "${1:-$repo_root}")"
oz="$root/.stellar-deps/oz-v080"
pin=ddc327eb92d63709436da3a8455f641c2d5476c5
mkdir -p "$(dirname "$oz")"
if [[ ! -d "$oz/.git" ]]; then
  test ! -e "$oz"
  git init "$oz"
  git -C "$oz" remote add origin https://github.com/OpenZeppelin/stellar-contracts.git
  git -C "$oz" fetch --depth=1 origin refs/tags/v0.8.0
  git -C "$oz" checkout --detach FETCH_HEAD
fi
test "$(git -C "$oz" rev-parse HEAD)" = "$pin"
git -C "$oz" diff --quiet HEAD -- . ':!Cargo.toml'
test -z "$(git -C "$oz" ls-files --others --exclude-standard)"
python3 - "$oz" <<'PY'
import pathlib, subprocess, sys
root = pathlib.Path(sys.argv[1])
original = subprocess.check_output(["git", "-C", str(root), "show", "HEAD:Cargo.toml"])
old = b'soroban-sdk = "28.0.0"'
assert original.count(old) == 1
expected = original.replace(old, b'soroban-sdk = "=30.0.0"')
manifest = root / "Cargo.toml"
assert manifest.read_bytes() in (original, expected), "Unexpected dependency edits"
manifest.write_bytes(expected)
PY
echo "Prepared pinned OpenZeppelin 0.8 SDK 30 port: $oz"
