#!/usr/bin/env bash
# Manual same-source inert recovery only; no token transfer or funding.
set +x
set -euo pipefail
umask 077
fail(){ printf '%s\n' "$1" >&2; exit 1; }
root="$(cd "$(dirname "$0")/../../.." && pwd)"
[[ "${GITHUB_REPOSITORY:-}" == ntfound-dev/Growhaven && "${GITHUB_REF:-}" == refs/heads/main ]] || fail "Unexpected repository or ref"
[[ "${GITHUB_EVENT_NAME:-}" == workflow_dispatch && "${APPROVAL:-}" == 'RESUBMIT growhavenV0.1 WORLD' ]] || fail "Explicit manual deployment approval required"
[[ "${MAX_DEPOSIT_GNOT:-}" =~ ^(7[2-9]|80)$ ]] || fail "Explicit deposit cap 72–80 GNOT required"
[[ "${GITHUB_SHA:-}" =~ ^[0-9a-f]{40}$ && "$(git -C "$root" rev-parse HEAD)" == "$GITHUB_SHA" ]] || fail "Wrong workflow checkout"
REVIEW_COMMIT=95ffc5a3096ccc5004d315934dd29005a3028a23
git -C "$root" diff --exit-code "$REVIEW_COMMIT" HEAD -- contracts/gno/world contracts/gno/settlement contracts/gno/grow tools/release/prepare/prepare-world-full-release.py tools/release/prepare/prepare-world-v01-local.py tools/release/prepare/prepare-v01-release.py tools/release/verify/check-v01-public.mjs || fail "Candidate source changed since simulation"
[[ "${GNO_CHAIN_ID:-}" == onyx-1 && "${GNO_RPC_URL:-}" == https://rpc.onyx.testnets.gno.land:443 && "${GNO_DEPLOYER_ADDRESS:-}" == g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v ]] || fail "Wrong Onyx scope"
V01_PACKAGE=growhaven_v0_1
[[ -n "${GNO_MNEMONIC:-}" && -n "${GNO_KEY_PASSWORD:-}" && "$GNO_MNEMONIC" != *$'\n'* && "$GNO_KEY_PASSWORD" != *$'\n'* ]] || fail "Wallet secrets missing or invalid"
work="$(mktemp -d "${RUNNER_TEMP:-/tmp}/growhaven-v01.XXXXXXXX")"
trap 'rm -rf -- "$work"' EXIT
rpc="$GNO_RPC_URL"
realm="gno.land/r/$GNO_DEPLOYER_ADDRESS/$V01_PACKAGE"
python3 "$root/tools/release/prepare/prepare-v01-release.py" "$work/bundle"
python3 "$root/tools/release/prepare/prepare-v01-release.py" --verify "$work/bundle"
node "$root/tools/release/verify/check-v01-inert-receipt.mjs" "$work/bundle"
node "$root/tools/release/verify/check-grow-source.mjs" --require-initialized
mkdir "$work/keybase"
if ! printf '%s\n%s\n%s\n' "$GNO_MNEMONIC" "$GNO_KEY_PASSWORD" "$GNO_KEY_PASSWORD" | env -u GNO_MNEMONIC -u GNO_KEY_PASSWORD gnokey -home "$work/keybase" -insecure-password-stdin add -recover growhaven >"$work/import.log" 2>&1; then
 fail "Wallet import failed; raw output withheld"
fi
unset GNO_MNEMONIC
actual="$(gnokey -home "$work/keybase" list 2>/dev/null | awk '$2=="growhaven" {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}')"
[[ "$actual" == "$GNO_DEPLOYER_ADDRESS" ]] || fail "Derived wallet mismatch"
# GPAS reported 71297300 ugnot required; original cap 70000000.
# Same source; only user-approved storage cap changes.
gas=400000000
deposit=$((MAX_DEPOSIT_GNOT * 1000000))
printf 'Source commit: %s\nRealm: %s\nGas ceiling: %s\nApproved maximum deposit: %s ugnot\n' "$REVIEW_COMMIT" "$realm" "$gas" "$deposit"
cat "$work/bundle/manifest.json"
# Recheck exact original receipt and inert status immediately before the only write.
node "$root/tools/release/verify/check-v01-inert-receipt.mjs" "$work/bundle"
# CLI preflight simulation then broadcast once. No automatic retry.
if ! printf '%s\n' "$GNO_KEY_PASSWORD" | env -u GNO_KEY_PASSWORD gnokey -home "$work/keybase" -remote "$rpc" -insecure-password-stdin maketx addpkg -pkgpath "$realm" -pkgdir "$work/bundle/$V01_PACKAGE" -chainid onyx-1 -gas-fee 1000000ugnot -gas-wanted "$gas" -max-deposit "${deposit}ugnot" -simulate test growhaven >"$work/result.log" 2>&1; then
 node "$root/tools/release/verify/onyx-diagnostics.mjs" failure "$work/result.log"
 fail "Addpkg failed or receipt unknown; check public package and wallet history before any retry"
fi
unset GNO_KEY_PASSWORD
height="$(awk '/^HEIGHT:/ {print $2}' "$work/result.log" | tail -n1)"
hash="$(awk '/^TX HASH:/ {print $3}' "$work/result.log" | tail -n1)"
[[ "$height" =~ ^[1-9][0-9]*$ && "$hash" =~ ^([A-Za-z0-9+/]{43}=|[A-Fa-f0-9]{64})$ ]] || fail "Missing committed receipt; do not retry"
printf 'Committed addpkg receipt: %s\nHeight: %s\n' "$hash" "$height"
printf '### World resubmit receipt (activation pending)\n\n- Tx: `%s`\n- Height: %s\n' "$hash" "$height" >> "$GITHUB_STEP_SUMMARY"
node "$root/tools/release/verify/onyx-diagnostics.mjs" success "$work/result.log"
for attempt in $(seq 1 18); do
 if node "$root/tools/release/verify/check-v01-public.mjs" "$work/bundle" "$V01_PACKAGE" live "$hash"; then
  printf '\nWorld V0.1 public source and receipt verified.\n' >> "$GITHUB_STEP_SUMMARY"
  exit 0
 fi
 if [[ "$attempt" != 18 ]]; then sleep 5; fi
done
fail "Submitted but not yet verified live; inspect GPAS and receipt, never blindly redeploy"
