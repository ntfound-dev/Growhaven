package grow_v0_1_5_5

import "testing"

// Called within the initialized candidate accounting fixture.
func testAirdrop(t *testing.T,a,b,c address){
 snapshot:="1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"
 var total int64
 for _,cap:=range airdropCategoryCaps{total+=cap}
 if total!=5000000*unit{t.Fatal("airdrop category totals")}
 if _,msg:=createAirdrop(0,unit,unit,1100,1200,999,"bad");msg==""{t.Fatal("snapshot validation")}
 if _,msg:=createAirdrop(0,airdropCategoryCaps[0]+1,unit,1100,1200,999,snapshot);msg==""{t.Fatal("category cap")}
 aid,msg:=createAirdrop(0,100*unit,60*unit,1100,1200,999,snapshot)
 if msg!=""||aid!=1{t.Fatal("airdrop creation")}
 if registerAirdrop(aid,a,61*unit,1001)==""||registerAirdrop(aid,vault,unit,1001)==""{t.Fatal("wallet cap and recipient")}
 if registerAirdrop(aid,a,60*unit,1001)!=""||registerAirdrop(aid,b,40*unit,1001)!=""{t.Fatal("airdrop grants")}
 if registerAirdrop(aid,a,unit,1001)==""||registerAirdrop(aid,c,unit,1001)==""||registerAirdrop(aid,c,unit,1100)==""{t.Fatal("duplicate cap and frozen grants")}
 if _,msg:=claimAirdrop(aid,a,1099);msg==""{t.Fatal("early airdrop")}
 if _,msg:=claimAirdrop(aid,c,1100);msg==""{t.Fatal("unassigned airdrop")}
 before:=BalanceOf(a)
 if n,msg:=claimAirdrop(aid,a,1100);msg!=""||n!=60*unit||BalanceOf(a)!=before+n{t.Fatal("airdrop claim")}
 if _,msg:=claimAirdrop(aid,a,1100);msg==""{t.Fatal("airdrop replay")}
 if _,msg:=claimAirdrop(aid,b,1200);msg==""{t.Fatal("expired airdrop")}
 if closeAirdrop(aid,1199)==""||closeAirdrop(aid,1200)!=""||closeAirdrop(aid,1200)==""{t.Fatal("airdrop closure")}
 if airdropCategoryReserved[0]!=60*unit||airdropCategoryPaid[0]!=60*unit||allocations[allocationIndex("airdrop")].released!=60*unit||releasable(allocationIndex("airdrop"),1200)!=0{t.Fatal("airdrop accounting")}
 if _,msg:=createAirdrop(0,airdropCategoryCaps[0]-60*unit+1,unit,1300,1400,1200,snapshot);msg==""{t.Fatal("paid budget cannot be reused")}
 next,msg:=createAirdrop(0,40*unit,40*unit,1300,1400,1200,snapshot)
 if msg!=""||next!=2||AirdropGrant(next,a)!="missing"{t.Fatal("campaign isolation and reservation reuse")}
 if registerAirdrop(next,a,40*unit,1201)!=""{t.Fatal("independent campaign grant")}
 if n,msg:=claimAirdrop(next,a,1300);msg!=""||n!=40*unit{t.Fatal("second campaign claim")}
 if closeAirdrop(next,1400)!=""||airdropCategoryPaid[0]!=100*unit||airdropCategoryReserved[0]!=100*unit{t.Fatal("category reconciliation")}
}
