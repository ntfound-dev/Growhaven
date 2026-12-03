package world_full

import ("strconv";"gno.land/p/nt/grc721/v0")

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
 h:=hens[id];a,b:=farms[from],farms[to]
 if productiveLedger==nil||h==nil||assetOwner(id)!=from||h.ready!=0||from==to||a==nil||b==nil{return "asset transfer unavailable"}
 cow:=assetKind(h)=="cow"
 if cow{if a.ownedCows<1||b.ownedCows>=maxCows{return "cow capacity"}}else{if a.ownedHens<1||b.ownedHens>=maxHens{return "hen capacity"}}
 // Check every gameplay condition before invoking library mutation. Do not
 // publish raw ledger/tellers or rely on post-write panic hooks for locks.
 if err:=productiveLedger.TransferFrom(spender,from,to,assetID(id));err!=nil{return err.Error()}
 if cow{a.ownedCows--;b.ownedCows++}else{a.ownedHens--;b.ownedHens++}
 return ""
}
func approveNFT(owner,to address,id int)string{
 if productiveLedger==nil||hens[id]==nil||assetOwner(id)!=owner{return "approval unavailable"}
 if err:=productiveLedger.Approve(owner,to,assetID(id));err!=nil{return err.Error()};return ""
}
func approveAllNFT(owner,operator address,approved bool)string{
 if productiveLedger==nil||farms[owner]==nil{return "approval unavailable"}
 if err:=productiveLedger.SetApprovalForAll(owner,operator,approved);err!=nil{return err.Error()};return ""
}
func parseTokenID(tid string)int{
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
