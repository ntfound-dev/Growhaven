package growhaven_v0_1_3
import "testing"
func TestV013ReferralReleaseGates(t *testing.T){
 if !referralQualificationEnabled||!referralRewardEnabled||!referralReviewEnabled||referralReviewAuthority!="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v"{t.Fatal("reviewed release configuration missing")}
 if qualifyReferralV013(address(""),100)==""{t.Fatal("unregistered qualification")}
 if _,e:=mintReferralCosmetic(address(""),"referral_banner");e==""{t.Fatal("unowned mint")}
 if referralMilestone("referral_banner")!=10||referralMilestone("referral_crest")!=25||referralCosmeticIndex("default")!=-1{t.Fatal("milestones")}
 if rankCategoryV013("Weekly Referral")!=7||rankCategoryV013("All-time Referral")!=8||rankWeekV013(7,604800)!=1||rankWeekV013(8,604800)!=0{t.Fatal("referral periods")}
}
