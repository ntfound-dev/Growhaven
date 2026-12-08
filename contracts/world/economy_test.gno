package world_full

import "testing"

func TestSpecialization(t *testing.T) {
 a:=&farm{tutorialHarvested:true,tutorialSold:true,energy:100,satiety:100,hydration:100,coins:20,cornSeeds:3}
 b:=&farm{tutorialHarvested:true,tutorialSold:true,energy:100,satiety:100,hydration:100,coins:20,corn:3}
 if selectProfession(a,"Farmer",100)!=""||selectProfession(b,"Rancher",100)!="" { t.Fatal("select role") }
 if selectProfession(a,"Rancher",100)=="" { t.Fatal("role changed") }
 if plantCorn(a,2,100)!=""||plantCorn(b,2,100)=="" { t.Fatal("commercial corn slots") }
 if feed(a,2,100)==""||feed(b,2,100)==""||b.corn!=3 { t.Fatal("primary Rancher must use managed NFT; no legacy feed charge") }
 // A paid generic job inherited from a previous version may still settle once.
 b.corn--;b.animalSlots[2]=160
 if harvestCorn(a,2,169)==""||harvestCorn(a,2,170)!=""||a.corn!=3 { t.Fatal("corn output") }
 if collect(b,2,159)==""||collect(b,2,160)!=""||b.corn!=2||b.eggs!=2||b.milk!=1||b.fertilizer!=0||b.pendingHenManure!=0||b.pendingCowManure!=0||collect(b,2,161)=="" { t.Fatal("legacy paid animal output and replay") }
 a.fertilizer=1
 if plantCorn(a,0,200)!=""||fertilizeCorn(a,0,201)!=""||fertilizeCorn(a,0,202)==""||harvestCorn(a,0,270)!=""||a.corn!=7 { t.Fatal("fertilizer effect") }
}
func TestMarketSettlement(t *testing.T) {
 a:=address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
 b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 claimFarm(a);claimFarm(b)
 fa:=requireFarm(a);fb:=requireFarm(b);fa.corn=3
 id,err:=createOrder(b,"corn",3,12,600,100)
 if err!=""||fb.coins!=8||fb.locked!=12 { t.Fatal("escrow") }
 if acceptOrder(b,id,101)==""||acceptOrder(a,id,101)!=""||acceptOrder(a,id,102)=="" { t.Fatal("accept guard") }
 if cancelOrder(b,id,102)==""||deliverOrder(b,id,103)=="" { t.Fatal("ownership guard") }
 fa.corn=2
 if deliverOrder(a,id,104)==""||fb.coins!=8||fb.locked!=12||fa.coins!=20||fa.corn!=2||fb.corn!=0 { t.Fatal("partial failed settlement") }
 fa.corn=3
 if deliverOrder(a,id,105)!=""||deliverOrder(a,id,106)=="" { t.Fatal("delivery/replay") }
 if fa.coins!=32||fb.coins!=8||fb.locked!=0||fa.corn!=0||fb.corn!=3||countActiveIDs(fb.buyerOrderIDs[:])!=0 { t.Fatal("conservation") }
 id,err=createOrder(b,"eggs",1,4,60,200)
 if err!=""||cancelOrder(a,id,201)==""||cancelOrder(b,id,201)!=""||cancelOrder(b,id,202)==""||fb.coins!=8 { t.Fatal("cancel/refund") }
 id,err=createOrder(b,"eggs",1,4,60,300)
 if err!=""||acceptOrder(a,id,301)!=""||expireOrder(id,359)==""||deliverOrder(a,id,360)==""||expireOrder(id,360)!=""||expireOrder(id,361)==""||fb.coins!=8||fb.locked!=0 { t.Fatal("expiry/refund") }
 if _,err:=createOrder(b,"corn",1,9,60,500);err=="" { t.Fatal("insufficient coin") }
}
func TestNPCQuotaAndRefundReserve(t *testing.T) {
 f:=&farm{energy:100,satiety:100,hydration:100,coins:100,corn:20}
 if sellProduce(f,"corn",12,100)!=""||sellProduce(f,"corn",1,100)==""||sellProduce(f,"corn",1,86500)!="" { t.Fatal("NPC quota") }
 f.coins=maxBalance-10;f.locked=10
 if sellProduce(f,"corn",1,86501)=="" { t.Fatal("refund capacity not reserved") }
 f.coins=100;f.locked=0
 if buySupply(f,"cornSeed",2,86501)!=""||f.cornSeeds!=2 { t.Fatal("NPC fallback") }
}

func TestV01EconomyAuditAndNPCPriceSpread(t *testing.T){
 items:=[]string{"seed","cornSeed","vegetableSeed","wheat","corn","eggs","milk","vegetables","wood","bread","breakfast","soup","tool","fence","parts","furniture","stone","ironOre","leather","sugarSyrup","animalMedicine","pesticide","cropMedicine","water","fertilizer"}
 for i:=0;i<namedCropCount;i++{r:=namedCrop(i);items=append(items,r.name,r.seed)}
 for _,item:=range items{
  buy,sell:=npcPrice(item,true),npcPrice(item,false)
  if buy>0&&sell>0&&buy<=sell{t.Fatal("NPC round-trip arbitrage",item)}
 }
 if maxNPCSalePrice()!=20||npcSaleLimit(&farm{profession:"Farmer"})!=24||npcSaleLimit(&farm{profession:"Craftsman"})!=12{t.Fatal("NPC exposure assumptions")}
 oldIssued,oldSpent,oldConverted,oldTotal:=issuedCoin,spentCoin,convertedCoin,total
 defer func(){issuedCoin=oldIssued;spentCoin=oldSpent;convertedCoin=oldConverted;total=oldTotal}()
 issuedCoin=1000;spentCoin=400;convertedCoin=100;total=10
 if EconomySupplyAudit()!="v1|1000|400|600|100|300"||NPCEconomyExposure()!="v1|20|480|240|4800"{t.Fatal("audit projections")}
 if recycleAvailable(25,0)!=75||recycleAvailable(15,0)!=45||recycleAvailable(10,0)!=30{t.Fatal("converted Coin must not finance recycled rewards")}
 f:=&farm{profession:"Farmer",coins:100}
 if buySupply(f,"wheat",2,100)!=""||sellProduce(f,"wheat",2,101)!=""||f.coins!=96||issuedCoin!=1012||spentCoin!=416{t.Fatal("round-trip costs Coin")}
}
