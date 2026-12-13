#!/usr/bin/env bash
# Testnet-only candidate publication; no Initialize, RegisterGROW, transfers or migration.
set +x
set -euo pipefail
umask 077
fail(){ printf '%s\n' "$1" >&2; exit 1; }
root="$(cd "$(dirname "$0")/../../.." && pwd)"
[[ "${GITHUB_REPOSITORY:-}" == ntfound-dev/Growhaven && "${GITHUB_REF:-}" == refs/heads/main ]] || fail "Unexpected repository or ref"
[[ "${MODE:-}" == simulate || "${MODE:-}" == deploy ]] || fail "Invalid mode"
[[ "${GITHUB_EVENT_NAME:-}" == workflow_dispatch || ( "${GITHUB_EVENT_NAME:-}" == push && "$MODE" == simulate ) ]] || fail "Unexpected trigger; deployment must be manual"
[[ "${MODE}" != deploy || "${APPROVAL:-}" == 'DEPLOY GROW TESTNET UNINITIALIZED' ]] || fail "Explicit deployment approval required"
[[ "${MAX_DEPOSIT_GNOT:-}" =~ ^([1-9]|[1-9][0-9]|1[0-4][0-9]|150)$ ]] || fail "Deposit cap must be whole GNOT 1–150"
[[ "${REVIEW_COMMIT:-}" =~ ^[0-9a-f]{40}$ && "$(git -C "$root" rev-parse HEAD)" == "$REVIEW_COMMIT" ]] || fail "Wrong source commit"
[[ "${GNO_CHAIN_ID:-}" == onyx-1 && ( "${GNO_RPC_URL:-}" == https://rpc.onyx.testnets.gno.land:443 || "${GNO_RPC_URL:-}" == https://onyx.rpc.onbloc.xyz || "${GNO_RPC_URL:-}" == https://rpc.latest.testnets.gno.land:443 ) && "${GNO_DEPLOYER_ADDRESS:-}" == g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v ]] || fail "Wrong Onyx scope"
[[ "${TOKEN_PACKAGE:-}" == grow_v0_1_5_5 ]] || fail "Uninitialized token candidate only"
[[ -n "${GNO_MNEMONIC:-}" && -n "${GNO_KEY_PASSWORD:-}" && "$GNO_MNEMONIC" != *$'\n'* && "$GNO_KEY_PASSWORD" != *$'\n'* ]] || fail "Wallet secrets missing or invalid"
work="$(mktemp -d "${RUNNER_TEMP:-/tmp}/growhaven-token.XXXXXXXX")"
trap 'rm -rf -- "$work"' EXIT
rpc="$(node "$root/tools/release/verify/select-onyx-rpc.mjs")"
[[ "$rpc" == https://onyx.rpc.onbloc.xyz || "$rpc" == https://rpc.onyx.testnets.gno.land:443 || "$rpc" == https://rpc.latest.testnets.gno.land:443 ]] || fail "Unapproved selected endpoint"
export GROW_ONYX_READ_RPC="$rpc"
realm="gno.land/r/$GNO_DEPLOYER_ADDRESS/$TOKEN_PACKAGE"
python3 "$root/tools/release/prepare/prepare-tokenomics-release.py" "$work/bundle/$TOKEN_PACKAGE"
python3 "$root/tools/release/prepare/prepare-tokenomics-release.py" "$work/recheck/$TOKEN_PACKAGE"
diff -qr "$work/bundle" "$work/recheck"
python3 - "$work/bundle/$TOKEN_PACKAGE" <<'PY'
from pathlib import Path
import sys
p=Path(sys.argv[1]);size=sum(f.stat().st_size for f in p.iterdir() if f.is_file())
print("Source bytes:",size)
print("Indicative storage at prior GPAS 100 ugnot/byte (not activation quote):",size*100,"ugnot")
PY
node "$root/tools/release/verify/v013-grow-live-proof.mjs"
node "$root/tools/release/verify/check-tokenomics-public.mjs" "$work/bundle" absent
mkdir "$work/keybase"
if ! printf '%s\n%s\n%s\n' "$GNO_MNEMONIC" "$GNO_KEY_PASSWORD" "$GNO_KEY_PASSWORD" | env -u GNO_MNEMONIC -u GNO_KEY_PASSWORD gnokey -home "$work/keybase" -insecure-password-stdin add -recover growhaven >"$work/import.log" 2>&1; then
 fail "Wallet import failed; raw output withheld"
fi
unset GNO_MNEMONIC
actual="$(gnokey -home "$work/keybase" list 2>/dev/null | awk '$2=="growhaven" {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}')"
[[ "$actual" == "$GNO_DEPLOYER_ADDRESS" ]] || fail "Derived wallet mismatch"
# Conservative testnet ceilings, explicitly selected in the workflow.
gas=650000000
deposit=$((MAX_DEPOSIT_GNOT * 1000000))
printf 'Source commit: %s\nRealm: %s\nMode: %s\nGas ceiling: %s\nMaximum deposit: %s ugnot\n' "$REVIEW_COMMIT" "$realm" "$MODE" "$gas" "$deposit"
cat "$work/bundle/$TOKEN_PACKAGE-manifest.json"
simulate=only
if [[ "$MODE" == deploy ]]; then simulate=test; fi
node "$root/tools/release/verify/check-tokenomics-public.mjs" "$work/bundle" absent
if ! printf '%s\n' "$GNO_KEY_PASSWORD" | env -u GNO_KEY_PASSWORD gnokey -home "$work/keybase" -remote "$rpc" -insecure-password-stdin maketx addpkg -pkgpath "$realm" -pkgdir "$work/bundle/$TOKEN_PACKAGE" -chainid onyx-1 -gas-fee 1000000ugnot -gas-wanted "$gas" -max-deposit "${deposit}ugnot" -simulate "$simulate" growhaven >"$work/result.log" 2>&1; then
 node "$root/tools/release/verify/onyx-diagnostics.mjs" failure "$work/result.log"
 fail "Simulation or addpkg failed; inspect public package and receipt before retry"
fi
unset GNO_KEY_PASSWORD
node "$root/tools/release/verify/onyx-diagnostics.mjs" success "$work/result.log" | tee "$RUNNER_TEMP/grow-onyx-report.txt"
if [[ "$MODE" == simulate ]]; then
 grep -Eq '^(Gas used|Estimated gas): [1-9][0-9]*$' "$RUNNER_TEMP/grow-onyx-report.txt" || fail "Numeric gas estimate unavailable"
 node "$root/tools/release/verify/check-tokenomics-public.mjs" "$work/bundle" absent
 printf '### GROW token candidate simulation only\n\n- Source: %s\n- Realm: %s\n- Deposit ceiling: %s GNOT\n- No broadcast.\n' "$REVIEW_COMMIT" "$realm" "$MAX_DEPOSIT_GNOT" >> "$GITHUB_STEP_SUMMARY"
 exit 0
fi
height="$(awk '/^HEIGHT:/ {print $2}' "$work/result.log" | tail -n1)"
hash="$(awk '/^TX HASH:/ {print $3}' "$work/result.log" | tail -n1)"
[[ "$height" =~ ^[1-9][0-9]*$ && "$hash" =~ ^([A-Za-z0-9+/]{43}=|[A-Fa-f0-9]{64})$ ]] || fail "Missing receipt; do not retry"
printf 'Committed receipt: %s\nHeight: %s\n' "$hash" "$height"
printf '### GROW token candidate receipt (activation pending)\n\n- Tx: %s\n- Height: %s\n' "$hash" "$height" >> "$GITHUB_STEP_SUMMARY"
node "$root/tools/release/verify/check-tokenomics-public.mjs" "$work/bundle" committed "$hash"
printf '\nPublication receipt verified; activation may still be pending. No token initialized or registered.\n' >> "$GITHUB_STEP_SUMMARY"
