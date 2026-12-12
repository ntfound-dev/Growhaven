#!/usr/bin/env bash
# V0.1.4 direct onboarding; disposable localhost only.
set -euo pipefail
root="$(cd "$(dirname "$0")/../../../.." && pwd)"
[[ "${CI:-}" == true && -n "${RUNNER_TEMP:-}" && "${GNOROOT:-}" == "$RUNNER_TEMP/gno-source" ]] || exit 1

work="$(mktemp -d)"
home="$work/keys"
rpc=http://127.0.0.1:26669
# The RPC is hard-coded localhost; matching the Onyx chain ID exercises the
# actual production checkout chain guard without any public-network transaction.
chain=onyx-1
prefix=gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v
case "${1:-v015}" in
 v015) world_name=growhaven_v0_1_5; market_name=growhaven_market_v0_1_5; builder=prepare-v015-release.py ;;
 economy) world_name=growhaven_v0_1_5_5; market_name=growhaven_market_v0_1_5_5; builder=prepare-economy-release.py ;;
 *) echo "Unknown local candidate" >&2; exit 1 ;;
esac
world="$prefix/$world_name"
market="$prefix/$market_name"
grow="$prefix/grow"
report="$RUNNER_TEMP/v015-onboarding"
mkdir -p "$report" "$home"
node_pid=""
cleanup(){ if [[ -n "$node_pid" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -rf "$work"; }
trap cleanup EXIT
bash "$root/tools/release/prepare/stage-grow-dependency.sh" "$work"
python3 "$root/tools/release/prepare/$builder" "$work/candidate"
cp "$work/candidate/manifest.json" "$report/manifest.json"
candidate="$work/candidate/$world_name"
# Disposable-only delivery test fixture, written AFTER manifest creation.
# Never included in public release package. Paid tests use a disposable GROW balance.
printf 'package %s\n' "$world_name" >"$candidate/local_cosmetic_fixture.gno"
cat >>"$candidate/local_cosmetic_fixture.gno" <<'GNO'
import "strconv"
func LocalTestCosmeticDelivery(cur realm,pack string){mintCosmeticPack(cur,profileActor(cur),pack)}
func LocalTestPaidCosmetic(cur realm,treasury address,pack string,version int,amount int64){settleCosmeticPack(cur,treasury,pack,version,amount)}
func LocalTestPaidFarmer(cur realm,treasury address,pack string,version int,amount int64){settleFarmerPack(cur,treasury,pack,version,amount)}
func LocalTestPaidProductive(cur realm,treasury address,pack string,version int,amount int64){settleProductivePack(cur,treasury,pack,version,amount)}
func LocalTestProductiveRollback(cur realm,treasury address,pack string,version int,amount int64){settleProductivePack(cur,treasury,pack,version,amount);panic("local productive rollback probe")}
// Only the disposable test realm may expand warehouse capacity without Coin.
// All purchase assertions below use the actual production preflight/mint path.
// Only disposable local fixture; deliberately fund enough Coin to exercise
// the old 80-Coin second-business gate without waiting for gameplay income.
func LocalTestRoleFund(cur realm){f:=requireFarm(profileActor(cur));f.coins+=200;issueCoin(200)}
func LocalTestRoleState(owner address)string{
 f:=requireFarm(owner)
 return f.profession+"|"+f.secondary+"|"+strconv.Itoa(f.coins)+"|"+strconv.FormatInt(f.secondaryChanged,10)
}
func LocalTestPackWarehouse(cur realm){requireFarm(profileActor(cur)).warehouse=maxWarehouse}
func localPackAssetCount(owner address,kind string)int{
 f:=requireFarm(owner);n:=0
 if kind=="land"||kind=="Chef"||kind=="Craftsman"{
  base,limit:=propertyBounds(kind)
  for i:=0;i<limit-base;i++{slot:=propertySlot(f,kind,i);if slot!=nil&&*slot!=0&&propertyOwner(*slot)==owner&&propertyKinds.get(*slot)==kind{n++}}
  return n
 }
 if kind=="fence"{for _,id:=range f.v013.fenceNFTs{if id!=0&&propertyOwner(id)==owner&&propertyKinds.get(id)==kind{n++}};return n}
 k:=ranchExpansionIndex(kind)
 if k>=0{for _,id:=range f.ranchExpansion[k]{if id!=0&&propertyOwner(id)==owner&&propertyKinds.get(id)==kind{n++}};return n}
 if kind=="beehive"{for _,id:=range f.hiveIDs{if id!=0&&propertyOwner(id)==owner&&propertyKinds.get(id)==kind{n++}};return n}
 if ranchClass(kind)>=0{for _,id:=range f.animalIDs{if id!=0&&assetOwner(id)==owner{h:=hens.get(id);if h!=nil&&assetKind(h)==kind{n++}}};return n}
 i:=farmToolIndex(kind)
 if i>=0{ id:=f.farmToolIDs[i];if id!=0&&toolOwner(id)==owner{r:=farmToolRecords.get(id);if r!=nil&&r.kind==kind{return 1}};return 0}
 panic("unrecognized pack test asset")
}
func LocalTestPackState(owner address,pack string)string{
 f:=requireFarm(owner);p:=growPackFind(pack)
 out:=strconv.Itoa(f.coins)
 for _,item:=range p.nfts{out+="|"+strconv.Itoa(localPackAssetCount(owner,item.kind))}
 for _,item:=range p.stock{v:=stock(f,item.kind);out+="|"+strconv.Itoa(*v)}
 return out
}
func LocalTestFarmerRollback(cur realm,treasury address,pack string,version int,amount int64){settleFarmerPack(cur,treasury,pack,version,amount);panic("local Farmer rollback probe")}
func LocalTestFarmerState(owner address)string{
 f:=requireFarm(owner)
 return strconv.Itoa(landSize(f))+"|"+strconv.Itoa(f.seeds)+"|"+strconv.Itoa(f.cornSeeds)+"|"+strconv.Itoa(f.fertilizer)+"|"+strconv.Itoa(f.coins)
}

func LocalTestPaidRollback(cur realm,treasury address,pack string,version int,amount int64){settleCosmeticPack(cur,treasury,pack,version,amount);panic("local paid rollback probe")}
var localTestPackActor address
func LocalTestSetPackActor(cur realm){localTestPackActor=cur.Address()}
func LocalTestPackActor()address{return localTestPackActor}
GNO
if [[ "${1:-v015}" == economy ]]; then
 printf 'package %s\n' "$world_name" >"$candidate/local_economy_fixture.gno"
 cat >>"$candidate/local_economy_fixture.gno" <<'GNO'
// Disposable signed assertion; synthetic farm is never registered. Restore
// global counters so the remaining integration suite retains its own baseline.
// Disposable read-only model parameters are taken from the exact candidate.
// The neutral wood trip includes neither tools, vehicles nor low needs.
func LocalEconomyLimits()string{
 return economyQuoteFields([]int{npcBuyLimit,farmerNPCSellLimit,npcSellLimit,npcDailyCoinLimit})
}
func LocalEconomyDurations(item string)string{
 if item=="bread"{return economyQuoteFields([]int{int(recipeFor(item).duration)})}
 if item=="wood"{return economyQuoteFields([]int{int(woodTripDuration(&farm{energy:100,satiety:100,hydration:100}))})}
 return "invalid"
}
func LocalTestNPCEconomy(cur realm){
 oldIssued,oldDay,oldPaid:=issuedCoin,cafeBudgetDay,cafeBudgetPaid
 defer func(){issuedCoin=oldIssued;cafeBudgetDay=oldDay;cafeBudgetPaid=oldPaid}()
 cafeBudgetDay=0;cafeBudgetPaid=0
 f:=&farm{profession:"Chef",breakfast:6,bread:3,parts:2}
 f.cafe.open=true;f.cafe.prices[cafeItemIndex("bread")]=25
 if npcPrice("eggs",true)!=11||npcPrice("eggs",false)!=9||npcPrice("milk",true)!=15||npcPrice("milk",false)!=13{panic("candidate price schedule")}
 for _,item:=range []string{"eggs","milk","wheat","corn","vegetables","pumpkin"}{
  if npcPrice(item,true)<=npcPrice(item,false){panic("NPC round trip spread: "+item)}
 }
 if npcPrice("bread",false)<=2*npcPrice("wheat",true)||npcPrice("breakfast",false)<=npcPrice("wheat",true)+npcPrice("eggs",true)+npcPrice("milk",true)||npcPrice("soup",false)<=2*npcPrice("vegetables",true)+npcPrice("milk",true){panic("negative basic recipe input margin")}
 if sellProduce(f,"breakfast",6,100)!="NPC daily Coin budget exceeded"||f.breakfast!=6||f.coins!=0||issuedCoin!=oldIssued{panic("oversize sale must be atomic")}
 if sellProduce(f,"breakfast",5,100)!=""||npcCoinRemaining(f,100)!=25{panic("commodity budget")}
 if serveCafeNPC(f,"bread",25,100)!=""||f.coins!=240||npcCoinRemaining(f,100)!=0||issuedCoin!=oldIssued+240{panic("shared Cafe budget and exact daily cap")}
 if sellProduce(f,"parts",1,102)!="NPC daily Coin budget exceeded"||serveCafeNPC(f,"bread",25,220)==""||f.parts!=2||f.bread!=2||issuedCoin!=oldIssued+240{panic("cross-channel budget bypass")}
 if npcCoinRemaining(f,86400)!=240||sellProduce(f,"parts",1,86400)!=""||npcCoinRemaining(f,86400)!=231{panic("UTC budget reset")}
 // Check the reverse channel order as well: Cafe payment consumes the
 // allowance before a commodity sale, and a rejected sale changes nothing.
 g:=&farm{profession:"Chef",breakfast:6,bread:2,parts:1}
 g.cafe.open=true;g.cafe.prices[cafeItemIndex("bread")]=25
 if serveCafeNPC(g,"bread",25,86400)!=""||npcCoinRemaining(g,86400)!=215{panic("Cafe first budget")}
 if sellProduce(g,"breakfast",6,86401)!="NPC daily Coin budget exceeded"||g.breakfast!=6||g.coins!=25{panic("Cafe first rejection")}
 if sellProduce(g,"breakfast",5,86401)!=""||g.coins!=240||npcCoinRemaining(g,86401)!=0{panic("Cafe first exact cap")}
 // All 24 canonical dishes: known reference costs must have a positive
 // ingredient margin at the NPC ceiling. Unknown market-only inputs stay
 // explicit, never free. Existing daily and global caps remain unchanged.
 known,unknown:=0,0
 for _,item:=range cafeItems{
  cost,ok:=cafeReferenceCost(item)
  ceiling:=cafeNPCPriceCap(item)
  if ceiling<=0||ceiling>cafeMaxMenuPrice{panic("invalid Cafe ceiling: "+item)}
  if ok{known++;if ceiling<=cost{panic("negative Cafe ingredient margin: "+item)}}else{unknown++}
 }
 if known!=21||unknown!=3{panic("Cafe reference coverage")}
 if CafeEconomyQuote("pizza")!="v1|39|47"||CafeEconomyQuote("sandwich")!="v1|43|52"||CafeEconomyQuote("honeyDrink")!="v1|-1|8"||CafeEconomyQuote("water")!="invalid"{panic("Cafe quote parity")}
 if NPCEconomyExposure()!="v1|43|240|240|0"{panic("NPC exposure must reflect the new cap")}
 if FarmerEconomyQuote("wheat")!="v1|4|6|2|45"||FarmerEconomyQuote("pumpkin")!="v1|8|11|2|80"||FarmerEconomyQuote("fiber")!="v1|6|-1|3|140"||FarmerEconomyQuote("fiberSeed")!="invalid"{panic("Farmer quote parity")}
 if RancherEconomyQuote("hen","corn")!="v1|1|9|9|2|120"||RancherEconomyQuote("hen","wheat")!="v1|2|16|9|2|120"||RancherEconomyQuote("hen","poultryFeed")!="v1|1|9|9|2|120"||RancherEconomyQuote("cow","corn")!="v1|2|18|13|2|120"||RancherEconomyQuote("cow","grass")!="v1|2|-1|13|2|120"||RancherEconomyQuote("cow","wheat")!="invalid"{panic("Rancher quote parity")}
 // Direct reference margin must remain positive for the selected healthy
 // livestock and basic workshop routes, without inventing market prices.
 for _,feed:=range []string{"corn","wheat","poultryFeed"}{
  quantity,_:=livestockFeedTerms("hen",feed)
  unitCost,ok:=ranchReferenceFeedCost(feed)
  if !ok||2*npcPrice("eggs",false)<=quantity*unitCost{panic("hen feed margin: "+feed)}
 }
 quantity,_:=livestockFeedTerms("cow","corn")
 if 2*npcPrice("milk",false)<=quantity*npcPrice("corn",true){panic("cow feed margin")}
 for _,item:=range []string{"tool","fence","parts","furniture"}{
  r:=recipeFor(item)
  if npcPrice(item,false)<=r.wood*npcPrice("wood",false)+r.parts*npcPrice("parts",false){panic("workshop material margin: "+item)}
 }
 if CraftsmanEconomyQuote("parts")!="v1|2|9|1|60"||CraftsmanEconomyQuote("furniture")!="v1|12|22|1|60"||CraftsmanEconomyQuote("ironIngot")!="v1|11|-1|1|90"||CraftsmanEconomyQuote("cloth")!="v1|-1|-1|1|60"||CraftsmanEconomyQuote("bread")!="invalid"{panic("Craftsman quote parity")}
}
GNO
fi
# Exact dependency was checked by stage-grow-dependency.sh before adding this
# local-only funding hook. It is not part of any public source or manifest.
cat >>"$work/grow/token.gno" <<'GNO'
func LocalCIPackFund(cur realm,owner address){
 initialize(cur)
 if !owner.IsValid()||owner==vault{panic("invalid fixture owner")}
 check(ledger.Transfer(vault,owner,50000000))
}
func LocalCIPackTopUp(cur realm,owner address,amount int64){
 if token==nil||!owner.IsValid()||owner==vault||amount<=0||amount>60000000{panic("invalid local pack topup")}
 check(ledger.Transfer(vault,owner,amount))
}
GNO
node_dir="$work/candidate/$market_name"
for key in a b c d e f g h i j k l m; do
 printf 'local-ci-only-password\nlocal-ci-only-password\n' | gnokey -home "$home" -insecure-password-stdin add "$key" >/dev/null 2>&1
done
address(){ gnokey -home "$home" list 2>&1 | awk -v key="$1" '$2==key {for(i=1;i<=NF;i++)if($i=="addr:")print $(i+1)}'; }
a="$(address a)"; b="$(address b)"; c="$(address c)"; d="$(address d)"; e="$(address e)"
for key in f g h i j k l m; do printf -v "$key" "%s" "$(address "$key")"; done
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


# Isolated synthetic-state assertions exercise candidate pricing, shared NPC
# budget, no partial mutation, and UTC rollover in the real Gno VM.
if [[ "${1:-v015}" == economy ]]; then
 tx a "$world" LocalTestNPCEconomy
 same "$world.FarmCount()" '(0 int)'
 same "$world.NPCQuote(\"bread\")" 'v1|0|25'
 echo "PASS candidate NPC prices, shared daily Coin limit and reset"
 # Collect exact read-only quote strings from the disposable VM.
 quote(){
  local value
  value="$(query "$world.$2" | grep -oE 'v1(\|-?[0-9]+)+' )"
  [[ "$value" == v1\|* && "$value" != *

# No state fixtures for player onboarding. Signed calls on disposable localhost only.
deny 'create character first' e "$world" StartProfession -args Farmer
tx a "$world" CreateCharacter -args V015Farmer -args male -args 1
tx b "$world" CreateCharacter -args V015Rancher -args female -args 1
tx c "$world" CreateCharacter -args V015Chef -args male -args 1
tx d "$world" CreateCharacterWithReferral -args V015Crafter -args female -args 1 -args GH-1
# Registration and identity NFT are atomic, including referral registration.
same "$world.CharacterCount()" '(4 int)'
same "$world.CharacterNFTSymbol()" 'GH_CHAR'
for pair in a:1 b:2 c:3 d:4; do
 key="${pair%:*}"; id="${pair#*:}"; owner="${!key}"
 same "$world.CharacterNFTID(\"$owner\")" "($id int)"
 same "$world.CharacterNFTBalanceOf(\"$owner\")" '(1 int)'
 same "$world.CharacterNFTOwnerOf(\"$id\")" "$owner"
done
same "$world.CharacterNFTMetadataJSON(\"1\")" 'data:image/webp;base64,'
same "$world.CharacterNFTMetadataJSON(\"2\")" 'data:image/webp;base64,'
same "$world.CharacterNFTID(\"$e\")" '(0 int)'
deny 'character already created' a "$world" CreateCharacter -args Again -args female -args 1
deny 'username unavailable' e "$world" CreateCharacter -args V015Farmer -args male -args 1
deny 'invalid character appearance' e "$world" CreateCharacter -args V015Extra -args female -args 2
same "$world.CharacterCount()" '(4 int)'
same "$world.CharacterNFTID(\"$e\")" '(0 int)'
deny 'invalid profession' a "$world" StartProfession -args Invalid
same "$world.FarmCount()" '(0 int)'
same "$world.ProfessionStartState(\"$a\")" 'v1|AVAILABLE||false'
tx a "$world" StartProfession -args Farmer
tx b "$world" StartProfession -args Rancher
tx c "$world" StartProfession -args Chef
tx d "$world" StartProfession -args Craftsman
same "$world.FarmCount()" '(4 int)'
for pair in "a:Farmer" "b:Rancher" "c:Chef" "d:Craftsman"; do
 key="${pair%:*}"; role="${pair#*:}"; owner="${!key}"
 same "$world.StarterPackState(\"$owner\")" "v1|CLAIMED|$role"
 same "$world.ProfessionStartState(\"$owner\")" "v1|CLAIMED|$role|true"
 same "$world.TutorialState(\"$owner\")" 'v1|false|false|false'
 same "$world.ProfessionTaskState(\"$owner\")" "v1|$role|false|false|false"
 deny 'profession already selected' "$key" "$world" StartProfession -args Farmer
 deny 'starter already claimed' "$key" "$world" ClaimProfessionStarter
done
same "$world.PropertyOwnerOf(\"1\")" "$a"
same "$world.PropertyOwnerOf(\"2\")" "$b"
same "$world.PropertyOwnerOf(\"3\")" "$c"
same "$world.PropertyOwnerOf(\"4\")" "$d"
# Read actual TokenURI from signed registrations and property claims; decode and validate artwork.
for id in 1 2 3 4; do
 query "$world.PropertyTokenURI(\"$id\")" >"$report/property-$id.txt"
done
for id in 1 2; do
 query "$world.CharacterNFTTokenURI(\"$id\")" >"$report/character-$id.txt"
done
python3 - "$report" <<'PY'
import base64,json,re,sys,xml.etree.ElementTree as ET
from pathlib import Path
root=Path(sys.argv[1])
def metadata(name):
    raw=(root/(name+".txt")).read_text()
    m=re.search(r'data:application/json;base64,([A-Za-z0-9+/=]+)',raw)
    assert m, raw
    return json.loads(base64.b64decode(m[1],validate=True))
images=set()
for i,kind,units in [(1,"starterLand",1),(2,"starterRanch",3),(3,"starterCafe",3),(4,"starterWorkshop",3)]:
    m=metadata("property-"+str(i))
    attrs={x["trait_type"]:x["value"] for x in m["attributes"]}
    assert attrs["Kind"]==kind and attrs["Capacity units"]==units and attrs["Transferable"] is False
    prefix,encoded=m["image"].split(",",1)
    assert prefix=="data:image/svg+xml;base64"
    svg=base64.b64decode(encoded,validate=True)
    assert ET.fromstring(svg).tag.endswith("svg")
    assert svg not in images
    images.add(svg)
    (root/(kind+".svg")).write_bytes(svg)
portraits=set()
for i,gender in [(1,"male"),(2,"female")]:
    m=metadata("character-"+str(i))
    assert m["properties"]["gender"]==gender and m["properties"]["collection"]=="GH_CHAR"
    prefix,encoded=m["image"].split(",",1)
    assert prefix=="data:image/webp;base64"
    data=base64.b64decode(encoded,validate=True)
    assert data[:4]==b"RIFF" and data[8:12]==b"WEBP" and data not in portraits
    portraits.add(data)
    (root/(gender+".webp")).write_bytes(data)
print("PASS embedded distinct property and character metadata artwork")
PY
# Chef purchases actual eggs from Rancher. Open and accepted orders do not count.
# Rancher must acquire an egg via ordinary production or NPC first.
tx b "$world" BuySupply -args eggs -args 1
tx c "$world" CreateOrder -args eggs -args 1 -args 5 -args 600
same "$world.ProfessionTaskState(\"$c\")" 'v1|Chef|false|false|false'
tx b "$world" AcceptOrder -args 1
same "$world.ProfessionTaskState(\"$b\")" 'v1|Rancher|false|false|false'
tx b "$world" DeliverOrder -args 1
same "$world.ProfessionTaskState(\"$c\")" 'v1|Chef|false|true|false'
same "$world.ProfessionTaskState(\"$b\")" 'v1|Rancher|false|false|true'
deny 'delivery unavailable' b "$world" DeliverOrder -args 1
# All four professions lose needs through actual work; free recovery remains available.
for key in a b c d; do
 owner="${!key}"
 same "$world.Needs(\"$owner\")" 'v1|100,100,100'
 tx "$key" "$world" GatherWood
 same "$world.Needs(\"$owner\")" 'v1|97,99,98'
done
tx d "$world" Recover -args basicMeal
same "$world.Needs(\"$d\")" 'v1|97,100,98'
tx d "$world" Recover -args water
same "$world.Needs(\"$d\")" 'v1|97,100,100'
tx d "$world" Recover -args rest
same "$world.Needs(\"$d\")" 'v1|100,100,100'
# Real Chef production. No stock injection or artificial need mutation.
tx c "$world" StartRecipe -args 0 -args bread
tx c "$world" StartRecipe -args 1 -args mineralWater
tx c "$world" SetCafeMenu -args bread -args 4
tx c "$world" SetCafeMenu -args mineralWater -args 3
tx c "$world" SetCafeOpen -args true
sleep 46
tx c "$world" FinishMeal -args 0
tx c "$world" FinishMeal -args 1
same "$world.ProfessionTaskState(\"$c\")" 'v1|Chef|true|true|false'
deny 'cafe closed or stale price' a "$world" BuyCafeMeal -args "$c" -args bread -args 5
same "$world.Needs(\"$a\")" 'v1|97,99,98'
same "$world.ProfessionTaskState(\"$a\")" 'v1|Farmer|false|false|false'
tx a "$world" BuyCafeMeal -args "$c" -args bread -args 4
same "$world.Needs(\"$a\")" 'v1|97,99,98'
tx a "$world" EatFood -args bread
same "$world.Needs(\"$a\")" 'v1|97,100,98'
deny 'food unavailable' a "$world" EatFood -args bread
tx a "$world" DineAtCafe -args "$c" -args mineralWater -args 3
same "$world.Needs(\"$a\")" 'v1|97,100,100'
same "$world.ProfessionTaskState(\"$a\")" 'v1|Farmer|false|true|false'
same "$world.ProfessionTaskState(\"$c\")" 'v1|Chef|true|true|true'
# All figures derive from actual settled transactions: Chef earned 7, spent 5.
# Starter grant 20 is not operating income; Farmer spent 7 on food/drink.
same "$world.ProfessionEarnings(\"$c\")" 'v1|Chef|20|0|7|5|0|0|2|2|22|0'
same "$world.ProfessionEarnings(\"$a\")" 'v1|Farmer|20|0|0|7|0|0|-7|-7|13|0'
same "$world.ProfessionEarnings(\"$d\")" 'v1|Craftsman|20|0|0|0|0|0|0|0|20|0'
same "$world.ProfessionEarnings(\"$e\")" 'unclaimed'
echo "PASS actual Coin earnings, grant separation and net cash-flow"
# Exact quote parity with approved design; quote is never a purchase.
same "$world.GrowPackTerms(\"village-style\")" 'v1|AVAILABLE|village-style|cosmetic||Village Style|5000000|3|villageShirt,1;villageBottom,1;strawHat,1|'
same "$world.GrowPackTerms(\"adventurer\")" 'v1|AVAILABLE|adventurer|cosmetic||Adventurer|15000000|6|adventurerJacket,1;adventurerTrousers,1;adventurerBoots,1;adventurerHat,1;adventurerBackpack,1;adventurerGlasses,1|'
same "$world.GrowPackTerms(\"founder\")" 'v1|AVAILABLE|founder|cosmetic||Founder|30000000|9|founderJacket,1;founderBottom,1;founderBoots,1;founderHat,1;founderBackpack,1;founderGlasses,1;founderHair,1;founderBadge,1;founderCape,1|'
same "$world.GrowPackTerms(\"farmer-basic\")" 'v1|AVAILABLE|farmer-basic|productive|Farmer|Farmer Basic|15000000|2|land,2|seed,6;cornSeed,3;fertilizer,2'
same "$world.GrowPackTerms(\"farmer-plus\")" 'v1|AVAILABLE|farmer-plus|productive|Farmer|Farmer Plus|35000000|4|land,3;fence,1|seed,12;cornSeed,6;fertilizer,4'
same "$world.GrowPackTerms(\"farmer-pro\")" 'v1|AVAILABLE|farmer-pro|productive|Farmer|Farmer Pro|60000000|7|land,5;fence,2|seed,18;cornSeed,9;fertilizer,6'
same "$world.GrowPackTerms(\"rancher-basic\")" 'v1|AVAILABLE|rancher-basic|productive|Rancher|Rancher Basic|15000000|2|cow,1;hen,1|poultryFeed,4;cattleFeed,4;water,8'
same "$world.GrowPackTerms(\"rancher-plus\")" 'v1|AVAILABLE|rancher-plus|productive|Rancher|Rancher Plus|35000000|4|barnExpansion,1;coopExpansion,1;cow,1;hen,1|poultryFeed,8;cattleFeed,8;water,16'
same "$world.GrowPackTerms(\"rancher-pro\")" 'v1|AVAILABLE|rancher-pro|productive|Rancher|Rancher Pro|60000000|7|barnExpansion,1;coopExpansion,1;apiaryLand,1;beehive,1;beeColony,1;cow,1;hen,1|poultryFeed,12;cattleFeed,12;water,24;sugarSyrup,4;animalMedicine,2'
same "$world.GrowPackTerms(\"chef-basic\")" 'v1|AVAILABLE|chef-basic|productive|Chef|Chef Basic|15000000|2|Chef,1;blender,1|wheat,6;eggs,4;milk,4;vegetables,4'
same "$world.GrowPackTerms(\"chef-plus\")" 'v1|AVAILABLE|chef-plus|productive|Chef|Chef Plus|35000000|4|Chef,2;blender,1;coffeeMachine,1|wheat,12;eggs,8;milk,8;vegetables,8'
same "$world.GrowPackTerms(\"chef-pro\")" 'v1|AVAILABLE|chef-pro|productive|Chef|Chef Pro|60000000|5|Chef,3;blender,1;coffeeMachine,1|wheat,18;eggs,12;milk,12;vegetables,12'
same "$world.GrowPackTerms(\"craftsman-basic\")" 'v1|AVAILABLE|craftsman-basic|productive|Craftsman|Craftsman Basic|15000000|1|Craftsman,1|wood,12;stone,6;ironOre,6;cloth,4;parts,4'
same "$world.GrowPackTerms(\"craftsman-plus\")" 'v1|AVAILABLE|craftsman-plus|productive|Craftsman|Craftsman Plus|35000000|2|Craftsman,2|wood,24;stone,12;ironOre,12;cloth,8;parts,8'
same "$world.GrowPackTerms(\"craftsman-pro\")" 'v1|AVAILABLE|craftsman-pro|productive|Craftsman|Craftsman Pro|60000000|3|Craftsman,3|wood,36;stone,18;ironOre,18;cloth,12;parts,12'
same "$world.GrowPackTerms(\"unknown\")" 'invalid'
same "$world.GrowPackPreview(\"$e\",\"village-style\")" 'character required'
same "$world.GrowPackPreview(\"$a\",\"rancher-basic\")" 'matching free profession starter required'
same "$world.GrowPackPreview(\"$a\",\"village-style\")" 'eligible'
same "$world.GrowPackPreview(\"$d\",\"craftsman-pro\")" 'warehouse capacity'
same "$world.ProfessionEarnings(\"$c\")" 'v1|Chef|20|0|7|5|0|0|2|2|22|0'
echo "PASS fifteen exact GROW quotes, preview restrictions, no payment or mutation"
# Test actual private mint primitive through disposable local fixture only.
same "$world.CosmeticWardrobe(\"$a\")" 'v1|hair,0|head,0|top,0|bottom,0|feet,0|accessory,0'
tx a "$world" LocalTestCosmeticDelivery -args village-style
same "$world.CosmeticOwnerOf(\"1\")" "$a"
same "$world.CosmeticPortfolio(\"$a\")" 'v1|1,villageShirt,top,false|2,villageBottom,bottom,false|3,strawHat,head,false'
deny 'cosmetic pack already claimed' a "$world" LocalTestCosmeticDelivery -args village-style
deny 'cosmetic not owned' b "$world" CosmeticEquip -args 1
tx a "$world" CosmeticEquip -args 1
same "$world.CosmeticWardrobe(\"$a\")" 'v1|hair,0|head,0|top,1|bottom,0|feet,0|accessory,0'
deny 'unequip cosmetic first' a "$world" CosmeticTransfer -args "$b" -args 1
tx a "$world" CosmeticUnequip -args 2
tx a "$world" CosmeticTransfer -args "$b" -args 1
same "$world.CosmeticOwnerOf(\"1\")" "$b"
deny 'cosmetic not owned' a "$world" CosmeticEquip -args 1
tx b "$world" CosmeticEquip -args 1
tx b "$world" CosmeticRestoreDefault
same "$world.CosmeticWardrobe(\"$b\")" 'v1|hair,0|head,0|top,0|bottom,0|feet,0|accessory,0'
tx a "$world" LocalTestCosmeticDelivery -args founder
# Founder badge ID 11 (eighth NFT following the 3 Village items).
same "$world.CosmeticOwnerOf(\"11\")" "$a"
deny 'cosmetic transfer unavailable' a "$world" CosmeticTransfer -args "$b" -args 11
tx a "$world" CosmeticEquip -args 8
tx a "$world" CosmeticEquip -args 12
same "$world.CosmeticWardrobe(\"$a\")" 'v1|hair,0|head,0|top,0|bottom,0|feet,0|accessory,12'
tx a "$world" LocalTestCosmeticDelivery -args adventurer
for id in $(seq 1 18); do query "$world.CosmeticTokenURI(\"$id\")" >"$report/cosmetic-$id.txt"; done
python3 - "$report" <<'PY'
import base64,json,re,sys,xml.etree.ElementTree as ET
from pathlib import Path
root=Path(sys.argv[1]);images=set();kinds=set()
for i in range(1,19):
    raw=(root/("cosmetic-"+str(i)+".txt")).read_text()
    m=re.search(r'data:application/json;base64,([A-Za-z0-9+/=]+)',raw)
    assert m,raw
    obj=json.loads(base64.b64decode(m[1],validate=True));p=obj["properties"]
    assert p["collection"]=="GH_COS" and p["kind"] not in kinds
    assert p["transferable"]==(p["kind"]!="founderBadge")
    prefix,encoded=obj["image"].split(",",1)
    assert prefix=="data:image/svg+xml;base64"
    svg=base64.b64decode(encoded,validate=True)
    assert ET.fromstring(svg).tag.endswith("svg") and svg not in images
    images.add(svg);kinds.add(p["kind"])
    (root/(p["kind"]+".svg")).write_bytes(svg)
print("PASS eighteen distinct embedded cosmetic images")
PY
echo "PASS cosmetic ownership, slots, transfer, bound badge and pack replay"

# Actual signed GRC20 settlement on local-only funded token dependency.
tx b "$grow" LocalCIPackFund -args "$b"
tx b "$world" LocalTestSetPackActor
pack_actor="$(query "$world.LocalTestPackActor()" | grep -oE 'g1[0-9a-z]{38}' | head -n 1)"
[[ "$pack_actor" == g1* && "$pack_actor" != "$b" && "$pack_actor" != "$e" ]]
same "$world.GrowPackSales()" 'v1|0|0'
same "$grow.BalanceOf(\"$b\")" '(50000000 int64)'
same "$grow.BalanceOf(\"$e\")" '(0 int64)'
deny 'exact GROW allowance and balance required' b "$world" LocalTestPaidCosmetic -args "$e" -args village-style -args 1 -args 5000000
tx b "$grow" Approve -args "$pack_actor" -args 5000001
deny 'exact GROW allowance and balance required' b "$world" LocalTestPaidCosmetic -args "$e" -args village-style -args 1 -args 5000000
tx b "$grow" Approve -args "$pack_actor" -args 5000000
deny 'stale GROW pack quote' b "$world" LocalTestPaidCosmetic -args "$e" -args village-style -args 2 -args 5000000
deny 'stale GROW pack quote' b "$world" LocalTestPaidCosmetic -args "$e" -args village-style -args 1 -args 5000001
deny 'invalid pack treasury' b "$world" LocalTestPaidCosmetic -args "$b" -args village-style -args 1 -args 5000000
same "$grow.Allowance(\"$b\",\"$pack_actor\")" '(5000000 int64)'
tx b "$world" LocalTestPaidCosmetic -args "$e" -args village-style -args 1 -args 5000000
same "$grow.BalanceOf(\"$b\")" '(45000000 int64)'
same "$grow.BalanceOf(\"$e\")" '(5000000 int64)'
same "$grow.Allowance(\"$b\",\"$pack_actor\")" '(0 int64)'
same "$world.GrowPackReceipt(\"$b\",\"village-style\")" 'v1|village-style|5000000'
same "$world.GrowPackSales()" 'v1|1|5000000'
for id in 19 20 21; do same "$world.CosmeticOwnerOf(\"$id\")" "$b"; done
deny 'cosmetic pack already claimed' b "$world" LocalTestPaidCosmetic -args "$e" -args village-style -args 1 -args 5000000
tx b "$grow" Approve -args "$pack_actor" -args 15000000
before_portfolio="$(query "$world.CosmeticPortfolio(\"$b\")")"
deny 'local paid rollback probe' b "$world" LocalTestPaidRollback -args "$e" -args adventurer -args 1 -args 15000000
[[ "$(query "$world.CosmeticPortfolio(\"$b\")")" == "$before_portfolio" ]]
same "$grow.BalanceOf(\"$b\")" '(45000000 int64)'
same "$grow.BalanceOf(\"$e\")" '(5000000 int64)'
same "$grow.Allowance(\"$b\",\"$pack_actor\")" '(15000000 int64)'
same "$world.GrowPackReceipt(\"$b\",\"adventurer\")" 'missing'
same "$world.GrowPackSales()" 'v1|1|5000000'
tx b "$world" LocalTestPaidCosmetic -args "$e" -args adventurer -args 1 -args 15000000
same "$world.CosmeticOwnerOf(\"22\")" "$b"
same "$world.GrowPackSales()" 'v1|2|20000000'
same "$grow.BalanceOf(\"$b\")" '(30000000 int64)'
same "$grow.BalanceOf(\"$e\")" '(20000000 int64)'
same "$grow.Allowance(\"$b\",\"$pack_actor\")" '(0 int64)'
echo "PASS paid cosmetic settlement, exact allowance, treasury receipts, replay and atomic rollback"
echo "PASS V015 direct onboarding, four free starters, replay guards, cross-profession tasks and real food/drink recovery"

# Productive payment uses existing land/fence ledgers; no Coin charge or grant.
same "$world.GrowPackTreasury()" 'g1l5kva07u4nvgltzv7hvjtpemnku8fr9lxr3p0t'
tx b "$grow" Transfer -args "$a" -args 15000000
tx a "$grow" Approve -args "$pack_actor" -args 15000000
deny 'matching free profession starter required' b "$world" LocalTestPaidFarmer -args "$e" -args farmer-basic -args 1 -args 15000000
before_farmer="$(query "$world.LocalTestFarmerState(\"$a\")")"
before_property="$(query "$world.PropertyPortfolio(\"$a\")")"
before_earnings="$(query "$world.ProfessionEarnings(\"$a\")")"
same "$world.ProductivePackClaim(\"$a\")" 'missing'
deny 'local Farmer rollback probe' a "$world" LocalTestFarmerRollback -args "$e" -args farmer-basic -args 1 -args 15000000
[[ "$(query "$world.LocalTestFarmerState(\"$a\")")" == "$before_farmer" ]]
[[ "$(query "$world.PropertyPortfolio(\"$a\")")" == "$before_property" ]]
same "$grow.BalanceOf(\"$a\")" '(15000000 int64)'
same "$grow.Allowance(\"$a\",\"$pack_actor\")" '(15000000 int64)'
same "$grow.BalanceOf(\"$e\")" '(20000000 int64)'
same "$world.ProductivePackClaim(\"$a\")" 'missing'
tx a "$world" LocalTestPaidFarmer -args "$e" -args farmer-basic -args 1 -args 15000000
same "$world.ProductivePackClaim(\"$a\")" 'farmer-basic'
same "$world.GrowPackReceipt(\"$a\",\"farmer-basic\")" 'v1|farmer-basic|15000000'
same "$world.GrowPackSales()" 'v1|3|35000000'
same "$grow.BalanceOf(\"$a\")" '(0 int64)'
same "$grow.BalanceOf(\"$e\")" '(35000000 int64)'
same "$grow.Allowance(\"$a\",\"$pack_actor\")" '(0 int64)'
same "$world.PropertyOwnerOf(\"5\")" "$a"
same "$world.PropertyOwnerOf(\"6\")" "$a"
same "$world.PropertyPortfolio(\"$a\")" '|5,land,1|6,land,2'
after_farmer="$(query "$world.LocalTestFarmerState(\"$a\")")"
python3 - "$before_farmer" "$after_farmer" <<'PY'
import re,sys
def values(s):
    m=re.search(r'"(\d+\|\d+\|\d+\|\d+\|\d+)"',s)
    assert m,s
    return list(map(int,m[1].split("|")))
a,b=map(values,sys.argv[1:])
assert [y-x for x,y in zip(a,b)]==[2,6,3,2,0],(a,b)
PY
[[ "$(query "$world.ProfessionEarnings(\"$a\")")" == "$before_earnings" ]]
deny 'productive pack already claimed' a "$world" LocalTestPaidFarmer -args "$e" -args farmer-plus -args 1 -args 35000000
echo "PASS Farmer paid land, stock, one-tier rule, no Coin mutation, signed rollback"

# All remaining productive offers, including maximum-size bundles, use real
# signed calls and verify exact NFT/stock deltas against the fixed catalogue.
# The test-only warehouse hook models a previously upgraded warehouse.
for spec in f:Farmer g:Farmer h:Rancher i:Rancher j:Chef k:Chef l:Craftsman m:Craftsman; do
 key="${spec%:*}"; role="${spec#*:}"
 tx "$key" "$world" CreateCharacter -args "V015Pack$key" -args male -args 1
 tx "$key" "$world" StartProfession -args "$role"
done
# Each paid player owns a distinct primary role and may buy exactly one tier.
# Existing b,c,d exercise Pro after their real gameplay interactions.
gross=35000000; sales=3
for spec in f:farmer-plus:35000000 g:farmer-pro:60000000 h:rancher-basic:15000000 i:rancher-plus:35000000 b:rancher-pro:60000000 j:chef-basic:15000000 k:chef-plus:35000000 c:chef-pro:60000000 l:craftsman-basic:15000000 m:craftsman-plus:35000000 d:craftsman-pro:60000000; do
 key="${spec%%:*}"; tail="${spec#*:}"; pack="${tail%:*}"; amount="${tail##*:}"; owner="${!key}"
 # Test the capacity gate without changing production rules.
 eligibility="$(query "$world.ProductivePackEligibility(\"$owner\",\"$pack\")")"
 if grep -Fq 'warehouse capacity' <<<"$eligibility"; then
  deny 'warehouse capacity' "$key" "$world" LocalTestPaidProductive -args "$e" -args "$pack" -args 1 -args "$amount"
 fi
 tx "$key" "$world" LocalTestPackWarehouse
 same "$world.ProductivePackEligibility(\"$owner\",\"$pack\")" 'eligible'
 tx e "$grow" LocalCIPackTopUp -args "$owner" -args "$amount"
 tx "$key" "$grow" Approve -args "$pack_actor" -args "$amount"
 before="$(query "$world.LocalTestPackState(\"$owner\",\"$pack\")")"
 before_bal="$(query "$grow.BalanceOf(\"$owner\")")"
 before_earnings="$(query "$world.ProfessionEarnings(\"$owner\")")"
 before_supply="$(query "$world.CoinSupply()")"
 before_activity="$(query "$world.ReferralActivity(\"$owner\")")"
 before_rewards="$(query "$world.ReferralRewards(\"$owner\")")"
 before_tasks="$(query "$world.ProfessionTaskState(\"$owner\")")"
 terms="$(query "$world.GrowPackTerms(\"$pack\")")"
 same "$world.ProductivePackClaim(\"$owner\")" 'missing'
 if [[ "$pack" == *-pro ]]; then
  deny 'local productive rollback probe' "$key" "$world" LocalTestProductiveRollback -args "$e" -args "$pack" -args 1 -args "$amount"
  [[ "$(query "$world.LocalTestPackState(\"$owner\",\"$pack\")")" == "$before" ]]
  [[ "$(query "$grow.BalanceOf(\"$owner\")")" == "$before_bal" ]]
  same "$grow.Allowance(\"$owner\",\"$pack_actor\")" "($amount int64)"
  same "$grow.BalanceOf(\"$e\")" "($gross int64)"
  same "$world.GrowPackReceipt(\"$owner\",\"$pack\")" 'missing'
  same "$world.ProductivePackClaim(\"$owner\")" 'missing'
 fi
 tx "$key" "$world" LocalTestPaidProductive -args "$e" -args "$pack" -args 1 -args "$amount"
 after="$(query "$world.LocalTestPackState(\"$owner\",\"$pack\")")"
 after_bal="$(query "$grow.BalanceOf(\"$owner\")")"
 python3 - "$before" "$after" "$terms" "$before_bal" "$after_bal" "$amount" <<'PY'
import re,sys
def quoted(s):
    m=re.search(r'"([^"]+)"',s)
    assert m,s
    return m[1]
def vals(s):return list(map(int,quoted(s).split("|")))
a,b=map(vals,sys.argv[1:3])
terms=quoted(sys.argv[3]).split("|")
expected=[0]+[int(item.rsplit(",",1)[1]) for field in terms[8:10] for item in field.split(";") if item]
assert [y-x for x,y in zip(a,b)]==expected and len(a)==len(b)==len(expected),(a,b,expected,terms)
def balance(s):
    m=re.search(r'\((\d+) int64\)',s)
    assert m,s
    return int(m[1])
assert balance(sys.argv[4])-balance(sys.argv[5])==int(sys.argv[6])
PY
 gross=$((gross+amount)); sales=$((sales+1))
 same "$grow.BalanceOf(\"$e\")" "($gross int64)"
 same "$grow.Allowance(\"$owner\",\"$pack_actor\")" '(0 int64)'
 same "$world.GrowPackSales()" "v1|$sales|$gross"
 same "$world.GrowPackReceipt(\"$owner\",\"$pack\")" "v1|$pack|$amount"
 same "$world.ProductivePackClaim(\"$owner\")" "$pack"
 [[ "$(query "$world.ProfessionEarnings(\"$owner\")")" == "$before_earnings" ]]
 [[ "$(query "$world.CoinSupply()")" == "$before_supply" ]]
 [[ "$(query "$world.ReferralActivity(\"$owner\")")" == "$before_activity" ]]
 [[ "$(query "$world.ReferralRewards(\"$owner\")")" == "$before_rewards" ]]
 [[ "$(query "$world.ProfessionTaskState(\"$owner\")")" == "$before_tasks" ]]
 deny 'productive pack already claimed' "$key" "$world" LocalTestPaidProductive -args "$e" -args "$pack" -args 1 -args "$amount"
done
echo "PASS all twelve productive GROW offers, exact ownership and stock, no Coin issuance, one-tier guard and Pro rollback"

# GH_COS uses the existing market's fixed-price, manually signed GROW path.
# Character title, founder badge and currently equipped assets are not tradable.
tx c "$market" InitializeMarket
market_actor="$(query "$market.MarketActor()" | grep -oE 'g1[0-9a-z]{38}' | head -n 1)"
[[ "$market_actor" == g1* && "$market_actor" != "$pack_actor" ]]
same "$world.GrowNFTQuote(\"$a\",\"GH_CHAR\",1)" 'unavailable'
deny 'GROW NFT unavailable' a "$market" ListNFT -args GH_CHAR -args 1 -args 1000000 -args 600
deny 'GROW NFT unavailable' a "$market" ListNFT -args GH_COS -args 11 -args 1000000 -args 600
tx b "$world" CosmeticEquip -args 19
deny 'GROW NFT unavailable' b "$market" ListNFT -args GH_COS -args 19 -args 1000000 -args 600
tx b "$world" CosmeticUnequip -args 2
tx b "$market" ListNFT -args GH_COS -args 19 -args 1000000 -args 600
q="$(query "$market.NFTListing(1)")"
snapshot="$(sed -nE 's/.*\|GH_COS\|19\|([^|]+)\|1000000\|[0-9]+".*/\1/p' <<<"$q")"
deadline="$(sed -nE 's/.*\|([0-9]+)".*/\1/p' <<<"$q")"
[[ -n "$snapshot" && "$deadline" =~ ^[0-9]+$ ]]
deny 'unauthorized GROW market' c "$world" MarketDeliverNFT -args "$c" -args "$b" -args GH_COS -args 19 -args "$snapshot"
tx e "$grow" LocalCIPackTopUp -args "$c" -args 2000000
deny 'exact GROW allowance required' c "$market" BuyNFT -args 1 -args "$b" -args GH_COS -args 19 -args "$snapshot" -args 1000000 -args "$deadline"
tx c "$grow" Approve -args "$market_actor" -args 1000000
before_b="$(query "$grow.BalanceOf(\"$b\")")"
before_c="$(query "$grow.BalanceOf(\"$c\")")"
# Equip then unequip invalidates the historical quote even after it looks idle.
tx b "$world" CosmeticEquip -args 19
tx b "$world" CosmeticUnequip -args 2
deny 'GROW NFT changed or unavailable' c "$market" BuyNFT -args 1 -args "$b" -args GH_COS -args 19 -args "$snapshot" -args 1000000 -args "$deadline"
[[ "$(query "$grow.BalanceOf(\"$b\")")" == "$before_b" && "$(query "$grow.BalanceOf(\"$c\")")" == "$before_c" ]]
same "$grow.Allowance(\"$c\",\"$market_actor\")" '(1000000 int64)'
same "$world.CosmeticOwnerOf(\"19\")" "$b"
same "$market.NFTListing(1)" '|OPEN|'
tx b "$market" CancelNFT -args 1
tx b "$market" ListNFT -args GH_COS -args 19 -args 1000000 -args 600
q="$(query "$market.NFTListing(2)")"
snapshot2="$(sed -nE 's/.*\|GH_COS\|19\|([^|]+)\|1000000\|[0-9]+".*/\1/p' <<<"$q")"
deadline2="$(sed -nE 's/.*\|([0-9]+)".*/\1/p' <<<"$q")"
[[ -n "$snapshot2" && "$snapshot2" != "$snapshot" && "$deadline2" =~ ^[0-9]+$ ]]
before_sales="$(query "$world.GrowPackSales()")"
before_treasury="$(query "$grow.BalanceOf(\"$e\")")"
tx c "$market" BuyNFT -args 2 -args "$b" -args GH_COS -args 19 -args "$snapshot2" -args 1000000 -args "$deadline2"
same "$market.NFTListing(2)" '|SOLD|'
same "$world.CosmeticOwnerOf(\"19\")" "$c"
same "$world.CosmeticPortfolio(\"$c\")" '19,villageShirt,top,false'
same "$grow.Allowance(\"$c\",\"$market_actor\")" '(0 int64)'
after_b="$(query "$grow.BalanceOf(\"$b\")")"
after_c="$(query "$grow.BalanceOf(\"$c\")")"
python3 - "$before_b" "$after_b" "$before_c" "$after_c" <<'PY'
import re,sys
def balance(s):
    m=re.search(r'\((\d+) int64\)',s)
    assert m,s
    return int(m[1])
b0,b1,c0,c1=map(balance,sys.argv[1:])
assert b1-b0==c0-c1==1000000
PY
[[ "$(query "$world.GrowPackSales()")" == "$before_sales" && "$(query "$grow.BalanceOf(\"$e\")")" == "$before_treasury" ]]
deny 'GROW NFT quote unavailable' c "$market" BuyNFT -args 2 -args "$b" -args GH_COS -args 19 -args "$snapshot2" -args 1000000 -args "$deadline2"
tx c "$world" CosmeticEquip -args 19
same "$world.CosmeticWardrobe(\"$c\")" 'top,19'
echo "PASS signed GH_COS market settlement, stale quote rollback, bound NFT restrictions, seller revenue and buyer equip"

# Exercise the actual public checkout on the disposable Onyx-ID local node.
same "$world.GrowPackEligibility(\"$b\",\"founder\")" 'eligible'
same "$world.GrowPackEligibility(\"$b\",\"rancher-pro\")" 'productive pack already claimed'
same "$world.GrowPackEligibility(\"$b\",\"invalid\")" 'invalid'
before_sales="$(query "$world.GrowPackSales()")"
before_cosmetics="$(query "$world.CosmeticPortfolio(\"$b\")")"
deny 'exact GROW allowance and balance required' b "$world" BuyGrowPack -args founder -args 1 -args 30000000
[[ "$(query "$world.GrowPackSales()")" == "$before_sales" && "$(query "$world.CosmeticPortfolio(\"$b\")")" == "$before_cosmetics" ]]
# Prove the owner-approved treasury itself can receive the fixed amount
# using the local dependency, not a broadcast to public Onyx.
treasury=g1l5kva07u4nvgltzv7hvjtpemnku8fr9lxr3p0t
same "$grow.BalanceOf(\"$treasury\")" '(0 int64)'
tx e "$grow" LocalCIPackTopUp -args "$b" -args 30000000
tx b "$grow" Approve -args "$pack_actor" -args 30000000
deny 'stale GROW pack quote' b "$world" BuyGrowPack -args founder -args 2 -args 30000000
deny 'stale GROW pack quote' b "$world" BuyGrowPack -args founder -args 1 -args 30000001
tx b "$world" BuyGrowPack -args founder -args 1 -args 30000000
deny 'cosmetic pack already claimed' b "$world" BuyGrowPack -args founder -args 1 -args 30000000
same "$grow.BalanceOf(\"$treasury\")" '(30000000 int64)'
same "$grow.Allowance(\"$b\",\"$pack_actor\")" '(0 int64)'
same "$world.GrowPackReceipt(\"$b\",\"founder\")" 'v1|founder|30000000'
same "$world.GrowPackEligibility(\"$b\",\"founder\")" 'cosmetic pack already claimed'
echo "PASS fixed treasury local receipt, actual public checkout, stale quotes, replay and full eligibility"

# The referred Craftsman d bought Pro but did not complete a production job.
# Paid stock and property never replace production or independent trade evidence.
same "$world.ReferralProfile(\"$d\")" 'v1|4|GH-4|1|Pending|0'
same "$world.ReferralReview(\"$d\")" 'v1|pending|0|0'
same "$world.ReferralRewards(\"$a\")" 'v1|0|0|0|false|0|0|false|true|true'
before_ref="$(query "$world.ReferralRewards(\"$a\")")"
before_supply="$(query "$world.CoinSupply()")"
deny 'unauthorized referral reviewer' d "$world" RecordReferralReview -args 4 -args 1 -args approved -args 2000000000
deny 'referral evidence incomplete' d "$world" QualifyReferral
deny 'milestone unavailable' a "$world" ClaimReferralCosmetic -args referral_banner
[[ "$(query "$world.ReferralRewards(\"$a\")")" == "$before_ref" && "$(query "$world.CoinSupply()")" == "$before_supply" ]]
echo "PASS paid packs do not award referral points, produce Coin, count as work or bypass reviewer"

# Public productive dispatch uses the same recipient with no alternate treasury argument.
tx e "$world" CreateCharacter -args V015PublicPack -args male -args 1
tx e "$world" StartProfession -args Farmer
tx e "$grow" Approve -args "$pack_actor" -args 15000000
before_public="$(query "$world.LocalTestPackState(\"$e\",\"farmer-basic\")")"
before_public_coin="$(query "$world.CoinSupply()")"
tx e "$world" BuyGrowPack -args farmer-basic -args 1 -args 15000000
same "$world.ProductivePackClaim(\"$e\")" 'farmer-basic'
same "$world.GrowPackReceipt(\"$e\",\"farmer-basic\")" 'v1|farmer-basic|15000000'
same "$grow.BalanceOf(\"$treasury\")" '(45000000 int64)'
same "$grow.Allowance(\"$e\",\"$pack_actor\")" '(0 int64)'
after_public="$(query "$world.LocalTestPackState(\"$e\",\"farmer-basic\")")"
python3 - "$before_public" "$after_public" <<'PY'
import re,sys
def vals(s):
    return list(map(int,re.search(r'"([0-9|]+)"',s)[1].split("|")))
a,b=map(vals,sys.argv[1:])
assert [y-x for x,y in zip(a,b)]==[0,2,6,3,2],(a,b)
PY
[[ "$(query "$world.CoinSupply()")" == "$before_public_coin" ]]
deny 'productive pack already claimed' e "$world" BuyGrowPack -args farmer-plus -args 1 -args 35000000
echo "PASS public productive checkout sends exact GROW to fixed treasury"

# Direct signed negative calls, with sufficient Coin and fresh cooldown.
for pair in a:Farmer b:Rancher c:Chef d:Craftsman; do
 key="${pair%:*}";role="${pair#*:}";owner="${!key}"
 tx "$key" "$world" LocalTestRoleFund
 before_role="$(query "$world.LocalTestRoleState(\"$owner\")")"
 before_coin="$(query "$world.CoinSupply()")"
 before_earnings="$(query "$world.ProfessionEarnings(\"$owner\")")"
 before_starter="$(query "$world.StarterPackState(\"$owner\")")"
 before_cos="$(query "$world.CosmeticPortfolio(\"$owner\")")"
 for other in Farmer Rancher Chef Craftsman; do
  [[ "$other" != "$role" ]] || continue
  deny 'profession already selected' "$key" "$world" SelectProfession -args "$other"
  deny 'primary profession change disabled' "$key" "$world" ChangeProfession -args "$other"
  deny 'second business disabled' "$key" "$world" OpenSecondBusiness -args "$other"
  deny 'second business disabled' "$key" "$world" ChangeSecondBusiness -args "$other"
 done
 deny 'second business disabled' "$key" "$world" CloseSecondBusiness
 deny 'starter already claimed' "$key" "$world" ClaimProfessionStarter
 [[ "$(query "$world.LocalTestRoleState(\"$owner\")")" == "$before_role" ]]
 [[ "$(query "$world.CoinSupply()")" == "$before_coin" ]]
 [[ "$(query "$world.ProfessionEarnings(\"$owner\")")" == "$before_earnings" ]]
 [[ "$(query "$world.StarterPackState(\"$owner\")")" == "$before_starter" ]]
 [[ "$(query "$world.CosmeticPortfolio(\"$owner\")")" == "$before_cos" ]]
 if [[ "$role" != Farmer ]]; then
  deny 'plant unavailable' "$key" "$world" PlantCorn -args 0
 fi
 if [[ "$role" != Chef ]]; then
  deny 'matching primary profession required' "$key" "$world" StartRecipe -args 0 -args bread
 fi
 if [[ "$role" != Craftsman ]]; then
  deny 'matching primary profession required' "$key" "$world" StartCraft -args 0 -args parts
 fi
done
echo "PASS four primary roles reject direct role switching and secondary business, preserve Coin and entitlement, deny cross-role production"
\n'* ]]
  printf '%s\t%s\n' "$1" "$value"
 }
 {
  quote farmer 'FarmerEconomyQuote("wheat")'
  quote hen 'RancherEconomyQuote("hen","corn")'
  quote cow 'RancherEconomyQuote("cow","corn")'
  quote bread 'CafeEconomyQuote("bread")'
  quote bread_npc 'NPCQuote("bread")'
  quote parts 'CraftsmanEconomyQuote("parts")'
  quote limits 'LocalEconomyLimits()'
  quote bread_duration 'LocalEconomyDurations("bread")'
  quote wood_duration 'LocalEconomyDurations("wood")'
 } >"$report/economy-quotes.tsv"
 python3 "$root/tools/tests/contracts/gno/economy-reference.py" "$report/economy-quotes.tsv" "$report/economy-reference.json"
fi

# No state fixtures for player onboarding. Signed calls on disposable localhost only.
deny 'create character first' e "$world" StartProfession -args Farmer
tx a "$world" CreateCharacter -args V015Farmer -args male -args 1
tx b "$world" CreateCharacter -args V015Rancher -args female -args 1
tx c "$world" CreateCharacter -args V015Chef -args male -args 1
tx d "$world" CreateCharacterWithReferral -args V015Crafter -args female -args 1 -args GH-1
# Registration and identity NFT are atomic, including referral registration.
same "$world.CharacterCount()" '(4 int)'
same "$world.CharacterNFTSymbol()" 'GH_CHAR'
for pair in a:1 b:2 c:3 d:4; do
 key="${pair%:*}"; id="${pair#*:}"; owner="${!key}"
 same "$world.CharacterNFTID(\"$owner\")" "($id int)"
 same "$world.CharacterNFTBalanceOf(\"$owner\")" '(1 int)'
 same "$world.CharacterNFTOwnerOf(\"$id\")" "$owner"
done
same "$world.CharacterNFTMetadataJSON(\"1\")" 'data:image/webp;base64,'
same "$world.CharacterNFTMetadataJSON(\"2\")" 'data:image/webp;base64,'
same "$world.CharacterNFTID(\"$e\")" '(0 int)'
deny 'character already created' a "$world" CreateCharacter -args Again -args female -args 1
deny 'username unavailable' e "$world" CreateCharacter -args V015Farmer -args male -args 1
deny 'invalid character appearance' e "$world" CreateCharacter -args V015Extra -args female -args 2
same "$world.CharacterCount()" '(4 int)'
same "$world.CharacterNFTID(\"$e\")" '(0 int)'
deny 'invalid profession' a "$world" StartProfession -args Invalid
same "$world.FarmCount()" '(0 int)'
same "$world.ProfessionStartState(\"$a\")" 'v1|AVAILABLE||false'
tx a "$world" StartProfession -args Farmer
tx b "$world" StartProfession -args Rancher
tx c "$world" StartProfession -args Chef
tx d "$world" StartProfession -args Craftsman
same "$world.FarmCount()" '(4 int)'
for pair in "a:Farmer" "b:Rancher" "c:Chef" "d:Craftsman"; do
 key="${pair%:*}"; role="${pair#*:}"; owner="${!key}"
 same "$world.StarterPackState(\"$owner\")" "v1|CLAIMED|$role"
 same "$world.ProfessionStartState(\"$owner\")" "v1|CLAIMED|$role|true"
 same "$world.TutorialState(\"$owner\")" 'v1|false|false|false'
 same "$world.ProfessionTaskState(\"$owner\")" "v1|$role|false|false|false"
 deny 'profession already selected' "$key" "$world" StartProfession -args Farmer
 deny 'starter already claimed' "$key" "$world" ClaimProfessionStarter
done
same "$world.PropertyOwnerOf(\"1\")" "$a"
same "$world.PropertyOwnerOf(\"2\")" "$b"
same "$world.PropertyOwnerOf(\"3\")" "$c"
same "$world.PropertyOwnerOf(\"4\")" "$d"
# Read actual TokenURI from signed registrations and property claims; decode and validate artwork.
for id in 1 2 3 4; do
 query "$world.PropertyTokenURI(\"$id\")" >"$report/property-$id.txt"
done
for id in 1 2; do
 query "$world.CharacterNFTTokenURI(\"$id\")" >"$report/character-$id.txt"
done
python3 - "$report" <<'PY'
import base64,json,re,sys,xml.etree.ElementTree as ET
from pathlib import Path
root=Path(sys.argv[1])
def metadata(name):
    raw=(root/(name+".txt")).read_text()
    m=re.search(r'data:application/json;base64,([A-Za-z0-9+/=]+)',raw)
    assert m, raw
    return json.loads(base64.b64decode(m[1],validate=True))
images=set()
for i,kind,units in [(1,"starterLand",1),(2,"starterRanch",3),(3,"starterCafe",3),(4,"starterWorkshop",3)]:
    m=metadata("property-"+str(i))
    attrs={x["trait_type"]:x["value"] for x in m["attributes"]}
    assert attrs["Kind"]==kind and attrs["Capacity units"]==units and attrs["Transferable"] is False
    prefix,encoded=m["image"].split(",",1)
    assert prefix=="data:image/svg+xml;base64"
    svg=base64.b64decode(encoded,validate=True)
    assert ET.fromstring(svg).tag.endswith("svg")
    assert svg not in images
    images.add(svg)
    (root/(kind+".svg")).write_bytes(svg)
portraits=set()
for i,gender in [(1,"male"),(2,"female")]:
    m=metadata("character-"+str(i))
    assert m["properties"]["gender"]==gender and m["properties"]["collection"]=="GH_CHAR"
    prefix,encoded=m["image"].split(",",1)
    assert prefix=="data:image/webp;base64"
    data=base64.b64decode(encoded,validate=True)
    assert data[:4]==b"RIFF" and data[8:12]==b"WEBP" and data not in portraits
    portraits.add(data)
    (root/(gender+".webp")).write_bytes(data)
print("PASS embedded distinct property and character metadata artwork")
PY
# Chef purchases actual eggs from Rancher. Open and accepted orders do not count.
# Rancher must acquire an egg via ordinary production or NPC first.
tx b "$world" BuySupply -args eggs -args 1
tx c "$world" CreateOrder -args eggs -args 1 -args 5 -args 600
same "$world.ProfessionTaskState(\"$c\")" 'v1|Chef|false|false|false'
tx b "$world" AcceptOrder -args 1
same "$world.ProfessionTaskState(\"$b\")" 'v1|Rancher|false|false|false'
tx b "$world" DeliverOrder -args 1
same "$world.ProfessionTaskState(\"$c\")" 'v1|Chef|false|true|false'
same "$world.ProfessionTaskState(\"$b\")" 'v1|Rancher|false|false|true'
deny 'delivery unavailable' b "$world" DeliverOrder -args 1
# All four professions lose needs through actual work; free recovery remains available.
for key in a b c d; do
 owner="${!key}"
 same "$world.Needs(\"$owner\")" 'v1|100,100,100'
 tx "$key" "$world" GatherWood
 same "$world.Needs(\"$owner\")" 'v1|97,99,98'
done
tx d "$world" Recover -args basicMeal
same "$world.Needs(\"$d\")" 'v1|97,100,98'
tx d "$world" Recover -args water
same "$world.Needs(\"$d\")" 'v1|97,100,100'
tx d "$world" Recover -args rest
same "$world.Needs(\"$d\")" 'v1|100,100,100'
# Real Chef production. No stock injection or artificial need mutation.
tx c "$world" StartRecipe -args 0 -args bread
tx c "$world" StartRecipe -args 1 -args mineralWater
tx c "$world" SetCafeMenu -args bread -args 4
tx c "$world" SetCafeMenu -args mineralWater -args 3
tx c "$world" SetCafeOpen -args true
sleep 46
tx c "$world" FinishMeal -args 0
tx c "$world" FinishMeal -args 1
same "$world.ProfessionTaskState(\"$c\")" 'v1|Chef|true|true|false'
deny 'cafe closed or stale price' a "$world" BuyCafeMeal -args "$c" -args bread -args 5
same "$world.Needs(\"$a\")" 'v1|97,99,98'
same "$world.ProfessionTaskState(\"$a\")" 'v1|Farmer|false|false|false'
tx a "$world" BuyCafeMeal -args "$c" -args bread -args 4
same "$world.Needs(\"$a\")" 'v1|97,99,98'
tx a "$world" EatFood -args bread
same "$world.Needs(\"$a\")" 'v1|97,100,98'
deny 'food unavailable' a "$world" EatFood -args bread
tx a "$world" DineAtCafe -args "$c" -args mineralWater -args 3
same "$world.Needs(\"$a\")" 'v1|97,100,100'
same "$world.ProfessionTaskState(\"$a\")" 'v1|Farmer|false|true|false'
same "$world.ProfessionTaskState(\"$c\")" 'v1|Chef|true|true|true'
# All figures derive from actual settled transactions: Chef earned 7, spent 5.
# Starter grant 20 is not operating income; Farmer spent 7 on food/drink.
same "$world.ProfessionEarnings(\"$c\")" 'v1|Chef|20|0|7|5|0|0|2|2|22|0'
same "$world.ProfessionEarnings(\"$a\")" 'v1|Farmer|20|0|0|7|0|0|-7|-7|13|0'
same "$world.ProfessionEarnings(\"$d\")" 'v1|Craftsman|20|0|0|0|0|0|0|0|20|0'
same "$world.ProfessionEarnings(\"$e\")" 'unclaimed'
echo "PASS actual Coin earnings, grant separation and net cash-flow"
# Exact quote parity with approved design; quote is never a purchase.
same "$world.GrowPackTerms(\"village-style\")" 'v1|AVAILABLE|village-style|cosmetic||Village Style|5000000|3|villageShirt,1;villageBottom,1;strawHat,1|'
same "$world.GrowPackTerms(\"adventurer\")" 'v1|AVAILABLE|adventurer|cosmetic||Adventurer|15000000|6|adventurerJacket,1;adventurerTrousers,1;adventurerBoots,1;adventurerHat,1;adventurerBackpack,1;adventurerGlasses,1|'
same "$world.GrowPackTerms(\"founder\")" 'v1|AVAILABLE|founder|cosmetic||Founder|30000000|9|founderJacket,1;founderBottom,1;founderBoots,1;founderHat,1;founderBackpack,1;founderGlasses,1;founderHair,1;founderBadge,1;founderCape,1|'
same "$world.GrowPackTerms(\"farmer-basic\")" 'v1|AVAILABLE|farmer-basic|productive|Farmer|Farmer Basic|15000000|2|land,2|seed,6;cornSeed,3;fertilizer,2'
same "$world.GrowPackTerms(\"farmer-plus\")" 'v1|AVAILABLE|farmer-plus|productive|Farmer|Farmer Plus|35000000|4|land,3;fence,1|seed,12;cornSeed,6;fertilizer,4'
same "$world.GrowPackTerms(\"farmer-pro\")" 'v1|AVAILABLE|farmer-pro|productive|Farmer|Farmer Pro|60000000|7|land,5;fence,2|seed,18;cornSeed,9;fertilizer,6'
same "$world.GrowPackTerms(\"rancher-basic\")" 'v1|AVAILABLE|rancher-basic|productive|Rancher|Rancher Basic|15000000|2|cow,1;hen,1|poultryFeed,4;cattleFeed,4;water,8'
same "$world.GrowPackTerms(\"rancher-plus\")" 'v1|AVAILABLE|rancher-plus|productive|Rancher|Rancher Plus|35000000|4|barnExpansion,1;coopExpansion,1;cow,1;hen,1|poultryFeed,8;cattleFeed,8;water,16'
same "$world.GrowPackTerms(\"rancher-pro\")" 'v1|AVAILABLE|rancher-pro|productive|Rancher|Rancher Pro|60000000|7|barnExpansion,1;coopExpansion,1;apiaryLand,1;beehive,1;beeColony,1;cow,1;hen,1|poultryFeed,12;cattleFeed,12;water,24;sugarSyrup,4;animalMedicine,2'
same "$world.GrowPackTerms(\"chef-basic\")" 'v1|AVAILABLE|chef-basic|productive|Chef|Chef Basic|15000000|2|Chef,1;blender,1|wheat,6;eggs,4;milk,4;vegetables,4'
same "$world.GrowPackTerms(\"chef-plus\")" 'v1|AVAILABLE|chef-plus|productive|Chef|Chef Plus|35000000|4|Chef,2;blender,1;coffeeMachine,1|wheat,12;eggs,8;milk,8;vegetables,8'
same "$world.GrowPackTerms(\"chef-pro\")" 'v1|AVAILABLE|chef-pro|productive|Chef|Chef Pro|60000000|5|Chef,3;blender,1;coffeeMachine,1|wheat,18;eggs,12;milk,12;vegetables,12'
same "$world.GrowPackTerms(\"craftsman-basic\")" 'v1|AVAILABLE|craftsman-basic|productive|Craftsman|Craftsman Basic|15000000|1|Craftsman,1|wood,12;stone,6;ironOre,6;cloth,4;parts,4'
same "$world.GrowPackTerms(\"craftsman-plus\")" 'v1|AVAILABLE|craftsman-plus|productive|Craftsman|Craftsman Plus|35000000|2|Craftsman,2|wood,24;stone,12;ironOre,12;cloth,8;parts,8'
same "$world.GrowPackTerms(\"craftsman-pro\")" 'v1|AVAILABLE|craftsman-pro|productive|Craftsman|Craftsman Pro|60000000|3|Craftsman,3|wood,36;stone,18;ironOre,18;cloth,12;parts,12'
same "$world.GrowPackTerms(\"unknown\")" 'invalid'
same "$world.GrowPackPreview(\"$e\",\"village-style\")" 'character required'
same "$world.GrowPackPreview(\"$a\",\"rancher-basic\")" 'matching free profession starter required'
same "$world.GrowPackPreview(\"$a\",\"village-style\")" 'eligible'
same "$world.GrowPackPreview(\"$d\",\"craftsman-pro\")" 'warehouse capacity'
same "$world.ProfessionEarnings(\"$c\")" 'v1|Chef|20|0|7|5|0|0|2|2|22|0'
echo "PASS fifteen exact GROW quotes, preview restrictions, no payment or mutation"
# Test actual private mint primitive through disposable local fixture only.
same "$world.CosmeticWardrobe(\"$a\")" 'v1|hair,0|head,0|top,0|bottom,0|feet,0|accessory,0'
tx a "$world" LocalTestCosmeticDelivery -args village-style
same "$world.CosmeticOwnerOf(\"1\")" "$a"
same "$world.CosmeticPortfolio(\"$a\")" 'v1|1,villageShirt,top,false|2,villageBottom,bottom,false|3,strawHat,head,false'
deny 'cosmetic pack already claimed' a "$world" LocalTestCosmeticDelivery -args village-style
deny 'cosmetic not owned' b "$world" CosmeticEquip -args 1
tx a "$world" CosmeticEquip -args 1
same "$world.CosmeticWardrobe(\"$a\")" 'v1|hair,0|head,0|top,1|bottom,0|feet,0|accessory,0'
deny 'unequip cosmetic first' a "$world" CosmeticTransfer -args "$b" -args 1
tx a "$world" CosmeticUnequip -args 2
tx a "$world" CosmeticTransfer -args "$b" -args 1
same "$world.CosmeticOwnerOf(\"1\")" "$b"
deny 'cosmetic not owned' a "$world" CosmeticEquip -args 1
tx b "$world" CosmeticEquip -args 1
tx b "$world" CosmeticRestoreDefault
same "$world.CosmeticWardrobe(\"$b\")" 'v1|hair,0|head,0|top,0|bottom,0|feet,0|accessory,0'
tx a "$world" LocalTestCosmeticDelivery -args founder
# Founder badge ID 11 (eighth NFT following the 3 Village items).
same "$world.CosmeticOwnerOf(\"11\")" "$a"
deny 'cosmetic transfer unavailable' a "$world" CosmeticTransfer -args "$b" -args 11
tx a "$world" CosmeticEquip -args 8
tx a "$world" CosmeticEquip -args 12
same "$world.CosmeticWardrobe(\"$a\")" 'v1|hair,0|head,0|top,0|bottom,0|feet,0|accessory,12'
tx a "$world" LocalTestCosmeticDelivery -args adventurer
for id in $(seq 1 18); do query "$world.CosmeticTokenURI(\"$id\")" >"$report/cosmetic-$id.txt"; done
python3 - "$report" <<'PY'
import base64,json,re,sys,xml.etree.ElementTree as ET
from pathlib import Path
root=Path(sys.argv[1]);images=set();kinds=set()
for i in range(1,19):
    raw=(root/("cosmetic-"+str(i)+".txt")).read_text()
    m=re.search(r'data:application/json;base64,([A-Za-z0-9+/=]+)',raw)
    assert m,raw
    obj=json.loads(base64.b64decode(m[1],validate=True));p=obj["properties"]
    assert p["collection"]=="GH_COS" and p["kind"] not in kinds
    assert p["transferable"]==(p["kind"]!="founderBadge")
    prefix,encoded=obj["image"].split(",",1)
    assert prefix=="data:image/svg+xml;base64"
    svg=base64.b64decode(encoded,validate=True)
    assert ET.fromstring(svg).tag.endswith("svg") and svg not in images
    images.add(svg);kinds.add(p["kind"])
    (root/(p["kind"]+".svg")).write_bytes(svg)
print("PASS eighteen distinct embedded cosmetic images")
PY
echo "PASS cosmetic ownership, slots, transfer, bound badge and pack replay"

# Actual signed GRC20 settlement on local-only funded token dependency.
tx b "$grow" LocalCIPackFund -args "$b"
tx b "$world" LocalTestSetPackActor
pack_actor="$(query "$world.LocalTestPackActor()" | grep -oE 'g1[0-9a-z]{38}' | head -n 1)"
[[ "$pack_actor" == g1* && "$pack_actor" != "$b" && "$pack_actor" != "$e" ]]
same "$world.GrowPackSales()" 'v1|0|0'
same "$grow.BalanceOf(\"$b\")" '(50000000 int64)'
same "$grow.BalanceOf(\"$e\")" '(0 int64)'
deny 'exact GROW allowance and balance required' b "$world" LocalTestPaidCosmetic -args "$e" -args village-style -args 1 -args 5000000
tx b "$grow" Approve -args "$pack_actor" -args 5000001
deny 'exact GROW allowance and balance required' b "$world" LocalTestPaidCosmetic -args "$e" -args village-style -args 1 -args 5000000
tx b "$grow" Approve -args "$pack_actor" -args 5000000
deny 'stale GROW pack quote' b "$world" LocalTestPaidCosmetic -args "$e" -args village-style -args 2 -args 5000000
deny 'stale GROW pack quote' b "$world" LocalTestPaidCosmetic -args "$e" -args village-style -args 1 -args 5000001
deny 'invalid pack treasury' b "$world" LocalTestPaidCosmetic -args "$b" -args village-style -args 1 -args 5000000
same "$grow.Allowance(\"$b\",\"$pack_actor\")" '(5000000 int64)'
tx b "$world" LocalTestPaidCosmetic -args "$e" -args village-style -args 1 -args 5000000
same "$grow.BalanceOf(\"$b\")" '(45000000 int64)'
same "$grow.BalanceOf(\"$e\")" '(5000000 int64)'
same "$grow.Allowance(\"$b\",\"$pack_actor\")" '(0 int64)'
same "$world.GrowPackReceipt(\"$b\",\"village-style\")" 'v1|village-style|5000000'
same "$world.GrowPackSales()" 'v1|1|5000000'
for id in 19 20 21; do same "$world.CosmeticOwnerOf(\"$id\")" "$b"; done
deny 'cosmetic pack already claimed' b "$world" LocalTestPaidCosmetic -args "$e" -args village-style -args 1 -args 5000000
tx b "$grow" Approve -args "$pack_actor" -args 15000000
before_portfolio="$(query "$world.CosmeticPortfolio(\"$b\")")"
deny 'local paid rollback probe' b "$world" LocalTestPaidRollback -args "$e" -args adventurer -args 1 -args 15000000
[[ "$(query "$world.CosmeticPortfolio(\"$b\")")" == "$before_portfolio" ]]
same "$grow.BalanceOf(\"$b\")" '(45000000 int64)'
same "$grow.BalanceOf(\"$e\")" '(5000000 int64)'
same "$grow.Allowance(\"$b\",\"$pack_actor\")" '(15000000 int64)'
same "$world.GrowPackReceipt(\"$b\",\"adventurer\")" 'missing'
same "$world.GrowPackSales()" 'v1|1|5000000'
tx b "$world" LocalTestPaidCosmetic -args "$e" -args adventurer -args 1 -args 15000000
same "$world.CosmeticOwnerOf(\"22\")" "$b"
same "$world.GrowPackSales()" 'v1|2|20000000'
same "$grow.BalanceOf(\"$b\")" '(30000000 int64)'
same "$grow.BalanceOf(\"$e\")" '(20000000 int64)'
same "$grow.Allowance(\"$b\",\"$pack_actor\")" '(0 int64)'
echo "PASS paid cosmetic settlement, exact allowance, treasury receipts, replay and atomic rollback"
echo "PASS V015 direct onboarding, four free starters, replay guards, cross-profession tasks and real food/drink recovery"

# Productive payment uses existing land/fence ledgers; no Coin charge or grant.
same "$world.GrowPackTreasury()" 'g1l5kva07u4nvgltzv7hvjtpemnku8fr9lxr3p0t'
tx b "$grow" Transfer -args "$a" -args 15000000
tx a "$grow" Approve -args "$pack_actor" -args 15000000
deny 'matching free profession starter required' b "$world" LocalTestPaidFarmer -args "$e" -args farmer-basic -args 1 -args 15000000
before_farmer="$(query "$world.LocalTestFarmerState(\"$a\")")"
before_property="$(query "$world.PropertyPortfolio(\"$a\")")"
before_earnings="$(query "$world.ProfessionEarnings(\"$a\")")"
same "$world.ProductivePackClaim(\"$a\")" 'missing'
deny 'local Farmer rollback probe' a "$world" LocalTestFarmerRollback -args "$e" -args farmer-basic -args 1 -args 15000000
[[ "$(query "$world.LocalTestFarmerState(\"$a\")")" == "$before_farmer" ]]
[[ "$(query "$world.PropertyPortfolio(\"$a\")")" == "$before_property" ]]
same "$grow.BalanceOf(\"$a\")" '(15000000 int64)'
same "$grow.Allowance(\"$a\",\"$pack_actor\")" '(15000000 int64)'
same "$grow.BalanceOf(\"$e\")" '(20000000 int64)'
same "$world.ProductivePackClaim(\"$a\")" 'missing'
tx a "$world" LocalTestPaidFarmer -args "$e" -args farmer-basic -args 1 -args 15000000
same "$world.ProductivePackClaim(\"$a\")" 'farmer-basic'
same "$world.GrowPackReceipt(\"$a\",\"farmer-basic\")" 'v1|farmer-basic|15000000'
same "$world.GrowPackSales()" 'v1|3|35000000'
same "$grow.BalanceOf(\"$a\")" '(0 int64)'
same "$grow.BalanceOf(\"$e\")" '(35000000 int64)'
same "$grow.Allowance(\"$a\",\"$pack_actor\")" '(0 int64)'
same "$world.PropertyOwnerOf(\"5\")" "$a"
same "$world.PropertyOwnerOf(\"6\")" "$a"
same "$world.PropertyPortfolio(\"$a\")" '|5,land,1|6,land,2'
after_farmer="$(query "$world.LocalTestFarmerState(\"$a\")")"
python3 - "$before_farmer" "$after_farmer" <<'PY'
import re,sys
def values(s):
    m=re.search(r'"(\d+\|\d+\|\d+\|\d+\|\d+)"',s)
    assert m,s
    return list(map(int,m[1].split("|")))
a,b=map(values,sys.argv[1:])
assert [y-x for x,y in zip(a,b)]==[2,6,3,2,0],(a,b)
PY
[[ "$(query "$world.ProfessionEarnings(\"$a\")")" == "$before_earnings" ]]
deny 'productive pack already claimed' a "$world" LocalTestPaidFarmer -args "$e" -args farmer-plus -args 1 -args 35000000
echo "PASS Farmer paid land, stock, one-tier rule, no Coin mutation, signed rollback"

# All remaining productive offers, including maximum-size bundles, use real
# signed calls and verify exact NFT/stock deltas against the fixed catalogue.
# The test-only warehouse hook models a previously upgraded warehouse.
for spec in f:Farmer g:Farmer h:Rancher i:Rancher j:Chef k:Chef l:Craftsman m:Craftsman; do
 key="${spec%:*}"; role="${spec#*:}"
 tx "$key" "$world" CreateCharacter -args "V015Pack$key" -args male -args 1
 tx "$key" "$world" StartProfession -args "$role"
done
# Each paid player owns a distinct primary role and may buy exactly one tier.
# Existing b,c,d exercise Pro after their real gameplay interactions.
gross=35000000; sales=3
for spec in f:farmer-plus:35000000 g:farmer-pro:60000000 h:rancher-basic:15000000 i:rancher-plus:35000000 b:rancher-pro:60000000 j:chef-basic:15000000 k:chef-plus:35000000 c:chef-pro:60000000 l:craftsman-basic:15000000 m:craftsman-plus:35000000 d:craftsman-pro:60000000; do
 key="${spec%%:*}"; tail="${spec#*:}"; pack="${tail%:*}"; amount="${tail##*:}"; owner="${!key}"
 # Test the capacity gate without changing production rules.
 eligibility="$(query "$world.ProductivePackEligibility(\"$owner\",\"$pack\")")"
 if grep -Fq 'warehouse capacity' <<<"$eligibility"; then
  deny 'warehouse capacity' "$key" "$world" LocalTestPaidProductive -args "$e" -args "$pack" -args 1 -args "$amount"
 fi
 tx "$key" "$world" LocalTestPackWarehouse
 same "$world.ProductivePackEligibility(\"$owner\",\"$pack\")" 'eligible'
 tx e "$grow" LocalCIPackTopUp -args "$owner" -args "$amount"
 tx "$key" "$grow" Approve -args "$pack_actor" -args "$amount"
 before="$(query "$world.LocalTestPackState(\"$owner\",\"$pack\")")"
 before_bal="$(query "$grow.BalanceOf(\"$owner\")")"
 before_earnings="$(query "$world.ProfessionEarnings(\"$owner\")")"
 before_supply="$(query "$world.CoinSupply()")"
 before_activity="$(query "$world.ReferralActivity(\"$owner\")")"
 before_rewards="$(query "$world.ReferralRewards(\"$owner\")")"
 before_tasks="$(query "$world.ProfessionTaskState(\"$owner\")")"
 terms="$(query "$world.GrowPackTerms(\"$pack\")")"
 same "$world.ProductivePackClaim(\"$owner\")" 'missing'
 if [[ "$pack" == *-pro ]]; then
  deny 'local productive rollback probe' "$key" "$world" LocalTestProductiveRollback -args "$e" -args "$pack" -args 1 -args "$amount"
  [[ "$(query "$world.LocalTestPackState(\"$owner\",\"$pack\")")" == "$before" ]]
  [[ "$(query "$grow.BalanceOf(\"$owner\")")" == "$before_bal" ]]
  same "$grow.Allowance(\"$owner\",\"$pack_actor\")" "($amount int64)"
  same "$grow.BalanceOf(\"$e\")" "($gross int64)"
  same "$world.GrowPackReceipt(\"$owner\",\"$pack\")" 'missing'
  same "$world.ProductivePackClaim(\"$owner\")" 'missing'
 fi
 tx "$key" "$world" LocalTestPaidProductive -args "$e" -args "$pack" -args 1 -args "$amount"
 after="$(query "$world.LocalTestPackState(\"$owner\",\"$pack\")")"
 after_bal="$(query "$grow.BalanceOf(\"$owner\")")"
 python3 - "$before" "$after" "$terms" "$before_bal" "$after_bal" "$amount" <<'PY'
import re,sys
def quoted(s):
    m=re.search(r'"([^"]+)"',s)
    assert m,s
    return m[1]
def vals(s):return list(map(int,quoted(s).split("|")))
a,b=map(vals,sys.argv[1:3])
terms=quoted(sys.argv[3]).split("|")
expected=[0]+[int(item.rsplit(",",1)[1]) for field in terms[8:10] for item in field.split(";") if item]
assert [y-x for x,y in zip(a,b)]==expected and len(a)==len(b)==len(expected),(a,b,expected,terms)
def balance(s):
    m=re.search(r'\((\d+) int64\)',s)
    assert m,s
    return int(m[1])
assert balance(sys.argv[4])-balance(sys.argv[5])==int(sys.argv[6])
PY
 gross=$((gross+amount)); sales=$((sales+1))
 same "$grow.BalanceOf(\"$e\")" "($gross int64)"
 same "$grow.Allowance(\"$owner\",\"$pack_actor\")" '(0 int64)'
 same "$world.GrowPackSales()" "v1|$sales|$gross"
 same "$world.GrowPackReceipt(\"$owner\",\"$pack\")" "v1|$pack|$amount"
 same "$world.ProductivePackClaim(\"$owner\")" "$pack"
 [[ "$(query "$world.ProfessionEarnings(\"$owner\")")" == "$before_earnings" ]]
 [[ "$(query "$world.CoinSupply()")" == "$before_supply" ]]
 [[ "$(query "$world.ReferralActivity(\"$owner\")")" == "$before_activity" ]]
 [[ "$(query "$world.ReferralRewards(\"$owner\")")" == "$before_rewards" ]]
 [[ "$(query "$world.ProfessionTaskState(\"$owner\")")" == "$before_tasks" ]]
 deny 'productive pack already claimed' "$key" "$world" LocalTestPaidProductive -args "$e" -args "$pack" -args 1 -args "$amount"
done
echo "PASS all twelve productive GROW offers, exact ownership and stock, no Coin issuance, one-tier guard and Pro rollback"

# GH_COS uses the existing market's fixed-price, manually signed GROW path.
# Character title, founder badge and currently equipped assets are not tradable.
tx c "$market" InitializeMarket
market_actor="$(query "$market.MarketActor()" | grep -oE 'g1[0-9a-z]{38}' | head -n 1)"
[[ "$market_actor" == g1* && "$market_actor" != "$pack_actor" ]]
same "$world.GrowNFTQuote(\"$a\",\"GH_CHAR\",1)" 'unavailable'
deny 'GROW NFT unavailable' a "$market" ListNFT -args GH_CHAR -args 1 -args 1000000 -args 600
deny 'GROW NFT unavailable' a "$market" ListNFT -args GH_COS -args 11 -args 1000000 -args 600
tx b "$world" CosmeticEquip -args 19
deny 'GROW NFT unavailable' b "$market" ListNFT -args GH_COS -args 19 -args 1000000 -args 600
tx b "$world" CosmeticUnequip -args 2
tx b "$market" ListNFT -args GH_COS -args 19 -args 1000000 -args 600
q="$(query "$market.NFTListing(1)")"
snapshot="$(sed -nE 's/.*\|GH_COS\|19\|([^|]+)\|1000000\|[0-9]+".*/\1/p' <<<"$q")"
deadline="$(sed -nE 's/.*\|([0-9]+)".*/\1/p' <<<"$q")"
[[ -n "$snapshot" && "$deadline" =~ ^[0-9]+$ ]]
deny 'unauthorized GROW market' c "$world" MarketDeliverNFT -args "$c" -args "$b" -args GH_COS -args 19 -args "$snapshot"
tx e "$grow" LocalCIPackTopUp -args "$c" -args 2000000
deny 'exact GROW allowance required' c "$market" BuyNFT -args 1 -args "$b" -args GH_COS -args 19 -args "$snapshot" -args 1000000 -args "$deadline"
tx c "$grow" Approve -args "$market_actor" -args 1000000
before_b="$(query "$grow.BalanceOf(\"$b\")")"
before_c="$(query "$grow.BalanceOf(\"$c\")")"
# Equip then unequip invalidates the historical quote even after it looks idle.
tx b "$world" CosmeticEquip -args 19
tx b "$world" CosmeticUnequip -args 2
deny 'GROW NFT changed or unavailable' c "$market" BuyNFT -args 1 -args "$b" -args GH_COS -args 19 -args "$snapshot" -args 1000000 -args "$deadline"
[[ "$(query "$grow.BalanceOf(\"$b\")")" == "$before_b" && "$(query "$grow.BalanceOf(\"$c\")")" == "$before_c" ]]
same "$grow.Allowance(\"$c\",\"$market_actor\")" '(1000000 int64)'
same "$world.CosmeticOwnerOf(\"19\")" "$b"
same "$market.NFTListing(1)" '|OPEN|'
tx b "$market" CancelNFT -args 1
tx b "$market" ListNFT -args GH_COS -args 19 -args 1000000 -args 600
q="$(query "$market.NFTListing(2)")"
snapshot2="$(sed -nE 's/.*\|GH_COS\|19\|([^|]+)\|1000000\|[0-9]+".*/\1/p' <<<"$q")"
deadline2="$(sed -nE 's/.*\|([0-9]+)".*/\1/p' <<<"$q")"
[[ -n "$snapshot2" && "$snapshot2" != "$snapshot" && "$deadline2" =~ ^[0-9]+$ ]]
before_sales="$(query "$world.GrowPackSales()")"
before_treasury="$(query "$grow.BalanceOf(\"$e\")")"
tx c "$market" BuyNFT -args 2 -args "$b" -args GH_COS -args 19 -args "$snapshot2" -args 1000000 -args "$deadline2"
same "$market.NFTListing(2)" '|SOLD|'
same "$world.CosmeticOwnerOf(\"19\")" "$c"
same "$world.CosmeticPortfolio(\"$c\")" '19,villageShirt,top,false'
same "$grow.Allowance(\"$c\",\"$market_actor\")" '(0 int64)'
after_b="$(query "$grow.BalanceOf(\"$b\")")"
after_c="$(query "$grow.BalanceOf(\"$c\")")"
python3 - "$before_b" "$after_b" "$before_c" "$after_c" <<'PY'
import re,sys
def balance(s):
    m=re.search(r'\((\d+) int64\)',s)
    assert m,s
    return int(m[1])
b0,b1,c0,c1=map(balance,sys.argv[1:])
assert b1-b0==c0-c1==1000000
PY
[[ "$(query "$world.GrowPackSales()")" == "$before_sales" && "$(query "$grow.BalanceOf(\"$e\")")" == "$before_treasury" ]]
deny 'GROW NFT quote unavailable' c "$market" BuyNFT -args 2 -args "$b" -args GH_COS -args 19 -args "$snapshot2" -args 1000000 -args "$deadline2"
tx c "$world" CosmeticEquip -args 19
same "$world.CosmeticWardrobe(\"$c\")" 'top,19'
echo "PASS signed GH_COS market settlement, stale quote rollback, bound NFT restrictions, seller revenue and buyer equip"

# Exercise the actual public checkout on the disposable Onyx-ID local node.
same "$world.GrowPackEligibility(\"$b\",\"founder\")" 'eligible'
same "$world.GrowPackEligibility(\"$b\",\"rancher-pro\")" 'productive pack already claimed'
same "$world.GrowPackEligibility(\"$b\",\"invalid\")" 'invalid'
before_sales="$(query "$world.GrowPackSales()")"
before_cosmetics="$(query "$world.CosmeticPortfolio(\"$b\")")"
deny 'exact GROW allowance and balance required' b "$world" BuyGrowPack -args founder -args 1 -args 30000000
[[ "$(query "$world.GrowPackSales()")" == "$before_sales" && "$(query "$world.CosmeticPortfolio(\"$b\")")" == "$before_cosmetics" ]]
# Prove the owner-approved treasury itself can receive the fixed amount
# using the local dependency, not a broadcast to public Onyx.
treasury=g1l5kva07u4nvgltzv7hvjtpemnku8fr9lxr3p0t
same "$grow.BalanceOf(\"$treasury\")" '(0 int64)'
tx e "$grow" LocalCIPackTopUp -args "$b" -args 30000000
tx b "$grow" Approve -args "$pack_actor" -args 30000000
deny 'stale GROW pack quote' b "$world" BuyGrowPack -args founder -args 2 -args 30000000
deny 'stale GROW pack quote' b "$world" BuyGrowPack -args founder -args 1 -args 30000001
tx b "$world" BuyGrowPack -args founder -args 1 -args 30000000
deny 'cosmetic pack already claimed' b "$world" BuyGrowPack -args founder -args 1 -args 30000000
same "$grow.BalanceOf(\"$treasury\")" '(30000000 int64)'
same "$grow.Allowance(\"$b\",\"$pack_actor\")" '(0 int64)'
same "$world.GrowPackReceipt(\"$b\",\"founder\")" 'v1|founder|30000000'
same "$world.GrowPackEligibility(\"$b\",\"founder\")" 'cosmetic pack already claimed'
echo "PASS fixed treasury local receipt, actual public checkout, stale quotes, replay and full eligibility"

# The referred Craftsman d bought Pro but did not complete a production job.
# Paid stock and property never replace production or independent trade evidence.
same "$world.ReferralProfile(\"$d\")" 'v1|4|GH-4|1|Pending|0'
same "$world.ReferralReview(\"$d\")" 'v1|pending|0|0'
same "$world.ReferralRewards(\"$a\")" 'v1|0|0|0|false|0|0|false|true|true'
before_ref="$(query "$world.ReferralRewards(\"$a\")")"
before_supply="$(query "$world.CoinSupply()")"
deny 'unauthorized referral reviewer' d "$world" RecordReferralReview -args 4 -args 1 -args approved -args 2000000000
deny 'referral evidence incomplete' d "$world" QualifyReferral
deny 'milestone unavailable' a "$world" ClaimReferralCosmetic -args referral_banner
[[ "$(query "$world.ReferralRewards(\"$a\")")" == "$before_ref" && "$(query "$world.CoinSupply()")" == "$before_supply" ]]
echo "PASS paid packs do not award referral points, produce Coin, count as work or bypass reviewer"

# Public productive dispatch uses the same recipient with no alternate treasury argument.
tx e "$world" CreateCharacter -args V015PublicPack -args male -args 1
tx e "$world" StartProfession -args Farmer
tx e "$grow" Approve -args "$pack_actor" -args 15000000
before_public="$(query "$world.LocalTestPackState(\"$e\",\"farmer-basic\")")"
before_public_coin="$(query "$world.CoinSupply()")"
tx e "$world" BuyGrowPack -args farmer-basic -args 1 -args 15000000
same "$world.ProductivePackClaim(\"$e\")" 'farmer-basic'
same "$world.GrowPackReceipt(\"$e\",\"farmer-basic\")" 'v1|farmer-basic|15000000'
same "$grow.BalanceOf(\"$treasury\")" '(45000000 int64)'
same "$grow.Allowance(\"$e\",\"$pack_actor\")" '(0 int64)'
after_public="$(query "$world.LocalTestPackState(\"$e\",\"farmer-basic\")")"
python3 - "$before_public" "$after_public" <<'PY'
import re,sys
def vals(s):
    return list(map(int,re.search(r'"([0-9|]+)"',s)[1].split("|")))
a,b=map(vals,sys.argv[1:])
assert [y-x for x,y in zip(a,b)]==[0,2,6,3,2],(a,b)
PY
[[ "$(query "$world.CoinSupply()")" == "$before_public_coin" ]]
deny 'productive pack already claimed' e "$world" BuyGrowPack -args farmer-plus -args 1 -args 35000000
echo "PASS public productive checkout sends exact GROW to fixed treasury"

# Direct signed negative calls, with sufficient Coin and fresh cooldown.
for pair in a:Farmer b:Rancher c:Chef d:Craftsman; do
 key="${pair%:*}";role="${pair#*:}";owner="${!key}"
 tx "$key" "$world" LocalTestRoleFund
 before_role="$(query "$world.LocalTestRoleState(\"$owner\")")"
 before_coin="$(query "$world.CoinSupply()")"
 before_earnings="$(query "$world.ProfessionEarnings(\"$owner\")")"
 before_starter="$(query "$world.StarterPackState(\"$owner\")")"
 before_cos="$(query "$world.CosmeticPortfolio(\"$owner\")")"
 for other in Farmer Rancher Chef Craftsman; do
  [[ "$other" != "$role" ]] || continue
  deny 'profession already selected' "$key" "$world" SelectProfession -args "$other"
  deny 'primary profession change disabled' "$key" "$world" ChangeProfession -args "$other"
  deny 'second business disabled' "$key" "$world" OpenSecondBusiness -args "$other"
  deny 'second business disabled' "$key" "$world" ChangeSecondBusiness -args "$other"
 done
 deny 'second business disabled' "$key" "$world" CloseSecondBusiness
 deny 'starter already claimed' "$key" "$world" ClaimProfessionStarter
 [[ "$(query "$world.LocalTestRoleState(\"$owner\")")" == "$before_role" ]]
 [[ "$(query "$world.CoinSupply()")" == "$before_coin" ]]
 [[ "$(query "$world.ProfessionEarnings(\"$owner\")")" == "$before_earnings" ]]
 [[ "$(query "$world.StarterPackState(\"$owner\")")" == "$before_starter" ]]
 [[ "$(query "$world.CosmeticPortfolio(\"$owner\")")" == "$before_cos" ]]
 if [[ "$role" != Farmer ]]; then
  deny 'plant unavailable' "$key" "$world" PlantCorn -args 0
 fi
 if [[ "$role" != Chef ]]; then
  deny 'matching primary profession required' "$key" "$world" StartRecipe -args 0 -args bread
 fi
 if [[ "$role" != Craftsman ]]; then
  deny 'matching primary profession required' "$key" "$world" StartCraft -args 0 -args parts
 fi
done
echo "PASS four primary roles reject direct role switching and secondary business, preserve Coin and entitlement, deny cross-role production"
