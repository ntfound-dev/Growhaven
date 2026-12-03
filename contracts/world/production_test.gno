package world_full

import "testing"

func TestExtendedProduction(t *testing.T){
 f:=&farm{energy:100,satiety:100,hydration:100,profession:"Farmer",vegetableSeeds:2,fertilizer:1,tools:1,cornSeeds:1,wheat:4,eggs:1,milk:2,wood:8}
 if equipTool(f)!=""||equipTool(f)==""{t.Fatal("equipment")}
 if plantVegetables(f,0,100)!=""||f.vegetableSlots[0].ready!=145||f.equippedToolUses!=9{t.Fatal("vegetable duration")}
 if plantCorn(f,0,100)==""||f.cornSeeds!=1||f.equippedToolUses!=9{t.Fatal("shared slot")}
 if fertilizeVegetables(f,0,101)!=""||fertilizeVegetables(f,0,102)==""{t.Fatal("fertilizer replay")}
 if harvestVegetables(f,0,144)==""||harvestVegetables(f,0,145)!=""||harvestVegetables(f,0,146)==""||f.vegetables!=3{t.Fatal("vegetable settlement")}
 if startRecipe(f,0,"soup",200)==""||f.vegetables!=3||f.milk!=2{t.Fatal("licensed recipe")}
 if startRecipe(f,0,"bread",200)!=""||finishMeal(f,0,234)==""||finishMeal(f,0,235)!=""||f.bread!=1{t.Fatal("bread")}
 if consumeFood(f,"bread")!=""||consumeFood(f,"bread")==""{t.Fatal("consumption")}
 f.profession="Chef"
 if startRecipe(f,1,"soup",300)!=""||finishMeal(f,1,365)!=""||f.soup!=1||f.vegetables!=1||f.milk!=1{t.Fatal("soup")}
 f.profession="Craftsman"
 if startCraft(f,0,"parts",400)!=""||finishCraft(f,0,450)!=""||f.parts!=1{t.Fatal("parts")}
 if startCraft(f,0,"furniture",500)!=""||finishCraft(f,0,550)!=""||f.furniture!=1||f.parts!=0{t.Fatal("furniture")}
 if changeDecoration(f,"furniture",true)!=""||f.furniture!=0||f.placedFurniture!=1||changeDecoration(f,"furniture",true)==""{t.Fatal("placement")}
 if changeDecoration(f,"furniture",false)!=""||f.furniture!=1||f.placedFurniture!=0{t.Fatal("removal")}
 full:=&farm{energy:100,satiety:100,hydration:100,vegetables:baseWarehouse,placedFences:1,fenceSlots:[12]bool{true}}
 if changeDecoration(full,"fence",false)==""||full.placedFences!=1{t.Fatal("capacity")}
}

func TestNamedCropLifecycle(t *testing.T){
 oldIssued,oldSpent:=issuedCoin,spentCoin
 defer func(){issuedCoin=oldIssued;spentCoin=oldSpent}()
 f:=&farm{profession:"Farmer",coins:100,energy:100,satiety:100,hydration:100,irrigationWater:6,fertilizer:1,cornSeeds:1}
 for i:=0;i<6;i++{
  r:=namedCrop(i);now:=int64(100+i*100)
  if buySupply(f,r.seed,1,now)!=""||plantVegetableKind(f,0,r.name,now)!=""||plantCorn(f,0,now)==""{t.Fatal("seed and shared slot")}
  if waterFarmerCrop(f,0,now+1)!=""||waterFarmerCrop(f,0,now+2)==""{t.Fatal("shared irrigation")}
  expected:=r.yield
  if i==0{if fertilizeVegetables(f,0,now+2)!=""{t.Fatal("fertilize")};expected++}
  if harvestVegetables(f,0,now+r.duration-16)==""||harvestVegetables(f,0,now+r.duration-15)!=""||harvestVegetables(f,0,now+r.duration)==""||f.namedProduce[i]!=expected{t.Fatal("typed harvest and replay")}
 }
 if f.irrigationWater!=0||f.vegetables!=0||f.cornSeeds!=1||!tradeItem("pumpkin")||tradeItem("pumpkinSeed")||CropTerms("pumpkin")!="v1|pumpkinSeed|8|11|80|2"{t.Fatal("typed catalogue")}
 before:=inventoryUsed(f)
 if sellProduce(f,"tomato",1,800)!=""||inventoryUsed(f)!=before-1||f.namedProduce[0]!=3{t.Fatal("typed NPC sale")}
 if discardStock(f,"carrot",1)!=""||f.namedProduce[2]!=2{t.Fatal("typed disposal")}
 f.profession="Chef";f.milk=1
 if startRecipe(f,0,"soup",900)!=""||f.namedProduce[0]!=1||f.vegetables!=0||finishMeal(f,0,975)!=""||f.soup!=1{t.Fatal("named soup ingredients")}
 full:=&farm{profession:"Farmer",energy:100,satiety:100,hydration:100,parts:48}
 full.vegetableSlots[0]=cropSlot{kind:"pumpkin",ready:100}
 if harvestVegetables(full,0,100)==""||full.vegetableSlots[0].ready!=100||full.namedProduce[5]!=0{t.Fatal("full warehouse preserves crop")}
}
