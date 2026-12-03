package world_full

import ("strconv"; "time")

const (
 openOrder = "OPEN"
 acceptedOrder = "ACCEPTED"
 completedOrder = "COMPLETED"
 cancelledOrder = "CANCELLED"
 expiredOrder = "EXPIRED"
 maxOrderQty = 100
 maxOrderReward = 100000
 maxOpenOrders = 10
 maxOrderID = 1000000000
)
type order struct {
 buyer address
 seller address
 item string
 quantity int
 reward int
 deadline int64
 status string
}
var orders=make(map[int]*order)
var orderCount int
var activeOrders=make(map[address]int)

func CreateOrder(cur realm,item string,quantity int,reward int,ttl int64) int {
 id,err:=createOrder(caller(cur),item,quantity,reward,ttl,time.Now().Unix())
 must(err);return id
}
func AcceptOrder(cur realm,id int) { must(acceptOrder(caller(cur),id,time.Now().Unix())) }
func DeliverOrder(cur realm,id int) { must(deliverOrder(caller(cur),id,time.Now().Unix())) }
func CancelOrder(cur realm,id int) { must(cancelOrder(caller(cur),id,time.Now().Unix())) }
func ExpireOrder(cur realm,id int) { _=caller(cur);must(expireOrder(id,time.Now().Unix())) }

func createOrder(buyer address,item string,quantity,reward int,ttl,now int64) (int,string) {
 f:=farms[buyer]
 if f==nil { return 0,"claim first" }
 if !tradeItem(item)||quantity<1||quantity>maxOrderQty||reward<1||reward>maxOrderReward||ttl<60||ttl>604800 { return 0,"invalid order terms" }
 if f.coins<reward||!canStore(f,quantity)||activeOrders[buyer]>=maxOpenOrders||orderCount>=maxOrderID { return 0,"insufficient coin or order limit" }
 f.coins-=reward; f.locked+=reward;f.orderReserved+=quantity
 orderCount++
 orders[orderCount]=&order{buyer:buyer,item:item,quantity:quantity,reward:reward,deadline:now+ttl,status:openOrder}
 activeOrders[buyer]++
 marketStat(item).created++
 return orderCount,""
}
func acceptOrder(seller address,id int,now int64) string {
 o:=orders[id]
 if o==nil||o.status!=openOrder||now>=o.deadline||seller==o.buyer||farms[seller]==nil { return "accept unavailable" }
 f:=farms[seller]
 if f.acceptedOrders>=3{return "accepted order limit"}
 f.acceptedOrders++
 o.seller=seller;o.status=acceptedOrder
 return ""
}
func deliverOrder(seller address,id int,now int64) string {
 o:=orders[id]
 if o==nil||o.status!=acceptedOrder||o.seller!=seller||now>=o.deadline { return "delivery unavailable" }
 b:=farms[o.buyer];s:=farms[seller]
 if b==nil||s==nil { return "missing participant" }
 from:=stock(s,o.item);to:=stock(b,o.item)
 if from==nil||to==nil||*from<o.quantity||b.orderReserved<o.quantity||inventoryUsed(b)>capacity(b)||s.acceptedOrders<1||*to>maxBalance-o.quantity||b.locked<o.reward||s.coins+s.locked>maxBalance-o.reward { return "insufficient stock or balance limit" }
 // All validation precedes any mutation. Settlement changes neither total Coin nor item supply.
 *from-=o.quantity;*to+=o.quantity
 b.locked-=o.reward;b.orderReserved-=o.quantity;s.coins+=o.reward;s.acceptedOrders--
 category:=commodityRole(o.item)
 b.cashFlows[category].playerPurchases+=int64(o.reward);s.cashFlows[category].playerSales+=int64(o.reward)
 o.status=completedOrder;activeOrders[o.buyer]--
 recordMarketSale(o)
 scoreTrade(o.buyer,seller,now)
 return ""
}
func refund(o *order,status string) string {
 b:=farms[o.buyer]
 if b==nil||b.locked<o.reward||b.orderReserved<o.quantity||b.coins>maxBalance-o.reward { return "invalid escrow" }
 if o.status==acceptedOrder{
  s:=farms[o.seller];if s==nil||s.acceptedOrders<1{return "invalid accepted order"}
  s.acceptedOrders--
 }
 b.locked-=o.reward;b.coins+=o.reward;b.orderReserved-=o.quantity
 o.status=status;activeOrders[o.buyer]--
 s:=marketStat(o.item)
 if status==cancelledOrder{s.cancelled++}else if status==expiredOrder{s.expired++}
 return ""
}
func cancelOrder(buyer address,id int,now int64) string {
 o:=orders[id]
 if o==nil||o.buyer!=buyer||o.status!=openOrder||now>=o.deadline { return "cancel unavailable" }
 return refund(o,cancelledOrder)
}
func expireOrder(id int,now int64) string {
 o:=orders[id]
 if o==nil||(o.status!=openOrder&&o.status!=acceptedOrder)||now<o.deadline { return "expire unavailable" }
 return refund(o,expiredOrder)
}
func OrderCount() int { return orderCount }
func Order(id int) string {
 o:=orders[id];if o==nil{return "missing"}
 return "v1|"+strconv.Itoa(id)+"|"+o.status+"|"+string(o.buyer)+"|"+string(o.seller)+"|"+o.item+"|"+strconv.Itoa(o.quantity)+"|"+strconv.Itoa(o.reward)+"|"+strconv.FormatInt(o.deadline,10)
}

func releaseAcceptance(seller address,id int,now int64)string{
 o:=orders[id];s:=farms[seller]
 if o==nil||s==nil||o.status!=acceptedOrder||o.seller!=seller||now>=o.deadline||s.acceptedOrders<1{return "release unavailable"}
 s.acceptedOrders--;o.seller=address("");o.status=openOrder
 return ""
}
func ReleaseAcceptance(cur realm,id int){must(releaseAcceptance(caller(cur),id,time.Now().Unix()))}
func OrderCapacity(owner address)string{
 f:=farms[owner];if f==nil{return "unclaimed"}
 return "v1|"+strconv.Itoa(f.orderReserved)+"|"+strconv.Itoa(activeOrders[owner])+"|"+strconv.Itoa(f.acceptedOrders)
}

// Bounded per-commodity telemetry: lifetime terminal counts and volume,
// plus a rolling sample of the nine most recent settled order unit prices.
// Prices are integer milli-Coin per unit, not a price oracle.
type marketMetrics struct {
 created int
 completed int
 cancelled int
 expired int
 quantity int64
 volume int64
 prices [9]int64
 sampleCount int
 cursor int
}
var marketMetricsByItem=make(map[string]*marketMetrics)

func marketStat(item string)*marketMetrics{
 s:=marketMetricsByItem[item]
 if s==nil{s=&marketMetrics{};marketMetricsByItem[item]=s}
 return s
}
func recordMarketSale(o *order){
 s:=marketStat(o.item)
 s.completed++
 s.quantity+=int64(o.quantity);s.volume+=int64(o.reward)
 s.prices[s.cursor]=int64(o.reward)*1000/int64(o.quantity)
 s.cursor=(s.cursor+1)%len(s.prices)
 if s.sampleCount<len(s.prices){s.sampleCount++}
}
func medianMarketPrice(s *marketMetrics)int64{
 n:=s.sampleCount
 if n==0{return 0}
 prices:=s.prices
 for i:=1;i<n;i++{
  value:=prices[i];j:=i
  for j>0&&prices[j-1]>value{prices[j]=prices[j-1];j--}
  prices[j]=value
 }
 if n%2==1{return prices[n/2]}
 return (prices[n/2-1]+prices[n/2])/2
}
// MarketStats: v1|created,completed,cancelled,expired,active|units,coinVolume|medianMilliCoin,sampleCount.
// Active includes elapsed but not yet explicitly expired orders. No read mutates state.
// Barter is deliberately excluded because it has no Coin-denominated price.
func MarketStats(item string)string{
 if !tradeItem(item){return "invalid"}
 s:=marketMetricsByItem[item]
 if s==nil{return "v1|0,0,0,0,0|0,0|0,0"}
 active:=s.created-s.completed-s.cancelled-s.expired
 return "v1|"+strconv.Itoa(s.created)+","+strconv.Itoa(s.completed)+","+strconv.Itoa(s.cancelled)+","+strconv.Itoa(s.expired)+","+strconv.Itoa(active)+"|"+strconv.FormatInt(s.quantity,10)+","+strconv.FormatInt(s.volume,10)+"|"+strconv.FormatInt(medianMarketPrice(s),10)+","+strconv.Itoa(s.sampleCount)
}

// Market pages scan a bounded range of IDs, not an unbounded search for
// matching rows. Cursor zero means end. Active pages omit elapsed offers;
// owner pages include terminal/elapsed records for history and refunds.
// Each record uses the same fields as Order, comma-delimited within a row.
const maxMarketPage = 25
func pageRange(start,limit,count int)(int,int,bool){
 if start<1||start>maxOrderID||limit<1||limit>maxMarketPage{return 0,0,false}
 if start>count{return 0,0,true}
 end:=start+limit-1;if end>count{end=count}
 next:=0;if end<count{next=end+1};return end,next,true
}
func orderPage(start,limit int,item string,owner address,now int64)string{
 if item!=""&&!tradeItem(item){return "invalid"}
 end,next,ok:=pageRange(start,limit,orderCount);if !ok{return "invalid"}
 out:="v1|"+strconv.Itoa(next)
 for id:=start;id<=end;id++{
  o:=orders[id];if o==nil||(item!=""&&o.item!=item){continue}
  if owner==address(""){
   if o.status!=openOrder||now>=o.deadline{continue}
  }else if o.buyer!=owner&&o.seller!=owner{continue}
  out+="|"+strconv.Itoa(id)+","+o.status+","+string(o.buyer)+","+string(o.seller)+","+o.item+","+strconv.Itoa(o.quantity)+","+strconv.Itoa(o.reward)+","+strconv.FormatInt(o.deadline,10)
 }
 return out
}
func MarketOrders(start,limit int,item string)string{return orderPage(start,limit,item,address(""),time.Now().Unix())}
func OwnerOrders(owner address,start,limit int)string{
 if !owner.IsValid(){return "invalid"}
 return orderPage(start,limit,"",owner,time.Now().Unix())
}
func MarketTerms()string{
 return "v1|"+strconv.Itoa(maxOrderQty)+"|"+strconv.Itoa(maxOrderReward)+"|"+strconv.Itoa(maxOpenOrders)+"|3|60|604800|"+strconv.Itoa(maxMarketPage)
}
