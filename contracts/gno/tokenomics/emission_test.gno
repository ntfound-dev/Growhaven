package grow_v0_1_5_5

import "testing"

const emissionTestDigest="1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"

func setupEmissionFixture(t *testing.T){
 for season:=1;season<=3;season++{
  conversion:=int64(0)
  if season==3{conversion=20*unit}
  end:=launchAt+int64(season)*month
  if msg:=commitSeasonPolicy(season,RewardSeasonBudget(season),conversion,walletSeasonLimit,1,emissionTestDigest,end);msg!=""{t.Fatal(msg)}
 }
}
func testAdaptiveEmission(t *testing.T,a,b,c address){
 end4:=launchAt+4*month
 end5:=launchAt+5*month
 end6:=launchAt+6*month
 if EffectiveSeasonBudget(4)!=0||SeasonPolicyState(4)!="unconfigured"||awardReward(4,a,unit,end4)==""||commitRewardRoot(4,rewardLeaf(4,a,unit),unit,end4)==""{t.Fatal("no policy no assignment")}
 if commitSeasonPolicy(4,unit,0,unit,1,emissionTestDigest,end4-1)==""||commitSeasonPolicy(4,unit,0,unit,1,emissionTestDigest,end4+month)==""{t.Fatal("policy window")}
 if commitSeasonPolicy(4,RewardSeasonBudget(4)+1,0,unit,1,emissionTestDigest,end4)==""||commitSeasonPolicy(4,unit,0,unit,0,emissionTestDigest,end4)==""||commitSeasonPolicy(4,unit,0,unit,1,"bad",end4)==""{t.Fatal("policy validation")}
 if commitSeasonPolicy(4,0,0,0,1,emissionTestDigest,end4)!=""||commitSeasonPolicy(4,unit,0,unit,1,emissionTestDigest,end4)==""||awardReward(4,a,unit,end4)==""{t.Fatal("zero policy immutable")}
 if commitSeasonPolicy(5,100*unit,101*unit,20*unit,1,emissionTestDigest,end5)==""||commitSeasonPolicy(5,100*unit,0,501*unit,1,emissionTestDigest,end5)==""{t.Fatal("conversion and wallet caps")}
 if commitSeasonPolicy(5,100*unit,0,60*unit,1,emissionTestDigest,end5)!=""{t.Fatal("reduced policy")}
 if awardReward(5,a,61*unit,end5)==""||awardReward(5,a,60*unit,end5)!=""||awardReward(5,b,41*unit,end5)==""||awardReward(5,b,40*unit,end5)!=""||awardReward(5,c,1,end5)==""{t.Fatal("effective direct cap")}
 if commitSeasonPolicy(5,200*unit,0,100*unit,2,emissionTestDigest,end5)==""||commitRewardRoot(5,rewardLeaf(5,c,unit),unit,end5)==""{t.Fatal("freeze and exclusive mode")}
 if n,msg:=claimReward(5,a,end5+100*month);msg!=""||n!=60*unit{t.Fatal("old grant remains claimable")}
 if commitSeasonPolicy(6,100*unit,0,20*unit,2,emissionTestDigest,end6)!=""{t.Fatal("proof season policy")}
 if commitRewardRoot(6,rewardLeaf(6,b,101*unit),101*unit,end6)==""{t.Fatal("proof effective cap")}
 root:=rewardLeaf(6,b,20*unit)
 if commitRewardRoot(6,root,20*unit,end6)!=""||awardReward(6,a,unit,end6)==""||verifyRewardProof(6,b,21*unit,""){t.Fatal("proof policy")}
 if n,msg:=claimRewardProof(6,b,20*unit,"",end6+100*month);msg!=""||n!=20*unit{t.Fatal("delayed proof claim")}
 if commitSeasonPolicy(61,unit,0,unit,1,emissionTestDigest,launchAt+61*month)==""||EffectiveSeasonBudget(61)!=0{t.Fatal("no rollover")}
 hard:=int64(0)
 assigned:=int64(0)
 paid:=int64(0)
 for i:=0;i<rewardSeasons;i++{
  hard+=RewardSeasonBudget(i+1)
  p:=seasonPolicies[i]
  if rewardAssigned[i]>p.cap-p.conversionCap||conversionPolicies[i].assigned>p.conversionCap||rewardPaid[i]>rewardAssigned[i]||conversionPolicies[i].paid>conversionPolicies[i].assigned{t.Fatal("season conservation")}
  assigned+=rewardAssigned[i]+conversionPolicies[i].assigned
  paid+=rewardPaid[i]+conversionPolicies[i].paid
 }
 if hard!=40000000*unit||assigned>totalSeasonPolicyCaps||totalSeasonPolicyCaps>hard||paid!=allocations[allocationIndex("player_rewards")].released{t.Fatal("lifetime conservation")}
 if BalanceOf(a)+BalanceOf(b)+BalanceOf(c)+BalanceOf(vault)!=maximumSupply||TotalSupply()!=maximumSupply||VaultSurplus()!=1{t.Fatal("adaptive vault conservation")}
}
