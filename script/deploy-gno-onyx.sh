#!/usr/bin/env bash
# Manual Onyx-only deployment. Never log wallet credentials or the raw signer output.
set +x
set -euo pipefail
umask 077
fail() { printf '%s\n' "$1" >&2; exit 1; }
root="$(cd "$(dirname "$0")/.." && pwd)"
[[ "${GITHUB_REF:-}" == refs/heads/main ]] || fail "Deployment requires main."
[[ "${GITHUB_REPOSITORY:-}" == ntfound-dev/Growhaven ]] || fail "Unexpected repository."
[[ "${DEPLOY_MODE:-}" == simulate || "${DEPLOY_MODE:-}" == deploy ]] || fail "Unknown deployment mode."
[[ "${GNO_CHAIN_ID:-}" == onyx-1 ]] || fail "GNO_CHAIN_ID must be onyx-1."
[[ "${GNO_RPC_URL:-}" == https://rpc.onyx.testnets.gno.land:443 ]] || fail "GNO_RPC_URL must match the official Onyx endpoint."
[[ "${GNO_DEPLOYER_ADDRESS:-}" =~ ^g1[02-9ac-hj-np-z]{38}$ ]] || fail "Invalid GNO_DEPLOYER_ADDRESS."
[[ -n "${GNO_MNEMONIC:-}" && -n "${GNO_KEY_PASSWORD:-}" ]] || fail "Wallet secrets missing. Check environment GNO_MNEMONIC."
[[ "$GNO_MNEMONIC" != *$'\n'* && "$GNO_KEY_PASSWORD" != *$'\n'* ]] || fail "Secrets must be single-line values."
work="$(mktemp -d "${RUNNER_TEMP:-/tmp}/growhaven-deploy.XXXXXXXX")"
trap 'rm -rf -- "$work"' EXIT
home="$work/keybase"
mkdir -p "$home" "$work/pkg"
rpc="$GNO_RPC_URL"
case "${GNO_PACKAGE:-valley}" in
  valley) package=valley; source_dir=gno3d/realm ;;
  economy) package=economy; source_dir=gno3d/realm-v2 ;;
  world) package=world; source_dir=gno3d/realm-v3 ;;
  world_full) package=world_full; source_dir=contracts/world ;;
  *) fail "Unsupported Growhaven package." ;;
esac
realm="gno.land/r/$GNO_DEPLOYER_ADDRESS/$package"
# Scaling changes invalidate the prior source approval. Fail before importing a signer.
if [[ "$package" == world_full && "$DEPLOY_MODE" == deploy ]]; then
  fail "World full scalability release is on hold pending exact CI, fresh Onyx simulation and review."
fi
# Release authorization is restricted to the exact simulated source manifest.
# See Onyx simulation 47114936532 and canonical signed CI 47109249681.
if [[ "$package" == world_full ]]; then
  [[ "$realm" == gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full ]] || fail "Unexpected World full namespace."
fi
# Fail closed on network mismatches before importing any signer.
curl --fail --silent --show-error --max-time 20 "$rpc/status" >"$work/status.json"
node -e 'const r=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).result;if(r?.node_info?.network!=="onyx-1"||r?.sync_info?.catching_up!==false)process.exit(1)' "$work/status.json" || fail "Onyx RPC is not synced or has unexpected chain ID."
# Prepare only the intended package. The source in main remains untouched.
if [[ "$package" == world_full ]]; then
  python3 "$root/script/prepare-world-full-release.py" "$work/prepared"
  for name in farm valley profession market leaderboard needs assets continuation social-assets productive-nft production; do cp "$work/prepared/$name.gno" "$work/pkg/"; done
  cp "$work/prepared/gnomod.toml" "$work/pkg/gnomod.toml"
  # Safe public source fingerprints for reviewing this exact simulation.
  if [[ "$DEPLOY_MODE" == simulate ]]; then
    printf 'Simulation source commit: %s\n' "$(git -C "$root" rev-parse HEAD)"
    echo 'Staged canonical Git blob manifest (simulation only):'
    for name in assets.gno continuation.gno farm.gno gnomod.toml leaderboard.gno market.gno needs.gno production.gno productive-nft.gno profession.gno social-assets.gno valley.gno; do
      printf '%s %s\n' "$(git hash-object --no-filters "$work/pkg/$name")" "$name"
    done
  fi
  # Compare actual deployment bytes, not only tracked Git paths. Refuse any
  # changed source until it has been reviewed and simulated again.
  if [[ "$DEPLOY_MODE" == deploy ]]; then
    while read -r expected name; do
      [[ "$(git hash-object --no-filters "$work/pkg/$name")" == "$expected" ]] || fail "Release source differs from simulated source: $name"
    done <<'RELEASE_MANIFEST'
6339e4ebddd7ac435e024ff49877f5c640fdcd2d assets.gno
8f952e50ca0a23aa35fc9c8138118fc1a60d2486 continuation.gno
1f3a8943f1f812b28027f89eed752e9d2b1c02fa farm.gno
71d1120e9970deb32029b2e5eeb3119ce284c22a gnomod.toml
8b817f3d7672dd1d8de9b55e933fbadd19d82723 leaderboard.gno
f360ff19a0d1aeeb3c11b73cb395bddd8f911e40 market.gno
3d344b333636c207e5e7758ab76cfb2da459e8ad needs.gno
ecab2eafb5f6378eec5f174b0ad0a5cd8842a658 production.gno
0d7c5d5e29e624d82ee1e4daadae64ee1911b932 productive-nft.gno
932367441987c0e8bc7ae7ba72dfa398b42fe5ec profession.gno
59cca1866b98122ad08b7076a3c9b51add6bc1cc social-assets.gno
6619745621c368a69d448af0b1b74c99b260db49 valley.gno
RELEASE_MANIFEST
    echo "Exact simulated World full source manifest verified."
  fi
  # Check actual library availability before importing the signer.
  gnokey -remote "$rpc" query -data "gno.land/p/nt/grc721/v0" vm/qpkgmeta_json >"$work/dependency.log" 2>&1 || fail "GRC721 public dependency metadata unavailable."
  node -e 'const s=require("fs").readFileSync(process.argv[1],"utf8");const i=s.indexOf("data: ");if(i<0||JSON.parse(s.slice(i+6)).status!=="live")process.exit(1)' "$work/dependency.log" || fail "GRC721 dependency is not live on Onyx."
else
cp "$root/$source_dir/farm.gno" "$root/$source_dir/valley.gno" "$work/pkg/"
if [[ "$package" != valley ]]; then
  cp "$root/$source_dir/profession.gno" "$root/$source_dir/market.gno" "$work/pkg/"
fi
if [[ "$package" == world ]]; then
  cp "$root/$source_dir/leaderboard.gno" "$root/$source_dir/needs.gno" "$root/$source_dir/assets.gno" "$work/pkg/"
fi
printf 'module = "%s"\ngno = "0.9"\n' "$realm" >"$work/pkg/gnomod.toml"
fi
# Source tests run before wallet access in the preceding CI step.
# Import reads the seed and encryption passphrase via stdin; raw output is discarded.
if ! printf '%s\n%s\n%s\n' "$GNO_MNEMONIC" "$GNO_KEY_PASSWORD" "$GNO_KEY_PASSWORD" | env -u GNO_MNEMONIC -u GNO_KEY_PASSWORD gnokey -home "$home" -insecure-password-stdin add -recover growhaven >"$work/import.log" 2>&1; then
  fail "Wallet import failed. Check mnemonic words and CI keybase password."
fi
unset GNO_MNEMONIC
actual="$(gnokey -home "$home" list 2>/dev/null | awk '$2=="growhaven" {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}')"
[[ "$actual" == "$GNO_DEPLOYER_ADDRESS" ]] || fail "Derived wallet does not match configured public address."
if ! gnokey -home "$home" -remote "$rpc" query "bank/balances/$actual" >"$work/balance.log" 2>&1; then
  fail "Could not query Onyx wallet balance."
fi
# Metadata, not executable queries, guards against both inert and live duplicates.
if ! gnokey -home "$home" -remote "$rpc" query -data "$realm" vm/qpkgmeta_json >"$work/meta.log" 2>&1; then
  fail "Cannot verify package absence. Do not deploy."
fi
status="$(node -e 'const s=require("fs").readFileSync(process.argv[1],"utf8");const i=s.indexOf("data: ");if(i<0)process.exit(1);const m=JSON.parse(s.slice(i+6));if(!["live","inert","absent"].includes(m.status))process.exit(1);console.log(m.status)' "$work/meta.log")" || fail "Unrecognized metadata; do not deploy."
[[ "$status" == absent ]] || fail "Package already exists (live or inert). Run verify instead."
simulate=only
if [[ "$DEPLOY_MODE" == deploy ]]; then simulate=test; fi
# Valley/Economy caps unchanged. World simulation 46875613351 used
# 26,528,753 gas, suggested 27,855,191; use 35M with headroom.
# 20 GNOT is a maximum storage-deposit authorization, not measured cost.
gas_wanted=20000000
max_deposit=5000000
if [[ "$package" == world ]]; then
  gas_wanted=35000000
  max_deposit=20000000
fi
# Onyx simulation 47114314300: used 109,110,232, suggested 114,565,744.
# 130M leaves bounded headroom above the measured estimate. Simulation must
# establish network acceptance; the release hold and monetary caps stay intact.
# Simulation 47138613876 exhausted 130M at 130,915,007 gas;
# suggested 137,460,758 was measured on a failed execution, not a final estimate.
# Permit a bounded 160M simulation only; broadcast is still held above.
if [[ "$package" == world_full ]]; then
  gas_wanted=160000000
  max_deposit=20000000
fi
printf 'Simulation/broadcast parameters: mode=%s gas=%s fee=1000000ugnot max_deposit=%sugnot\n' "$DEPLOY_MODE" "$gas_wanted" "$max_deposit"
# Print numeric public balance only, never raw CLI output.
node "$root/script/onyx-diagnostics.mjs" balance "$work/balance.log"
# No native transfer or mainnet deployment is permitted.
if ! printf '%s\n' "$GNO_KEY_PASSWORD" | env -u GNO_KEY_PASSWORD gnokey -home "$home" -remote "$rpc" -insecure-password-stdin maketx addpkg -pkgpath "$realm" -pkgdir "$work/pkg" -chainid onyx-1 -gas-fee 1000000ugnot -gas-wanted "$gas_wanted" -max-deposit "${max_deposit}ugnot" -simulate "$simulate" growhaven >"$work/result.log" 2>&1; then
  node "$root/script/onyx-diagnostics.mjs" failure "$work/result.log"
  fail "Onyx addpkg failed; see classified diagnostic above. Raw signer output withheld."
fi
unset GNO_KEY_PASSWORD
if [[ "$DEPLOY_MODE" == simulate ]]; then
  node "$root/script/onyx-diagnostics.mjs" success "$work/result.log"
  echo "Simulation command completed; no transaction broadcast."
  echo "### Onyx simulation completed (no deployment)" >> "$GITHUB_STEP_SUMMARY"
  exit 0
fi
# Publish only validated public receipt fields, never the raw CLI output.
height="$(awk '/^HEIGHT:/ {print $2}' "$work/result.log" | tail -n1)"
hash="$(awk '/^TX HASH:/ {print $3}' "$work/result.log" | tail -n1)"
[[ "$height" =~ ^[1-9][0-9]*$ && "$hash" =~ ^([A-Za-z0-9+/]{43}=|[A-Fa-f0-9]{64})$ ]] || fail "Missing committed receipt; do not retry until checking Onyx explorer."
printf 'Committed addpkg receipt: %s\nHeight: %s\n' "$hash" "$height"
printf '### Addpkg receipt (activation pending verification)\n\n- Chain: onyx-1\n- Tx hash: `%s`\n- Height: %s\n' "$hash" "$height" >> "$GITHUB_STEP_SUMMARY"
if [[ "$package" == world_full ]]; then export WORLD_FULL_DEPLOY_TX="$hash"; fi
bash "$root/script/verify-gno-onyx.sh"
