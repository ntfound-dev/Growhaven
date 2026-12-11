package growhaven_v0_1_3

import ("strconv";"testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScaleOrdinal(t *testing.T){
 const n=1000000
 var idx farmOrdinalTable
 if idx.get(0)!=address(""){t.Fatal("missing ordinal")}
 for i:=1;i<=n;i++{idx.set(i,address("fixture"+strconv.Itoa(i)))}
 for i:=1;i<=n;i+=100{if idx.get(i)!=address("fixture"+strconv.Itoa(i)){t.Fatal("ordinal mismatch")}}
 if idx.get(n)!=address("fixture1000000"){t.Fatal("last ordinal")}
}
