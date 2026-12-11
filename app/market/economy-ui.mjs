import {createEconomyAdapter} from "../chain/economy.mjs";
import {orderAction} from "../chain/economy-contract.mjs";
const api=createEconomyAdapter(),el=id=>document.getElementById(id),set=(id,v)=>{el(id).textContent=String(v);};
let scope=null,data=null,busy=false;
const recovery=()=>scope?api.recovery(scope):null;
const all=()=>[...document.querySelectorAll("#features button")];
function render(){
 const unresolved=recovery();
 el("connect").disabled=!api.available||busy||!!unresolved;
 el("refresh").disabled=!scope||busy||!!unresolved;
 el("receipt").disabled=busy||unresolved?.state!=="hash";
 el("unknown-recovery").hidden=unresolved?.state!=="request";
 el("reviewed").disabled=busy;
 el("features").hidden=!data||!!unresolved;
 if(!data)return;
 const inv=data.inventory,locked=busy||!!unresolved;
 set("role",inv.claimed?(inv.role||"Choose your profession"):"Claim a V2 farm first");
 el("inventory").replaceChildren();
 if(inv.claimed)for(const [k,v] of Object.entries(inv))if(!["role","claimed"].includes(k)){const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=k;dd.textContent=v;el("inventory").append(dt,dd);}
 for(const b of all())b.disabled=locked||!inv.claimed;
 for(const b of document.querySelectorAll("[data-command]"))b.disabled=locked||(b.dataset.command==="Claim"?inv.claimed:!inv.claimed||!!inv.role);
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
  const a=orderAction(o,inv,scope.account,now);
  if(a){const b=document.createElement("button");b.textContent=({AcceptOrder:"Accept",CancelOrder:"Cancel & refund",DeliverOrder:"Deliver",ExpireOrder:"Expire & refund"})[a];b.disabled=locked;b.onclick=()=>submit(a,[o.id]);card.append(b);}
  el("orders").append(card);
 }
 el("latest").disabled=locked;el("older").disabled=locked||!data.nextBefore;
}
async function task(fn){
 if(busy)return;busy=true;render();
 try{await fn();}catch(e){set("status",e.message);}
 finally{busy=false;render();}
}
async function load(before){data=null;data=await api.read(scope,before);}
function submit(action,args){return task(async()=>{
 if(!scope||!data||recovery())throw Error("Refresh chain state first");
 set("status","Approve in Adena. No local balances will change.");
 try{const r=await api.submit(scope,{action,args});data=null;set("hash",r.hash);set("status","Pending. Check transaction before sending another.");}
 catch(e){const rec=recovery();if(rec){data=null;if(rec.state==="hash")set("hash",rec.hash);set("status","Wallet request unresolved. Review Adena history before continuing.");}else throw e;}
});}
el("connect").onclick=()=>task(async()=>{scope=null;data=null;scope=await api.connect();set("account",scope.account);const rec=recovery();if(rec){if(rec.state==="hash")set("hash",rec.hash);set("status","Recovered an unresolved wallet request. Check it before sending another.");return}await load();set("status","Onyx economy state loaded.");});
el("refresh").onclick=()=>task(async()=>{if(recovery())return;await load();set("status","Refreshed.");});
el("receipt").onclick=()=>task(async()=>{const rec=recovery();if(rec?.state!=="hash")return;const r=await api.receipt(scope,rec.hash);if(r.status==="pending"){set("status","Still pending.");return}set("status","Recovered/submitted hash: "+r.status+" · block "+r.height+". Refreshing authoritative state.");await load();});
el("reviewed").onclick=()=>task(async()=>{if(!el("review-confirm").checked)throw Error("Confirm that you reviewed Adena history and there is no unresolved transaction.");api.acknowledgeUnknown(scope);await load();set("status","Wallet history reviewed; fresh chain state loaded. No transaction resent.");});
for(const b of document.querySelectorAll("[data-command]"))b.onclick=()=>submit(b.dataset.command,b.dataset.role?[b.dataset.role]:[]);
for(const b of document.querySelectorAll("[data-slot]"))b.onclick=()=>submit(b.dataset.slot,[Number(el("slot").value)]);
el("slot").onchange=render;
el("buy").onclick=()=>submit("BuySupply",[el("supply").value,Number(el("trade-quantity").value)]);
el("sell").onclick=()=>submit("SellProduce",[el("sell-item").value,Number(el("trade-quantity").value)]);
el("create-order").onsubmit=e=>{e.preventDefault();void submit("CreateOrder",[el("item").value,Number(el("quantity").value),Number(el("reward").value),Number(el("ttl").value)]);};
el("latest").onclick=()=>task(()=>load());el("older").onclick=()=>task(()=>load(data?.nextBefore));
window.addEventListener("beforeunload",e=>{if(busy||recovery()){e.preventDefault();e.returnValue="";}});
if(api.available)set("status","Connect Adena to read the verified economy realm.");
render();
