import {namedGoods} from "../chain/economy-contract.mjs";
import {marketArt} from "../market/market-art.mjs";
import {worldBag} from "../chain/world-farm.mjs";
import {WORLD_V013_REALM} from "../chain/gno-rpc.mjs";

export function createJournalInventory(doc){
 const el=id=>doc.getElementById(id);
 const labels={coins:"Coin",seeds:"Wheat seeds",wheat:"Wheat",cornSeeds:"Corn seeds",corn:"Corn",eggs:"Eggs",milk:"Milk",fertilizer:"Fertilizer",locked:"Reserved Coin"};
 const art={coins:'<circle cx="12" cy="12" r="8"/><path d="M12 7v10"/>',seeds:'<path d="M12 20V10m0 5C4 15 3 7 3 7c5 0 9 4 9 8m0-5c0-5 4-8 9-8 0 5-3 8-9 8"/>',wheat:'<path d="M12 22V3m0 6 4-4m-4 8 5-4m-5 8 5-4M12 9 8 5m4 8-5-4m5 8-5-4"/>',cornSeeds:'<path d="M12 20V8m0 7C4 15 4 7 4 7c5 0 8 4 8 8m0-5c0-5 4-8 8-8 0 5-3 8-8 8"/>',corn:'<ellipse cx="12" cy="11" rx="4" ry="8"/><path d="M8 10 5 15l7 7 7-7-3-5M10 6h4m-4 4h4m-4 4h4"/>',eggs:'<path d="M12 3c4 0 8 8 8 12a8 8 0 1 1-16 0c0-4 4-12 8-12Z"/>',milk:'<path d="M9 3h6v5l3 4v9H6v-9l3-4ZM9 3v3h6M6 14h12"/>',fertilizer:'<path d="m8 4 8 0-2 4 5 6v7H5v-7l5-6ZM12 18v-5m-3 1 3 3 3-3"/>',locked:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
 };
 function renderItems(inv,profile,full){
  const root=el("world-profile-inventory"),bag=full?worldBag(profile):null,signature=JSON.stringify([inv?Object.keys(labels).map(k=>inv[k]):null,bag]);
  if(root.dataset.signature===signature)return;root.dataset.signature=signature;
  const stock=el("journal-capacity");stock.hidden=!bag||bag.capacity===undefined;
  if(!stock.hidden){const caption=doc.createElement("span"),meter=doc.createElement("meter");caption.textContent=bag.used+" / "+bag.capacity+" items in shared storage";meter.min=0;meter.max=Math.max(1,bag.capacity);meter.value=bag.used;meter.setAttribute("aria-label","Shared storage capacity");stock.replaceChildren(caption,meter);}
  root.replaceChildren();
  if(!inv?.claimed){root.textContent="Inventory unavailable";return;}
  const extraLabels={vegetableSeed:"Vegetable seeds",vegetables:"Vegetables",wood:"Wood",breakfast:"Breakfast",bread:"Bread",soup:"Soup",tool:"Tools",parts:"Parts",fence:"Fences",furniture:"Furniture",straw:"Straw",pesticide:"Pesticide",cropMedicine:"Crop medicine",...Object.fromEntries([...namedGoods,"herbal","coffee","grass","flower","fiber"].flatMap(k=>{const name=k==="bellPepper"?"Bell pepper":k[0].toUpperCase()+k.slice(1);return [[k,name],[k+"Seed",name+" seeds"]];}))};
  if((profile?.realm===WORLD_V013_REALM||profile?.realm==="stellar")&&bag)for(const key of Object.keys(bag.items))if(!Object.hasOwn(labels,key)&&!Object.hasOwn(extraLabels,key)&&!["seed","cornSeed"].includes(key))extraLabels[key]=key.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
  const entries=[...Object.entries(labels).map(([key,label])=>[key,label,inv[key]]),...(bag?Object.entries(extraLabels).filter(([key])=>Number.isSafeInteger(bag.items[key])).map(([key,label])=>[key,label,bag.items[key]]):[])];
  root.classList.toggle("journal-categorized",full);
  const category=key=>key==="coins"||key==="locked"?"Coin":/seed/i.test(key)?"Seeds":["fertilizer","wood","tool","parts","fence","furniture","straw","pesticide","cropMedicine"].includes(key)?"Materials & tools":["breakfast","bread","soup"].includes(key)?"Meals":"Harvest & produce";
  const groups=new Map();
  if(full)for(const name of ["Coin","Seeds","Harvest & produce","Materials & tools","Meals"]){const section=doc.createElement("section"),heading=doc.createElement("h4"),grid=doc.createElement("div");section.className="journal-bag-group";heading.textContent=name;grid.className="journal-bag-grid";section.append(heading,grid);groups.set(name,{section,grid});}
  for(const [key,label,n] of entries){if(full&&key!=="coins"&&!(n>0))continue;const tile=doc.createElement("div");tile.className="journal-item";tile.dataset.bagItem=key;
   const icon=doc.createElement("span");icon.className="journal-item-icon";const item=({seeds:"seed",cornSeeds:"cornSeed"})[key]??key;if(key!=="coins"&&key!=="locked"){const img=doc.createElement("img");img.src=marketArt(item);img.alt="";icon.append(img);}else icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+art[key]+'</svg>';
   const title=doc.createElement("span");title.textContent=label;const value=doc.createElement("strong");value.textContent=String(n??"—");tile.append(icon,title,value);(full?groups.get(category(key)).grid:root).append(tile);
  }
  if(full)for(const {section,grid} of groups.values())if(grid.children.length)root.append(section);
 }
 function renderNeeds(n){
  const root=el("world-profile-needs"),signature=JSON.stringify(n);if(root.dataset.signature===signature)return;root.dataset.signature=signature;root.replaceChildren();
  if(!n){root.textContent="Needs unavailable";return;}
  for(const [key,label] of [["energy","Energy"],["satiety","Food"],["hydration","Water"],...(n.happiness===undefined?[]:[["happiness","Happiness"]])]){const row=doc.createElement("div");row.className="journal-meter";const title=doc.createElement("span"),value=doc.createElement("strong"),meter=doc.createElement("meter");title.textContent=label;value.textContent=n[key]+"/100";meter.min=0;meter.max=100;meter.value=n[key];meter.setAttribute("aria-label",label);row.dataset.need=key;row.append(title,value,meter);root.append(row);}
 }
 return {renderItems,renderNeeds};
}
