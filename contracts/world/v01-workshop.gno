package world_full

import "strconv"

// The same Warehouse, market, barter and craft slots serve all workshop goods.
// Raw stone/ore/leather are limited NPC imports until their supply chains exist.
// Fiber is grown by Farmer; wood comes from the existing GatherWood action.
var workshopItems=[7]string{"stone","ironOre","leather","plank","ironIngot","cloth","leatherStrap"}
type workshopRecipe struct{
 seconds int64
 inputs [3]string
 amounts [3]int
}
func workshopItemIndex(item string)int{
 for i:=0;i<len(workshopItems);i++{if workshopItems[i]==item{return i}}
 return -1
}
func workshopRecipeFor(item string)workshopRecipe{
 switch item{
 case "plank":return workshopRecipe{45,[3]string{"wood"},[3]int{2}}
 case "ironIngot":return workshopRecipe{90,[3]string{"ironOre","wood"},[3]int{2,1}}
 case "cloth":return workshopRecipe{60,[3]string{"fiber"},[3]int{2}}
 case "leatherStrap":return workshopRecipe{45,[3]string{"leather"},[3]int{1}}
 // Professional equipment uses processed materials and the shared GH_TOOL ledger.
 case "hoe","sickle":return workshopRecipe{60,[3]string{"plank","ironIngot","parts"},[3]int{1,1,1}}
 case "wateringCan","sprayer":return workshopRecipe{75,[3]string{"ironIngot","leatherStrap","parts"},[3]int{1,1,2}}
 case "irrigationKit":return workshopRecipe{90,[3]string{"plank","ironIngot","parts"},[3]int{2,2,2}}
 case "manureShovel":return workshopRecipe{60,[3]string{"plank","ironIngot","parts"},[3]int{1,1,1}}
 case "milkBucket":return workshopRecipe{60,[3]string{"ironIngot","leatherStrap","parts"},[3]int{1,1,1}}
 case "eggBasket":return workshopRecipe{60,[3]string{"plank","cloth","parts"},[3]int{1,1,1}}
 case "beeSmoker":return workshopRecipe{75,[3]string{"ironIngot","leatherStrap","parts"},[3]int{1,1,2}}
 case "honeyExtractor":return workshopRecipe{120,[3]string{"plank","ironIngot","parts"},[3]int{2,3,4}}
 case "chefKnife","cookingPot":return workshopRecipe{60,[3]string{"plank","ironIngot","parts"},[3]int{1,1,1}}
 case "blender":return workshopRecipe{90,[3]string{"plank","ironIngot","parts"},[3]int{1,2,2}}
 case "oven","coffeeMachine":return workshopRecipe{120,[3]string{"plank","ironIngot","parts"},[3]int{2,3,4}}
 }
 return workshopRecipe{}
}
// Shared validation for individual and batch jobs. Legacy recipes keep their
// existing terms; new recipes draw from the same canonical item stock.
func craftInputsAvailable(f *farm,item string,count int)bool{
 if count<1||count>maxBusinessBatch{return false}
 w:=workshopRecipeFor(item)
 if w.seconds>0{
  for i:=0;i<len(w.inputs);i++{if w.amounts[i]==0{continue};n:=stock(f,w.inputs[i]);if n==nil||*n<w.amounts[i]*count{return false}}
  return true
 }
 r:=recipeFor(item);return r.role=="Craftsman"&&f.wood>=r.wood*count&&f.parts>=r.parts*count
}
func consumeCraftInputs(f *farm,item string){
 w:=workshopRecipeFor(item)
 if w.seconds>0{
  for i:=0;i<len(w.inputs);i++{if w.amounts[i]>0{n:=stock(f,w.inputs[i]);*n-=w.amounts[i]}}
  return
 }
 r:=recipeFor(item);f.wood-=r.wood;f.parts-=r.parts
}
// v2|item|Craftsman|true|seconds|ingredient,qty;...|outputQty
func WorkshopRecipeTerms(item string)string{
 r:=workshopRecipeFor(item);if r.seconds==0{return "invalid"}
 inputs:=""
 for i:=0;i<len(r.inputs);i++{if r.amounts[i]==0{continue};if inputs!=""{inputs+=";"};inputs+=r.inputs[i]+","+strconv.Itoa(r.amounts[i])}
 return "v2|"+item+"|Craftsman|true|"+strconv.FormatInt(r.seconds,10)+"|"+inputs+"|1"
}
func WorkshopInventory(owner address)string{
 f:=farms.get(owner);if f==nil{return "unclaimed"}
 out:="v1|wood,"+strconv.Itoa(f.wood)+"|parts,"+strconv.Itoa(f.parts)+"|fiber,"+strconv.Itoa(*stock(f,"fiber"))
 for i:=0;i<len(workshopItems);i++{out+="|"+workshopItems[i]+","+strconv.Itoa(f.workshopGoods[i])}
 return out
}
func WorkshopCatalog()string{
 out:="v1"
 for _,item:=range workshopItems{out+="|"+item+","+strconv.Itoa(npcPrice(item,true))+",0,true"}
 return out
}
func WorkshopEstateState(owner address)string{
 f:=farms.get(owner);if f==nil{return "unclaimed"};if f.profession!="Craftsman"{return "not-craftsman"}
 return "v1|"+strconv.Itoa(landSize(f))+"|"+strconv.Itoa(facility(f,"Craftsman"))+"|"+strconv.Itoa(capacity(f))+"|"+strconv.Itoa(inventoryUsed(f))
}
