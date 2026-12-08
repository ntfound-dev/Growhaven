package world_full

import ("strconv";"time")

// A menu is a price quote on canonical Warehouse stock, not a second inventory.
// Every successful sale consumes one real prepared dish. No free NPC goods.
var cafeItems=[24]string{"breakfast","bread","soup","pancake","omelette","tomatoSoup","cabbageRolls","carrotSoup","gardenSalad","stuffedPepper","pumpkinPie","cornSoup","pizza","sandwich","mineralWater","freshMilk","carrotJuice","tomatoJuice","vegetableSmoothie","pumpkinMilkshake","cornMilk","herbalTea","coffeeDrink","honeyDrink"}
type cafeState struct{
 open bool
 prices [24]int
 day,nextNPC int64
 npcCount,npcRevenue,reputation int
 playerOrders int64
 revenue int64
}
const cafeNPCDailyLimit=6
const cafeNPCDailyCoinLimit=60
const cafeGlobalDailyBudget=240
const cafeNPCInterval int64=120
const cafeMaxMenuPrice=100
var cafeBudgetDay int64
var cafeBudgetPaid int
func cafeItemIndex(item string)int{
 for i:=0;i<len(cafeItems);i++{if cafeItems[i]==item{return i}}
 return -1
}
func cafeNPCPriceCap(item string)int{
 // Provisional demand ceilings; water alone is low-value.
 switch item{
 case "mineralWater":return 2
 case "freshMilk","herbalTea","coffeeDrink","honeyDrink":return 8
 case "carrotJuice","tomatoJuice","cornMilk","pumpkinMilkshake","vegetableSmoothie":return 10
 case "bread","omelette","gardenSalad":return 10
 case "breakfast","pizza","pumpkinPie","sandwich","pancake":return 18
 }
 if cafeItemIndex(item)>=0{return 14}
 return 0
}
func setCafeOpen(f *farm,open bool)string{
 if f.profession!="Chef"||f.cafe.open==open{return "cafe state unavailable"}
 f.cafe.open=open;return ""
}
func SetCafeOpen(cur realm,open bool){must(setCafeOpen(requireFarm(caller(cur)),open))}
func setCafeMenu(f *farm,item string,price int)string{
 i:=cafeItemIndex(item)
 if f.profession!="Chef"||i<0||price<0||price>cafeMaxMenuPrice{return "invalid cafe menu"}
 f.cafe.prices[i]=price;return ""
}
func SetCafeMenu(cur realm,item string,price int){must(setCafeMenu(requireFarm(caller(cur)),item,price))}
func cafeQuote(f *farm,item string,price int)(*int,string){
 i:=cafeItemIndex(item)
 if f==nil||f.profession!="Chef"||!f.cafe.open||i<0||price<1||price!=f.cafe.prices[i]{return nil,"cafe closed or stale price"}
 n:=stock(f,item);if n==nil||*n<1{return nil,"menu sold out"}
 return n,""
}
func cafeSale(f *farm,price int,npc bool){
 f.coins+=price;f.cafe.revenue+=int64(price)
 if npc{f.cashFlows[3].npcSales+=int64(price)}else{f.cashFlows[3].playerSales+=int64(price);f.cafe.playerOrders++}
 // Reputation grows only from bounded NPC visits; player self-dealing is not a shortcut.
 if npc&&f.cafe.reputation<100{f.cafe.reputation++}
}
func buyCafeMeal(buyer,chef address,item string,price int)string{
 a,b:=farms.get(chef),farms.get(buyer)
 if a==nil||b==nil||buyer==chef{return "invalid cafe buyer"}
 n,e:=cafeQuote(a,item,price);if e!=""{return e}
 out:=stock(b,item)
 if b.coins<price||a.coins+a.locked>maxBalance-price||out==nil||*out>=maxBalance||!canStore(b,1){return "cafe purchase unavailable"}
 *n--;*out++;b.coins-=price;b.cashFlows[3].playerPurchases+=int64(price);cafeSale(a,price,false);return ""
}
func BuyCafeMeal(cur realm,chef address,item string,price int){must(buyCafeMeal(caller(cur),chef,item,price))}
// NPC demand is deterministic and manually served, not unattended accrual.
// Global and per-owner caps are checked before any stock or Coin changes.
func serveCafeNPC(f *farm,item string,price int,now int64)string{
 n,e:=cafeQuote(f,item,price);if e!=""{return e}
 day:=now/86400+1;count,revenue:=f.cafe.npcCount,f.cafe.npcRevenue
 if f.cafe.day!=day{count=0;revenue=0}
 paid:=cafeBudgetPaid;if cafeBudgetDay!=day{paid=0}
 if now<f.cafe.nextNPC||count>=cafeNPCDailyLimit||price>cafeNPCPriceCap(item)||revenue+price>cafeNPCDailyCoinLimit||paid+price>cafeGlobalDailyBudget||f.coins+f.locked>maxBalance-price{return "NPC cafe demand unavailable"}
 *n--;cafeBudgetDay=day;cafeBudgetPaid=paid+price
 f.cafe.day=day;f.cafe.npcCount=count+1;f.cafe.npcRevenue=revenue+price;f.cafe.nextNPC=now+cafeNPCInterval
 issueCoin(price);cafeSale(f,price,true);return ""
}
func ServeCafeNPC(cur realm,item string,price int){must(serveCafeNPC(requireFarm(caller(cur)),item,price,time.Now().Unix()))}
func CafeState(owner address)string{
 f:=farms.get(owner);if f==nil{return "unclaimed"}
 now:=time.Now().Unix();day:=now/86400+1;count,revenue:=f.cafe.npcCount,f.cafe.npcRevenue
 if f.cafe.day!=day{count=0;revenue=0}
 return "v1|"+strconv.FormatBool(f.cafe.open)+"|"+strconv.Itoa(f.cafe.reputation)+"|"+strconv.FormatInt(f.cafe.revenue,10)+"|"+strconv.FormatInt(f.cafe.playerOrders,10)+"|"+strconv.Itoa(count)+"|"+strconv.Itoa(revenue)+"|"+strconv.FormatInt(f.cafe.nextNPC,10)
}
func CafeMenu(owner address)string{
 f:=farms.get(owner);if f==nil{return "unclaimed"}
 out:="v1"
 for i:=0;i<len(cafeItems);i++{item:=cafeItems[i];price:=f.cafe.prices[i];if price==0{continue};n:=stock(f,item);out+="|"+item+","+strconv.Itoa(price)+","+strconv.Itoa(*n)+","+strconv.Itoa(cafeNPCPriceCap(item))}
 return out
}
func CafeDemand()string{
 day:=time.Now().Unix()/86400+1;paid:=cafeBudgetPaid;if cafeBudgetDay!=day{paid=0}
 return "v1|"+strconv.Itoa(cafeNPCDailyLimit)+"|"+strconv.Itoa(cafeNPCDailyCoinLimit)+"|"+strconv.Itoa(cafeGlobalDailyBudget-paid)+"|"+strconv.FormatInt(cafeNPCInterval,10)
}
// Full catalog: 14 foods then 10 drinks; ingredient water is not a menu item.
func ChefMenuCatalog()string{
 out:="v1"
 for i:=0;i<len(cafeItems);i++{kind:="food";if i>=14{kind="drink"};out+="|"+cafeItems[i]+","+kind+","+strconv.Itoa(cafeNPCPriceCap(cafeItems[i]))}
 return out
}

// Chef Estate uses existing GH_PROPERTY land and Chef facility rights.
// Each kitchen facility supports two cafe seats. The existing warehouse is shared.
func ChefEstateState(owner address)string{
 f:=farms.get(owner);if f==nil{return "unclaimed"}
 if f.profession!="Chef"{return "not-chef"}
 slots:=facility(f,"Chef")
 return "v1|"+strconv.Itoa(landSize(f))+"|"+strconv.Itoa(slots)+"|"+strconv.Itoa(slots*2)+"|"+strconv.Itoa(capacity(f))+"|"+strconv.Itoa(inventoryUsed(f))
}
