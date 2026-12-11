#!/usr/bin/env bash
# Explicit manual Market-only deployment. No resubmit, token init or funding.
set +x
set -euo pipefail
umask 077
fail(){ printf '%s\n' "$1" >&2; exit 1; }
root="$(cd "$(dirname "$0")/../../.." && pwd)"
[[ "${GITHUB_REPOSITORY:-}" == ntfound-dev/Growhaven && "${GITHUB_REF:-}" == refs/heads/main ]] || fail "Unexpected repository or ref"
[[ "${REVIEW_COMMIT:-}" =~ ^[0-9a-f]{40}$ && "$(git -C "$root" rev-parse HEAD)" == "$REVIEW_COMMIT" ]] || fail "Wrong source commit"
[[ "${GNO_CHAIN_ID:-}" == onyx-1 && "${GNO_RPC_URL:-}" == https://rpc.onyx.testnets.gno.land:443 && "${GNO_DEPLOYER_ADDRESS:-}" == g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v ]] || fail "Wrong Onyx scope"
[[ "${GITHUB_EVENT_NAME:-}" == workflow_dispatch && "${APPROVAL:-}" == 'DEPLOY growhavenV0.1.5 MARKET FRESH' ]] || fail "Explicit manual approval required"
[[ "${MAX_DEPOSIT_GNOT:-}" =~ ^([1-9]|[12][0-9]|30)$ ]] || fail "Deposit cap must be whole GNOT 1–30"
V015_PACKAGE=growhaven_market_v0_1_5
[[ -n "${GNO_MNEMONIC:-}" && -n "${GNO_KEY_PASSWORD:-}" && "$GNO_MNEMONIC" != *$'\n'* && "$GNO_KEY_PASSWORD" != *$'\n'* ]] || fail "Wallet secrets missing or invalid"
work="$(mktemp -d "${RUNNER_TEMP:-/tmp}/growhaven-v015.XXXXXXXX")"
trap 'rm -rf -- "$work"' EXIT
rpc="$GNO_RPC_URL"
realm="gno.land/r/$GNO_DEPLOYER_ADDRESS/$V015_PACKAGE"
python3 "$root/tools/release/prepare/prepare-v015-release.py" "$work/bundle"
python3 "$root/tools/release/prepare/prepare-v015-release.py" "$work/recheck"
diff -qr "$work/bundle" "$work/recheck"
python3 - "$work/bundle/$V015_PACKAGE" <<'PY'
from pathlib import Path
import sys
p=Path(sys.argv[1]);size=sum(f.stat().st_size for f in p.iterdir() if f.is_file())
print("Source bytes:",size)
print("Indicative storage at prior GPAS 100 ugnot/byte (not activation quote):",size*100,"ugnot")
PY
node "$root/tools/release/verify/check-v015-public.mjs" "$work/bundle" growhaven_v0_1_5 live 2GMde7humaEX8nygxPuGBU5F7NRl/77QzYRFCrd1zdk=
node "$root/tools/release/verify/check-v015-public.mjs" "$work/bundle" "$V015_PACKAGE" absent
node "$root/tools/release/verify/v013-grow-live-proof.mjs"
mkdir "$work/keybase"
if ! printf '%s\n%s\n%s\n' "$GNO_MNEMONIC" "$GNO_KEY_PASSWORD" "$GNO_KEY_PASSWORD" | env -u GNO_MNEMONIC -u GNO_KEY_PASSWORD gnokey -home "$work/keybase" -insecure-password-stdin add -recover growhaven >"$work/import.log" 2>&1; then
 fail "Wallet import failed; raw output withheld"
fi
unset GNO_MNEMONIC
actual="$(gnokey -home "$work/keybase" list 2>/dev/null | awk '$2=="growhaven" {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}')"
[[ "$actual" == "$GNO_DEPLOYER_ADDRESS" ]] || fail "Derived wallet mismatch"
# Exact-source simulation is required by workflow gate. Conservative cap.
gas=100000000
deposit=$((MAX_DEPOSIT_GNOT * 1000000))
printf 'Source commit: %s\nRealm: %s\nGas ceiling: %s\nApproved maximum deposit: %s ugnot\n' "$REVIEW_COMMIT" "$realm" "$gas" "$deposit"
cat "$work/bundle/manifest.json"
node "$root/tools/release/verify/check-v015-public.mjs" "$work/bundle" growhaven_v0_1_5 live 2GMde7humaEX8nygxPuGBU5F7NRl/77QzYRFCrd1zdk=
node "$root/tools/release/verify/check-v015-public.mjs" "$work/bundle" "$V015_PACKAGE" absent
if ! printf '%s\n' "$GNO_KEY_PASSWORD" | env -u GNO_KEY_PASSWORD gnokey -home "$work/keybase" -remote "$rpc" -insecure-password-stdin maketx addpkg -pkgpath "$realm" -pkgdir "$work/bundle/$V015_PACKAGE" -chainid onyx-1 -gas-fee 1000000ugnot -gas-wanted "$gas" -max-deposit "${deposit}ugnot" -simulate test growhaven >"$work/result.log" 2>&1; then
 node "$root/tools/release/verify/onyx-diagnostics.mjs" failure "$work/result.log"
 fail "Addpkg failed or receipt unknown; check public package and wallet history before retry"
fi
unset GNO_KEY_PASSWORD
height="$(awk '/^HEIGHT:/ {print $2}' "$work/result.log" | tail -n1)"
hash="$(awk '/^TX HASH:/ {print $3}' "$work/result.log" | tail -n1)"
[[ "$height" =~ ^[1-9][0-9]*$ && "$hash" =~ ^([A-Za-z0-9+/]{43}=|[A-Fa-f0-9]{64})$ ]] || fail "Missing committed receipt; do not retry"
printf 'Committed addpkg receipt: %s\nHeight: %s\n' "$hash" "$height"
printf '### Market V0.1.5 addpkg receipt (activation pending)\n\n- Tx: `%s`\n- Height: %s\n' "$hash" "$height" >> "$GITHUB_STEP_SUMMARY"
node "$root/tools/release/verify/onyx-diagnostics.mjs" success "$work/result.log"
for attempt in $(seq 1 24); do
 if node "$root/tools/release/verify/check-v015-public.mjs" "$work/bundle" "$V015_PACKAGE" live "$hash"; then
  printf '\nMarket V0.1.5 public source and receipt verified.\n' >> "$GITHUB_STEP_SUMMARY"
  exit 0
 fi
 if [[ "$attempt" != 24 ]]; then sleep 5; fi
done
fail "Submitted but not yet verified live; inspect GPAS and receipt, never blindly redeploy"
