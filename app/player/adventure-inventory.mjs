import {worldBag} from "../chain/world-farm.mjs";
import {marketArt} from "../market/market-art.mjs";
import {namedGoods} from "../chain/economy-contract.mjs";
const crops=new Set(["wheat","corn","vegetables",...namedGoods,"herbal","coffee","grass","flower","fiber"]);
const labels={seed:"Wheat seeds",cornSeed:"Corn seeds",vegetableSeed:"Vegetable seeds",bellPepper:"Bell pepper",tool:"Tools",parts:"Parts",cropMedicine:"Crop medicine"};
const title=k=>labels[k]??k.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
export function adventureBag(profile){
 const bag=worldBag(profile);if(!bag)return null;
 const items=Object.entries(bag.items).filter(([k,n])=>!["coins","locked"].includes(k)&&Number.isSafeInteger(n)&&n>0).map(([key,count])=>({key,count,name:title(key),category:/seed$/i.test(key)?"Seeds":crops.has(key)?"Crops":["tool","parts","fence","furniture","wood","fertilizer","pesticide","cropMedicine"].includes(key)?"Tools":"Other"}));
 return {items,used:bag.used,capacity:bag.capacity};
}
export function mountAdventureBag(root){
 if(!root.querySelector("[data-bag-grid]"))root.innerHTML="<div class=\"bag-capacity\"><span>Shared bag</span><strong data-bag-capacity>—</strong></div><meter min=\"0\" max=\"1\" value=\"0\" aria-label=\"Shared bag capacity\" hidden></meter><div class=\"bag-filters\" role=\"group\" aria-label=\"Inventory category\"><button type=\"button\" data-bag-filter=\"All\" aria-pressed=\"true\">All</button><button type=\"button\" data-bag-filter=\"Crops\" aria-pressed=\"false\">Crops</button><button type=\"button\" data-bag-filter=\"Seeds\" aria-pressed=\"false\">Seeds</button><button type=\"button\" data-bag-filter=\"Tools\" aria-pressed=\"false\">Tools</button><button type=\"button\" data-bag-filter=\"Other\" aria-pressed=\"false\">Other</button></div><p data-bag-status role=\"status\">Inventory unavailable. Sync your wallet.</p><div data-bag-grid class=\"bag-slots\"></div><div data-bag-detail class=\"bag-detail\" hidden><strong></strong><small></small><p></p></div>";
 const doc=root.ownerDocument,grid=root.querySelector("[data-bag-grid]"),detail=root.querySelector("[data-bag-detail]"),capacity=root.querySelector("[data-bag-capacity]"),meter=root.querySelector("meter"),tabs=[...root.querySelectorAll("[data-bag-filter]")],status=root.querySelector("[data-bag-status]");
 let model=null,filter="All",selected=null,signature="",stale=false;
 function paint(){
  for(const b of tabs)b.setAttribute("aria-pressed",String(b.dataset.bagFilter===filter));
  grid.replaceChildren();detail.hidden=true;status.hidden=!!model&&!stale;status.textContent=stale?"Last synced inventory — not up to date.":"Inventory unavailable. Sync your wallet.";
  capacity.textContent=model?.capacity!==undefined?model.used+" / "+model.capacity:"—";
  meter.hidden=model?.capacity===undefined;if(!meter.hidden){meter.max=Math.max(1,model.capacity);meter.value=model.used;}
  if(!model)return;
  const items=model.items.filter(i=>filter==="All"||i.category===filter);
  if(!items.some(i=>i.key===selected))selected=items[0]?.key??null;
  const fragment=doc.createDocumentFragment();
  for(const item of items){const b=doc.createElement("button"),img=doc.createElement("img"),n=doc.createElement("strong");b.type="button";b.className="adventure-slot";b.dataset.bagItem=item.key;b.setAttribute("aria-label",item.name+", "+item.count+" available");b.setAttribute("aria-pressed",String(item.key===selected));img.src=marketArt(item.key);img.alt="";n.textContent=String(item.count);b.append(img,n);b.onclick=()=>{selected=item.key;paint();grid.querySelector('[data-bag-item="'+item.key+'"]')?.focus({preventScroll:true});};fragment.append(b);}
  // Empty display cells do not represent individual capacity units.
  for(let i=items.length;i<Math.max(12,Math.ceil(items.length/4)*4);i++){const cell=doc.createElement("span");cell.className="adventure-slot-empty";cell.setAttribute("aria-hidden","true");fragment.append(cell);}
  grid.append(fragment);
  const item=items.find(i=>i.key===selected);if(item){detail.hidden=false;detail.querySelector("strong").textContent=item.name;detail.querySelector("small").textContent=item.category+" · "+item.count+" available";detail.querySelector("p").textContent=item.category==="Seeds"?"Use seeds in your farming area.":item.category==="Crops"?"Use produce for cooking or trade at the appropriate facility.":"Manage this item at its appropriate facility.";}
  else{status.hidden=false;status.textContent=stale?"No items in last synced data.":"No items in this category.";}
 }
 for(const b of tabs)b.onclick=()=>{filter=b.dataset.bagFilter;selected=null;paint();};
 return {render(profile,{stale:cached=false}={}){const next=adventureBag(profile),sig=JSON.stringify([next,cached]);if(sig===signature)return;signature=sig;model=next;stale=cached;paint();},reset(){filter="All";selected=null;paint();}};
}
