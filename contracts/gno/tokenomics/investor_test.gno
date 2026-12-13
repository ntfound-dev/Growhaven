package grow_v0_1_5_5

import "testing"

func testInvestorRounds(t *testing.T,a,b,c address){
 var total int64
 for _,cap:=range investorRoundCaps{total+=cap}
 if total!=10000000*unit{t.Fatal("round caps")}
 if proposeInvestorRegistrar(controller)==""||proposeInvestorRegistrar(vault)==""{t.Fatal("registrar independence")}
 if openInvestorRound(1,1100,1200,1001)==""{t.Fatal("unaccepted registrar")}
 if proposeInvestorRegistrar(b)!=""||acceptInvestorRegistrar(c)==""||acceptInvestorRegistrar(b)!=""||proposeInvestorRegistrar(c)==""{t.Fatal("registrar custody")}
 if openInvestorRound(0,1100,1200,1001)==""||openInvestorRound(1,1100,1200,1001)!=""||openInvestorRound(1,1100,1300,1001)==""{t.Fatal("round configuration")}
 if openInvestorRound(2,1200,1400,1001)!=""{t.Fatal("second round")}
 d1:="1111111111111111111111111111111111111111111111111111111111111111"
 d2:="2222222222222222222222222222222222222222222222222222222222222222"
 d3:="3333333333333333333333333333333333333333333333333333333333333333"
 n:=101*unit+1
 if registerInvestorGrant(1,a,n,1100,1099,d1)==""||registerInvestorGrant(1,a,n,1099,1100,d1)==""||registerInvestorGrant(1,a,n,1100,1100,"bad")==""||registerInvestorGrant(1,b,n,1100,1100,d1)==""{t.Fatal("grant validation")}
 if registerInvestorGrant(1,a,investorRoundCaps[0]+1,1100,1100,d1)==""{t.Fatal("round cap")}
 i:=allocationIndex("private_investor")
 oldAssigned:=saleAssigned[i]
 saleAssigned[i]=allocations[i].amount
 if registerInvestorGrant(1,a,n,1100,1100,d1)==""{t.Fatal("legacy and new shared pool cap")}
 saleAssigned[i]=oldAssigned
 if registerInvestorGrant(1,a,n,1100,1100,d1)!=""||registerInvestorGrant(1,a,unit,1100,1100,d2)==""{t.Fatal("one wallet per round")}
 if registerInvestorGrant(2,c,unit,1200,1200,d1)==""||registerInvestorGrant(2,a,100*unit,1200,1200,d2)!=""{t.Fatal("reference dedup and independent round")}
 if registerInvestorGrant(1,c,unit,1200,1200,d3)==""||closeInvestorRound(1,1199)==""||closeInvestorRound(1,1200)!=""||closeInvestorRound(1,1200)==""{t.Fatal("round closure")}
 if _,msg:=claimInvestorGrant(1,c,1100+48*month);msg==""{t.Fatal("unassigned wallet")}
 if _,msg:=claimInvestorGrant(1,a,1100+12*month);msg==""{t.Fatal("zero TGE and cliff")}
 before:=BalanceOf(a)
 if paid,msg:=claimInvestorGrant(1,a,1100+30*month);msg!=""||paid!=n/2{t.Fatal("half vesting rounding")}
 if _,msg:=claimInvestorGrant(1,a,1100+30*month);msg==""{t.Fatal("claim replay")}
 if paid,msg:=claimInvestorGrant(1,a,1100+48*month);msg!=""||paid!=n-n/2{t.Fatal("final rounding")}
 if BalanceOf(a)!=before+n||investorRounds[0].paid!=n||investorTotalPaid!=n||allocations[i].released!=1000*unit+n{t.Fatal("legacy plus round accounting")}
 if _,msg:=claimInvestorGrant(2,a,1200+12*month-1);msg==""{t.Fatal("independent start")}
 if closeInvestorRound(2,1400)!=""{t.Fatal("close second round")}
 if paid,msg:=claimInvestorGrant(2,a,1200+48*month);msg!=""||paid!=100*unit{t.Fatal("valid grant survives closure")}
 if investorTotalPaid!=n+100*unit||investorTotalAssigned!=investorTotalPaid||allocations[i].released!=1000*unit+investorTotalPaid{t.Fatal("investor aggregate")}
 if releasable(i,1200+100*month)!=0{t.Fatal("no bulk investor release")}
}
