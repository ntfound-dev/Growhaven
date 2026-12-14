package growhaven_v0_1_6

import "testing"

// This is a compile/baseline check, not a signed settlement proof.
func TestUnifiedRealmBaseline(t *testing.T){
 if FarmCount()!=0||ListingCount()!=0||NFTListingCount()!=0{
  t.Fatal("unexpected initial game or market state")
 }
 if NPCQuote("wheat")!="v1|7|6"||NPCQuote("bread")!="v1|0|30"{
  t.Fatal("unified economy changed NPC prices")
 }
 if UnifiedConversionEnabled(){t.Fatal("unapproved conversion enabled")}
 // Even a funded account with old tutorial flags cannot bypass the starter.
 for _,role:=range []string{"Farmer","Rancher","Chef","Craftsman"}{
  f:=&farm{profession:role,coins:2000,tutorialHarvested:true,tutorialSold:true}
  if conversionDebit(f,1000)!="conversion debit unavailable"||f.coins!=2000{t.Fatal("unclaimed starter conversion")}
 }
 if conversionDebit(nil,1000)!="conversion debit unavailable"{t.Fatal("missing farm conversion")}
 if conversionStepForTest()!=100000||growSettlementConversionAmount(1)!=100||growSettlementConversionAmount(1010001)!=101000100||growSettlementConversionAmount(maxBalance)!=int64(maxBalance)*100||growSettlementConversionAmount(0)!=0{
  t.Fatal("conversion quote changed")
 }
}
func conversionStepForTest()int64{return growSettlementConversionAmount(1000)}

func TestUnifiedDailyNPCRequest(t *testing.T){
 oldIssued,oldSpent,oldDay,oldPaid,oldCommunity,oldRecycled:=issuedCoin,spentCoin,questDay,questPaid,communityPaid,dailyRecycled
 oldBook:=normalDailyBook;normalDailyBook=deferredDailyBook{}
 defer func(){issuedCoin=oldIssued;spentCoin=oldSpent;questDay=oldDay;questPaid=oldPaid;communityPaid=oldCommunity;dailyRecycled=oldRecycled;normalDailyBook=oldBook}()
 now:=int64(300000);day:=now/86400+1
 questDay=day;questPaid=0
 // A simulated state fixture, not a signed trade or provenance assertion.
 owners:=[]address{address("g16t4tjza5a3827nvc75gq6m82axpdrjrv52cfq6"),address("g16xpwg6la832jyw5c03s3m9vaga9h6wyp523st7"),address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v"),address("g1xe85c2zdr4xzqv4fa7yduz54vyu4qd8mgrtmrn")}
 for i,role:=range []string{"Farmer","Rancher","Chef","Craftsman"}{
  f:=&farm{profession:role,coins:20};f.v013.rankingOwner=owners[i]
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
  if completeDailyNPCRequest(f,item,0,now)!=""||*stockCount!=0||f.coins!=20+price||issuedCoin!=before+int64(price)||npcCoinRemaining(f,now)!=npcDailyCoinLimit-price{t.Fatal("request settlement")}
  if completeDailyNPCRequest(f,item,0,now)==""||completeQuest(f,"daily",now)==""||issuedCoin!=before+int64(price){t.Fatal("shared daily replay")}
 }
 f:=&farm{profession:"Farmer",coins:20}
 item:=dailyNPCItem("Farmer",day,0);*stock(f,item)=1
 recordDailyNPCProduction(f,now);dailyNPCProgress(f,now).traded=true
 recordDailyWork(f,now);recordDailyWork(f,now)
 f.v013.rankingOwner=owners[0]
 before:=issuedCoin
 if completeDailyNPCRequest(f,item,0,now)==""||*stock(f,item)!=1||f.coins!=20||issuedCoin!=before{t.Fatal("duplicate identity rejection")}
 checkpointDailyRewards(now+86400)
 if normalDailyBook.outstanding!=12||normalDailyBook.reservedRecycled!=0{t.Fatal("deferred daily liability")}
 for _,owner:=range owners{if n,err:=claimDeferredDay(&normalDailyBook,owner,day,day+1,3);err!=""||n!=3{t.Fatal("deferred entitlement")}}
 if normalDailyBook.outstanding!=0||issuedCoin!=before{t.Fatal("private ledger cannot issue")}
}

func TestUnifiedProductiveTrait(t *testing.T){
 for i:=1;i<=18;i++{if craftedToolEndurance(i)!=1+(i-1)%3{t.Fatal("trait distribution")}}
 for _,kind:=range []string{"hoe","milkBucket","chefKnife","hammer"}{
  for grade:=0;grade<=3;grade++{
   f:=&farm{energy:50}
   r:=&farmToolRecord{kind:kind,uses:2,equipped:true,endurance:grade}
   if !consumeProductiveToolCharge(f,r)||f.energy!=50+grade||r.uses!=1||!r.equipped{t.Fatal("first tool charge")}
   if !consumeProductiveToolCharge(f,r)||f.energy!=50+2*grade||r.uses!=0||r.equipped{t.Fatal("last tool charge")}
   if consumeProductiveToolCharge(f,r)||f.energy!=50+2*grade{t.Fatal("depleted tool bonus")}
   r.uses=2
   if consumeProductiveToolCharge(f,r)||r.uses!=2{t.Fatal("unequipped tool bonus")}
   r.equipped=true;r.price=10
   if consumeProductiveToolCharge(f,r)||r.uses!=2{t.Fatal("listed tool bonus")}
   r.price=0;f.energy=99
   expected:=99+grade;if expected>100{expected=100}
   if !consumeProductiveToolCharge(f,r)||f.energy!=expected||r.uses!=1{t.Fatal("energy liabilityLimit")}
  }
 }
}

func TestUnifiedEstateTrait(t *testing.T){
 for grade:=0;grade<=3;grade++{
  if estateDuration(45,grade)!=45-int64(grade)||estateDuration(10,grade)!=10||estateDuration(11,grade)<10||estateDuration(5,grade)!=5{t.Fatal("duration bounds")}
 }
 if estateTraitGrade(0)!=0||estateTraitGrade(1)!=1||estateTraitGrade(2)!=2||estateTraitGrade(3)!=3||estateTraitGrade(4)!=1{t.Fatal("estate grade")}
 for _,kind:=range []string{"land","Chef","Craftsman"}{
  f:=&farm{profession:"Farmer"};if kind!="land"{f.profession=kind}
  if estateSlotGrade(f,kind,0)!=0||estateSlotGrade(f,kind,-1)!=0||estateSlotGrade(f,kind,24)!=0||estateSlotDuration(f,kind,0,45)!=45{t.Fatal("starter or invalid slot effect")}
 }
 for _,kind:=range []string{"hen","cow"}{
  f:=&farm{energy:98};h:=&hen{kind:kind,starterTrait:true}
  applyLivestockTrait(f,h,3);if f.energy!=98{t.Fatal("starter animal trait")}
  h.starterTrait=false;applyLivestockTrait(f,h,3);if f.energy!=100{t.Fatal("livestock energy liabilityLimit")}
 }
 if livestockTraitGrade(&hen{kind:"beeColony"},3)!=3{t.Fatal("bee colony trait")}
}

func TestUnifiedStakePolicy(t *testing.T){
 start:=int64(100000)
 p:=growStakePosition{amount:stakeMinimum,started:start,unlock:start+stakeLockSeconds}
 if stakeEligible(p,start+stakeWarmupSeconds-1)||!stakeEligible(p,start+stakeWarmupSeconds){t.Fatal("stake warmup")}
 if !stakeEligible(p,p.unlock-1)||stakeEligible(p,p.unlock)||stakeEligible(p,p.unlock+1){t.Fatal("bonus expires at unlock")}
 if stakeWithdrawReady(p,p.unlock-1)||!stakeWithdrawReady(p,p.unlock)||!stakeWithdrawReady(p,p.unlock+100*86400){t.Fatal("withdraw lock")}
 invalid:=growStakePosition{amount:stakeMinimum,started:9223372036854775807,unlock:1}
 if stakeEligible(invalid,invalid.unlock)||stakeWithdrawReady(invalid,invalid.unlock){t.Fatal("invalid stake clock")}
 if stakeEligible(growStakePosition{},p.unlock)||stakeWithdrawReady(growStakePosition{},p.unlock){t.Fatal("empty stake")}
 p.amount=stakeMinimum-1;if stakeEligible(p,p.unlock){t.Fatal("minimum stake")}
 liabilityLimit:=growSettlementMaxOrderLiability
 if n,ok:=combinedGrowLiability(100,200,300);!ok||n!=600{t.Fatal("three liabilities")}
 if _,ok:=combinedGrowLiability(liabilityLimit,1,0);ok{t.Fatal("order overflow")}
 if _,ok:=combinedGrowLiability(100,liabilityLimit-100,1);ok{t.Fatal("stake overflow")}
 if _,ok:=combinedGrowLiability(-1,0,0);ok{t.Fatal("negative liability")}
 if n,ok:=combinedGrowLiability(100,200,liabilityLimit-300);!ok||n!=liabilityLimit{t.Fatal("capacity boundary")}
 oldSpent,oldConverted,oldRecycled,oldStakeRecycled:=spentCoin,convertedCoin,dailyRecycled,stakeRecycled
 oldBook,oldIssued:=stakeDailyBook,issuedCoin
 defer func(){spentCoin=oldSpent;convertedCoin=oldConverted;dailyRecycled=oldRecycled;stakeRecycled=oldStakeRecycled;stakeDailyBook=oldBook;issuedCoin=oldIssued}()
 now:=int64(300000);day:=now/86400+1
 spentCoin=100;convertedCoin=100;dailyRecycled=0;stakeRecycled=0
 if recycleAvailable(stakeRecycleShare,0)!=0{t.Fatal("conversion is not recyclable")}
 convertedCoin=0;dailyRecycled=24
 if recycleAvailable(stakeRecycleShare,0)!=1||recycleAvailable(normalDailyRecycleShare,dailyRecycled)!=0{t.Fatal("separate shares")}
 if dailyRewardCeiling(day)+stakeDailyCeiling!=maxDailyRewardPaid{t.Fatal("fixed ceiling")}
 owners:=[]address{address("g16t4tjza5a3827nvc75gq6m82axpdrjrv52cfq6"),address("g16xpwg6la832jyw5c03s3m9vaga9h6wyp523st7"),address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")}
 for _,owner:=range owners{p:=readGrowStake(owner);defer func(){growStakes.Set(string(owner),p)}()}
 stakeDailyBook=deferredDailyBook{}
 for i,role:=range []string{"Farmer","Rancher","Chef","Craftsman"}{
  owner:=owners[i%3]
  f:=&farm{profession:role,coins:20,energy:50,dailyQuestDay:day};f.v013.rankingOwner=owner
  expired:=int64(100000)
  expires:=expired+stakeLockSeconds
  growStakes.Set(string(owner),growStakePosition{amount:stakeMinimum,started:expired,unlock:expires})
  f.dailyQuestDay=expires/86400+1
  applyStakeDailyBonus(owner,f,expires)
  f.dailyQuestDay=day
  if f.energy!=50||f.v013.stakeBonusDay!=0{t.Fatal("expired stake")}
  if i==3{continue}
  start:=now-stakeWarmupSeconds
  growStakes.Set(string(owner),growStakePosition{amount:stakeMinimum,started:start,unlock:start+stakeLockSeconds})
  applyStakeDailyBonus(owners[(i+1)%3],f,now)
  if f.energy!=50{t.Fatal("wrong owner")}
  applyStakeDailyBonus(owner,f,now);applyStakeDailyBonus(owner,f,now)
  if f.coins!=20||f.energy!=53||f.v013.stakeCoinPaid!=0{t.Fatal("deferred registration and replay")}
 }
 if issuedCoin!=oldIssued||stakeRecycled!=0{t.Fatal("registration issued Coin")}
 checkpointStakeRewards(now+86400)
 if stakeRecycled!=1||stakeDailyBook.outstanding!=1{t.Fatal("one funded Coin reserved")}
 r:=deferredRecord(&stakeDailyBook,day)
 var reverse *rankNodeV013
 for i:=len(owners)-1;i>=0;i--{reverse=addDailyParticipant(reverse,owners[i])}
 total:=0
 for i:=len(owners)-1;i>=0;i--{
  owner:=owners[i]
  n,err:=deferredEntitlement(&stakeDailyBook,owner,day)
  if err!=""||n>1||n!=dailyParticipantAward(r.allocation,reverse,owner){t.Fatal("order-independent award")}
  if n==1{if _,err:=claimDeferredDay(&stakeDailyBook,owner,day,day+1,0);err==""{t.Fatal("balance overflow")}}
  paid,err:=claimDeferredDay(&stakeDailyBook,owner,day,day+1,1)
  if err!=""||paid!=n{t.Fatal("claim mismatch")}
  total+=paid
  if _,err:=claimDeferredDay(&stakeDailyBook,owner,day,day+1,1);err==""{t.Fatal("replay")}
 }
 if total!=1||stakeDailyBook.outstanding!=0||stakeRecycled!=1{t.Fatal("stake conservation")}

}

func TestUnifiedFairAllocation(t *testing.T){
 for n:=1;n<=17;n++{
  for budget:=0;budget<=n*3+2;budget++{
   a:=makeDailyAllocation(7400,n,budget)
   paid:=0;low,high:=3,0
   for rank:=1;rank<=n;rank++{
    v:=dailyRankAward(a,rank);paid+=v
    if v<low{low=v};if v>high{high=v}
   }
   expected:=budget;if expected>3*n{expected=3*n}
   if paid!=expected||a.budget!=expected||high-low>1||low<0||high>3{t.Fatal("daily allocation conservation")}
  }
 }
 empty:=makeDailyAllocation(7400,0,100)
 if empty.budget!=0||dailyRankAward(empty,1)!=0{t.Fatal("empty day allocation")}
 // Known valid test wallet addresses, with different insertion order and
 // duplicate registration. The exact rank must not depend on AVL shape.
 owners:=[]address{
  address("g16t4tjza5a3827nvc75gq6m82axpdrjrv52cfq6"),
  address("g16xpwg6la832jyw5c03s3m9vaga9h6wyp523st7"),
  address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v"),
 }
 var forward,reverse *rankNodeV013
 for _,owner:=range owners{forward=addDailyParticipant(forward,owner)}
 for i:=len(owners)-1;i>=0;i--{reverse=addDailyParticipant(reverse,owners[i])}
 reverse=addDailyParticipant(reverse,owners[0])
 if rankSizeV013(forward)!=3||rankSizeV013(reverse)!=3{t.Fatal("duplicate daily participant")}
 a:=makeDailyAllocation(7400,3,4)
 paid:=0
 for _,owner:=range owners{
  v:=dailyParticipantAward(a,forward,owner)
  if v!=dailyParticipantAward(a,reverse,owner){t.Fatal("login order changed reward")}
  paid+=v
 }
 if paid!=4{t.Fatal("participant entitlement sum")}
 var rotations [3]bool
 for day:=int64(1);day<=3;day++{
  a:=makeDailyAllocation(day,3,1)
  if a.rotation!=int(day%3)||rotations[a.rotation]{t.Fatal("remainder rotation")}
  rotations[a.rotation]=true
 }
 // The previous 7919 stride did not rotate at all for this cohort size.
 if makeDailyAllocation(7400,7919,1).rotation==makeDailyAllocation(7401,7919,1).rotation{t.Fatal("factor-locked rotation")}
}

func TestUnifiedDeferredLedger(t *testing.T){
 var b deferredDailyBook
 a:=address("g16t4tjza5a3827nvc75gq6m82axpdrjrv52cfq6")
 z:=address("g16xpwg6la832jyw5c03s3m9vaga9h6wyp523st7")
 outsider:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")
 day:=int64(7400)
 if registerDeferredDay(&b,a,day,0)!=""||registerDeferredDay(&b,z,day,0)!=""||registerDeferredDay(&b,a,day,0)==""{t.Fatal("daily registration")}
 r:=deferredRecord(&b,day)
 if closeDeferredDay(&b,r,day,0)==""||r.closed{t.Fatal("early close")}
 if _,err:=claimDeferredDay(&b,a,day,day,3);err==""{t.Fatal("early claim")}
 if registerDeferredDay(&b,a,day+1,0)!=""||!r.closed||b.outstanding!=6{t.Fatal("rollover")}
 if registerDeferredDay(&b,outsider,day,0)==""{t.Fatal("late registration")}
 if _,err:=claimDeferredDay(&b,outsider,day,day+1,3);err==""{t.Fatal("nonparticipant")}
 if _,err:=claimDeferredDay(&b,a,day,day+1,2);err==""||b.outstanding!=6{t.Fatal("balance rejection")}
 if n,err:=claimDeferredDay(&b,z,day,day+1,3);err!=""||n!=3{t.Fatal("reverse claim order")}
 if n,err:=claimDeferredDay(&b,a,day,day+1,3);err!=""||n!=3||b.outstanding!=0||r.remaining!=0{t.Fatal("reward conservation")}
 if _,err:=claimDeferredDay(&b,a,day,day+1,3);err==""{t.Fatal("claim replay")}
 if compactDeferredDay(&b,day,day+29)==""||r.compacted{t.Fatal("premature compaction")}
 if compactDeferredDay(&b,day,day+30)!=""||!r.compacted||r.root!=nil||r.paid!=nil||b.outstanding!=0{t.Fatal("settled-day compaction")}
 if _,err:=claimDeferredDay(&b,a,day,day+31,3);err==""{t.Fatal("compacted replay")}
 if compactDeferredDay(&b,day,day+31)==""{t.Fatal("compaction replay")}
 // Unclaimed awards, even after years, must not be forfeited.
 late:=deferredRecord(&b,day+1)
 if closeDeferredDay(&b,late,day+2,0)!=""||b.outstanding!=3{t.Fatal("late close")}
 if compactDeferredDay(&b,day+1,day+3650)==""||late.compacted{t.Fatal("unclaimed right lost")}
 if n,err:=claimDeferredDay(&b,a,day+1,day+3650,3);err!=""||n!=3{t.Fatal("old entitlement")}
 if compactDeferredDay(&b,day+1,day+3650)!=""||b.outstanding!=0{t.Fatal("old day settlement")}
 // Zero rewards are terminal only after all participants claim; no
 // deletion just because the monetary liability is already zero.
 var zero deferredDailyBook
 if registerDeferredDay(&zero,a,day,0)!=""||registerDeferredDay(&zero,z,day,0)!=""{t.Fatal("zero setup")}
 zr:=deferredRecord(&zero,day)
 zr.allocation=makeDailyAllocation(day,2,0);zr.closed=true
 if compactDeferredDay(&zero,day,day+30)==""{t.Fatal("zero claim outstanding")}
 if n,err:=claimDeferredDay(&zero,a,day,day+30,0);err!=""||n!=0{t.Fatal("zero claim")}
 if n,err:=claimDeferredDay(&zero,z,day,day+30,0);err!=""||n!=0{t.Fatal("zero claim")}
 if compactDeferredDay(&zero,day,day+30)!=""{t.Fatal("zero settled")}
 // Synthetic closed-day count tests funding reservation without creating
 // hundreds of actual wallet records. Real tree membership tested above.
 var pool deferredDailyBook
 root:=&rankNodeV013{size:100,height:1}
 x:=&deferredDailyRecord{day:day,root:root}
 if closeDeferredDay(&pool,x,day+1,50)!=""||x.allocation.budget!=150||pool.reservedRecycled!=50||pool.outstanding!=150{t.Fatal("first reserve")}
 y:=&deferredDailyRecord{day:day+1,root:root}
 if closeDeferredDay(&pool,y,day+2,50)!=""||y.allocation.budget!=100||pool.reservedRecycled!=50||pool.outstanding!=250{t.Fatal("no reserve reuse")}
 if closeDeferredDay(&pool,y,day+2,50)!=""||pool.outstanding!=250{t.Fatal("close replay")}
}

func TestUnifiedLampPolicy(t *testing.T){
 var counts [5]int
 cosmetics:=0
 for _,p:=range growPackSpecs(){
  base,count:=lampPackBase(p)
  if p.category=="cosmetic"{cosmetics++;if count!=0||growPackNFTCount(base)!=growPackNFTCount(p){t.Fatal("cosmetic changed")};continue}
  role:=roleIndex(p.role)
  if role<1||role>4||count!=lampPackQuantity||growPackNFTCount(p)!=growPackNFTCount(base)+lampPackQuantity{t.Fatal("productive lamp inventory")}
  if p.price!=15000000&&p.price!=35000000&&p.price!=60000000{t.Fatal("pack price changed")}
  counts[role]++
 }
 for i:=1;i<=4;i++{if counts[i]!=3{t.Fatal("three tiers per role")}}
 if lampSlotAvailable(nil,"Farmer","plot",0)||lampSlotAvailable(&farm{profession:"Chef"},"Farmer","plot",0){t.Fatal("wrong profession")}
 if lampSlotAvailable(&farm{profession:"Rancher"},"Rancher","coop",-1)||!lampSlotAvailable(&farm{profession:"Rancher"},"Rancher","barn",2)||lampSlotAvailable(&farm{profession:"Rancher"},"Rancher","apiary",3){t.Fatal("ranch slot boundary")}
 if cosmetics!=3||growPackCatalogVersion!=2||growPackAvailability()!="COMING_SOON"||lampPackPolicyApproved||LampTotalSupply()!=0{t.Fatal("unsigned catalogue gate")}
}
