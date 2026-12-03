package world_full

import ("strconv";"time";"gno.land/p/nt/grc721/v0")

// Canonical fresh-state productive ownership. GRC721 owns the sole owner record.
// Productive state stores kind and ready time; counts are derived bookkeeping.
// The Token and PrivateLedger pointers are never exposed to another realm.
// No registry/teller is published until cross-realm and wallet integration is reviewed.
const productiveName="Growhaven productive assets"
const productiveSymbol="GH_ASSET"
var productiveToken *grc721.Token
var productiveLedger *grc721.PrivateLedger

func initProductive(cur realm){
 if productiveToken!=nil{return}
 productiveToken,productiveLedger=grc721.NewToken(productiveName,productiveSymbol,0,cur)
}
func assetID(id int)grc721.TokenID{return grc721.TokenID(strconv.Itoa(id))}
func assetOwner(id int)address{
 if productiveToken==nil{return address("")}
 owner,err:=productiveToken.OwnerOf(assetID(id));if err!=nil{return address("")};return owner
}
func mintProductive(owner address,id int)string{
 if productiveLedger==nil{return "asset ledger unavailable"}
 if err:=productiveLedger.Mint(owner,assetID(id));err!=nil{return err.Error()}
 return ""
}
func transferNFT(spender,from,to address,id int)string{
 return moveProductive(spender,from,to,id,false)
}
// Only the private, fully validated purchase path may move a listed asset.
func moveProductive(spender,from,to address,id int,settlement bool)string{
 h:=hens[id];a,b:=farms[from],farms[to]
 if productiveLedger==nil||h==nil||assetOwner(id)!=from||h.ready!=0||(!settlement&&h.listingPrice!=0)||from==to||a==nil||b==nil{return "asset transfer unavailable"}
 sourceSlot,destSlot:=animalSlot(a,id),freeAnimalSlot(b)
 if sourceSlot<0||destSlot<0||animalSlot(b,id)>=0{return "asset index unavailable"}
 cow:=assetKind(h)=="cow"
 if cow{if a.ownedCows<1||b.ownedCows>=maxCows{return "cow capacity"}}else{if a.ownedHens<1||b.ownedHens>=maxHens{return "hen capacity"}}
 // Check every gameplay condition before invoking library mutation. Do not
 // publish raw ledger/tellers or rely on post-write panic hooks for locks.
 if err:=productiveLedger.TransferFrom(spender,from,to,assetID(id));err!=nil{return err.Error()}
 a.animalIDs[sourceSlot]=0;b.animalIDs[destSlot]=id
 if cow{a.ownedCows--;b.ownedCows++}else{a.ownedHens--;b.ownedHens++}
 return ""
}
func approveNFT(owner,to address,id int)string{
 if productiveLedger==nil||hens[id]==nil||assetOwner(id)!=owner{return "approval unavailable"}
 if err:=productiveLedger.Approve(owner,to,assetID(id));err!=nil{return err.Error()};return ""
}
func approveAllNFT(owner,operator address,approved bool)string{
 f:=farms[owner]
 if productiveLedger==nil||f==nil||!operator.IsValid()||operator==owner{return "approval unavailable"}
 found,free:=-1,-1
 for i:=0;i<len(f.nftOperators);i++{
  if f.nftOperators[i]==operator{found=i}
  if f.nftOperators[i]==address("")&&free<0{free=i}
 }
 if approved&&found>=0{return ""}
 if !approved&&found<0{return ""}
 if approved&&free<0{return "operator approval limit"}
 if err:=productiveLedger.SetApprovalForAll(owner,operator,approved);err!=nil{return err.Error()}
 if approved{f.nftOperators[free]=operator}else{f.nftOperators[found]=address("")}
 return ""
}
func parseTokenID(tid string)int{
 if len(tid)<1||len(tid)>10{panic("invalid token id")}
 id,err:=strconv.Atoi(tid);if err!=nil||id<1||id>maxBalance||strconv.Itoa(id)!=tid{panic("invalid token id")};return id
}
// GRC721-backed query/write facade. A raw pointer is deliberately not exported.
func GetName()string{return productiveName}
func GetSymbol()string{return productiveSymbol}
func CollectionID()string{if productiveToken==nil{return ""};return productiveToken.ID()}
func TotalSupply()int64{if productiveToken==nil{return 0};return productiveToken.TotalSupply()}
func OwnerOf(tid string)address{owner:=assetOwner(parseTokenID(tid));if owner==address(""){panic("asset missing")};return owner}
func BalanceOf(owner address)int64{if productiveToken==nil{return 0};n,err:=productiveToken.BalanceOf(owner);if err!=nil{panic(err.Error())};return n}
func GetApproved(tid string)address{
 id:=parseTokenID(tid);if assetOwner(id)==address(""){panic("asset missing")}
 a,err:=productiveToken.GetApproved(assetID(id));if err!=nil{return address("")};return a
}
func IsApprovedForAll(owner,operator address)bool{if productiveToken==nil{return false};return productiveToken.IsApprovedForAll(owner,operator)}
func Approve(cur realm,to address,tid string){must(approveNFT(caller(cur),to,parseTokenID(tid)))}
func SetApprovalForAll(cur realm,operator address,approved bool){must(approveAllNFT(caller(cur),operator,approved))}
func TransferFrom(cur realm,from,to address,tid string){must(transferNFT(caller(cur),from,to,parseTokenID(tid)))}


// Bounded per-farm enumeration is only an index; the GRC721 owner is authoritative.
func freeAnimalSlot(f *farm)int{for i:=0;i<len(f.animalIDs);i++{if f.animalIDs[i]==0{return i}};return -1}
func animalSlot(f *farm,id int)int{if id<1{return -1};for i:=0;i<len(f.animalIDs);i++{if f.animalIDs[i]==id{return i}};return -1}
func OwnerAssets(owner address)string{
 f:=farms[owner];if f==nil{return "unclaimed"}
 out:="v1"
 for i:=0;i<len(f.animalIDs);i++{
  id:=f.animalIDs[i]
  if id>0&&assetOwner(id)==owner{out+="|"+strconv.Itoa(id)}
 }
 return out
}
func ApprovedOperators(owner address)string{
 f:=farms[owner];if f==nil{return "unclaimed"}
 out:="v1"
 for i:=0;i<len(f.nftOperators);i++{if f.nftOperators[i]!=address(""){out+="|"+string(f.nftOperators[i])}}
 return out
}
func RevokeApproval(cur realm,tid string){must(approveNFT(caller(cur),address(""),parseTokenID(tid)))}
// Deterministic metadata: no external URL, mutable user-provided metadata or raw ledger access.
func AssetMetadata(tid string)string{
 id:=parseTokenID(tid);h:=hens[id];if h==nil{return "missing"}
 if assetKind(h)=="cow"{return "v1|cow|1|2 corn|120|2 milk,1 fertilizer"}
 return "v1|hen|1|1 corn|60|2 eggs"
}

// A listing locks the actual NFT in its owner's ledger, without a second owner
// record or custody address. Buyer payment and ownership settle in one call.
// Nonces prevent purchasing a replacement listing with an old signed quote.
const maxAssetPrice = 100000
func listAsset(owner address,id,price int,ttl,now int64)(int,string){
 h:=hens[id]
 if h==nil||farms[owner]==nil||assetOwner(id)!=owner||h.ready!=0||h.listingPrice!=0||price<1||price>maxAssetPrice||ttl<60||ttl>604800||h.listingNonce>=maxBalance{return 0,"asset listing unavailable"}
 h.listingNonce++;h.listingPrice=price;h.listingDeadline=now+ttl;h.listingStatus="OPEN"
 return h.listingNonce,""
}
func closeAssetListing(owner address,id,nonce int,now int64,expire bool)string{
 h:=hens[id]
 if h==nil||h.listingPrice==0||h.listingNonce!=nonce{return "listing unavailable"}
 if expire{
  if now<h.listingDeadline{return "listing not expired"}
  h.listingStatus="EXPIRED"
 }else{
  if assetOwner(id)!=owner{return "listing owner required"}
  h.listingStatus="CANCELLED"
 }
 h.listingPrice=0;h.listingDeadline=0
 return ""
}
func buyListedAsset(buyer address,id,nonce,price int,now int64)string{
 h:=hens[id];b:=farms[buyer]
 if h==nil||b==nil||h.listingPrice==0||h.listingNonce!=nonce||h.listingPrice!=price||now>=h.listingDeadline{return "listing unavailable"}
 owner:=assetOwner(id);s:=farms[owner]
 if buyer==owner||s==nil||b.coins<price||s.coins+s.locked>maxBalance-price{return "asset payment unavailable"}
 // All payment and capacity conditions are checked before the single ownership
 // mutation. The ledger uses the real owner only in this locked sale path.
 if err:=moveProductive(owner,owner,buyer,id,true);err!=""{return err}
 b.coins-=price;s.coins+=price
 b.cashFlows[2].playerPurchases+=int64(price);s.cashFlows[2].playerSales+=int64(price)
 h.listingPrice=0;h.listingDeadline=0;h.listingStatus="COMPLETED"
 return ""
}
func ListAsset(cur realm,id,price int,ttl int64)int{
 nonce,err:=listAsset(caller(cur),id,price,ttl,time.Now().Unix());must(err);return nonce
}
func CancelAssetListing(cur realm,id,nonce int){must(closeAssetListing(caller(cur),id,nonce,time.Now().Unix(),false))}
func ExpireAssetListing(cur realm,id,nonce int){must(closeAssetListing(caller(cur),id,nonce,time.Now().Unix(),true))}
func BuyListedAsset(cur realm,id,nonce,price int){must(buyListedAsset(caller(cur),id,nonce,price,time.Now().Unix()))}
// v1|nonce|status|currentOwner|price|deadline. A zero price means no lock.
// Elapsed OPEN listings remain locked until cancelled or explicitly expired.
func AssetListing(id int)string{
 h:=hens[id];if h==nil{return "missing"}
 status:=h.listingStatus;if status==""{status="NONE"}
 return "v1|"+strconv.Itoa(h.listingNonce)+"|"+status+"|"+string(assetOwner(id))+"|"+strconv.Itoa(h.listingPrice)+"|"+strconv.FormatInt(h.listingDeadline,10)
}
func AssetMarketTerms()string{return "v1|1|"+strconv.Itoa(maxAssetPrice)+"|60|604800"}

// Scalar alias, not an exported Token or Teller capability.
func ID()string{return CollectionID()}
func AssetTerms(kind string)string{
 switch kind{
 case "hen":return "v1|"+strconv.Itoa(henCost)+"|"+strconv.Itoa(maxHens)+"|1|60|eggs,2"
 case "cow":return "v1|"+strconv.Itoa(cowCost)+"|"+strconv.Itoa(maxCows)+"|2|120|milk,2;fertilizer,1"
 };return "invalid"
}
// v1|id,kind,ready,listingNonce,listingPrice,listingDeadline|...
func AssetPortfolio(owner address)string{
 f:=farms[owner];if f==nil{return "unclaimed"}
 out:="v1"
 for i:=0;i<len(f.animalIDs);i++{
  id:=f.animalIDs[i];h:=hens[id]
  if id>0&&h!=nil&&assetOwner(id)==owner{
   out+="|"+strconv.Itoa(id)+","+assetKind(h)+","+strconv.FormatInt(h.ready,10)+","+strconv.Itoa(h.listingNonce)+","+strconv.Itoa(h.listingPrice)+","+strconv.FormatInt(h.listingDeadline,10)
  }
 }
 return out
}
// At most 25 consecutive IDs per scan; sparse pages may be empty.
// v1|nextCursor|id,kind,owner,nonce,price,deadline|...; cursor 0 means end.
func assetMarketPage(start,limit int,now int64)string{
 if start<1||start>maxBalance||limit<1||limit>25{return "invalid"}
 if start>henCount{return "v1|0"}
 end:=start+limit-1;if end>henCount{end=henCount}
 next:=0;if end<henCount{next=end+1}
 out:="v1|"+strconv.Itoa(next)
 for id:=start;id<=end;id++{
  h:=hens[id]
  if h!=nil&&h.listingPrice>0&&now<h.listingDeadline{
   out+="|"+strconv.Itoa(id)+","+assetKind(h)+","+string(assetOwner(id))+","+strconv.Itoa(h.listingNonce)+","+strconv.Itoa(h.listingPrice)+","+strconv.FormatInt(h.listingDeadline,10)
  }
 }
 return out
}
func AssetMarketPage(start,limit int)string{return assetMarketPage(start,limit,time.Now().Unix())}
