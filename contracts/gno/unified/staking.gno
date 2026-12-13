package growhaven_v0_1_5_5

import (
 "strconv"
 "time"
 "gno.land/p/nt/avl/v0"
 grow "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow"
)

// Test candidate only. GROW amounts use six decimal places. One position,
// no compounding, no APY, no reward reserve and no administrator withdrawal.
const stakeMinimum int64=10000000
const stakeMaximum int64=10000000000
const stakeLockSeconds int64=604800
const stakeWarmupSeconds int64=86400
const stakeDailyEnergy=3
type growStakePosition struct{amount,started,unlock int64}
var growStakes avl.Tree
var growStakePrincipal int64

func readGrowStake(owner address)growStakePosition{
 v:=growStakes.Get(string(owner));if v==nil{return growStakePosition{}}
 return v.(growStakePosition)
}
func combinedGrowLiability(pool,orders,stakes int64)(int64,bool){
 liabilityLimit:=growSettlementMaxOrderLiability
 if pool<0||pool>liabilityLimit||orders<0||orders>liabilityLimit-pool||stakes<0||stakes>liabilityLimit-pool-orders{return 0,false}
 return pool+orders+stakes,true
}
func stakeEligible(p growStakePosition,now int64)bool{
 return p.amount>=stakeMinimum&&p.amount<=stakeMaximum&&p.started>0&&p.unlock==p.started+stakeLockSeconds&&now>=p.started+stakeWarmupSeconds
}
func stakeWithdrawReady(p growStakePosition,now int64)bool{
 return p.amount>=stakeMinimum&&p.amount<=stakeMaximum&&p.started>0&&p.unlock==p.started+stakeLockSeconds&&now>=p.unlock
}
func StakeGROW(cur realm,amount int64){
 owner:=growSettlementWallet(cur)
 if !starterComplete(farms.get(owner))||readGrowStake(owner).amount!=0||amount<stakeMinimum||amount>stakeMaximum{panic("stake unavailable")}
 if grow.Allowance(owner,cur.Address())!=amount||grow.BalanceOf(owner)<amount{panic("exact GROW allowance required")}
 growSettlementRequireCustody(cur.Address())
 _,ok:=combinedGrowLiability(growSettlementConversionPool,growSettlementOrderLiability,growStakePrincipal+amount)
 if !ok{panic("GROW custody capacity")}
 now:=time.Now().Unix()
 grow.TransferFrom(cross(cur),owner,cur.Address(),amount)
 growSettlementActor=cur.Address()
 growStakes.Set(string(owner),growStakePosition{amount:amount,started:now,unlock:now+stakeLockSeconds})
 growStakePrincipal+=amount
 growSettlementRequireCustody(cur.Address())
}
func UnstakeGROW(cur realm,expectedAmount,expectedUnlock int64){
 owner:=growSettlementWallet(cur);p:=readGrowStake(owner)
 if p.amount!=expectedAmount||p.unlock!=expectedUnlock||!stakeWithdrawReady(p,time.Now().Unix())||growStakePrincipal<p.amount{panic("stake withdrawal unavailable")}
 growSettlementRequireCustody(cur.Address())
 growStakes.Set(string(owner),growStakePosition{})
 growStakePrincipal-=p.amount
 grow.Transfer(cross(cur),owner,p.amount)
 growSettlementRequireCustody(cur.Address())
}
func applyStakeDailyBonus(owner address,f *farm,now int64){
 if stakeEligible(readGrowStake(owner),now){f.energy=clampNeed(f.energy+stakeDailyEnergy)}
}
// v1|min atomic|max atomic|minimum lock seconds|warmup seconds|energy/day
func GrowStakeTerms()string{
 return "v1|"+strconv.FormatInt(stakeMinimum,10)+"|"+strconv.FormatInt(stakeMaximum,10)+"|"+strconv.FormatInt(stakeLockSeconds,10)+"|"+strconv.FormatInt(stakeWarmupSeconds,10)+"|"+strconv.Itoa(stakeDailyEnergy)
}
// v1|principal|started|unlock|bonus eligible|withdrawable
func GrowStakeState(owner address)string{
 p:=readGrowStake(owner);now:=time.Now().Unix()
 return "v1|"+strconv.FormatInt(p.amount,10)+"|"+strconv.FormatInt(p.started,10)+"|"+strconv.FormatInt(p.unlock,10)+"|"+strconv.FormatBool(stakeEligible(p,now))+"|"+strconv.FormatBool(stakeWithdrawReady(p,now))
}
// v1|conversion|orders|staked principal|actual balance|unallocated
func GrowStakeCustody()string{
 balance:=int64(0);if growSettlementActor.IsValid(){balance=grow.BalanceOf(growSettlementActor)}
 total,ok:=combinedGrowLiability(growSettlementConversionPool,growSettlementOrderLiability,growStakePrincipal)
 if !ok||balance<total{return "invalid"}
 return "v1|"+strconv.FormatInt(growSettlementConversionPool,10)+"|"+strconv.FormatInt(growSettlementOrderLiability,10)+"|"+strconv.FormatInt(growStakePrincipal,10)+"|"+strconv.FormatInt(balance,10)+"|"+strconv.FormatInt(balance-total,10)
}
