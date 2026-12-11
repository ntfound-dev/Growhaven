package world_full

import ("testing";"strings";"encoding/base64")

func TestV01TypedFarmTools(cur realm,t *testing.T){
 oldToken,oldLedger,oldSequence,oldRecords,oldFarms:=toolToken,toolLedger,toolSequence,farmToolRecords,farms
 defer func(){toolToken=oldToken;toolLedger=oldLedger;toolSequence=oldSequence;farmToolRecords=oldRecords;farms=oldFarms}()
 toolToken=nil;toolLedger=nil;toolSequence=0;farmToolRecords=farmToolTable{};farms=farmTable{}
 func(cur realm){initTools(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 craft:=&farm{profession:"Craftsman",parts:2,energy:100,satiety:100,hydration:100}
 *stock(craft,"plank")=2;*stock(craft,"ironIngot")=2
 farmer:=&farm{profession:"Farmer",coins:30,seeds:2,parts:1,irrigationWater:6,energy:100,satiety:100,hydration:100}
 farms.set(a,craft);farms.set(b,farmer)
 if startCraft(craft,0,"irrigationKit",100)!=""||finishCraft(craft,0,190)==""||finishFarmTool(a,0,189)==""||finishFarmTool(a,0,190)!=""||finishFarmTool(a,0,191)==""{t.Fatal("single NFT settlement")}
 if ToolTotalSupply()!=1||toolOwner(1)!=a||ToolDurability("1")!=24||stock(craft,"irrigationKit")!=nil||tradeItem("irrigationKit"){t.Fatal("NFT only")}
 nonce,e:=listTool(a,1,10,600,200);if e!=""||moveTool(a,b,1)==""||buyListedTool(b,1,nonce,11,201)==""||buyListedTool(b,1,nonce,10,201)!=""||buyListedTool(b,1,nonce,10,202)==""{t.Fatal("market ownership and replay")}
 if toolOwner(1)!=b||farmer.coins!=20||craft.coins!=10||craft.farmToolIDs[4]!=0{t.Fatal("settlement")}
 plantCrop(farmer,0,300);waterCrop(farmer,0,301)
 if farmer.plots[0].ready!=325||!farmer.plots[0].care.irrigated||ToolDurability("1")!=23||farmer.irrigationWater!=5{t.Fatal("water and durability")}
 r:=farmToolRecords.get(1);r.uses=0
 plantCrop(farmer,1,400);waterCrop(farmer,1,401)
 if farmer.plots[1].ready!=430||farmer.plots[1].care.irrigated||ToolTotalSupply()!=1{t.Fatal("broken NFT stays owned, basic fallback")}
 if repairFarmTool(a,1)==""||repairFarmTool(b,1)!=""||farmer.parts!=0||ToolDurability("1")!=10{t.Fatal("repair ownership and material")}
}

func TestV01FarmToolArtwork(t *testing.T){
 seen:=map[string]bool{}
 for _,kind:=range farmToolKinds{
  image:=farmToolArtBase64(kind)
  if image==toolImageBase64||seen[image]{t.Fatal("distinct artwork required")}
  seen[image]=true
  decoded,e:=base64.StdEncoding.DecodeString(image)
  if e!=nil||!strings.HasPrefix(string(decoded),"<svg ")||!strings.HasSuffix(string(decoded),"</svg>"){t.Fatal("invalid SVG artwork")}
  meta:=farmToolMetadata("1",&farmToolRecord{kind:kind})
  if !strings.Contains(meta,"data:image/svg+xml;base64,"+image)||!strings.Contains(meta,kind){t.Fatal("metadata artwork mismatch")}
 }
}

func TestV01RanchEquipment(cur realm,t *testing.T){
 oldToken,oldLedger,oldSequence,oldRecords,oldFarms:=toolToken,toolLedger,toolSequence,farmToolRecords,farms
 defer func(){toolToken=oldToken;toolLedger=oldLedger;toolSequence=oldSequence;farmToolRecords=oldRecords;farms=oldFarms}()
 toolToken=nil;toolLedger=nil;toolSequence=0;farmToolRecords=farmToolTable{};farms=farmTable{}
 func(cur realm){initTools(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 craft:=&farm{profession:"Craftsman",parts:1,energy:100,satiety:100,hydration:100}
 *stock(craft,"plank")=1;*stock(craft,"ironIngot")=1
 ranch:=&farm{profession:"Rancher",coins:20};farms.set(a,craft);farms.set(b,ranch)
 if startCraft(craft,0,"manureShovel",100)!=""||finishFarmTool(a,0,160)!=""||stock(craft,"manureShovel")!=nil||tradeItem("manureShovel"){t.Fatal("Ranch NFT only")}
 if useFarmTool(craft,"manureShovel"){t.Fatal("craftsman cannot use ranch tool")}
 nonce,e:=listTool(a,1,10,60,200);if e!=""||buyListedTool(b,1,nonce,10,201)!=""{t.Fatal("market")}
 if !useFarmTool(ranch,"manureShovel")||ToolDurability("1")!=49||ToolOwnerOf("1")!=b{t.Fatal("durable ranch equipment")}
 if !strings.Contains(RanchEquipmentState(b),"manureShovel")||strings.Contains(FarmEquipmentState(b),"manureShovel"){t.Fatal("role portfolio")}
}

func TestV01WorkshopPaidRepair(cur realm,t *testing.T){
 oldToken,oldLedger,oldSequence,oldRecords,oldFarms:=toolToken,toolLedger,toolSequence,farmToolRecords,farms
 defer func(){toolToken=oldToken;toolLedger=oldLedger;toolSequence=oldSequence;farmToolRecords=oldRecords;farms=oldFarms}()
 toolToken=nil;toolLedger=nil;toolSequence=0;farmToolRecords=farmToolTable{};farms=farmTable{}
 func(cur realm){initTools(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 maker:=&farm{profession:"Craftsman",parts:3,energy:100,satiety:100,hydration:100}
 owner:=&farm{profession:"Farmer",coins:30}
 *stock(maker,"plank")=1;*stock(maker,"ironIngot")=1
 farms.set(a,maker);farms.set(b,owner)
 if startCraft(maker,0,"hoe",100)!=""||finishFarmTool(a,0,160)!=""||moveTool(a,b,1)!=""{t.Fatal("setup")}
 r:=farmToolRecords.get(1);r.uses=45
 if setWorkshopRepairPrice(maker,101)==""||setWorkshopRepairPrice(maker,7)!=""||setWorkshopRepairPrice(owner,7)==""{t.Fatal("repair service pricing")}
 if repairToolWithCraftsman(b,a,1,6,0,45)==""||repairToolWithCraftsman(b,a,1,7,0,44)==""||owner.coins!=30||maker.parts!=2{t.Fatal("stale quote")}
 if repairToolWithCraftsman(b,a,1,7,0,45)!=""||r.uses!=50||r.repairNonce!=1||owner.coins!=23||maker.coins!=7||maker.parts!=1||toolOwner(1)!=b||ToolTotalSupply()!=1{t.Fatal("atomic repair")}
 r.uses=45
 if repairToolWithCraftsman(b,a,1,7,0,45)==""||repairToolWithCraftsman(a,a,1,7,1,45)==""{t.Fatal("replay or self payment")}
 nonce,e:=listTool(b,1,10,60,200);if e!=""||repairToolWithCraftsman(b,a,1,7,1,45)==""||closeToolListing(b,1,nonce,201,false)!=""{t.Fatal("listed tool repair")}
 if owner.cashFlows[1].playerPurchases!=7||maker.cashFlows[4].playerSales!=7{t.Fatal("repair accounting")}
 if setWorkshopRepairPrice(maker,0)!=""||repairToolWithCraftsman(b,a,1,7,1,45)==""{t.Fatal("service closed")}
}
