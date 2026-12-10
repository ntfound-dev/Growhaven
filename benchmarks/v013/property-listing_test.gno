package growhaven_v0_1_3

import ("testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScalePropertyListing(t *testing.T){
 const n=1000000
 var idx propertyListingTable
 if idx.get(0).nonce!=0{t.Fatal("missing listing")}
 for i:=1;i<=n;i++{idx.set(i,propertyListing{nonce:i,price:i,deadline:100})}
 for i:=1;i<=n;i+=100{v:=idx.get(i);if v.nonce!=i||v.price!=i{t.Fatal("listing mismatch")}}
 v:=idx.get(n);if v.nonce!=n||v.price!=n{t.Fatal("last listing")};v.price=0;idx.set(n,v)
 if idx.get(n).price!=0||idx.get(n).nonce!=n||idx.get(n-1).price!=n-1{t.Fatal("listing isolation")}
}
