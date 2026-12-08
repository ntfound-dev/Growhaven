package world_full

import ("strconv";"time";"encoding/base64")

// Colony is one GH_ASSET NFT. A hive is one GH_PROPERTY NFT, not an
// individual bee. Both reuse existing ownership, IDs, and marketplace.
const maxApiaryHives=24
const colonyCost=18
const hiveCost=20
type beeCare struct{hive int;lastFeed,wateredUntil,lastTreatment int64;health,population int;waxReady bool}
func freeHiveSlot(f *farm)int{if hiveCount(f)>=ranchSpeciesCapacity(f,"beeColony"){return -1};for i:=0;i<len(f.hiveIDs);i++{if f.hiveIDs[i]==0{return i}};return -1}
func hiveSlot(f *farm,id int)int{if id<1{return -1};for i:=0;i<len(f.hiveIDs);i++{if f.hiveIDs[i]==id{return i}};return -1}
func buyBeehive(owner address)(int,string){
 f:=farms.get(owner);if f==nil||f.profession!="Rancher"||f.coins<hiveCost||propertyLedger==nil||propertySequence>=maxBalance{return 0,"hive purchase unavailable"}
 slot:=freeHiveSlot(f);if slot<0{return 0,"hive capacity"}
 id:=propertySequence+1;if e:=propertyLedger.Mint(owner,assetID(id));e!=nil{return 0,e.Error()}
 mustPayHive(f);propertySequence=id;propertyKinds.set(id,"beehive");f.hiveIDs[slot]=id;return id,""
}
func mustPayHive(f *farm){if !pay(f,hiveCost){panic("hive cost unavailable")};f.cashFlows[2].investment+=int64(hiveCost)}
func BuyBeehive(cur realm)int{owner:=caller(cur);initProperty(cur);id,e:=buyBeehive(owner);must(e);return id}
func buyBeeColony(owner address)(int,string){
 f:=farms.get(owner);if f==nil||f.profession!="Rancher"||f.coins<colonyCost||f.ownedColonies>=ranchSpeciesCapacity(f,"beeColony")||henCount>=maxBalance{return 0,"colony purchase unavailable"}
 slot:=freeAnimalSlot(f);if slot<0{return 0,"asset capacity"}
 id:=henCount+1;if e:=mintProductive(owner,id);e!=""{return 0,e}
 f.coins-=colonyCost;spendCoin(colonyCost);f.cashFlows[2].investment+=int64(colonyCost);f.ownedColonies++;henCount=id;f.animalIDs[slot]=id
 hens.set(id,&hen{kind:"beeColony",bee:beeCare{health:100,population:1000}});return id,""
}
func BuyBeeColony(cur realm)int{owner:=caller(cur);initProductive(cur);id,e:=buyBeeColony(owner);must(e);return id}
func moveBeehive(owner,to address,id int,settlement bool)string{
 a,b:=farms.get(owner),farms.get(to);if a==nil||b==nil||owner==to||b.profession!="Rancher"||propertyOwner(id)!=owner||propertyLedger==nil||(!settlement&&propertyListings.get(id).price!=0){return "hive transfer unavailable"}
 i,j:=hiveSlot(a,id),freeHiveSlot(b);if i<0||j<0||a.hiveColonies[i]!=0{return "hive occupied or capacity"}
 if e:=propertyLedger.TransferFrom(owner,owner,to,assetID(id));e!=nil{return e.Error()}
 a.hiveIDs[i]=0;b.hiveIDs[j]=id;r:=propertyListings.get(id);r.price=0;r.deadline=0;propertyListings.set(id,r);return ""
}
func listBeehive(owner address,id,price int,ttl,now int64)(int,string){
 f:=farms.get(owner);r:=propertyListings.get(id)
 if f==nil||propertyOwner(id)!=owner||r.price!=0||r.nonce>=maxBalance||price<1||price>maxAssetPrice||ttl<60||ttl>604800{return 0,"hive listing unavailable"}
 i:=hiveSlot(f,id);if i<0||f.hiveColonies[i]!=0{return 0,"hive occupied"}
 r.nonce++;r.price=price;r.deadline=now+ttl;propertyListings.set(id,r);return r.nonce,""
}
func beehivePropertyState(owner address,id int)string{
 f:=farms.get(owner);if f==nil{return "missing"};i:=hiveSlot(f,id);if i<0{return "missing"}
 return "v1|"+strconv.Itoa(id)+"|beehive|"+string(owner)+"|"+strconv.Itoa(i)+"|"+strconv.FormatBool(propertyListings.get(id).price==0)
}
func ownedColony(owner address,id int)(*farm,*hen,string){
 f,h:=farms.get(owner),hens.get(id)
 if f==nil||f.profession!="Rancher"||h==nil||assetKind(h)!="beeColony"||assetOwner(id)!=owner||h.listingPrice!=0{return nil,nil,"colony unavailable"}
 return f,h,""
}
func assignColony(owner address,id,hive int)string{
 f,h,e:=ownedColony(owner,id);if e!=""{return e}
 i:=hiveSlot(f,hive)
 if i<0||propertyOwner(hive)!=owner||propertyListings.get(hive).price!=0||h.bee.hive!=0||f.hiveColonies[i]!=0||h.ready!=0||h.bee.waxReady{return "hive assignment unavailable"}
 h.bee.hive=hive;f.hiveColonies[i]=id;return ""
}
func AssignColony(cur realm,id,hive int){must(assignColony(caller(cur),id,hive))}
func unassignColony(owner address,id int)string{
 f,h,e:=ownedColony(owner,id);if e!=""{return e}
 i:=hiveSlot(f,h.bee.hive)
 if i<0||f.hiveColonies[i]!=id||h.ready!=0||h.bee.waxReady{return "colony busy or unassigned"}
 f.hiveColonies[i]=0;h.bee.hive=0;return ""
}
func UnassignColony(cur realm,id int){must(unassignColony(caller(cur),id))}
func fillApiaryWater(f *farm,amount int)string{
 if f.profession!="Rancher"||amount<1||amount>12-f.apiaryWater{return "apiary water capacity"}
 water:=stock(f,"water");if water==nil||*water<amount{return "water unavailable"};*water-=amount;f.apiaryWater+=amount;return ""
}
func FillApiaryWater(cur realm,amount int){must(fillApiaryWater(requireFarm(caller(cur)),amount))}
func feedBeeColony(owner address,id int,now int64)string{
 f,h,e:=ownedColony(owner,id);if e!=""{return e};i:=hiveSlot(f,h.bee.hive)
 if i<0||f.hiveColonies[i]!=id||h.ready!=0||h.bee.waxReady||f.apiaryWater<1||h.bee.health<40{return "colony production unavailable"}
 flowers:=stock(f,"flower");if flowers==nil||*flowers<1{return "flower unavailable"}
 if !ranchManagedSlotAvailable(f,"beeColony"){return "apiary capacity unavailable"}
 *flowers--;f.apiaryWater--;h.bee.lastFeed=now;h.bee.wateredUntil=now+300;h.bee.health=clampNeed(h.bee.health-2);h.ready=now+75;work(f);return ""
}
func FeedBeeColony(cur realm,id int){must(feedBeeColony(caller(cur),id,time.Now().Unix()))}
func collectHoney(owner address,id int,now int64)string{
 f,h,e:=ownedColony(owner,id);if e!=""{return e}
 if h.ready==0||now<h.ready||h.bee.waxReady||!canStore(f,2)||f.honey>maxBalance-2{return "honey unavailable"}
 f.honey+=2;h.ready=0;h.bee.waxReady=true;recordDailyWork(f,now);work(f);return ""
}
func CollectHoney(cur realm,id int){must(collectHoney(caller(cur),id,time.Now().Unix()))}
func collectBeeswax(owner address,id int)string{
 f,h,e:=ownedColony(owner,id);if e!=""{return e}
 if !h.bee.waxReady||!canStore(f,1)||f.beeswax>=maxBalance{return "wax unavailable"}
 f.beeswax++;h.bee.waxReady=false;work(f);return ""
}
func CollectBeeswax(cur realm,id int){must(collectBeeswax(caller(cur),id))}
func treatColony(owner address,id int,now int64)string{
 f,h,e:=ownedColony(owner,id);if e!=""{return e}
 if h.bee.health>=100||f.animalMedicine<1||now<h.bee.lastTreatment+60{return "colony treatment unavailable"}
 f.animalMedicine--;h.bee.health=clampNeed(h.bee.health+35);h.bee.lastTreatment=now;work(f);return ""
}
func TreatColony(cur realm,id int){must(treatColony(caller(cur),id,time.Now().Unix()))}
func ColonyStatus(id int)string{
 h:=hens.get(id);if h==nil||assetKind(h)!="beeColony"{return "missing"}
 return "v1|"+strconv.Itoa(h.bee.hive)+"|"+strconv.Itoa(h.bee.health)+"|"+strconv.Itoa(h.bee.population)+"|"+strconv.FormatInt(h.ready,10)+"|"+strconv.FormatBool(h.bee.waxReady)+"|"+strconv.FormatInt(h.bee.lastFeed,10)+"|"+strconv.FormatInt(h.bee.wateredUntil,10)
}
func ApiaryState(owner address)string{
 f:=farms.get(owner);if f==nil{return "unclaimed"}
 out:="v1|"+strconv.Itoa(f.apiaryWater)+"|"+strconv.Itoa(f.honey)+"|"+strconv.Itoa(f.beeswax)
 for i:=0;i<len(f.hiveIDs);i++{if f.hiveIDs[i]!=0{out+="|"+strconv.Itoa(f.hiveIDs[i])+","+strconv.Itoa(f.hiveColonies[i])}}
 return out
}
func apiaryArtBase64(hive bool)string{
 subject:=`<g stroke="#79572e" stroke-width="3"><ellipse cx="240" cy="218" rx="78" ry="59" fill="#e9b34e"/><path d="M206 164v108m39-113v118m38-103v87" stroke="#62482d" stroke-width="20"/><ellipse cx="210" cy="161" rx="43" ry="63" transform="rotate(-28 210 161)" fill="#ecf3df" opacity=".85"/><ellipse cx="268" cy="158" rx="41" ry="63" transform="rotate(28 268 158)" fill="#ecf3df" opacity=".85"/><circle cx="310" cy="218" r="25" fill="#66492c"/><path d="M320 196l18-29m-30 29 3-31" fill="none"/></g>`
 if hive{subject=`<g stroke="#79572e" stroke-width="4"><path d="M124 310h232v-30H124Z" fill="#76543b"/><rect x="138" y="152" width="204" height="133" rx="8" fill="#d6ab6e"/><path d="M139 195h202m-202 45h202" stroke="#9c7449"/><path d="M110 154l130-67 130 67Z" fill="#82966f"/><rect x="206" y="260" width="68" height="15" rx="5" fill="#60452d"/><path d="M170 173h140" stroke="#f6d4a0"/></g>`}
 svg:=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480"><rect width="480" height="480" rx="32" fill="#dfe7c9"/><circle cx="240" cy="190" r="175" fill="#f9edca"/><ellipse cx="240" cy="344" rx="128" ry="18" fill="#a2b58a"/>`+subject+`<text x="240" y="418" text-anchor="middle" font-family="serif" font-size="24" fill="#49654f">GROWHAVEN APIARY</text></svg>`
 return base64.StdEncoding.EncodeToString([]byte(svg))
}
