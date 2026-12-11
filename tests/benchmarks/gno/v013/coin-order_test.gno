package growhaven_v0_1_3

import ("strconv";"testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScaleCoinOrder(t *testing.T){
 const n=1000000
 var idx orderTable
 if idx.get(0)!=nil{t.Fatal("missing order")}
 for i:=1;i<=n;i++{idx.set(i,&order{buyer:address("fixture"+strconv.Itoa(i)),item:"wheat",quantity:1,reward:i,status:openOrder})}
 for i:=1;i<=n;i+=100{v:=idx.get(i);if v==nil||v.reward!=i||v.status!=openOrder{t.Fatal("order mismatch")}}
 v:=idx.get(n);if v==nil||v.reward!=n{t.Fatal("last order")};v.status=cancelledOrder
 if idx.get(n).status!=cancelledOrder||idx.get(n-1).status!=openOrder{t.Fatal("order isolation")}
}
