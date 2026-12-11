package growhaven_v0_1_3

import ("strconv";"testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScaleFarm(t *testing.T){
 const n=1000000
 var idx farmTable
 if idx.get(address("missing"))!=nil{t.Fatal("missing farm")}
 for i:=1;i<=n;i++{idx.set(address("fixture"+strconv.Itoa(i)),&farm{coins:i,energy:100,profession:"Farmer"})}
 for i:=1;i<=n;i+=100{f:=idx.get(address("fixture"+strconv.Itoa(i)));if f==nil||f.coins!=i||f.energy!=100{t.Fatal("farm index mismatch")}}
 f:=idx.get(address("fixture1000000"));if f==nil||f.coins!=n{t.Fatal("last farm")}
 f.coins=1
 if idx.get(address("fixture1000000")).coins!=1||idx.get(address("fixture999999")).coins!=n-1{t.Fatal("farm isolation")}
}
