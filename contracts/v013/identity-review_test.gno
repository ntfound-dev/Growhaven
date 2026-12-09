package growhaven_v0_1_3
import ("testing";"gno.land/p/nt/avl/v0")
func TestV013ReferralReviewReplay(t *testing.T){
 oldR,oldC,oldI,oldV:=referralRegistrations,referralChildren,referralCounts,referralReviews
 defer func(){referralRegistrations=oldR;referralChildren=oldC;referralCounts=oldI;referralReviews=oldV}()
 referralRegistrations=avl.Tree{};referralChildren=avl.Tree{};referralCounts=avl.Tree{};referralReviews=avl.Tree{}
 registerReferral(1,0,10);registerReferral(2,1,11)
 if recordReferralReview(1,1,"approved",200,100)==""{t.Fatal("non-referral review")}
 if recordReferralReview(2,1,"approved",100+referralReviewTTL+1,100)==""{t.Fatal("unbounded approval")}
 if recordReferralReview(2,1,"approved",200,100)!=""||!reviewFresh(2,199)||reviewFresh(2,200){t.Fatal("approval expiry")}
 if recordReferralReview(2,1,"approved",300,100)==""||recordReferralReview(2,3,"invalid",0,100)==""{t.Fatal("replay or skipped nonce")}
 if recordReferralReview(2,2,"invalid",0,100)!=""||reviewFresh(2,101)||referralStatus(2)!="Invalid"{t.Fatal("invalid status")}
 if recordReferralReview(2,3,"pending",0,100)!=""{t.Fatal("review correction")}
 referralRecord(2).qualifiedAt=100
 if recordReferralReview(2,4,"invalid",0,100)==""{t.Fatal("post-award reversal not yet supported")}
}
