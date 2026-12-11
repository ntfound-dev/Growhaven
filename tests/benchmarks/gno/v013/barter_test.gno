package growhaven_v0_1_3

import ("strconv";"testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScaleBarter(t *testing.T){
 const n=1000000
 var idx barterTable
 if idx.get(0)!=nil{t.Fatal("missing barter")}
 for i:=1;i<=n;i++{idx.set(i,&barter{maker:address("fixture"+strconv.Itoa(i)),give:"wheat",want:"corn",giveQty:i,wantQty:1,status:"OPEN"})}
 for i:=1;i<=n;i+=100{v:=idx.get(i);if v==nil||v.giveQty!=i||v.status!="OPEN"{t.Fatal("barter mismatch")}}
 v:=idx.get(n);if v==nil||v.giveQty!=n{t.Fatal("last barter")};v.status="CANCELLED"
 if idx.get(n).status!="CANCELLED"||idx.get(n-1).status!="OPEN"{t.Fatal("barter isolation")}
}
