package world_full

import "testing"

func TestV01FarmerNPCQuota(t *testing.T){
 old:=issuedCoin;defer func(){issuedCoin=old}()
 f:=&farm{profession:"Farmer",wheat:26}
 if sellProduce(f,"wheat",24,100)!=""||sellProduce(f,"wheat",1,101)==""||f.wheat!=2||f.coins!=144{t.Fatal("24 unit daily Farmer quota")}
 if sellProduce(f,"wheat",1,86500)!=""||f.wheat!=1{t.Fatal("UTC rollover")}
 r:=&farm{profession:"Rancher",wheat:24}
 if sellProduce(r,"wheat",13,100)==""||sellProduce(r,"wheat",12,100)!=""||sellProduce(r,"wheat",1,101)==""{t.Fatal("other professions remain at 12")}
 if npcPrice("fertilizer",true)!=0||npcPrice("fertilizer",false)!=0||!tradeItem("fertilizer"){t.Fatal("fertilizer player market only")}
}
func TestV01CompostConservation(t *testing.T){
 f:=&farm{profession:"Rancher",pendingHenManure:1,pendingCowManure:2,energy:100,satiety:100,hydration:100}
 if collectManure(f,"henManure",1)!=""||collectManure(f,"henManure",1)==""||collectManure(f,"cowManure",2)!=""||inventoryUsed(f)!=3{t.Fatal("manure settlement")}
 if startCompost(f,1,2,100)!=""||startCompost(f,1,2,101)==""||inventoryUsed(f)!=0||f.fertilizer!=0{t.Fatal("input conservation")}
 if collectCompost(f,159)==""||collectCompost(f,160)!=""||collectCompost(f,161)==""||f.fertilizer!=3||inventoryUsed(f)!=3{t.Fatal("compost settlement")}
 farmer:=&farm{profession:"Farmer",secondary:"Rancher",ownedHens:1,henManure:1,cowManure:2,pendingHenManure:1,compostReady:100,compostAmount:1,seeds:1,fertilizer:1}
 if collectManure(farmer,"henManure",1)==""||startCompost(farmer,1,2,100)==""||collectCompost(farmer,160)==""{t.Fatal("Farmer cannot process manure even with a secondary license or NFT")}
 plantCrop(farmer,0,200)
 if fertilizeWheat(farmer,0,201)!=""||farmer.fertilizer!=0{t.Fatal("Farmer applies fertilizer")}
 accrueManure(farmer,1,2)
 if farmer.pendingHenManure!=1||farmer.pendingCowManure!=0{t.Fatal("non-Rancher output does not accrue manure")}
 full:=&farm{profession:"Rancher",wood:48,compostAmount:2,compostReady:100,pendingCowManure:1}
 if collectCompost(full,100)==""||full.compostAmount!=2||collectManure(full,"cowManure",1)==""||full.pendingCowManure!=1{t.Fatal("full warehouse preserves outputs")}
 if canAccrueManure(&farm{profession:"Rancher",pendingHenManure:24},1,0){t.Fatal("bounded manure buffer")}
}
