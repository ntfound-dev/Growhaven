#!/usr/bin/env bash
# V0.1.3 committed transaction measurements; disposable localhost only.
set -euo pipefail
root="$(cd "$(dirname "$0")/../../../.." && pwd)"
[[ "${CI:-}" == true && -n "${RUNNER_TEMP:-}" && "${GNOROOT:-}" == "$RUNNER_TEMP/gno-source" ]] || exit 1
suite="${1:?world, roles or market}"
case "$suite" in world|roles|market) ;; *) exit 1;; esac
work="$(mktemp -d)"
home="$work/keys"
rpc=http://127.0.0.1:26669
chain=growhaven-v013-gas-ci
prefix=gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v
world="$prefix/growhaven_v0_1_3"
market="$prefix/growhaven_market_v0_1_3"
grow="$prefix/grow"
report="$RUNNER_TEMP/v013-gas-report"
mkdir -p "$report" "$home"
node_pid=""
cleanup(){ if [[ -n "$node_pid" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -rf "$work"; }
trap cleanup EXIT
bash "$root/tools/release/prepare/stage-grow-dependency.sh" "$work"
python3 "$root/tools/release/prepare/prepare-v013-release.py" "$work/candidate"
cp "$work/candidate/manifest.json" "$report/manifest.json"
candidate="$work/candidate/growhaven_v0_1_3"
node_dir="$work/candidate/growhaven_market_v0_1_3"
cat >"$candidate/local_gas_fixture.gno" <<'GNO'
package growhaven_v0_1_3
import ("strconv";"strings";"time")
// This file exists only on the isolated node, never in a release bundle.
// Seed actual independent profiles and farms through production helpers.
func LocalGasSeed(cur realm,raw string){
 caller(cur)
 rows:=strings.Split(raw,",")
 if len(rows)<1||len(rows)>5||total>110-len(rows){panic("fixture bound")}
 for _,s:=range rows{
  owner:=address(s);if !owner.IsValid(){panic("fixture address")}
  createCharacterWithReferral(owner,"bench"+strconv.Itoa(characterCount+1),"male",1,"GH-1")
  claimFarm(owner)
 }
}
func LocalGasCropReady(cur realm){
 f:=requireFarm(caller(cur));if f.plots[0].ready==0{panic("no crop")}
 f.plots[0].ready=time.Now().Unix()
}
func LocalGasTutorial(cur realm){
 f:=requireFarm(caller(cur));f.tutorialHarvested=true;f.tutorialSold=true
}
func LocalGasCorn(cur realm){
 f:=requireFarm(caller(cur));if f.corn!=0||!canStore(f,3){panic("fixture stock")}
 f.corn=3
}
GNO
if [[ "$suite" == market ]]; then
 cat >"$work/grow/local_gas_fixture.gno" <<'GNO'
package grow
func LocalGasFund(cur realm,owner address){
 initialize(cur)
 if !owner.IsValid()||owner==vault{panic("fixture owner")}
 check(ledger.Transfer(vault,owner,1000000))
}
GNO
fi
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
storage(){
 local target="$1" output
 if ! output="$(gnokey -home "$home" -remote "$rpc" query -data "$target" vm/qstorage 2>/dev/null)"; then echo NA;return;fi
 python3 -c 'import re,sys; m=re.search(r"storage:\s*(\d+),\s*deposit:\s*(\d+)",sys.stdin.read()); print(m[1] if m else "NA")' <<<"$output"
}
phase=baseline
measure(){
 local key="$1" target="$2" fn="$3" before after output
 shift 3
 before="$(storage "$target")"
 if ! output="$(call 60000000 "$key" "$target" "$fn" "$@" 2>&1)"; then printf '%s\n' "$output" >&2; return 1;fi
 after="$(storage "$target")"
 printf '%s\n' "$output" | python3 "$root/tools/release/verify/parse-v013-gas-receipt.py" "$phase" "$target" "$fn" "$before" "$after" | tee -a "$report/transactions.jsonl"
}
setup(){
 local key="$1" target="$2" fn="$3" output
 shift 3
 if ! output="$(call 160000000 "$key" "$target" "$fn" "$@" 2>&1)";then printf '%s\n' "$output" >&2;return 1;fi
 grep -Eq '^HEIGHT:[[:blank:]]+[1-9][0-9]*[[:blank:]]*$' <<<"$output"
}
same(){ query "$1" | grep -F "$2"; }
if [[ "$suite" == world ]]; then
 # Warm common registry with a genuine signed parent before both cohorts.
 setup a "$world" CreateCharacter -args ParentFarm -args male -args 1
 setup a "$world" Claim
 probe(){
  local key="$1" owner="$2" name="$3"
  measure "$key" "$world" CreateCharacterWithReferral -args "$name" -args male -args 1 -args GH-1
  measure "$key" "$world" Claim
  measure "$key" "$world" Plant -args 0
  measure "$key" "$world" Water -args 0
  setup "$key" "$world" LocalGasCropReady
  measure "$key" "$world" Harvest -args 0
  measure "$key" "$world" SellWheat
  measure "$key" "$world" SelectProfession -args Farmer
  measure "$key" "$world" ClaimProfessionStarter
  same "$world.StarterPackState(\"$owner\")" 'v1|CLAIMED|Farmer'
  measure "$key" "$world" PlantLandCrop -args 0 -args wheat
  measure "$key" "$world" FertilizeWheat -args 0
  measure "$key" "$world" CreateOrder -args wheat -args 1 -args 1 -args 604800
  local oid;oid="$(query "$world.OrderCount()" | sed -nE 's/.*\(([0-9]+) int\).*/\1/p')"
  [[ "$oid" =~ ^[0-9]+$ ]]
  measure "$key" "$world" CancelOrder -args "$oid"
  same "$world.Order($oid)" 'CANCELLED'
  setup "$key" "$world" LocalGasCorn
  measure "$key" "$world" CreateBarter -args corn -args wheat -args 1 -args 1 -args 604800
  local bid;bid="$(query "$world.BarterCount()" | sed -nE 's/.*\(([0-9]+) int\).*/\1/p')"
  [[ "$bid" =~ ^[0-9]+$ ]]
  measure "$key" "$world" CancelBarter -args "$bid"
  same "$world.Barter($bid)" 'CANCELLED'
 }
 probe b "$b" BaselineFarm
 python3 - "$work" <<'PY'
import hashlib,sys
from pathlib import Path
charset="qpzry9x8gf2tvdw0s3jn54khce6mua7l"
def encode(raw):
    acc=bits=0
    data=[]
    for x in raw:
        acc=(acc<<8)|x
        bits+=8
        while bits>=5:
            bits-=5
            data.append((acc>>bits)&31)
    if bits: data.append((acc<<(5-bits))&31)
    chk=1
    for x in [ord("g")>>5,0,ord("g")&31]+data+[0]*6:
        top=chk>>25
        chk=((chk&0x1ffffff)<<5)^x
        for i,k in enumerate([0x3b6a57b2,0x26508e6d,0x1ea119fa,0x3d4233dd,0x2a1462b3]):
            if (top>>i)&1: chk^=k
    chk^=1
    return "g1"+"".join(charset[x] for x in data+[(chk>>(5*(5-i)))&31 for i in range(6)])
rows=[encode(hashlib.sha256(("growhaven-v013-gas:"+str(i)).encode()).digest()[:20]) for i in range(100)]
assert len(set(rows))==100 and all(len(a)==40 for a in rows)
Path(sys.argv[1],"seed").write_text("\n".join(",".join(rows[i:i+5]) for i in range(0,100,5))+"\n")
PY
 # These 100 background records persist in the local chain, not just heap objects.
 while IFS= read -r raw; do setup a "$world" LocalGasSeed -args "$raw"; done <"$work/seed"
 same "$world.FarmCount()" '(102 int)'
 phase=plus100
 probe c "$c" PopulatedFarm
 same "$world.FarmCount()" '(103 int)'
 same "$world.CharacterCount()" '(103 int)'
 same "$world.ReferralProfile(\"$a\")" 'GH-1|0|Pending|102'
elif [[ "$suite" == roles ]]; then
 for pair in a:Rancher b:Chef c:Craftsman; do
  key="${pair%%:*}";role="${pair#*:}";owner="$(address "$key")";phase="$role"
  measure "$key" "$world" CreateCharacter -args "Gas$role" -args male -args 1
  measure "$key" "$world" Claim
  setup "$key" "$world" LocalGasTutorial
  measure "$key" "$world" SelectProfession -args "$role"
  measure "$key" "$world" ClaimProfessionStarter
  same "$world.StarterPackState(\"$owner\")" "v1|CLAIMED|$role"
  case "$role" in
   Rancher)
    measure "$key" "$world" FillLivestockWater -args hen -args 1
    measure "$key" "$world" WaterLivestock -args 1
    measure "$key" "$world" FeedLivestock -args 1 -args poultryFeed;;
   Chef) measure "$key" "$world" SetCafeOpen -args true;measure "$key" "$world" StartRecipe -args 0 -args bread;;
   Craftsman) measure "$key" "$world" StartCraft -args 0 -args parts;;
  esac
 done
else
 phase=market
 setup a "$world" CreateCharacter -args MarketBuyer -args male -args 1
 setup b "$world" CreateCharacter -args MarketSeller -args female -args 1
 setup a "$world" Claim
 setup b "$world" Claim
 setup b "$world" LocalGasCorn
 setup a "$grow" LocalGasFund -args "$a"
 measure a "$market" InitializeMarket
 actor="$(query "$market.MarketActor()" | grep -oE 'g1[0-9a-z]{38}' | head -n 1)"
 [[ "$actor" == g1* && "$actor" != "$a" && "$actor" != "$b" ]]
 measure b "$market" ListCommodity -args corn -args 2 -args 100000 -args 600
 deadline="$(query "$market.Listing(1)" | sed -nE 's/.*\|([0-9]+)".*/\1/p')"
 [[ "$deadline" =~ ^[0-9]+$ ]]
 measure a "$grow" Approve -args "$actor" -args 100000
 measure a "$market" BuyCommodity -args 1 -args "$b" -args corn -args 2 -args 100000 -args "$deadline"
 same "$market.Listing(1)" 'SOLD'
 same "$grow.BalanceOf(\"$a\")" '(900000 int64)'
 same "$grow.BalanceOf(\"$b\")" '(100000 int64)'
 same "$world.ItemStock(\"$a\",\"corn\")" 'v1|2|0|0'
fi
python3 "$root/tools/release/verify/parse-v013-gas-receipt.py" --summary "$report/transactions.jsonl" | tee -a "$GITHUB_STEP_SUMMARY"
