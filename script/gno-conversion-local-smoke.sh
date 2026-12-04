#!/usr/bin/env bash
# Disposable loopback node. Test-only setup endpoints live in temporary files,
# never in contracts/ or the release package. No public RPC or production keys.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
[[ "${CI:-}" == true && -n "${RUNNER_TEMP:-}" && "${GNOROOT:-}" == "$RUNNER_TEMP/gno-source" ]] || exit 1
mode="${1:-conversion}"
[[ "$mode" == conversion || "$mode" == controller || "$mode" == presale || "$mode" == presale-refund || "$mode" == presale-cancel || "$mode" == nft-lifecycle || "$mode" == state-scale ]] || exit 1
work="$(mktemp -d)"
home="$work/keys"
rpc="http://127.0.0.1:26669"
chain="growhaven-conversion-ci"
realm="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full"
grow="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow"
bash "$root/script/stage-grow-dependency.sh" "$work"
dependency="$work/grow"
fixture="$dependency/local_ci_setup.gno"
test -f "$dependency/token.gno" && test ! -e "$fixture"
node_pid=""
cleanup(){ if [[ -n "$node_pid" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -f "$fixture"; rm -rf "$work"; }
trap cleanup EXIT
python3 "$root/script/prepare-world-full-release.py" "$work/world"
cat >"$fixture" <<'EOF'
package grow
import ("time";"chain/banker";"chain/runtime/unsafe")
func LocalCINativeBalance(owner address)int64{return banker.NewReadonlyBanker().GetCoin(owner,"ugnot")}
func LocalCIDonate(cur realm){
 caller(cur)
 if !cur.Previous().IsUserCall(){panic("fixture requires direct wallet")}
 sent:=unsafe.OriginSend()
 if len(sent)!=1||sent.AmountOf("ugnot")!=17{panic("fixture requires exactly 17ugnot")}
}
func LocalCISetup(cur realm,a,b address){
 initialize(cur)
 now:=time.Now().Unix()
 launchAt=now-month-60
 if msg:=openConversion(1,2*unit,1000,now);msg!=""{panic(msg)}
 if msg:=registerConversion(1,a,1000,now);msg!=""{panic(msg)}
 if msg:=registerConversion(1,b,1000,now);msg!=""{panic(msg)}
}
EOF
cat >"$work/world/local_ci_setup.gno" <<'EOF'
package world_full
import ("gno.land/r/nt/grc20reg/v0"; ciGrow "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow")
func LocalCIProxyBuy(cur realm,whole,amount int64){ciGrow.BuyPresale(cross(cur),whole,amount)}
const ciGrowKey = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow.GROW"
var ciRegistryActor address
func LocalCIRecordActor(cur realm){ciRegistryActor=cur.Address()}
func LocalCIRegistryActor()string{return string(ciRegistryActor)}
func LocalCIRegistryPull(cur realm,from,to address,amount int64){
 grc20reg.TransferFrom(0,cur,ciGrowKey,from,to,amount)
}
func LocalCIRegistrySend(cur realm,to address,amount int64){
 grc20reg.Transfer(0,cur,ciGrowKey,to,amount)
}
func LocalCISetup(cur realm,coins int){
 f:=requireFarm(caller(cur))
 if coins<0||coins>2000{panic("fixture limit")}
 f.coins+=coins;issueCoin(coins);f.cashFlows[0].grants+=int64(coins)
 f.tutorialHarvested=true;f.tutorialSold=true;f.profession="Farmer"
}
EOF
if [[ "$mode" == nft-lifecycle ]]; then
 cat >>"$work/world/local_ci_setup.gno" <<'EOF'
// Fixed starting inventory only; never mint an NFT or grant ownership here.
func LocalCIVehicleStock(cur realm){
 f:=requireFarm(caller(cur));if f.wood!=0||f.parts!=0||f.vehicleID!=0||!canStore(f,12){panic("fixture unavailable")}
 f.wood=8;f.parts=4
}
// Local-only accelerated clock boundary; never changes token identity, charges,
// listing state, balances or owner. Every charge is consumed by GatherWood.
func LocalCICompleteWoodTrip(cur realm){f:=requireFarm(caller(cur));if f.woodReady<=0{panic("no trip")};f.woodReady=0}
func LocalCIRepairStock(cur realm){f:=requireFarm(caller(cur));if f.parts!=0||f.tools!=0||!canStore(f,3){panic("fixture unavailable")};f.parts=2;f.tools=1}
EOF
fi
if [[ "$mode" == state-scale ]]; then
 cat >"$work/world/local_ci_scale.gno" <<'EOF'
package world_full
import "strings"
// Local fixture only. Use the actual claim operation and valid distinct
// addresses; these synthetic wallets do not represent independent signers.
func LocalCISeedFarms(cur realm,raw string){
 caller(cur)
 addresses:=strings.Split(raw,",")
 if len(addresses)<1||len(addresses)>10||total>1010-len(addresses){panic("fixture batch limit")}
 for _,s:=range addresses{owner:=address(s);if !owner.IsValid(){panic("invalid fixture address")};claimFarm(owner)}
}
EOF
fi
mkdir -p "$home"
for key in a b c d e; do
 printf 'local-ci-only-password\nlocal-ci-only-password\n' | gnokey -home "$home" -insecure-password-stdin add "$key" >/dev/null 2>&1
done
address(){ gnokey -home "$home" list 2>&1 | awk -v key="$1" '$2==key {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}'; }
a="$(address a)";b="$(address b)";c="$(address c)";d="$(address d)";e="$(address e)"
[[ "$a" == g1* && "$b" == g1* && "$a" != "$b" ]]
if [[ "$mode" == controller || "$mode" == presale* || "$mode" == nft-lifecycle ]]; then
 # Substitute ONLY the controller address in the disposable copy. Production
 # source and deploy manifests remain untouched; no real controller key needed.
 python3 - "$dependency/token.gno" "$b" "$mode" "$chain" <<'PY'
import pathlib, sys
p = pathlib.Path(sys.argv[1])
source = p.read_text()
old = 'const controller = address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")'
assert source.count(old) == 1
source = source.replace(old, 'const controller = address("' + sys.argv[2] + '")')
if sys.argv[3] in ("presale", "presale-refund", "presale-cancel"):
    old = 'const presaleChain = "onyx-1"'
    assert source.count(old) == 1
    source = source.replace(old, 'const presaleChain = "' + sys.argv[4] + '"')
p.write_text(source)
PY
 cat >>"$fixture" <<'EOF'
func LocalCIAdvanceSeason(cur realm,season int){
 requireController(cur)
 if launchAt==0||season<1||season>2{panic("fixture season")}
 launchAt=time.Now().Unix()-int64(season)*month-60
}
func LocalCIClosePresale(cur realm){requireController(cur);if presalePrice<=0{panic("not configured")};presaleCloses=time.Now().Unix()-1}
EOF
fi
gnodev local -C "$work/world" -home "$home" -chain-id "$chain" -node-rpc-listener 127.0.0.1:26669 -interactive=false -no-web -no-watch -without-quarantined-examples=true -empty-blocks=true >"$work/node.log" 2>&1 &
node_pid=$!
query(){ gnokey -home "$home" -remote "$rpc" query -data "$1" vm/qeval; }
ready=false
for _ in $(seq 1 90); do
 if ! kill -0 "$node_pid" 2>/dev/null; then echo "Local node stopped; raw log withheld"; exit 1; fi
 if curl -fsS "$rpc/status" 2>/dev/null | grep -q "$chain" && query "$realm.FarmCount()" 2>/dev/null | grep -Fq '(0 int)'; then ready=true; break; fi
 sleep 1
done
[[ "$ready" == true ]] || { echo "Local node not ready"; exit 1; }
call(){
 local key="$1" target="$2" fn="$3"; shift 3
 printf 'local-ci-only-password\n' | gnokey -home "$home" -remote "$rpc" -insecure-password-stdin maketx call -chainid "$chain" -gas-fee 1000000ugnot -gas-wanted 30000000 -pkgpath "$target" -func "$fn" "$@" "$key"
}
# Exercise the exported production authorization guards with actual signed
# transactions, before any synthetic initialization. Check the rejection
# reason, not just a nonzero exit (which could be an RPC or gas failure).
expect_controller_denied(){
 local output
 if output="$(call "$@" 2>&1)"; then
  echo "Unexpected controller access: $3" >&2; exit 1
 fi
 if ! grep -Fq 'unauthorized controller' <<<"$output"; then
  printf 'Unexpected rejection for %s: %s\n' "$3" "$output" >&2; exit 1
 fi
}
if [[ "$mode" == state-scale ]]; then
 # Generate distinct valid Bech32 addresses without keys or public wallets.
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
rows=[encode(hashlib.sha256(("growhaven-scale-fixture:"+str(i)).encode()).digest()[:20]) for i in range(1000)]
assert len(set(rows))==1000 and all(len(a)==40 for a in rows)
for start,end,name in [(0,100,"first"),(100,1000,"rest")]:
    Path(sys.argv[1],name).write_text("\n".join(",".join(rows[i:i+10]) for i in range(start,end,10))+"\n")
PY
 seed(){
  local raw="$1" output
  if ! output="$(printf 'local-ci-only-password\n' | gnokey -home "$home" -remote "$rpc" -insecure-password-stdin maketx call -chainid "$chain" -gas-fee 1000000ugnot -gas-wanted 160000000 -pkgpath "$realm" -func LocalCISeedFarms -args "$raw" a 2>&1)"; then
   printf '%s\n' "$output" >&2;exit 1
  fi
  # gnokey aligns HEIGHT with multiple spaces. Require a positive committed
  # height, not an exact single space, and print failure diagnostics locally.
  if ! grep -Eq '^HEIGHT:[[:space:]]+[1-9][0-9]*[[:space:]]*
 }
 measure_scale(){
  local background="$1" key="$2" fn="$3" output
  shift 3
  if ! output="$(call "$key" "$realm" "$fn" "$@" 2>&1)"; then printf '%s\n' "$output" >&2;return 1;fi
  printf '%s\n' "$output" | python3 -c '
import json,re,sys
s=sys.stdin.read()
def number(label,required=True):
 m=re.search(r"^"+label+r":\s+(-?\d+)",s,re.M)
 if not m and required: raise SystemExit("Missing "+label)
 return int(m.group(1)) if m else None
height=number("HEIGHT")
gas=number("GAS USED")
assert height>0 and 0<gas<=30000000
print("MEASURE_SCALE "+json.dumps({"synthetic_farms":int(sys.argv[1]),"action":sys.argv[2],"gas_used":gas,"storage_delta_bytes":number("STORAGE DELTA",False),"storage_fee_ugnot":number("STORAGE FEE",False),"height":height}))
' "$background" "$fn"
 }
 probe(){
  local background="$1" key="$2" account="$3" count="$4"
  measure_scale "$background" "$key" Claim
  measure_scale "$background" "$key" Plant -args 0
  measure_scale "$background" "$key" CreateOrder -args wheat -args 1 -args 1 -args 604800
  query "$realm.Balance(\"$account\")" | grep -F '"19,5,0"'
  query "$realm.FarmCount()" | grep -F "($count int)"
 }
 probe 0 a "$a" 1
 while IFS= read -r raw; do seed "$raw"; done <"$work/first"
 probe 100 b "$b" 102
 while IFS= read -r raw; do seed "$raw"; done <"$work/rest"
 probe 1000 c "$c" 1003
 query "$realm.FarmCount()" | grep -F '(1003 int)'
 query "$realm.OrderCount()" | grep -F '(3 int)'
 query "$realm.CoinSupply()" | grep -F 'v1|20060|0|20060'
 query "$realm.Balance(\"$a\")" | grep -F '"19,5,0"'
 query "$realm.Balance(\"$b\")" | grep -F '"19,5,0"'
 echo "PASS: persisted 1000 synthetic farm records; independent signed Claim/Plant/CreateOrder receipts and Coin/owner isolation."
 exit 0
fi
if [[ "$mode" == nft-lifecycle ]]; then
 # Separate fast shard: setup stock and progression only in disposable files.
 # Every mint, market sale and cosmetic purchase below uses production calls.
 measure(){
  local key="$1" target="$2" fn="$3" output
  shift 3
  if ! output="$(call "$key" "$target" "$fn" "$@" 2>&1)"; then
   printf '%s\n' "$output" >&2; return 1
  fi
  printf '%s\n' "$output"
  printf '%s\n' "$output" | python3 -c '
import re,sys,json
s=sys.stdin.read()
def value(name,required=True):
 m=re.search(r"^"+name+r":\s+(-?\d+)",s,re.M)
 if not m and required: raise SystemExit("missing "+name)
 return int(m.group(1)) if m else None
height=value("HEIGHT")
if height<=0: raise SystemExit("expected committed receipt")
print("MEASURE_NFT "+json.dumps({"action":sys.argv[1],"gas_used":value("GAS USED"),"gas_wanted":value("GAS WANTED"),"storage_delta_bytes":value("STORAGE DELTA",False),"storage_fee_ugnot":value("STORAGE FEE",False),"height":height}))
' "$fn"
 }
 deny(){
  local reason="$1" output;shift
  if output="$(call "$@" 2>&1)"; then echo "Unexpected success: $3" >&2;exit 1;fi
  if ! grep -Fq "$reason" <<<"$output"; then printf 'Unexpected failure: %s\n' "$output" >&2;exit 1;fi
 }
 call a "$realm" Claim
 call b "$realm" Claim
 call a "$realm" LocalCISetup -args 100
 call b "$realm" LocalCISetup -args 100
 call a "$realm" LocalCIVehicleStock
 measure a "$realm" UpgradeFacility -args Farmer
 query "$realm.PropertyOwnerOf(\"1\")" | grep -F "$a"
 query "$realm.FacilityState(\"$a\",\"Farmer\")" | grep -F '"v1|4|'
 before_supply="$(query "$realm.CoinSupply()")"
 before_uri="$(query "$realm.PropertyTokenURI(\"1\")")"
 measure a "$realm" ListProperty -args 1 -args 12 -args 600
 query "$realm.FacilityState(\"$a\",\"Farmer\")" | grep -F '"v1|3|'
 deny 'property capacity' a "$realm" TransferProperty -args "$b" -args 1
 deny 'property purchase unavailable' b "$realm" BuyListedProperty -args 1 -args 1 -args 13
 measure b "$realm" BuyListedProperty -args 1 -args 1 -args 12
 query "$realm.PropertyOwnerOf(\"1\")" | grep -F "$b"
 query "$realm.FacilityState(\"$a\",\"Farmer\")" | grep -F '"v1|3|'
 query "$realm.FacilityState(\"$b\",\"Farmer\")" | grep -F '"v1|4|'
 [[ "$(query "$realm.PropertyTokenURI(\"1\")")" == "$before_uri" && "$(query "$realm.CoinSupply()")" == "$before_supply" ]]
 deny 'property purchase unavailable' b "$realm" BuyListedProperty -args 1 -args 1 -args 12
 echo "PASS: signed facility mint, reserved capacity, exact quote, sale, replay and conservation."
 measure a "$realm" CraftVehicle
 query "$realm.VehicleOwnerOf(\"1\")" | grep -F "$a"
 query "$realm.VehicleState(\"$a\")" | grep -F 'v1|1|10|0|0|0|0'
 query "$realm.ItemStock(\"$a\",\"wood\")" | grep -F 'v1|0|0|0'
 query "$realm.ItemStock(\"$a\",\"parts\")" | grep -F 'v1|0|0|0'
 before_uri="$(query "$realm.VehicleTokenURI(\"1\")")"
 before_supply="$(query "$realm.CoinSupply()")"
 deny 'vehicle listing unavailable' b "$realm" ListVehicle -args 1 -args 7 -args 600
 measure a "$realm" ListVehicle -args 1 -args 7 -args 600
 deny 'vehicle transfer unavailable' a "$realm" TransferVehicle -args "$b" -args 1
 deny 'vehicle purchase unavailable' b "$realm" BuyListedVehicle -args 1 -args 1 -args 8
 measure b "$realm" BuyListedVehicle -args 1 -args 1 -args 7
 deny 'vehicle purchase unavailable' b "$realm" BuyListedVehicle -args 1 -args 1 -args 7
 query "$realm.VehicleOwnerOf(\"1\")" | grep -F "$b"
 query "$realm.VehicleState(\"$a\")" | grep -F '"none"'
 query "$realm.VehicleState(\"$b\")" | grep -F 'v1|1|10|1|0|0|0'
 [[ "$(query "$realm.VehicleTokenURI(\"1\")")" == "$before_uri" && "$(query "$realm.CoinSupply()")" == "$before_supply" ]]
 measure b "$realm" GatherWood
 query "$realm.VehicleState(\"$b\")" | grep -F 'v1|1|9|1|0|0|'
 deny 'vehicle transfer unavailable' b "$realm" TransferVehicle -args "$a" -args 1
 deny 'vehicle listing unavailable' b "$realm" ListVehicle -args 1 -args 7 -args 600
 query "$realm.VehicleTotalSupply()" | grep -F '(1 int64)'
 echo "PASS: signed vehicle craft, listing, atomic sale, durability consumption and active-trip guards."
 # Accelerate only the cooldown in the disposable fixture, keeping actual
 # GatherWood/repair/burn and storage consumption in signed production calls.
 call b "$realm" LocalCIRepairStock
 call b "$realm" DiscardStock -args wood -args 2
 for _ in $(seq 1 4); do
  call b "$realm" LocalCICompleteWoodTrip
  call b "$realm" GatherWood
  call b "$realm" DiscardStock -args wood -args 2
 done
 query "$realm.VehicleState(\"$b\")" | grep -F 'v1|1|5|'
 deny 'vehicle repair unavailable' b "$realm" RepairVehicle
 call b "$realm" LocalCICompleteWoodTrip
 measure b "$realm" RepairVehicle
 query "$realm.VehicleState(\"$b\")" | grep -F 'v1|1|10|'
 for i in $(seq 1 10); do
  call b "$realm" GatherWood
  call b "$realm" DiscardStock -args wood -args 2
  call b "$realm" LocalCICompleteWoodTrip
 done
 query "$realm.VehicleExists(\"1\")" | grep -F '(false bool)'
 query "$realm.VehicleTotalSupply()" | grep -F '(0 int64)'
 query "$realm.VehicleState(\"$b\")" | grep -F '"none"'
 measure b "$realm" EquipTool
 for _ in $(seq 1 5); do
  call b "$realm" GatherWood
  call b "$realm" DiscardStock -args wood -args 2
  call b "$realm" LocalCICompleteWoodTrip
 done
 query "$realm.ToolDurability(\"1\")" | grep -F '(5 int)'
 measure b "$realm" RepairTool
 query "$realm.ToolDurability(\"1\")" | grep -F '(10 int)'
 for _ in $(seq 1 10); do
  call b "$realm" GatherWood
  call b "$realm" DiscardStock -args wood -args 2
  call b "$realm" LocalCICompleteWoodTrip
 done
 query "$realm.ToolExists(\"1\")" | grep -F '(false bool)'
 query "$realm.ToolTotalSupply()" | grep -F '(0 int64)'
 query "$realm.EquippedTool(\"$b\")" | grep -F '"none"'
 query "$realm.ItemStock(\"$b\",\"parts\")" | grep -F 'v1|0|0|0'
 echo "PASS: signed tool/cart repair, material consumption, final-use burn and zero supply (cooldown fixture only)."

 # Use the real controller authorization and reward claim; only the local
 # controller identity and elapsed launch time are substituted in the fixture.
 call b "$grow" Initialize
 launch="$(( $(date +%s) + 3600 ))"
 call b "$grow" SetLaunch -args "$launch"
 call b "$grow" LocalCIAdvanceSeason -args 1
 call b "$grow" RegisterReward -args 1 -args "$a" -args 5000000
 call a "$grow" ClaimReward -args 1
 query "$grow.BalanceOf(\"$a\")" | grep -F '(5000000 int64)'
 deny 'cosmetic unavailable' a "$realm" SelectCosmetic -args garden_theme
 deny 'price mismatch' a "$grow" BuyPremium -args garden_theme -args 4999999
 before_supply="$(query "$realm.CoinSupply()")"
 before_inventory="$(query "$realm.Inventory(\"$a\")")"
 measure a "$grow" BuyPremium -args garden_theme -args 5000000
 query "$grow.BalanceOf(\"$a\")" | grep -F '(0 int64)'
 query "$grow.PremiumRevenue()" | grep -F '(5000000 int64)'
 query "$grow.OwnsPremium(\"$a\",\"garden_theme\")" | grep -F '(true bool)'
 deny 'premium already owned' a "$grow" BuyPremium -args garden_theme -args 5000000
 deny 'cosmetic unavailable' b "$realm" SelectCosmetic -args garden_theme
 measure a "$realm" SelectCosmetic -args garden_theme
 query "$realm.CosmeticState(\"$a\")" | grep -F 'v1|garden_theme|default|garden_theme'
 [[ "$(query "$realm.CoinSupply()")" == "$before_supply" && "$(query "$realm.Inventory(\"$a\")")" == "$before_inventory" ]]
 query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
 echo "PASS: signed paid cosmetic entitlement, independent wallet denial, duplicate rejection and supply conservation."
 exit 0
fi
if [[ "$mode" == presale* ]]; then
 call b "$grow" Initialize
 query "$grow.PresaleQuote(10)" | grep -F '(0 int64)'
 launch="$(( $(date +%s) + 3600 ))"
 closes="$(( launch - 60 ))"
 call b "$grow" SetLaunch -args "$launch"
 expect_controller_denied a "$grow" ConfigurePresale -args 100 -args 100 -args "$closes"
 if call b "$grow" ConfigurePresale -args 100 -args 100 -args "$closes"; then echo "Unaccepted council bypass"; exit 1; fi
 call b "$grow" ConfigurePresaleCouncil -args "$a" -args "$c" -args "$d"
 call a "$grow" AcceptPresaleCouncil
 call c "$grow" AcceptPresaleCouncil
 call d "$grow" AcceptPresaleCouncil
 if call b "$grow" ConfigurePresale -args 100 -args 100 -args "$closes"; then echo "Treasury acceptance bypass"; exit 1; fi
 expect_controller_denied a "$grow" ProposePresaleTreasury -args "$e"
 if call b "$grow" ProposePresaleTreasury -args "$c"; then echo "Council member treasury bypass"; exit 1; fi
 call b "$grow" ProposePresaleTreasury -args "$e"
 if call a "$grow" AcceptPresaleTreasury; then echo "Foreign treasury acceptance"; exit 1; fi
 call e "$grow" AcceptPresaleTreasury
 query "$grow.PresaleCustodyState()" | grep -F "v1|$e|true|604800|0|0"
 call b "$grow" ConfigurePresale -args 100 -args 100 -args "$closes"
 query "$grow.PresaleQuote(10)" | grep -F '(1000 int64)'
 query "$grow.PresaleQuote(101)" | grep -F '(0 int64)'
 expect_presale_failure(){
  local reason="$1" output
  shift
  if output="$(call "$@" 2>&1)"; then
   echo "Unexpected presale success: $3" >&2; exit 1
  fi
  if ! grep -Fq "$reason" <<<"$output"; then
   printf 'Unexpected presale rejection: %s\n' "$output" >&2; exit 1
  fi
 }
 expect_presale_failure 'invalid presale treasury' b "$grow" ProposePresaleTreasury -args "$a"
 expect_presale_failure 'direct wallet call required' a "$realm" LocalCIProxyBuy -args 10 -args 1000 -send 1000ugnot
 expect_presale_failure 'nothing releasable' a "$grow" ReleasePresaleProceeds
 expect_presale_failure 'paid presale only' b "$grow" RegisterSaleGrant -args public_presale -args "$a" -args 10000000
 expect_presale_failure 'invalid presale configuration' b "$grow" ConfigurePresale -args 101 -args 100 -args "$closes"
 expect_presale_failure 'incorrect presale payment' a "$grow" BuyPresale -args 10 -args 1000
 expect_presale_failure 'incorrect presale payment' a "$grow" BuyPresale -args 10 -args 1000 -send 999ugnot
 expect_presale_failure 'incorrect presale payment' a "$grow" BuyPresale -args 10 -args 1000 -send 1001ugnot
 expect_presale_failure 'invalid presale quote' a "$grow" BuyPresale -args 10 -args 999 -send 999ugnot
 query "$grow.SaleGrant(\"public_presale\",\"$a\")" | grep -F 'missing'
 query "$grow.PresaleState()" | grep -F "v1|100|100|$closes|0"
 native_before="$(query "$grow.PresaleNativeBalance()")"
 call a "$grow" BuyPresale -args 10 -args 1000 -send 1000ugnot
 query "$grow.SaleGrant(\"public_presale\",\"$a\")" | grep -F 'v1|10000000|0|0'
 query "$grow.PresaleState()" | grep -F "v1|100|100|$closes|1000"
 query "$grow.BalanceOf(\"$a\")" | grep -F '(0 int64)'
 expect_presale_failure 'sale grant already registered' a "$grow" BuyPresale -args 10 -args 1000 -send 1000ugnot
 expect_presale_failure 'nothing releasable' a "$grow" ClaimSale -args public_presale
 query "$grow.PresaleNativeBalance()" | grep -F "(1000 int64)"
 expect_presale_failure 'presale still open' a "$grow" VotePresale -args true
 expect_presale_failure 'presale vote denied' b "$grow" VotePresale -args false
 if [[ "$mode" == presale-refund || "$mode" == presale-cancel ]]; then
  # Two independent buyers: cancellation must preserve individual entitlements.
  call d "$grow" BuyPresale -args 7 -args 700 -send 700ugnot
  query "$grow.SaleGrant(\"public_presale\",\"$d\")" | grep -F 'v1|7000000|0|0'
  query "$grow.PresaleNativeBalance()" | grep -F '(1700 int64)'
  query "$grow.PresaleRefundable(\"$d\")" | grep -F '(0 int64)'
  # Without a quorum by TGE, cancellation is automatic and refunds are pull-only.
  call a "$grow" VotePresale -args false
  query "$grow.PresaleDecision()" | grep -F '(0 int)'
  expect_presale_failure 'presale vote denied' a "$grow" VotePresale -args false
  if [[ "$mode" == presale-cancel ]]; then
   # Explicit quorum cancels while the purchase window is still open.
   query "$grow.PresaleRefundable(\"$a\")" | grep -F '(0 int64)'
   call c "$grow" VotePresale -args false
   query "$grow.PresaleDecision()" | grep -F '(2 int)'
   query "$grow.PresaleQuote(1)" | grep -F '(0 int64)'
   expect_presale_failure 'invalid presale quote' e "$grow" BuyPresale -args 1 -args 100 -send 100ugnot
   expect_presale_failure 'presale vote denied' d "$grow" VotePresale -args true
   query "$grow.PresaleRefundable(\"$a\")" | grep -F '(1000 int64)'
  else
   call b "$grow" LocalCIAdvanceSeason -args 1
  fi
  query "$grow.PresaleDecision()" | grep -F '(2 int)'
  expect_presale_failure 'nothing releasable' a "$grow" ReleasePresaleProceeds
  expect_presale_failure 'nothing releasable' a "$grow" ClaimSale -args public_presale
  expect_presale_failure 'nothing refundable' c "$grow" RefundPresale
  query "$grow.PresaleRefundable(\"$a\")" | grep -F '(1000 int64)'
  call a "$grow" RefundPresale
  query "$grow.PresaleRefunded()" | grep -F '(1000 int64)'
  query "$grow.PresaleNativeBalance()" | grep -F '(700 int64)'
  query "$grow.PresaleRefundable(\"$a\")" | grep -F '(0 int64)'
  query "$grow.PresaleRefundable(\"$d\")" | grep -F '(700 int64)'
  expect_presale_failure 'nothing refundable' a "$grow" RefundPresale
  expect_presale_failure 'nothing releasable' d "$grow" ClaimSale -args public_presale
  call d "$grow" RefundPresale
  query "$grow.PresaleRefunded()" | grep -F '(1700 int64)'
  [[ "$(query "$grow.PresaleNativeBalance()")" == "$native_before" ]]
  expect_presale_failure 'nothing refundable' d "$grow" RefundPresale
  query "$grow.PresaleRefundable(\"$d\")" | grep -F '(0 int64)'
  query "$grow.PresaleProceedsAvailable()" | grep -F '(0 int64)'
  query "$grow.BalanceOf(\"$a\")" | grep -F '(0 int64)'
  query "$grow.BalanceOf(\"$d\")" | grep -F '(0 int64)'
  query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
  if [[ "$mode" == presale-cancel ]]; then
   call b "$grow" LocalCIAdvanceSeason -args 1
   query "$grow.PresaleDecision()" | grep -F '(2 int)'
   expect_presale_failure 'nothing releasable' a "$grow" ClaimSale -args public_presale
   expect_presale_failure 'nothing releasable' a "$grow" ReleasePresaleProceeds
   echo "PASS: signed explicit quorum cancellation before TGE, independent refunds and terminal outcome"
  else
   echo "PASS: signed no-quorum cancellation, independent buyer refunds, native balance and replay denial"
   # A fresh disposable node isolates the second outcome from the first.
   cleanup
   trap - EXIT
   exec bash "$root/script/gno-conversion-local-smoke.sh" presale-cancel
  fi
  exit 0
 fi
 call b "$grow" LocalCIClosePresale
 # The disposable fixture intentionally changes the close timestamp.
 # Read the new exact state and assert that the close actually moved earlier.
 closed_state="$(query "$grow.PresaleState()")"
 closed_at="$(printf '%s\n' "$closed_state" | sed -nE 's/.*"v1\|100\|100\|([0-9]+)\|1000".*/\1/p')"
 [[ "$closed_at" =~ ^[0-9]+$ && "$closed_at" -lt "$closes" ]]
 call a "$grow" VotePresale -args true
 query "$grow.PresaleDecision()" | grep -F '(0 int)'
 expect_presale_failure 'presale vote denied' a "$grow" VotePresale -args true
 call c "$grow" VotePresale -args true
 query "$grow.PresaleDecision()" | grep -F '(1 int)'
 expect_presale_failure 'nothing releasable' a "$grow" ReleasePresaleProceeds
 expect_presale_failure 'nothing refundable' a "$grow" RefundPresale
 call b "$grow" LocalCIAdvanceSeason -args 1
 expect_presale_failure 'invalid presale quote' b "$grow" BuyPresale -args 10 -args 1000 -send 1000ugnot
 call a "$grow" ClaimSale -args public_presale
 query "$grow.BalanceOf(\"$a\")" | grep -F '(1000000 int64)'
 query "$grow.PresaleState()" | grep -F "v1|100|100|$closed_at|1000"
 query "$grow.PresaleNativeBalance()" | grep -F '(1000 int64)'
 query "$grow.PresaleRefunded()" | grep -F '(0 int64)'
 query "$grow.PresaleDecision()" | grep -F '(1 int)'
 # Unsolicited native deposits are not counted as sale proceeds.
 expect_presale_failure 'fixture requires exactly 17ugnot' a "$grow" LocalCIDonate -send 16ugnot
 query "$grow.PresaleNativeBalance()" | grep -F '(1000 int64)'
 call a "$grow" LocalCIDonate -send 17ugnot
 query "$grow.PresaleNativeBalance()" | grep -F '(1017 int64)'
 query "$grow.PresaleProceedsAvailable()" | grep -F '(1000 int64)'
 before_recipient="$(query "$grow.LocalCINativeBalance(\"$e\")" | sed -nE 's/.*\(([0-9]+) int64\).*/\1/p')"
 [[ "$before_recipient" =~ ^[0-9]+$ ]]
 call a "$grow" ReleasePresaleProceeds
 query "$grow.LocalCINativeBalance(\"$e\")" | grep -F "($((before_recipient+1000)) int64)"
 query "$grow.PresaleNativeBalance()" | grep -F '(17 int64)'
 query "$grow.PresaleCustodyState()" | grep -F "v1|$e|true|604800|1000|0"
 expect_presale_failure 'nothing releasable' b "$grow" ReleasePresaleProceeds
 query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
 echo "PASS: signed paid presale, exact payment, duplicate rollback and TGE vesting (local funds only)"
 exit 0
fi
if [[ "$mode" == controller ]]; then
 # The local controller is b; a remains an unprivileged player.
 expect_controller_denied a "$grow" Initialize
 call b "$grow" Initialize
 query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'

 expect_controller_denied a "$grow" RegisterGROW
 call b "$grow" RegisterGROW
 query "$grow.RegistryKey()" | grep -F "$grow.GROW"
 registry="gno.land/r/nt/grc20reg/v0"
 query "$registry.Get(\"$grow.GROW\").TotalSupply()" | grep -F '(100000000000000 int64)'
 if call b "$grow" RegisterGROW; then echo "Duplicate registry registration"; exit 1; fi
 query "$grow.VaultSurplus()" | grep -F '(0 int64)'

 expect_controller_denied a "$grow" ConfigureAllocation -args developer -args "$a"
 call b "$grow" ConfigureAllocation -args developer -args "$b"
 query "$grow.Allocation(\"developer\")" | grep -F "|true|$b|0|0"
 launch="$(( $(date +%s) + 3600 ))"
 expect_controller_denied a "$grow" SetLaunch -args "$launch"
 call b "$grow" SetLaunch -args "$launch"
 query "$grow.LaunchAt()" | grep -F "($launch int64)"
 expect_controller_denied a "$grow" RegisterSaleGrant -args public_presale -args "$a" -args 10000000
 call b "$grow" RegisterSaleGrant -args public_presale -args "$a" -args 10000000
 query "$grow.SaleGrant(\"public_presale\",\"$a\")" | grep -F 'v1|10000000|0|0'
 call b "$grow" LocalCIAdvanceSeason -args 1
 call a "$grow" ClaimSale -args public_presale
 query "$grow.BalanceOf(\"$a\")" | grep -F '(1000000 int64)'
 expect_controller_denied a "$grow" OpenConversion -args 1 -args 2000000 -args 1000
 call b "$grow" OpenConversion -args 1 -args 2000000 -args 1000
 expect_controller_denied a "$grow" RegisterConversion -args 1 -args "$a" -args 1000
 call b "$grow" RegisterConversion -args 1 -args "$a" -args 1000
 query "$grow.ConversionQuote(1,\"$a\")" | grep -F 'v1|1000|1000000|false'
 expect_controller_denied a "$grow" RegisterReward -args 1 -args "$a" -args 1000000
 call b "$grow" RegisterReward -args 1 -args "$a" -args 1000000
 call a "$grow" ClaimReward -args 1
 query "$grow.RewardGrant(1,\"$a\")" | grep -F 'v1|1000000|true'
 query "$grow.BalanceOf(\"$a\")" | grep -F '(2000000 int64)'
 # Registry helpers debit the calling realm, never the transaction signer.
 # These endpoints are generated solely in the temporary World fixture.
 call a "$realm" LocalCIRecordActor
 actor="$(query "$realm.LocalCIRegistryActor()" | grep -oE 'g1[0-9a-z]{38}' | head -n 1)"
 vault_addr="$(query "$grow.Vault()" | grep -oE 'g1[0-9a-z]{38}' | head -n 1)"
 [[ "$actor" == g1* && "$vault_addr" == g1* && "$actor" != "$vault_addr" && "$actor" != "$a" ]]
 deny_registry(){
  if call "$@" >"$work/rejected-registry.log" 2>&1; then
   echo "Unexpected registry success: $3" >&2; exit 1
  fi
 }
 deny_registry a "$realm" LocalCIRegistryPull -args "$a" -args "$b" -args 100
 call a "$grow" Approve -args "$b" -args 100
 deny_registry b "$realm" LocalCIRegistryPull -args "$a" -args "$b" -args 100
 call a "$grow" Approve -args "$actor" -args 1000
 deny_registry a "$realm" LocalCIRegistryPull -args "$a" -args "$actor" -args 1001
 query "$grow.Allowance(\"$a\",\"$actor\")" | grep -F '(1000 int64)'
 call a "$realm" LocalCIRegistryPull -args "$a" -args "$actor" -args 600
 query "$grow.Allowance(\"$a\",\"$actor\")" | grep -F '(400 int64)'
 query "$grow.BalanceOf(\"$actor\")" | grep -F '(600 int64)'
 call a "$grow" Approve -args "$actor" -args 0
 deny_registry a "$realm" LocalCIRegistryPull -args "$a" -args "$actor" -args 1
 deny_registry a "$realm" LocalCIRegistryPull -args "$vault_addr" -args "$a" -args 1
 deny_registry a "$realm" LocalCIRegistrySend -args "$a" -args 601
 call a "$realm" LocalCIRegistrySend -args "$vault_addr" -args 600
 query "$grow.BalanceOf(\"$actor\")" | grep -F '(0 int64)'
 query "$grow.BalanceOf(\"$a\")" | grep -F '(1999400 int64)'
 query "$grow.Allowance(\"$vault_addr\",\"$actor\")" | grep -F '(0 int64)'
 query "$grow.VaultSurplus()" | grep -F '(600 int64)'
 query "$grow.PremiumRevenue()" | grep -F '(0 int64)'
 query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
 echo "PASS: registry realm allowance isolation, revocation, vault protection and locked surplus"
 call b "$grow" LocalCIAdvanceSeason -args 2
 root_hash="$(printf '%s' "growhaven:grow:reward:v1:$grow|leaf|2|$a|1000000" | sha256sum | cut -d ' ' -f 1)"
 expect_controller_denied a "$grow" CommitRewardRoot -args 2 -args "$root_hash" -args 1000000
 call b "$grow" CommitRewardRoot -args 2 -args "$root_hash" -args 1000000
 query "$grow.RewardRoot(2)" | grep -F "v1|$root_hash|1000000"
 query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
 # Reserve custody must be accepted by the nominated wallet, not controller.
 expect_controller_denied a "$grow" ProposeReserve -args liquidity -args "$a"
 call b "$grow" ProposeReserve -args liquidity -args "$a"
 query "$grow.ReserveState(\"liquidity\")" | grep -F "v1|10000000000000|24|$a||0|0|0"
 expect_reserve_failure(){
  local reason="$1" output
  shift
  if output="$(call "$@" 2>&1)"; then
   echo "Unexpected reserve success: $3" >&2; exit 1
  fi
  if ! grep -Fq "$reason" <<<"$output"; then
   printf 'Unexpected reserve rejection: %s\n' "$output" >&2; exit 1
  fi
 }
 expect_reserve_failure 'reserve acceptance denied' b "$grow" AcceptReserve -args liquidity
 call a "$grow" AcceptReserve -args liquidity
 query "$grow.ReserveState(\"liquidity\")" | grep -F "v1|10000000000000|24||$a|"
 expect_reserve_failure 'reserve already accepted' b "$grow" ProposeReserve -args liquidity -args "$a"
 expect_reserve_failure 'nothing releasable' a "$grow" ReleaseReserve -args liquidity
 expect_reserve_failure 'nothing releasable' a "$grow" Release -args liquidity
 expect_controller_denied a "$grow" ProposeReserve -args treasury -args "$a"
 call b "$grow" ProposeReserve -args treasury -args "$a"
 call a "$grow" AcceptReserve -args treasury
 query "$grow.ReserveState(\"treasury\")" | grep -F "v1|5000000000000|36||$a|"
 expect_reserve_failure 'nothing releasable' b "$grow" ReleaseReserve -args treasury
 query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
 echo "PASS: signed reserve custody, recipient acceptance and early release denial"
 echo "PASS: all eight signed controller operations on disposable controller-substituted copy"
 exit 0
fi
expect_controller_denied a "$grow" Initialize
expect_controller_denied b "$grow" ConfigureAllocation -args developer -args "$b"
expect_controller_denied a "$grow" SetLaunch -args 2000000000
expect_controller_denied b "$grow" RegisterSaleGrant -args public_presale -args "$b" -args 1000000
expect_controller_denied a "$grow" RegisterReward -args 1 -args "$a" -args 1000000
expect_controller_denied b "$grow" CommitRewardRoot -args 1 -args "$(printf '%064d' 0)" -args 1000000
expect_controller_denied a "$grow" OpenConversion -args 1 -args 1000000 -args 1000
expect_controller_denied b "$grow" RegisterConversion -args 1 -args "$b" -args 1000
query "$grow.TotalSupply()" | grep -F '(0 int64)'
query "$grow.LaunchAt()" | grep -F '(0 int64)'
echo "PASS: signed non-controller rejection for all eight privileged GROW entrypoints"
call a "$realm" Claim
call b "$realm" Claim
call a "$realm" LocalCISetup -args 1980
call b "$realm" LocalCISetup -args 0
call a "$grow" LocalCISetup -args "$a" -args "$b"
query "$realm.CoinSupply()" | grep -F 'v1|2020|0|2020'
query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
if call a "$grow" SettleConversion -args 1 -args "$a" -args 1000 -args 1000000; then echo "Direct settlement bypass"; exit 1; fi
if call b "$realm" ConvertCoin -args 1 -args 1000 -args 1000000; then echo "Insufficient Coin bypass"; exit 1; fi
if call a "$realm" ConvertCoin -args 1 -args 1000 -args 2000000; then echo "Quote mismatch bypass"; exit 1; fi
query "$realm.CoinSupply()" | grep -F 'v1|2020|0|2020'
query "$realm.CoinConversionState(\"$a\")" | grep -F 'v1|0|0'
query "$grow.BalanceOf(\"$a\")" | grep -F '(0 int64)'
call a "$realm" ConvertCoin -args 1 -args 1000 -args 1000000
query "$realm.CoinSupply()" | grep -F 'v1|2020|1000|1020'
query "$realm.CoinConversionState(\"$a\")" | grep -F 'v1|1000|1000'
query "$grow.BalanceOf(\"$a\")" | grep -F '(1000000 int64)'
query "$grow.ConversionQuote(1,\"$a\")" | grep -F 'v1|1000|1000000|true'
query "$realm.RewardTreasury()" | grep -F 'v1|1000|0,0,0|0,0,0'
if call a "$realm" ConvertCoin -args 1 -args 1000 -args 1000000; then echo "Replay bypass"; exit 1; fi
query "$realm.CoinSupply()" | grep -F 'v1|2020|1000|1020'
query "$realm.BusinessCashFlow(\"$a\")" | grep -F '|1000,1000,0'
query "$grow.BalanceOf(\"$a\")" | grep -F '(1000000 int64)'
query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
echo "PASS: signed local conversion, failed quote rollback, replay rollback and supply conservation (fixture-funded accounts only)"
 <<<"$output"; then
   echo "Fixture batch missing committed receipt" >&2
   printf '%s\n' "$output" >&2
   exit 1
  fi
 }
 measure_scale(){
  local background="$1" key="$2" fn="$3" output
  shift 3
  if ! output="$(call "$key" "$realm" "$fn" "$@" 2>&1)"; then printf '%s\n' "$output" >&2;return 1;fi
  printf '%s\n' "$output" | python3 -c '
import json,re,sys
s=sys.stdin.read()
def number(label,required=True):
 m=re.search(r"^"+label+r":\s+(-?\d+)",s,re.M)
 if not m and required: raise SystemExit("Missing "+label)
 return int(m.group(1)) if m else None
height=number("HEIGHT")
gas=number("GAS USED")
assert height>0 and 0<gas<=30000000
print("MEASURE_SCALE "+json.dumps({"synthetic_farms":int(sys.argv[1]),"action":sys.argv[2],"gas_used":gas,"storage_delta_bytes":number("STORAGE DELTA",False),"storage_fee_ugnot":number("STORAGE FEE",False),"height":height}))
' "$background" "$fn"
 }
 probe(){
  local background="$1" key="$2" account="$3" count="$4"
  measure_scale "$background" "$key" Claim
  measure_scale "$background" "$key" Plant -args 0
  measure_scale "$background" "$key" CreateOrder -args wheat -args 1 -args 1 -args 604800
  query "$realm.Balance(\"$account\")" | grep -F '"19,5,0"'
  query "$realm.FarmCount()" | grep -F "($count int)"
 }
 probe 0 a "$a" 1
 while IFS= read -r raw; do seed "$raw"; done <"$work/first"
 probe 100 b "$b" 102
 while IFS= read -r raw; do seed "$raw"; done <"$work/rest"
 probe 1000 c "$c" 1003
 query "$realm.FarmCount()" | grep -F '(1003 int)'
 query "$realm.OrderCount()" | grep -F '(3 int)'
 query "$realm.CoinSupply()" | grep -F 'v1|20060|0|20060'
 query "$realm.Balance(\"$a\")" | grep -F '"19,5,0"'
 query "$realm.Balance(\"$b\")" | grep -F '"19,5,0"'
 echo "PASS: persisted 1000 synthetic farm records; independent signed Claim/Plant/CreateOrder receipts and Coin/owner isolation."
 exit 0
fi
if [[ "$mode" == nft-lifecycle ]]; then
 # Separate fast shard: setup stock and progression only in disposable files.
 # Every mint, market sale and cosmetic purchase below uses production calls.
 measure(){
  local key="$1" target="$2" fn="$3" output
  shift 3
  if ! output="$(call "$key" "$target" "$fn" "$@" 2>&1)"; then
   printf '%s\n' "$output" >&2; return 1
  fi
  printf '%s\n' "$output"
  printf '%s\n' "$output" | python3 -c '
import re,sys,json
s=sys.stdin.read()
def value(name,required=True):
 m=re.search(r"^"+name+r":\s+(-?\d+)",s,re.M)
 if not m and required: raise SystemExit("missing "+name)
 return int(m.group(1)) if m else None
height=value("HEIGHT")
if height<=0: raise SystemExit("expected committed receipt")
print("MEASURE_NFT "+json.dumps({"action":sys.argv[1],"gas_used":value("GAS USED"),"gas_wanted":value("GAS WANTED"),"storage_delta_bytes":value("STORAGE DELTA",False),"storage_fee_ugnot":value("STORAGE FEE",False),"height":height}))
' "$fn"
 }
 deny(){
  local reason="$1" output;shift
  if output="$(call "$@" 2>&1)"; then echo "Unexpected success: $3" >&2;exit 1;fi
  if ! grep -Fq "$reason" <<<"$output"; then printf 'Unexpected failure: %s\n' "$output" >&2;exit 1;fi
 }
 call a "$realm" Claim
 call b "$realm" Claim
 call a "$realm" LocalCISetup -args 100
 call b "$realm" LocalCISetup -args 100
 call a "$realm" LocalCIVehicleStock
 measure a "$realm" UpgradeFacility -args Farmer
 query "$realm.PropertyOwnerOf(\"1\")" | grep -F "$a"
 query "$realm.FacilityState(\"$a\",\"Farmer\")" | grep -F '"v1|4|'
 before_supply="$(query "$realm.CoinSupply()")"
 before_uri="$(query "$realm.PropertyTokenURI(\"1\")")"
 measure a "$realm" ListProperty -args 1 -args 12 -args 600
 query "$realm.FacilityState(\"$a\",\"Farmer\")" | grep -F '"v1|3|'
 deny 'property capacity' a "$realm" TransferProperty -args "$b" -args 1
 deny 'property purchase unavailable' b "$realm" BuyListedProperty -args 1 -args 1 -args 13
 measure b "$realm" BuyListedProperty -args 1 -args 1 -args 12
 query "$realm.PropertyOwnerOf(\"1\")" | grep -F "$b"
 query "$realm.FacilityState(\"$a\",\"Farmer\")" | grep -F '"v1|3|'
 query "$realm.FacilityState(\"$b\",\"Farmer\")" | grep -F '"v1|4|'
 [[ "$(query "$realm.PropertyTokenURI(\"1\")")" == "$before_uri" && "$(query "$realm.CoinSupply()")" == "$before_supply" ]]
 deny 'property purchase unavailable' b "$realm" BuyListedProperty -args 1 -args 1 -args 12
 echo "PASS: signed facility mint, reserved capacity, exact quote, sale, replay and conservation."
 measure a "$realm" CraftVehicle
 query "$realm.VehicleOwnerOf(\"1\")" | grep -F "$a"
 query "$realm.VehicleState(\"$a\")" | grep -F 'v1|1|10|0|0|0|0'
 query "$realm.ItemStock(\"$a\",\"wood\")" | grep -F 'v1|0|0|0'
 query "$realm.ItemStock(\"$a\",\"parts\")" | grep -F 'v1|0|0|0'
 before_uri="$(query "$realm.VehicleTokenURI(\"1\")")"
 before_supply="$(query "$realm.CoinSupply()")"
 deny 'vehicle listing unavailable' b "$realm" ListVehicle -args 1 -args 7 -args 600
 measure a "$realm" ListVehicle -args 1 -args 7 -args 600
 deny 'vehicle transfer unavailable' a "$realm" TransferVehicle -args "$b" -args 1
 deny 'vehicle purchase unavailable' b "$realm" BuyListedVehicle -args 1 -args 1 -args 8
 measure b "$realm" BuyListedVehicle -args 1 -args 1 -args 7
 deny 'vehicle purchase unavailable' b "$realm" BuyListedVehicle -args 1 -args 1 -args 7
 query "$realm.VehicleOwnerOf(\"1\")" | grep -F "$b"
 query "$realm.VehicleState(\"$a\")" | grep -F '"none"'
 query "$realm.VehicleState(\"$b\")" | grep -F 'v1|1|10|1|0|0|0'
 [[ "$(query "$realm.VehicleTokenURI(\"1\")")" == "$before_uri" && "$(query "$realm.CoinSupply()")" == "$before_supply" ]]
 measure b "$realm" GatherWood
 query "$realm.VehicleState(\"$b\")" | grep -F 'v1|1|9|1|0|0|'
 deny 'vehicle transfer unavailable' b "$realm" TransferVehicle -args "$a" -args 1
 deny 'vehicle listing unavailable' b "$realm" ListVehicle -args 1 -args 7 -args 600
 query "$realm.VehicleTotalSupply()" | grep -F '(1 int64)'
 echo "PASS: signed vehicle craft, listing, atomic sale, durability consumption and active-trip guards."
 # Accelerate only the cooldown in the disposable fixture, keeping actual
 # GatherWood/repair/burn and storage consumption in signed production calls.
 call b "$realm" LocalCIRepairStock
 call b "$realm" DiscardStock -args wood -args 2
 for _ in $(seq 1 4); do
  call b "$realm" LocalCICompleteWoodTrip
  call b "$realm" GatherWood
  call b "$realm" DiscardStock -args wood -args 2
 done
 query "$realm.VehicleState(\"$b\")" | grep -F 'v1|1|5|'
 deny 'vehicle repair unavailable' b "$realm" RepairVehicle
 call b "$realm" LocalCICompleteWoodTrip
 measure b "$realm" RepairVehicle
 query "$realm.VehicleState(\"$b\")" | grep -F 'v1|1|10|'
 for i in $(seq 1 10); do
  call b "$realm" GatherWood
  call b "$realm" DiscardStock -args wood -args 2
  call b "$realm" LocalCICompleteWoodTrip
 done
 query "$realm.VehicleExists(\"1\")" | grep -F '(false bool)'
 query "$realm.VehicleTotalSupply()" | grep -F '(0 int64)'
 query "$realm.VehicleState(\"$b\")" | grep -F '"none"'
 measure b "$realm" EquipTool
 for _ in $(seq 1 5); do
  call b "$realm" GatherWood
  call b "$realm" DiscardStock -args wood -args 2
  call b "$realm" LocalCICompleteWoodTrip
 done
 query "$realm.ToolDurability(\"1\")" | grep -F '(5 int)'
 measure b "$realm" RepairTool
 query "$realm.ToolDurability(\"1\")" | grep -F '(10 int)'
 for _ in $(seq 1 10); do
  call b "$realm" GatherWood
  call b "$realm" DiscardStock -args wood -args 2
  call b "$realm" LocalCICompleteWoodTrip
 done
 query "$realm.ToolExists(\"1\")" | grep -F '(false bool)'
 query "$realm.ToolTotalSupply()" | grep -F '(0 int64)'
 query "$realm.EquippedTool(\"$b\")" | grep -F '"none"'
 query "$realm.ItemStock(\"$b\",\"parts\")" | grep -F 'v1|0|0|0'
 echo "PASS: signed tool/cart repair, material consumption, final-use burn and zero supply (cooldown fixture only)."

 # Use the real controller authorization and reward claim; only the local
 # controller identity and elapsed launch time are substituted in the fixture.
 call b "$grow" Initialize
 launch="$(( $(date +%s) + 3600 ))"
 call b "$grow" SetLaunch -args "$launch"
 call b "$grow" LocalCIAdvanceSeason -args 1
 call b "$grow" RegisterReward -args 1 -args "$a" -args 5000000
 call a "$grow" ClaimReward -args 1
 query "$grow.BalanceOf(\"$a\")" | grep -F '(5000000 int64)'
 deny 'cosmetic unavailable' a "$realm" SelectCosmetic -args garden_theme
 deny 'price mismatch' a "$grow" BuyPremium -args garden_theme -args 4999999
 before_supply="$(query "$realm.CoinSupply()")"
 before_inventory="$(query "$realm.Inventory(\"$a\")")"
 measure a "$grow" BuyPremium -args garden_theme -args 5000000
 query "$grow.BalanceOf(\"$a\")" | grep -F '(0 int64)'
 query "$grow.PremiumRevenue()" | grep -F '(5000000 int64)'
 query "$grow.OwnsPremium(\"$a\",\"garden_theme\")" | grep -F '(true bool)'
 deny 'premium already owned' a "$grow" BuyPremium -args garden_theme -args 5000000
 deny 'cosmetic unavailable' b "$realm" SelectCosmetic -args garden_theme
 measure a "$realm" SelectCosmetic -args garden_theme
 query "$realm.CosmeticState(\"$a\")" | grep -F 'v1|garden_theme|default|garden_theme'
 [[ "$(query "$realm.CoinSupply()")" == "$before_supply" && "$(query "$realm.Inventory(\"$a\")")" == "$before_inventory" ]]
 query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
 echo "PASS: signed paid cosmetic entitlement, independent wallet denial, duplicate rejection and supply conservation."
 exit 0
fi
if [[ "$mode" == presale* ]]; then
 call b "$grow" Initialize
 query "$grow.PresaleQuote(10)" | grep -F '(0 int64)'
 launch="$(( $(date +%s) + 3600 ))"
 closes="$(( launch - 60 ))"
 call b "$grow" SetLaunch -args "$launch"
 expect_controller_denied a "$grow" ConfigurePresale -args 100 -args 100 -args "$closes"
 if call b "$grow" ConfigurePresale -args 100 -args 100 -args "$closes"; then echo "Unaccepted council bypass"; exit 1; fi
 call b "$grow" ConfigurePresaleCouncil -args "$a" -args "$c" -args "$d"
 call a "$grow" AcceptPresaleCouncil
 call c "$grow" AcceptPresaleCouncil
 call d "$grow" AcceptPresaleCouncil
 if call b "$grow" ConfigurePresale -args 100 -args 100 -args "$closes"; then echo "Treasury acceptance bypass"; exit 1; fi
 expect_controller_denied a "$grow" ProposePresaleTreasury -args "$e"
 if call b "$grow" ProposePresaleTreasury -args "$c"; then echo "Council member treasury bypass"; exit 1; fi
 call b "$grow" ProposePresaleTreasury -args "$e"
 if call a "$grow" AcceptPresaleTreasury; then echo "Foreign treasury acceptance"; exit 1; fi
 call e "$grow" AcceptPresaleTreasury
 query "$grow.PresaleCustodyState()" | grep -F "v1|$e|true|604800|0|0"
 call b "$grow" ConfigurePresale -args 100 -args 100 -args "$closes"
 query "$grow.PresaleQuote(10)" | grep -F '(1000 int64)'
 query "$grow.PresaleQuote(101)" | grep -F '(0 int64)'
 expect_presale_failure(){
  local reason="$1" output
  shift
  if output="$(call "$@" 2>&1)"; then
   echo "Unexpected presale success: $3" >&2; exit 1
  fi
  if ! grep -Fq "$reason" <<<"$output"; then
   printf 'Unexpected presale rejection: %s\n' "$output" >&2; exit 1
  fi
 }
 expect_presale_failure 'invalid presale treasury' b "$grow" ProposePresaleTreasury -args "$a"
 expect_presale_failure 'direct wallet call required' a "$realm" LocalCIProxyBuy -args 10 -args 1000 -send 1000ugnot
 expect_presale_failure 'nothing releasable' a "$grow" ReleasePresaleProceeds
 expect_presale_failure 'paid presale only' b "$grow" RegisterSaleGrant -args public_presale -args "$a" -args 10000000
 expect_presale_failure 'invalid presale configuration' b "$grow" ConfigurePresale -args 101 -args 100 -args "$closes"
 expect_presale_failure 'incorrect presale payment' a "$grow" BuyPresale -args 10 -args 1000
 expect_presale_failure 'incorrect presale payment' a "$grow" BuyPresale -args 10 -args 1000 -send 999ugnot
 expect_presale_failure 'incorrect presale payment' a "$grow" BuyPresale -args 10 -args 1000 -send 1001ugnot
 expect_presale_failure 'invalid presale quote' a "$grow" BuyPresale -args 10 -args 999 -send 999ugnot
 query "$grow.SaleGrant(\"public_presale\",\"$a\")" | grep -F 'missing'
 query "$grow.PresaleState()" | grep -F "v1|100|100|$closes|0"
 native_before="$(query "$grow.PresaleNativeBalance()")"
 call a "$grow" BuyPresale -args 10 -args 1000 -send 1000ugnot
 query "$grow.SaleGrant(\"public_presale\",\"$a\")" | grep -F 'v1|10000000|0|0'
 query "$grow.PresaleState()" | grep -F "v1|100|100|$closes|1000"
 query "$grow.BalanceOf(\"$a\")" | grep -F '(0 int64)'
 expect_presale_failure 'sale grant already registered' a "$grow" BuyPresale -args 10 -args 1000 -send 1000ugnot
 expect_presale_failure 'nothing releasable' a "$grow" ClaimSale -args public_presale
 query "$grow.PresaleNativeBalance()" | grep -F "(1000 int64)"
 expect_presale_failure 'presale still open' a "$grow" VotePresale -args true
 expect_presale_failure 'presale vote denied' b "$grow" VotePresale -args false
 if [[ "$mode" == presale-refund || "$mode" == presale-cancel ]]; then
  # Two independent buyers: cancellation must preserve individual entitlements.
  call d "$grow" BuyPresale -args 7 -args 700 -send 700ugnot
  query "$grow.SaleGrant(\"public_presale\",\"$d\")" | grep -F 'v1|7000000|0|0'
  query "$grow.PresaleNativeBalance()" | grep -F '(1700 int64)'
  query "$grow.PresaleRefundable(\"$d\")" | grep -F '(0 int64)'
  # Without a quorum by TGE, cancellation is automatic and refunds are pull-only.
  call a "$grow" VotePresale -args false
  query "$grow.PresaleDecision()" | grep -F '(0 int)'
  expect_presale_failure 'presale vote denied' a "$grow" VotePresale -args false
  if [[ "$mode" == presale-cancel ]]; then
   # Explicit quorum cancels while the purchase window is still open.
   query "$grow.PresaleRefundable(\"$a\")" | grep -F '(0 int64)'
   call c "$grow" VotePresale -args false
   query "$grow.PresaleDecision()" | grep -F '(2 int)'
   query "$grow.PresaleQuote(1)" | grep -F '(0 int64)'
   expect_presale_failure 'invalid presale quote' e "$grow" BuyPresale -args 1 -args 100 -send 100ugnot
   expect_presale_failure 'presale vote denied' d "$grow" VotePresale -args true
   query "$grow.PresaleRefundable(\"$a\")" | grep -F '(1000 int64)'
  else
   call b "$grow" LocalCIAdvanceSeason -args 1
  fi
  query "$grow.PresaleDecision()" | grep -F '(2 int)'
  expect_presale_failure 'nothing releasable' a "$grow" ReleasePresaleProceeds
  expect_presale_failure 'nothing releasable' a "$grow" ClaimSale -args public_presale
  expect_presale_failure 'nothing refundable' c "$grow" RefundPresale
  query "$grow.PresaleRefundable(\"$a\")" | grep -F '(1000 int64)'
  call a "$grow" RefundPresale
  query "$grow.PresaleRefunded()" | grep -F '(1000 int64)'
  query "$grow.PresaleNativeBalance()" | grep -F '(700 int64)'
  query "$grow.PresaleRefundable(\"$a\")" | grep -F '(0 int64)'
  query "$grow.PresaleRefundable(\"$d\")" | grep -F '(700 int64)'
  expect_presale_failure 'nothing refundable' a "$grow" RefundPresale
  expect_presale_failure 'nothing releasable' d "$grow" ClaimSale -args public_presale
  call d "$grow" RefundPresale
  query "$grow.PresaleRefunded()" | grep -F '(1700 int64)'
  [[ "$(query "$grow.PresaleNativeBalance()")" == "$native_before" ]]
  expect_presale_failure 'nothing refundable' d "$grow" RefundPresale
  query "$grow.PresaleRefundable(\"$d\")" | grep -F '(0 int64)'
  query "$grow.PresaleProceedsAvailable()" | grep -F '(0 int64)'
  query "$grow.BalanceOf(\"$a\")" | grep -F '(0 int64)'
  query "$grow.BalanceOf(\"$d\")" | grep -F '(0 int64)'
  query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
  if [[ "$mode" == presale-cancel ]]; then
   call b "$grow" LocalCIAdvanceSeason -args 1
   query "$grow.PresaleDecision()" | grep -F '(2 int)'
   expect_presale_failure 'nothing releasable' a "$grow" ClaimSale -args public_presale
   expect_presale_failure 'nothing releasable' a "$grow" ReleasePresaleProceeds
   echo "PASS: signed explicit quorum cancellation before TGE, independent refunds and terminal outcome"
  else
   echo "PASS: signed no-quorum cancellation, independent buyer refunds, native balance and replay denial"
   # A fresh disposable node isolates the second outcome from the first.
   cleanup
   trap - EXIT
   exec bash "$root/script/gno-conversion-local-smoke.sh" presale-cancel
  fi
  exit 0
 fi
 call b "$grow" LocalCIClosePresale
 # The disposable fixture intentionally changes the close timestamp.
 # Read the new exact state and assert that the close actually moved earlier.
 closed_state="$(query "$grow.PresaleState()")"
 closed_at="$(printf '%s\n' "$closed_state" | sed -nE 's/.*"v1\|100\|100\|([0-9]+)\|1000".*/\1/p')"
 [[ "$closed_at" =~ ^[0-9]+$ && "$closed_at" -lt "$closes" ]]
 call a "$grow" VotePresale -args true
 query "$grow.PresaleDecision()" | grep -F '(0 int)'
 expect_presale_failure 'presale vote denied' a "$grow" VotePresale -args true
 call c "$grow" VotePresale -args true
 query "$grow.PresaleDecision()" | grep -F '(1 int)'
 expect_presale_failure 'nothing releasable' a "$grow" ReleasePresaleProceeds
 expect_presale_failure 'nothing refundable' a "$grow" RefundPresale
 call b "$grow" LocalCIAdvanceSeason -args 1
 expect_presale_failure 'invalid presale quote' b "$grow" BuyPresale -args 10 -args 1000 -send 1000ugnot
 call a "$grow" ClaimSale -args public_presale
 query "$grow.BalanceOf(\"$a\")" | grep -F '(1000000 int64)'
 query "$grow.PresaleState()" | grep -F "v1|100|100|$closed_at|1000"
 query "$grow.PresaleNativeBalance()" | grep -F '(1000 int64)'
 query "$grow.PresaleRefunded()" | grep -F '(0 int64)'
 query "$grow.PresaleDecision()" | grep -F '(1 int)'
 # Unsolicited native deposits are not counted as sale proceeds.
 expect_presale_failure 'fixture requires exactly 17ugnot' a "$grow" LocalCIDonate -send 16ugnot
 query "$grow.PresaleNativeBalance()" | grep -F '(1000 int64)'
 call a "$grow" LocalCIDonate -send 17ugnot
 query "$grow.PresaleNativeBalance()" | grep -F '(1017 int64)'
 query "$grow.PresaleProceedsAvailable()" | grep -F '(1000 int64)'
 before_recipient="$(query "$grow.LocalCINativeBalance(\"$e\")" | sed -nE 's/.*\(([0-9]+) int64\).*/\1/p')"
 [[ "$before_recipient" =~ ^[0-9]+$ ]]
 call a "$grow" ReleasePresaleProceeds
 query "$grow.LocalCINativeBalance(\"$e\")" | grep -F "($((before_recipient+1000)) int64)"
 query "$grow.PresaleNativeBalance()" | grep -F '(17 int64)'
 query "$grow.PresaleCustodyState()" | grep -F "v1|$e|true|604800|1000|0"
 expect_presale_failure 'nothing releasable' b "$grow" ReleasePresaleProceeds
 query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
 echo "PASS: signed paid presale, exact payment, duplicate rollback and TGE vesting (local funds only)"
 exit 0
fi
if [[ "$mode" == controller ]]; then
 # The local controller is b; a remains an unprivileged player.
 expect_controller_denied a "$grow" Initialize
 call b "$grow" Initialize
 query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'

 expect_controller_denied a "$grow" RegisterGROW
 call b "$grow" RegisterGROW
 query "$grow.RegistryKey()" | grep -F "$grow.GROW"
 registry="gno.land/r/nt/grc20reg/v0"
 query "$registry.Get(\"$grow.GROW\").TotalSupply()" | grep -F '(100000000000000 int64)'
 if call b "$grow" RegisterGROW; then echo "Duplicate registry registration"; exit 1; fi
 query "$grow.VaultSurplus()" | grep -F '(0 int64)'

 expect_controller_denied a "$grow" ConfigureAllocation -args developer -args "$a"
 call b "$grow" ConfigureAllocation -args developer -args "$b"
 query "$grow.Allocation(\"developer\")" | grep -F "|true|$b|0|0"
 launch="$(( $(date +%s) + 3600 ))"
 expect_controller_denied a "$grow" SetLaunch -args "$launch"
 call b "$grow" SetLaunch -args "$launch"
 query "$grow.LaunchAt()" | grep -F "($launch int64)"
 expect_controller_denied a "$grow" RegisterSaleGrant -args public_presale -args "$a" -args 10000000
 call b "$grow" RegisterSaleGrant -args public_presale -args "$a" -args 10000000
 query "$grow.SaleGrant(\"public_presale\",\"$a\")" | grep -F 'v1|10000000|0|0'
 call b "$grow" LocalCIAdvanceSeason -args 1
 call a "$grow" ClaimSale -args public_presale
 query "$grow.BalanceOf(\"$a\")" | grep -F '(1000000 int64)'
 expect_controller_denied a "$grow" OpenConversion -args 1 -args 2000000 -args 1000
 call b "$grow" OpenConversion -args 1 -args 2000000 -args 1000
 expect_controller_denied a "$grow" RegisterConversion -args 1 -args "$a" -args 1000
 call b "$grow" RegisterConversion -args 1 -args "$a" -args 1000
 query "$grow.ConversionQuote(1,\"$a\")" | grep -F 'v1|1000|1000000|false'
 expect_controller_denied a "$grow" RegisterReward -args 1 -args "$a" -args 1000000
 call b "$grow" RegisterReward -args 1 -args "$a" -args 1000000
 call a "$grow" ClaimReward -args 1
 query "$grow.RewardGrant(1,\"$a\")" | grep -F 'v1|1000000|true'
 query "$grow.BalanceOf(\"$a\")" | grep -F '(2000000 int64)'
 # Registry helpers debit the calling realm, never the transaction signer.
 # These endpoints are generated solely in the temporary World fixture.
 call a "$realm" LocalCIRecordActor
 actor="$(query "$realm.LocalCIRegistryActor()" | grep -oE 'g1[0-9a-z]{38}' | head -n 1)"
 vault_addr="$(query "$grow.Vault()" | grep -oE 'g1[0-9a-z]{38}' | head -n 1)"
 [[ "$actor" == g1* && "$vault_addr" == g1* && "$actor" != "$vault_addr" && "$actor" != "$a" ]]
 deny_registry(){
  if call "$@" >"$work/rejected-registry.log" 2>&1; then
   echo "Unexpected registry success: $3" >&2; exit 1
  fi
 }
 deny_registry a "$realm" LocalCIRegistryPull -args "$a" -args "$b" -args 100
 call a "$grow" Approve -args "$b" -args 100
 deny_registry b "$realm" LocalCIRegistryPull -args "$a" -args "$b" -args 100
 call a "$grow" Approve -args "$actor" -args 1000
 deny_registry a "$realm" LocalCIRegistryPull -args "$a" -args "$actor" -args 1001
 query "$grow.Allowance(\"$a\",\"$actor\")" | grep -F '(1000 int64)'
 call a "$realm" LocalCIRegistryPull -args "$a" -args "$actor" -args 600
 query "$grow.Allowance(\"$a\",\"$actor\")" | grep -F '(400 int64)'
 query "$grow.BalanceOf(\"$actor\")" | grep -F '(600 int64)'
 call a "$grow" Approve -args "$actor" -args 0
 deny_registry a "$realm" LocalCIRegistryPull -args "$a" -args "$actor" -args 1
 deny_registry a "$realm" LocalCIRegistryPull -args "$vault_addr" -args "$a" -args 1
 deny_registry a "$realm" LocalCIRegistrySend -args "$a" -args 601
 call a "$realm" LocalCIRegistrySend -args "$vault_addr" -args 600
 query "$grow.BalanceOf(\"$actor\")" | grep -F '(0 int64)'
 query "$grow.BalanceOf(\"$a\")" | grep -F '(1999400 int64)'
 query "$grow.Allowance(\"$vault_addr\",\"$actor\")" | grep -F '(0 int64)'
 query "$grow.VaultSurplus()" | grep -F '(600 int64)'
 query "$grow.PremiumRevenue()" | grep -F '(0 int64)'
 query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
 echo "PASS: registry realm allowance isolation, revocation, vault protection and locked surplus"
 call b "$grow" LocalCIAdvanceSeason -args 2
 root_hash="$(printf '%s' "growhaven:grow:reward:v1:$grow|leaf|2|$a|1000000" | sha256sum | cut -d ' ' -f 1)"
 expect_controller_denied a "$grow" CommitRewardRoot -args 2 -args "$root_hash" -args 1000000
 call b "$grow" CommitRewardRoot -args 2 -args "$root_hash" -args 1000000
 query "$grow.RewardRoot(2)" | grep -F "v1|$root_hash|1000000"
 query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
 # Reserve custody must be accepted by the nominated wallet, not controller.
 expect_controller_denied a "$grow" ProposeReserve -args liquidity -args "$a"
 call b "$grow" ProposeReserve -args liquidity -args "$a"
 query "$grow.ReserveState(\"liquidity\")" | grep -F "v1|10000000000000|24|$a||0|0|0"
 expect_reserve_failure(){
  local reason="$1" output
  shift
  if output="$(call "$@" 2>&1)"; then
   echo "Unexpected reserve success: $3" >&2; exit 1
  fi
  if ! grep -Fq "$reason" <<<"$output"; then
   printf 'Unexpected reserve rejection: %s\n' "$output" >&2; exit 1
  fi
 }
 expect_reserve_failure 'reserve acceptance denied' b "$grow" AcceptReserve -args liquidity
 call a "$grow" AcceptReserve -args liquidity
 query "$grow.ReserveState(\"liquidity\")" | grep -F "v1|10000000000000|24||$a|"
 expect_reserve_failure 'reserve already accepted' b "$grow" ProposeReserve -args liquidity -args "$a"
 expect_reserve_failure 'nothing releasable' a "$grow" ReleaseReserve -args liquidity
 expect_reserve_failure 'nothing releasable' a "$grow" Release -args liquidity
 expect_controller_denied a "$grow" ProposeReserve -args treasury -args "$a"
 call b "$grow" ProposeReserve -args treasury -args "$a"
 call a "$grow" AcceptReserve -args treasury
 query "$grow.ReserveState(\"treasury\")" | grep -F "v1|5000000000000|36||$a|"
 expect_reserve_failure 'nothing releasable' b "$grow" ReleaseReserve -args treasury
 query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
 echo "PASS: signed reserve custody, recipient acceptance and early release denial"
 echo "PASS: all eight signed controller operations on disposable controller-substituted copy"
 exit 0
fi
expect_controller_denied a "$grow" Initialize
expect_controller_denied b "$grow" ConfigureAllocation -args developer -args "$b"
expect_controller_denied a "$grow" SetLaunch -args 2000000000
expect_controller_denied b "$grow" RegisterSaleGrant -args public_presale -args "$b" -args 1000000
expect_controller_denied a "$grow" RegisterReward -args 1 -args "$a" -args 1000000
expect_controller_denied b "$grow" CommitRewardRoot -args 1 -args "$(printf '%064d' 0)" -args 1000000
expect_controller_denied a "$grow" OpenConversion -args 1 -args 1000000 -args 1000
expect_controller_denied b "$grow" RegisterConversion -args 1 -args "$b" -args 1000
query "$grow.TotalSupply()" | grep -F '(0 int64)'
query "$grow.LaunchAt()" | grep -F '(0 int64)'
echo "PASS: signed non-controller rejection for all eight privileged GROW entrypoints"
call a "$realm" Claim
call b "$realm" Claim
call a "$realm" LocalCISetup -args 1980
call b "$realm" LocalCISetup -args 0
call a "$grow" LocalCISetup -args "$a" -args "$b"
query "$realm.CoinSupply()" | grep -F 'v1|2020|0|2020'
query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
if call a "$grow" SettleConversion -args 1 -args "$a" -args 1000 -args 1000000; then echo "Direct settlement bypass"; exit 1; fi
if call b "$realm" ConvertCoin -args 1 -args 1000 -args 1000000; then echo "Insufficient Coin bypass"; exit 1; fi
if call a "$realm" ConvertCoin -args 1 -args 1000 -args 2000000; then echo "Quote mismatch bypass"; exit 1; fi
query "$realm.CoinSupply()" | grep -F 'v1|2020|0|2020'
query "$realm.CoinConversionState(\"$a\")" | grep -F 'v1|0|0'
query "$grow.BalanceOf(\"$a\")" | grep -F '(0 int64)'
call a "$realm" ConvertCoin -args 1 -args 1000 -args 1000000
query "$realm.CoinSupply()" | grep -F 'v1|2020|1000|1020'
query "$realm.CoinConversionState(\"$a\")" | grep -F 'v1|1000|1000'
query "$grow.BalanceOf(\"$a\")" | grep -F '(1000000 int64)'
query "$grow.ConversionQuote(1,\"$a\")" | grep -F 'v1|1000|1000000|true'
query "$realm.RewardTreasury()" | grep -F 'v1|1000|0,0,0|0,0,0'
if call a "$realm" ConvertCoin -args 1 -args 1000 -args 1000000; then echo "Replay bypass"; exit 1; fi
query "$realm.CoinSupply()" | grep -F 'v1|2020|1000|1020'
query "$realm.BusinessCashFlow(\"$a\")" | grep -F '|1000,1000,0'
query "$grow.BalanceOf(\"$a\")" | grep -F '(1000000 int64)'
query "$grow.TotalSupply()" | grep -F '(100000000000000 int64)'
echo "PASS: signed local conversion, failed quote rollback, replay rollback and supply conservation (fixture-funded accounts only)"
