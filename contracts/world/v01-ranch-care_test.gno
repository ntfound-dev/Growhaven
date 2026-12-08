package world_full
import "testing"
func TestV01ManagedLivestock(cur realm,t *testing.T){
 oldToken,oldLedger,oldFarms,oldHens,oldCount,oldSpent:=productiveToken,productiveLedger,farms,hens,henCount,spentCoin
 oldBoard,oldWeek:=board,boardWeek
 defer func(){productiveToken=oldToken;productiveLedger=oldLedger;farms=oldFarms;hens=oldHens;henCount=oldCount;spentCoin=oldSpent;board=oldBoard;boardWeek=oldWeek}()
 productiveToken=nil;productiveLedger=nil;farms=farmTable{};hens=animalTable{};henCount=0
 func(cur realm){initProductive(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 f:=&farm{profession:"Rancher",coins:100,corn:4,animalMedicine:1,energy:100,satiety:100,hydration:100,happiness:100}
 farms.set(a,f);farms.set(b,&farm{profession:"Farmer"})
 h,e:=buyHen(a);if e!=""{t.Fatal(e)};c,e:=buyCow(a);if e!=""{t.Fatal(e)}
 if feedHen(a,h,100)==""||feedCow(a,c,100)==""||applyProductiveBatch(a,[3]int{h,c,0},true,100)==""||feed(f,0,100)==""||businessBatchPreflight(f,"Rancher","start","",1,100)==""||f.corn!=4{t.Fatal("primary Rancher legacy start blocked")}
 if enableLivestockCare(b,h,100)==""||enableLivestockCare(a,h,100)!=""||enableLivestockCare(a,c,100)!=""{t.Fatal("care owner")}
 if feedHen(a,h,100)==""||feedLivestock(a,h,"corn",100)==""{t.Fatal("water required and legacy blocked")}
 f.kitchenGoods[0]=2
 if refillLivestockWater(f,"hen",1)!=""||refillLivestockWater(f,"cow",1)!=""||waterLivestock(a,h,100)!=""||waterLivestock(a,c,100)!=""||waterLivestock(a,h,101)==""{t.Fatal("water conservation")}
 if feedLivestock(a,h,"corn",100)!=""||feedLivestock(a,c,"corn",100)!=""||f.corn!=1{t.Fatal("feed conservation")}
 if collectAnimalManure(a,h,129)==""||collectAnimalManure(a,h,130)!=""||collectAnimalManure(a,h,131)==""||f.henManure!=1{t.Fatal("independent manure")}
 if collectHen(a,h,160)!=""||f.eggs!=2||f.pendingHenManure!=0||collectHen(a,h,161)==""{t.Fatal("no duplicate manure or eggs")}
 if collectCow(a,c,220)!=""||f.milk!=2||transferProductive(a,b,c)==""||collectAnimalManure(a,c,220)!=""||f.cowManure!=2{t.Fatal("milk and pending manure lock")}
 if startCompost(f,1,2,220)!=""||collectCompost(f,280)!=""||f.fertilizer!=3{t.Fatal("shared fertilizer")}
 hstate:=hens.get(h);hstate.care.health=40;hstate.care.sick=true
 if careLivestock(a,h,"treat",280)!=""||hstate.care.sick||f.animalMedicine!=0{t.Fatal("treatment")}
 if !projectedAnimalCare(hstate.care,86400).sick{t.Fatal("bounded neglect")}
}
