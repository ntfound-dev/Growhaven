package world_full
import "testing"
func TestSeasonalMoodAndAssetContinuation(cur realm,t *testing.T){
 oldToken,oldLedger:=productiveToken,productiveLedger
 defer func(){productiveToken=oldToken;productiveLedger=oldLedger}()
 productiveToken=nil;productiveLedger=nil
 func(cur realm){initProductive(cur)}(cross(cur))
 oldFarms,oldHens,oldCount,oldTotal,oldIssued,oldSpent:=farms,hens,henCount,total,issuedCoin,spentCoin
 oldBoard,oldWeek,oldSeason,oldSeasonPaid:=board,boardWeek,currentSeason,seasonPaid
 defer func(){farms=oldFarms;hens=oldHens;henCount=oldCount;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent;board=oldBoard;boardWeek=oldWeek;currentSeason=oldSeason;seasonPaid=oldSeasonPaid}()
 farms=farmTable{};hens=animalTable{};henCount=0;total=0;issuedCoin=0;spentCoin=0;currentSeason=-1;seasonPaid=0
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 claimFarm(a);claimFarm(b);fa,fb:=farms.get(a),farms.get(b)
 if fa.happiness!=100{t.Fatal("initial mood")}
 fa.happiness=80;work(fa)
 if fa.happiness!=79||restoreMood(fa,"townFeed",100)!=""||restoreMood(fa,"townFeed",101)==""||restoreMood(fa,"relax",400)!=""||restoreMood(fa,"relax",700)!=""||fa.happiness!=91||restoreMood(fa,"townFeed",1000)==""{t.Fatal("bounded mood")}
 fa.corn=5
 if completeSeason(fa,100)!=""||completeSeason(fa,101)==""||fa.corn!=0||issuedCoin!=46{t.Fatal("season contribution/replay")}
 fb.corn=5;seasonPaid=seasonBudget
 if completeSeason(fb,100)==""||fb.corn!=5{t.Fatal("budget exhaustion")}
 fb.wheat=5;if completeSeason(fb,seasonSeconds)!=""||fb.wheat!=0{t.Fatal("season reset")}
 hid,err:=buyHen(b);if err!=""{t.Fatal("hen purchase")}
 id,err:=buyCow(a);if err!=""||id==hid||assetKind(hens.get(id))!="cow"{t.Fatal("unique cow")}
 fa.profession="Rancher";fa.corn=2
 if feedHen(a,id,100)==""||feedCow(b,id,100)==""||feedCow(a,id,100)==""||enableLivestockCare(a,id,100)!=""||feedLivestock(a,id,"corn",100)==""{t.Fatal("ownership, legacy feed and water guards")}
 *stock(fa,"water")=1
 if refillLivestockWater(fa,"cow",1)!=""||waterLivestock(a,id,100)!=""||feedLivestock(a,id,"corn",100)!=""||transferProductive(a,b,id)==""{t.Fatal("managed active ownership")}
 if collectCow(a,id,219)==""||collectCow(a,id,220)!=""||collectCow(a,id,221)==""||fa.milk!=2||fa.fertilizer!=0||fa.pendingCowManure!=0||transferProductive(a,b,id)==""{t.Fatal("cow output/replay and pending manure lock")}
 if collectAnimalManure(a,id,220)!=""||collectAnimalManure(a,id,221)==""||fa.cowManure!=2||transferProductive(a,b,id)==""{t.Fatal("manure settlement and recipient license")}
 fb.profession="Rancher"
 if transferProductive(a,b,id)!=""||assetOwner(id)!=b||fa.ownedCows!=0||fb.ownedCows!=1{t.Fatal("owner transfer")}
 if int64(fa.coins+fb.coins+fa.locked+fb.locked)!=issuedCoin-spentCoin{t.Fatal("coin supply")}
}
