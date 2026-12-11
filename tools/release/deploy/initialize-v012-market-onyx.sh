#!/usr/bin/env bash
# Explicit manual idempotent Market initialization. No addpkg, token approval or funding.
set +x
set -euo pipefail
umask 077
fail(){ printf '%s\n' "$1" >&2; exit 1; }
root="$(cd "$(dirname "$0")/../../.." && pwd)"
[[ "${GITHUB_REPOSITORY:-}" == ntfound-dev/Growhaven && "${GITHUB_REF:-}" == refs/heads/main ]] || fail "Unexpected repository or ref"
[[ "${REVIEW_COMMIT:-}" =~ ^[0-9a-f]{40}$ && "$(git -C "$root" rev-parse HEAD)" == "$REVIEW_COMMIT" ]] || fail "Wrong source commit"
[[ "${GNO_CHAIN_ID:-}" == onyx-1 && "${GNO_RPC_URL:-}" == https://rpc.onyx.testnets.gno.land:443 && "${GNO_DEPLOYER_ADDRESS:-}" == g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v ]] || fail "Wrong Onyx scope"
[[ "${GITHUB_EVENT_NAME:-}" == workflow_dispatch && "${APPROVAL:-}" == 'INITIALIZE growhavenV0.1.2 MARKET' ]] || fail "Explicit manual approval required"
V012_PACKAGE=growhaven_market_v0_1_2
[[ -n "${GNO_MNEMONIC:-}" && -n "${GNO_KEY_PASSWORD:-}" && "$GNO_MNEMONIC" != *$'\n'* && "$GNO_KEY_PASSWORD" != *$'\n'* ]] || fail "Wallet secrets missing or invalid"
work="$(mktemp -d "${RUNNER_TEMP:-/tmp}/growhaven-v012.XXXXXXXX")"
trap 'rm -rf -- "$work"' EXIT
rpc="$GNO_RPC_URL"
realm="gno.land/r/$GNO_DEPLOYER_ADDRESS/$V012_PACKAGE"
python3 "$root/tools/release/prepare/prepare-v012-release.py" "$work/bundle"
python3 "$root/tools/release/prepare/prepare-v012-release.py" "$work/recheck"
diff -qr "$work/bundle" "$work/recheck"
node "$root/tools/release/verify/check-grow-source.mjs" --require-initialized
node "$root/tools/release/verify/check-v012-public.mjs" "$work/bundle" growhaven_v0_1_2 live "0od4YLIeczxe+bTYUzN6jXIwNmVuSDWYBrfbmEtjogM="
node "$root/tools/release/verify/check-v012-public.mjs" "$work/bundle" "$V012_PACKAGE" live "W9ostHhH0ZG5uLb7m90juliruDW4aVf2VFgoqr4UWTM="
# Query decoded RPC data directly, not gnokey's human-facing output.
# InitializeMarket is idempotent and verifies the actor itself. A successful
# RPC read without a valid actor is not a reason to reject the authorized call.
query(){ node "$root/tools/release/verify/read-v012-market-init.mjs" "$1"; }
before="$(query actor)"
if [[ "$before" =~ ^g1[0-9a-z]{38}$ ]]; then
 printf 'Market actor: %s\n' "$before"
 query state
 printf 'Market already initialized; no transaction sent.\n'
 exit 0
fi
[[ "$before" == uninitialized ]] || fail "Unexpected MarketActor read; no transaction sent"
mkdir "$work/keybase"
if ! printf '%s\n%s\n%s\n' "$GNO_MNEMONIC" "$GNO_KEY_PASSWORD" "$GNO_KEY_PASSWORD" | env -u GNO_MNEMONIC -u GNO_KEY_PASSWORD gnokey -home "$work/keybase" -insecure-password-stdin add -recover growhaven >"$work/import.log" 2>&1; then
 fail "Wallet import failed; raw output withheld"
fi
unset GNO_MNEMONIC
actual="$(gnokey -home "$work/keybase" list 2>/dev/null | awk '$2=="growhaven" {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}')"
[[ "$actual" == "$GNO_DEPLOYER_ADDRESS" ]] || fail "Derived wallet mismatch"
gas=10000000
# Fixed no-send call. No approval, funding, or mint operation.
if ! printf '%s\n' "$GNO_KEY_PASSWORD" | env -u GNO_KEY_PASSWORD gnokey -home "$work/keybase" -remote "$rpc" -insecure-password-stdin maketx call -pkgpath "$realm" -func InitializeMarket -chainid onyx-1 -gas-fee 100000ugnot -gas-wanted "$gas" -simulate test growhaven >"$work/result.log" 2>&1; then
 node "$root/tools/release/verify/onyx-diagnostics.mjs" failure "$work/result.log"
 fail "Initialization failed or receipt unknown; read MarketActor before retry"
fi
unset GNO_KEY_PASSWORD
height="$(awk '/^HEIGHT:/ {print $2}' "$work/result.log" | tail -n1)"
hash="$(awk '/^TX HASH:/ {print $3}' "$work/result.log" | tail -n1)"
[[ "$height" =~ ^[1-9][0-9]*$ && "$hash" =~ ^([A-Za-z0-9+/]{43}=|[A-Fa-f0-9]{64})$ ]] || fail "Missing receipt; inspect MarketActor"
printf 'Committed initialization receipt: %s\nHeight: %s\n' "$hash" "$height"
node "$root/tools/release/verify/onyx-diagnostics.mjs" success "$work/result.log"
after="$(query actor)"
[[ "$after" =~ ^g1[0-9a-z]{38}$ && "$after" != "$GNO_DEPLOYER_ADDRESS" ]] || fail "Market actor not verified"
printf 'Market actor: %s\n' "$after"
query state
printf '### Market V0.1.2 initialized\n\n- Tx: `%s`\n- Height: %s\n- No GROW funding or approval.\n' "$hash" "$height" >> "$GITHUB_STEP_SUMMARY"
