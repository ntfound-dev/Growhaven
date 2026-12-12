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
// Reference replacement cost, not a player's realized acquisition cost.
// Water can be gathered without Coin; time and wear are not priced here.
// Bread used in a sandwich is valued at its NPC sale opportunity cost.
// Unknown player-market inputs must not be silently valued at zero.
func cafeReferenceIngredient(item string)(int,bool){
 if item=="water"{return 0,true}
 if item=="bread"{return npcPrice(item,false),true}
 cost:=npcPrice(item,true)
 return cost,cost>0
}
func cafeReferenceCost(item string)(int,bool){
 if cafeItemIndex(item)<0{return 0,false}
 r:=recipeFor(item)
 if item=="bread"||item=="breakfast"||item=="soup"{
  return r.wheat*npcPrice("wheat",true)+r.eggs*npcPrice("eggs",true)+r.milk*npcPrice("milk",true)+r.vegetables*npcPrice("vegetables",true),true
 }
 k:=kitchenRecipeFor(item)
 if k.duration<=0{return 0,false}
 total:=0
 for _,ingredient:=range k.inputs{
  if ingredient==""{continue}
  cost,known:=cafeReferenceIngredient(ingredient)
  if !known{return 0,false}
  total+=cost
 }
 return total,true
}
func cafeNPCPriceCap(item string)int{
 switch item{case "bread","breakfast","soup":return npcPrice(item,false)}
 previous:=baseCafeNPCPriceCap(item)
 cost,known:=cafeReferenceCost(item)
 if !known{return previous}
 // Allow a positive direct ingredient margin at the quoted ceiling. Keep
 // existing higher caps and all owner/global/quantity limits.
 margin:=(cost+4)/5
 if margin<2{margin=2}
 price:=cost+margin
 if price<previous{price=previous}
 if price>cafeMaxMenuPrice{price=cafeMaxMenuPrice}
 return price
}
// v1|ingredient reference cost or -1|NPC price ceiling
func CafeEconomyQuote(item string)string{
 if cafeItemIndex(item)<0{return "invalid"}
 cost,known:=cafeReferenceCost(item)
 if !known{cost=-1}
 return "v1|"+strconv.Itoa(cost)+"|"+strconv.Itoa(cafeNPCPriceCap(item))
}
func npcCommodityDailyBound(units int)int{
 bound:=maxNPCSalePrice()*units
 if bound>npcDailyCoinLimit{return npcDailyCoinLimit}
 return bound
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
