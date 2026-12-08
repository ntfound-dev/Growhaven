package world_full
import "testing"
func TestV01LivestockBreeding(cur realm,t *testing.T){
 oldToken,oldLedger,oldFarms,oldHens,oldCount,oldSpent:=productiveToken,productiveLedger,farms,hens,henCount,spentCoin
 defer func(){productiveToken=oldToken;productiveLedger=oldLedger;farms=oldFarms;hens=oldHens;henCount=oldCount;spentCoin=oldSpent}()
 productiveToken=nil;productiveLedger=nil;farms=farmTable{};hens=animalTable{};henCount=0
 func(cur realm){initProductive(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 f:=&farm{profession:"Rancher",coins:100,eggs:1,corn:3,energy:100,satiety:100,hydration:100};farms.set(a,f);farms.set(b,&farm{profession:"Rancher"})
 mother,e:=buyHen(a);if e!=""{t.Fatal(e)};father,e:=buyBreedingMale(a,"hen",100);if e!=""{t.Fatal(e)}
 if enableLivestockCare(a,mother,100)!=""||startLivestockBreeding(a,father,mother,100)==""||startLivestockBreeding(a,mother,father,100)!=""{t.Fatal("valid parent pair")}
 if f.eggs!=0||TotalSupply()!=2||ranchClassUsage(f,0)!=3||f.coins!=70{t.Fatal("reservation and cost")}
 if _,e:=buyHen(a);e==""{t.Fatal("reserved child capacity")}
 if transferProductive(a,b,mother)==""{t.Fatal("parent transfer lock")}
 if _,e:=listAsset(a,father,10,60,101);e==""{t.Fatal("parent listing lock")}
 if _,e:=finishLivestockBreeding(a,"hen",3699);e==""{t.Fatal("early incubation")}
 child,e:=finishLivestockBreeding(a,"hen",3700)
 if e!=""||assetOwner(child)!=a||TotalSupply()!=3||f.ownedHens!=3||animalMature(hens.get(child).care,3700){t.Fatal("unique juvenile")}
 if _,e:=finishLivestockBreeding(a,"hen",3701);e==""{t.Fatal("replay")}
 h:=hens.get(child);h.care.growthFeeds=3
 if animalMature(h.care,3701)||!animalMature(h.care,90100){t.Fatal("time and feed gates")}
}
