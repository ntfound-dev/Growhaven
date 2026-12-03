package world_full

import (
 "strconv"
 "time"
)

// Equipment is fungible until equipped. Equipped charges are personal and
// cannot be sold or duplicated; each successful batch consumes one charge.
const toolCharges = 10
func equipTool(f *farm) string {
 if f.tools<1||f.equippedToolUses!=0{return "tool unavailable"}
 f.tools--;f.equippedToolUses=toolCharges
 return ""
}
func workDuration(f *farm,base int64) int64 {
 duration:=base
 if f.energy<20||f.satiety<20||f.hydration<20{duration+=10}
 if f.equippedToolUses>0{f.equippedToolUses--;duration-=10}
 return duration
}
func EquipTool(cur realm){must(equipTool(requireFarm(caller(cur))))}

// Vegetables share Farmer production capacity with corn.
func plantVegetables(f *farm,slot int,now int64) string {
 if !validSlot(f,"Farmer",slot)||f.vegetableSeeds<1||f.vegetableSlots[slot].ready!=0||f.cornSlots[slot].ready!=0{return "vegetable plant unavailable"}
 if err:=secondaryFee(f,"Farmer",slot);err!=""{return err}
 f.vegetableSeeds--
 f.vegetableSlots[slot]=cropSlot{ready:now+workDuration(f,55)}
 return ""
}
func fertilizeVegetables(f *farm,slot int,now int64) string {
 if !validSlot(f,"Farmer",slot)||f.fertilizer<1{return "fertilizer unavailable"}
 p:=&f.vegetableSlots[slot]
 if p.ready<=now||p.fertilized{return "fertilizer unavailable"}
 f.fertilizer--;p.fertilized=true
 return ""
}
func harvestVegetables(f *farm,slot int,now int64) string {
 if !validSlot(f,"Farmer",slot){return "invalid slot"}
 p:=f.vegetableSlots[slot]
 if p.ready==0||p.ready>now{return "vegetables not ready"}
 n:=2;if p.fertilized{n++}
 if !canStore(f,n){return "warehouse full"}
 f.vegetableSlots[slot]=cropSlot{};f.vegetables+=n;recordDailyWork(f,now)
 return ""
}
func PlantVegetables(cur realm,slot int){f:=requireFarm(caller(cur));must(plantVegetables(f,slot,time.Now().Unix()));work(f)}
func FertilizeVegetables(cur realm,slot int){f:=requireFarm(caller(cur));must(fertilizeVegetables(f,slot,time.Now().Unix()));work(f)}
func HarvestVegetables(cur realm,slot int){owner:=caller(cur);f:=requireFarm(owner);now:=time.Now().Unix();must(harvestVegetables(f,slot,now));work(f);award(owner,0,2,now)}

// Basic bread and breakfast are open to all. Soup is a licensed Chef recipe.
// All inputs are checked before charging maintenance or consuming stock.
func startRecipe(f *farm,slot int,item string,now int64) string {
 r:=recipeFor(item)
 if r.role!="Chef"{return "invalid meal recipe"}
 if r.commercial&&!licensed(f,"Chef"){return "commercial recipe requires Chef"}
 wheat,eggs,milk,veg,duration:=r.wheat,r.eggs,r.milk,r.vegetables,r.duration
 if slot<0||slot>=facility(f,"Chef")||f.chefJobs[slot]!=0||f.wheat<wheat||f.eggs<eggs||f.milk<milk||f.vegetables<veg{return "meal unavailable"}
 if err:=secondaryFee(f,"Chef",slot);err!=""{return err}
 f.wheat-=wheat;f.eggs-=eggs;f.milk-=milk;f.vegetables-=veg
 f.chefRecipes[slot]=item;f.chefJobs[slot]=now+workDuration(f,duration);work(f)
 return ""
}
func StartRecipe(cur realm,slot int,item string){must(startRecipe(requireFarm(caller(cur)),slot,item,time.Now().Unix()))}
func consumeFood(f *farm,item string) string {
 sat,hydr:=0,0
 switch item{
 case "bread":sat=30
 case "soup":sat=40;hydr=30
 case "breakfast":return consumeMeal(f)
 default:return "invalid food"
 }
 n:=stock(f,item)
 if n==nil||*n<1||(f.satiety==100&&(hydr==0||f.hydration==100)){return "food unavailable"}
 *n--;f.satiety=clampNeed(f.satiety+sat);f.hydration=clampNeed(f.hydration+hydr)
 return ""
}
func EatFood(cur realm,item string){must(consumeFood(requireFarm(caller(cur)),item))}

// Decorations are private farm improvements, not separately minted NFTs.
// Placing reserves an item; removal is atomic and requires storage capacity.
func changeDecoration(f *farm,item string,place bool) string{
 limit:=decorationLimit(item);if limit==0{return "invalid decoration"}
 for i:=0;i<limit;i++{if decorationOccupied(f,item,i)!=place{return changeDecorationAt(f,item,i,place)}}
 return "decoration unavailable"
}
func PlaceDecoration(cur realm,item string){must(changeDecoration(requireFarm(caller(cur)),item,true))}
func RemoveDecoration(cur realm,item string){must(changeDecoration(requireFarm(caller(cur)),item,false))}

func ExtendedInventory(owner address) string {
 f:=farms[owner];if f==nil{return "unclaimed"}
 return "v1|"+strconv.Itoa(f.vegetableSeeds)+","+strconv.Itoa(f.vegetables)+","+strconv.Itoa(f.bread)+","+strconv.Itoa(f.soup)+","+strconv.Itoa(f.parts)+","+strconv.Itoa(f.furniture)+","+strconv.Itoa(f.equippedToolUses)+","+strconv.Itoa(f.placedFences)+","+strconv.Itoa(f.placedFurniture)
}
func ExtendedProduction(owner address) string {
 f:=farms[owner];if f==nil{return "unclaimed"}
 out:="v1"
 for i:=0;i<maxFacility;i++ {
  p:=f.vegetableSlots[i]
  out+="|"+strconv.FormatInt(p.ready,10)+","+strconv.FormatBool(p.fertilized)+","+f.chefRecipes[i]+","+strconv.FormatInt(f.chefJobs[i],10)
 }
 return out
}

func decorationLimit(item string)int{
 switch item{case "fence":return 12;case "furniture":return 6}
 return 0
}
func decorationOccupied(f *farm,item string,slot int)bool{
 if item=="fence"{return f.fenceSlots[slot]};return f.furnitureSlots[slot]
}
func changeDecorationAt(f *farm,item string,slot int,place bool)string{
 if slot<0||slot>=decorationLimit(item)||decorationOccupied(f,item,slot)==place{return "invalid decoration slot"}
 n:=stock(f,item)
 var count *int
 if item=="fence"{count=&f.placedFences}else{count=&f.placedFurniture}
 if place{if *n<1{return "placement unavailable"};*n--;*count++}else{if !canStore(f,1)||*count<1{return "removal unavailable"};*n++;*count--}
 if item=="fence"{f.fenceSlots[slot]=place}else{f.furnitureSlots[slot]=place}
 return ""
}
func PlaceDecorationAt(cur realm,item string,slot int){must(changeDecorationAt(requireFarm(caller(cur)),item,slot,true))}
func RemoveDecorationAt(cur realm,item string,slot int){must(changeDecorationAt(requireFarm(caller(cur)),item,slot,false))}
func DecorationState(owner address)string{
 f:=farms[owner];if f==nil{return "unclaimed"}
 out:="v1|"
 for i:=0;i<12;i++{if f.fenceSlots[i]{out+="1"}else{out+="0"}}
 out+="|"
 for i:=0;i<6;i++{if f.furnitureSlots[i]{out+="1"}else{out+="0"}}
 return out
}
func repairTool(f *farm)string{
 if f.parts<1||f.equippedToolUses<1||f.equippedToolUses>5{return "repair unavailable"}
 f.parts--;f.equippedToolUses+=5;return ""
}
func RepairTool(cur realm){must(repairTool(requireFarm(caller(cur))))}

// Explicit irreversible disposal of available (never escrowed or installed)
// inventory. No Coin payout, prevents a full warehouse from trapping solo play.
func discardStock(f *farm,item string,n int)string{
 p:=stock(f,item)
 if p==nil||n<1||n>maxWarehouse||*p<n{return "discard unavailable"}
 *p-=n;return ""
}
func DiscardStock(cur realm,item string,n int){must(discardStock(requireFarm(caller(cur)),item,n))}
func NPCQuote(item string)string{
 return "v1|"+strconv.Itoa(npcPrice(item,true))+"|"+strconv.Itoa(npcPrice(item,false))
}
func NPCQuota(owner address)string{
 f:=farms[owner];if f==nil{return "unclaimed"}
 now:=time.Now().Unix();bought,sold:=quotas(f,now)
 return "v1|"+strconv.Itoa(npcBuyLimit-bought)+"|"+strconv.Itoa(npcSellLimit-sold)+"|"+strconv.FormatInt((now/86400+1)*86400,10)
}
func ProfessionTerms(owner address)string{
 f:=farms[owner];if f==nil{return "unclaimed"}
 return "v1|"+f.profession+"|"+f.secondary+"|"+strconv.FormatInt(f.roleChanged+roleCooldown,10)+"|"+strconv.Itoa(facility(f,"Farmer"))+","+strconv.Itoa(facility(f,"Rancher"))+","+strconv.Itoa(facility(f,"Chef"))+","+strconv.Itoa(facility(f,"Craftsman"))
}
func WarehouseState(owner address)string{
 f:=farms[owner];if f==nil{return "unclaimed"}
 return "v1|"+strconv.Itoa(capacity(f))+"|"+strconv.Itoa(inventoryUsed(f)-f.orderReserved-f.barterLocked)+"|"+strconv.Itoa(f.orderReserved)+"|"+strconv.Itoa(f.barterLocked)
}


// One recipe definition drives actual validation and public price/cost presentation.
type recipeSpec struct{
 role string
 commercial bool
 duration int64
 wheat,eggs,milk,vegetables,wood,parts int
}
func recipeFor(item string)recipeSpec{
 switch item{
 case "breakfast":return recipeSpec{role:"Chef",duration:60,wheat:1,eggs:1,milk:1}
 case "bread":return recipeSpec{role:"Chef",duration:45,wheat:2}
 case "soup":return recipeSpec{role:"Chef",commercial:true,duration:75,vegetables:2,milk:1}
 case "tool":return recipeSpec{role:"Craftsman",duration:60,wood:3}
 case "fence","parts":return recipeSpec{role:"Craftsman",duration:60,wood:2}
 case "furniture":return recipeSpec{role:"Craftsman",commercial:true,duration:60,wood:3,parts:1}
 }
 return recipeSpec{}
}
func RecipeTerms(item string)string{
 r:=recipeFor(item);if r.role==""{return "invalid"}
 return "v1|"+item+"|"+r.role+"|"+strconv.FormatBool(r.commercial)+"|"+strconv.FormatInt(r.duration,10)+"|"+strconv.Itoa(r.wheat)+","+strconv.Itoa(r.eggs)+","+strconv.Itoa(r.milk)+","+strconv.Itoa(r.vegetables)+","+strconv.Itoa(r.wood)+","+strconv.Itoa(r.parts)+"|1"
}
// Persistent nonmonetary achievements only; no Coin, NFT or external reward.
func Achievements(owner address)string{
 f:=farms[owner];if f==nil{return "unclaimed"}
 out:="v1"
 labels:=[10]string{"first-harvest","first-animal-output","village-contributor","first-meal","productive-owner","land-expansion","first-craft","weekly-top-farmer","weekly-top-rancher","weekly-top-community"}
 for i:=0;i<len(labels);i++{if f.achievements&(1<<i)!=0{out+="|"+labels[i]}}
 return out
}


// Complete versioned read facade: public scalar only, bounded by fixed farm limits.
// Each named section retains the legacy payload so clients need not infer fields
// from separate mutable RPC snapshots. No semicolon is accepted in stored names.
func FarmOverview(owner address)string{
 f:=farms[owner];if f==nil{return "unclaimed"}
 return "v1;inventory="+Inventory(owner)+";extended="+ExtendedInventory(owner)+";warehouse="+WarehouseState(owner)+";land="+LandState(owner)+";business="+BusinessState(owner)+";profession="+ProfessionTerms(owner)+";businessTerms="+BusinessTerms(owner)+";farmer="+FacilityState(owner,"Farmer")+";rancher="+FacilityState(owner,"Rancher")+";chef="+FacilityState(owner,"Chef")+";craftsman="+FacilityState(owner,"Craftsman")+";jobs="+ExtendedProduction(owner)+";needs="+Needs(owner)+";mood="+Happiness(owner)+";recovery="+RecoveryState(owner)+";npc="+NPCQuota(owner)+";daily="+DailyTask(owner)+";quest="+QuestState(owner)+";orders="+OrderCapacity(owner)+";assets="+OwnerAssets(owner)+";operators="+ApprovedOperators(owner)+";decor="+DecorationState(owner)+";visit="+strconv.FormatBool(f.allowVisits)+";achievements="+Achievements(owner)+";tutorial="+TutorialState(owner)+";irrigation="+IrrigationState(owner)
}
func ItemCatalog()string{
 items:=[17]string{"seed","wheat","cornSeed","corn","vegetableSeed","vegetables","eggs","milk","fertilizer","wood","breakfast","bread","soup","tool","parts","fence","furniture"}
 out:="v1"
 for i:=0;i<len(items);i++{item:=items[i];out+="|"+item+","+strconv.Itoa(npcPrice(item,true))+","+strconv.Itoa(npcPrice(item,false))+","+strconv.FormatBool(tradeItem(item))}
 return out
}
