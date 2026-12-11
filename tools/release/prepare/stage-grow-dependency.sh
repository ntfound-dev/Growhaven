#!/usr/bin/env bash
# Stage exact GROW production source in an isolated local Gno workspace.
# gno test discovers local dependencies via the nearest gnowork.toml.
set -euo pipefail
root="$(cd "$(dirname "$0")/../../.." && pwd)"
[[ "${CI:-}" == true && -n "${RUNNER_TEMP:-}" && "${GNOROOT:-}" == "$RUNNER_TEMP/gno-source" ]] || { echo "Expected disposable CI toolchain" >&2; exit 1; }
test "$(git -C "$GNOROOT" rev-parse HEAD)" = 296f29ac3a70e2110bdc84c0975aa43625b31132
[[ $# == 1 && -d "$1" ]] || { echo "Specify existing temporary workspace" >&2; exit 1; }
workspace="$(cd "$1" && pwd -P)"
case "$workspace" in /tmp/*|"$RUNNER_TEMP"/*) ;; *) echo "Workspace must be temporary" >&2; exit 1;; esac
[[ "$workspace" != "$root" && "$workspace" != "$root/"* && ! -e "$workspace/gnowork.toml" && ! -e "$workspace/grow" ]]
printf '# Disposable Growhaven local dependency workspace\n' >"$workspace/gnowork.toml"
mkdir "$workspace/grow"
for name in token.gno rewards.gno reward-proof.gno premium.gno conversion.gno gnomod.toml; do
  cp "$root/contracts/gno/grow/$name" "$workspace/grow/$name"
  cmp "$root/contracts/gno/grow/$name" "$workspace/grow/$name"
done
echo "Staged exact GROW dependency in temporary gnowork workspace"
