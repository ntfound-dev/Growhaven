package world_full

import "testing"

func TestV01RanchFeed(t *testing.T){
 f:=&farm{profession:"Rancher",corn:2,wheat:2,energy:100,satiety:100,hydration:100}
 if startRanchFeed(f,"poultryFeed",2,100)!=""||f.corn!=0||f.wheat!=0||startRanchFeed(f,"hay",1,101)==""{t.Fatal("bounded feed job")}
 if collectRanchFeed(f,279)==""||collectRanchFeed(f,280)!=""||collectRanchFeed(f,281)==""||*stock(f,"poultryFeed")!=4||inventoryUsed(f)!=4{t.Fatal("feed settlement")}
 *stock(f,"grass")=2
 if startRanchFeed(f,"hay",1,300)!=""||collectRanchFeed(f,360)!=""||*stock(f,"hay")!=2{t.Fatal("hay")}
 f.corn=1
 if startRanchFeed(f,"cattleFeed",1,400)!=""||collectRanchFeed(f,520)!=""||*stock(f,"hay")!=0||*stock(f,"cattleFeed")!=2{t.Fatal("cattle feed")}
 if n,q:=livestockFeedTerms("cow","cattleFeed");n!=1||q!=100{t.Fatal("feed terms")}
 if startRanchFeed(&farm{profession:"Farmer",corn:5,wheat:5},"poultryFeed",1,100)==""{t.Fatal("Rancher only")}
}
