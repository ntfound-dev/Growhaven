#!/usr/bin/env bash
# Stage only reviewed GROW production files into an isolated pinned CI toolchain.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
[[ "${CI:-}" == true && -n "${RUNNER_TEMP:-}" && "${GNOROOT:-}" == "$RUNNER_TEMP/gno-source" ]] || { echo "Expected disposable CI toolchain" >&2; exit 1; }
test "$(git -C "$GNOROOT" rev-parse HEAD)" = fc79041f4cd1a7b3ed4b316dc5ac14162eb78730
dest="$GNOROOT/examples/gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow"
test ! -e "$dest"
mkdir -p "$dest"
for name in token.gno rewards.gno reward-proof.gno premium.gno conversion.gno gnomod.toml; do
  cp "$root/contracts/grow/$name" "$dest/$name"
done
echo "Staged exact GROW dependency for local compile only"
