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
 if f.equippedToolUses<=0{return base}
 f.equippedToolUses--
 return base-10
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
 f.vegetableSlots[slot]=cropSlot{};f.vegetables+=n
 return ""
}
func PlantVegetables(cur realm,slot int){f:=requireFarm(caller(cur));must(plantVegetables(f,slot,time.Now().Unix()));work(f)}
func FertilizeVegetables(cur realm,slot int){f:=requireFarm(caller(cur));must(fertilizeVegetables(f,slot,time.Now().Unix()));work(f)}
func HarvestVegetables(cur realm,slot int){owner:=caller(cur);f:=requireFarm(owner);now:=time.Now().Unix();must(harvestVegetables(f,slot,now));work(f);award(owner,0,2,now)}

// Basic bread and breakfast are open to all. Soup is a licensed Chef recipe.
// All inputs are checked before charging maintenance or consuming stock.
func startRecipe(f *farm,slot int,item string,now int64) string {
 wheat,eggs,milk,veg:=0,0,0,0
 duration:=int64(60)
 switch item {
 case "breakfast":wheat=1;eggs=1;milk=1
 case "bread":wheat=2;duration=45
 case "soup":veg=2;milk=1;duration=75;if !licensed(f,"Chef"){return "commercial recipe requires Chef"}
 default:return "invalid meal recipe"
 }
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
 var installed *int
 limit:=0
 switch item{
 case "fence":installed=&f.placedFences;limit=12
 case "furniture":installed=&f.placedFurniture;limit=6
 default:return "invalid decoration"
 }
 n:=stock(f,item)
 if place{
  if *n<1||*installed>=limit{return "placement unavailable"}
  *n--;*installed++
 }else{
  if *installed<1||!canStore(f,1){return "removal unavailable"}
  *installed--;*n++
 }
 return ""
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
