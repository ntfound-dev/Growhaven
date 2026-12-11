package growhaven_v0_1_3
import "testing"
func TestV013FenceIndex(t *testing.T){
 f:=&farm{}
 if freeFenceIndex(f)!=0||fenceOwnedIndex(f,0)!=-1||fenceInstalledSlot(f,0)!=-1{t.Fatal("empty index")}
 f.v013.fenceNFTs[0]=7;f.v013.installedFenceIDs[2]=7
 if fenceOwnedIndex(f,7)!=0||fenceInstalledSlot(f,7)!=2||freeFenceIndex(f)!=1{t.Fatal("index")}
 f.v013.installedFenceIDs[2]=0
 if fenceInstalledSlot(f,7)!=-1||fenceOwnedIndex(f,7)!=0{t.Fatal("removal preserves owner index")}
 if changeFenceNFT(address(""),7,2,true)==""{t.Fatal("missing owner")}
}
