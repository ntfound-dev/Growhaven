#!/usr/bin/env bash
# Disposable local Gno workspace; never deploys to Onyx.
set -euo pipefail
root="$(cd "$(dirname "$0")/../../.." && pwd)"
mode="${1:-}"
case "$mode" in run|run-v015|test|runtime|runtime-unified) ;; *) echo "Usage: local.sh run|run-v015|test|runtime|runtime-unified" >&2; exit 2;; esac
: "${GNOROOT:?Set GNOROOT to the pinned Gno source checkout}"
gno_source="$(cd "$GNOROOT" && pwd -P)"
test "$(git -C "$gno_source" rev-parse HEAD)" = 296f29ac3a70e2110bdc84c0975aa43625b31132 || { echo "Expected Gno v1.8.1-rc.1 source" >&2; exit 1; }
command -v gno >/dev/null
if [[ "$mode" != test ]]; then command -v gnodev >/dev/null; fi
if [[ "$mode" == runtime || "$mode" == runtime-unified ]]; then command -v gnokey >/dev/null; fi
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
ln -s "$gno_source" "$work/gno-source"
# Existing CI staging helpers require a disposable workspace and exact toolchain.
export CI=true RUNNER_TEMP="$work" GNOROOT="$work/gno-source"
cd "$root"
if [[ "$mode" == runtime ]]; then
 bash tools/tests/contracts/gno/v015-onboarding-local.sh
 exit
fi
if [[ "$mode" == runtime-unified ]]; then
 bash tools/tests/contracts/gno/unified-staking-local.sh
 exit
fi
bash tools/release/prepare/stage-grow-dependency.sh "$work"
if [[ "$mode" == test ]]; then
 python3 tools/release/prepare/prepare-world-full-release.py "$work/world_full"
 (cd "$work/world_full" && gno test -v .)
 (cd contracts/gno/grow && gno test -v .)
elif [[ "$mode" == run-v015 ]]; then
 python3 tools/release/prepare/prepare-v015-release.py "$work/candidate"
 mkdir "$work/keys"
 echo "Disposable Gno RPC: http://127.0.0.1:26669 (growhaven-local)"
 gnodev local -C "$work/candidate/growhaven_market_v0_1_5" -home "$work/keys" -chain-id growhaven-local -node-rpc-listener 127.0.0.1:26669 -interactive=false -no-web -no-watch -without-quarantined-examples=true -empty-blocks=true
else
 python3 tools/release/prepare/prepare-unified-economy-release.py "$work/candidate"
 target="$work/candidate/growhaven_v0_1_5_5"
 realm="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_v0_1_5_5"
 mkdir "$work/keys"
 echo "Disposable Unified V0.1.5.5 RPC: http://127.0.0.1:26669 (growhaven-local)"
 # Use the same package deposit as the signed Unified harness, but no fixtures.
 gnodev local -C "$target" -paths "$realm?deposit=150000000ugnot" -home "$work/keys" -chain-id growhaven-local -node-rpc-listener 127.0.0.1:26669 -interactive=false -no-web -no-watch -without-quarantined-examples=true -empty-blocks=true
fi
