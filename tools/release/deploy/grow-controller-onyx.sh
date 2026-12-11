#!/usr/bin/env bash
# Manual Onyx controller calls only. No launch, allocation change, sale or transfer.
set +x
set -euo pipefail
umask 077
fail(){ echo "$1" >&2; exit 1; }
root="$(cd "$(dirname "$0")/../../.." && pwd)"
controller=g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v
realm="gno.land/r/$controller/grow"
[[ "${GNO_PACKAGE:-}" == grow && "${GITHUB_EVENT_NAME:-}" == workflow_dispatch && "${GITHUB_REF:-}" == refs/heads/main && "${GITHUB_REPOSITORY:-}" == ntfound-dev/Growhaven ]] || fail "Manual GROW controller workflow required."
[[ "${GITHUB_SHA:-}" =~ ^[0-9a-f]{40}$ && "$(git -C "$root" rev-parse HEAD)" == "$GITHUB_SHA" ]] || fail "Exact CI checkout required."
[[ "${GNO_CHAIN_ID:-}" == onyx-1 && "${GNO_RPC_URL:-}" == https://rpc.onyx.testnets.gno.land:443 && "${GNO_DEPLOYER_ADDRESS:-}" == "$controller" ]] || fail "Wrong network or controller."
case "${DEPLOY_MODE:-}" in
 initialize) method=Initialize; before=--expect-uninitialized; after=--expect-unregistered ;;
 register) method=RegisterGROW; before=--expect-unregistered; after=--require-initialized ;;
 *) fail "Unsupported GROW controller operation." ;;
esac
[[ -n "${GNO_MNEMONIC:-}" && -n "${GNO_KEY_PASSWORD:-}" && "$GNO_MNEMONIC" != *$'\n'* && "$GNO_KEY_PASSWORD" != *$'\n'* ]] || fail "Invalid wallet secret configuration."
work="$(mktemp -d "${RUNNER_TEMP:-/tmp}/grow-controller.XXXXXXXX")"
trap 'rm -rf -- "$work"' EXIT
rpc="$GNO_RPC_URL"
curl --fail --silent --show-error --max-time 20 "$rpc/status" >"$work/status.json"
node -e 'const r=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).result;if(r?.node_info?.network!=="onyx-1"||r?.sync_info?.catching_up!==false)process.exit(1)' "$work/status.json" || fail "Wrong or unsynced Onyx."
python3 "$root/tools/release/prepare/prepare-grow-release.py" "$work/staged"
python3 "$root/tools/release/verify/check-grow-release-manifest.py" "$work/staged" simulate
node "$root/tools/release/verify/check-grow-source.mjs" "$before"
home="$work/keybase"
mkdir -p "$home"
if ! printf '%s\n%s\n%s\n' "$GNO_MNEMONIC" "$GNO_KEY_PASSWORD" "$GNO_KEY_PASSWORD" | env -u GNO_MNEMONIC -u GNO_KEY_PASSWORD gnokey -home "$home" -insecure-password-stdin add -recover growhaven >"$work/import.log" 2>&1; then fail "Controller key import failed."; fi
unset GNO_MNEMONIC
actual="$(gnokey -home "$home" list 2>/dev/null | awk '$2=="growhaven" {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}')"
[[ "$actual" == "$controller" ]] || fail "Derived signer is not the immutable GROW controller."
# Repeat readiness immediately before signing. Explicit bounded deposit; no attached coins.
node "$root/tools/release/verify/check-grow-source.mjs" "$before"
echo "GROW controller operation: $method, 30M gas, 1 GNOT fee, 5 GNOT max storage deposit"
if ! printf '%s\n' "$GNO_KEY_PASSWORD" | env -u GNO_KEY_PASSWORD gnokey -home "$home" -remote "$rpc" -insecure-password-stdin maketx call -chainid onyx-1 -gas-fee 1000000ugnot -gas-wanted 30000000 -max-deposit 5000000ugnot -pkgpath "$realm" -func "$method" -simulate test growhaven >"$work/result.log" 2>&1; then
 node "$root/tools/release/verify/onyx-diagnostics.mjs" failure "$work/result.log"
 fail "Controller call failed or receipt uncertain; verify before retrying."
fi
unset GNO_KEY_PASSWORD
height="$(awk '/^HEIGHT:/ {print $2}' "$work/result.log" | tail -n1)"
hash="$(awk '/^TX HASH:/ {print $3}' "$work/result.log" | tail -n1)"
[[ "$height" =~ ^[1-9][0-9]*$ && "$hash" =~ ^([A-Za-z0-9+/]{43}=|[A-Fa-f0-9]{64})$ ]] || fail "Missing committed receipt; verify state, never retry blindly."
printf 'Committed %s receipt: %s\nHeight: %s\n' "$method" "$hash" "$height"
node "$root/tools/release/verify/onyx-diagnostics.mjs" success "$work/result.log"
node "$root/tools/release/verify/check-grow-source.mjs" "$after"
printf '### GROW %s verified\n\n- Receipt: `%s`\n- Height: %s\n' "$method" "$hash" "$height" >> "$GITHUB_STEP_SUMMARY"
