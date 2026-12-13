package growhaven_v0_1_5_5

import "testing"

// This is a compile/baseline check, not a signed settlement proof.
func TestUnifiedRealmBaseline(t *testing.T){
 if FarmCount()!=0||ListingCount()!=0||NFTListingCount()!=0{
  t.Fatal("unexpected initial game or market state")
 }
 if NPCQuote("wheat")!="v1|7|6"||NPCQuote("bread")!="v1|0|30"{
  t.Fatal("unified economy changed NPC prices")
 }
 if conversionStepForTest()!=100000{
  t.Fatal("conversion quote changed")
 }
}
func conversionStepForTest()int64{return growSettlementConversionAmount(1000)}
