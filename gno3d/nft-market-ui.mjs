import {WORLD_FULL_NFT_LIVE,readNftPortfolio} from "./chain/nft-portfolio.mjs";
import {createNftMarket} from "./chain/nft-market.mjs";
import {ASSET_CATALOG} from "./asset-catalog.mjs";
const $=id=>document.getElementById(id),market=createNftMarket({enabled:WORLD_FULL_NFT_LIVE&&new URLSearchParams(location.search).get("realm")==="full"});
const list=$("market-list"),owned=$("portfolio-list"),dialog=$("listing-dialog");
let land=null;let scope=null,collection=new URLSearchParams(location.search).get("collection")==="Property"?"Property":"Asset",next=0,running=false,selected=null,view="market",timer=null,publicAccount=null,rows=[],inventory=[];
const map={GH_ASSET:"Asset",GH_PROPERTY:"Property",GH_TOOL:"Tool",GH_VEHICLE:"Vehicle"};
const node=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;};
const button=(label,fn,disabled=false)=>{const b=node("button","",label);b.type="button";b.disabled=disabled;b.onclick=fn;return b;};
const message=text=>$("market-status").textContent=text;
function record(){return scope?market.recovery(scope):null;}
function canWrite(){return market.available&&!!scope&&!running&&!record();}
function artFor(c,kind){return ASSET_CATALOG.find(x=>x.kind===(c==="Asset"?kind:c==="Property"?kind==="land"?"land":"facility":c.toLowerCase()));}
function card(c,item){
 const art=artFor(c,item.kind);if(!art)throw Error("Unknown asset artwork");
 const root=node("article","collection-card"),img=node("img","collection-art"),body=node("div","collection-card-body");
 img.src=art.image;img.alt="";img.width=160;img.height=160;img.loading="lazy";
 body.append(node("strong","collection-name",art.name),node("small","collection-meta",(item.kind&&c==="Property"&&item.kind!=="land"?item.kind+" · ":"")+"#"+item.id+(item.uses?" · "+item.uses+"/10 durability":"")));root.append(img,body);return {root,body};
}
function empty(root,title,detail){const box=node("div","collection-empty");box.append(node("strong","",title),node("p","",detail));root.append(box);}
function renderMarket(){
 list.replaceChildren();
 if(collection==="Property"){
  const offer=node("article","land-offer"),img=node("img","");img.src="./assets/nft/land.svg";img.alt="";
  const body=node("div","land-offer-copy");body.append(node("small","","NEW PROPERTY"),node("strong","","Farmland"),node("p","","Unlock one field · GH_PROPERTY NFT"));
  if(land){body.append(node("strong","collection-price",land.cost+" Coin"),node("p","",land.owned+" / "+land.max+" fields · "+land.coins+" Coin available"));if(!land.enabled)body.append(node("p","",land.owned>=land.max?"Land limit reached":"Need "+land.missing+" more Coin"));}
  else body.append(node("p","",scope?"Refresh to check land availability.":"Connect to check your land allowance."));
  body.append(button("Buy land",()=>{if(!canWrite()||!land?.enabled)return;const offer=land;if(confirm("Unlock one field for "+offer.cost+" Coin?"))void run(()=>write({action:"ExpandLand",args:[],expectedCost:offer.cost,expectedOwned:offer.owned}));},!canWrite()||!land?.enabled));
  offer.append(img,body);list.append(offer);
 }
 if(!rows.length){empty(list,"No listings on this page",next?"Explore more listings using the button below.":"Come back when another player lists an asset.");return;}
 for(const row of rows){const {root,body}=card(row.collection,row),mine=row.owner===scope?.account,expired=row.deadline<=Math.floor(Date.now()/1000);
 body.append(node("span","collection-price","◈ "+row.price+" Coin"),node("small","collection-meta",(mine?"Your listing":"Player "+row.owner.slice(-6))+" · "+(expired?"Expired":new Date(row.deadline*1000).toLocaleString())));
 const action=expired?"Expire":mine?"Cancel":"BuyListed";
 body.append(button(expired?"Close expired offer":mine?"Cancel listing":"Buy for "+row.price+" Coin",()=>run(async()=>{if(!scope||record())return;
 if(!confirm(expired?"Close this expired listing?":mine?"Remove this listing?":"Buy this asset for "+row.price+" Coin?"))return;
 await write({action:action+row.collection+(action==="BuyListed"?"":"Listing"),args:action==="BuyListed"?[row.id,row.nonce,row.price]:[row.id,row.nonce],...(action==="BuyListed"?{expectedOwner:row.owner}:{})});
 }),!canWrite()));
 list.append(root);}
}
function renderOwned(){
 owned.replaceChildren();if(!inventory.length){empty(owned,"Your collection is empty","Animals, tools and expansions you acquire appear here.");return;}
 const mine=publicAccount===scope?.account;
 for(const item of inventory){const c=map[item.collection],{root,body}=card(c,item);
 body.append(node("small","collection-meta",item.listingUnknown?"Listing status unavailable":item.price?"Listed · "+item.price+" Coin":"Owned"));
 if(mine&&!item.listingUnknown){const expired=item.price&&item.deadline<=Math.floor(Date.now()/1000);
 body.append(button(item.price?(expired?"Close expired offer":"Cancel listing"):"List for sale",()=>{if(!canWrite())return;if(item.price){if(confirm("Remove this listing?"))void run(()=>write({action:(expired?"Expire":"Cancel")+c+"Listing",args:[item.id,item.nonce]}));}else openListing(item,c);},!canWrite()));}
 owned.append(root);}
}
function sync(){
 const p=record(),ready=market.available;
 $("collection-enter").hidden=ready;
 $("market-connect").hidden=!!scope;
 $("market-connect").disabled=!ready||running;
 $("market-load").disabled=!ready||running;
 $("market-next").hidden=!next;
 $("market-next").disabled=!ready||running||!next;
 $("market-receipt").hidden=p?.state!=="hash";$("market-receipt").disabled=running||p?.state!=="hash";
 $("market-review").hidden=p?.state!=="request";$("market-review").disabled=running||p?.state!=="request";
 $("portfolio-read").disabled=!ready||running||!scope;
 $("portfolio-address").disabled=!ready||running;$("portfolio-lookup").disabled=!ready||running;
 $("listing-submit").disabled=!canWrite();
 for(const b of $("market-categories").querySelectorAll("button")){b.disabled=!ready||running;b.setAttribute("aria-pressed",String(b.dataset.marketCollection===collection));}
 renderMarket();if(publicAccount)renderOwned();
}
async function run(fn){if(running||!market.available)return;running=true;try{sync();await fn();}catch(e){console.warn("Marketplace:",e);message(record()?"Check your last action before trading again.":"Could not finish. Check your wallet or refresh.");}finally{running=false;sync();schedule();}}
async function load(start=1){land=null;if(collection==="Property"&&scope){try{land=await market.landOffer(scope);}catch{/* No purchase on unavailable data. */}}const page=await market.page(collection,start);rows=page.rows;next=page.next;message(scope?"Connected · Choose an asset to trade.":"Browse freely. Connect your wallet to trade.");}
async function portfolio(account){
 $("portfolio-status").textContent="Loading collection…";
 const result=await readNftPortfolio(account);publicAccount=account;
 inventory=await Promise.all(result.assets.map(async item=>{try{const l=await market.listing(map[item.collection],item.id);return l?.owner===account?{...item,...l,collection:item.collection}:{...item,listingUnknown:true};}catch{return {...item,listingUnknown:true};}}));
 $("portfolio-status").textContent=result.claimed?(account===scope?.account?"Your owned assets":"Public collection"):"No farm claimed yet.";
}
function openListing(item,c){selected={item,c};$("listing-preview").replaceChildren(card(c,item).root);$("listing-status").textContent="";$("listing-price").value="10";dialog.showModal();}
async function settle(){
 const p=record();if(p?.state!=="hash")return;
 const result=await market.receipt(scope,p.hash);
 if(result.status==="pending"){message("Saving your trade…");return;}
 message(result.status==="confirmed"?"Trade complete!":"Trade could not be completed.");
 try{await load();if(publicAccount===scope.account||view==="owned")await portfolio(scope.account);}catch{message("Trade checked. Refresh your collection.");}
}
function schedule(){clearTimeout(timer);if(record()?.state==="hash"&&!document.hidden)timer=setTimeout(()=>void run(settle),2200);}
async function write(command){
 message("Confirm in Adena…");const r=await market.submit(scope,command);message("Saving your trade…");
 if(r.hash)await settle();
}
function switchView(name){view=name;for(const b of document.querySelectorAll("[data-collection-view]"))b.setAttribute("aria-pressed",String(b.dataset.collectionView===name));for(const p of document.querySelectorAll("[data-collection-page]"))p.hidden=p.dataset.collectionPage!==name;if(name==="owned"&&scope)void run(()=>portfolio(scope.account));}
for(const b of document.querySelectorAll("[data-collection-view]"))b.onclick=()=>switchView(b.dataset.collectionView);
for(const b of $("market-categories").querySelectorAll("button"))b.onclick=()=>run(async()=>{collection=b.dataset.marketCollection;rows=[];next=0;await load();});
$("market-load").onclick=()=>run(()=>load());$("market-next").onclick=()=>run(()=>load(next));
$("market-connect").onclick=()=>run(async()=>{scope=await market.connect();publicAccount=null;inventory=[];message("Connected.");if(view==="owned")await portfolio(scope.account);else await load();});
$("portfolio-read").onclick=()=>run(()=>portfolio(scope.account));
$("portfolio-form").onsubmit=e=>{e.preventDefault();void run(async()=>{await portfolio($("portfolio-address").value.trim());view="owned";for(const b of document.querySelectorAll("[data-collection-view]"))b.setAttribute("aria-pressed",String(b.dataset.collectionView==="owned"));for(const p of document.querySelectorAll("[data-collection-page]"))p.hidden=p.dataset.collectionPage!=="owned";});};
$("listing-close").onclick=()=>dialog.close();
$("listing-form").onsubmit=e=>{e.preventDefault();if(!selected||!canWrite())return;const {item,c}=selected,price=Number($("listing-price").value),ttl=Number($("listing-duration").value);dialog.close();void run(()=>write({action:"List"+c,args:[item.id,price,ttl]}));};
$("market-receipt").onclick=()=>run(settle);
$("market-review").onclick=()=>run(async()=>{if(confirm("Open Adena and check your activity first. Continue only if no approval or transaction is pending.")){market.acknowledgeUnknown(scope);message("Ready to trade.");}});
document.addEventListener("visibilitychange",schedule);
window.addEventListener("beforeunload",e=>{if(running&&record()||record()){e.preventDefault();e.returnValue="";}});
sync();if(market.available)void run(async()=>{try{scope=await market.resume();}catch{/* Browsing requires no wallet. */}await load();if(record())message("Checking your last trade.");});
