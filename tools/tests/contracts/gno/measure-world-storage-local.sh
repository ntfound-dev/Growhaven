#!/usr/bin/env bash
# Measure only pristine package state on an isolated loopback node. Genesis
# storage is not an Onyx EnablePackage receipt and cannot authorize deployment.
set -euo pipefail
root="$(cd "$(dirname "$0")/../../../.." && pwd)"
[[ "${CI:-}" == true && -n "${RUNNER_TEMP:-}" && "${GNOROOT:-}" == "$RUNNER_TEMP/gno-source" ]] || exit 1
work="$(mktemp -d)"
home="$work/keys"
listen=127.0.0.1:26671
rpc="http://$listen"
chain=growhaven-storage-probe-ci
world="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full"
grow="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow"
node_pid=""
cleanup(){ if [[ -n "$node_pid" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -rf "$work"; }
trap cleanup EXIT
bash "$root/tools/release/prepare/stage-grow-dependency.sh" "$work"
python3 "$root/tools/release/prepare/prepare-world-full-release.py" "$work/world"
find "$work/world" -maxdepth 1 -name '*_test.gno' -type f -delete
[[ "$(find "$work/world" -maxdepth 1 -type f | wc -l)" == "$(find "$root/contracts/gno/world" -maxdepth 1 -type f ! -name '*_test.gno' \( -name '*.gno' -o -name gnomod.toml \) | wc -l)" ]]
printf 'Storage probe source commit: %s\n' "$(git -C "$root" rev-parse HEAD)"
for file in "$work/world/"*; do printf '%s %s\n' "$(git hash-object --no-filters "$file")" "$(basename "$file")"; done
mkdir -p "$home"
printf 'local-storage-probe-only\nlocal-storage-probe-only\n' | gnokey -home "$home" -insecure-password-stdin add probe >/dev/null 2>&1
gnodev local -C "$work/world" -home "$home" -chain-id "$chain" -node-rpc-listener "$listen" -interactive=false -no-web -no-watch -without-quarantined-examples=true -empty-blocks=true >"$work/node.log" 2>&1 &
node_pid=$!
ready=false
for _ in $(seq 1 60); do
 if ! kill -0 "$node_pid" 2>/dev/null; then echo "Storage probe unavailable: local node stopped; raw log withheld."; break; fi
 if curl -fsS --max-time 3 "$rpc/status" 2>/dev/null | grep -q "$chain" && gnokey -home "$home" -remote "$rpc" query -data "$world.FarmCount()" vm/qeval 2>/dev/null | grep -Fq '(0 int)'; then ready=true; break; fi
 sleep 1
done
if [[ "$ready" != true ]]; then echo "STORAGE_PROBE_UNAVAILABLE: no pristine local realm proof; World Full broadcast remains held."; exit 0; fi
# Query both GROW and World Full for a same-environment calibration.
# GROW historical GPAS size was 230788 bytes; local state may differ from GPAS.
for realm in "$grow" "$world"; do
 if ! gnokey -home "$home" -remote "$rpc" query -data "$realm" vm/qstorage >"$work/storage.log" 2>&1; then
  printf 'STORAGE_PROBE_UNAVAILABLE %s\n' "$realm"; continue
 fi
 python3 - "$realm" "$work/storage.log" <<'PY'
import re, sys, json
from pathlib import Path
m = re.search(r"storage: (\d+), deposit: (\d+)", Path(sys.argv[2]).read_text())
if not m or int(m[1]) <= 0:
    print("STORAGE_PROBE_UNAVAILABLE " + sys.argv[1])
else:
    print("STORAGE_PROBE " + json.dumps({"realm":sys.argv[1],"local_genesis_bytes":int(m[1]),"local_genesis_deposit_raw":int(m[2]),"illustrative_ugnot_at_prior_gpas_rate":int(m[1])*100}))
PY
done
echo "Local pristine state only; not an exact Onyx EnablePackage estimate or authorization."
