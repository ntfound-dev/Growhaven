package growhaven_market_v0_1_3

import ("strconv";"testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScaleGrowCommodity(t *testing.T){
 const n=1000000
 if get(0)!=nil{t.Fatal("missing commodity")}
 sequence=n
 for i:=1;i<=n;i++{listings.Set(strconv.Itoa(i),&listing{seller:address("fixture"+strconv.Itoa(i)),item:"wheat",quantity:1,amount:int64(i),deadline:100,status:"OPEN"})}
 for i:=1;i<=n;i+=100{v:=get(i);if v==nil||v.amount!=int64(i)||v.status!="OPEN"{t.Fatal("commodity mismatch")}}
 v:=get(n);if v==nil||v.amount!=int64(n){t.Fatal("last commodity")}
 sellerCounts.Set(string(v.seller),1);end(v,"CANCELLED")
 if get(n).status!="CANCELLED"||active(v.seller)!=0||get(n-1).status!="OPEN"{t.Fatal("commodity isolation")}
}
