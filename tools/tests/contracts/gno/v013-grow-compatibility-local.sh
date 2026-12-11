#!/usr/bin/env bash
# V0.1.3 targeted GROW compatibility; disposable localhost only.
set -euo pipefail
root="$(cd "$(dirname "$0")/../../../.." && pwd)"
[[ "${CI:-}" == true && -n "${RUNNER_TEMP:-}" && "${GNOROOT:-}" == "$RUNNER_TEMP/gno-source" ]] || exit 1

work="$(mktemp -d)"
home="$work/keys"
rpc=http://127.0.0.1:26669
chain=growhaven-v013-grow-ci
prefix=gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v
world="$prefix/growhaven_v0_1_3"
market="$prefix/growhaven_market_v0_1_3"
grow="$prefix/grow"
report="$RUNNER_TEMP/v013-grow-compatibility"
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
func LocalCompatSeller(cur realm){
 f:=requireFarm(caller(cur))
 if f.coins!=20||f.profession!=""||f.corn!=0{panic("fixture unavailable")}
 f.coins+=10980;issueCoin(10980);f.cashFlows[0].grants+=10980
 f.tutorialHarvested=true;f.tutorialSold=true;f.profession="Rancher"
 f.corn=3;syncWealthRank(f)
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
# All public calls use independent signers. Only temporary fixture setup
# supplies initial GROW and seller stock/progression.
tx a "$world" CreateCharacter -args CompatBuyer -args male -args 1
tx b "$world" CreateCharacter -args CompatSeller -args female -args 1
tx a "$world" Claim
tx b "$world" Claim
tx b "$world" LocalCompatSeller
tx a "$grow" LocalGasFund -args "$a"
tx a "$market" InitializeMarket
actor="$(query "$market.MarketActor()" | grep -oE 'g1[0-9a-z]{38}' | head -n 1)"
[[ "$actor" == g1* && "$actor" != "$a" && "$actor" != "$b" ]]
period="$(query "$market.ConversionPeriod()" | sed -nE 's/.*\(([0-9]+) int64\).*/\1/p')"
[[ "$period" =~ ^[0-9]+$ ]]
same "$world.CoinSupply()" 'v1|11020|0|11020'
deny 'unauthorized GROW market' b "$world" MarketDebitConversion -args "$b" -args 1000
deny 'unauthorized conversion realm' b "$world" ConvertCoin -args 1 -args 1000 -args 1000000
same "$world.CoinSupply()" 'v1|11020|0|11020'
deny 'conversion pool unavailable' b "$market" ConvertCoinV01 -args 1000 -args 100000 -args "$period" -args 0
tx a "$grow" Transfer -args "$actor" -args 17
tx a "$grow" Approve -args "$actor" -args 200000
tx a "$market" FundConversion -args 200000
same "$market.GrowCustodyState()" 'v1|200000|0|200017|17'
deny 'conversion quote unavailable' b "$market" ConvertCoinV01 -args 1000 -args 100001 -args "$period" -args 0
deny 'conversion debit unavailable' a "$market" ConvertCoinV01 -args 1000 -args 100000 -args "$period" -args 0
same "$market.GrowCustodyState()" 'v1|200000|0|200017|17'
same "$world.CoinSupply()" 'v1|11020|0|11020'
tx b "$market" ConvertCoinV01 -args 1000 -args 100000 -args "$period" -args 0
deny 'conversion quote unavailable' b "$market" ConvertCoinV01 -args 1000 -args 100000 -args "$period" -args 0
same "$world.CoinSupply()" 'v1|11020|1000|10020'
same "$world.CoinConversionState(\"$b\")" 'v1|1000|1000'
same "$market.ConversionPoolState()" "v1|$period|100000|99900000|200000|100000"
same "$grow.BalanceOf(\"$b\")" '(100000 int64)'
echo "PASS funded conversion, old realm rejection, stale quote and rollback"
deny 'unauthorized GROW market' a "$world" MarketReserveOrder -args "$a" -args corn -args 2 -args false
tx a "$grow" Approve -args "$actor" -args 40000
tx a "$market" CreateGrowOrder -args corn -args 2 -args 40000 -args 600 -args false
same "$market.GrowCustodyState()" 'v1|100000|40000|140017|17'
same "$world.OrderCapacity(\"$a\")" 'v1|2|0|0'
od="$(query "$market.GrowOrder(1)" | sed -nE 's/.*\|40000\|([0-9]+)\|false".*/\1/p')"
[[ "$od" =~ ^[0-9]+$ ]]
tx b "$market" AcceptGrowOrder -args 1 -args "$a" -args corn -args 2 -args 40000 -args "$od" -args false
deny 'GROW order cancellation unavailable' a "$market" CancelGrowOrder -args 1
tx b "$market" DeliverGrowOrder -args 1
deny 'GROW order delivery unavailable' b "$market" DeliverGrowOrder -args 1
same "$world.ItemStock(\"$a\",\"corn\")" 'v1|2|0|0'
same "$world.ItemStock(\"$b\",\"corn\")" 'v1|1|0|0'
same "$market.GrowCustodyState()" 'v1|100000|0|100017|17'
tx a "$grow" Approve -args "$actor" -args 30000
tx a "$market" CreateGrowOrder -args corn -args 2 -args 30000 -args 600 -args false
od="$(query "$market.GrowOrder(2)" | sed -nE 's/.*\|30000\|([0-9]+)\|false".*/\1/p')"
[[ "$od" =~ ^[0-9]+$ ]]
tx b "$market" AcceptGrowOrder -args 2 -args "$a" -args corn -args 2 -args 30000 -args "$od" -args false
deny 'GROW goods or capacity unavailable' b "$market" DeliverGrowOrder -args 2
same "$world.OrderCapacity(\"$a\")" 'v1|2|0|0'
same "$market.GrowCustodyState()" 'v1|100000|30000|130017|17'
tx b "$market" ReleaseGrowOrder -args 2
tx a "$market" CancelGrowOrder -args 2
deny 'GROW order cancellation unavailable' a "$market" CancelGrowOrder -args 2
same "$world.OrderCapacity(\"$a\")" 'v1|0|0|0'
same "$market.ActiveGrowOrders(\"$a\")" 'v1||'
same "$market.GrowCustodyState()" 'v1|100000|0|100017|17'
same "$grow.BalanceOf(\"$a\")" '(759983 int64)'
same "$grow.BalanceOf(\"$b\")" '(140000 int64)'
same "$grow.BalanceOf(\"$actor\")" '(100017 int64)'
same "$grow.TotalSupply()" '(100000000000000 int64)'
same "$world.CoinSupply()" 'v1|11020|1000|10020'
echo "PASS escrow delivery, failed delivery rollback, refund, replay, separate pool and supply"
