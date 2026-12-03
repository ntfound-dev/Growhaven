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
 configure("public_presale",a)
 schedule(1000,999)
 n:=release("public_presale",1000)
 if n!=1500000*unit||BalanceOf(a)!=n||BalanceOf(vault)!=maximumSupply-n{t.Fatal("TGE release")}
 if releasable(allocationIndex("public_presale"),1000)!=0{t.Fatal("double claim")}
 if releasable(allocationIndex("private_investor"),1000000000)!=0{t.Fatal("unassigned investor")}
 if err:=ledger.TransferFrom(a,b,a,1);err==nil{t.Fatal("unauthorized spend")}
 if err:=ledger.Approve(a,b,10);err!=nil{t.Fatal(err)}
 if err:=ledger.TransferFrom(a,b,b,10);err!=nil{t.Fatal(err)}
 if Allowance(a,b)!=0||BalanceOf(b)!=10{t.Fatal("allowance settlement")}
 if err:=ledger.TransferFrom(a,b,b,1);err==nil{t.Fatal("allowance replay")}
 remaining:=release("public_presale",1000+15*month)
 if remaining!=13500000*unit||BalanceOf(a)+BalanceOf(b)+BalanceOf(vault)!=maximumSupply||TotalSupply()!=maximumSupply{t.Fatal("conservation")}
}
