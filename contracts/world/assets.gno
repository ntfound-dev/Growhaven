package world_full

import ("strconv"; "time")

// Productive animal state. Ownership is exclusively in the GRC721-backed ledger.
const henCost=12
const maxHens=3
type hen struct{ready int64;kind string;listingNonce int;listingPrice int;listingDeadline int64;listingStatus string}
var hens=make(map[int]*hen)
var henCount int
func buyHen(owner address)(int,string){
 f:=farms[owner]
 if f==nil||f.coins<henCost||f.ownedHens>=maxHens||henCount>=maxBalance{return 0,"hen purchase unavailable"}
 slot:=freeAnimalSlot(f);if slot<0{return 0,"asset capacity"}
 if err:=mintProductive(owner,henCount+1);err!=""{return 0,err}
 f.coins-=henCost;spendCoin(henCost);f.cashFlows[2].investment+=int64(henCost);f.ownedHens++;henCount++
 f.animalIDs[slot]=henCount;f.achievements|=16
 hens[henCount]=&hen{}
 return henCount,""
}
func feedHen(owner address,id int,now int64)string{
 h:=hens[id];f:=farms[owner]
 if h==nil||assetKind(h)!="hen"||assetOwner(id)!=owner||f==nil||h.ready!=0||h.listingPrice!=0||f.corn<1{return "hen feed unavailable"}
 if err:=ranchBatch(f,0);err!=""{return err}
 f.corn--;h.ready=now+workDuration(f,60);work(f);return ""
}
func collectHen(owner address,id int,now int64)string{
 h:=hens[id];f:=farms[owner]
 if h==nil||assetKind(h)!="hen"||assetOwner(id)!=owner||f==nil||h.ready==0||h.ready>now||!canStore(f,2)||f.eggs>maxBalance-2{return "hen collection unavailable"}
 h.ready=0;f.eggs+=2;recordDailyWork(f,now);work(f);award(owner,1,1,now);return ""
}
func transferHen(owner,recipient address,id int)string{
 h:=hens[id];a,b:=farms[owner],farms[recipient]
 if h==nil||assetKind(h)!="hen"||assetOwner(id)!=owner||h.ready!=0||owner==recipient||a==nil||b==nil||a.ownedHens<1||b.ownedHens>=maxHens{return "hen transfer unavailable"}
 return transferNFT(owner,owner,recipient,id)
}
func BuyHen(cur realm)int{owner:=caller(cur);f:=requireFarm(owner);if f.coins<henCost||f.ownedHens>=maxHens||henCount>=maxBalance||freeAnimalSlot(f)<0{panic("hen purchase unavailable")};initProductive(cur);id,err:=buyHen(owner);must(err);return id}
func FeedHen(cur realm,id int){must(feedHen(caller(cur),id,time.Now().Unix()))}
func CollectHen(cur realm,id int){must(collectHen(caller(cur),id,time.Now().Unix()))}
func TransferAsset(cur realm,id int,recipient address){must(transferProductive(caller(cur),recipient,id))}
func AssetCount()int{return henCount}
func Asset(id int)string{
 h:=hens[id];if h==nil{return "missing"}
 return "v1|"+strconv.Itoa(id)+"|"+assetKind(h)+"|"+string(assetOwner(id))+"|"+strconv.FormatInt(h.ready,10)
}

// A generic livestock job and an NFT-backed job consume the same production
// capacity. Owning animals is independent of the license; busy animals count
// until their output is collected, even after the timer elapses.
func ranchActive(f *farm)int{
 n:=0
 for i:=0;i<maxFacility;i++{if f.animalSlots[i]!=0{n++}}
 for i:=0;i<len(f.animalIDs);i++{id:=f.animalIDs[i];h:=hens[id];if id>0&&h!=nil&&h.ready!=0{n++}}
 return n
}
func ranchBatch(f *farm,slot int)string{
 active:=ranchActive(f)
 if active>=facility(f,"Rancher"){return "ranch production capacity"}
 // The first/basic slot is free. Starting a simultaneous additional job
 // or using a commercial slot under a secondary license pays once.
 if active>0&&slot==0{slot=1}
 return secondaryFee(f,"Rancher",slot)
}
func RanchCapacity(owner address)string{
 f:=farms[owner];if f==nil{return "unclaimed"}
 return "v1|"+strconv.Itoa(ranchActive(f))+"|"+strconv.Itoa(facility(f,"Rancher"))+"|"+strconv.Itoa(f.ownedHens)+"|"+strconv.Itoa(f.ownedCows)
}
