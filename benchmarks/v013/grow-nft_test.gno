package growhaven_market_v0_1_3

import ("strconv";"testing")

// Isolated VM storage benchmark, not a transaction or chain throughput test.
func TestV013ScaleGrowNFT(t *testing.T){
 const n=1000000
 if getNFTListing(0)!=nil{t.Fatal("missing NFT listing")}
 nftSequence=n
 for i:=1;i<=n;i++{nftListings.Set(strconv.Itoa(i),&nftListing{seller:address("fixture"+strconv.Itoa(i)),collection:"property",tokenID:i,snapshot:"fixture",amount:int64(i),deadline:100,status:"OPEN"})}
 for i:=1;i<=n;i+=100{v:=getNFTListing(i);if v==nil||v.tokenID!=i||v.status!="OPEN"{t.Fatal("NFT listing mismatch")}}
 v:=getNFTListing(n);if v==nil||v.tokenID!=n{t.Fatal("last NFT listing")}
 sellerCounts.Set(string(v.seller),1);endNFT(v,"CANCELLED")
 if getNFTListing(n).status!="CANCELLED"||active(v.seller)!=0||getNFTListing(n-1).status!="OPEN"{t.Fatal("NFT isolation")}
}
