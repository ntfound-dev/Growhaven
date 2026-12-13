package growhaven_v0_1_5_5

import ("strconv";"gno.land/p/nt/avl/v0")

// Private staged ledger. No public entrypoint or Coin issuer. The eventual
// integration must replace immediate normal rewards and supply the cumulative
// 24% eligible spending allowance at the intended day-close checkpoint.
type deferredDailyRecord struct{
 day int64
 root,paid *rankNodeV013
 closed bool
 allocation dailyAllocation
 remaining int
}
type deferredDailyBook struct{
 days avl.Tree
 latest int64
 reservedRecycled int64
 outstanding int64
}
func deferredRecord(b *deferredDailyBook,day int64)*deferredDailyRecord{
 v:=b.days.Get(strconv.FormatInt(day,10))
 if v==nil{return nil}
 return v.(*deferredDailyRecord)
}
func closeDeferredDay(b *deferredDailyBook,r *deferredDailyRecord,nowDay,allowance int64)string{
 if r==nil||nowDay<=r.day{return "daily period still open"}
 if r.closed{return ""}
 if allowance<b.reservedRecycled||b.reservedRecycled<0||b.outstanding<0{return "daily reserve invariant"}
 budget:=dailyRewardCeiling(r.day)
 available:=allowance-b.reservedRecycled
 if available<int64(budget-questDailyBudget){budget=questDailyBudget+int(available)}
 a:=makeDailyAllocation(r.day,rankSizeV013(r.root),budget)
 recycled:=a.budget-questDailyBudget;if recycled<0{recycled=0}
 if b.outstanding>9223372036854775807-int64(a.budget){return "daily outstanding limit"}
 b.reservedRecycled+=int64(recycled)
 b.outstanding+=int64(a.budget)
 r.allocation=a;r.remaining=a.budget;r.closed=true
 return ""
}
func registerDeferredDay(b *deferredDailyBook,owner address,day int64,allowance int64)string{
 if !owner.IsValid()||day<=0||day<b.latest{return "invalid daily participant"}
 r:=deferredRecord(b,day)
 if r==nil{
  if b.latest>0{
   if err:=closeDeferredDay(b,deferredRecord(b,b.latest),day,allowance);err!=""{return err}
  }
  r=&deferredDailyRecord{day:day}
  b.days.Set(strconv.FormatInt(day,10),r);b.latest=day
 }
 if r.closed{return "daily period closed"}
 if rankPositionV013(r.root,rankKeyV013{owner:owner,points:0})!=0{return "daily participant already registered"}
 if rankSizeV013(r.root)>=maxBalance{return "daily participant limit"}
 r.root=addDailyParticipant(r.root,owner)
 return ""
}
// Read/claim of an already closed day. A zero award is also terminal.
// Caller must atomically credit Coin and issue exactly the returned amount
// on success; no minting occurs within the staged book itself.
func deferredEntitlement(b *deferredDailyBook,owner address,day int64)(int,string){
 r:=deferredRecord(b,day)
 if r==nil||!r.closed{return 0,"daily reward pending"}
 key:=rankKeyV013{owner:owner,points:0}
 if rankPositionV013(r.root,key)==0{return 0,"daily participant missing"}
 if rankPositionV013(r.paid,key)!=0{return 0,"daily reward already claimed"}
 return dailyParticipantAward(r.allocation,r.root,owner),""
}
func claimDeferredDay(b *deferredDailyBook,owner address,day,nowDay int64,balanceRoom int)(int,string){
 if day>=nowDay{return 0,"daily period still open"}
 reward,err:=deferredEntitlement(b,owner,day)
 if err!=""{return 0,err}
 r:=deferredRecord(b,day)
 if balanceRoom<reward{return 0,"daily reward balance limit"}
 if reward>r.remaining||int64(reward)>b.outstanding{return 0,"daily reserve invariant"}
 r.paid=addDailyParticipant(r.paid,owner)
 r.remaining-=reward;b.outstanding-=int64(reward)
 // Cumulative recycled reservation is never reused after payout.
 return reward,""
}
