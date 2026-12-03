package world_full
import "testing"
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
 if transferNFT(c,a,b,id)==""||approveNFT(b,c,id)==""{t.Fatal("unauthorized transfer/approval")}
 if approveNFT(a,c,id)!=""||GetApproved("1")!=c||OwnerAssets(a)!="v1|1"{t.Fatal("owner approval")}
 if approveNFT(a,address(""),id)!=""||GetApproved("1")!=address("")||approveNFT(a,c,id)!=""{t.Fatal("explicit revoke and reapprove")}
 if feedHen(a,id,100)!=""||transferNFT(c,a,b,id)==""||OwnerOf("1")!=a||BalanceOf(a)!=1||fa.ownedHens!=1{t.Fatal("busy lock cannot be bypassed by approval")}
 if collectHen(a,id,160)!=""{t.Fatal("collect")}
 fb.ownedHens=maxHens
 if transferNFT(c,a,b,id)==""||OwnerOf("1")!=a||fa.ownedHens!=1{t.Fatal("recipient cap")}
 fb.ownedHens=0
 if transferNFT(c,a,b,id)!=""||OwnerOf("1")!=b||GetApproved("1")!=address("")||BalanceOf(a)!=0||BalanceOf(b)!=1||fa.ownedHens!=0||fb.ownedHens!=1||TotalSupply()!=1{t.Fatal("approved transfer and clear")}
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
