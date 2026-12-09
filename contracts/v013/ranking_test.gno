package growhaven_v0_1_3
import ("testing";"strconv";"gno.land/p/nt/avl/v0")
func TestV013RankIndex(t *testing.T){verifyV013RankScale(t,1000)}
func TestV013RankIndex10000(t *testing.T){verifyV013RankScale(t,10000)}
func TestV013RankIndex100000(t *testing.T){verifyV013RankScale(t,100000)}
func TestV013RankIndex1000000(t *testing.T){verifyV013RankScale(t,1000000)}
func rankScaleHeightLimit(count int)int{
 switch count{case 1000:return 16;case 10000:return 20;case 100000:return 25;case 1000000:return 30};panic("unsupported scale")
}
func scaleSampleStep(count int)int{if count<=10000{return 1};return count/10000}
func verifyV013RankScale(t *testing.T,count int){
 var root *rankNodeV013
 for i:=1;i<=count;i++{root=rankInsertV013(root,rankKeyV013{owner:address("fixture"+strconv.Itoa(i)),points:int64(i)})}
 if rankSizeV013(root)!=count||rankHeightV013(root)>rankScaleHeightLimit(count){t.Fatal("AVL size or height")}
 mid:=count/2;key:=rankKeyV013{owner:address("fixture"+strconv.Itoa(mid)),points:int64(mid)}
 if rankPositionV013(root,key)!=count-mid+1{t.Fatal("exact outside-top-10 rank")}
 first:=rankAtV013(root,1).key
 root=rankDeleteV013(root,first);first.points=-5;root=rankInsertV013(root,first)
 if rankPositionV013(root,first)!=count||rankAtV013(root,1).key.points!=int64(count-1)||rankSizeV013(root)!=count{t.Fatal("falling score must promote next player")}
 for i:=1;i<=count;i+=scaleSampleStep(count){n:=rankAtV013(root,i);if n==nil||rankPositionV013(root,n.key)!=i{t.Fatal("rank/select mismatch")}}
}
func TestV013RankTies(t *testing.T){
 a:=rankKeyV013{owner:address("b"),points:7};b:=rankKeyV013{owner:address("a"),points:7}
 root:=rankInsertV013(rankInsertV013(nil,a),b)
 if rankPositionV013(root,b)!=1||rankPositionV013(root,a)!=2{t.Fatal("tie order")}
 root=rankDeleteV013(root,b);if rankSizeV013(root)!=1||rankPositionV013(root,a)!=1{t.Fatal("delete")}
}

func TestV013ReferralIndex1000(t *testing.T){verifyV013ReferralScale(t,1000)}
func TestV013ReferralIndex10000(t *testing.T){verifyV013ReferralScale(t,10000)}
func TestV013ReferralIndex100000(t *testing.T){verifyV013ReferralScale(t,100000)}
func TestV013ReferralIndex1000000(t *testing.T){verifyV013ReferralScale(t,1000000)}
func verifyV013ReferralScale(t *testing.T,count int){
 oldR,oldC,oldI:=referralRegistrations,referralChildren,referralCounts
 defer func(){referralRegistrations=oldR;referralChildren=oldC;referralCounts=oldI}()
 referralRegistrations=avl.Tree{};referralChildren=avl.Tree{};referralCounts=avl.Tree{}
 registerReferral(1,0,1)
 for id:=2;id<=count;id++{registerReferral(id,1,int64(id))}
 if referralCount(1)!=count-1{t.Fatal("referral index count")}
 if referralChildren.Get(referralChildKey(1,count-1)).(int)!=count||referralRecord(count).parent!=1{t.Fatal("last referral index")}
 for i:=1;i<count;i+=scaleSampleStep(count){id:=referralChildren.Get(referralChildKey(1,i)).(int);if id!=i+1||referralRecord(id).parent!=1{t.Fatal("referral index integrity")}}
}
