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
