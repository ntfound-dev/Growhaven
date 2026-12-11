#!/usr/bin/env bash
# V0.1.3 targeted GROW NFT safeguards; disposable localhost only.
set -euo pipefail
root="$(cd "$(dirname "$0")/../../../.." && pwd)"
[[ "${CI:-}" == true && -n "${RUNNER_TEMP:-}" && "${GNOROOT:-}" == "$RUNNER_TEMP/gno-source" ]] || exit 1

work="$(mktemp -d)"
home="$work/keys"
rpc=http://127.0.0.1:26669
chain=growhaven-v013-nft-ci
prefix=gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v
world="$prefix/growhaven_v0_1_3"
market="$prefix/growhaven_market_v0_1_3"
grow="$prefix/grow"
report="$RUNNER_TEMP/v013-market-audit"
mkdir -p "$report" "$home"
node_pid=""
cleanup(){ if [[ -n "$node_pid" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -rf "$work"; }
trap cleanup EXIT
bash "$root/tools/release/prepare/stage-grow-dependency.sh" "$work"
python3 "$root/tools/release/prepare/prepare-v013-release.py" "$work/candidate"
cp "$work/candidate/manifest.json" "$report/manifest.json"
candidate="$work/candidate/growhaven_v0_1_3"
node_dir="$work/candidate/growhaven_market_v0_1_3"
cat >"$candidate/local_compat_fixture.gno" <<'GNO'
package growhaven_v0_1_3
// Local-only state setup; never included in the release bundle.
func LocalCompatTutorial(cur realm){
 f:=requireFarm(caller(cur));f.tutorialHarvested=true;f.tutorialSold=true
}
func LocalCompatReferralMilestone(cur realm){
 f:=requireFarm(caller(cur));if !starterComplete(f){panic("fixture starter")}
 f.v013.referralRewards.valid=10;f.v013.referralRewards.points=10
}
GNO
cat >"$work/grow/local_gas_fixture.gno" <<'GNO'
package grow
func LocalGasFund(cur realm,owner address){
 initialize(cur)
 if !owner.IsValid()||owner==vault{panic("fixture owner")}
 check(ledger.Transfer(vault,owner,1000000))
}
GNO
for key in a b c d e; do
 printf 'local-ci-only-password\nlocal-ci-only-password\n' | gnokey -home "$home" -insecure-password-stdin add "$key" >/dev/null 2>&1
done
address(){ gnokey -home "$home" list 2>&1 | awk -v key="$1" '$2==key {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}'; }
a="$(address a)"; b="$(address b)"; c="$(address c)"; d="$(address d)"; e="$(address e)"
[[ "$a" == g1* && "$b" == g1* && "$a" != "$b" ]]
gnodev local -C "$node_dir" -home "$home" -chain-id "$chain" -node-rpc-listener 127.0.0.1:26669 -interactive=false -no-web -no-watch -without-quarantined-examples=true -empty-blocks=true >"$work/node.log" 2>&1 &
node_pid=$!
query(){ gnokey -home "$home" -remote "$rpc" query -data "$1" vm/qeval; }
ready=false
for _ in $(seq 1 60); do
 if ! kill -0 "$node_pid" 2>/dev/null; then tail -n 50 "$work/node.log" >&2; exit 1; fi
 if curl -fsS --max-time 3 "$rpc/status" 2>/dev/null | grep -q "$chain" && query "$world.FarmCount()" 2>/dev/null | grep -Fq '(0 int)' && query "$market.ListingCount()" 2>/dev/null | grep -Fq '(0 int)'; then ready=true; break; fi
 sleep 1
done
[[ "$ready" == true ]] || { tail -n 50 "$work/node.log" >&2; exit 1; }
call(){
 local limit="$1" key="$2" target="$3" fn="$4";shift 4
 printf 'local-ci-only-password\n' | gnokey -home "$home" -remote "$rpc" -insecure-password-stdin maketx call -chainid "$chain" -gas-fee 1000000ugnot -gas-wanted "$limit" -pkgpath "$target" -func "$fn" "$@" "$key"
}

tx(){
 local output
 if ! output="$(call 100000000 "$@" 2>&1)"; then printf '%s\n' "$output" >&2;return 1;fi
 printf '%s\n' "$output"
 grep -Eq '^HEIGHT:[[:blank:]]+[1-9][0-9]*[[:blank:]]*$' <<<"$output"
}
deny(){
 local reason="$1" output;shift
 if output="$(call 100000000 "$@" 2>&1)";then echo "Unexpected success: $3" >&2;exit 1;fi
 grep -Fq "$reason" <<<"$output" || { printf '%s\n' "$output" >&2;exit 1; }
 echo "PASS rejection: $reason ($3)"
}
same(){ query "$1" | grep -F "$2"; }

# Exact production Market and World logic; only tutorial and milestone
# setup and initial GROW supply are local fixture shortcuts.
tx a "$world" CreateCharacter -args MarketBuyer -args male -args 1
tx b "$world" CreateCharacter -args MarketSeller -args female -args 1
tx a "$world" Claim
tx b "$world" Claim
tx b "$world" LocalCompatTutorial
tx b "$world" SelectProfession -args Farmer
tx b "$world" ClaimProfessionStarter
tx a "$grow" LocalGasFund -args "$a"
tx a "$market" InitializeMarket
actor="$(query "$market.MarketActor()" | grep -oE 'g1[0-9a-z]{38}' | head -n 1)"
[[ "$actor" == g1* && "$actor" != "$a" && "$actor" != "$b" ]]
# Fresh local world: first tool is the first starter tool (hoe).
same "$world.ToolOwnerOf(\"1\")" "$b"
same "$world.GrowNFTQuote(\"$b\",\"GH_TOOL\",1)" unavailable
deny 'GROW NFT unavailable' b "$market" ListNFT -args GH_TOOL -args 1 -args 100000 -args 600
same "$world.GrowNFTQuote(\"$b\",\"GH_PROPERTY\",1)" unavailable
deny 'GROW NFT unavailable' b "$market" ListNFT -args GH_PROPERTY -args 1 -args 100000 -args 600
tx b "$world" LocalCompatReferralMilestone
tx b "$world" ClaimReferralCosmetic -args referral_banner
same "$world.PropertyOwnerOf(\"2\")" "$b"
same "$world.GrowNFTQuote(\"$b\",\"GH_PROPERTY\",2)" unavailable
deny 'GROW NFT unavailable' b "$market" ListNFT -args GH_PROPERTY -args 2 -args 100000 -args 600
tx b "$world" UnequipProfessionalTool -args 1
snapshot="$(query "$world.GrowNFTQuote(\"$b\",\"GH_TOOL\",1)" | sed -nE 's/.*\("([^"]+)" string\).*/\1/p')"
[[ -n "$snapshot" && "$snapshot" != unavailable ]]
tx b "$market" ListNFT -args GH_TOOL -args 1 -args 100000 -args 600
deadline="$(query "$market.NFTListing(1)" | sed -nE 's/.*\|100000\|([0-9]+)".*/\1/p')"
[[ "$deadline" =~ ^[0-9]+$ ]]
tx b "$world" EquipProfessionalTool -args 1
tx a "$grow" Approve -args "$actor" -args 100000
deny 'GROW NFT changed or unavailable' a "$market" BuyNFT -args 1 -args "$b" -args GH_TOOL -args 1 -args "$snapshot" -args 100000 -args "$deadline"
same "$grow.BalanceOf(\"$a\")" '(1000000 int64)'
same "$grow.BalanceOf(\"$b\")" '(0 int64)'
same "$grow.Allowance(\"$a\",\"$actor\")" '(100000 int64)'
same "$world.ToolOwnerOf(\"1\")" "$b"
same "$market.NFTListing(1)" '|OPEN|'
tx b "$world" UnequipProfessionalTool -args 1
tx a "$market" BuyNFT -args 1 -args "$b" -args GH_TOOL -args 1 -args "$snapshot" -args 100000 -args "$deadline"
same "$world.ToolOwnerOf(\"1\")" "$a"
same "$grow.BalanceOf(\"$a\")" '(900000 int64)'
same "$grow.BalanceOf(\"$b\")" '(100000 int64)'
same "$market.NFTListing(1)" '|SOLD|'
deny 'GROW NFT quote unavailable' a "$market" BuyNFT -args 1 -args "$b" -args GH_TOOL -args 1 -args "$snapshot" -args 100000 -args "$deadline"
same "$market.GrowCustodyState()" 'v1|0|0|0|0'
echo "PASS NFT settlement, equipped/starter/referral exclusion, payment rollback, replay"
