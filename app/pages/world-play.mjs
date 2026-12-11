import {renderProductiveAsset} from "../market/asset-catalog.mjs";
import {createWorldReader} from "../chain/world-reader.mjs";
import {WORLD_FULL_REALM,createRpc} from "../chain/gno-rpc.mjs";
import {createWorldWallet} from "../chain/world-wallet.mjs";
import {orderAction,barterAction,fullGoods,fullSupplies} from "../chain/economy-contract.mjs";
const full=new URLSearchParams(location.search).get("realm")==="full";
const api=full?createWorldWallet({realm:WORLD_FULL_REALM}):createWorldWallet(),el=id=>document.getElementById(id),set=(id,v)=>{el(id).textContent=String(v);};
if(full){document.querySelector("header .pill").textContent="World Full · Onyx testnet";document.querySelector("h1").textContent="World Full tools";for(const a of document.querySelectorAll("a[href='./play.html?mode=world']"))a.href="./play.html?mode=world-full";for(const a of document.querySelectorAll("a[href='./village.html?realm=legacy']"))a.hidden=true;el("assets-section").hidden=true;el("full-market-links").hidden=false;}
const barterReader=full?createWorldReader(createRpc(),WORLD_FULL_REALM):null;
let scope=null,data=null,busy=false,barters=null;
if(full){
 el("barter-section").hidden=false;
 for(const [id,values] of [["item",fullGoods],["supply",fullSupplies],["sell-item",fullGoods],["barter-give",fullGoods],["barter-want",fullGoods]]){
  const select=el(id);select.replaceChildren(...values.map(v=>{const o=document.createElement("option");o.value=v;o.textContent=v;return o;}));
 }
 el("barter-want").value="eggs";
}
function marketInventory(){return {...data?.inventory,...(full?data?.business?.stock:{})};}
function renderBarter(locked,now){
 if(!full)return;
 const inventory=marketInventory();el("barter-count").textContent=barters?barters.count+" offers · "+barters.rows.length+" shown":"Barter data unavailable; refresh";
 const root=el("barter-list");root.replaceChildren();
 for(const row of barters?.rows??[]){const card=document.createElement("article");card.className="order-card";const title=document.createElement("strong"),detail=document.createElement("p");title.textContent="#"+row.id+" · "+row.giveQty+" "+row.give+" for "+row.wantQty+" "+row.want;detail.textContent=row.status+" · "+row.maker+" · Expires "+new Date(row.deadline*1000).toLocaleString();card.append(title,detail);const action=barterAction(row,inventory,scope.account,now);if(action){const b=document.createElement("button");b.textContent=({AcceptBarter:"Accept exchange",CancelBarter:"Cancel & return goods",ExpireBarter:"Expire & return goods"})[action];b.disabled=locked;b.onclick=()=>submit(action,[row.id]);card.append(b);}root.append(card);}
 el("barter-latest").disabled=locked||!scope;el("barter-older").disabled=locked||!barters?.next;el("barter-create").disabled=locked||!inventory.claimed;
}
const recovery=()=>scope?api.recovery(scope):null;
const all=()=>[...document.querySelectorAll("#features button")];
function render(){
 const unresolved=recovery();
 el("connect").disabled=!api.available||busy||!!unresolved;
 el("refresh").disabled=!scope||busy||!!unresolved;
 el("receipt").disabled=busy||unresolved?.state!=="hash";
 el("unknown-recovery").hidden=unresolved?.state!=="request";
 el("reviewed").disabled=busy;
 const show=!!data&&!unresolved,wasHidden=el("features").hidden;
 el("features").hidden=!show;
 if(show&&wasHidden&&["#trade-section","#orders-section","#ranks-section","#needs-section","#assets-section"].includes(location.hash))requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({block:"start"}));
 if(!data)return;
 const inv=data.inventory,locked=busy||!!unresolved;
 set("role",inv.claimed?(inv.role||"Choose your profession"):"Claim a World farm first");
 el("inventory").replaceChildren();
 if(inv.claimed)for(const [k,v] of Object.entries(inv))if(!["role","claimed"].includes(k)){const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=k;dd.textContent=v;el("inventory").append(dt,dd);}
 for(const b of all())b.disabled=locked||!inv.claimed;
 for(const b of document.querySelectorAll("[data-command]"))b.disabled=locked||(b.dataset.command==="Claim"?inv.claimed:!inv.claimed||(b.dataset.command==="SelectProfession"&&!!inv.role)||(b.dataset.command==="BuySeed"&&inv.coins<4));
 const slot=Number(el("slot").value),p=data.production?.[slot],now=Math.floor(Date.now()/1000);
 set("production",p?"Corn: "+(p.ready?(p.ready<=now?"ready":"growing"):"empty")+" · Animals: "+(p.animalReady?(p.animalReady<=now?"ready":"feeding"):"idle"):"No production state");
 for(const b of document.querySelectorAll("[data-slot]")){
  const a=b.dataset.slot,isCrop=["PlantCorn","FertilizeCorn","HarvestCorn"].includes(a);
  const limit=inv.role===(isCrop?"Farmer":"Rancher")?3:1;
  const eligible=p&&(a==="PlantCorn"?!p.ready&&inv.cornSeeds>0:a==="FertilizeCorn"?p.ready>now&&!p.fertilized&&inv.fertilizer>0:a==="HarvestCorn"?p.ready>0&&p.ready<=now:a==="Feed"?!p.animalReady&&inv.corn>0:p.animalReady>0&&p.animalReady<=now);
  b.disabled=locked||!inv.claimed||slot>=limit||!eligible;
 }
 set("order-count",data.count+" total orders · "+data.orders.length+" shown · read height "+data.height);
 el("orders").replaceChildren();
 for(const o of data.orders){
  const card=document.createElement("article");card.className="order-card";
  const title=document.createElement("strong");title.textContent="#"+o.id+" · "+o.quantity+" "+o.item+" · "+o.reward+" Coin";
  const detail=document.createElement("p");detail.textContent=o.status+" · Deadline "+new Date(o.deadline*1000).toLocaleString()+" · Buyer "+o.buyer+(o.seller?" · Seller "+o.seller:"");
  card.append(title,detail);
  const a=orderAction(o,marketInventory(),scope.account,now);
  if(a){const b=document.createElement("button");b.textContent=({AcceptOrder:"Accept",CancelOrder:"Cancel & refund",DeliverOrder:"Deliver",ExpireOrder:"Expire & refund"})[a];b.disabled=locked;b.onclick=()=>submit(a,[o.id]);card.append(b);}
  if(full&&inv.claimed&&o.status==="ACCEPTED"&&o.seller===scope.account&&now<o.deadline){const b=document.createElement("button");b.textContent="Release acceptance";b.disabled=locked;b.onclick=()=>submit("ReleaseAcceptance",[o.id]);card.append(b);}
  el("orders").append(card);
 }
 renderWorld(inv,locked,now);renderBarter(locked,now);
 el("latest").disabled=locked;el("older").disabled=locked||!data.nextBefore;
}
async function task(fn){
 if(busy)return;busy=true;render();
 try{await fn();}catch(e){set("status",e.message);}
 finally{busy=false;render();}
}
async function load(before,assetBefore){data=null;barters=null;data=await api.read(scope,before,assetBefore);if(full){try{barters=await barterReader.barters();}catch(e){set("barter-count",e.message);}}}
function submit(action,args){return task(async()=>{
 if(!scope||!data||recovery())throw Error("Refresh chain state first");
 set("status","Approve in Adena. No local balances will change.");
 try{const r=await api.submit(scope,{action,args});data=null;set("hash",r.hash);set("status","Pending. Check transaction before sending another.");}
 catch(e){const rec=recovery();if(rec){data=null;if(rec.state==="hash")set("hash",rec.hash);set("status","Wallet request unresolved. Review Adena history before continuing.");}else throw e;}
});}
el("connect").onclick=()=>task(async()=>{scope=null;data=null;scope=await api.connect();set("account",scope.account);const rec=recovery();if(rec){if(rec.state==="hash")set("hash",rec.hash);set("status","Recovered an unresolved wallet request. Check it before sending another.");return}await load();set("status",full?"Onyx World Full state loaded.":"Onyx World state loaded.");});
el("refresh").onclick=()=>task(async()=>{if(recovery())return;await load();set("status","Refreshed.");});
el("receipt").onclick=()=>task(async()=>{const rec=recovery();if(rec?.state!=="hash")return;const r=await api.receipt(scope,rec.hash);if(r.status==="pending"){set("status","Still pending.");return}set("status","Recovered/submitted hash: "+r.status+" · block "+r.height+". Refreshing authoritative state.");await load();});
el("reviewed").onclick=()=>task(async()=>{if(!el("review-confirm").checked)throw Error("Confirm that you reviewed Adena history and there is no unresolved transaction.");api.acknowledgeUnknown(scope);await load();set("status","Wallet history reviewed; fresh chain state loaded. No transaction resent.");});
for(const b of document.querySelectorAll("[data-command]"))b.onclick=()=>submit(b.dataset.command,b.dataset.role?[b.dataset.role]:[]);
for(const b of document.querySelectorAll("[data-slot]"))b.onclick=()=>submit(b.dataset.slot,[Number(el("slot").value)]);
el("slot").onchange=render;
el("buy").onclick=()=>submit("BuySupply",[el("supply").value,Number(el("trade-quantity").value)]);
el("sell").onclick=()=>submit("SellProduce",[el("sell-item").value,Number(el("trade-quantity").value)]);
el("create-order").onsubmit=e=>{e.preventDefault();void submit("CreateOrder",[el("item").value,Number(el("quantity").value),Number(el("reward").value),Number(el("ttl").value)]);};
if(full){el("barter-form").onsubmit=e=>{e.preventDefault();void submit("CreateBarter",[el("barter-give").value,el("barter-want").value,Number(el("barter-give-qty").value),Number(el("barter-want-qty").value),Number(el("barter-ttl").value)]);};el("barter-latest").onclick=()=>task(async()=>{barters=await barterReader.barters();});el("barter-older").onclick=()=>task(async()=>{if(barters?.next)barters=await barterReader.barters(barters.next);});}
el("latest").onclick=()=>task(()=>load());el("older").onclick=()=>task(()=>load(data?.nextBefore));
window.addEventListener("beforeunload",e=>{if(busy||recovery()){e.preventDefault();e.returnValue="";}});
if(api.available)set("status","Connect Adena to read the verified World realm.");

function renderWorld(inv,locked,now){
 const ready=data.snapshot?.plots[Number(el("wheat-plot").value)];
 set("wheat-state",!ready?"Claim World farm first":ready.ready===0?"Empty":ready.ready<=now?"Ready to harvest":"Growing until "+new Date(ready.ready*1000).toLocaleString());
 for(const b of document.querySelectorAll("[data-wheat]")){
  const action=b.dataset.wheat;
  b.disabled=locked||!inv.claimed||!ready||!(action==="Plant"?ready.ready===0&&inv.seeds>0:action==="Water"?ready.ready>now&&!ready.watered:ready.ready>0&&ready.ready<=now);
 }
 const needs=el("needs");needs.replaceChildren();
 if(data.needs)for(const [k,v] of Object.entries(data.needs)){const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=k;dd.textContent=v+"/100";needs.append(dt,dd);}
 for(const b of document.querySelectorAll("[data-recover]"))b.disabled=locked||!inv.claimed||(b.dataset.recover==="egg"&&!inv.eggs)||(b.dataset.recover==="milk"&&!inv.milk);
 const ranks=el("world-ranks");ranks.replaceChildren();
 for(const board of data.leaderboards){
  const h=document.createElement("h3");h.textContent=board.category+" · week "+board.week;ranks.append(h);
  if(!board.rows.length){const p=document.createElement("p");p.textContent="No ranked activity";ranks.append(p);}
  for(const [i,row] of board.rows.entries()){const p=document.createElement("p");p.textContent="#"+(i+1)+" · "+row.points+" points · "+row.owner;ranks.append(p);}
 }
 const assets=el("world-assets");assets.replaceChildren();
 for(const a of data.assets.filter(a=>a.kind==="hen"))renderProductiveAsset(assets,a,{account:scope.account});
 el("older-assets").disabled=locked||!data.nextAsset;
 el("buy-hen").disabled=locked||!inv.claimed||inv.coins<12;
 const selected=data.assets.find(a=>a.kind==="hen"&&a.id===Number(el("asset-id").value)&&a.owner===scope.account);
 el("feed-hen").disabled=locked||!selected||!!selected.ready||!inv.corn;
 el("collect-hen").disabled=locked||!selected||!selected.ready||selected.ready>now;
 el("transfer-hen").disabled=locked||!selected||!!selected.ready;
}
el("wheat-plot").onchange=render;el("asset-id").oninput=render;
for(const b of document.querySelectorAll("[data-wheat]"))b.onclick=()=>submit(b.dataset.wheat,[Number(el("wheat-plot").value)]);
for(const b of document.querySelectorAll("[data-recover]"))b.onclick=()=>submit("Recover",[b.dataset.recover]);
el("buy-hen").onclick=()=>submit("BuyHen",[]);
el("feed-hen").onclick=()=>submit("FeedHen",[Number(el("asset-id").value)]);
el("collect-hen").onclick=()=>submit("CollectHen",[Number(el("asset-id").value)]);
el("transfer-hen").onclick=()=>{if(confirm("Transfer this productive asset to the entered address?"))void submit("TransferAsset",[Number(el("asset-id").value),el("recipient").value.trim()]);};
el("older-assets").onclick=()=>task(()=>load(undefined,data?.nextAsset));

render();
