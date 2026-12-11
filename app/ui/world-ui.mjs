import {renderProductiveAsset} from "../market/asset-catalog.mjs";
import {createWorldReader} from "../chain/world-reader.mjs";
import {categories} from "../chain/world-contract.mjs";
const api=createWorldReader(),el=id=>document.getElementById(id),set=(id,value)=>{el(id).textContent=String(value);};
let profileBusy=false,villageBusy=false,village=null,orderBefore,assetBefore;
function fields(id,entries){
 const node=el(id);node.replaceChildren();
 for(const [key,value] of entries){const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=key;dd.textContent=String(value);node.append(dt,dd);}
}
function entry(parent,title,detail){
 const row=document.createElement("article"),head=document.createElement("strong"),p=document.createElement("p");row.className="order-card";head.textContent=title;p.textContent=detail;row.append(head,p);parent.append(row);
}
function time(n){return n?new Date(n*1000).toLocaleString():"Idle";}
el("profile-form").onsubmit=async e=>{
 e.preventDefault();if(profileBusy)return;profileBusy=true;el("read-profile").disabled=true;el("profile").hidden=true;
 set("profile-status","Reading Onyx World…");
 try{
  const p=await api.profile(el("owner").value.trim());
  if(!p.inventory.claimed){set("profile-status","This address has not claimed a World farm. No balance inferred.");return;}
  const i=p.inventory;
  fields("profile-fields",[["Account",p.account],["Profession",i.role||"Not selected"],["Available Coin",i.coins],["Locked Coin",i.locked],["Wheat seed",i.seeds],["Wheat",i.wheat],["Corn seed",i.cornSeeds],["Corn",i.corn],["Eggs",i.eggs],["Milk",i.milk],["Fertilizer",i.fertilizer]]);
  fields("needs-fields",Object.entries(p.needs));
  fields("score-fields",[["Epoch",p.scores.week],...categories.map((c,j)=>[c,p.scores.points[j]])]);
  const prod=el("production");prod.replaceChildren();
  p.snapshot.plots.forEach((v,j)=>entry(prod,"Wheat plot "+(j+1),time(v.ready)+(v.watered?" · Watered":"")));
  p.production.forEach((v,j)=>entry(prod,"Commercial slot "+(j+1),"Corn: "+time(v.ready)+" · Animals: "+time(v.animalReady)+(v.fertilized?" · Fertilized":"")));
  el("profile").hidden=false;set("profile-status","World profile read · observed block "+p.height);
 }catch(e){set("profile-status","Read failed: "+e.message);}
 finally{profileBusy=false;el("read-profile").disabled=false;}
};
function renderVillage(){
 const v=village;
 fields("counts",[["Farms",v.farms],["Orders",v.orderCount],["Productive assets",v.assetCount]]);
 const boards=el("boards"),orders=el("orders"),assets=el("assets");boards.replaceChildren();orders.replaceChildren();assets.replaceChildren();
 for(const b of v.leaderboards){
  const h=document.createElement("h3");h.textContent=b.category+" · epoch "+b.week;boards.append(h);
  if(!b.rows.length)entry(boards,"No ranked activity","No scores reported by the realm for this category.");
  b.rows.forEach((r,j)=>entry(boards,"#"+(j+1)+" · "+r.points+" points",r.owner));
 }
 if(!v.orders.length)entry(orders,"No orders on this page","");
 v.orders.forEach(o=>entry(orders,"#"+o.id+" · "+o.quantity+" "+o.item+" · "+o.reward+" Coin",o.status+" · Buyer "+o.buyer+(o.seller?" · Seller "+o.seller:"")+" · Deadline "+time(o.deadline)));
 if(!v.assets.length)entry(assets,"No assets on this page","");
 v.assets.forEach(a=>renderProductiveAsset(assets,a));
 el("village").hidden=false;
}
async function loadVillage(mode){
 if(villageBusy)return;villageBusy=true;el("read-village").disabled=true;el("older-orders").disabled=true;el("older-assets").disabled=true;el("village").hidden=true;
 set("village-status","Reading World market and assets…");
 if(mode==="latest"){orderBefore=undefined;assetBefore=undefined;}
 else if(mode==="orders")orderBefore=village.nextOrder;
 else if(mode==="assets")assetBefore=village.nextAsset;
 try{
  village=await api.village({orderBefore,assetBefore});renderVillage();
  set("village-status","World state read · observed block "+village.height);
 }catch(e){village=null;set("village-status","Read failed: "+e.message);}
 finally{villageBusy=false;el("read-village").disabled=false;el("older-orders").disabled=!village?.nextOrder;el("older-assets").disabled=!village?.nextAsset;}
}
el("read-village").onclick=()=>loadVillage("latest");el("older-orders").onclick=()=>loadVillage("orders");el("older-assets").onclick=()=>loadVillage("assets");
