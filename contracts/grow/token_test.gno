package grow

import "testing"

func TestVestingBounds(t *testing.T){
 sum:=int64(0)
 at:=int64(1000)
 for _,a:=range allocations{
  sum+=a.amount
  if vested(a,at,at-1)!=0{t.Fatal("early release")}
  if !a.enabled{if vested(a,at,at+100*month)!=0{t.Fatal("locked pool")};continue}
  initial:=a.amount*a.initialPercent/100
  if vested(a,at,at)!=initial||vested(a,at,at+a.cliff)!=initial{t.Fatal("TGE/cliff")}
  half:=vested(a,at,at+a.cliff+a.duration/2)
  if half!=initial+(a.amount-initial)/2{t.Fatal("linear vesting")}
  if vested(a,at,at+a.cliff+a.duration)!=a.amount||vested(a,at,at+100*month)!=a.amount{t.Fatal("cap")}
 }
 if sum!=maximumSupply{t.Fatal("allocation supply")}
}
func TestFixedSupplyVaultAndRelease(cur realm,t *testing.T){
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")
 b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 func(cur realm){initialize(cur)}(cross(cur))
 if TotalSupply()!=maximumSupply||BalanceOf(vault)!=maximumSupply||BalanceOf(a)!=0{t.Fatal("initial custody")}
 if ID()==""||GetDecimals()!=6{t.Fatal("metadata")}
 c:=address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
 if registerSale("public_presale",a,10000000*unit,998)!=""||registerSale("public_presale",b,5000000*unit,998)!=""{t.Fatal("sale grants")}
 if registerSale("public_presale",a,unit,998)==""||registerSale("public_presale",c,unit,998)==""||registerSale("developer",c,unit,998)==""||registerSale("private_investor",vault,unit,998)==""{t.Fatal("grant rejection")}
 if registerSale("private_investor",c,1000*unit,998)!=""{t.Fatal("investor grant")}
 schedule(1000,999)
 if registerSale("private_investor",b,unit,1000)==""{t.Fatal("late grant")}
 if _,msg:=claimSale("public_presale",a,999);msg==""{t.Fatal("early claim")}
 n,msg:=claimSale("public_presale",a,1000)
 if msg!=""||n!=1000000*unit||BalanceOf(a)!=n||BalanceOf(vault)!=maximumSupply-n{t.Fatal("TGE release")}
 if _,msg:=claimSale("public_presale",a,1000);msg==""{t.Fatal("double claim")}
 if _,msg:=claimSale("public_presale",c,1000);msg==""{t.Fatal("unassigned buyer")}
 if saleAvailable("private_investor",c,1000)!=50*unit||saleAvailable("public_presale",b,1000)!=500000*unit{t.Fatal("separate grant schedules")}
 if releasable(allocationIndex("public_presale"),1000000000)!=0||releasable(allocationIndex("private_investor"),1000000000)!=0{t.Fatal("no pool withdrawal")}
 if err:=ledger.TransferFrom(a,b,a,1);err==nil{t.Fatal("unauthorized spend")}
 if err:=ledger.Approve(a,b,10);err!=nil{t.Fatal(err)}
 if err:=ledger.TransferFrom(a,b,b,10);err!=nil{t.Fatal(err)}
 if Allowance(a,b)!=0||BalanceOf(b)!=10{t.Fatal("allowance settlement")}
 if err:=ledger.TransferFrom(a,b,b,1);err==nil{t.Fatal("allowance replay")}
 remaining,msg:=claimSale("public_presale",a,1000+15*month)
 if msg!=""||remaining!=9000000*unit{t.Fatal("full buyer vesting")}
 other,msg:=claimSale("public_presale",b,1000+15*month)
 if msg!=""||other!=5000000*unit{t.Fatal("second buyer vesting")}
 investor,msg:=claimSale("private_investor",c,1000+30*month)
 if msg!=""||investor!=1000*unit{t.Fatal("investor vesting")}
 if allocations[allocationIndex("public_presale")].released!=15000000*unit||allocations[allocationIndex("private_investor")].released!=1000*unit{t.Fatal("pool accounting")}
 // Player reward grants never bypass the sale or category budgets.
 sum:=int64(0)
 for s:=1;s<=rewardSeasons;s++{sum+=RewardSeasonBudget(s)}
 if sum!=40000000*unit||RewardSeasonBudget(0)!=0||RewardSeasonBudget(61)!=0{t.Fatal("season budgets")}
 end:=launchAt+month
 if awardReward(1,a,unit,end-1)==""||awardReward(1,a,unit,end+month)==""||awardReward(0,a,unit,end)==""||awardReward(1,vault,unit,end)==""||awardReward(1,a,walletSeasonLimit+1,end)==""{t.Fatal("reward bounds")}
 if awardReward(1,a,100*unit,end)!=""||awardReward(1,b,200*unit,end)!=""{t.Fatal("reward allocation")}
 if awardReward(1,a,unit,end)==""{t.Fatal("duplicate reward")}
 // Synthetic near-ceiling accounting fixture, restored before settlement.
 assigned:=rewardAssigned[0]
 rewardAssigned[0]=RewardSeasonBudget(1)-1
 if awardReward(1,c,2,end)==""||RewardGrant(1,c)!="missing"{t.Fatal("season ceiling")}
 rewardAssigned[0]=assigned
 if _,msg:=claimReward(1,a,end-1);msg==""{t.Fatal("early reward")}
 if _,msg:=claimReward(1,c,end);msg==""{t.Fatal("unassigned reward")}
 if n,msg:=claimReward(1,a,end);msg!=""||n!=100*unit{t.Fatal("claim reward")}
 if _,msg:=claimReward(1,a,end);msg==""{t.Fatal("reward replay")}
 if n,msg:=claimReward(1,b,end+100*month);msg!=""||n!=200*unit{t.Fatal("old grant remains payable")}
 if rewardPaid[0]!=300*unit||rewardAssigned[0]!=300*unit||allocations[allocationIndex("player_rewards")].released!=300*unit{t.Fatal("reward accounting")}
 if releasable(allocationIndex("player_rewards"),end+100*month)!=0{t.Fatal("no bulk reward withdrawal")}
 if BalanceOf(a)+BalanceOf(b)+BalanceOf(c)+BalanceOf(vault)!=maximumSupply||TotalSupply()!=maximumSupply{t.Fatal("conservation")}
}
