package world_full

import "testing"

func TestV01WorkshopMaterials(t *testing.T){
 f:=&farm{profession:"Craftsman",wood:5,energy:100,satiety:100,hydration:100}
 *stock(f,"ironOre")=2;*stock(f,"fiber")=2;*stock(f,"leather")=1
 if businessBatchPreflight(f,"Craftsman","start","plank",3,100)!=""||businessBatchPreflight(f,"Craftsman","start","plank",7,100)==""{t.Fatal("aggregate input checks")}
 if startCraft(f,0,"plank",100)!=""||startCraft(f,1,"ironIngot",100)!=""||startCraft(f,2,"cloth",100)!=""{t.Fatal("material jobs")}
 if f.wood!=2||*stock(f,"ironOre")!=0||*stock(f,"fiber")!=0{t.Fatal("input conservation")}
 if finishCraft(f,0,144)==""||finishCraft(f,0,145)!=""||finishCraft(f,0,146)==""||*stock(f,"plank")!=1{t.Fatal("timed output and replay")}
 if finishCraft(f,1,200)!=""||finishCraft(f,2,200)!=""||*stock(f,"ironIngot")!=1||*stock(f,"cloth")!=1{t.Fatal("processed stock")}
 if startCraft(f,0,"leatherStrap",300)!=""||finishCraft(f,0,400)!=""||*stock(f,"leatherStrap")!=1||*stock(f,"leather")!=0{t.Fatal("leather processing")}
 if !tradeItem("ironIngot")||npcPrice("ironIngot",false)!=0||commodityRole("ironIngot")!=4{t.Fatal("market policy")}
 farmer:=&farm{profession:"Farmer",wood:3}
 if startCraft(farmer,0,"plank",100)==""||farmer.wood!=3{t.Fatal("licensed processing")}
 full:=&farm{profession:"Craftsman",wood:48}
 full.craftJobs[0]=craftJob{ready:100,item:"plank"}
 if finishCraft(full,0,100)==""||full.craftJobs[0].ready!=100{t.Fatal("warehouse preserves pending job")}
}

func TestV01WorkshopEquipmentRecipes(t *testing.T){
 for _,kind:=range farmToolKinds{
  r:=workshopRecipeFor(kind)
  if r.seconds<=0||r.inputs[0]==""||r.inputs[1]==""||r.inputs[2]!="parts"||recipeFor(kind).duration!=r.seconds||tradeItem(kind)||stock(&farm{},kind)!=nil{t.Fatal("invalid NFT recipe",kind)}
  f:=&farm{profession:"Craftsman",energy:100,satiety:100,hydration:100,wood:20,parts:10}
  if startCraft(f,0,kind,100)==""||f.wood!=20||f.parts!=10{t.Fatal("raw inputs bypassed",kind)}
  for i:=0;i<len(r.inputs);i++{*stock(f,r.inputs[i])=r.amounts[i]}
  if businessBatchPreflight(f,"Craftsman","start",kind,3,100)==""{t.Fatal("duplicate NFT batch",kind)}
  if startCraft(f,0,kind,100)!=""{t.Fatal("processed inputs",kind)}
  for i:=0;i<len(r.inputs);i++{if *stock(f,r.inputs[i])!=0{t.Fatal("material conservation",kind)}}
  if finishCraft(f,0,1000)==""||f.craftJobs[0].item!=kind{t.Fatal("NFT only settlement",kind)}
  for i:=0;i<len(r.inputs);i++{*stock(f,r.inputs[i])=r.amounts[i]}
  if startCraft(f,1,kind,100)==""{t.Fatal("duplicate NFT job",kind)}
 }
}

func TestV01WorkshopInstallations(t *testing.T){
 maker:=&farm{profession:"Craftsman",parts:1,energy:100,satiety:100,hydration:100}
 *stock(maker,"plank")=4;*stock(maker,"ironIngot")=1;*stock(maker,"stone")=2;*stock(maker,"cloth")=1
 if startCraft(maker,0,"henTrough",100)!=""||startCraft(maker,1,"cafeTable",100)!=""||finishCraft(maker,0,200)!=""||finishCraft(maker,1,200)!=""{t.Fatal("infrastructure production")}
 if *stock(maker,"henTrough")!=1||*stock(maker,"cafeTable")!=1||!tradeItem("henTrough")||!tradeItem("cafeTable"){t.Fatal("canonical inventory")}
 if changeWorkshopInstallation(maker,"henTrough",true,200)==""{t.Fatal("wrong profession")}
 ranch:=&farm{profession:"Rancher"};*stock(ranch,"henTrough")=1;*stock(ranch,"water")=18
 if changeWorkshopInstallation(ranch,"henTrough",true,200)!=""||livestockTroughCapacity(ranch,0)!=18||livestockTroughCapacity(ranch,1)!=12||changeWorkshopInstallation(ranch,"henTrough",true,200)==""{t.Fatal("trough install")}
 if refillLivestockWater(ranch,"hen",18)!=""||changeWorkshopInstallation(ranch,"henTrough",false,200)==""{t.Fatal("water conservation")}
 ranch.ranchWater[0]=12
 if changeWorkshopInstallation(ranch,"henTrough",false,200)!=""||*stock(ranch,"henTrough")!=1||livestockTroughCapacity(ranch,0)!=12{t.Fatal("trough removal")}
 chef:=&farm{profession:"Chef"};*stock(chef,"cafeTable")=1
 if cafeSeatCapacity(chef)!=6||changeWorkshopInstallation(chef,"cafeTable",true,200)!=""||cafeSeatCapacity(chef)!=8{t.Fatal("table capacity")}
 chef.cafe.seats[6]=cafeSeat{until:300}
 if changeWorkshopInstallation(chef,"cafeTable",false,200)==""||changeWorkshopInstallation(chef,"cafeTable",false,300)!=""||cafeSeatCapacity(chef)!=6||*stock(chef,"cafeTable")!=1{t.Fatal("occupied table removal")}
}

func TestV01WorkshopCustomOrders(t *testing.T){
 oldFarms,oldOrders,oldOrderCount,oldMetrics:=farms,orders,orderCount,marketMetricsByItem
 defer func(){farms=oldFarms;orders=oldOrders;orderCount=oldOrderCount;marketMetricsByItem=oldMetrics}()
 farms=farmTable{};orders=orderTable{};orderCount=0;marketMetricsByItem=make(map[string]*marketMetrics)
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 buyer:=&farm{profession:"Rancher",coins:20};maker:=&farm{profession:"Craftsman"}
 farms.set(a,buyer);farms.set(b,maker)
 for _,item:=range []string{"hoe","stone","wheat"}{if _,e:=createWorkshopOrder(a,item,1,10,60,100);e==""{t.Fatal("invalid order",item)}}
 if _,e:=createWorkshopOrder(a,"henTrough",4,10,60,100);e==""{t.Fatal("quantity limit")}
 id,e:=createWorkshopOrder(a,"henTrough",1,10,60,100)
 if e!=""||buyer.coins!=10||buyer.locked!=10||buyer.orderReserved!=1||!orders.get(id).workshop{t.Fatal("shared escrow")}
 maker.profession="Farmer";if acceptOrder(b,id,101)==""{t.Fatal("wrong profession")}
 maker.profession="Craftsman";if acceptOrder(b,id,101)!=""||maker.acceptedOrders!=1{t.Fatal("accept")}
 if expireOrder(id,159)==""||expireOrder(id,160)!=""||buyer.coins!=20||buyer.locked!=0||buyer.orderReserved!=0||maker.acceptedOrders!=0||expireOrder(id,161)==""{t.Fatal("expiry refund")}
 id,e=createWorkshopOrder(a,"cafeTable",1,5,60,200);if e!=""||cancelOrder(a,id,201)!=""||buyer.coins!=20{t.Fatal("cancel refund")}
}
