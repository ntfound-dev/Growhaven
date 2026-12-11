#!/usr/bin/env bash
# Read-only package metadata and live realm verification. No wallet required.
set +x
set -euo pipefail
umask 077
fail() { printf '%s\n' "$1" >&2; exit 1; }
[[ "${GNO_CHAIN_ID:-}" == onyx-1 ]] || fail "GNO_CHAIN_ID must be onyx-1."
[[ "${GNO_RPC_URL:-}" == https://rpc.onyx.testnets.gno.land:443 ]] || fail "Unexpected Onyx RPC endpoint."
[[ "${GNO_DEPLOYER_ADDRESS:-}" =~ ^g1[02-9ac-hj-np-z]{38}$ ]] || fail "Invalid deployer address."
root="$(cd "$(dirname "$0")/../../.." && pwd)"
work="$(mktemp -d "${RUNNER_TEMP:-/tmp}/growhaven-verify.XXXXXXXX")"
trap 'rm -rf -- "$work"' EXIT
rpc="$GNO_RPC_URL"
case "${GNO_PACKAGE:-valley}" in
  valley) package=valley; source_dir=contracts/gno/legacy/realm ;;
  economy) package=economy; source_dir=contracts/gno/legacy/realm-v2 ;;
  world) package=world; source_dir=contracts/gno/legacy/realm-v3 ;;
  world_full) package=world_full; source_dir=contracts/gno/world ;;
  grow) package=grow; source_dir=contracts/gno/grow ;;
  *) fail "Unsupported Growhaven package." ;;
esac
realm="gno.land/r/$GNO_DEPLOYER_ADDRESS/$package"
if [[ "$package" == world_full ]]; then
  [[ "$realm" == gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full ]] || fail "Unexpected World full namespace."
fi
curl --fail --silent --show-error --max-time 20 "$rpc/status" >"$work/status.json"
node -e 'const r=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).result;if(r?.node_info?.network!=="onyx-1"||r?.sync_info?.catching_up!==false)process.exit(1)' "$work/status.json" || fail "Wrong or unsynced Onyx RPC."
if [[ "$package" == grow ]]; then
  [[ "$realm" == gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow ]] || fail "Unexpected GROW namespace."
  # Allow GPAS time to process a committed submission, never retry a write.
  for attempt in $(seq 1 18); do
    gnokey -remote "$rpc" query -data "$realm" vm/qpkgmeta_json >"$work/meta.log" 2>&1 || fail "GROW metadata unavailable; inspect receipt before any retry."
    status="$(node -e 'const s=require("fs").readFileSync(process.argv[1],"utf8");const i=s.indexOf("data: ");if(i<0)process.exit(1);const m=JSON.parse(s.slice(i+6));if(!["live","inert","absent"].includes(m.status))process.exit(1);console.log(m.status)' "$work/meta.log")" || fail "Unrecognized GROW metadata."
    echo "GROW package status: $status (check $attempt/18)"
    if [[ "$status" == live ]]; then node "$root/tools/release/verify/check-grow-source.mjs"; exit 0; fi
    [[ "$status" == inert ]] || fail "GROW package absent; inspect original receipt."
    if [[ "$attempt" != 18 ]]; then sleep 5; fi
  done
  fail "GROW still inert; check GPAS reason and committed receipt. Do not resubmit blindly."
fi
for attempt in $(seq 1 12); do
  if ! gnokey -remote "$rpc" query -data "$realm" vm/qpkgmeta_json >"$work/meta.log" 2>&1; then
    fail "Package metadata query failed. Do not redeploy."
  fi
  status="$(node -e 'const s=require("fs").readFileSync(process.argv[1],"utf8");const i=s.indexOf("data: ");if(i<0)process.exit(1);const m=JSON.parse(s.slice(i+6));if(!["live","inert","absent"].includes(m.status))process.exit(1);console.log(m.status)' "$work/meta.log")" || fail "Unrecognized package metadata. Do not redeploy."
  echo "Package status: $status (check $attempt/12)"
  case "$status" in
    absent) fail "Realm absent at configured path. Review original addpkg receipt before deploying." ;;
    live)
      if gnokey -remote "$rpc" query -data "$realm.FarmCount()" vm/qeval >"$work/read.log" 2>&1 && grep -Eq '\([0-9]+ int\)' "$work/read.log"; then
        if [[ "$package" != valley ]]; then
          gnokey -remote "$rpc" query -data "$realm.OrderCount()" vm/qeval >"$work/orders.log" 2>&1 && grep -Eq '\([0-9]+ int\)' "$work/orders.log" || fail "Economy OrderCount read failed."
        fi
        if [[ "$package" == world || "$package" == world_full ]]; then
          gnokey -remote "$rpc" query -data "$realm.AssetCount()" vm/qeval >"$work/assets.log" 2>&1 && grep -Eq '\([0-9]+ int\)' "$work/assets.log" || fail "World AssetCount read failed."
        fi
        if [[ "$package" == world_full ]]; then
          for expr in "CoinSupply()" "BarterCount()" "QuestBudget()" "SeasonalQuest()" "TotalSupply()" "CollectionID()"; do
            gnokey -remote "$rpc" query -data "$realm.$expr" vm/qeval >"$work/extended.log" 2>&1 || fail "Extended public read failed: $expr"
          done
          echo "Extended continuation reads verified (not signed player evidence)."
          python3 "$root/tools/release/prepare/prepare-world-full-release.py" "$work/expected"
          node "$root/tools/release/verify/check-world-full-source.mjs" "$work/expected" "${WORLD_FULL_DEPLOY_TX:-}" || fail "Exact public source or receipt proof failed; do not switch frontend."
        fi
        echo "Live realm confirmed; FarmCount read succeeded."
        printf '### Onyx realm live — read verified\n\n- Chain: onyx-1\n- Realm: `%s`\n- URL: https://onyx.testnets.gno.land/%s\n- FarmCount: verified\n- No transaction sent by this verification.\n' "$realm" "${realm#gno.land/}" >> "$GITHUB_STEP_SUMMARY"
        exit 0
      fi
      echo "Live package; FarmCount not readable yet."
      ;;
    inert) echo "Awaiting network package activation." ;;
  esac
  if [[ "$attempt" != 12 ]]; then sleep 5; fi
done
printf '### Realm not yet verified\n\n- Last metadata status: %s\n- Review: https://gpas.onyx.testnets.gno.land/\n- Do not redeploy without checking the package path.\n' "$status" >> "$GITHUB_STEP_SUMMARY"
fail "Realm not yet live and readable; consult Gno package approver (GPAS)."
