package growhaven_v0_1_3
import ("testing";"strconv")
func TestV013RankIndex(t *testing.T){
 var root *rankNodeV013
 for i:=1;i<=1000;i++{root=rankInsertV013(root,rankKeyV013{owner:address("fixture"+strconv.Itoa(i)),points:int64(i)})}
 if rankSizeV013(root)!=1000||rankHeightV013(root)>16{t.Fatal("AVL size or height")}
 key:=rankKeyV013{owner:address("fixture500"),points:500}
 if rankPositionV013(root,key)!=501{t.Fatal("exact outside-top-10 rank")}
 first:=rankAtV013(root,1).key
 root=rankDeleteV013(root,first);first.points=-5;root=rankInsertV013(root,first)
 if rankPositionV013(root,first)!=1000||rankAtV013(root,1).key.points!=999||rankSizeV013(root)!=1000{t.Fatal("falling score must promote next player")}
 for i:=1;i<=1000;i++{n:=rankAtV013(root,i);if n==nil||rankPositionV013(root,n.key)!=i{t.Fatal("rank/select mismatch")}}
}
func TestV013RankTies(t *testing.T){
 a:=rankKeyV013{owner:address("b"),points:7};b:=rankKeyV013{owner:address("a"),points:7}
 root:=rankInsertV013(rankInsertV013(nil,a),b)
 if rankPositionV013(root,b)!=1||rankPositionV013(root,a)!=2{t.Fatal("tie order")}
 root=rankDeleteV013(root,b);if rankSizeV013(root)!=1||rankPositionV013(root,a)!=1{t.Fatal("delete")}
}
