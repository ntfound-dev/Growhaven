package world_full

import "testing"

func TestBalancedTradeAndAssetIndexes(t *testing.T){
 var o orderTable
 var b barterTable
 var h animalTable
 var kinds propertyKindTable
 var listings propertyListingTable
 var active activeTradeTable
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")
 c:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 if o.get(1)!=nil||b.get(1)!=nil||h.get(1)!=nil||kinds.get(1)!=""||listings.get(1).nonce!=0||active.get(a)!=0{t.Fatal("missing key defaults")}
 for id:=1;id<=128;id++{
  o.set(id,&order{buyer:a,reward:id,status:openOrder})
  b.set(id,&barter{maker:a,giveQty:id,status:"OPEN"})
  h.set(id,&hen{kind:"hen"})
  kinds.set(id,"land")
  listings.set(id,propertyListing{nonce:id,price:id})
 }
 for id:=1;id<=128;id++{
  if o.get(id).reward!=id||b.get(id).giveQty!=id||h.get(id).kind!="hen"||kinds.get(id)!="land"||listings.get(id).nonce!=id{t.Fatal("index mismatch")}
 }
 o.get(64).status=cancelledOrder
 b.get(64).status="CANCELLED"
 h.get(64).kind="cow"
 r:=listings.get(64);r.price=0;listings.set(64,r)
 if o.get(64).status!=cancelledOrder||o.get(63).status!=openOrder||b.get(64).status!="CANCELLED"||b.get(63).status!="OPEN"||h.get(64).kind!="cow"||h.get(63).kind!="hen"||listings.get(64).nonce!=64||listings.get(64).price!=0||listings.get(63).price!=63{t.Fatal("record isolation or nonce")}
 active.add(a,1);active.add(a,1);active.add(c,1);active.add(a,-1);active.add(a,-1)
 if active.get(a)!=0||active.get(c)!=1||active.tree.Has(string(a)){t.Fatal("active counter removal")}
 active.add(a,1)
 if active.get(a)!=1||active.get(c)!=1{t.Fatal("counter reuse")}
}
