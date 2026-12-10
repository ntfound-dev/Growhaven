package growhaven_v0_1_3

import ("testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScaleTool(t *testing.T){
 const n=1000000
 var idx farmToolTable
 if idx.get(0)!=nil{t.Fatal("missing tool")}
 for i:=1;i<=n;i++{idx.set(i,&farmToolRecord{kind:"hoe",uses:50,nonce:i,equipped:true})}
 for i:=1;i<=n;i+=100{v:=idx.get(i);if v==nil||v.nonce!=i||v.uses!=50||!v.equipped{t.Fatal("tool mismatch")}}
 v:=idx.get(n);if v==nil||v.nonce!=n{t.Fatal("last tool")};v.uses--
 if idx.get(n).uses!=49||idx.get(n-1).uses!=50{t.Fatal("tool isolation")}
}
