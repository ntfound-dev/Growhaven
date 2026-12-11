package growhaven_market_v0_1_3

import ("strconv";"testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScaleGrowService(t *testing.T){
 const n=1000000
 if offer(address("missing"),"repair").revision!=0{t.Fatal("missing service")}
 for i:=1;i<=n;i++{owner:=address("fixture"+strconv.Itoa(i));serviceOffers.Set(serviceKey(owner,"repair"),serviceOffer{amount:int64(i),deadline:100,revision:1})}
 for i:=1;i<=n;i+=100{v:=offer(address("fixture"+strconv.Itoa(i)),"repair");if v.amount!=int64(i)||v.revision!=1{t.Fatal("service mismatch")}}
 owner:=address("fixture1000000");v:=offer(owner,"repair");if v.amount!=int64(n){t.Fatal("last offer")};v.amount=0;v.revision++;serviceOffers.Set(serviceKey(owner,"repair"),v)
 if offer(owner,"repair").revision!=2||offer(owner,"repair").amount!=0||offer(address("fixture999999"),"repair").revision!=1{t.Fatal("service isolation")}
}
