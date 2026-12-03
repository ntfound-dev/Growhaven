package world_full

import ("testing";"strings")

func TestSecondaryBusinessLifecycle(t *testing.T){
 oldSpent:=spentCoin;defer func(){spentCoin=oldSpent}()
 f:=&farm{profession:"Farmer",coins:300,energy:100,satiety:100,hydration:100,wheat:3,eggs:1,milk:1}
 if secondBusiness(f,"Chef",100)!=""||f.coins!=220||closeSecondBusiness(f,101)==""||replaceSecondBusiness(f,"Craftsman",101)==""{t.Fatal("initial secondary license")}
 if startMeal(f,1,200)!=""||f.coins!=218{t.Fatal("secondary batch fee")}
 if closeSecondBusiness(f,100+roleCooldown)==""||replaceSecondBusiness(f,"Craftsman",100+roleCooldown)==""{t.Fatal("unfinished secondary job")}
 if finishMeal(f,1,260)!=""||replaceSecondBusiness(f,"Craftsman",100+roleCooldown)!=""||f.coins!=138||f.breakfast!=1{t.Fatal("secondary switch preserves goods")}
 if closeSecondBusiness(f,100+2*roleCooldown)!=""||f.secondary!=""||f.coins!=138||secondBusiness(f,"Chef",101+2*roleCooldown)==""{t.Fatal("close without refund or bypass")}
 if secondBusiness(f,"Chef",100+3*roleCooldown)!=""||f.coins!=58||spentCoin-oldSpent!=242{t.Fatal("reopen cost")}
}

func TestDailyProductionAndNPCFallback(t *testing.T){
 oldDay,oldDaily,oldCommunity,oldIssued,oldSpent:=questDay,questPaid,communityPaid,issuedCoin,spentCoin
 defer func(){questDay=oldDay;questPaid=oldDaily;communityPaid=oldCommunity;issuedCoin=oldIssued;spentCoin=oldSpent}()
 questDay=0;questPaid=0;communityPaid=0
 f:=&farm{energy:100,satiety:100,hydration:100,seeds:2,coins:100}
 if completeQuest(f,"daily",100)==""{t.Fatal("unearned task")}
 plantCrop(f,0,100);harvestCrop(f,0,145)
 if dailyWorkProgress(f,145)!=1||completeQuest(f,"daily",145)==""{t.Fatal("first batch")}
 plantCrop(f,1,150);harvestCrop(f,1,195)
 if dailyWorkProgress(f,195)!=2||completeQuest(f,"daily",195)!=""||completeQuest(f,"daily",196)==""||f.wheat!=4||f.coins!=103{t.Fatal("verified production reward once")}
 if dailyWorkProgress(f,86500)!=0||completeQuest(f,"daily",86500)==""{t.Fatal("daily reset")}
 f.coins=100
 if buySupply(f,"seed",11,86500)!=""{t.Fatal("seed catalog")}
 buySeed(f,86500)
 if buySupply(f,"cornSeed",1,86500)==""||f.seeds!=12||f.coins!=52{t.Fatal("shared quota")}
 for _,item:=range [3]string{"bread","breakfast","soup"}{
  r:=recipeFor(item)
  rawSale:=r.wheat*npcPrice("wheat",false)+r.eggs*npcPrice("eggs",false)+r.milk*npcPrice("milk",false)+r.vegetables*npcPrice("vegetables",false)
  rawBuy:=r.wheat*npcPrice("wheat",true)+r.eggs*npcPrice("eggs",true)+r.milk*npcPrice("milk",true)+r.vegetables*npcPrice("vegetables",true)
  if npcPrice(item,false)<=rawSale||npcPrice(item,false)>=rawBuy{t.Fatal("recipe fallback spread")}
 }
}

func TestOverviewAndCatalog(t *testing.T){
 oldFarms,oldTotal,oldIssued:=farms,total,issuedCoin
 defer func(){farms=oldFarms;total=oldTotal;issuedCoin=oldIssued}()
 farms=make(map[address]*farm);total=0;issuedCoin=0
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")
 if FarmOverview(a)!="unclaimed"{t.Fatal("unclaimed overview")}
 claimFarm(a)
 overview:=FarmOverview(a)
 if len(strings.Split(overview,";"))!=25||!strings.Contains(overview,";inventory=v2||20,0,6,0,2,0,0,0,0")||!strings.Contains(overview,";visit=false;"){t.Fatal("overview schema")}
 if len(strings.Split(ItemCatalog(),"|"))!=18||!strings.Contains(ItemCatalog(),"|seed,4,0,false")||!strings.Contains(ItemCatalog(),"|bread,0,15,true"){t.Fatal("catalog schema")}
 if WorldRules()!="v1|60,12|40,48,240|50,6|86400"{t.Fatal("world rules")}
}
