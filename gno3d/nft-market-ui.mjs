import {WORLD_FULL_NFT_LIVE} from "./chain/nft-portfolio.mjs";
import {createNftMarket} from "./chain/nft-market.mjs";
import {ASSET_CATALOG} from "./asset-catalog.mjs";
const el=id=>document.getElementById("market-"+id),status=el("status"),list=el("list"),market=createNftMarket({enabled:WORLD_FULL_NFT_LIVE&&new URLSearchParams(location.search).get("realm")==="full"});
if(market.available)status.textContent="World Full marketplace · connect Adena to trade; public wallet verification pending." ;
let scope=null,next=0,pending=false,running=false,displayGeneration=0;
const setStatus=value=>status.textContent=value;
const controls=["collection","load","connect","next","action","id","price","ttl","submit","receipt","review"];
function sync(){
 const record=scope?market.recovery(scope):null;pending=!!record;
 for(const name of controls)el(name).disabled=!market.available||running||(name==="next"?!next:name==="receipt"?record?.state!=="hash":name==="review"?record?.state!=="request":["submit","action","id","price","ttl"].includes(name)?!scope||pending:name==="connect"?!!scope:false);
 for(const b of list.querySelectorAll("button"))b.disabled=!market.available||running||!scope||pending||b.dataset.owner===scope.account;
}
async function run(fn){if(running||!market.available)return;running=true;try{sync();await fn();}catch(e){setStatus(String(e.message??e));}finally{running=false;try{sync();}catch(e){setStatus(String(e.message??e));}}}
async function load(start){
 const collection=el("collection").value;const generation=++displayGeneration;
 list.replaceChildren();next=0;
 const page=await market.page(collection,start);if(generation!==displayGeneration)return;
 next=page.next;setStatus(page.rows.length?"Open listings · confirm latest quote in Adena":next?"No listings in this ID range. Continue to next page.":"No further listings.");
 for(const row of page.rows){
  const artKind=row.collection==="Asset"?row.kind:row.collection==="Property"?row.kind==="land"?"land":"facility":row.collection.toLowerCase();
  const art=ASSET_CATALOG.find(x=>x.kind===artKind);const card=document.createElement("article"),img=document.createElement("img"),body=document.createElement("div"),title=document.createElement("strong"),details=document.createElement("p"),buy=document.createElement("button");
  card.className="productive-card";img.src=art.image;img.alt=art.name;img.width=80;img.height=80;title.textContent=art.name+" #"+row.id+(row.uses?" · "+row.uses+"/10":"");details.textContent=row.owner+" · expires "+new Date(row.deadline*1000).toLocaleString();buy.textContent="Buy · "+row.price+" Coin";buy.dataset.owner=row.owner;
  buy.addEventListener("click",()=>run(async()=>{if(!scope||pending)return;const receipt=await market.submit(scope,{action:"BuyListed"+row.collection,args:[row.id,row.nonce,row.price],expectedOwner:row.owner});setStatus("Pending transaction: "+receipt.hash);}));
  body.append(title,details,buy);card.append(img,body);list.append(card);
 }
}
el("load").addEventListener("click",()=>run(()=>load(1)));
el("next").addEventListener("click",()=>run(()=>load(next)));
el("collection").addEventListener("change",()=>run(()=>load(1)));
el("connect").addEventListener("click",()=>run(async()=>{scope=await market.connect();setStatus("Connected "+scope.account+". Check pending transactions before signing.");}));
el("manage").addEventListener("submit",e=>{e.preventDefault();run(async()=>{if(!scope||pending)return;const op=el("action").value,c=el("collection").value,args=[el("id").value,el("price").value];if(op==="List")args.push(el("ttl").value);const r=await market.submit(scope,{action:op+c+(op==="List"?"":"Listing"),args});setStatus("Pending transaction: "+r.hash);});});
el("receipt").addEventListener("click",()=>run(async()=>{const record=market.recovery(scope);const r=await market.receipt(scope,record.hash);setStatus(r.status+(r.height?" at block "+r.height:""));if(r.status!=="pending"){list.replaceChildren();next=0;}}));
el("review").addEventListener("click",()=>run(async()=>{if(confirm("Check Adena transaction history first. Only clear this local recovery record if you have confirmed the request was not sent.")){market.acknowledgeUnknown(scope);setStatus("Recovery record cleared; refresh chain state.");}}));
sync();
