package growhaven_v0_1_2

import ("strconv";"time";"gno.land/p/nt/avl/v0")

// Separate bounded one-time entitlement; do not enlarge the farm struct.
// The primary profession is immutable. Secondary licenses cannot claim.
type starterGoods struct{item string;quantity int}
var starterClaims avl.Tree
func starterSupplies(role string)[]starterGoods{
 switch role{
 case "Farmer":return []starterGoods{{"seed",6},{"cornSeed",3},{"tomatoSeed",3},{"fertilizer",3}}
 case "Rancher":return []starterGoods{{"poultryFeed",4},{"cattleFeed",4},{"water",8},{"animalMedicine",2}}
 case "Chef":return []starterGoods{{"wheat",6},{"eggs",4},{"milk",4},{"vegetables",4},{"water",4}}
 case "Craftsman":return []starterGoods{{"wood",8},{"stone",4},{"ironOre",4},{"cloth",2},{"parts",2}}
 };return nil
}
func starterTools(role string)[]string{
 switch role{
 case "Farmer":return []string{"hoe","wateringCan","sickle"}
 case "Rancher":return []string{"milkBucket","eggBasket"}
 case "Chef":return []string{"chefKnife","cookingPot","oven"}
 };return nil
}
func StarterPackTerms(role string)string{
 if !validRole(role){return "invalid"}
 out:="v1|"+role+"|";for i,kind:=range starterTools(role){if i>0{out+=","};out+=kind}
 if role=="Farmer"{out+=",starterLand"}
 if role=="Rancher"{out+=",hen,cow"}
 if role=="Craftsman"{out+="tool"}
 out+="|";for i,g:=range starterSupplies(role){if i>0{out+=";"};out+=g.item+","+strconv.Itoa(g.quantity)}
 return out
}
func StarterPackState(owner address)string{
 f:=farms.get(owner);if f==nil{return "unclaimed"}
 v:=starterClaims.Get(string(owner))
 if v!=nil{return "v1|CLAIMED|"+v.(string)}
 if !validRole(f.profession)||!f.tutorialHarvested||!f.tutorialSold{return "v1|LOCKED|"}
 return "v1|AVAILABLE|"+f.profession
}
func starterPreflight(owner address)string{
 f:=farms.get(owner)
 if f==nil||!validRole(f.profession)||!f.tutorialHarvested||!f.tutorialSold{return "starter requires primary profession"}
 if starterClaims.Get(string(owner))!=nil{return "starter already claimed"}
 goods:=starterSupplies(f.profession);n:=0
 for _,g:=range goods{
  p:=stock(f,g.item);if p==nil||g.quantity<1||*p>maxBalance-g.quantity{return "starter stock unavailable"}
  n+=g.quantity
 }
 if !canStore(f,n){return "starter warehouse capacity"}
 tools:=starterTools(f.profession);count:=len(tools)
 if f.profession=="Craftsman"{count++;if f.equippedToolID!=0||f.equippedToolUses!=0{return "starter workshop tool slot occupied"}}
 if toolSequence>maxBalance-count{return "starter NFT supply limit"}
 for _,kind:=range tools{
  i:=farmToolIndex(kind);if i<0||f.farmToolIDs[i]!=0{return "starter equipment slot occupied"}
 }
 if f.profession=="Farmer"&&(propertySequence>=maxBalance||f.workshop.starterLand!=0){return "starter land unavailable"}
 if f.profession=="Rancher"{
  if henCount>maxBalance-2||ranchClassUsage(f,0)>=ranchSpeciesCapacity(f,"hen")||ranchClassUsage(f,1)>=ranchSpeciesCapacity(f,"cow"){return "starter animal capacity"}
  slots:=0;for _,id:=range f.animalIDs{if id==0{slots++}}
  if slots<2{return "starter animal slots unavailable"}
 }
 return ""
}
func mintStarterTool(owner address,kind string){
 f:=requireFarm(owner);i:=farmToolIndex(kind)
 if i<0||f.farmToolIDs[i]!=0||toolLedger==nil||toolSequence>=maxBalance{panic("starter equipment unavailable")}
 id:=toolSequence+1
 if e:=toolLedger.Mint(owner,assetID(id));e!=nil{panic(e.Error())}
 // Starter equipment begins with ten charges; full-capacity equipment
 // and later maintenance remain part of the Craftsman economy.
 uses:=10;if farmToolMax(kind)<uses{uses=farmToolMax(kind)}
 toolSequence=id;farmToolRecords.set(id,&farmToolRecord{kind:kind,uses:uses});f.farmToolIDs[i]=id
}
func mintStarterWorkshopTool(owner address){
 f:=requireFarm(owner);id:=toolSequence+1
 if e:=toolLedger.Mint(owner,assetID(id));e!=nil{panic(e.Error())}
 toolSequence=id;f.equippedToolID=id;f.equippedToolUses=toolCharges
}
func mintStarterAnimal(owner address,kind string,now int64){
 f:=requireFarm(owner);slot:=freeAnimalSlot(f)
 if slot<0||henCount>=maxBalance{panic("starter animal unavailable")}
 id:=henCount+1;must(mintProductive(owner,id));henCount=id
 f.animalIDs[slot]=id
 if kind=="hen"{f.ownedHens++;hens.set(id,&hen{})}else{f.ownedCows++;hens.set(id,&hen{kind:"cow"})}
 must(enableLivestockCare(owner,id,now))
}
func ClaimProfessionStarter(cur realm){
 if !cur.IsCurrent()||!cur.Previous().IsUserCall(){panic("direct starter wallet required")}
 owner:=caller(cur);must(starterPreflight(owner));f:=requireFarm(owner)
 initTools(cur)
 if f.profession=="Craftsman"{mintStarterWorkshopTool(owner)}else{
  for _,kind:=range starterTools(f.profession){mintStarterTool(owner,kind)}
 }
 if f.profession=="Farmer"{initProperty(cur);mintStarterLand(owner)}
 if f.profession=="Rancher"{
  initProductive(cur);now:=time.Now().Unix()
  mintStarterAnimal(owner,"hen",now);mintStarterAnimal(owner,"cow",now)
 }
 for _,g:=range starterSupplies(f.profession){p:=stock(f,g.item);*p+=g.quantity}
 starterClaims.Set(string(owner),f.profession)
}

// Base six tutorial plots become a permanent, wallet-bound productive
// title on first Farmer starter claim. Paid expansion NFTs stay tradable.
func mintStarterLand(owner address){
 f:=requireFarm(owner)
 if f.profession!="Farmer"||f.workshop.starterLand!=0||propertyLedger==nil||propertySequence>=maxBalance{panic("starter land unavailable")}
 id:=propertySequence+1
 if e:=propertyLedger.Mint(owner,assetID(id));e!=nil{panic(e.Error())}
 propertySequence=id;propertyKinds.set(id,"starterLand");f.workshop.starterLand=id
}
func hasStarterLand(f *farm)bool{
 id:=f.workshop.starterLand
 return id>0&&propertyKinds.get(id)=="starterLand"&&farms.get(propertyOwner(id))==f
}
func requireFarmerLand(f *farm){
 if f.profession=="Farmer"&&!hasStarterLand(f){panic("claim Farmer land NFT first")}
}
func StarterLandID(owner address)int{
 f:=farms.get(owner);if f==nil||!hasStarterLand(f){return 0};return f.workshop.starterLand
}
func starterLandMetadata(tid string)string{
 return `{"name":"Growhaven Starter Farmland #`+tid+`","description":"Permanent title to the six base farming plots. Non-transferable starter entitlement; paid expansion rights are transferable.","image":"data:image/svg+xml;base64,`+landImageBase64+`","properties":{"schema":"growhaven.property.v1","realm":"gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_v0_1_2","collection":"GH_PROPERTY","token_id":"`+tid+`"},"attributes":[{"trait_type":"Kind","value":"starterLand"},{"trait_type":"Capacity units","value":6},{"trait_type":"Transferable","value":false}]}`
}
