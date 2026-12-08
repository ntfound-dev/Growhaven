package world_full
import "testing"
func TestV01Apiary(cur realm,t *testing.T){
 oldToken,oldLedger,oldFarms,oldHens,oldCount,oldSpent:=productiveToken,productiveLedger,farms,hens,henCount,spentCoin
 oldProperty,oldPropertyLedger,oldPropertySeq,oldKinds,oldListings:=propertyToken,propertyLedger,propertySequence,propertyKinds,propertyListings
 defer func(){productiveToken=oldToken;productiveLedger=oldLedger;farms=oldFarms;hens=oldHens;henCount=oldCount;spentCoin=oldSpent;propertyToken=oldProperty;propertyLedger=oldPropertyLedger;propertySequence=oldPropertySeq;propertyKinds=oldKinds;propertyListings=oldListings}()
 productiveToken=nil;productiveLedger=nil;propertyToken=nil;propertyLedger=nil;propertySequence=0;propertyKinds=propertyKindTable{};propertyListings=propertyListingTable{};farms=farmTable{};hens=animalTable{};henCount=0
 func(cur realm){initProductive(cur);initProperty(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 f:=&farm{profession:"Rancher",coins:100,energy:100,satiety:100,hydration:100};farms.set(a,f);farms.set(b,&farm{profession:"Rancher"})
 id,e:=buyBeeColony(a);if e!=""{t.Fatal(e)}
 hive,e:=buyBeehive(a);if e!=""{t.Fatal(e)}
 if assetOwner(id)!=a||propertyOwner(hive)!=a||f.coins!=62{t.Fatal("NFT ownership and cost")}
 if feedBeeColony(a,id,100)==""||assignColony(b,id,hive)==""||assignColony(a,id,hive)!=""||assignColony(a,id,hive)==""{t.Fatal("assignment")}
 if moveProperty(a,b,hive)==""||transferProductive(a,b,id)==""{t.Fatal("occupied NFT lock")}
 *stock(f,"flower")=1;f.kitchenGoods[0]=1
 if fillApiaryWater(f,1)!=""||feedBeeColony(a,id,100)!=""||feedBeeColony(a,id,101)==""{t.Fatal("feed and water")}
 if collectHoney(a,id,174)==""||collectHoney(a,id,175)!=""||collectHoney(a,id,176)==""||f.honey!=2{t.Fatal("honey")}
 if unassignColony(a,id)==""||collectBeeswax(a,id)!=""||collectBeeswax(a,id)==""||f.beeswax!=1{t.Fatal("wax")}
 if unassignColony(a,id)!=""||transferProductive(a,b,id)!=""||moveProperty(a,b,hive)!=""{t.Fatal("empty NFT transfer")}
}
