package grow

import (
 "time"
 "strconv"
 "gno.land/p/nt/grc20/v0"
)

// Separate token realm. Game Coin is never a minting authority.
// All amounts are integer base units (six decimal places).
const growName = "Growhaven"
const growSymbol = "GROW"
const growDecimals = 6
const unit int64 = 1000000
const maximumSupply int64 = 100000000 * unit
const month int64 = 30 * 86400
const controller = address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")

type allocation struct {
 name string
 amount int64
 initialPercent int64
 cliff int64
 duration int64
 enabled bool
 beneficiary address
 released int64
}
var allocations = [8]allocation{
 {name:"player_rewards",amount:40000000*unit,duration:60*month,enabled:true},
 {name:"public_presale",amount:15000000*unit,initialPercent:10,cliff:3*month,duration:12*month,enabled:true},
 {name:"developer",amount:10000000*unit,cliff:12*month,duration:36*month,enabled:true},
 {name:"liquidity",amount:10000000*unit},
 {name:"marketing",amount:10000000*unit,initialPercent:5,duration:36*month,enabled:true},
 {name:"private_investor",amount:5000000*unit,initialPercent:5,cliff:6*month,duration:24*month,enabled:true},
 {name:"treasury",amount:5000000*unit},
 {name:"partnership",amount:5000000*unit,cliff:6*month,duration:24*month,enabled:true},
}
var token *grc20.Token
var ledger *grc20.PrivateLedger
var vault address
var launchAt int64

func caller(cur realm)address{
 if !cur.IsCurrent(){panic("invalid realm")}
 return cur.Previous().Address()
}
func requireController(cur realm){
 if caller(cur)!=controller{panic("unauthorized controller")}
}
func check(err error){if err!=nil{panic(err.Error())}}
func initialize(cur realm){
 if !cur.IsCurrent()||token!=nil{panic("already initialized or invalid realm")}
 vault=cur.Address()
 if !vault.IsValid(){panic("invalid vault")}
 sum:=int64(0)
 for _,a:=range allocations{sum+=a.amount}
 if sum!=maximumSupply{panic("allocation mismatch")}
 token,ledger=grc20.NewToken(growName,growSymbol,growDecimals,0,cur)
 check(ledger.Mint(vault,maximumSupply))
}
// Exactly one initialization. No public mint, burn, vault withdrawal or ledger pointer.
func Initialize(cur realm){requireController(cur);initialize(cur)}
func GetName()string{return growName}
func GetSymbol()string{return growSymbol}
func GetDecimals()int{return growDecimals}
func MaxSupply()int64{return maximumSupply}
func TotalSupply()int64{if token==nil{return 0};return token.TotalSupply()}
func ID()string{if token==nil{return ""};return token.ID()}
func BalanceOf(owner address)int64{if token==nil{return 0};return token.BalanceOf(owner)}
func Allowance(owner,spender address)int64{if token==nil{return 0};return token.Allowance(owner,spender)}
func Vault()address{return vault}
func LaunchAt()int64{return launchAt}
func requireReady(){if token==nil{panic("not initialized")}}
func Transfer(cur realm,to address,amount int64){
 from:=caller(cur);requireReady()
 if from==vault||to==vault||amount<=0{panic("invalid transfer")}
 check(ledger.Transfer(from,to,amount))
}
func Approve(cur realm,spender address,amount int64){
 owner:=caller(cur);requireReady()
 if owner==vault||spender==vault||amount<0{panic("invalid approval")}
 check(ledger.Approve(owner,spender,amount))
}
func TransferFrom(cur realm,owner,to address,amount int64){
 spender:=caller(cur);requireReady()
 if owner==vault||to==vault||spender==vault||amount<=0{panic("invalid transfer")}
 check(ledger.TransferFrom(owner,spender,to,amount))
}
func allocationIndex(name string)int{
 for i:=0;i<len(allocations);i++{if allocations[i].name==name{return i}}
 return -1
}
func configure(name string,beneficiary address){
 requireReady()
 i:=allocationIndex(name)
 if i<0||!allocations[i].enabled||allocations[i].beneficiary!=address("")||!beneficiary.IsValid()||beneficiary==vault{panic("invalid allocation configuration")}
 allocations[i].beneficiary=beneficiary
}
// One-time pool recipient. A pool's distributor/multisig is a separate audit.
func ConfigureAllocation(cur realm,name string,beneficiary address){requireController(cur);configure(name,beneficiary)}
func schedule(at,now int64){
 requireReady()
 if launchAt!=0||at<=now||at>now+365*86400{panic("invalid launch time")}
 launchAt=at
}
func SetLaunch(cur realm,at int64){requireController(cur);schedule(at,time.Now().Unix())}
func vested(a allocation,at,now int64)int64{
 if !a.enabled||at<=0||now<at{return 0}
 initial:=a.amount*a.initialPercent/100
 elapsed:=now-at
 if elapsed<a.cliff{return initial}
 elapsed-=a.cliff
 if elapsed>=a.duration{return a.amount}
 remaining:=a.amount-initial
 // Quotient/remainder avoids multiplying a large base-unit balance by time.
 return initial+(remaining/a.duration)*elapsed+(remaining%a.duration)*elapsed/a.duration
}
func releasable(i int,now int64)int64{
 a:=allocations[i]
 if a.beneficiary==address(""){return 0}
 return vested(a,launchAt,now)-a.released
}
func release(name string,now int64)int64{
 requireReady()
 i:=allocationIndex(name);if i<0{panic("unknown allocation")}
 n:=releasable(i,now);if n<=0{panic("nothing releasable")}
 check(ledger.Transfer(vault,allocations[i].beneficiary,n))
 allocations[i].released+=n
 return n
}
// Permissionless execution can only pay the immutable configured recipient.
func Release(cur realm,name string)int64{caller(cur);return release(name,time.Now().Unix())}
func Allocation(name string)string{
 i:=allocationIndex(name);if i<0{return "missing"}
 a:=allocations[i]
 return "v1|"+a.name+"|"+strconv.FormatInt(a.amount,10)+"|"+strconv.FormatInt(a.initialPercent,10)+"|"+strconv.FormatInt(a.cliff,10)+"|"+strconv.FormatInt(a.duration,10)+"|"+strconv.FormatBool(a.enabled)+"|"+string(a.beneficiary)+"|"+strconv.FormatInt(a.released,10)+"|"+strconv.FormatInt(releasable(i,time.Now().Unix()),10)
}
