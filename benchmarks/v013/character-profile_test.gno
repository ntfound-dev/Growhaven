package growhaven_v0_1_3

import ("strconv";"testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScaleCharacterProfile(t *testing.T){
 const n=1000000
 if profileFor(address("missing"))!=nil{t.Fatal("missing profile")}
 for i:=1;i<=n;i++{key:="fixture"+strconv.Itoa(i);characterProfiles.Set(key,&characterProfile{id:i,username:key,normalized:key,gender:"male",appearance:1,createdAt:1,renamedAt:1})}
 for i:=1;i<=n;i+=100{key:="fixture"+strconv.Itoa(i);v:=profileFor(address(key));if v==nil||v.id!=i||v.normalized!=key{t.Fatal("profile mismatch")}}
 v:=profileFor(address("fixture1000000"));if v==nil||v.id!=n{t.Fatal("last profile")}
 v.username="renamed"
 if profileFor(address("fixture1000000")).username!="renamed"||profileFor(address("fixture999999")).username!="fixture999999"{t.Fatal("profile isolation")}
}
