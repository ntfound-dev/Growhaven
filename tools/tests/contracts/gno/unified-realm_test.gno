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

func TestUnifiedDailyNPCRequest(t *testing.T){
 oldIssued,oldSpent,oldDay,oldPaid,oldCommunity,oldRecycled:=issuedCoin,spentCoin,questDay,questPaid,communityPaid,dailyRecycled
 defer func(){issuedCoin=oldIssued;spentCoin=oldSpent;questDay=oldDay;questPaid=oldPaid;communityPaid=oldCommunity;dailyRecycled=oldRecycled}()
 now:=int64(300000);day:=now/86400+1
 questDay=day;questPaid=0
 // A simulated state fixture, not a signed trade or provenance assertion.
 for _,role:=range []string{"Farmer","Rancher","Chef","Craftsman"}{
  f:=&farm{profession:role,coins:20}
  item:=dailyNPCItem(role,day,0)
  if item==""||dailyNPCItem(role,day+1,0)==item{t.Fatal("request rotation")}
  price:=npcPrice(item,false);stockCount:=stock(f,item)
  if price<=0||stockCount==nil{t.Fatal("request quote")}
  *stockCount=1
  if completeDailyNPCRequest(f,item,0,now)==""{t.Fatal("unearned request")}
  recordDailyNPCProduction(f,now)
  dailyNPCProgress(f,now).traded=true
  recordDailyWork(f,now);recordDailyWork(f,now)
  if dailyNPCRequestReady(f,now+86400){t.Fatal("stale evidence")}
  before:=issuedCoin
  if completeDailyNPCRequest(f,item,0,now)!=""||*stockCount!=0||f.coins!=20+price+3||issuedCoin!=before+int64(price+3)||npcCoinRemaining(f,now)!=npcDailyCoinLimit-price{t.Fatal("request settlement")}
  if completeDailyNPCRequest(f,item,0,now)==""||completeQuest(f,"daily",now)==""||issuedCoin!=before+int64(price+3){t.Fatal("shared daily replay")}
 }
 f:=&farm{profession:"Farmer",coins:20}
 item:=dailyNPCItem("Farmer",day,0);*stock(f,item)=1
 recordDailyNPCProduction(f,now);dailyNPCProgress(f,now).traded=true
 recordDailyWork(f,now);recordDailyWork(f,now)
 questPaid=maxDailyRewardPaid
 before:=issuedCoin
 if completeDailyNPCRequest(f,item,0,now)==""||*stock(f,item)!=1||f.coins!=20||issuedCoin!=before{t.Fatal("quest budget rejection")}
}
