#!/usr/bin/env bash
# Simulation ONLY. No broadcast branch, native transfer, init or funding.
set +x
set -euo pipefail
umask 077
fail(){ printf '%s\n' "$1" >&2; exit 1; }
root="$(cd "$(dirname "$0")/../../.." && pwd)"
[[ "${GITHUB_REPOSITORY:-}" == ntfound-dev/Growhaven && "${GITHUB_REF:-}" == refs/heads/main && ( "${GITHUB_EVENT_NAME:-}" == workflow_dispatch || "${GITHUB_EVENT_NAME:-}" == push ) ]] || fail "Unexpected repository or ref"
[[ "${SIMULATION_ONLY:-}" == true ]] || fail "Simulation-only scope required"
[[ "${REVIEW_COMMIT:-}" =~ ^[0-9a-f]{40}$ && "$(git -C "$root" rev-parse HEAD)" == "$REVIEW_COMMIT" ]] || fail "Wrong source commit"
[[ "${GNO_CHAIN_ID:-}" == onyx-1 && "${GNO_RPC_URL:-}" == https://rpc.onyx.testnets.gno.land:443 && "${GNO_DEPLOYER_ADDRESS:-}" == g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v ]] || fail "Wrong Onyx scope"
[[ "${V013_PACKAGE:-}" == growhaven_market_v0_1_3 ]] || fail "Market-only simulation required"
[[ -n "${GNO_MNEMONIC:-}" && -n "${GNO_KEY_PASSWORD:-}" && "$GNO_MNEMONIC" != *$'\n'* && "$GNO_KEY_PASSWORD" != *$'\n'* ]] || fail "Wallet secrets missing or invalid"
work="$(mktemp -d "${RUNNER_TEMP:-/tmp}/growhaven-v013.XXXXXXXX")"
trap 'rm -rf -- "$work"' EXIT
rpc="$GNO_RPC_URL"
realm="gno.land/r/$GNO_DEPLOYER_ADDRESS/$V013_PACKAGE"
python3 "$root/tools/release/prepare/prepare-v013-release.py" "$work/bundle"
python3 "$root/tools/release/prepare/prepare-v013-release.py" "$work/recheck"
diff -qr "$work/bundle" "$work/recheck"
python3 - "$work/bundle/$V013_PACKAGE" <<'PY'
from pathlib import Path
import sys
p=Path(sys.argv[1]);size=sum(f.stat().st_size for f in p.iterdir() if f.is_file())
print("Source bytes:",size)
print("Indicative storage at prior GPAS 100 ugnot/byte (not activation quote):",size*100,"ugnot")
PY
node "$root/tools/release/verify/check-v013-public.mjs" "$work/bundle" growhaven_v0_1_3 live bYdBWaqkIER8bpZtNFpUJPZqr2+Cv7wUel+YQUz2k1I=
node "$root/tools/release/verify/check-v013-public.mjs" "$work/bundle" "$V013_PACKAGE" absent
node "$root/tools/release/verify/v013-grow-live-proof.mjs"
mkdir "$work/keybase"
if ! printf '%s\n%s\n%s\n' "$GNO_MNEMONIC" "$GNO_KEY_PASSWORD" "$GNO_KEY_PASSWORD" | env -u GNO_MNEMONIC -u GNO_KEY_PASSWORD gnokey -home "$work/keybase" -insecure-password-stdin add -recover growhaven >"$work/import.log" 2>&1; then
 fail "Wallet import failed; raw output withheld"
fi
unset GNO_MNEMONIC
actual="$(gnokey -home "$work/keybase" list 2>/dev/null | awk '$2=="growhaven" {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}')"
[[ "$actual" == "$GNO_DEPLOYER_ADDRESS" ]] || fail "Derived wallet mismatch"
# Provisional simulation limits only; measured results inform later approval.
# V0.1 used 350142694 gas on resubmit and GPAS required 71.2973 GNOT.
# V0.1.2 has additional profile and starter code. Simulation only.
gas=100000000
deposit=30000000
printf 'Source commit: %s\nRealm: %s\nSimulation gas ceiling: %s\nSimulation deposit ceiling: %s ugnot\n' "$REVIEW_COMMIT" "$realm" "$gas" "$deposit"
cat "$work/bundle/manifest.json"
if ! printf '%s\n' "$GNO_KEY_PASSWORD" | env -u GNO_KEY_PASSWORD gnokey -home "$work/keybase" -remote "$rpc" -insecure-password-stdin maketx addpkg -pkgpath "$realm" -pkgdir "$work/bundle/$V013_PACKAGE" -chainid onyx-1 -gas-fee 1000000ugnot -gas-wanted "$gas" -max-deposit "${deposit}ugnot" -simulate only growhaven >"$work/result.log" 2>&1; then
 node "$root/tools/release/verify/onyx-diagnostics.mjs" failure "$work/result.log"
 fail "Simulation failed; no broadcast attempted"
fi
unset GNO_KEY_PASSWORD
node "$root/tools/release/verify/onyx-diagnostics.mjs" success "$work/result.log" | tee "$RUNNER_TEMP/v013-market-simulation.txt"
grep -Eq '^(Gas used|Estimated gas): [1-9][0-9]*$' "$RUNNER_TEMP/v013-market-simulation.txt" || fail "Numeric gas estimate unavailable"
node "$root/tools/release/verify/check-v013-public.mjs" "$work/bundle" growhaven_v0_1_3 live bYdBWaqkIER8bpZtNFpUJPZqr2+Cv7wUel+YQUz2k1I=
node "$root/tools/release/verify/check-v013-public.mjs" "$work/bundle" "$V013_PACKAGE" absent
printf '### V0.1.3 Market simulation only\n\n- Source: `%s`\n- Realm: `%s`\n- No broadcast; World verified live; Market remains absent.\n' "$REVIEW_COMMIT" "$realm" >> "$GITHUB_STEP_SUMMARY"
