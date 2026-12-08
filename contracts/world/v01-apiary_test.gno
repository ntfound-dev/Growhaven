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
 if feedBeeColony(a,id,100)==""||assignColony(b,id,hive,100)==""||assignColony(a,id,hive,100)!=""||assignColony(a,id,hive,100)==""{t.Fatal("assignment")}
 if moveProperty(a,b,hive)==""||transferProductive(a,b,id)==""{t.Fatal("occupied NFT lock")}
 f.sugarSyrup=1;f.wood=1;f.animalMedicine=1
 if colonyCareAction(a,id,"supplement",100)!=""||f.sugarSyrup!=0||honeyTestReady(id)!=0||collectHoney(a,id,100)==""{t.Fatal("supplement is not honey production")}
 *stock(f,"flower")=1;f.kitchenGoods[0]=1
 if fillApiaryWater(f,1)!=""||feedBeeColony(a,id,100)!=""||feedBeeColony(a,id,101)==""{t.Fatal("feed and water")}
 if colonyCareAction(a,id,"smoke",174)==""||colonyCareAction(a,id,"smoke",175)!=""||colonyCareAction(a,id,"smoke",176)==""||f.wood!=0{t.Fatal("single smoke per harvest")}
 if collectHoney(a,id,174)==""||collectHoney(a,id,175)!=""||collectHoney(a,id,176)==""||f.honey!=2{t.Fatal("honey")}
 if unassignColony(a,id,180)==""||collectBeeswax(a,id)!=""||collectBeeswax(a,id)==""||f.beeswax!=1{t.Fatal("wax")}
 if unassignColony(a,id,180)!=""||transferProductive(a,b,id)!=""||moveProperty(a,b,hive)!=""{t.Fatal("empty NFT transfer")}
}

func TestV01BeeCareProjection(t *testing.T){
 c:=beeCare{hive:1,lastUpdate:100,health:100,population:1000,strength:100,cleanliness:100}
 next:=projectBeeCare(c,100+86400)
 if !next.sick||next.hunger!=100||next.thirst!=100||next.population<100||c.health!=100{t.Fatal("bounded lazy care")}
 dormant:=c;dormant.hive=0
 if projectBeeCare(dormant,100+86400).health!=100{t.Fatal("dormant colony")}
}

func honeyTestReady(id int)int64{return hens.get(id).ready}

func TestV01ColonySplit(cur realm,t *testing.T){
 oldToken,oldLedger,oldFarms,oldHens,oldCount,oldSpent:=productiveToken,productiveLedger,farms,hens,henCount,spentCoin
 oldProperty,oldPropertyLedger,oldPropertySeq,oldKinds,oldListings:=propertyToken,propertyLedger,propertySequence,propertyKinds,propertyListings
 defer func(){productiveToken=oldToken;productiveLedger=oldLedger;farms=oldFarms;hens=oldHens;henCount=oldCount;spentCoin=oldSpent;propertyToken=oldProperty;propertyLedger=oldPropertyLedger;propertySequence=oldPropertySeq;propertyKinds=oldKinds;propertyListings=oldListings}()
 productiveToken=nil;productiveLedger=nil;propertyToken=nil;propertyLedger=nil;propertySequence=0;propertyKinds=propertyKindTable{};propertyListings=propertyListingTable{};farms=farmTable{};hens=animalTable{};henCount=0
 func(cur realm){initProductive(cur);initProperty(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")
 f:=&farm{profession:"Rancher",coins:100,sugarSyrup:4};farms.set(a,f)
 parent,e:=buyBeeColony(a);if e!=""{t.Fatal(e)}
 h1,e:=buyBeehive(a);if e!=""{t.Fatal(e)}
 h2,e:=buyBeehive(a);if e!=""{t.Fatal(e)}
 if assignColony(a,parent,h1,100)!=""{t.Fatal("assign")}
 if _,e:=splitBeeColony(a,parent,h2,100);e==""{t.Fatal("immature colony")}
 hens.get(parent).bee.population=1800
 child,e:=splitBeeColony(a,parent,h2,100)
 if e!=""||assetOwner(child)!=a||f.ownedColonies!=2||f.coins!=32||f.sugarSyrup!=2||hens.get(parent).bee.population+hens.get(child).bee.population!=1800||hens.get(child).bee.hive!=h2{t.Fatal("population and supply conservation")}
 if _,e:=splitBeeColony(a,parent,h2,101);e==""{t.Fatal("split replay")}
}
