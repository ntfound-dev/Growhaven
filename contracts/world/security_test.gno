package world_full

import "testing"

// Fresh, isolated fixtures exercise negative paths, not only successful production.
func TestRecoveryAndEfficiency(t *testing.T){
 f:=&farm{parts:48}
 if canStore(f,1)||recoverSeed(f,100)==""{t.Fatal("full recovery precondition")}
 if discardStock(f,"parts",2)!=""||discardStock(f,"parts",99)==""||discardStock(f,"coin",1)==""||f.parts!=46{t.Fatal("discard bounds")}
 if recoverSeed(f,100)!=""||recoverSeed(f,101)==""||f.seeds!=1||f.coins!=0{t.Fatal("emergency seed")}
 g:=&farm{energy:19,satiety:100,hydration:100,tools:1,parts:1}
 if workDuration(g,45)!=55||equipTool(g)!=""||workDuration(g,45)!=45||g.equippedToolUses!=9{t.Fatal("bounded penalty and tool")}
 if repairTool(g)==""||g.parts!=1{t.Fatal("overrepair")}
 g.equippedToolUses=5
 if repairTool(g)!=""||g.equippedToolUses!=10||g.parts!=0{t.Fatal("repair")}
 if restore(g,"sleep",100)!=""||workDuration(g,45)!=35{t.Fatal("free recovery restores efficiency")}
 h:=&farm{energy:20,satiety:20,hydration:20}
 if workDuration(h,45)!=45{t.Fatal("threshold")}
 h.hydration=19;if workDuration(h,45)!=55{t.Fatal("hydration penalty")}
 f=&farm{barterLocked:48,parts:0}
 if discardStock(f,"parts",1)==""||f.barterLocked!=48||canStore(f,1){t.Fatal("locked stock inaccessible")}
}

func TestInitialProfessionCooldownAndJobs(t *testing.T){
 f:=&farm{tutorialHarvested:true,tutorialSold:true,energy:100,satiety:100,hydration:100,cornSeeds:1,coins:200}
 if selectProfession(f,"Farmer",100)!=""||changeRole(f,"Chef",101)==""{t.Fatal("initial cooldown")}
 if plantCorn(f,2,100)!=""||changeRole(f,"Chef",100+roleCooldown)==""{t.Fatal("active slot blocks change")}
 if harvestCorn(f,2,170)!=""||upgradeFacility(f,"Farmer")!=""||changeRole(f,"Chef",100+roleCooldown)!=""||f.farmerSlots!=4{t.Fatal("preserved upgrade")}
 if changeRole(f,"Farmer",100+2*roleCooldown)!=""||facility(f,"Farmer")!=4{t.Fatal("return to upgraded profession")}
}

func TestMarketReservationsAndBarterSafety(t *testing.T){
 oldFarms,oldTotal,oldIssued,oldSpent:=farms,total,issuedCoin,spentCoin
 oldOrders,oldOrderCount,oldActive:=orders,orderCount,activeOrders
 oldBarters,oldBarterCount,oldActiveBarters:=barters,barterCount,activeBarters
 oldBoard,oldWeek:=board,boardWeek
 defer func(){farms=oldFarms;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent;orders=oldOrders;orderCount=oldOrderCount;activeOrders=oldActive;barters=oldBarters;barterCount=oldBarterCount;activeBarters=oldActiveBarters;board=oldBoard;boardWeek=oldWeek}()
 farms=make(map[address]*farm);total=0;issuedCoin=0;spentCoin=0;orders=make(map[int]*order);orderCount=0;activeOrders=make(map[address]int)
 barters=make(map[int]*barter);barterCount=0;activeBarters=make(map[address]int)
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")
 b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 c:=address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
 claimFarm(a);claimFarm(b);claimFarm(c)
 fa,fb,fc:=farms[a],farms[b],farms[c]
 fa.parts=35;fb.corn=5
 id,err:=createOrder(a,"corn",5,5,60,100)
 if err!=""||fa.orderReserved!=5||canStore(fa,1)||fa.locked!=5{t.Fatal("buyer reservation")}
 if _,err:=createOrder(a,"corn",1,1,60,100);err==""{t.Fatal("overbook capacity")}
 if acceptOrder(b,id,101)!=""||acceptOrder(c,id,101)==""||releaseAcceptance(c,id,102)==""{t.Fatal("accept authorization")}
 if releaseAcceptance(b,id,102)!=""||fb.acceptedOrders!=0||fa.orderReserved!=5||acceptOrder(c,id,103)!=""{t.Fatal("seller release")}
 if deliverOrder(c,id,104)==""||fa.locked!=5||fa.orderReserved!=5||fc.acceptedOrders!=1{t.Fatal("failed delivery preserves state")}
 if releaseAcceptance(c,id,105)!=""||acceptOrder(b,id,106)!=""||deliverOrder(b,id,107)!=""||deliverOrder(b,id,108)==""{t.Fatal("settlement")}
 if fa.orderReserved!=0||fa.locked!=0||fb.acceptedOrders!=0||fa.corn!=5||fb.corn!=0||inventoryUsed(fa)!=48{t.Fatal("settlement invariants")}
 if discardStock(fa,"parts",1)!=""{t.Fatal("free capacity")}
 id,err=createOrder(a,"eggs",1,1,60,200)
 if err!=""||acceptOrder(b,id,201)!=""||expireOrder(id,259)==""||expireOrder(id,260)!=""||expireOrder(id,261)==""||fa.orderReserved!=0||fb.acceptedOrders!=0{t.Fatal("expiry releases both reservations")}
 fa.corn=5;fb.eggs=3
 bid,err:=createBarter(a,"corn","eggs",2,3,60,300)
 if err!=""||fa.barterLocked!=2||acceptBarter(a,bid,301)==""{t.Fatal("barter escrow")}
 if acceptBarter(b,bid,302)!=""||acceptBarter(b,bid,303)==""||fa.barterLocked!=0||fa.eggs!=3||fb.corn!=2{t.Fatal("barter settlement")}
 if fa.tradePeerCount!=1||fb.tradePeerCount!=1{t.Fatal("same pair cannot farm score across trade types")}
 bid,err=createBarter(a,"corn","milk",1,1,60,400)
 if err!=""||closeBarter(b,bid,401,false)==""||closeBarter(a,bid,401,false)!=""||closeBarter(a,bid,402,false)==""||fa.barterLocked!=0{t.Fatal("barter cancel once")}
 bid,err=createBarter(a,"corn","milk",1,1,60,500)
 if err!=""||closeBarter(c,bid,559,true)==""||closeBarter(c,bid,560,true)!=""||closeBarter(c,bid,561,true)==""{t.Fatal("barter expiry once")}
 if int64(fa.coins+fb.coins+fc.coins+fa.locked+fb.locked+fc.locked)!=issuedCoin-spentCoin{t.Fatal("Coin conservation")}
}


func TestRecipeCatalogAndQuestBudgets(t *testing.T){
 if RecipeTerms("soup")!="v1|soup|Chef|true|75|0,0,1,2,0,0|1"||RecipeTerms("furniture")!="v1|furniture|Craftsman|true|60|0,0,0,0,3,1|1"||RecipeTerms("wrong")!="invalid"{t.Fatal("recipe catalog")}
 oldDay,oldDaily,oldCommunity,oldIssued,oldSpent:=questDay,questPaid,communityPaid,issuedCoin,spentCoin
 oldDR,oldCR:=dailyRecycled,communityRecycled
 defer func(){questDay=oldDay;questPaid=oldDaily;communityPaid=oldCommunity;issuedCoin=oldIssued;spentCoin=oldSpent;dailyRecycled=oldDR;communityRecycled=oldCR}()
 spentCoin=0;dailyRecycled=0;communityRecycled=0
 questDay=1;questPaid=questDailyBudget;communityPaid=0
 f:=&farm{wheat:2,wood:3}
 if completeQuest(f,"daily",100)==""||completeQuest(f,"community",100)!=""||f.wheat!=2||f.wood!=0||communityPaid!=4{t.Fatal("independent budgets")}
 recordDailyWork(f,86500);recordDailyWork(f,86500)
 if completeQuest(f,"daily",86500)!=""||questPaid!=3||communityPaid!=0||issuedCoin-oldIssued!=7{t.Fatal("budget rollover")}
}
