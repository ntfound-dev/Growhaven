package world_full

import "testing"

func TestV01FarmerCare(t *testing.T) {
 f:=&farm{profession:"Farmer",energy:100,satiety:100,hydration:100,pesticide:1,cropMedicine:1,land:maxLand,seeds:1}
 plantCrop(f,23,1801)
 p:=f.plots[23]
 if weatherAt(1801)!="drought"||weatherAt(2701)!="heavyRain"{t.Fatal("weather")}
 if wheatBatch(f,"harvest",1<<23,1802)==""{t.Fatal("high slot not ready")}
 if treatField(f,"wheat",23,"pesticide",1802)!=""||treatField(f,"wheat",23,"pesticide",1803)==""||f.pesticide!=0{t.Fatal("pesticide replay")}
 if treatField(f,"wheat",23,"medicine",1803)!=""||f.cropMedicine!=0{t.Fatal("treatment")}
 if harvestWheatWithStraw(f,23,p.ready)!=""||f.wheat!=2||f.straw!=1||harvestWheatWithStraw(f,23,p.ready)==""{t.Fatal("single settlement")}
 if soilFertility(f,23)!=67{t.Fatal("soil lifecycle")}
 if wheatBatch(f,"plant",1<<24,2000)==""{t.Fatal("out of range")}
}
func TestV01FarmerWeatherAndGoods(t *testing.T) {
 f:=&farm{profession:"Farmer",energy:100,satiety:100,hydration:100,irrigationWater:6,pesticide:1,cropMedicine:1}
 f.namedSeeds[7]=1
 if plantVegetableKind(f,0,"coffee",1801)!=""{t.Fatal("coffee crop")}
 p:=f.vegetableSlots[0]
 now:=p.ready
 if fieldYield(f,maxLand,p.ready,p.watered,p.fertilized,p.care,3,now)!=2{t.Fatal("drought affects output")}
 if waterFarmerCrop(f,0,1802)!=""||treatField(f,"commercial",0,"pesticide",1803)!=""{t.Fatal("care")}
 if farmerBatchPreflight(f,"harvest","",1,now)!=""||harvestVegetables(f,0,now)!=""||*stock(f,"coffee")!=3||inventoryUsed(f)!=4{t.Fatal("water and pesticide protect harvest; shared inventory")}
 if !tradeItem("coffee")||tradeItem("coffeeSeed")||npcPrice("coffee",false)!=0||npcPrice("coffee",true)!=0{t.Fatal("market policy")}
 if vegetableTotal(f)!=0{t.Fatal("coffee is not soup vegetable")}
 full:=&farm{wood:46,plots:[maxLand]plot{{ready:100}}}
 if harvestWheatWithStraw(full,0,100)==""||full.plots[0].ready!=100||full.straw!=0{t.Fatal("combined warehouse cap")}
}

func TestV01UnifiedLand(t *testing.T){
 f:=&farm{profession:"Farmer",land:maxLand,energy:100,satiety:100,hydration:100,irrigationWater:6,fertilizer:1,seeds:1}
 f.namedSeeds[0]=2
 if landPlantBatch(f,"tomato",1<<22|1<<23,100)!=""||f.namedSeeds[0]!=0{t.Fatal("expanded mixed land")}
 if plantLandCrop(f,23,"wheat",101)==""||f.seeds!=1{t.Fatal("shared occupancy")}
 if fertilizeWheat(f,23,101)!=""||f.fertilizer!=0{t.Fatal("shared fertilizer")}
 waterCrop(f,22,102)
 if wheatBatch(f,"harvest",1<<22|1<<23,150)==""{t.Fatal("early mixed harvest")}
 if harvestWheatWithStraw(f,23,160)==""||f.straw!=0{t.Fatal("wrong crop straw")}
 if wheatBatch(f,"harvest",1<<22|1<<23,160)!=""{t.Fatal("aggregate harvest")}
 harvestCrop(f,22,160);harvestCrop(f,23,160)
 if f.namedProduce[0]!=7||f.wheat!=0||f.tutorialHarvested||f.plots[23].ready!=0{t.Fatal("typed output only")}
 if wheatBatch(f,"harvest",1<<23,161)==""{t.Fatal("replay")}
 if plantLandCrop(&farm{profession:"Chef",namedSeeds:[namedCropCount]int{1}},0,"tomato",100)==""{t.Fatal("Farmer role")}
 if plantLandCrop(f,24,"tomato",200)==""{t.Fatal("land bound")}
}

func TestV01IrrigationEquipment(t *testing.T){
 craft:=&farm{profession:"Craftsman",wood:4,parts:2,energy:100,satiety:100,hydration:100}
 if startCraft(craft,0,"irrigationKit",100)!=""||craft.wood!=0||craft.parts!=0||finishCraft(craft,0,189)==""||finishCraft(craft,0,190)!=""||craft.irrigationKits!=1||!tradeItem("irrigationKit"){t.Fatal("Craftsman recipe and stock")}
 if installIrrigation(craft)==""{t.Fatal("Farmer-only installation")}
 farmer:=&farm{profession:"Farmer",irrigationKits:2,seeds:3,irrigationWater:6,energy:100,satiety:100,hydration:100}
 if installIrrigation(farmer)!=""||installIrrigation(farmer)==""||farmer.irrigationKits!=1{t.Fatal("one installation")}
 plantCrop(farmer,0,100)
 waterCrop(farmer,0,101)
 if farmer.plots[0].ready!=125||!farmer.plots[0].care.irrigated||farmer.irrigationUses!=23||farmer.irrigationWater!=5{t.Fatal("water and equipment usage")}
 farmer.irrigationUses=1
 plantCrop(farmer,1,100);waterCrop(farmer,1,101)
 plantCrop(farmer,2,100);waterCrop(farmer,2,101)
 if farmer.irrigationUses!=0||farmer.plots[2].ready!=130||farmer.plots[2].care.irrigated||farmer.irrigationWater!=3{t.Fatal("fallback after wear")}
 if installIrrigation(farmer)!=""||farmer.irrigationKits!=0{t.Fatal("replacement")}
}
