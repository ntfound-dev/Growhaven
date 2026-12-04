package world_full

import "testing"

func TestBalancedTradeAndAssetIndexes(t *testing.T){
 var o orderTable
 var b barterTable
 var h animalTable
 var kinds propertyKindTable
 var listings propertyListingTable
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")
 if o.get(1)!=nil||b.get(1)!=nil||h.get(1)!=nil||kinds.get(1)!=""||listings.get(1).nonce!=0{t.Fatal("missing key defaults")}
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
 var first,second [10]int
 if countActiveIDs(first[:])!=0{t.Fatal("empty slots")}
 for id:=1;id<=10;id++{insertActiveID(first[:],id)}
 insertActiveID(second[:],11)
 if countActiveIDs(first[:])!=10||countActiveIDs(second[:])!=1{t.Fatal("active limit")}
 removeActiveID(first[:],5)
 if countActiveIDs(first[:])!=9||countActiveIDs(second[:])!=1{t.Fatal("active removal")}
 insertActiveID(first[:],12)
 if countActiveIDs(first[:])!=10||countActiveIDs(second[:])!=1{t.Fatal("slot reuse")}
 for id:=1;id<=10;id++{if id!=5{removeActiveID(first[:],id)}}
 removeActiveID(first[:],12)
 if countActiveIDs(first[:])!=0||countActiveIDs(second[:])!=1{t.Fatal("active slot isolation")}
}
