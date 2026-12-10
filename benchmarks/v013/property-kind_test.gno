package growhaven_v0_1_3

import ("testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScalePropertyKind(t *testing.T){
 const n=1000000
 var idx propertyKindTable
 if idx.get(0)!=""{t.Fatal("missing property")}
 for i:=1;i<=n;i++{kind:="land";if i%2==0{kind="fence"};idx.set(i,kind)}
 for i:=1;i<=n;i+=99{kind:="land";if i%2==0{kind="fence"};if idx.get(i)!=kind{t.Fatal("property kind mismatch")}}
 if idx.get(n)!="fence"{t.Fatal("last property")};idx.set(n,"beehive")
 if idx.get(n)!="beehive"||idx.get(n-1)!="land"{t.Fatal("property isolation")}
}
