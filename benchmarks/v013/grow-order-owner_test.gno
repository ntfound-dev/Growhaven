package growhaven_market_v0_1_3

import ("strconv";"testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScaleGrowOrderOwner(t *testing.T){
 const n=1000000
 if orderIndex(address("missing")).buy[0]!=0{t.Fatal("missing owner index")}
 for i:=1;i<=n;i++{owner:=address("fixture"+strconv.Itoa(i));v:=growOrderIndex{};addOrderID(v.buy[:],i);storeOrderIndex(owner,v)}
 for i:=1;i<=n;i+=100{if orderIndex(address("fixture"+strconv.Itoa(i))).buy[0]!=i{t.Fatal("order owner mismatch")}}
 owner:=address("fixture1000000");v:=orderIndex(owner);if v.buy[0]!=n{t.Fatal("last owner index")};removeOrderID(v.buy[:],n);storeOrderIndex(owner,v)
 if orderIndex(owner).buy[0]!=0||orderIndex(address("fixture999999")).buy[0]!=n-1{t.Fatal("owner index isolation")}
}
