package growhaven_v0_1_3

import "testing"

func TestV013ReferralDistinctTradeEvidence(t *testing.T){
 a:=productionActivityV013{}
 recordDistinctReferralPeer(&a,9)
 recordDistinctReferralPeer(&a,9)
 if a.tradePeerCount!=1{t.Fatal("duplicate buyer counted")}
 recordDistinctReferralPeer(&a,11)
 recordDistinctReferralPeer(&a,12)
 if a.tradePeerCount!=2||a.tradePeers[0]!=9||a.tradePeers[1]!=11{t.Fatal("bounded distinct peers")}
 if referralEvidenceReady(nil)||referralEvidenceReady(&farm{}){t.Fatal("unclaimed evidence")}
}
func TestV013NoProductionBeforeStarter(t *testing.T){
 f:=&farm{profession:"Chef"}
 recordPrimaryProduction(f,"Chef",100)
 recordPrimaryProduction(f,"Craftsman",100)
 if f.v013.activityV013.completed!=0||f.v013.activityV013.weekly!=0{t.Fatal("unclaimed production counted")}
}
