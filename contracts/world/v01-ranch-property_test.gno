package world_full
import "testing"
func TestV01RanchExpansion(cur realm,t *testing.T){
 oldToken,oldLedger,oldFarms,oldSeq,oldKinds,oldListings,oldSpent:=propertyToken,propertyLedger,farms,propertySequence,propertyKinds,propertyListings,spentCoin
 defer func(){propertyToken=oldToken;propertyLedger=oldLedger;farms=oldFarms;propertySequence=oldSeq;propertyKinds=oldKinds;propertyListings=oldListings;spentCoin=oldSpent}()
 propertyToken=nil;propertyLedger=nil;farms=farmTable{};propertySequence=0;propertyKinds=propertyKindTable{};propertyListings=propertyListingTable{}
 func(cur realm){initProperty(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 f:=&farm{profession:"Rancher",coins:1000};g:=&farm{profession:"Rancher"};farms.set(a,f);farms.set(b,g)
 if ranchSpeciesCapacity(f,"cow")!=3||ranchSpeciesCapacity(f,"hen")!=3{t.Fatal("base")}
 first,e:=buyRanchExpansion(a,"barnExpansion");if e!=""||ranchSpeciesCapacity(f,"cow")!=6||ranchSpeciesCapacity(f,"hen")!=3{t.Fatal("independent expansion")}
 second,e:=buyRanchExpansion(a,"barnExpansion");if e!=""||ranchSpeciesCapacity(f,"cow")!=12{t.Fatal("tier 3")}
 third,e:=buyRanchExpansion(a,"barnExpansion");if e!=""||ranchSpeciesCapacity(f,"cow")!=24{t.Fatal("tier 4")}
 if _,e:=buyRanchExpansion(a,"barnExpansion");e==""{t.Fatal("bounded cap")}
 f.ownedCows=13
 if _,e:=listProperty(a,third,10,60,100);e==""{t.Fatal("occupied expansion")}
 f.ownedCows=12
 nonce,e:=listProperty(a,third,10,60,100);if e!=""||ranchSpeciesCapacity(f,"cow")!=12{t.Fatal("listed capacity reservation")}
 if closePropertyListing(a,third,nonce,101,false)!=""||moveProperty(a,b,first)==""||moveProperty(a,b,third)!=""||ranchSpeciesCapacity(g,"cow")!=6||ranchSpeciesCapacity(f,"cow")!=12||propertyOwner(third)!=b{t.Fatal("portable tail right")}
 if moveProperty(a,b,second)==""{t.Fatal("remaining capacity lock")}
}
