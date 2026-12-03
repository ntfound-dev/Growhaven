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
 // Independent SHA-256 cross-language fixture for the second season.
 left:="4946826e1622585b1d7347afae92521398cbeb3273cbb29926d446a4a33be702"
 right:="a818746082293fc58316ecb7cd9b9f4c8d286db271827b21b441428751bc6cd0"
 root:="c07301c1af035e952bc59d44a0b28e12c49a3319d65775e959ef7802b31d7e32"
 end2:=launchAt+2*month
 if rewardLeaf(2,a,100*unit)!=left||rewardLeaf(2,b,200*unit)!=right||rewardNode(left,100*unit,right,200*unit)!=root{t.Fatal("proof interoperability")}
 if commitRewardRoot(1,root,300*unit,end)==""||commitRewardRoot(2,root,300*unit,end2-1)==""||commitRewardRoot(2,root,RewardSeasonBudget(2)+1,end2)==""{t.Fatal("root bounds")}
 if commitRewardRoot(2,root,300*unit,end2)!=""||commitRewardRoot(2,root,300*unit,end2)==""||awardReward(2,c,unit,end2)==""{t.Fatal("immutable exclusive root")}
 proofA:="R:200000000:"+right
 proofB:="L:100000000:"+left
 if !verifyRewardProof(2,a,100*unit,proofA)||!verifyRewardProof(2,b,200*unit,proofB){t.Fatal("valid proofs")}
 if verifyRewardProof(2,c,100*unit,proofA)||verifyRewardProof(2,a,101*unit,proofA)||verifyRewardProof(2,a,100*unit,"L:200000000:"+right)||verifyRewardProof(2,a,100*unit,"R:0200000000:"+right)||verifyRewardProof(2,a,100*unit,"R:200000001:"+right){t.Fatal("invalid proof rejection")}
 if _,msg:=claimRewardProof(2,a,100*unit,proofA,end2-1);msg==""{t.Fatal("early proof")}
 if n,msg:=claimRewardProof(2,a,100*unit,proofA,end2);msg!=""||n!=100*unit{t.Fatal("proof settlement")}
 if _,msg:=claimRewardProof(2,a,100*unit,proofA,end2);msg==""{t.Fatal("proof replay")}
 if _,msg:=claimReward(2,a,end2);msg==""{t.Fatal("direct claim bypass")}
 if n,msg:=claimRewardProof(2,b,200*unit,proofB,end2+100*month);msg!=""||n!=200*unit{t.Fatal("delayed proof")}
 if rewardPaid[1]!=300*unit||rewardAssigned[1]!=300*unit{t.Fatal("root accounting")}
 // Premium spends are atomic and do not change token issuance or reward caps.
 beforeA,beforeVault:=BalanceOf(a),BalanceOf(vault)
 beforeReward:=allocations[allocationIndex("player_rewards")].released
 if buyPremium(a,"garden_theme",5*unit,launchAt-1)==""||buyPremium(a,"garden_theme",4*unit,launchAt)==""||buyPremium(a,"unknown",unit,launchAt)==""||buyPremium(vault,"garden_theme",5*unit,launchAt)==""{t.Fatal("premium validation")}
 if buyPremium(address("g1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqluuxe"),"garden_theme",5*unit,launchAt)==""{t.Fatal("unfunded premium")}
 if BalanceOf(a)!=beforeA||BalanceOf(vault)!=beforeVault||PremiumRevenue()!=0||OwnsPremium(a,"garden_theme"){t.Fatal("failed purchase mutated state")}
 if buyPremium(a,"garden_theme",5*unit,launchAt)!=""||!OwnsPremium(a,"garden_theme")||OwnsPremium(b,"garden_theme"){t.Fatal("premium entitlement")}
 if buyPremium(a,"garden_theme",5*unit,launchAt)==""||buyPremium(a,"farm_banner",10*unit,launchAt)!=""{t.Fatal("premium duplicate and distinct items")}
 if BalanceOf(a)!=beforeA-15*unit||BalanceOf(vault)!=beforeVault+15*unit||PremiumRevenue()!=15*unit||PremiumSales("garden_theme")!=1||PremiumSales("farm_banner")!=1{t.Fatal("premium accounting")}
 if PremiumPortfolio(a)!="v1|garden_theme|farm_banner"||PremiumPortfolio(b)!="v1"||PremiumPrice("festival_decor")!=20*unit{t.Fatal("premium query")}
 if allocations[allocationIndex("player_rewards")].released!=beforeReward||RewardSeasonBudget(1)!=40000000*unit/60{t.Fatal("premium does not expand reward budget")}
 released:=int64(0)
 for _,allocation:=range allocations{released+=allocation.released}
 if BalanceOf(vault)!=maximumSupply-released+PremiumRevenue(){t.Fatal("vault reconciliation")}
 // Conversion reservations share the 40M player pool and wallet cap.
 end3:=launchAt+3*month
 if openConversion(3,20*unit,1000,end3-1)==""||openConversion(3,RewardSeasonBudget(3)/10+1,1000,end3)==""||openConversion(3,20*unit,999,end3)==""||openConversion(1,20*unit,1000,end)==""{t.Fatal("conversion policy bounds")}
 if openConversion(3,20*unit,1000,end3)!=""||openConversion(3,21*unit,2000,end3)==""{t.Fatal("immutable conversion policy")}
 if regularRewardBudget(3)+20*unit!=RewardSeasonBudget(3)||regularRewardWalletLimit(3)!=490*unit{t.Fatal("shared budget")}
 if awardReward(3,a,491*unit,end3)==""||commitRewardRoot(3,root,regularRewardBudget(3)+1,end3)==""{t.Fatal("no combined budget bypass")}
 if registerConversion(3,a,1001,end3)==""||registerConversion(3,a,11000,end3)==""||registerConversion(3,vault,1000,end3)==""||registerConversion(3,a,1000,end3+month)==""{t.Fatal("conversion grant bounds")}
 if registerConversion(3,a,10000,end3)!=""||registerConversion(3,b,10000,end3)!=""||registerConversion(3,a,1000,end3)==""||registerConversion(3,c,1000,end3)==""{t.Fatal("conversion reservation limits")}
 if ConversionQuote(3,a)!="v1|10000|10000000|false"{t.Fatal("conversion quote")}
 beforeConversion:=BalanceOf(a)
 if _,msg:=settleConversion(3,a,10000,10*unit,end3-1);msg==""{t.Fatal("early conversion")}
 if _,msg:=settleConversion(3,a,1000,10*unit,end3);msg==""{t.Fatal("coin quote mismatch")}
 if _,msg:=settleConversion(3,c,10000,10*unit,end3);msg==""{t.Fatal("unassigned conversion")}
 if _,msg:=settleConversion(3,b,10000,10*unit,end3+month);msg==""{t.Fatal("expired conversion")}
 if n,msg:=settleConversion(3,a,10000,10*unit,end3);msg!=""||n!=10*unit{t.Fatal("conversion settlement")}
 if _,msg:=settleConversion(3,a,10000,10*unit,end3);msg==""{t.Fatal("conversion replay")}
 if BalanceOf(a)!=beforeConversion+10*unit||conversionPolicies[2].paid!=10*unit||conversionPolicies[2].assigned!=20*unit{t.Fatal("conversion accounting")}
 if awardReward(3,a,490*unit,end3)!=""{t.Fatal("regular reward remains available")}
 if n,msg:=claimReward(3,a,end3);msg!=""||n!=490*unit{t.Fatal("combined wallet limit")}
 if BalanceOf(a)!=beforeConversion+500*unit{t.Fatal("combined cap")}

 // Reserve funds cannot flow through generic vesting or a controller-owned
 // recipient. Custody acceptance, time limits and accounting are independent.
 if proposeReserve("developer",b)==""||proposeReserve("liquidity",vault)==""||proposeReserve("treasury",controller)==""{t.Fatal("reserve recipient validation")}
 if reserveAvailable("liquidity",launchAt+100*month)!=0||reserveAvailable("treasury",launchAt+100*month)!=0{t.Fatal("unconfigured reserves locked")}
 if proposeReserve("liquidity",b)!=""||acceptReserve("liquidity",c,999)==""{t.Fatal("reserve acceptance authorization")}
 if proposeReserve("liquidity",c)!=""||acceptReserve("liquidity",b,999)==""||acceptReserve("liquidity",c,999)!=""{t.Fatal("pending replacement and acceptance")}
 if proposeReserve("liquidity",b)==""||acceptReserve("liquidity",c,999)==""{t.Fatal("immutable accepted reserve")}
 if proposeReserve("treasury",b)!=""||acceptReserve("treasury",b,launchAt+month)!=""{t.Fatal("treasury acceptance")}
 if releasable(allocationIndex("liquidity"),launchAt+100*month)!=0||releasable(allocationIndex("treasury"),launchAt+100*month)!=0{t.Fatal("no generic release bypass")}
 if reserveAvailable("liquidity",launchAt+month-1)!=0||reserveAvailable("treasury",launchAt+2*month-1)!=0{t.Fatal("reserve first tranche timing")}
 if _,msg:=releaseReserve("liquidity",launchAt);msg==""{t.Fatal("early reserve withdrawal")}
 beforeB,beforeC:=BalanceOf(b),BalanceOf(c)
 firstLiquidity:=10000000*unit/24
 firstTreasury:=5000000*unit/36
 if n,msg:=releaseReserve("liquidity",launchAt+month);msg!=""||n!=firstLiquidity{t.Fatal("liquidity first tranche")}
 if _,msg:=releaseReserve("liquidity",launchAt+month);msg==""{t.Fatal("reserve replay")}
 if n,msg:=releaseReserve("treasury",launchAt+2*month);msg!=""||n!=firstTreasury{t.Fatal("treasury first tranche")}
 if BalanceOf(b)!=beforeB+firstTreasury||BalanceOf(c)!=beforeC+firstLiquidity{t.Fatal("reserve recipient balances")}
 if n,msg:=releaseReserve("liquidity",launchAt+100*month);msg!=""||n!=10000000*unit-firstLiquidity{t.Fatal("liquidity hard cap")}
 if n,msg:=releaseReserve("treasury",launchAt+100*month);msg!=""||n!=5000000*unit-firstTreasury{t.Fatal("treasury hard cap")}
 if reserveAvailable("liquidity",launchAt+101*month)!=0||reserveAvailable("treasury",launchAt+101*month)!=0{t.Fatal("reserve exhausted")}
 released=0
 for _,allocation:=range allocations{released+=allocation.released}
 if BalanceOf(vault)!=maximumSupply-released+PremiumRevenue(){t.Fatal("reserve vault reconciliation")}

 // Read-back after AVL updates must preserve independent pool/season/wallet
 // records, including the flags shared by direct and proof claims.
 if g,ok:=getSaleGrant("public_presale",a);!ok||g.released!=g.amount{t.Fatal("sale index persistence")}
 if _,ok:=getSaleGrant("private_investor",a);ok{t.Fatal("sale pool isolation")}
 if g,ok:=getRewardGrant(1,a);!ok||!g.claimed||g.amount!=100*unit{t.Fatal("direct reward index")}
 if g,ok:=getRewardGrant(2,a);!ok||!g.claimed||g.amount!=100*unit{t.Fatal("proof reward index")}
 if _,ok:=getRewardGrant(60,a);ok{t.Fatal("season index isolation")}
 if g,ok:=getConversionGrant(3,a);!ok||!g.settled{t.Fatal("conversion index persistence")}
 if g,ok:=getConversionGrant(3,b);!ok||g.settled{t.Fatal("conversion wallet isolation")}
 if _,ok:=getConversionGrant(60,a);ok{t.Fatal("conversion season isolation")}
 if premiumMask(a)!=3||premiumMask(b)!=0{t.Fatal("premium index isolation")}

 // Model an unsolicited incoming GRC20 transfer; it is not premium
 // revenue, issuance or a new distribution budget.
 if VaultSurplus()!=0{t.Fatal("unexpected initial vault surplus")}
 revenueBefore:=PremiumRevenue()
 rewardBefore:=RewardSeasonBudget(1)
 if err:=ledger.Transfer(a,vault,1);err!=nil{t.Fatal(err)}
 if VaultSurplus()!=1||PremiumRevenue()!=revenueBefore||RewardSeasonBudget(1)!=rewardBefore{t.Fatal("unsolicited vault accounting")}
 if reserveAvailable("liquidity",launchAt+101*month)!=0||reserveAvailable("treasury",launchAt+101*month)!=0{t.Fatal("surplus expanded reserve budget")}
 if BalanceOf(a)+BalanceOf(b)+BalanceOf(c)+BalanceOf(vault)!=maximumSupply||TotalSupply()!=maximumSupply{t.Fatal("conservation")}
}
