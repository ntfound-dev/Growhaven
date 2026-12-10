package growhaven_v0_1_3

import ("testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScaleAnimal(t *testing.T){
 const n=1000000
 var idx animalTable
 if idx.get(0)!=nil{t.Fatal("missing animal")}
 for i:=1;i<=n;i++{idx.set(i,&hen{kind:"hen",ready:int64(i)})}
 for i:=1;i<=n;i+=100{v:=idx.get(i);if v==nil||v.ready!=int64(i)||v.kind!="hen"{t.Fatal("animal mismatch")}}
 v:=idx.get(n);if v==nil||v.ready!=int64(n){t.Fatal("last animal")};v.kind="cow"
 if idx.get(n).kind!="cow"||idx.get(n-1).kind!="hen"{t.Fatal("animal isolation")}
}
