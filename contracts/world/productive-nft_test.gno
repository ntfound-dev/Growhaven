package world_full
import ("testing";"encoding/base64";"strings")
func TestProductiveNFTLedgerAndApprovals(cur realm,t *testing.T){
 oldToken,oldLedger:=productiveToken,productiveLedger
 oldFarms,oldHens,oldCount,oldTotal,oldIssued,oldSpent:=farms,hens,henCount,total,issuedCoin,spentCoin
 defer func(){productiveToken=oldToken;productiveLedger=oldLedger;farms=oldFarms;hens=oldHens;henCount=oldCount;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent}()
 productiveToken=nil;productiveLedger=nil
 func(cur realm){initProductive(cur)}(cross(cur))
 farms=make(map[address]*farm);hens=make(map[int]*hen);henCount=0;total=0;issuedCoin=0;spentCoin=0
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v")
 b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 c:=address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
 claimFarm(a);claimFarm(b);claimFarm(c)
 fa,fb:=farms[a],farms[b];fa.corn=1
 id,err:=buyHen(a);if err!=""||id!=1||OwnerOf("1")!=a||TotalSupply()!=1||BalanceOf(a)!=1{t.Fatal("single ledger mint")}
 metadata:=TokenMetadataJSON("1");uri:=TokenURI("1")
 if !Exists("1")||Exists("2")||!strings.Contains(metadata,`"name":"Growhaven Hen #1"`)||!strings.Contains(metadata,`"value":60`)||uri!="data:application/json;base64,"+base64.StdEncoding.EncodeToString([]byte(metadata)){t.Fatal("hen metadata")}
 if transferNFT(c,a,b,id)==""||approveNFT(b,c,id)==""{t.Fatal("unauthorized transfer/approval")}
 if approveNFT(a,c,id)!=""||GetApproved("1")!=c||OwnerAssets(a)!="v1|1"{t.Fatal("owner approval")}
 if approveNFT(a,address(""),id)!=""||GetApproved("1")!=address("")||approveNFT(a,c,id)!=""{t.Fatal("explicit revoke and reapprove")}
 if feedHen(a,id,100)!=""||transferNFT(c,a,b,id)==""||OwnerOf("1")!=a||BalanceOf(a)!=1||fa.ownedHens!=1{t.Fatal("busy lock cannot be bypassed by approval")}
 if collectHen(a,id,160)!=""{t.Fatal("collect")}
 fb.ownedHens=maxHens
 if transferNFT(c,a,b,id)==""||OwnerOf("1")!=a||fa.ownedHens!=1{t.Fatal("recipient cap")}
 fb.ownedHens=0
 if transferNFT(c,a,b,id)!=""||OwnerOf("1")!=b||GetApproved("1")!=address("")||BalanceOf(a)!=0||BalanceOf(b)!=1||fa.ownedHens!=0||fb.ownedHens!=1||TotalSupply()!=1{t.Fatal("approved transfer and clear")}
 if TokenURI("1")!=uri||TokenMetadataJSON("1")!=metadata{t.Fatal("metadata changed on production or transfer")}
 if transferNFT(c,b,a,id)==""||OwnerAssets(a)!="v1"||OwnerAssets(b)!="v1|1"{t.Fatal("old approval reused or owner index stale")}
 if approveAllNFT(b,c,true)!=""||!IsApprovedForAll(b,c)||transferNFT(c,b,a,id)!=""||OwnerOf("1")!=a{t.Fatal("operator transfer")}
 if approveAllNFT(b,c,false)!=""||IsApprovedForAll(b,c){t.Fatal("operator revoke")}
 if mintProductive(a,id)==""||TotalSupply()!=1||OwnerAssets(a)!="v1|1"||OwnerAssets(b)!="v1"||ApprovedOperators(b)!="v1"{t.Fatal("duplicate mint or stale index")}
}

func TestProductiveAssetListings(cur realm,t *testing.T){
 oldToken,oldLedger:=productiveToken,productiveLedger
 oldFarms,oldHens,oldCount,oldTotal,oldIssued,oldSpent:=farms,hens,henCount,total,issuedCoin,spentCoin
 defer func(){productiveToken=oldToken;productiveLedger=oldLedger;farms=oldFarms;hens=oldHens;henCount=oldCount;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent}()
 productiveToken=nil;productiveLedger=nil
 func(cur realm){initProductive(cur)}(cross(cur))
 farms=make(map[address]*farm);hens=make(map[int]*hen);henCount=0;total=0;issuedCoin=0;spentCoin=0
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec");c:=address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
 claimFarm(a);claimFarm(b);claimFarm(c);fa,fb:=farms[a],farms[b];fa.corn=2
 id,e:=buyHen(a);if e!=""{t.Fatal("mint")}
 if _,e:=listAsset(b,id,5,60,100);e==""{t.Fatal("foreign listing")}
 if feedHen(a,id,100)!=""{t.Fatal("feed")}
 if _,e:=listAsset(a,id,5,60,101);e==""{t.Fatal("busy listing")}
 if collectHen(a,id,160)!=""{t.Fatal("collect")}
 nonce,e:=listAsset(a,id,5,60,200)
 if e!=""||nonce!=1||approveNFT(a,c,id)!=""||approveAllNFT(a,c,true)!=""{t.Fatal("list and approvals")}
 if ID()!=CollectionID()||AssetPortfolio(a)!="v1|1,hen,0,1,5,260"||assetMarketPage(1,1,201)!="v1|0|1,hen,"+string(a)+",1,5,260"||assetMarketPage(1,1,260)!="v1|0"||assetMarketPage(1,26,201)!="invalid"{t.Fatal("market read state")}
 if feedHen(a,id,201)==""||transferNFT(a,a,b,id)==""||transferNFT(c,a,b,id)==""||closeAssetListing(c,id,nonce,201,false)==""{t.Fatal("listed asset lock")}
 if buyListedAsset(a,id,nonce,5,201)==""||buyListedAsset(b,id,nonce,6,201)==""||buyListedAsset(b,id,nonce,5,260)==""{t.Fatal("self, stale price, expiry")}
 if closeAssetListing(c,id,nonce,259,true)==""||closeAssetListing(c,id,nonce,260,true)!=""{t.Fatal("expiry boundary")}
 next,e:=listAsset(a,id,6,60,300)
 if e!=""||next!=2||buyListedAsset(b,id,nonce,6,301)==""{t.Fatal("stale listing nonce")}
 fb.ownedHens=maxHens
 if buyListedAsset(b,id,next,6,301)==""||fa.coins!=8||fb.coins!=20||OwnerOf("1")!=a||hens[id].listingPrice!=6{t.Fatal("capacity rollback")}
 fb.ownedHens=0
 if buyListedAsset(b,id,next,6,301)!=""||buyListedAsset(b,id,next,6,302)==""||OwnerOf("1")!=b||GetApproved("1")!=address("")||fa.coins!=14||fb.coins!=14||TotalSupply()!=1||OwnerAssets(a)!="v1"||OwnerAssets(b)!="v1|1"{t.Fatal("atomic sale")}
 if AssetPortfolio(a)!="v1"||AssetPortfolio(b)!="v1|1,hen,0,2,0,0"||assetMarketPage(1,1,302)!="v1|0"||AssetTerms("hen")!="v1|12|3|1|60|eggs,2"{t.Fatal("settled market read")}
 if fa.cashFlows[2].playerSales!=6||fb.cashFlows[2].playerPurchases!=6||int64(fa.coins+fb.coins+farms[c].coins)!=issuedCoin-spentCoin{t.Fatal("coin conservation")}
 next,e=listAsset(b,id,7,60,400)
 if e!=""||closeAssetListing(b,id,next,401,false)!=""||closeAssetListing(b,id,next,402,false)==""||transferNFT(b,b,a,id)!=""{t.Fatal("cancel releases lock")}
}

func TestSharedRanchCapacity(cur realm,t *testing.T){
 oldToken,oldLedger:=productiveToken,productiveLedger
 oldFarms,oldHens,oldCount,oldTotal,oldIssued,oldSpent:=farms,hens,henCount,total,issuedCoin,spentCoin
 oldBoard,oldWeek:=board,boardWeek
 defer func(){productiveToken=oldToken;productiveLedger=oldLedger;farms=oldFarms;hens=oldHens;henCount=oldCount;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent;board=oldBoard;boardWeek=oldWeek}()
 productiveToken=nil;productiveLedger=nil
 func(cur realm){initProductive(cur)}(cross(cur))
 farms=make(map[address]*farm);hens=make(map[int]*hen);henCount=0;total=0;issuedCoin=0;spentCoin=0;board=[3][10]rank{};boardWeek=-1
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");claimFarm(a)
 f:=farms[a];f.coins=200;f.corn=12;f.profession="Farmer"
 hid,e:=buyHen(a);if e!=""{t.Fatal("hen")};cid,e:=buyCow(a);if e!=""{t.Fatal("cow")}
 if !Exists("2")||!strings.Contains(TokenMetadataJSON("2"),`"name":"Growhaven Cow #2"`)||!strings.Contains(TokenMetadataJSON("2"),`"value":120`)||AssetImageURI("1")==AssetImageURI("2")||TokenURI("1")==TokenURI("2"){t.Fatal("cow metadata")}
 if feedHen(a,hid,100)!=""||ranchActive(f)!=1||feedCow(a,cid,100)==""||feed(f,0,100)==""||f.corn!=11{t.Fatal("basic capacity shared")}
 if collectHen(a,hid,160)!=""||feed(f,0,161)!=""||feedHen(a,hid,162)==""||ranchActive(f)!=1{t.Fatal("generic slot shares capacity")}
 if collect(f,0,221)!=""||secondBusiness(f,"Rancher",230)!=""{t.Fatal("secondary business")}
 start:=f.coins
 if feedHen(a,hid,240)!=""||feedCow(a,cid,241)!=""||feed(f,0,242)!=""||ranchActive(f)!=3||f.coins!=start-4{t.Fatal("secondary fee and capacity")}
 if feed(f,1,243)==""||f.coins!=start-4||closeSecondBusiness(f,230+roleCooldown)==""{t.Fatal("overcapacity and busy license")}
 if collectHen(a,hid,400)!=""||collectCow(a,cid,400)!=""||collect(f,0,400)!=""||ranchActive(f)!=0||closeSecondBusiness(f,230+roleCooldown)!=""{t.Fatal("collect before closing")}
 if RanchCapacity(a)!="v1|0|1|1|1"{t.Fatal("capacity query")}
}


func TestProductiveAssetBatches(cur realm,t *testing.T){
 oldToken,oldLedger:=productiveToken,productiveLedger
 oldFarms,oldHens,oldCount,oldTotal,oldIssued,oldSpent:=farms,hens,henCount,total,issuedCoin,spentCoin
 oldBoard,oldWeek:=board,boardWeek
 defer func(){productiveToken=oldToken;productiveLedger=oldLedger;farms=oldFarms;hens=oldHens;henCount=oldCount;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent;board=oldBoard;boardWeek=oldWeek}()
 productiveToken=nil;productiveLedger=nil
 func(cur realm){initProductive(cur)}(cross(cur))
 farms=make(map[address]*farm);hens=make(map[int]*hen);henCount=0;total=0;issuedCoin=0;spentCoin=0;board=[3][10]rank{};boardWeek=-1
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec")
 claimFarm(a);claimFarm(b);f:=farms[a];f.coins=200;f.corn=5;f.profession="Farmer";f.secondary="Rancher"
 h,e:=buyHen(a);if e!=""{t.Fatal("hen")};c,e:=buyCow(a);if e!=""{t.Fatal("cow")}
 foreign,e:=buyHen(b);if e!=""{t.Fatal("foreign hen")}
 for _,ids:=range [][3]int{{h,h,0},{h,0,c},{h,foreign,0},{0,0,0}}{if applyProductiveBatch(a,ids,true,100)==""{t.Fatal("invalid asset batch")}}
 if f.corn!=5||ranchActive(f)!=0{t.Fatal("invalid batch changed feed")}
 nonce,e:=listAsset(a,c,5,60,100);if e!=""||applyProductiveBatch(a,[3]int{h,c,0},true,101)==""||f.corn!=5{t.Fatal("listing lock")}
 if closeAssetListing(a,c,nonce,102,false)!=""{t.Fatal("unlist")}
 before:=f.coins
 if applyProductiveBatch(a,[3]int{h,c,0},true,103)!=""||f.coins!=before-2||f.corn!=2||ranchActive(f)!=2{t.Fatal("mixed feed and fee")}
 if applyBusinessBatch(a,"Rancher","start","",3,104)==""||f.corn!=2{t.Fatal("shared capacity")}
 if applyProductiveBatch(a,[3]int{h,c,0},false,164)==""||f.eggs!=0{t.Fatal("mixed maturity")}
 if applyProductiveBatch(a,[3]int{h,c,0},false,240)!=""||f.eggs!=2||f.milk!=2||f.fertilizer!=1||ranchActive(f)!=0{t.Fatal("mixed collection")}
 if applyProductiveBatch(a,[3]int{h,c,0},false,241)==""||OwnerOf("1")!=a||TotalSupply()!=3{t.Fatal("replay or ownership")}
}

func TestUniqueEquippedTools(cur realm,t *testing.T){
 oldToken,oldLedger,oldSequence:=toolToken,toolLedger,toolSequence
 oldFarms,oldTotal,oldIssued,oldSpent,oldIndex:=farms,total,issuedCoin,spentCoin,farmIndex
 defer func(){toolToken=oldToken;toolLedger=oldLedger;toolSequence=oldSequence;farms=oldFarms;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent;farmIndex=oldIndex}()
 toolToken=nil;toolLedger=nil;toolSequence=0;farms=make(map[address]*farm);farmIndex=make(map[int]address);total=0;issuedCoin=0;spentCoin=0
 func(cur realm){initTools(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec");c:=address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
 claimFarm(a);claimFarm(b);claimFarm(c);fa,fb:=farms[a],farms[b];fa.tools=2;fa.parts=1
 if equipUniqueTool(a)!=""||fa.tools!=1||ToolTotalSupply()!=1||ToolOwnerOf("1")!=a||ToolDurability("1")!=10||EquippedTool(a)!="v1|1|10|10"{t.Fatal("unique activation")}
 uri:=ToolTokenURI("1")
 if equipUniqueTool(a)==""||equipUniqueTool(b)==""||moveTool(c,b,1)==""||moveTool(a,a,1)==""{t.Fatal("mint or transfer authorization")}
 fa.plots[0].ready=100
 if moveTool(a,b,1)==""{t.Fatal("busy transfer")}
 fa.plots[0].ready=0
 for i:=0;i<5;i++{if workDuration(fa,45)!=35{t.Fatal("efficiency")}}
 if ToolDurability("1")!=5||repairTool(fa)!=""||fa.parts!=0||ToolDurability("1")!=10{t.Fatal("repair preserves identity")}
 if moveTool(a,b,1)!=""||EquippedTool(a)!="none"||EquippedTool(b)!="v1|1|10|10"||ToolOwnerOf("1")!=b||ToolTokenURI("1")!=uri||ToolTotalSupply()!=1{t.Fatal("transfer preserves charges and metadata")}
 if equipUniqueTool(a)!=""||ToolOwnerOf("2")!=a||moveTool(b,a,1)==""{t.Fatal("recipient capacity")}
 for i:=0;i<10;i++{workDuration(fb,45)}
 if ToolExists("1")||ToolTotalSupply()!=1||EquippedTool(b)!="none"||ToolExists("3"){t.Fatal("zero durability burn")}
 fb.tools=1
 if equipUniqueTool(b)!=""||!ToolExists("3")||ToolExists("1")||ToolTotalSupply()!=2{t.Fatal("monotonic tool identity")}
}

func TestToolMarketplace(cur realm,t *testing.T){
 oldToken,oldLedger,oldSequence:=toolToken,toolLedger,toolSequence
 oldFarms,oldTotal,oldIssued,oldSpent,oldIndex:=farms,total,issuedCoin,spentCoin,farmIndex
 defer func(){toolToken=oldToken;toolLedger=oldLedger;toolSequence=oldSequence;farms=oldFarms;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent;farmIndex=oldIndex}()
 toolToken=nil;toolLedger=nil;toolSequence=0;farms=make(map[address]*farm);farmIndex=make(map[int]address);total=0;issuedCoin=0;spentCoin=0
 func(cur realm){initTools(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec");c:=address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
 claimFarm(a);claimFarm(b);claimFarm(c);fa,fb:=farms[a],farms[b];fa.tools=1;fa.parts=1
 if equipUniqueTool(a)!=""{t.Fatal("equip")}
 for i:=0;i<5;i++{workDuration(fa,45)}
 uri:=ToolTokenURI("1")
 if _,e:=listTool(b,1,5,60,100);e==""{t.Fatal("foreign listing")}
 fa.plots[0].ready=100
 if _,e:=listTool(a,1,5,60,100);e==""{t.Fatal("busy listing")}
 fa.plots[0].ready=0
 nonce,e:=listTool(a,1,5,60,100)
 if e!=""||nonce!=1||ToolListing("1")!="v1|"+string(a)+"|5|1|5|160"||toolMarketPage(1,1,101)!="v1|0|1,"+string(a)+",5,1,5,160"{t.Fatal("listing state")}
 if workDuration(fa,45)!=45||ToolDurability("1")!=5||repairTool(fa)==""||fa.parts!=1||moveTool(a,b,1)==""{t.Fatal("listed tool lock")}
 if closeToolListing(c,1,nonce,101,false)==""||closeToolListing(c,1,nonce,159,true)==""||buyListedTool(a,1,nonce,5,101)==""||buyListedTool(b,1,nonce,6,101)==""||buyListedTool(b,1,nonce,5,160)==""{t.Fatal("authorization quote expiry")}
 if toolMarketPage(1,1,160)!="v1|0"||workDuration(fa,45)!=45||closeToolListing(c,1,nonce,160,true)!=""{t.Fatal("explicit expiry")}
 next,e:=listTool(a,1,6,60,200)
 if e!=""||next!=2||buyListedTool(b,1,nonce,6,201)==""{t.Fatal("stale nonce")}
 fb.tools=1;if equipUniqueTool(b)!=""||buyListedTool(b,1,next,6,201)==""||fa.coins!=20||fb.coins!=20||ToolOwnerOf("1")!=a{t.Fatal("recipient slot rollback")}
 for i:=0;i<10;i++{workDuration(fb,45)}
 if buyListedTool(b,1,next,6,201)!=""||buyListedTool(b,1,next,6,202)==""||ToolOwnerOf("1")!=b||ToolDurability("1")!=5||ToolTokenURI("1")!=uri||fa.coins!=26||fb.coins!=14||ToolTotalSupply()!=1{t.Fatal("atomic sale")}
 if fa.cashFlows[4].playerSales!=6||fb.cashFlows[4].playerPurchases!=6||int64(fa.coins+fb.coins+farms[c].coins)!=issuedCoin-spentCoin{t.Fatal("coin conservation")}
 third,e:=listTool(b,1,7,60,300)
 if e!=""||third!=3||closeToolListing(b,1,third,301,false)!=""||moveTool(b,a,1)!=""{t.Fatal("nonce follows token")}
 fourth,e:=listTool(a,1,8,60,400)
 if e!=""||fourth!=4||buyListedTool(c,1,third,8,401)==""||closeToolListing(a,1,fourth,402,false)!=""{t.Fatal("relisting after transfer")}
 if toolMarketPage(1,26,402)!="invalid"||toolMarketPage(1,1,402)!="v1|2"||toolMarketPage(2,1,402)!="v1|0"{t.Fatal("bounded sparse page")}
}

func TestExpansionPropertyNFTs(cur realm,t *testing.T){
 oldToken,oldLedger,oldSequence,oldKinds:=propertyToken,propertyLedger,propertySequence,propertyKinds
 oldFarms,oldTotal,oldIssued,oldSpent,oldIndex:=farms,total,issuedCoin,spentCoin,farmIndex
 defer func(){propertyToken=oldToken;propertyLedger=oldLedger;propertySequence=oldSequence;propertyKinds=oldKinds;farms=oldFarms;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent;farmIndex=oldIndex}()
 propertyToken=nil;propertyLedger=nil;propertySequence=0;propertyKinds=make(map[int]string);farms=make(map[address]*farm);farmIndex=make(map[int]address);total=0;issuedCoin=0;spentCoin=0
 func(cur realm){initProperty(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec");c:=address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
 claimFarm(a);claimFarm(b);claimFarm(c);fa,fb:=farms[a],farms[b];fa.coins=300;issueCoin(280)
 if buyProperty(b,"land")==""||buyProperty(a,"vehicle")==""||buyProperty(a,"Chef")==""||PropertyTotalSupply()!=0{t.Fatal("funds, role or class guard")}
 if buyProperty(a,"land")!=""||buyProperty(a,"land")!=""||landSize(fa)!=8||fa.coins!=180||PropertyTotalSupply()!=2||PropertyPortfolio(a)!="v1|1,land,6|2,land,7"{t.Fatal("land rights")}
 uri:=PropertyTokenURI("2")
 if moveProperty(a,b,1)==""||moveProperty(c,b,2)==""||moveProperty(a,a,2)==""{t.Fatal("tail and owner guard")}
 fa.plots[7].ready=100
 if moveProperty(a,b,2)==""{t.Fatal("occupied plot")}
 fa.plots[7].ready=0
 if moveProperty(a,b,2)!=""||landSize(fa)!=7||landSize(fb)!=7||PropertyOwnerOf("2")!=b||PropertyTokenURI("2")!=uri||PropertyState("2")!="v1|2|land|"+string(b)+"|6|true"{t.Fatal("transfer capacity and metadata")}
 if moveProperty(a,b,1)!=""||landSize(fa)!=6||landSize(fb)!=8||moveProperty(a,b,1)==""||PropertyTotalSupply()!=2{t.Fatal("base protected")}
 fa.profession="Chef";fb.profession="Farmer"
 if buyProperty(a,"Chef")!=""||facility(fa,"Chef")!=4||PropertyOwnerOf("3")!=a||moveProperty(a,b,3)==""{t.Fatal("facility license guard")}
 fb.profession="Chef";fa.chefJobs[3]=100
 if moveProperty(a,b,3)==""{t.Fatal("busy facility")}
 fa.chefJobs[3]=0
 if moveProperty(a,b,3)!=""||facility(fa,"Chef")!=3||facility(fb,"Chef")!=4||PropertyOwnerOf("3")!=b||PropertyTotalSupply()!=3{t.Fatal("facility transfer")}
 fb.profession="Farmer"
 if facility(fb,"Chef")!=1||PropertyState("3")!="v1|3|Chef|"+string(b)+"|3|false"||moveProperty(b,a,3)==""{t.Fatal("inactive investment")}
 fb.profession="Chef"
 if facility(fb,"Chef")!=4||PropertyPortfolio(b)!="v1|2,land,6|1,land,7|3,Chef,3"||int64(fa.coins+fb.coins+farms[c].coins)!=issuedCoin-spentCoin{t.Fatal("capacity and coin conservation")}
}

func TestPropertyMarketplace(cur realm,t *testing.T){
 oldToken,oldLedger,oldSequence,oldKinds,oldListings:=propertyToken,propertyLedger,propertySequence,propertyKinds,propertyListings
 oldFarms,oldTotal,oldIssued,oldSpent,oldIndex:=farms,total,issuedCoin,spentCoin,farmIndex
 defer func(){propertyToken=oldToken;propertyLedger=oldLedger;propertySequence=oldSequence;propertyKinds=oldKinds;propertyListings=oldListings;farms=oldFarms;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent;farmIndex=oldIndex}()
 propertyToken=nil;propertyLedger=nil;propertySequence=0;propertyKinds=make(map[int]string);propertyListings=make(map[int]propertyListing)
 farms=make(map[address]*farm);farmIndex=make(map[int]address);total=0;issuedCoin=0;spentCoin=0
 func(cur realm){initProperty(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec");c:=address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
 claimFarm(a);claimFarm(b);claimFarm(c);fa,fb:=farms[a],farms[b];fa.coins=300;issueCoin(280)
 if buyProperty(a,"land")!=""||buyProperty(a,"land")!=""{t.Fatal("land purchase")}
 if _,e:=listProperty(a,1,5,60,100);e==""{t.Fatal("non-tail listing")}
 if _,e:=listProperty(b,2,5,60,100);e==""{t.Fatal("foreign listing")}
 fa.plots[7].ready=101
 if _,e:=listProperty(a,2,5,60,100);e==""{t.Fatal("active plot")}
 fa.plots[7].ready=0
 n,e:=listProperty(a,2,5,60,100)
 if e!=""||n!=1||!propertyLandLocked(fa,7)||propertyLandLocked(fa,6)||wheatBatch(fa,"plant",1<<7,101)==""||buyProperty(a,"land")==""||moveProperty(a,b,2)==""{t.Fatal("reserved tail")}
 if PropertyListing("2")!="v1|land|"+string(a)+"|1|5|160"||propertyMarketPage(1,2,101)!="v1|0|2,land,"+string(a)+",1,5,160"||PropertyState("2")!="v1|2|land|"+string(a)+"|7|false"{t.Fatal("listing read")}
 if buyListedProperty(b,2,n,6,101)==""||buyListedProperty(a,2,n,5,101)==""||buyListedProperty(b,2,n,5,160)==""||closePropertyListing(c,2,n,159,true)==""||closePropertyListing(c,2,n,101,false)==""{t.Fatal("quote, owner, expiry")}
 if !propertyLandLocked(fa,7)||propertyMarketPage(1,2,160)!="v1|0"||closePropertyListing(c,2,n,160,true)!=""||propertyLandLocked(fa,7){t.Fatal("explicit expiry")}
 n,e=listProperty(a,2,6,60,200)
 if e!=""||n!=2||buyListedProperty(b,2,1,6,201)==""||buyListedProperty(b,2,n,6,201)!=""||buyListedProperty(b,2,n,6,202)==""{t.Fatal("atomic purchase")}
 if landSize(fa)!=7||landSize(fb)!=7||PropertyOwnerOf("2")!=b||fa.coins!=186||fb.coins!=14||PropertyTotalSupply()!=2{t.Fatal("capacity and payment")}
 n,e=listProperty(b,2,7,60,300)
 if e!=""||n!=3||closePropertyListing(b,2,n,301,false)!=""{t.Fatal("nonce follows ownership")}
 fa.profession="Chef";fb.profession="Chef"
 if buyProperty(a,"Chef")!=""||facility(fa,"Chef")!=4{t.Fatal("facility purchase")}
 n,e=listProperty(a,3,8,60,400)
 if e!=""||facility(fa,"Chef")!=3||propertyCapacity(fa,"Chef")!=4||upgradeFacility(fa,"Chef")==""||buyProperty(a,"Chef")==""{t.Fatal("reserved production capacity")}
 if changeRole(fa,"Farmer",roleCooldown+500)==""||fa.profession!="Chef"{t.Fatal("listed facility profession lock")}
 fa.chefJobs[0]=450
 if buyListedProperty(b,3,n,8,401)==""||PropertyOwnerOf("3")!=a{t.Fatal("busy settlement")}
 fa.chefJobs[0]=0
 if buyListedProperty(b,3,n,8,402)!=""||facility(fa,"Chef")!=3||facility(fb,"Chef")!=4||PropertyOwnerOf("3")!=b||PropertyTotalSupply()!=3{t.Fatal("facility sale")}
 if fa.cashFlows[1].playerSales!=6||fb.cashFlows[1].playerPurchases!=6||fa.cashFlows[3].playerSales!=8||fb.cashFlows[3].playerPurchases!=8||int64(fa.coins+fb.coins+farms[c].coins)!=issuedCoin-spentCoin{t.Fatal("coin conservation")}
}

func TestVehicleNFTAndMarket(cur realm,t *testing.T){
 oldToken,oldLedger,oldSequence:=vehicleToken,vehicleLedger,vehicleSequence
 oldFarms,oldTotal,oldIssued,oldSpent,oldIndex:=farms,total,issuedCoin,spentCoin,farmIndex
 defer func(){vehicleToken=oldToken;vehicleLedger=oldLedger;vehicleSequence=oldSequence;farms=oldFarms;total=oldTotal;issuedCoin=oldIssued;spentCoin=oldSpent;farmIndex=oldIndex}()
 vehicleToken=nil;vehicleLedger=nil;vehicleSequence=0;farms=make(map[address]*farm);farmIndex=make(map[int]address);total=0;issuedCoin=0;spentCoin=0
 func(cur realm){initVehicles(cur)}(cross(cur))
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");b:=address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec");c:=address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
 claimFarm(a);claimFarm(b);claimFarm(c);fa,fb:=farms[a],farms[b]
 fa.wood=8;fa.parts=3
 if craftVehicle(a,100)==""||fa.wood!=8||VehicleTotalSupply()!=0{t.Fatal("craft preflight")}
 fa.parts=5
 if craftVehicle(a,100)!=""||fa.wood!=0||fa.parts!=1||VehicleOwnerOf("1")!=a||VehicleTotalSupply()!=1||craftVehicle(a,100)==""{t.Fatal("craft and ownership")}
 uri:=VehicleTokenURI("1")
 fa.equippedToolUses=10
 if gatherWood(fa,100)!=""||fa.woodReady!=150||fa.vehicleUses!=9||fa.equippedToolUses!=10||gatherWood(fa,101)==""||fa.vehicleUses!=9{t.Fatal("logistics cooldown and no stacking")}
 if _,e:=listVehicle(a,1,6,60,101);e==""{t.Fatal("active trip listing")}
 if moveVehicle(a,b,1,101,false)==""||repairVehicle(a,150)==""{t.Fatal("transfer and repair guards")}
 for i:=0;i<4;i++{if gatherWood(fa,int64(150+i*50))!=""{t.Fatal("wood trip")}}
 if fa.vehicleUses!=5||repairVehicle(a,350)!=""||fa.vehicleUses!=10||fa.parts!=0{t.Fatal("repair identity")}
 n,e:=listVehicle(a,1,6,60,350)
 if e!=""||n!=1||vehicleMarketPage(1,1,351)!="v1|0|1,"+string(a)+",10,1,6,410"{t.Fatal("listing")}
 if moveVehicle(a,b,1,351,false)==""||buyListedVehicle(b,1,n,7,351)==""||buyListedVehicle(a,1,n,6,351)==""||closeVehicleListing(c,1,n,409,true)==""{t.Fatal("listing guard")}
 if closeVehicleListing(c,1,n,410,true)!=""||buyListedVehicle(b,1,n,6,410)==""{t.Fatal("expiry")}
 n,e=listVehicle(a,1,7,60,420)
 if e!=""||n!=2||buyListedVehicle(b,1,1,7,421)==""||buyListedVehicle(b,1,n,7,421)!=""||VehicleOwnerOf("1")!=b||fb.vehicleUses!=10||VehicleTokenURI("1")!=uri||fa.coins!=27||fb.coins!=13{t.Fatal("atomic purchase")}
 if buyListedVehicle(b,1,n,7,422)==""||int64(fa.coins+fb.coins+farms[c].coins)!=issuedCoin-spentCoin{t.Fatal("replay and coin conservation")}
 n,e=listVehicle(b,1,8,60,430)
 if e!=""||n!=3||closeVehicleListing(b,1,n,431,false)!=""{t.Fatal("nonce follows owner")}
 for i:=0;i<10;i++{if gatherWood(fb,int64(440+i*50))!=""{t.Fatal("consume charge")}}
 if VehicleExists("1")||VehicleTotalSupply()!=0||VehicleState(b)!="none"{t.Fatal("burn on exhaustion")}
}
func TestCosmeticEntitlementSelection(t *testing.T){
 old:=farms;defer func(){farms=old}();farms=make(map[address]*farm)
 a:=address("g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v");f:=&farm{coins:20,energy:100,satiety:100,hydration:100};farms[a]=f
 if CosmeticState(a)!="v1|default|default"||selectCosmetic(a,"harvest_badge")==""||selectCosmetic(a,"unknown")==""{t.Fatal("entitlement guard")}
 f.achievements|=1
 if selectCosmetic(a,"harvest_badge")!=""||CosmeticState(a)!="v1|harvest_badge|default|harvest_badge"||f.coins!=20||f.energy!=100||selectCosmetic(a,"default")!=""{t.Fatal("cosmetic selection only")}
}
