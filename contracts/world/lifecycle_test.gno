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
 if len(strings.Split(overview,";"))!=32||!strings.Contains(overview,";inventory=v2||20,0,6,0,2,0,0,0,0")||!strings.Contains(overview,";visit=false;"){t.Fatal("overview schema")}
 if len(strings.Split(ItemCatalog(),"|"))!=30||!strings.Contains(ItemCatalog(),"|seed,4,0,false")||!strings.Contains(ItemCatalog(),"|bread,0,15,true"){t.Fatal("catalog schema")}
 if WorldRules()!="v1|60,12|40,48,240|50,6|86400"{t.Fatal("world rules")}
}

func TestTutorialUnlock(t *testing.T){
 oldIssued,oldSpent:=issuedCoin,spentCoin
 defer func(){issuedCoin=oldIssued;spentCoin=oldSpent}()
 f:=&farm{coins:20,seeds:1,energy:100,satiety:100,hydration:100}
 if selectProfession(f,"Chef",100)==""||f.profession!=""{t.Fatal("profession before tutorial")}
 if buySupply(f,"wheat",1,100)!=""||sellProduce(f,"wheat",1,101)!=""||f.tutorialSold||selectProfession(f,"Chef",101)==""{t.Fatal("purchased wheat cannot unlock")}
 plantCrop(f,0,110);harvestCrop(f,0,155)
 if !f.tutorialHarvested||f.tutorialSold||selectProfession(f,"Chef",155)==""{t.Fatal("harvest alone insufficient")}
 if sellProduce(f,"wheat",3,156)==""||f.tutorialSold{t.Fatal("failed sale unlock")}
 if sellProduce(f,"wheat",1,157)!=""||!f.tutorialSold||selectProfession(f,"Chef",158)!=""||f.roleChanged!=158{t.Fatal("valid tutorial unlock")}
 if selectProfession(f,"Farmer",159)==""{t.Fatal("cannot select again")}
}

func TestWeeklyLeaderboardAchievements(t *testing.T){
 oldFarms,oldBoard,oldWeek,oldIssued,oldSpent:=farms,board,boardWeek,issuedCoin,spentCoin
 defer func(){farms=oldFarms;board=oldBoard;boardWeek=oldWeek;issuedCoin=oldIssued;spentCoin=oldSpent}()
 farms=make(map[address]*farm);board=[3][10]rank{};boardWeek=-1
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf")
 farms[a]=&farm{};farms[b]=&farm{}
 award(a,0,5,100);award(b,0,3,101);award(b,1,2,102);award(a,2,1,103)
 finalizeBoard(104)
 if strings.Contains(Achievements(a),"weekly-top")||strings.Contains(Achievements(b),"weekly-top"){t.Fatal("early achievement")}
 finalizeBoard(weekSeconds)
 if !strings.Contains(Achievements(a),"weekly-top-farmer")||!strings.Contains(Achievements(a),"weekly-top-community")||!strings.Contains(Achievements(b),"weekly-top-rancher")||strings.Contains(Achievements(b),"weekly-top-farmer"){t.Fatal("weekly category winners")}
 beforeA,beforeB:=Achievements(a),Achievements(b)
 finalizeBoard(weekSeconds+1);finalizeBoard(2*weekSeconds)
 if Achievements(a)!=beforeA||Achievements(b)!=beforeB||issuedCoin!=oldIssued||spentCoin!=oldSpent{t.Fatal("replay, empty week or monetary reward")}
 award(b,0,1,2*weekSeconds+1);award(a,1,1,3*weekSeconds)
 if !strings.Contains(Achievements(b),"weekly-top-farmer")||strings.Contains(Achievements(a),"weekly-top-rancher"){t.Fatal("automatic finalization")}
}

func TestMarketTelemetry(t *testing.T){
 oldFarms,oldOrders,oldCount,oldActive,oldMetrics:=farms,orders,orderCount,activeOrders,marketMetricsByItem
 oldBoard,oldWeek,oldIssued,oldSpent:=board,boardWeek,issuedCoin,spentCoin
 defer func(){farms=oldFarms;orders=oldOrders;orderCount=oldCount;activeOrders=oldActive;marketMetricsByItem=oldMetrics;board=oldBoard;boardWeek=oldWeek;issuedCoin=oldIssued;spentCoin=oldSpent}()
 farms=make(map[address]*farm);orders=make(map[int]*order);orderCount=0;activeOrders=make(map[address]int);marketMetricsByItem=make(map[string]*marketMetrics)
 board=[3][10]rank{};boardWeek=-1
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 farms[a]=&farm{coins:300};farms[b]=&farm{corn:30}
 if MarketStats("corn")!="v1|0,0,0,0,0|0,0|0,0"||MarketStats("invalid")!="invalid"||len(marketMetricsByItem)!=0{t.Fatal("read-only empty market")}
 id,e:=createOrder(a,"corn",2,11,60,100)
 if e!=""||MarketStats("corn")!="v1|1,0,0,0,1|0,0|0,0"{t.Fatal("created count")}
 if deliverOrder(b,id,101)==""||acceptOrder(b,id,101)!=""||deliverOrder(b,id,102)!=""||deliverOrder(b,id,103)==""{t.Fatal("settlement and replay")}
 if MarketStats("corn")!="v1|1,1,0,0,0|2,11|5500,1"{t.Fatal("settled price")}
 id,e=createOrder(a,"corn",1,20,60,110)
 if e!=""||cancelOrder(a,id,111)!=""||cancelOrder(a,id,112)==""{t.Fatal("cancel replay")}
 id,e=createOrder(a,"corn",1,20,60,120)
 if e!=""||acceptOrder(b,id,121)!=""||expireOrder(id,180)!=""||expireOrder(id,181)==""{t.Fatal("expiry replay")}
 id,e=createOrder(a,"corn",2,14,60,190)
 if e!=""||acceptOrder(b,id,191)!=""||deliverOrder(b,id,192)!=""{t.Fatal("second sale")}
 if MarketStats("corn")!="v1|4,2,1,1,0|4,25|6250,2"||farms[a].coins!=275||farms[b].coins!=25||farms[b].corn!=26||farms[a].corn!=4||issuedCoin!=oldIssued||spentCoin!=oldSpent{t.Fatal("terminal stats, median and conservation")}
 for i:=1;i<=10;i++{marketStat("wheat").created++;recordMarketSale(&order{item:"wheat",quantity:1,reward:i})}
 if MarketStats("wheat")!="v1|10,10,0,0,0|10,55|6000,9"{t.Fatal("rolling median fixture")}
}

func TestIrrigationCapacity(t *testing.T){
 f:=&farm{seeds:7,energy:100,satiety:100,hydration:100,coins:20,irrigationWater:irrigationCapacity}
 for i:=0;i<irrigationCapacity;i++{plantCrop(f,i,100);waterCrop(f,i,101)}
 if f.irrigationWater!=0||f.plots[0].ready!=130||!f.plots[0].watered||f.hydration!=100||f.coins!=20{t.Fatal("irrigation separate from needs and balance")}
 harvestCrop(f,0,130);plantCrop(f,0,131)
 if f.plots[0].watered{t.Fatal("new crop watering status")}
 refillIrrigation(f);refillIrrigation(f)
 if f.irrigationWater!=irrigationCapacity||f.coins!=20{t.Fatal("free bounded refill")}
 waterCrop(f,0,132)
 if f.irrigationWater!=5||f.plots[0].ready!=161{t.Fatal("refilled watering")}
}

func TestBusinessCashFlowConservation(t *testing.T){
 oldFarms,oldTotal,oldIssued,oldSpent:=farms,total,issuedCoin,spentCoin
 oldOrders,oldCount,oldActive,oldMetrics:=orders,orderCount,activeOrders,marketMetricsByItem
 oldBoard,oldWeek,oldDay,oldPaid,oldCommunity:=board,boardWeek,questDay,questPaid,communityPaid
 defer func(){farms=oldFarms;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent;orders=oldOrders;orderCount=oldCount;activeOrders=oldActive;marketMetricsByItem=oldMetrics;board=oldBoard;boardWeek=oldWeek;questDay=oldDay;questPaid=oldPaid;communityPaid=oldCommunity}()
 farms=make(map[address]*farm);total=0;issuedCoin=0;spentCoin=0
 orders=make(map[int]*order);orderCount=0;activeOrders=make(map[address]int);marketMetricsByItem=make(map[string]*marketMetrics)
 board=[3][10]rank{};boardWeek=-1;questDay=0;questPaid=0;communityPaid=0
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 claimFarm(a);claimFarm(b);fa,fb:=farms[a],farms[b]
 if buySupply(fa,"tomatoSeed",1,100)!=""{t.Fatal("seed expense")}
 plantCrop(fb,0,100);harvestCrop(fb,0,145)
 if sellProduce(fb,"wheat",1,145)!=""{t.Fatal("NPC income")}
 id,e:=createOrder(a,"wheat",1,5,60,150)
 if e!=""||flowNet(fa.cashFlows[0])+flowNet(fa.cashFlows[1])!=int64(fa.coins+fa.locked){t.Fatal("reservation not expense")}
 if acceptOrder(b,id,151)!=""||deliverOrder(b,id,152)!=""||deliverOrder(b,id,153)==""{t.Fatal("settlement")}
 id,e=createOrder(a,"corn",1,1,60,160)
 if e!=""||cancelOrder(a,id,161)!=""{t.Fatal("refund")}
 recordDailyWork(fb,170)
 if completeQuest(fb,"daily",170)!=""{t.Fatal("grant")}
 if fa.cashFlows[1].npcPurchases!=6||fa.cashFlows[1].playerPurchases!=5||fb.cashFlows[1].npcSales!=6||fb.cashFlows[1].playerSales!=5||fb.cashFlows[0].grants!=23{t.Fatal("classified flow")}
 if !strings.Contains(BusinessCashFlow(a),"|9,9,0")||!strings.Contains(BusinessCashFlow(b),"|34,34,0"){t.Fatal("cash flow reconciles")}
 if int64(fa.coins+fb.coins)!=issuedCoin-spentCoin{t.Fatal("system supply")}
 f:=&farm{profession:"Farmer",coins:200}
 if secondBusiness(f,"Chef",100)!=""||secondaryFee(f,"Chef",1)!=""||expandLand(f)!=""||f.cashFlows[3].investment!=80||f.cashFlows[3].maintenance!=2||f.cashFlows[1].investment!=60{t.Fatal("investment and maintenance")}
}

func TestMarketPages(t *testing.T){
 oldFarms,oldOrders,oldCount,oldActive,oldMetrics:=farms,orders,orderCount,activeOrders,marketMetricsByItem
 oldBarters,oldBarterCount,oldActiveBarters:=barters,barterCount,activeBarters
 oldBoard,oldWeek:=board,boardWeek
 defer func(){farms=oldFarms;orders=oldOrders;orderCount=oldCount;activeOrders=oldActive;marketMetricsByItem=oldMetrics;barters=oldBarters;barterCount=oldBarterCount;activeBarters=oldActiveBarters;board=oldBoard;boardWeek=oldWeek}()
 farms=make(map[address]*farm);orders=make(map[int]*order);orderCount=0;activeOrders=make(map[address]int);marketMetricsByItem=make(map[string]*marketMetrics)
 barters=make(map[int]*barter);barterCount=0;activeBarters=make(map[address]int);board=[3][10]rank{};boardWeek=-1
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 farms[a]=&farm{coins:100,corn:5};farms[b]=&farm{coins:100,wheat:5}
 id,e:=createOrder(a,"wheat",1,5,60,100);if e!=""||id!=1{t.Fatal("order fixture")}
 id,e=createOrder(a,"corn",1,3,60,100);if e!=""||id!=2{t.Fatal("second order")}
 if orderPage(1,1,"corn",address(""),101)!="v1|2"||orderPage(2,1,"corn",address(""),101)!="v1|0|2,OPEN,"+string(a)+",,corn,1,3,160"{t.Fatal("sparse pagination")}
 if orderPage(1,26,"",address(""),101)!="invalid"||orderPage(0,1,"",address(""),101)!="invalid"||orderPage(1,2,"seed",address(""),101)!="invalid"{t.Fatal("bounded query")}
 if acceptOrder(b,1,101)!=""||orderPage(1,1,"",address(""),102)!="v1|2"{t.Fatal("accepted hidden")}
 if deliverOrder(b,1,102)!=""||!strings.Contains(orderPage(1,2,"",b,103),"1,COMPLETED,"+string(a)+","+string(b)){t.Fatal("seller history")}
 if orderPage(1,2,"",address(""),160)!="v1|0"||farms[a].locked!=3{t.Fatal("expired read does not mutate escrow")}
 if !strings.Contains(OrderLedgerPage(1,2),"1,COMPLETED,")||!strings.Contains(OrderLedgerPage(1,2),"2,OPEN,")||OrderLedgerPage(3,25)!="v1|0"||OrderLedgerPage(1,26)!="invalid"{t.Fatal("full order ledger page")}
 bid,e:=createBarter(a,"corn","wheat",2,2,60,200)
 if e!=""||bid!=1||!strings.Contains(barterPage(1,1,"wheat",address(""),201),"1,OPEN,"){t.Fatal("barter page")}
 if acceptBarter(b,bid,202)!=""||BarterParticipant(bid)!="v1|"+string(a)+"|"+string(b)||!strings.Contains(barterPage(1,1,"",b,203),"1,COMPLETED,")||barterPage(1,1,"",address(""),203)!="v1|0"{t.Fatal("both party history")}
 if !strings.Contains(BarterLedgerPage(1,25),"1,COMPLETED,")||BarterLedgerPage(2,25)!="v1|0"{t.Fatal("full barter ledger page")}
}

func TestCommodityStockAndFarmPages(t *testing.T){
 oldFarms,oldTotal,oldIssued,oldSpent,oldIndex:=farms,total,issuedCoin,spentCoin,farmIndex
 oldBarters,oldCount,oldActive:=barters,barterCount,activeBarters
 oldBoard,oldWeek:=board,boardWeek
 defer func(){farms=oldFarms;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent;farmIndex=oldIndex;barters=oldBarters;barterCount=oldCount;activeBarters=oldActive;board=oldBoard;boardWeek=oldWeek}()
 farms=make(map[address]*farm);total=0;farmIndex=make(map[int]address);barters=make(map[int]*barter);barterCount=0;activeBarters=make(map[address]int);board=[3][10]rank{};boardWeek=-1
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 claimFarm(a);claimFarm(b)
 fa,fb:=farms[a],farms[b];fa.corn=5;fb.wheat=5;fa.fences=2
 if FarmPage(1,1)!="v1|2|"+string(a)||FarmPage(2,25)!="v1|0|"+string(b)||FarmPage(1,26)!="invalid"{t.Fatal("farm pages")}
 id,e:=createBarter(a,"corn","wheat",2,1,60,100)
 if e!=""||ItemStock(a,"corn")!="v1|3|2|0"||CommodityStockPage("corn",1,25)!="v1|0|3|2|0|2"{t.Fatal("escrow is actual stock")}
 if acceptBarter(b,id,101)!=""||ItemStock(a,"corn")!="v1|3|0|0"||ItemStock(b,"corn")!="v1|2|0|0"||CommodityStockPage("corn",1,25)!="v1|0|5|0|0|2"{t.Fatal("barter conservation")}
 id,e=createBarter(a,"corn","wheat",1,1,60,200)
 if e!=""||closeBarter(a,id,201,false)!=""||ItemStock(a,"corn")!="v1|3|0|0"{t.Fatal("refund per item")}
 if changeDecoration(fa,"fence",true)!=""||CommodityStockPage("fence",1,25)!="v1|0|1|0|1|2"{t.Fatal("installed stock")}
 if ItemStock(a,"wrong")!="invalid"||CommodityStockPage("wrong",1,25)!="invalid"||CommodityStockPage("corn",3,25)!="v1|0|0|0|0|0"{t.Fatal("stock read bounds")}
}

func TestMaximumEconomyCapacity(t *testing.T){
 oldFarms,oldTotal,oldIssued,oldSpent,oldIndex:=farms,total,issuedCoin,spentCoin,farmIndex
 oldOrders,oldOrderCount,oldActiveOrders,oldMetrics:=orders,orderCount,activeOrders,marketMetricsByItem
 oldBarters,oldBarterCount,oldActiveBarters:=barters,barterCount,activeBarters
 defer func(){farms=oldFarms;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent;farmIndex=oldIndex;orders=oldOrders;orderCount=oldOrderCount;activeOrders=oldActiveOrders;marketMetricsByItem=oldMetrics;barters=oldBarters;barterCount=oldBarterCount;activeBarters=oldActiveBarters}()
 farms=make(map[address]*farm);total=0;farmIndex=make(map[int]address);issuedCoin=0;spentCoin=0
 orders=make(map[int]*order);orderCount=0;activeOrders=make(map[address]int);marketMetricsByItem=make(map[string]*marketMetrics)
 barters=make(map[int]*barter);barterCount=0;activeBarters=make(map[address]int)
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 claimFarm(a);claimFarm(b)
 fa,fb:=farms[a],farms[b];fa.coins+=2000;issueCoin(2000);fa.cashFlows[0].grants+=2000;fa.profession="Farmer"
 for i:=6;i<maxLand;i++{if expandLand(fa)!=""{t.Fatal("land capacity")}}
 for i:=baseWarehouse;i<maxWarehouse;i+=24{if upgradeWarehouse(fa)!=""{t.Fatal("warehouse capacity")}}
 for i:=3;i<maxFacility;i++{if upgradeFacility(fa,"Farmer")!=""{t.Fatal("facility capacity")}}
 before:=fa.coins
 if expandLand(fa)==""||upgradeWarehouse(fa)==""||upgradeFacility(fa,"Farmer")==""||fa.coins!=before||landSize(fa)!=12||capacity(fa)!=240||facility(fa,"Farmer")!=6{t.Fatal("upgrade caps preserve Coin")}
 fa.seeds=12;fa.cornSeeds=6
 for i:=0;i<maxLand;i++{plantCrop(fa,i,100)}
 for i:=0;i<maxFacility;i++{if plantCorn(fa,i,100)!=""{t.Fatal("max facility slots")}}
 if plantCorn(fa,6,100)==""{t.Fatal("invalid extra slot")}
 for i:=0;i<maxLand;i++{harvestCrop(fa,i,145)}
 for i:=0;i<maxFacility;i++{if harvestCorn(fa,i,170)!=""{t.Fatal("harvest max slots")}}
 if fa.wheat!=24||fa.corn!=18||inventoryUsed(fa)!=42{t.Fatal("maximum production output")}
 for i:=1;i<=maxOpenOrders;i++{id,e:=createOrder(a,"corn",1,2,60,200);if e!=""||id!=i{t.Fatal("order capacity")}}
 if _,e:=createOrder(a,"corn",1,2,60,200);e==""{t.Fatal("order limit")}
 for i:=1;i<=3;i++{if acceptOrder(b,i,201)!=""{t.Fatal("accepted capacity")}}
 if acceptOrder(b,4,201)==""||fb.acceptedOrders!=3{t.Fatal("accept cap")}
 for i:=1;i<=maxOpenOrders;i++{if expireOrder(i,260)!=""||expireOrder(i,261)==""{t.Fatal("refund once at maximum")}}
 if fa.coins!=before||fa.locked!=0||fa.orderReserved!=0||fb.acceptedOrders!=0||activeOrders[a]!=0{t.Fatal("full order refund")}
 for i:=1;i<=10;i++{id,e:=createBarter(a,"wheat","corn",1,1,60,300);if e!=""||id!=i{t.Fatal("barter capacity")}}
 if _,e:=createBarter(a,"wheat","corn",1,1,60,300);e==""||fa.barterLocked!=10||fa.barterItems["wheat"]!=10{t.Fatal("barter cap")}
 for i:=1;i<=10;i++{if closeBarter(b,i,360,true)!=""||closeBarter(b,i,361,true)==""{t.Fatal("barter refund once")}}
 if fa.barterLocked!=0||fa.barterItems["wheat"]!=0||fa.wheat!=24||inventoryUsed(fa)!=42||activeBarters[a]!=0{t.Fatal("full barter refund")}
 fa.parts=maxWarehouse-inventoryUsed(fa)
 if canStore(fa,1)||inventoryUsed(fa)!=maxWarehouse{t.Fatal("warehouse full")}
 if _,e:=createOrder(a,"corn",1,1,60,400);e==""||fa.coins!=before{t.Fatal("full warehouse order rejected")}
 if int64(fa.coins+fb.coins+fa.locked+fb.locked)!=issuedCoin-spentCoin{t.Fatal("maximum capacity Coin reconciliation")}
}

func TestActiveTradeIndexAndBoundedCleanup(t *testing.T){
 oldFarms,oldOrders,oldCount,oldActive,oldMetrics:=farms,orders,orderCount,activeOrders,marketMetricsByItem
 oldBarters,oldBarterCount,oldActiveBarters:=barters,barterCount,activeBarters
 oldBoard,oldWeek:=board,boardWeek
 defer func(){farms=oldFarms;orders=oldOrders;orderCount=oldCount;activeOrders=oldActive;marketMetricsByItem=oldMetrics;barters=oldBarters;barterCount=oldBarterCount;activeBarters=oldActiveBarters;board=oldBoard;boardWeek=oldWeek}()
 farms=make(map[address]*farm);orders=make(map[int]*order);orderCount=999999;activeOrders=make(map[address]int);marketMetricsByItem=make(map[string]*marketMetrics)
 barters=make(map[int]*barter);barterCount=999999;activeBarters=make(map[address]int);board=[3][10]rank{};boardWeek=-1
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 farms[a]=&farm{coins:30,wheat:5};farms[b]=&farm{corn:5}
 id,e:=createOrder(a,"corn",1,2,60,100);if e!=""||id!=1000000{t.Fatal("large ID")}
 if acceptOrder(b,id,101)!=""||ActiveTradeIDs(b)!="v1||1000000|"{t.Fatal("seller index")}
 if releaseAcceptance(b,id,102)!=""||ActiveTradeIDs(b)!="v1|||"||acceptOrder(b,id,103)!=""||deliverOrder(b,id,104)!=""||ActiveTradeIDs(a)!="v1|||"||ActiveTradeIDs(b)!="v1|||"{t.Fatal("release and settlement")}
 for i:=0;i<3;i++{id,e=createOrder(a,"corn",1,2,60,200);if e!=""||acceptOrder(b,id,201)!=""{t.Fatal("accepted fixtures")}}
 bid,e:=createBarter(a,"wheat","corn",1,1,60,200);if e!=""||bid!=1000000{t.Fatal("barter fixture")}
 if !strings.Contains(activeTradeRows(a,259),"buy,1000001,ACCEPTED,false")||!strings.Contains(activeTradeRows(a,260),"barter,1000000,OPEN,true"){t.Fatal("elapsed obligations")}
 if expireActiveTrades(a,3,259)!=0||expireActiveTrades(b,2,260)!=2||farms[a].locked!=2||farms[b].acceptedOrders!=1{t.Fatal("bounded permissionless expiry")}
 if expireActiveTrades(a,3,260)!=2||expireActiveTrades(a,3,261)!=0||ActiveTradeIDs(a)!="v1|||"||ActiveTradeIDs(b)!="v1|||"||farms[a].locked!=0||farms[a].coins!=28||farms[b].coins!=2||farms[a].wheat!=5||farms[a].barterLocked!=0{t.Fatal("exactly once conservation")}
 id,e=createOrder(a,"corn",1,2,60,300);if e!=""||cancelOrder(a,id,301)!=""||ActiveTradeIDs(a)!="v1|||"{t.Fatal("reuse cancelled slot")}
 bid,e=createBarter(a,"wheat","corn",1,1,60,300);if e!=""||acceptBarter(b,bid,301)!=""||ActiveTradeIDs(a)!="v1|||"{t.Fatal("reuse barter slot")}
}


func TestBoundedWheatBatch(t *testing.T){
 oldFarms,oldBoard,oldWeek:=farms,board,boardWeek
 defer func(){farms=oldFarms;board=oldBoard;boardWeek=oldWeek}()
 farms=make(map[address]*farm);board=[3][10]rank{};boardWeek=-1
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 fa:=&farm{seeds:3,energy:24,satiety:100,hydration:100,happiness:100,irrigationWater:3,equippedToolUses:2}
 fb:=&farm{seeds:3,energy:24,satiety:100,hydration:100,happiness:100,irrigationWater:3,equippedToolUses:2}
 farms[a]=fa;farms[b]=fb
 for _,mask:=range []int{0,-1,15,64}{if applyWheatBatch(a,"plant",mask,100)==""{t.Fatal("invalid mask")}}
 if fa.seeds!=3||fa.energy!=24||fa.equippedToolUses!=2{t.Fatal("rejected batch mutated state")}
 if applyWheatBatch(a,"plant",7,100)!=""{t.Fatal("batch plant")}
 for i:=0;i<3;i++{plantCrop(fb,i,100);work(fb)}
 if fa.plots!=fb.plots||fa.seeds!=fb.seeds||fa.energy!=fb.energy||fa.equippedToolUses!=fb.equippedToolUses{t.Fatal("individual plant parity")}
 if applyWheatBatch(a,"water",9,101)==""||fa.irrigationWater!=3||fa.plots[0].watered{t.Fatal("invalid second plot must not water first")}
 if applyWheatBatch(a,"water",7,101)!=""{t.Fatal("batch water")}
 for i:=0;i<3;i++{waterCrop(fb,i,101);work(fb)}
 if fa.plots!=fb.plots||fa.irrigationWater!=0||fa.energy!=fb.energy{t.Fatal("watering parity")}
 if applyWheatBatch(a,"harvest",7,121)==""||fa.wheat!=0||fa.plots[0].ready==0{t.Fatal("partially ready batch rejected")}
 fa.wood=43
 if applyWheatBatch(a,"harvest",7,200)==""||fa.wheat!=0||fa.plots[0].ready==0{t.Fatal("aggregate warehouse cap")}
 fa.wood=0
 if applyWheatBatch(a,"harvest",7,200)!=""{t.Fatal("batch harvest")}
 for i:=0;i<3;i++{harvestCrop(fb,i,200);work(fb);award(b,0,2,200)}
 if fa.wheat!=6||fa.wheat!=fb.wheat||fa.plots!=fb.plots||fa.energy!=fb.energy||fa.scores!=fb.scores||fa.dailyWorkCount!=fb.dailyWorkCount||!fa.tutorialHarvested{t.Fatal("harvest parity")}
 if applyWheatBatch(a,"harvest",7,201)==""||fa.wheat!=6||fa.scores[0]!=6{t.Fatal("harvest replay")}
}


func TestMixedFarmerBatches(t *testing.T){
 oldFarms,oldBoard,oldWeek,oldSpent:=farms,board,boardWeek,spentCoin
 defer func(){farms=oldFarms;board=oldBoard;boardWeek=oldWeek;spentCoin=oldSpent}()
 farms=make(map[address]*farm);board=[3][10]rank{};boardWeek=-1
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")
 f:=&farm{profession:"Chef",secondary:"Farmer",coins:3,cornSeeds:2,irrigationWater:3,fertilizer:3,energy:100,satiety:100,hydration:100};f.namedSeeds[0]=1;farms[a]=f
 if applyFarmerBatch(a,"plant","corn",6,100)==""||f.coins!=3||f.cornSeeds!=2||spentCoin!=oldSpent{t.Fatal("aggregate fee preflight")}
 f.coins=4
 if applyFarmerBatch(a,"plant","corn",3,100)!=""||f.coins!=2||f.cornSeeds!=0{t.Fatal("corn batch")}
 if applyFarmerBatch(a,"plant","tomato",5,100)==""||f.namedSeeds[0]!=1||f.coins!=2{t.Fatal("mixed occupied slot rollback")}
 if applyFarmerBatch(a,"plant","tomato",4,100)!=""||f.coins!=0||spentCoin!=oldSpent+4{t.Fatal("named crop fee")}
 if applyFarmerBatch(a,"water","",7,101)!=""||f.irrigationWater!=0{t.Fatal("mixed watering")}
 if applyFarmerBatch(a,"fertilize","",7,102)!=""||f.fertilizer!=0{t.Fatal("mixed fertilizer")}
 if applyFarmerBatch(a,"harvest","",7,150)==""||f.corn!=0||f.namedProduce[0]!=0{t.Fatal("mixed early harvest")}
 f.wood=40
 if applyFarmerBatch(a,"harvest","",7,180)==""||f.corn!=0||f.namedProduce[0]!=0{t.Fatal("aggregate warehouse limit")}
 f.wood=0
 if applyFarmerBatch(a,"harvest","",7,180)!=""||f.corn!=8||f.namedProduce[0]!=4||f.scores[0]!=8||f.dailyWorkCount!=2{t.Fatal("mixed yield and scores")}
 if applyFarmerBatch(a,"harvest","",7,181)==""||f.corn!=8||f.namedProduce[0]!=4{t.Fatal("replay")}
 if applyFarmerBatch(a,"plant","tomatoSeed",1,190)==""||applyFarmerBatch(a,"plant","corn",8,190)==""{t.Fatal("invalid crop or mask")}
}


func TestOtherBusinessBatches(t *testing.T){
 oldFarms,oldBoard,oldWeek,oldSpent:=farms,board,boardWeek,spentCoin
 defer func(){farms=oldFarms;board=oldBoard;boardWeek=oldWeek;spentCoin=oldSpent}()
 farms=make(map[address]*farm);board=[3][10]rank{};boardWeek=-1
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")
 f:=&farm{profession:"Chef",secondary:"Rancher",coins:3,corn:3,wheat:6,energy:100,satiety:100,hydration:100};farms[a]=f
 if applyBusinessBatch(a,"Rancher","start","",7,100)==""||f.corn!=3||f.coins!=3{t.Fatal("ranch fee preflight")}
 f.coins=4
 if applyBusinessBatch(a,"Rancher","start","",7,100)!=""||f.corn!=0||f.coins!=0||ranchActive(f)!=3{t.Fatal("ranch start")}
 if applyBusinessBatch(a,"Rancher","finish","",7,159)==""||f.eggs!=0{t.Fatal("early ranch finish")}
 if applyBusinessBatch(a,"Rancher","finish","",7,200)!=""||f.eggs!=6||f.milk!=3||f.fertilizer!=3||f.scores[1]!=3||ranchActive(f)!=0{t.Fatal("ranch finish")}
 if applyBusinessBatch(a,"Chef","start","bread",7,201)!=""||f.wheat!=0{t.Fatal("meal start")}
 if applyBusinessBatch(a,"Chef","finish","",7,202)==""||f.bread!=0{t.Fatal("early meal")}
 f.wood=34
 if applyBusinessBatch(a,"Chef","finish","",7,300)==""||f.bread!=0{t.Fatal("aggregate output cap")}
 f.wood=0
 if applyBusinessBatch(a,"Chef","finish","",7,300)!=""||f.bread!=3||f.achievements&8==0{t.Fatal("meal batch finish")}
 if applyBusinessBatch(a,"Chef","finish","",7,301)==""{t.Fatal("meal replay")}
 f.profession="Craftsman";f.secondary="";f.wood=6
 if applyBusinessBatch(a,"Craftsman","start","furniture",7,400)==""||f.wood!=6{t.Fatal("missing input")}
 if applyBusinessBatch(a,"Craftsman","start","parts",7,400)!=""||f.wood!=0{t.Fatal("craft start")}
 if applyBusinessBatch(a,"Craftsman","finish","",7,500)!=""||f.parts!=3||f.achievements&64==0||spentCoin!=oldSpent+4{t.Fatal("craft finish")}
 if applyBusinessBatch(a,"Craftsman","finish","",7,501)==""{t.Fatal("craft replay")}
}


func TestSinkBackedRewardExpansion(t *testing.T){
 oldIssued,oldSpent,oldDay,oldDaily,oldCommunity:=issuedCoin,spentCoin,questDay,questPaid,communityPaid
 oldSeason,oldPaid:=currentSeason,seasonPaid
 oldDR,oldCR,oldSR:=dailyRecycled,communityRecycled,seasonRecycled
 defer func(){issuedCoin=oldIssued;spentCoin=oldSpent;questDay=oldDay;questPaid=oldDaily;communityPaid=oldCommunity;currentSeason=oldSeason;seasonPaid=oldPaid;dailyRecycled=oldDR;communityRecycled=oldCR;seasonRecycled=oldSR}()
 issuedCoin=1000;spentCoin=0;questDay=1;questPaid=99;communityPaid=100;currentSeason=0;seasonPaid=300
 dailyRecycled=0;communityRecycled=0;seasonRecycled=0
 f:=&farm{coins:100,wood:3,corn:5}
 recordDailyWork(f,100);recordDailyWork(f,100)
 if completeQuest(f,"daily",100)==""||completeQuest(f,"community",100)==""||completeSeason(f,100)==""||f.coins!=100{t.Fatal("no unfunded expansion")}
 if !pay(f,100)||spentCoin!=100{t.Fatal("actual sink")}
 if RewardTreasury()!="v1|100|0,0,0|25,15,10"{t.Fatal("distinct reserve shares")}
 if completeQuest(f,"daily",100)!=""||dailyRecycled!=2||questPaid!=102||completeQuest(f,"daily",101)==""{t.Fatal("baseline boundary and replay")}
 if completeQuest(f,"community",100)!=""||communityRecycled!=4||completeSeason(f,100)!=""||seasonRecycled!=6{t.Fatal("independent expansion")}
 if RewardTreasury()!="v1|100|2,4,6|23,11,4"||issuedCoin!=1013||spentCoin!=100||f.coins!=13{t.Fatal("gross ledger and reserve reconciliation")}
 // Each UTC day restores only its original baseline; prior recycled Coin is not reset.
 if d,c:=questRemaining(2);d!=123||c!=111{t.Fatal("no recycled allowance reset")}
 if rewardRemaining(3000000,100,maxDailyRewardPaid,25,0)!=0||rewardRemaining(2999999,100,maxDailyRewardPaid,25,0)!=1{t.Fatal("absolute period cap")}
 for i:=0;i<7;i++{
  g:=&farm{};recordDailyWork(g,100);recordDailyWork(g,100)
  if completeQuest(g,"daily",100)!=""{t.Fatal("funded daily reward")}
 }
 g:=&farm{};recordDailyWork(g,100);recordDailyWork(g,100)
 if completeQuest(g,"daily",100)==""||dailyRecycled!=23||recycleAvailable(25,dailyRecycled)!=2{t.Fatal("finite reserve cannot double spend")}
 if dailyRecycled+communityRecycled+seasonRecycled>spentCoin/2{t.Fatal("recycling ceiling")}
}
