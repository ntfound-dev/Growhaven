package world_full
import "testing"
func TestContinuationBusinessAndCapacity(t *testing.T){
 f:=&farm{energy:100,satiety:100,hydration:100,coins:300,profession:"Farmer",wheat:2,eggs:1,milk:1,wood:3}
 if secondBusiness(f,"Chef",100)!=""||secondBusiness(f,"Rancher",100)==""{t.Fatal("second business")}
 if startMeal(f,2,100)!=""||finishMeal(f,2,159)==""||finishMeal(f,2,160)!=""||finishMeal(f,2,161)==""{t.Fatal("recipe/replay")}
 if f.breakfast!=1||f.wheat!=1||f.eggs!=0||f.milk!=0{t.Fatal("recipe conservation")}
 if expandLand(f)!=""||landSize(f)!=7||upgradeWarehouse(f)!=""||capacity(f)!=72{t.Fatal("expansion")}
 if upgradeFacility(f,"Farmer")!=""||facility(f,"Farmer")!=4{t.Fatal("facility")}
 if changeRole(f,"Craftsman",roleCooldown)==""||changeRole(f,"Rancher",roleCooldown+1)==""||f.profession!="Farmer"{t.Fatal("primary profession locked")}
 craft:=&farm{profession:"Craftsman",wood:3,energy:100,satiety:100,hydration:100}
 if startCraft(craft,2,"tool",100)!=""||finishCraft(craft,2,160)!=""||craft.tools!=1||craft.wood!=0{t.Fatal("craft")}
 if changeRole(f,"Rancher",2*roleCooldown)==""||f.profession!="Farmer"{t.Fatal("role remains locked")}
 full:=&farm{energy:100,satiety:100,hydration:100,wheat:baseWarehouse};if canStore(full,1){t.Fatal("warehouse cap")}
 empty:=&farm{};if recoverSeed(empty,100)!=""||recoverSeed(empty,101)==""||empty.seeds!=1{t.Fatal("recovery")}
}
func TestContinuationBarterAndSupply(t *testing.T){
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")
 b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 oldFarms,oldTotal,oldIssued,oldSpent:=farms,total,issuedCoin,spentCoin
 defer func(){farms=oldFarms;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent}()
 farms=farmTable{};total=0;issuedCoin=0;spentCoin=0
 barters=barterTable{};barterCount=0
 questDay=0;questPaid=0;communityPaid=0
 claimFarm(a);claimFarm(b)
 fa,fb:=requireFarm(a),requireFarm(b);fa.corn=10;fb.eggs=5
 id,err:=createBarter(a,"corn","eggs",10,5,60,100)
 if err!=""||fa.corn!=0||fa.barterLocked!=10||acceptBarter(a,id,101)==""{t.Fatal("barter escrow")}
 if acceptBarter(b,id,102)!=""||acceptBarter(b,id,103)==""||fa.eggs!=5||fb.corn!=10||fa.barterLocked!=0{t.Fatal("barter conservation")}
 if issuedCoin!=40||spentCoin!=0{t.Fatal("trade must not mint")}
 buySeed(fa,100);if spentCoin!=4{t.Fatal("sink")}
 fa.wheat=2;recordDailyWork(fa,100);recordDailyWork(fa,100);if completeQuest(fa,"daily",100)!=""||completeQuest(fa,"daily",101)==""||issuedCoin!=43{t.Fatal("quest issuance")}
 if int64(fa.coins+fa.locked+fb.coins+fb.locked)!=issuedCoin-spentCoin{t.Fatal("supply reconciliation")}
}
