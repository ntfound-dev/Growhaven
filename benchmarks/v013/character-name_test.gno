package growhaven_v0_1_3

import ("strconv";"testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScaleCharacterName(t *testing.T){
 const n=1000000
 if nameOwner("missing")!=address(""){t.Fatal("missing name")}
 for i:=1;i<=n;i++{key:="fixture"+strconv.Itoa(i);characterNames.Set(key,address(key))}
 for i:=1;i<=n;i+=100{key:="fixture"+strconv.Itoa(i);if UsernameOwner(key)!=address(key)||UsernameAvailable(key){t.Fatal("name mismatch")}}
 if UsernameOwner("FIXTURE1000000")!=address("fixture1000000"){t.Fatal("normalized lookup")}
 characterNames.Remove("fixture1000000")
 characterNames.Set("renamed",address("fixture1000000"))
 if !UsernameAvailable("fixture1000000")||UsernameOwner("renamed")!=address("fixture1000000")||UsernameOwner("fixture999999")!=address("fixture999999"){t.Fatal("name index mutation")}
}
