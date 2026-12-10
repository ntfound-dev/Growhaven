package growhaven_v0_1_4

import ("strconv";"encoding/base64";"gno.land/p/nt/avl/v0";"gno.land/p/nt/grc721/v0";grow "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow")

const cosmeticOwnerLimit=64
const cosmeticSlotCount=6
var cosmeticToken *grc721.Token
var cosmeticLedger *grc721.PrivateLedger
var cosmeticSequence int
var cosmeticKinds avl.Tree
var cosmeticPlayers avl.Tree
type cosmeticInventory struct{ids [cosmeticOwnerLimit]int;equipped [cosmeticSlotCount]int;packMask int}
func cosmeticSlot(kind string)int{
 switch kind{
 case "founderHair":return 0
 case "strawHat","adventurerHat","founderHat":return 1
 case "villageShirt","adventurerJacket","founderJacket":return 2
 case "villageBottom","adventurerTrousers","founderBottom":return 3
 case "adventurerBoots","founderBoots":return 4
 case "adventurerBackpack","adventurerGlasses","founderBackpack","founderGlasses","founderBadge","founderCape":return 5
 }
 return -1
}
func cosmeticSlotName(i int)string{
 return [6]string{"hair","head","top","bottom","feet","accessory"}[i]
}
func cosmeticKind(id int)string{v:=cosmeticKinds.Get(strconv.Itoa(id));if v==nil{return ""};return v.(string)}
func cosmeticInventoryFor(owner address)*cosmeticInventory{
 v:=cosmeticPlayers.Get(string(owner));if v==nil{return nil};return v.(*cosmeticInventory)
}
func ensureCosmeticInventory(owner address)*cosmeticInventory{
 p:=cosmeticInventoryFor(owner);if p!=nil{return p}
 p=&cosmeticInventory{};cosmeticPlayers.Set(string(owner),p);return p
}
func cosmeticOwner(id int)address{
 if cosmeticToken==nil||id<1{return address("")}
 owner,e:=cosmeticToken.OwnerOf(assetID(id));if e!=nil{return address("")};return owner
}
func cosmeticFree(p *cosmeticInventory)int{
 if p==nil{return cosmeticOwnerLimit}
 n:=0;for _,id:=range p.ids{if id==0{n++}};return n
}
func cosmeticInsert(p *cosmeticInventory,id int){
 for i,n:=range p.ids{if n==0{p.ids[i]=id;return}}
 panic("cosmetic inventory full")
}
func cosmeticIndex(p *cosmeticInventory,id int)int{
 if p!=nil{for i,n:=range p.ids{if n==id&&id>0{return i}}};return -1
}
func cosmeticPackBit(id string)int{
 switch id{case "village-style":return 1;case "adventurer":return 2;case "founder":return 4}
 return 0
}
func cosmeticPackPreflight(owner address,pack string)string{
 p:=growPackFind(pack);bit:=cosmeticPackBit(pack);inv:=cosmeticInventoryFor(owner)
 if CharacterNFTID(owner)==0||bit==0||p.category!="cosmetic"{return "invalid cosmetic pack"}
 if inv!=nil&&inv.packMask&bit!=0{return "cosmetic pack already claimed"}
 if cosmeticSequence>maxBalance-growPackNFTCount(p)||cosmeticFree(inv)<growPackNFTCount(p){return "cosmetic capacity"}
 for _,item:=range p.nfts{if item.quantity!=1||cosmeticSlot(item.kind)<0{return "invalid cosmetic item"}}
 return ""
}
// Private delivery primitive only. No public mint or paid entry point exists.
// A future settlement must validate quote and transfer exact GROW atomically.
func mintCosmeticPack(cur realm,owner address,pack string){
 must(cosmeticPackPreflight(owner,pack))
 if cosmeticToken==nil{cosmeticToken,cosmeticLedger=grc721.NewToken("Growhaven cosmetics","GH_COS",0,cur)}
 p:=growPackFind(pack);inv:=ensureCosmeticInventory(owner)
 for _,item:=range p.nfts{
  id:=cosmeticSequence+1
  if e:=cosmeticLedger.Mint(owner,assetID(id));e!=nil{panic(e.Error())}
  cosmeticSequence=id;cosmeticKinds.Set(strconv.Itoa(id),item.kind);cosmeticInsert(inv,id)
 }
 inv.packMask|=cosmeticPackBit(pack)
}
func CosmeticOwnerOf(tid string)address{
 owner:=cosmeticOwner(parseTokenID(tid));if owner==address(""){panic("cosmetic missing")};return owner
}
func CosmeticEquip(cur realm,id int){
 owner:=profileActor(cur);p:=cosmeticInventoryFor(owner);slot:=cosmeticSlot(cosmeticKind(id))
 if slot<0||cosmeticOwner(id)!=owner||cosmeticIndex(p,id)<0{panic("cosmetic not owned")}
 p.equipped[slot]=id
}
func CosmeticUnequip(cur realm,slot int){
 owner:=profileActor(cur);p:=cosmeticInventoryFor(owner)
 if slot<0||slot>=cosmeticSlotCount||p==nil||p.equipped[slot]==0{panic("cosmetic slot empty")}
 p.equipped[slot]=0
}
func CosmeticRestoreDefault(cur realm){
 owner:=profileActor(cur);p:=cosmeticInventoryFor(owner);if p!=nil{p.equipped=[cosmeticSlotCount]int{}}
}
func CosmeticTransfer(cur realm,to address,id int){
 owner:=profileActor(cur);p:=cosmeticInventoryFor(owner);k:=cosmeticKind(id);slot:=cosmeticSlot(k)
 i:=cosmeticIndex(p,id)
 if to==owner||CharacterNFTID(to)==0||slot<0||i<0||cosmeticOwner(id)!=owner||k=="founderBadge"{panic("cosmetic transfer unavailable")}
 if p.equipped[slot]==id{panic("unequip cosmetic first")}
 if cosmeticFree(cosmeticInventoryFor(to))<1{panic("cosmetic recipient capacity")}
 if e:=cosmeticLedger.TransferFrom(owner,owner,to,assetID(id));e!=nil{panic(e.Error())}
 p.ids[i]=0;cosmeticInsert(ensureCosmeticInventory(to),id)
}
func CosmeticWardrobe(owner address)string{
 if CharacterNFTID(owner)==0{return "uncreated"}
 out:="v1";p:=cosmeticInventoryFor(owner)
 for i:=0;i<cosmeticSlotCount;i++{id:=0;if p!=nil{id=p.equipped[i]};out+="|"+cosmeticSlotName(i)+","+strconv.Itoa(id)}
 return out
}
func CosmeticPortfolio(owner address)string{
 if CharacterNFTID(owner)==0{return "uncreated"}
 out:="v1";p:=cosmeticInventoryFor(owner);if p==nil{return out}
 for _,id:=range p.ids{if id==0{continue};k:=cosmeticKind(id);slot:=cosmeticSlot(k);if slot<0||cosmeticOwner(id)!=owner{panic("cosmetic index inconsistent")}
 out+="|"+strconv.Itoa(id)+","+k+","+cosmeticSlotName(slot)+","+strconv.FormatBool(p.equipped[slot]==id)}
 return out
}
func CosmeticMetadataJSON(tid string)string{
 id:=parseTokenID(tid);k:=cosmeticKind(id);slot:=cosmeticSlot(k)
 if slot<0||cosmeticOwner(id)==address(""){panic("cosmetic missing")}
 return `{"name":"Growhaven `+k+` #`+strconv.Itoa(id)+`","description":"Wearable cosmetic, no production bonus.","image":"data:image/svg+xml;base64,`+cosmeticArtBase64(k)+`","properties":{"collection":"GH_COS","kind":"`+k+`","slot":"`+cosmeticSlotName(slot)+`","transferable":`+strconv.FormatBool(k!="founderBadge")+`}}`
}
func CosmeticTokenURI(tid string)string{return "data:application/json;base64,"+base64.StdEncoding.EncodeToString([]byte(CosmeticMetadataJSON(tid)))}


// Owner-approved pack revenue recipient (2026-12-10). Fixed in the V014
// candidate; no buyer-selected recipient or mutable treasury setter.
const growPackTreasury = address("g1l5kva07u4nvgltzv7hvjtpemnku8fr9lxr3p0t")
func GrowPackTreasury()address{return growPackTreasury}

// Public purchases remain disabled until full package delivery and release audit.
// The eventual public entry point must use this fixed-recipient wrapper.
func settleApprovedCosmeticPack(cur realm,pack string,version int,amount int64){
 if !growPackPurchasesEnabled{panic("GROW pack purchases disabled")}
 settleCosmeticPack(cur,growPackTreasury,pack,version,amount)
}

// Internal paid cosmetic settlement; alternate recipients are exercised only
// by disposable local fixtures, never through a public buyer entry point.
var growPackReceipts avl.Tree
var growPackPaidCount int64
var growPackGross int64

func growPackReceiptKey(owner address,pack string)string{return string(owner)+"|"+pack}
func GrowPackReceipt(owner address,pack string)string{
 v:=growPackReceipts.Get(growPackReceiptKey(owner,pack))
 if v==nil{return "missing"}
 return "v1|"+pack+"|"+strconv.FormatInt(v.(int64),10)
}
func GrowPackSales()string{
 return "v1|"+strconv.FormatInt(growPackPaidCount,10)+"|"+strconv.FormatInt(growPackGross,10)
}
func settleCosmeticPack(cur realm,treasury address,pack string,version int,amount int64){
 buyer:=profileActor(cur)
 p:=growPackFind(pack)
 if p.category!="cosmetic"||version!=growPackCatalogVersion||amount<=0||amount!=p.price{panic("stale GROW pack quote")}
 must(cosmeticPackPreflight(buyer,pack))
 if !treasury.IsValid()||treasury==buyer||treasury==cur.Address()||treasury==grow.Vault(){panic("invalid pack treasury")}
 key:=growPackReceiptKey(buyer,pack)
 if growPackReceipts.Get(key)!=nil{panic("pack receipt already exists")}
 if growPackPaidCount>=9223372036854775807||growPackGross>9223372036854775807-amount{panic("pack revenue limit")}
 if grow.Allowance(buyer,cur.Address())!=amount||grow.BalanceOf(buyer)<amount{panic("exact GROW allowance and balance required")}
 // Any delivery failure must revert payment, allowance and receipt together.
 grow.TransferFrom(cross(cur),buyer,treasury,amount)
 mintCosmeticPack(cur,buyer,pack)
 growPackReceipts.Set(key,amount)
 growPackPaidCount++
 growPackGross+=amount
}
