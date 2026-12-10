package growhaven_market_v0_1_3

import ("strconv";"testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScaleGrowOrder(t *testing.T){
 const n=1000000
 if getGrowOrder(0)!=nil{t.Fatal("missing GROW order")}
 growOrderSequence=n
 for i:=1;i<=n;i++{growOrders.Set(strconv.Itoa(i),&growOrder{buyer:address("fixture"+strconv.Itoa(i)),item:"wheat",quantity:1,amount:int64(i),status:"OPEN"})}
 for i:=1;i<=n;i+=100{v:=getGrowOrder(i);if v==nil||v.amount!=int64(i)||v.status!="OPEN"{t.Fatal("GROW order mismatch")}}
 v:=getGrowOrder(n);if v==nil||v.amount!=int64(n){t.Fatal("last GROW order")};v.status="CANCELLED"
 if getGrowOrder(n).status!="CANCELLED"||getGrowOrder(n-1).status!="OPEN"{t.Fatal("GROW order isolation")}
}
