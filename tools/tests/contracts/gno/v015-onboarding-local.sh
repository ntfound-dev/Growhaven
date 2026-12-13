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
import "time"
// Disposable signed assertion; synthetic farm is never registered. Restore
// global counters so the remaining integration suite retains its own baseline.
// Disposable read-only model parameters are taken from the exact candidate.
// The neutral wood trip includes neither tools, vehicles nor low needs.
func LocalEconomyFertilizerLimit()string{return economyQuoteFields([]int{farmerFertilizerDailyLimit})}
// Derive food and work effects from actual contract helpers.
func LocalEconomyFoodEffects()string{
 f:=&farm{energy:100,satiety:100,hydration:100,happiness:100,bread:1}
 work(f);loss:=100-f.satiety
 f.satiety=0
 if consumeFood(f,"bread")!=""{panic("bread effect quote")}
 return economyQuoteFields([]int{loss,f.satiety})
}
func LocalEconomyLimits()string{
 return economyQuoteFields([]int{npcBuyLimit,farmerNPCSellLimit,npcSellLimit,npcDailyCoinLimit})
}
func LocalEconomyDurations(item string)string{
 if item=="bread"{return economyQuoteFields([]int{int(recipeFor(item).duration)})}
 if item=="wood"{return economyQuoteFields([]int{int(woodTripDuration(&farm{energy:100,satiety:100,hydration:100}))})}
 return "invalid"
}
// Snapshot real claimed starter accounts; these helpers never mutate state.
func LocalEconomyStarter(owner address)string{
 f:=farms.get(owner)
 if f==nil||!starterComplete(f){return "invalid"}
 switch f.profession{
 case "Farmer":return economyQuoteFields([]int{f.coins,landSize(f),f.seeds})
 case "Rancher":return economyQuoteFields([]int{f.coins,f.ownedHens,f.ownedCows,*stock(f,"poultryFeed"),*stock(f,"cattleFeed"),f.corn})
 case "Chef":return economyQuoteFields([]int{f.coins,facility(f,"Chef"),f.wheat})
 case "Craftsman":return economyQuoteFields([]int{f.coins,facility(f,"Craftsman"),f.wood})
 }
 return "invalid"
}
// Local-only settlement inputs. Production and compost are exercised by
// separate fixtures. Never add these stock helpers to deployable sources.
func LocalTestEconomyTradeInput(cur realm){
 f:=requireFarm(profileActor(cur))
 switch f.profession{
 case "Farmer":if f.wheat<2{f.wheat=2};if f.corn<2{f.corn=2}
 case "Rancher":if f.fertilizer<1{f.fertilizer=1};if f.eggs<2{f.eggs=2}
 case "Chef":if f.bread<1{f.bread=1}
 case "Craftsman":if f.parts<1{f.parts=1}
 default:panic("invalid fixture role")
 }
}
func LocalTestEconomyTradeSnapshot(owner address,item string)string{
 f:=requireFarm(owner);n:=stock(f,item)
 if n==nil{return "invalid"}
 bought,sold:=quotas(f,time.Now().Unix())
 return economyQuoteFields([]int{f.coins,f.locked,*n,bought,sold,f.orderReserved})
}
// Separate disposable fixture for aggregate Cafe capacity; never registers
// synthetic owners or modifies the production manifest.
func localTestCafeScale(){
 oldTotal,oldIssued,oldDay,oldPaid:=total,issuedCoin,cafeBudgetDay,cafeBudgetPaid
 defer func(){total=oldTotal;issuedCoin=oldIssued;cafeBudgetDay=oldDay;cafeBudgetPaid=oldPaid}()
 total=5;cafeBudgetDay=0;cafeBudgetPaid=0
 if cafeWorldDailyBudget()!=300{panic("five-farm Cafe ceiling")}
 for i:=0;i<5;i++{
  f:=&farm{profession:"Chef",bread:3}
  f.cafe.open=true;f.cafe.prices[cafeItemIndex("bread")]=30
  if serveCafeNPC(f,"bread",30,300000)!=""||serveCafeNPC(f,"bread",30,300120)!=""{panic("each Chef receives its own bounded allowance")}
  if f.coins!=60||f.bread!=1||npcCoinRemaining(f,300120)!=180||serveCafeNPC(f,"bread",30,300240)==""{panic("owner daily cap remains")}
 }
 if cafeBudgetPaid!=300||issuedCoin!=oldIssued+300{panic("aggregate Cafe conservation")}
 extra:=&farm{profession:"Chef",bread:1}
 extra.cafe.open=true;extra.cafe.prices[cafeItemIndex("bread")]=30
 if cafeNPCBudgetAvailable(extra,30,300240)||serveCafeNPC(extra,"bread",30,300240)==""||extra.bread!=1||extra.coins!=0||issuedCoin!=oldIssued+300{panic("aggregate cap rejection")}
 if !cafeNPCBudgetAvailable(extra,30,345600)||serveCafeNPC(extra,"bread",30,345600)!=""||cafeBudgetPaid!=30{panic("aggregate UTC reset")}
 total=1000000
 if cafeWorldDailyBudget()!=60000000{panic("million-farm bound")}
 total=maxBalance
 if cafeWorldDailyBudget()!=int64(maxBalance)*60{panic("int64 maximum-farm bound")}
}
// Test a fully depleted wallet with a saturated daily sale allowance.
// No new grant or daily-cap exception; a player can collect stock and
// recover needs while waiting for the existing UTC rollover.
func localTestCapitalRecovery(){
 oldIssued,oldSpent:=issuedCoin,spentCoin
 defer func(){issuedCoin=oldIssued;spentCoin=oldSpent}()
 const before int64=432000-120
 const after int64=432000
 for _,role:=range []string{"Farmer","Rancher","Chef","Craftsman"}{
  f:=&farm{profession:role}
  f.npcDay=before/86400;f.npcBought=npcBuyLimit;f.npcSold=npcSaleLimit(f)
  f.v013.npcBudget.day=before/86400;f.v013.npcBudget.earned=npcDailyCoinLimit
  initialIssued,initialSpent:=issuedCoin,spentCoin
  if restore(f,"rest",before)!=""||restore(f,"water",before)!=""||restore(f,"basicMeal",before)!=""{panic("free needs recovery: "+role)}
  if f.energy!=15||f.hydration!=35||f.satiety!=15||issuedCoin!=initialIssued||spentCoin!=initialSpent{panic("free recovery accounting: "+role)}
  if gatherWood(f,before)!=""||f.wood!=2||gatherWood(f,before)==""{panic("depleted wallet wood: "+role)}
  if sellProduce(f,"wood",2,before)==""||f.wood!=2||f.coins!=0||issuedCoin!=initialIssued{panic("exhausted quota cannot be bypassed: "+role)}
  if role=="Farmer"{
   if recoverSeed(f,before)!=""||f.seeds!=1||recoverSeed(f,before)==""{panic("Farmer seed recovery once")}
  }else if recoverSeed(f,before)==""||f.seeds!=0{panic("unusable seed recovery: "+role)}
  if gatherWood(f,after)!=""||f.wood!=4||sellProduce(f,"wood",4,after)!=""||f.coins!=4||f.wood!=0||issuedCoin!=initialIssued+4||npcCoinRemaining(f,after)!=236{panic("next-day recovery: "+role)}
  if spentCoin!=initialSpent{panic("unexpected recovery sink")}
 }
 onboarding:=&farm{}
 if recoverSeed(onboarding,before)!=""||onboarding.seeds!=1||recoverSeed(onboarding,before)==""{panic("unselected tutorial seed recovery")}
}
// Every role consumes prepared food. Free emergency recovery cannot
// stack to normal satiety; raw ingredients cannot replace a Chef meal.
func localTestFoodDemand(){
 if FoodRecoveryTerms()!="v1|15|60|20"{panic("food recovery terms")}
 for _,role:=range []string{"Farmer","Rancher","Chef","Craftsman"}{
  f:=&farm{profession:role,eggs:1,milk:1,bread:1,energy:100,hydration:20,happiness:100}
  if restore(f,"basicMeal",300000)!=""||f.satiety!=15{panic("emergency ration: "+role)}
  if restore(f,"basicMeal",300060)==""||f.satiety!=15{panic("emergency cannot stack: "+role)}
  f.satiety=14
  if restore(f,"basicMeal",300001)==""||f.satiety!=14{panic("emergency cooldown: "+role)}
  if restore(f,"basicMeal",300060)!=""||f.satiety!=15{panic("emergency renewal: "+role)}
  if restore(f,"egg",300061)==""||f.eggs!=1||f.satiety!=15{panic("raw egg cannot replace food: "+role)}
  if restore(f,"milk",300061)!=""||f.milk!=0||f.hydration!=60||f.satiety!=15{panic("milk hydration only: "+role)}
  if workDuration(f,60)!=70{panic("low-satiety work penalty: "+role)}
  if consumeFood(f,"bread")!=""||f.bread!=0||f.satiety!=45||workDuration(f,60)!=60{panic("Chef food restores normal work: "+role)}
  if consumeFood(f,"bread")==""||f.satiety!=45||restore(f,"basicMeal",300120)==""{panic("meal replay or free topup: "+role)}
 }
}
// Actual candidate helpers, isolated wallets: changing the profession or
// crossing a UTC reset must not turn NPC purchases into profitable resales.
func LocalTestNPCRoundTrips(cur realm,role string,group int){
 if !validRole(role)||group<0||group>3{panic("invalid test shard")}
 oldIssued,oldSpent:=issuedCoin,spentCoin
 defer func(){issuedCoin=oldIssued;spentCoin=oldSpent}()
 if group<3{
  items:=[]string{"wheat","corn","vegetables","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin","eggs","milk","fertilizer"}
  for _,item:=range items[group*4:group*4+4]{
   buy,sell:=npcPrice(item,true),npcPrice(item,false)
   if sell<=0||buy<=sell{panic("NPC resale spread: "+item)}
   for _,saleTime:=range []int64{300001,345600}{
    f:=&farm{profession:role,coins:100}
    beforeIssued,beforeSpent:=issuedCoin,spentCoin
    if buySupply(f,item,1,300000)!=""||f.coins!=100-buy||*stock(f,item)!=1||issuedCoin!=beforeIssued||spentCoin!=beforeSpent+int64(buy){panic("NPC purchase accounting: "+role+"/"+item)}
    if sellProduce(f,item,1,saleTime)!=""||f.coins!=100-buy+sell||*stock(f,item)!=0||issuedCoin!=beforeIssued+int64(sell)||spentCoin!=beforeSpent+int64(buy){panic("NPC resale accounting: "+role+"/"+item)}
    bought,sold:=quotas(f,saleTime)
    expectedBought:=1
    if saleTime==345600||farmerFertilizerPurchase(f,item){expectedBought=0}
    if bought!=expectedBought||sold!=1||npcCoinRemaining(f,saleTime)!=npcDailyCoinLimit-sell{panic("NPC resale quota accounting: "+role+"/"+item)}
    if sellProduce(f,item,1,saleTime)==""||f.coins!=100-buy+sell||issuedCoin!=beforeIssued+int64(sell)||spentCoin!=beforeSpent+int64(buy){panic("NPC resale replay: "+role+"/"+item)}
   }
  }
 }else{
  for _,item:=range []string{"grass","fiber","flower","herbal","coffee","honey","beeswax","henManure","cowManure"}{
   if npcPrice(item,true)!=0||npcPrice(item,false)!=0||!tradeItem(item){panic("market-only quote: "+item)}
   f:=&farm{profession:role,coins:100}
   count:=stock(f,item)
   if count==nil{panic("market-only stock: "+item)}
   *count=1
   beforeIssued,beforeSpent:=issuedCoin,spentCoin
   if buySupply(f,item,1,300000)==""||sellProduce(f,item,1,300000)==""||f.coins!=100||*count!=1||issuedCoin!=beforeIssued||spentCoin!=beforeSpent{panic("market-only NPC rejection: "+role+"/"+item)}
  }
 }
}
func LocalTestNPCEconomy(cur realm){
 localTestCafeScale()
 localTestCapitalRecovery()
 localTestFoodDemand()
 oldIssued,oldDay,oldPaid:=issuedCoin,cafeBudgetDay,cafeBudgetPaid
 defer func(){issuedCoin=oldIssued;cafeBudgetDay=oldDay;cafeBudgetPaid=oldPaid}()
 cafeBudgetDay=0;cafeBudgetPaid=0
 f:=&farm{profession:"Chef",breakfast:6,bread:3,parts:2,wood:2}
 f.cafe.open=true;f.cafe.prices[cafeItemIndex("bread")]=30
 if npcPrice("eggs",true)!=15||npcPrice("eggs",false)!=13||npcPrice("milk",true)!=18||npcPrice("milk",false)!=16{panic("candidate price schedule")}
 if npcPrice("wheat",true)!=7||npcPrice("wheat",false)!=6||npcPrice("corn",true)!=8||npcPrice("corn",false)!=7{panic("staple price schedule")}
 for _,item:=range []string{"eggs","milk","wheat","corn","vegetables","pumpkin"}{
  if npcPrice(item,true)<=npcPrice(item,false){panic("NPC round trip spread: "+item)}
 }
 if npcPrice("bread",false)<=2*npcPrice("wheat",true)||npcPrice("breakfast",false)<=npcPrice("wheat",true)+npcPrice("eggs",true)+npcPrice("milk",true)||npcPrice("soup",false)<=2*npcPrice("vegetables",true)+npcPrice("milk",true){panic("negative basic recipe input margin")}
 if sellProduce(f,"breakfast",5,100)!="NPC daily Coin budget exceeded"||f.breakfast!=6||f.coins!=0||issuedCoin!=oldIssued{panic("oversize sale must be atomic")}
 if sellProduce(f,"breakfast",4,100)!=""||npcCoinRemaining(f,100)!=32{panic("commodity budget")}
 if serveCafeNPC(f,"bread",30,100)!=""||f.coins!=238||npcCoinRemaining(f,100)!=2{panic("shared Cafe budget")}
 if sellProduce(f,"wood",2,101)!=""||f.coins!=240||npcCoinRemaining(f,101)!=0||issuedCoin!=oldIssued+240{panic("exact daily cap")}
 if sellProduce(f,"parts",1,102)!="NPC daily Coin budget exceeded"||serveCafeNPC(f,"bread",30,220)==""||f.parts!=2||f.bread!=2||issuedCoin!=oldIssued+240{panic("cross-channel budget bypass")}
 if npcCoinRemaining(f,86400)!=240||sellProduce(f,"parts",1,86400)!=""||npcCoinRemaining(f,86400)!=230{panic("UTC budget reset")}
 // Check the reverse channel order as well: Cafe payment consumes the
 // allowance before a commodity sale, and a rejected sale changes nothing.
 g:=&farm{profession:"Chef",breakfast:6,bread:2,parts:1,wood:2}
 g.cafe.open=true;g.cafe.prices[cafeItemIndex("bread")]=30
 if serveCafeNPC(g,"bread",30,86400)!=""||npcCoinRemaining(g,86400)!=210{panic("Cafe first budget")}
 if sellProduce(g,"breakfast",5,86401)!="NPC daily Coin budget exceeded"||g.breakfast!=6||g.coins!=30{panic("Cafe first rejection")}
 if sellProduce(g,"breakfast",4,86401)!=""||sellProduce(g,"wood",2,86401)!=""||g.coins!=240||npcCoinRemaining(g,86401)!=0{panic("Cafe first exact cap")}
 // Admission cannot promise an already-unpayable ticket. A pending ticket
 // is still unpaid and must be revalidated if another sale spends the cap.
 q:=&farm{profession:"Chef",bread:3,breakfast:5,wood:2}
 q.cafe.open=true;q.cafe.prices[cafeItemIndex("bread")]=30
 ticket,err:=queueCafeNPC(q,"bread",30,172800)
 if err!=""||ticket<=0||q.coins!=0||q.bread!=3{panic("queue must not issue Coin")}
 if sellProduce(q,"breakfast",4,172801)!=""||sellProduce(q,"bread",1,172801)!=""||sellProduce(q,"wood",2,172801)!=""{panic("intervening commodity sale")}
 beforeIssued:=issuedCoin
 if serveCafeTicket(q,ticket,172830)==""||q.bread!=2||q.coins!=240||issuedCoin!=beforeIssued{panic("stale queued budget must reject atomically")}
 beforeSequence:=q.cafe.seatSequence
 if _,err:=queueCafeNPC(q,"bread",30,172900);err==""||q.cafe.seatSequence!=beforeSequence{panic("exhausted budget queue")}
 // Common no-Coin recovery uses the existing wood action and NPC sale.
 // There is no additional grant, nor bypass of existing cooldown or quotas.
 oldSpent:=spentCoin
 defer func(){spentCoin=oldSpent}()
 for _,role:=range []string{"Farmer","Rancher","Chef","Craftsman"}{
  recovery:=&farm{profession:role,energy:100,satiety:100,hydration:100,happiness:100}
  beforeIssued=issuedCoin
  if gatherWood(recovery,200000)!=""||recovery.wood!=2||gatherWood(recovery,200000)==""{panic("wood recovery cooldown: "+role)}
  if issuedCoin!=beforeIssued||sellProduce(recovery,"wood",2,200000)!=""||recovery.coins!=2||recovery.wood!=0||issuedCoin!=beforeIssued+2||npcCoinRemaining(recovery,200000)!=238{panic("wood recovery accounting: "+role)}
 }

 // Organic fertilizer closes a real cross-profession material loop.
 // Synthetic stocks are isolated; compost uses the actual production
 // helper and the fallback uses the actual NPC settlement/accounting.
 if npcPrice("fertilizer",true)!=5||npcPrice("fertilizer",false)!=3||!tradeItem("fertilizer"){panic("fertilizer price and trade")}
 compost:=&farm{profession:"Rancher",henManure:1,cowManure:2,energy:100,satiety:100,hydration:100,happiness:100}
 beforeIssued=issuedCoin
 if startCompost(compost,1,2,300000)!=""||compost.henManure!=0||compost.cowManure!=0||collectCompost(compost,300059)==""{panic("compost input and timer")}
 if collectCompost(compost,300060)!=""||compost.fertilizer!=3||collectCompost(compost,300061)==""||issuedCoin!=beforeIssued{panic("compost output and replay")}
 if sellProduce(compost,"fertilizer",3,300061)!=""||compost.coins!=9||compost.fertilizer!=0||npcCoinRemaining(compost,300061)!=231{panic("compost fallback revenue")}
 grower:=&farm{profession:"Farmer",coins:20,energy:100,satiety:100,hydration:100,happiness:100}
 beforeIssued=issuedCoin
 beforeSpent:=spentCoin
 if buySupply(grower,"fertilizer",2,300061)!=""||grower.coins!=10||grower.fertilizer!=2||spentCoin!=beforeSpent+10{panic("Farmer fallback acquisition")}
 if sellProduce(grower,"fertilizer",1,300062)!=""||grower.coins!=13||grower.fertilizer!=1||issuedCoin!=beforeIssued+3{panic("fertilizer resale must lose Coin")}
 // A low-fertility wheat plot can recover and produce its fertilized yield.
 // This checks the actual yield and soil helpers, not an assumed cash grant.
 grower.soil[0]=30
 dry:=plot{ready:300100,kind:"wheat"}
 if landCropYield(grower,0,&dry,300100)!=1{panic("depleted soil yield")}
 dry.fertilized=true
 if landCropYield(grower,0,&dry,300100)!=3{panic("fertilized wheat yield")}
 finishSoil(grower,0,true)
 if soilFertility(grower,0)!=39{panic("soil recovery")}
 if farmerFertilizerRemaining(grower,300063)!=2||grower.npcBought!=0{panic("maintenance quota must survive same-day sale")}
 if buySupply(grower,"fertilizer",3,300063)==""||grower.fertilizer!=1||grower.coins!=13{panic("maintenance quota oversize")}
 if buySupply(grower,"fertilizer",2,300063)!=""||grower.fertilizer!=3||grower.coins!=3||farmerFertilizerRemaining(grower,300063)!=0{panic("maintenance quota exact")}
 if buySupply(grower,"fertilizer",1,300063)==""||grower.fertilizer!=3{panic("maintenance quota exhausted")}
 if farmerFertilizerRemaining(grower,345600)!=4||farmerFertilizerRemaining(compost,300063)!=0{panic("maintenance UTC rollover and role")}
 quotaProbe:=&farm{profession:"Farmer",coins:100}
 if buySupply(quotaProbe,"seed",12,300000)!=""||buySupply(quotaProbe,"seed",1,300000)==""{panic("general purchase cap")}
 if buySupply(quotaProbe,"fertilizer",4,300000)!=""||quotaProbe.npcBought!=12||farmerFertilizerRemaining(quotaProbe,300000)!=0{panic("independent paid fertilizer cap")}
 if sellProduce(quotaProbe,"fertilizer",1,300001)!=""||farmerFertilizerRemaining(quotaProbe,300001)!=0{panic("sale must not reset maintenance allowance")}
 if buySupply(quotaProbe,"fertilizer",1,345600)!=""||quotaProbe.npcBought!=0||farmerFertilizerRemaining(quotaProbe,345600)!=3{panic("next-day independent cap")}
 saleProbe:=&farm{profession:"Farmer",wheat:29}
 if sellProduce(saleProbe,"wheat",29,300000)==""||saleProbe.wheat!=29{panic("Farmer unit cap atomic rejection")}
 if sellProduce(saleProbe,"wheat",28,300000)!=""||saleProbe.coins!=168||saleProbe.wheat!=1||npcCoinRemaining(saleProbe,300000)!=72{panic("Farmer unit cap exact")}
 if sellProduce(saleProbe,"wheat",1,300000)==""{panic("Farmer unit cap exhausted")}
 // Check every NPC-supported land crop against canonical seed and sale
 // economics. Market-only crops stay unknown instead of free.
 for _,item:=range []string{"wheat","corn","vegetables","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin","herbal","coffee","grass","flower","fiber"}{
  terms:=landCropSpec(item)
  if terms.yield<=0||npcPrice(terms.seed,true)<=0{panic("crop catalog: "+item)}
  price:=npcPrice(item,false)
  if terms.seedPrice!=npcPrice(terms.seed,true)||terms.sellPrice!=price{panic("crop terms and transaction price disagree: "+item)}
  if price>0&&(price*terms.yield<=npcPrice(terms.seed,true)||npcPrice(item,true)<=price){panic("crop margin or NPC resale spread: "+item)}
 }
 // All 24 canonical dishes: known reference costs must have a positive
 // ingredient margin at the NPC ceiling. Unknown market-only inputs stay
 // explicit, never free. Existing daily and global caps remain unchanged.
 known,unknown:=0,0
 for _,item:=range cafeItems{
  cost,ok:=cafeReferenceCost(item)
  ceiling:=cafeNPCPriceCap(item)
  if ceiling<=0||ceiling>cafeMaxMenuPrice||ceiling>cafeNPCDailyCoinLimit{panic("invalid Cafe ceiling: "+item)}
  if ok{known++;if ceiling<=cost{panic("negative Cafe ingredient margin: "+item)}}else{unknown++}
 }
 if known!=21||unknown!=3{panic("Cafe reference coverage")}
 if CafeEconomyQuote("pizza")!="v1|41|50"||CafeEconomyQuote("sandwich")!="v1|52|60"||CafeEconomyQuote("honeyDrink")!="v1|-1|8"||CafeEconomyQuote("water")!="invalid"{panic("Cafe quote parity")}
 if NPCEconomyExposure()!="v1|52|240|240|0"{panic("NPC exposure must reflect the new cap")}
 if FarmerEconomyQuote("wheat")!="v1|4|6|2|45"||FarmerEconomyQuote("pumpkin")!="v1|12|10|2|80"||FarmerEconomyQuote("fiber")!="v1|6|-1|3|140"||FarmerEconomyQuote("fiberSeed")!="invalid"{panic("Farmer quote parity")}
 if RancherEconomyQuote("hen","corn")!="v1|1|8|13|2|120"||RancherEconomyQuote("hen","wheat")!="v1|2|14|13|2|120"||RancherEconomyQuote("hen","poultryFeed")!="v1|1|8|13|2|120"||RancherEconomyQuote("cow","corn")!="v1|2|16|16|2|120"||RancherEconomyQuote("cow","grass")!="v1|2|-1|16|2|120"||RancherEconomyQuote("cow","wheat")!="invalid"{panic("Rancher quote parity")}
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
 if CraftsmanEconomyQuote("parts")!="v1|2|10|1|60"||CraftsmanEconomyQuote("furniture")!="v1|13|22|1|60"||CraftsmanEconomyQuote("ironIngot")!="v1|11|-1|1|90"||CraftsmanEconomyQuote("cloth")!="v1|-1|-1|1|60"||CraftsmanEconomyQuote("bread")!="invalid"{panic("Craftsman quote parity")}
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
if [[ "${1:-v015}" == economy ]]; then
 for key in freshfarmer freshrancher freshchef freshcraft; do
  printf 'local-ci-only-password\nlocal-ci-only-password\n' | gnokey -home "$home" -insecure-password-stdin add "$key" >/dev/null 2>&1
  printf -v "$key" '%s' "$(address "$key")"
  [[ "${!key}" == g1* ]]
 done
fi
# The signed fixture increases package storage beyond the default 100 GNOT
# deposit. Pinned gnodev supports per-package deposit via -paths query.
# This is a localhost-only package deposit ceiling, not a public fee quote.
gnodev local -C "$node_dir" -paths "$world?deposit=150000000ugnot" -home "$home" -chain-id "$chain" -node-rpc-listener 127.0.0.1:26669 -interactive=false -no-web -no-watch -without-quarantined-examples=true -empty-blocks=true >"$work/node.log" 2>&1 &
node_pid=$!
query(){ gnokey -home "$home" -remote "$rpc" query -data "$1" vm/qeval; }
ready=false
for _ in $(seq 1 60); do
 if ! kill -0 "$node_pid" 2>/dev/null; then tail -n 50 "$work/node.log" >&2; exit 1; fi
 if curl -fsS --max-time 3 "$rpc/status" 2>/dev/null | grep -q "$chain" && query "$world.FarmCount()" 2>/dev/null | grep -Fq '(0 int)' && query "$market.ListingCount()" 2>/dev/null | grep -Fq '(0 int)'; then ready=true; break; fi
 sleep 1
done
[[ "$ready" == true ]] || { query "$world.FarmCount()" >&2 || true; query "$market.ListingCount()" >&2 || true; tail -n 50 "$work/node.log" >&2; exit 1; }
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
 for role in Farmer Rancher Chef Craftsman; do
  for group in 0 1 2 3; do
   tx a "$world" LocalTestNPCRoundTrips -args "$role" -args "$group"
   echo "PASS NPC resale shard $role/$group"
  done
 done
 tx a "$world" LocalTestNPCEconomy
 same "$world.FarmCount()" '(0 int)'
 same "$world.NPCQuote(\"bread\")" 'v1|0|30'
 echo "PASS candidate NPC prices, shared daily Coin limit, reset and all-role resale accounting"
 # Collect exact read-only quote strings from the disposable VM.
 quote(){
  local value
  value="$(query "$world.$2" | grep -oE 'v1(\|-?[0-9]+)+')"
  [[ "$value" =~ ^v1(\|-?[0-9]+)+$ ]]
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
  quote wood_npc 'NPCQuote("wood")'
  quote fertilizer_npc 'NPCQuote("fertilizer")'
  quote fertilizer_limit 'LocalEconomyFertilizerLimit()'
  quote food_effects 'LocalEconomyFoodEffects()'
  quote food_recovery 'FoodRecoveryTerms()'
  for crop in wheat corn vegetables tomato cabbage carrot lettuce bellPepper pumpkin herbal coffee grass flower fiber; do
   quote "crop_$crop" "FarmerEconomyQuote(\"$crop\")"
  done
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
if [[ "${1:-v015}" == economy ]]; then
 {
  quote starter_farmer "LocalEconomyStarter(\"$a\")"
  quote starter_rancher "LocalEconomyStarter(\"$b\")"
  quote starter_chef "LocalEconomyStarter(\"$c\")"
  quote starter_craftsman "LocalEconomyStarter(\"$d\")"
 } >>"$report/economy-quotes.tsv"
 python3 "$root/tools/tests/contracts/gno/economy-starter.py" "$report/economy-quotes.tsv" "$report/economy-starter.json"
 python3 "$root/tools/tests/contracts/gno/economy-food.py" "$report/economy-quotes.tsv" "$report/economy-starter.json" "$report/economy-food.json"
 python3 "$root/tools/tests/contracts/gno/economy-price-sweep.py" "$report/economy-food.json" "$report/economy-price-sweep.json"
 python3 "$root/tools/tests/contracts/gno/economy-capital.py" "$report/economy-quotes.tsv" "$report/economy-starter.json" "$report/economy-food.json" "$report/economy-capital.json"
fi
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
if [[ "${1:-v015}" == economy ]]; then
 same "$world.FoodRecoveryTerms()" 'v1|15|60|20'
 deny 'buy or eat prepared food' d "$world" Recover -args basicMeal
 same "$world.Needs(\"$d\")" 'v1|97,99,98'
 tx d "$world" Recover -args water
 same "$world.Needs(\"$d\")" 'v1|97,99,100'
 tx d "$world" Recover -args rest
 same "$world.Needs(\"$d\")" 'v1|100,99,100'
else
 tx d "$world" Recover -args basicMeal
 same "$world.Needs(\"$d\")" 'v1|97,100,98'
 tx d "$world" Recover -args water
 same "$world.Needs(\"$d\")" 'v1|97,100,100'
 tx d "$world" Recover -args rest
 same "$world.Needs(\"$d\")" 'v1|100,100,100'
fi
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


# Signed P2P settlement with explicit local-only input stocks and the funded
# role fixtures above. This is a market accounting test, not a production or
# demand forecast. No public token, wallet or contract is touched.
if [[ "${1:-v015}" == economy ]]; then
 for key in a b c d; do
  tx "$key" "$world" LocalTestEconomyTradeInput
 done
 snap(){
  quote snapshot "LocalTestEconomyTradeSnapshot(\"$1\",\"$2\")" | cut -f2
 }
 trade(){
  local buyer="$1" seller="$2" item="$3" qty="$4" price="$5"
  local buyer_addr="${!buyer}" seller_addr="${!seller}"
  local b0 s0 b1 s1 b2 s2 supply id
  b0="$(snap "$buyer_addr" "$item")"
  s0="$(snap "$seller_addr" "$item")"
  supply="$(query "$world.CoinSupply()")"
  tx "$buyer" "$world" CreateOrder -args "$item" -args "$qty" -args "$price" -args 600
  id="$(query "$world.OrderCount()" | sed -nE 's/.*\(([0-9]+) int\).*/\1/p')"
  [[ "$id" =~ ^[1-9][0-9]*$ ]]
  b1="$(snap "$buyer_addr" "$item")"
  s1="$(snap "$seller_addr" "$item")"
  [[ "$s1" == "$s0" ]]
  tx "$seller" "$world" AcceptOrder -args "$id"
  tx "$seller" "$world" DeliverOrder -args "$id"
  b2="$(snap "$buyer_addr" "$item")"
  s2="$(snap "$seller_addr" "$item")"
  [[ "$(query "$world.CoinSupply()")" == "$supply" ]]
  python3 - "$b0" "$b1" "$b2" "$s0" "$s2" "$qty" "$price" <<'PY'
import sys
def parse(raw):
    v=raw.split("|")
    assert v[0]=="v1" and len(v)==7,raw
    return list(map(int,v[1:]))
b0,b1,b2,s0,s2=map(parse,sys.argv[1:6])
qty,price=map(int,sys.argv[6:])
assert [y-x for x,y in zip(b0,b1)]==[-price,price,0,0,0,qty],(b0,b1)
assert [y-x for x,y in zip(b0,b2)]==[-price,0,qty,0,0,0],(b0,b2)
assert [y-x for x,y in zip(s0,s2)]==[price,0,-qty,0,0,0],(s0,s2)
assert b0[0]+b0[1]+s0[0]+s0[1]==b2[0]+b2[1]+s2[0]+s2[1]
PY
  deny 'delivery unavailable' "$seller" "$world" DeliverOrder -args "$id"
  [[ "$(snap "$buyer_addr" "$item")" == "$b2" && "$(snap "$seller_addr" "$item")" == "$s2" ]]
  [[ "$(query "$world.CoinSupply()")" == "$supply" ]]
  echo "PASS P2P $seller -> $buyer: $qty $item for $price Coin, conserved stock, escrow, quotas and supply"
 }
 # Bundle prices strictly improve both NPC alternatives for staples.
 # A 13-Coin wheat order buys two units: seller earns >12 and buyer pays <14.
 trade c a wheat 2 13
 trade b a corn 2 15
 trade c b eggs 2 28
 trade a b fertilizer 1 4
 # Parts and bread lack NPC buy quotes; these are illustrative voluntary
 # prices, not guaranteed demand or a proven buyer-side price advantage.
 trade c d parts 1 11
 trade d c bread 1 31
 echo "PASS signed four-profession trade matrix without extra Coin issuance"

 # Actual production and consumption chain, after the accounting matrix.
 # Existing wallets are locally funded and may have paid-pack facilities.
 # Do not credit these as free-starter affordability evidence.
 qty(){ local version balance locked stock bought sold reserved; IFS='|' read -r version balance locked stock bought sold reserved <<<"$(snap "$1" "$2")"; [[ "$version" == v1 ]]; printf '%s\n' "$stock"; }
 satiety(){ query "$world.Needs(\"$1\")" | grep -oE 'v1\|[0-9]+,[0-9]+,[0-9]+' | cut -d, -f2; }
 # Saturate the existing general NPC acquisition allowance; P2P sourcing
 # must still be permitted. The NPC purchase remains a real Coin sink.
 IFS='|' read -r version remaining_buy remaining_sale reset <<<"$(quote quota "NPCQuota(\"$c\")" | cut -f2)"
 if (( remaining_buy > 0 )); then
  tx c "$world" BuySupply -args wheat -args "$remaining_buy"
 fi
 deny 'NPC supply limit or invalid item' c "$world" BuySupply -args wheat -args 1
 supply="$(query "$world.CoinSupply()")"
 harvested_before="$(qty "$a" wheat)"
 tx a "$world" PlantLandCrop -args 0 -args wheat
 tx a "$world" Water -args 0
 sleep 60
 tx a "$world" HarvestWheatWithStraw -args 0
 harvested_after="$(qty "$a" wheat)"
 (( harvested_after - harvested_before >= 2 ))
 [[ "$(query "$world.CoinSupply()")" == "$supply" ]]
 trade c a wheat 2 13
 # Four real bread jobs: three parallel slots, then one more job.
 wheat_before="$(qty "$c" wheat)"
 bread_before="$(qty "$c" bread)"
 for slot in 0 1 2; do tx c "$world" StartRecipe -args "$slot" -args bread; done
 sleep 60
 for slot in 0 1 2; do tx c "$world" FinishMeal -args "$slot"; done
 tx c "$world" StartRecipe -args 0 -args bread
 sleep 60
 tx c "$world" FinishMeal -args 0
 [[ "$(qty "$c" wheat)" == "$((wheat_before-8))" && "$(qty "$c" bread)" == "$((bread_before+4))" ]]
 tx c "$world" SetCafeMenu -args bread -args 22
 # Cafe was opened during the first signed production test. Opening it
 # twice correctly rejects; verify the existing state instead.
 same "$world.CafeState(\"$c\")" 'v1|true|'
 for key in a b d; do
  owner="${!key}"
  b0="$(snap "$owner" bread)"; s0="$(snap "$c" bread)"
  hungry="$(satiety "$owner")"
  (( hungry < 100 ))
  tx "$key" "$world" BuyCafeMeal -args "$c" -args bread -args 22
  b1="$(snap "$owner" bread)"; s1="$(snap "$c" bread)"
  tx "$key" "$world" EatFood -args bread
  b2="$(snap "$owner" bread)"
  full="$(satiety "$owner")"
  python3 - "$b0" "$b1" "$b2" "$s0" "$s1" "$hungry" "$full" <<'PY'
import sys
def values(raw):
    v=raw.split("|")
    assert v[0]=="v1" and len(v)==7,raw
    return list(map(int,v[1:]))
b0,b1,b2,s0,s1=map(values,sys.argv[1:6])
hungry,full=map(int,sys.argv[6:])
assert [y-x for x,y in zip(b0,b1)]==[-22,0,1,0,0,0]
assert [y-x for x,y in zip(b0,b2)]==[-22,0,0,0,0,0]
assert [y-x for x,y in zip(s0,s1)]==[22,0,-1,0,0,0]
assert full==min(100,hungry+30)
PY
 done
 own_before="$(snap "$c" bread)"
 hungry="$(satiety "$c")"
 (( hungry < 100 ))
 tx c "$world" EatFood -args bread
 own_after="$(snap "$c" bread)"
 full="$(satiety "$c")"
 python3 - "$own_before" "$own_after" "$hungry" "$full" <<'PY'
import sys
a,b=[list(map(int,s.split("|")[1:])) for s in sys.argv[1:3]]
assert [y-x for x,y in zip(a,b)]==[0,0,-1,0,0,0]
assert int(sys.argv[4])==min(100,int(sys.argv[3])+30)
PY
 [[ "$(qty "$c" bread)" == "$bread_before" ]]
 [[ "$(query "$world.CoinSupply()")" == "$supply" ]]
 echo "PASS actual wheat harvest, P2P input after exhausted NPC quota, four bread jobs and all-role food consumption"

 # Genuine free-starter affordability check, no local Coin/stock helper,
 # paid pack, expanded warehouse, or allowance top-up for these accounts.
 balance(){ local version coin rest; IFS='|' read -r version coin rest <<<"$(snap "$1" bread)"; [[ "$version" == v1 ]]; printf '%s\n' "$coin"; }
 for spec in freshfarmer:Farmer freshrancher:Rancher freshchef:Chef freshcraft:Craftsman; do
  key="${spec%:*}"; role="${spec#*:}"; owner="${!key}"
  tx "$key" "$world" CreateCharacter -args "Food$role" -args male -args 1
  tx "$key" "$world" StartProfession -args "$role"
  [[ "$(balance "$owner")" == 20 && "$(qty "$owner" bread)" == 0 ]]
 done
 supply="$(query "$world.CoinSupply()")"
 [[ "$(qty "$freshchef" wheat)" -ge 6 ]]
 for slot in 0 1 2; do tx freshchef "$world" StartRecipe -args "$slot" -args bread; done
 declare -A starter_wood
 for key in freshfarmer freshrancher freshcraft; do
  owner="${!key}"
  starter_wood[$key]="$(qty "$owner" wood)"
  tx "$key" "$world" GatherWood
  [[ "$(qty "$owner" wood)" == "$((starter_wood[$key]+2))" && "$(balance "$owner")" == 20 ]]
 done
 sleep 60
 for slot in 0 1 2; do tx freshchef "$world" FinishMeal -args "$slot"; done
 [[ "$(qty "$freshchef" bread)" == 3 && "$(balance "$freshchef")" == 20 ]]
 tx freshchef "$world" SetCafeMenu -args bread -args 22
 tx freshchef "$world" SetCafeOpen -args true
 for key in freshfarmer freshrancher freshcraft; do
  owner="${!key}"; b0="$(snap "$owner" bread)"; s0="$(snap "$freshchef" bread)"
  deny 'cafe purchase unavailable' "$key" "$world" BuyCafeMeal -args "$freshchef" -args bread -args 22
  [[ "$(snap "$owner" bread)" == "$b0" && "$(snap "$freshchef" bread)" == "$s0" ]]
  [[ "$(query "$world.CoinSupply()")" == "$supply" ]]
 done
 tx freshchef "$world" SetCafeMenu -args bread -args 16
 for key in freshfarmer freshrancher freshcraft; do
  owner="${!key}"
  [[ "$(satiety "$owner")" == 99 ]]
  tx "$key" "$world" BuyCafeMeal -args "$freshchef" -args bread -args 16
  [[ "$(balance "$owner")" == 4 && "$(qty "$owner" bread)" == 1 ]]
  tx "$key" "$world" EatFood -args bread
  [[ "$(qty "$owner" bread)" == 0 && "$(satiety "$owner")" == 100 ]]
 done
 [[ "$(balance "$freshchef")" == 68 && "$(qty "$freshchef" bread)" == 0 ]]
 [[ "$(query "$world.CoinSupply()")" == "$supply" ]]
 # Leftover Coin is only 4; this verifies the existing recovery route,
 # not that 4 Coin is sufficient for every profession's next input bill.
 for key in freshfarmer freshrancher freshcraft; do
  owner="${!key}"
  tx "$key" "$world" SellProduce -args wood -args 2
  [[ "$(balance "$owner")" == 6 && "$(qty "$owner" wood)" == "${starter_wood[$key]}" ]]
  echo "PASS $key: sold exactly two gathered wood; preserved starter stock"
 done
 python3 - "$supply" "$(query "$world.CoinSupply()")" <<'PY'
import re,sys
def supply(raw):
    return list(map(int,re.search(r'v1\|([0-9]+)\|([0-9]+)\|([0-9]+)',raw).groups()))
a,b=map(supply,sys.argv[1:])
assert [y-x for x,y in zip(a,b)]==[6,0,6],(a,b)
PY
 echo "PASS free-starter food affordability, insufficient balance rollback and bounded capital recovery"

 # Continue chronologically with actual liquid balances, not reset wallets.
 # A starter inventory is not a recurring source of free ingredients.
 IFS='|' read -r version feed_qty feed_cost rest <<<"$(quote hen 'RancherEconomyQuote("hen","wheat")' | cut -f2)"
 [[ "$version" == v1 && "$feed_qty" == 2 && "$feed_cost" == 14 ]]
 ranch_cash="$(balance "$freshrancher")"
 [[ "$ranch_cash" == 6 && "$ranch_cash" -lt "$feed_cost" ]]
 echo "DIAGNOSTIC Rancher: cash=$ranch_cash, replacement feed=$feed_cost, shortfall=$((feed_cost-ranch_cash)); existing starter feed not counted as cash"

 # Chef replaces the wheat used for one meal at actual NPC cost, then
 # produces and consumes a meal with no artificial stock or Coin grant.
 chef_cash="$(balance "$freshchef")"
 chef_wheat="$(qty "$freshchef" wheat)"
 chef_supply="$(query "$world.CoinSupply()")"
 tx freshchef "$world" BuySupply -args wheat -args 2
 [[ "$(balance "$freshchef")" == "$((chef_cash-14))" && "$(qty "$freshchef" wheat)" == "$((chef_wheat+2))" ]]
 python3 - "$chef_supply" "$(query "$world.CoinSupply()")" <<'PY'
import re,sys
def supply(raw):
    return list(map(int,re.search(r'v1\|([0-9]+)\|([0-9]+)\|([0-9]+)',raw).groups()))
a,b=map(supply,sys.argv[1:])
assert [y-x for x,y in zip(a,b)]==[0,14,-14],(a,b)
PY
 chef_supply="$(query "$world.CoinSupply()")"
 tx freshchef "$world" StartRecipe -args 0 -args bread
 sleep 46
 tx freshchef "$world" FinishMeal -args 0
 [[ "$(qty "$freshchef" wheat)" == "$chef_wheat" && "$(qty "$freshchef" bread)" == 1 ]]
 tx freshchef "$world" EatFood -args bread
 [[ "$(qty "$freshchef" bread)" == 0 && "$(balance "$freshchef")" == 54 ]]
 [[ "$(query "$world.CoinSupply()")" == "$chef_supply" ]]
 echo "PASS Chef paid replacement ingredients and self-consumed one meal; cash=54 (not net profit)"

 # Compare cheaper valid feed alternatives rather than treating wheat as
 # the minimum replacement bill. Corn is an actual NPC input, not a grant.
 IFS='|' read -r version corn_qty corn_cost rest <<<"$(quote hen_corn 'RancherEconomyQuote("hen","corn")' | cut -f2)"
 [[ "$version" == v1 && "$corn_qty" == 1 && "$corn_cost" == 8 ]]
 ranch_wood="$(qty "$freshrancher" wood)"
 tx freshrancher "$world" GatherWood
 [[ "$(qty "$freshrancher" wood)" == "$((ranch_wood+2))" ]]
 tx freshrancher "$world" SellProduce -args wood -args 2
 [[ "$(balance "$freshrancher")" == 8 && "$(qty "$freshrancher" wood)" == "$ranch_wood" ]]
 corn_before="$(qty "$freshrancher" corn)"
 tx freshrancher "$world" BuySupply -args corn -args 1
 [[ "$(balance "$freshrancher")" == 0 && "$(qty "$freshrancher" corn)" == "$((corn_before+1))" ]]
 echo "PASS Rancher can fund one cheaper hen corn input after two wood sales; no cash reserve remains"

 # Actual free-starter Farmer harvest, followed by a recurring Chef input
 # purchase and meal. Preserve at least one wheat seed purchase in cash.
 supply="$(query "$world.CoinSupply()")"
 farmer_wheat="$(qty "$freshfarmer" wheat)"
 tx freshfarmer "$world" PlantLandCrop -args 0 -args wheat
 tx freshfarmer "$world" Water -args 0
 sleep 60
 tx freshfarmer "$world" HarvestWheatWithStraw -args 0
 (( $(qty "$freshfarmer" wheat) - farmer_wheat >= 2 ))
 [[ "$(query "$world.CoinSupply()")" == "$supply" ]]
 trade freshchef freshfarmer wheat 2 13
 [[ "$(balance "$freshfarmer")" == 19 && "$(balance "$freshchef")" == 41 ]]
 chef_wheat="$(qty "$freshchef" wheat)"
 tx freshchef "$world" StartRecipe -args 0 -args bread
 sleep 46
 tx freshchef "$world" FinishMeal -args 0
 [[ "$(qty "$freshchef" wheat)" == "$((chef_wheat-2))" && "$(qty "$freshchef" bread)" == 1 ]]
 tx freshchef "$world" SetCafeMenu -args bread -args 15
 tx freshfarmer "$world" BuyCafeMeal -args "$freshchef" -args bread -args 15
 tx freshfarmer "$world" EatFood -args bread
 [[ "$(balance "$freshfarmer")" == 4 && "$(balance "$freshchef")" == 56 ]]
 [[ "$(qty "$freshfarmer" bread)" == 0 && "$(qty "$freshchef" bread)" == 0 ]]
 [[ "$(query "$world.CoinSupply()")" == "$supply" ]]
 echo "PASS recurring P2P wheat-to-bread cycle: Farmer retains 4 Coin, Chef direct margin 2 Coin, no issuance"
 # The example is not a price recommendation: NPC bread sale at 30
 # remains a better alternative if available, and care/time are excluded.

 # Use the actual purchased corn on the Rancher's own managed starter hen.
 # Water and manure collection are real actions, not assumed care fees.
 hen_id="$(query "$world.AssetPortfolio(\"$freshrancher\")" | grep -oE '[0-9]+,hen,' | cut -d, -f1)"
 [[ "$hen_id" =~ ^[1-9][0-9]*$ ]]
 same "$world.LivestockStatus($hen_id)" 'v1|hen|'
 supply="$(query "$world.CoinSupply()")"
 ranch_water="$(qty "$freshrancher" water)"
 ranch_corn="$(qty "$freshrancher" corn)"
 ranch_eggs="$(qty "$freshrancher" eggs)"
 ranch_manure="$(qty "$freshrancher" henManure)"
 ranch_fertilizer="$(qty "$freshrancher" fertilizer)"
 tx freshrancher "$world" FillLivestockWater -args hen -args 1
 [[ "$(qty "$freshrancher" water)" == "$((ranch_water-1))" ]]
 tx freshrancher "$world" WaterLivestock -args "$hen_id"
 tx freshrancher "$world" FeedLivestock -args "$hen_id" -args corn
 [[ "$(qty "$freshrancher" corn)" == "$((ranch_corn-1))" && "$(balance "$freshrancher")" == 0 ]]
 # Overlap the Craftsman job with animal production; both must use real stock.
 craft_wood="$(qty "$freshcraft" wood)"
 craft_parts="$(qty "$freshcraft" parts)"
 tx freshcraft "$world" StartCraft -args 0 -args parts
 [[ "$(qty "$freshcraft" wood)" == "$((craft_wood-2))" ]]
 sleep 65
 tx freshrancher "$world" CollectAnimalManure -args "$hen_id"
 [[ "$(qty "$freshrancher" henManure)" == "$((ranch_manure+1))" ]]
 deny 'animal manure unavailable' freshrancher "$world" CollectAnimalManure -args "$hen_id"
 tx freshrancher "$world" CollectHen -args "$hen_id"
 [[ "$(qty "$freshrancher" eggs)" == "$((ranch_eggs+2))" ]]
 # Check the actual recorded compost deadline against the local chain clock.
 # Never retry a state-changing call or alter the production timer.
 wait_chain_deadline(){
  local deadline="$1" label="$2" attempts="$3" now=0 i
  [[ "$deadline" =~ ^[1-9][0-9]*$ && "$attempts" =~ ^[1-9][0-9]*$ ]]
  for ((i=0;i<attempts;i++)); do
   now="$(curl -fsS --max-time 3 "$rpc/status" | python3 -c 'import sys,json,datetime; t=json.load(sys.stdin)["result"]["sync_info"]["latest_block_time"]; print(int(datetime.datetime.fromisoformat(t.replace("Z","+00:00")).timestamp()))')"
   if (( now >= deadline+1 )); then
    echo "$label ready at chain time $now (deadline=$deadline)"
    return 0
   fi
   sleep 1
  done
  echo "$label deadline not reached: chain=$now ready=$deadline" >&2
  return 1
 }
 wait_compost(){
  local owner="$1" expected="$2" state ready amount warehouse cap used
  state="$(query "$world.CompostState(\"$owner\")" | grep -oE 'v1(\|[0-9]+){7}')"
  IFS='|' read -r version pending_hen pending_cow stored_hen stored_cow ready amount fertilizer <<<"$state"
  [[ "$version" == v1 && "$amount" == "$expected" && "$ready" =~ ^[1-9][0-9]*$ ]]
  warehouse="$(query "$world.BusinessState(\"$owner\")" | grep -oE '[0-9]+(,[0-9]+){5}')"
  IFS=',' read -r cap used rest <<<"$warehouse"
  echo "COMPOST deadline=$ready amount=$amount warehouse=$used/$cap"
  [[ "$cap" =~ ^[0-9]+$ && "$used" =~ ^[0-9]+$ && "$((cap-used))" -ge "$expected" ]]
  wait_chain_deadline "$ready" COMPOST 85
 }
 tx freshrancher "$world" StartCompost -args 1 -args 0
 [[ "$(qty "$freshrancher" henManure)" == "$ranch_manure" ]]
 tx freshcraft "$world" FinishCraft -args 0
 [[ "$(qty "$freshcraft" parts)" == "$((craft_parts+1))" && "$(balance "$freshcraft")" == 6 ]]
 wait_compost "$freshrancher" 1
 tx freshrancher "$world" CollectCompost
 [[ "$(qty "$freshrancher" fertilizer)" == "$((ranch_fertilizer+1))" ]]
 deny 'compost not ready or warehouse full' freshrancher "$world" CollectCompost
 [[ "$(query "$world.CoinSupply()")" == "$supply" ]]
 tx freshrancher "$world" SellProduce -args eggs -args 2
 tx freshrancher "$world" SellProduce -args fertilizer -args 1
 [[ "$(balance "$freshrancher")" == 29 && "$(qty "$freshrancher" eggs)" == "$ranch_eggs" && "$(qty "$freshrancher" fertilizer)" == "$ranch_fertilizer" ]]
 python3 - "$supply" "$(query "$world.CoinSupply()")" <<'PY'
import re,sys
def supply(raw):
    return list(map(int,re.search(r'v1\|([0-9]+)\|([0-9]+)\|([0-9]+)',raw).groups()))
a,b=map(supply,sys.argv[1:])
assert [y-x for x,y in zip(a,b)]==[29,0,29],(a,b)
PY
 trade freshrancher freshcraft parts 1 11
 [[ "$(balance "$freshrancher")" == 18 && "$(balance "$freshcraft")" == 17 && "$(qty "$freshcraft" parts)" == "$craft_parts" ]]
 echo "PASS managed hen, manure compost and actual Craftsman parts trade: paid corn 8, NPC gross 29, parts transfer 11; not net parity"

 # Continue with the owned managed cow, purchased feed and an actual paid
 # repair. No fresh wallet, stock injection or extra Coin funding.
 cow_id="$(query "$world.AssetPortfolio(\"$freshrancher\")" | grep -oE '[0-9]+,cow,' | cut -d, -f1)"
 bucket_id="$(query "$world.RanchEquipmentState(\"$freshrancher\")" | grep -oE '[0-9]+,milkBucket,' | cut -d, -f1)"
 [[ "$cow_id" =~ ^[1-9][0-9]*$ && "$bucket_id" =~ ^[1-9][0-9]*$ ]]
 same "$world.LivestockStatus($cow_id)" 'v1|cow|'
 durability(){ query "$world.ToolDurability(\"$1\")" | sed -nE 's/.*\(([0-9]+) int\).*/\1/p'; }
 bucket_before="$(durability "$bucket_id")"
 [[ "$bucket_before" == 10 ]]
 supply="$(query "$world.CoinSupply()")"
 ranch_corn="$(qty "$freshrancher" corn)"
 ranch_water="$(qty "$freshrancher" water)"
 ranch_milk="$(qty "$freshrancher" milk)"
 ranch_manure="$(qty "$freshrancher" cowManure)"
 ranch_fertilizer="$(qty "$freshrancher" fertilizer)"
 tx freshrancher "$world" BuySupply -args corn -args 2
 [[ "$(balance "$freshrancher")" == 2 && "$(qty "$freshrancher" corn)" == "$((ranch_corn+2))" ]]
 tx freshrancher "$world" FillLivestockWater -args cow -args 1
 [[ "$(qty "$freshrancher" water)" == "$((ranch_water-1))" ]]
 tx freshrancher "$world" WaterLivestock -args "$cow_id"
 tx freshrancher "$world" FeedLivestock -args "$cow_id" -args corn
 [[ "$(qty "$freshrancher" corn)" == "$ranch_corn" ]]
 # Produce the repair component in parallel, consuming two actual wood.
 craft_wood="$(qty "$freshcraft" wood)"
 craft_parts="$(qty "$freshcraft" parts)"
 tx freshcraft "$world" StartCraft -args 0 -args parts
 [[ "$(qty "$freshcraft" wood)" == "$((craft_wood-2))" ]]
 sleep 65
 tx freshrancher "$world" CollectAnimalManure -args "$cow_id"
 [[ "$(qty "$freshrancher" cowManure)" == "$((ranch_manure+2))" ]]
 tx freshrancher "$world" StartCompost -args 0 -args 2
 [[ "$(qty "$freshrancher" cowManure)" == "$ranch_manure" ]]
 tx freshcraft "$world" FinishCraft -args 0
 [[ "$(qty "$freshcraft" parts)" == "$((craft_parts+1))" ]]
 sleep 65
 tx freshrancher "$world" CollectCow -args "$cow_id"
 [[ "$(qty "$freshrancher" milk)" == "$((ranch_milk+2))" && "$(durability "$bucket_id")" == 9 ]]
 wait_compost "$freshrancher" 2
 tx freshrancher "$world" CollectCompost
 [[ "$(qty "$freshrancher" fertilizer)" == "$((ranch_fertilizer+2))" ]]
 tx freshrancher "$world" SellProduce -args milk -args 2
 tx freshrancher "$world" SellProduce -args fertilizer -args 2
 [[ "$(balance "$freshrancher")" == 40 && "$(qty "$freshrancher" milk)" == "$ranch_milk" && "$(qty "$freshrancher" fertilizer)" == "$ranch_fertilizer" ]]
 python3 - "$supply" "$(query "$world.CoinSupply()")" <<'PY'
import re,sys
def supply(raw):
    return list(map(int,re.search(r'v1\|([0-9]+)\|([0-9]+)\|([0-9]+)',raw).groups()))
a,b=map(supply,sys.argv[1:])
assert [y-x for x,y in zip(a,b)]==[38,16,22],(a,b)
PY
 # Voluntary illustrative service price, not a new default or policy.
 tx freshcraft "$world" SetWorkshopRepairPrice -args 12
 repair_quote="$(query "$world.WorkshopRepairQuote(\"$freshcraft\",\"$bucket_id\")" | grep -oE 'v1\|[^|"]+\|[0-9]+\|[0-9]+\|[0-9]+\|[0-9]+\|[0-9]+')"
 IFS='|' read -r version maker tid price nonce uses max_uses <<<"$repair_quote"
 [[ "$version" == v1 && "$maker" == "$freshcraft" && "$tid" == "$bucket_id" && "$price" == 12 && "$nonce" =~ ^[0-9]+$ && "$uses" == 9 && "$max_uses" == 50 ]]
 supply="$(query "$world.CoinSupply()")"
 tx freshrancher "$world" BuyWorkshopRepair -args "$freshcraft" -args "$tid" -args "$price" -args "$nonce" -args "$uses"
 [[ "$(durability "$tid")" == 19 && "$(balance "$freshrancher")" == 28 && "$(balance "$freshcraft")" == 29 && "$(qty "$freshcraft" parts)" == "$craft_parts" ]]
 before_buyer="$(snap "$freshrancher" parts)"
 before_maker="$(snap "$freshcraft" parts)"
 deny 'repair quote unavailable' freshrancher "$world" BuyWorkshopRepair -args "$freshcraft" -args "$tid" -args "$price" -args "$nonce" -args "$uses"
 [[ "$(snap "$freshrancher" parts)" == "$before_buyer" && "$(snap "$freshcraft" parts)" == "$before_maker" && "$(durability "$tid")" == 19 ]]
 [[ "$(query "$world.CoinSupply()")" == "$supply" ]]
 echo "PASS managed cow and paid workshop repair: corn 16, milk/compost gross 38, repair 12, ten restored charges; not net parity"

 # Finance the first hive from genuine production, with no Coin top-up.
 # Farmer's previous four-Coin reserve cannot yet buy the flower seed.
 supply="$(query "$world.CoinSupply()")"
 deny 'insufficient coin or inventory limit' freshfarmer "$world" BuySupply -args flowerSeed -args 1
 [[ "$(balance "$freshfarmer")" == 4 && "$(query "$world.CoinSupply()")" == "$supply" ]]
 tx freshfarmer "$world" GatherWood
 tx freshfarmer "$world" SellProduce -args wood -args 2
 farmer_flowers="$(qty "$freshfarmer" flower)"
 tx freshfarmer "$world" BuySupply -args flowerSeed -args 1
 [[ "$(balance "$freshfarmer")" == 1 ]]
 tx freshfarmer "$world" PlantLandCrop -args 0 -args flower
 tx freshfarmer "$world" Water -args 0
 # WaterLivestock enforces the previous 300-second cooldown even when
 # production and compost have completed. Read the authoritative deadline.
 hen_status="$(query "$world.LivestockStatus($hen_id)" | grep -oE 'v1\|hen\|[0-9,]+\|(true|false)(\|[0-9]+){5}')"
 IFS='|' read -r version kind care_stats sick ready manure_ready manure_amount fed_until watered_until <<<"$hen_status"
 [[ "$version" == v1 && "$kind" == hen && "$sick" == false && "$ready" == 0 && "$manure_ready" == 0 && "$watered_until" =~ ^[1-9][0-9]*$ && "$fed_until" =~ ^[1-9][0-9]*$ ]]
 hen_deadline="$watered_until"
 if (( fed_until > hen_deadline )); then hen_deadline="$fed_until"; fi
 wait_chain_deadline "$hen_deadline" "second hen care" 85
 # An additional hen cycle consumes one remaining starter poultry feed.
 # Its replacement cost is not zero even though this wallet already owns it.
 ranch_eggs="$(qty "$freshrancher" eggs)"
 ranch_feed="$(qty "$freshrancher" poultryFeed)"
 ranch_manure="$(qty "$freshrancher" henManure)"
 tx freshrancher "$world" FillLivestockWater -args hen -args 1
 tx freshrancher "$world" WaterLivestock -args "$hen_id"
 tx freshrancher "$world" FeedLivestock -args "$hen_id" -args poultryFeed
 [[ "$(qty "$freshrancher" poultryFeed)" == "$((ranch_feed-1))" ]]
 sleep 130
 tx freshfarmer "$world" Harvest -args 0
 (( $(qty "$freshfarmer" flower) - farmer_flowers >= 2 ))
 tx freshrancher "$world" CollectAnimalManure -args "$hen_id"
 [[ "$(qty "$freshrancher" henManure)" == "$((ranch_manure+1))" ]]
 tx freshrancher "$world" CollectHen -args "$hen_id"
 [[ "$(qty "$freshrancher" eggs)" == "$((ranch_eggs+2))" ]]
 # Previous signed run reached the shared NPC sale quota here.
 # Reject the oversized NPC sale without mutation, then use a real Chef order.
 supply="$(query "$world.CoinSupply()")"
 before_sale="$(snap "$freshrancher" eggs)"
 same "$world.NPCQuota(\"$freshrancher\")" 'v1|'
 deny 'NPC purchase limit or invalid item' freshrancher "$world" SellProduce -args eggs -args 2
 [[ "$(snap "$freshrancher" eggs)" == "$before_sale" && "$(query "$world.CoinSupply()")" == "$supply" ]]
 trade freshchef freshrancher eggs 2 28
 [[ "$(balance "$freshrancher")" == 56 && "$(balance "$freshchef")" == 28 ]]
 [[ "$(qty "$freshrancher" eggs)" == "$ranch_eggs" && "$(query "$world.CoinSupply()")" == "$supply" ]]
 echo "PASS NPC quota rejection and P2P egg sale: Rancher 28 revenue, Chef pays 2 less than NPC, no issuance"
 supply="$(query "$world.CoinSupply()")"
 tx freshrancher "$world" BuyBeehive
 tx freshrancher "$world" BuyBeeColony
 [[ "$(balance "$freshrancher")" == 18 ]]
 python3 - "$supply" "$(query "$world.CoinSupply()")" <<'PY'
import re,sys
def supply(raw):
    return list(map(int,re.search(r'v1\|([0-9]+)\|([0-9]+)\|([0-9]+)',raw).groups()))
a,b=map(supply,sys.argv[1:])
assert [y-x for x,y in zip(a,b)]==[0,38,-38],(a,b)
PY
 bee_id="$(query "$world.AssetPortfolio(\"$freshrancher\")" | grep -oE '[0-9]+,beeColony,' | cut -d, -f1)"
 hive_id="$(query "$world.ApiaryState(\"$freshrancher\")" | grep -oE '[0-9]+,0' | cut -d, -f1)"
 [[ "$bee_id" =~ ^[1-9][0-9]*$ && "$hive_id" =~ ^[1-9][0-9]*$ ]]
 tx freshrancher "$world" AssignColony -args "$bee_id" -args "$hive_id"
 supply="$(query "$world.CoinSupply()")"
 deny 'colony water unavailable' freshrancher "$world" FeedBeeColony -args "$bee_id"
 ranch_water="$(qty "$freshrancher" water)"
 tx freshrancher "$world" FillApiaryWater -args 1
 [[ "$(qty "$freshrancher" water)" == "$((ranch_water-1))" ]]
 deny 'flower unavailable' freshrancher "$world" FeedBeeColony -args "$bee_id"
 trade freshrancher freshfarmer flower 2 6
 [[ "$(balance "$freshfarmer")" == 7 && "$(balance "$freshrancher")" == 12 ]]
 ranch_flowers="$(qty "$freshrancher" flower)"
 ranch_honey="$(qty "$freshrancher" honey)"
 ranch_wax="$(qty "$freshrancher" beeswax)"
 tx freshrancher "$world" FeedBeeColony -args "$bee_id"
 [[ "$(qty "$freshrancher" flower)" == "$((ranch_flowers-1))" ]]
 deny 'colony production unavailable' freshrancher "$world" FeedBeeColony -args "$bee_id"
 sleep 95
 tx freshrancher "$world" CollectHoney -args "$bee_id"
 [[ "$(qty "$freshrancher" honey)" == "$((ranch_honey+2))" ]]
 deny 'honey unavailable' freshrancher "$world" CollectHoney -args "$bee_id"
 tx freshrancher "$world" CollectBeeswax -args "$bee_id"
 [[ "$(qty "$freshrancher" beeswax)" == "$((ranch_wax+1))" ]]
 deny 'wax unavailable' freshrancher "$world" CollectBeeswax -args "$bee_id"
 for item in honey beeswax; do
  [[ "$(quote "$item" "NPCQuote(\"$item\")" | cut -f2)" == 'v1|0|0' ]]
  before_sale="$(snap "$freshrancher" "$item")"
  deny 'NPC purchase limit or invalid item' freshrancher "$world" SellProduce -args "$item" -args 1
  [[ "$(snap "$freshrancher" "$item")" == "$before_sale" ]]
 done
 trade freshchef freshrancher honey 2 8
 [[ "$(balance "$freshrancher")" == 20 && "$(balance "$freshchef")" == 20 ]]
 chef_honey="$(qty "$freshchef" honey)"
 chef_water="$(qty "$freshchef" water)"
 chef_drinks="$(qty "$freshchef" honeyDrink)"
 tx freshchef "$world" StartRecipe -args 0 -args honeyDrink
 [[ "$(qty "$freshchef" honey)" == "$((chef_honey-1))" && "$(qty "$freshchef" water)" == "$((chef_water-1))" ]]
 sleep 46
 tx freshchef "$world" FinishMeal -args 0
 [[ "$(qty "$freshchef" honeyDrink)" == "$((chef_drinks+1))" ]]
 tx freshchef "$world" EatFood -args honeyDrink
 [[ "$(qty "$freshchef" honeyDrink)" == "$chef_drinks" && "$(balance "$freshchef")" == 20 ]]
 [[ "$(query "$world.CoinSupply()")" == "$supply" ]]
 echo "PASS apiary funded by actual production; Farmer flowers, honey to Chef, drink consumed, unsold wax, no P2P issuance"
fi
