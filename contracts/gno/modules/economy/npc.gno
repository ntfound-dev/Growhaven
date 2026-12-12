package growhaven_v0_1_5_5

import ("strconv";"time")

// Candidate fallback policy. A daily wallet cap is not a total Coin supply cap,
// nor a proof of profession parity. Existing item quotas and Cafe global limits
// remain additional restrictions. Player trade never consumes this NPC budget.
const npcDailyCoinLimit=240

type npcBudgetState struct {
 day int64
 earned int
}

func npcPrice(item string,buy bool)int{
 if buy {
  switch item{case "eggs":return 8;case "milk":return 12}
 }else{
  switch item{case "eggs":return 6;case "milk":return 10;case "bread":return 19;case "breakfast":return 31;case "soup":return 27}
 }
 return baseNPCPrice(item,buy)
}
func cafeNPCPriceCap(item string)int{
 switch item{case "bread","breakfast","soup":return npcPrice(item,false)}
 return baseCafeNPCPriceCap(item)
}
func npcCoinEarned(f *farm,now int64)int{
 earned:=0
 if f.v013.npcBudget.day==now/86400{earned=f.v013.npcBudget.earned}
 if f.cafe.day==now/86400+1{earned+=f.cafe.npcRevenue}
 return earned
}
func npcCoinRemaining(f *farm,now int64)int{
 remaining:=npcDailyCoinLimit-npcCoinEarned(f,now)
 if remaining<0{return 0}
 return remaining
}
func recordNPCCommodityRevenue(f *farm,amount int,now int64){
 day:=now/86400
 if f.v013.npcBudget.day!=day{f.v013.npcBudget=npcBudgetState{day:day}}
 f.v013.npcBudget.earned+=amount
}
// v1|daily gross cap|earned across NPC commodity sales and Cafe|remaining|next UTC reset
func NPCDailyCoinBudget(owner address)string{
 f:=farms.get(owner);if f==nil{return "unclaimed"}
 now:=time.Now().Unix()
 return "v1|"+strconv.Itoa(npcDailyCoinLimit)+"|"+strconv.Itoa(npcCoinEarned(f,now))+"|"+strconv.Itoa(npcCoinRemaining(f,now))+"|"+strconv.FormatInt((now/86400+1)*86400,10)
}
