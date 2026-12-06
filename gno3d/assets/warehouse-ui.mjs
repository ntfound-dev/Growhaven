import {worldBag} from "../chain/world-farm.mjs";
import {marketArt} from "./market-art.mjs";
const categories=[
 ["Seeds",["seed","cornSeed","vegetableSeed","tomatoSeed","cabbageSeed","carrotSeed","lettuceSeed","bellPepperSeed","pumpkinSeed"]],
 ["Harvest",["wheat","corn","vegetables","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin"]],
 ["Animal produce",["eggs","milk"]],
 ["Prepared food",["breakfast","bread","soup"]],
 ["Supplies & materials",["fertilizer","wood","tool","parts","fence","furniture"]]
];
const label=k=>({seed:"Wheat seeds",tool:"Tools",fence:"Fences",bellPepper:"Bell pepper",bellPepperSeed:"Bell pepper seeds"})[k]??k.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,s=>s.toUpperCase()).replace(/ seed$/i," seeds");
export function warehouseView(profile){
 const bag=worldBag(profile),b=profile?.business;
 if(!bag||!b||!Number.isSafeInteger(bag.capacity)||!Number.isSafeInteger(bag.used))return null;
 const groups=categories.map(([name,keys])=>({name,items:keys.filter(k=>Number.isSafeInteger(bag.items[k])&&bag.items[k]>0).map(k=>({key:k,label:label(k),count:bag.items[k]}))})).filter(g=>g.items.length);
 return {used:bag.used,capacity:bag.capacity,free:Math.max(0,bag.capacity-bag.used),coins:bag.items.coins,groups,cost:b.rules?.warehouseCost??null,max:b.rules?.maxWarehouse??null};
}
export function renderWarehouse(root,profile,{locked=false,canAct=()=>true,submit=()=>{},doc=root.ownerDocument}={}){
 const model=warehouseView(profile);root.replaceChildren();root.classList.add("warehouse-view");
 const node=(tag,cls,txt)=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;};
 if(!model){root.append(node("p","warehouse-empty","Warehouse stock unavailable. Refresh your farm to try again."));return;}
 const head=node("div","warehouse-summary"),caption=node("div","warehouse-caption");caption.append(node("span","","Storage capacity"),node("strong","",model.used+" / "+model.capacity));const meter=node("meter","warehouse-meter");meter.min=0;meter.max=model.capacity;meter.value=model.used;meter.setAttribute("aria-label","Warehouse capacity");head.append(caption,meter,node("small","",model.free+" slots free · "+model.coins+" Coin"),node("p","warehouse-shared","Your personal stock, shared between farm and village."));root.append(head);
 const list=model.groups.flatMap(g=>g.items);
 for(const g of model.groups){const section=node("section","warehouse-category"),grid=node("div","warehouse-stock-grid");section.append(node("h4","",g.name));for(const item of g.items){const tile=node("div","warehouse-item"),img=node("img");img.src=marketArt(item.key);img.alt="";tile.append(img,node("span","",item.label),node("strong","",String(item.count)));grid.append(tile);}section.append(grid);root.append(section);}
 if(!list.length)root.append(node("p","warehouse-empty","Your warehouse is empty."));
 const upgrade=node("button","warehouse-upgrade",model.max!==null&&model.capacity>=model.max?"Maximum capacity":model.cost===null?"Upgrade unavailable":"Upgrade · "+model.cost+" Coin");upgrade.type="button";upgrade.disabled=locked||model.cost===null||model.max===null||model.capacity>=model.max||model.coins<model.cost;upgrade.onclick=()=>{if(!upgrade.disabled&&canAct())submit({action:"UpgradeWarehouse",args:[]});};root.append(upgrade);
 if(list.length){const details=node("details","warehouse-disposal"),pick=node("select"),discard=node("button","warehouse-discard","Discard 1 item");pick.setAttribute("aria-label","Stock to discard");for(const item of list){const option=node("option","",item.label+" ("+item.count+")");option.value=item.key;pick.append(option);}discard.type="button";discard.disabled=locked;discard.onclick=()=>{const item=list.find(x=>x.key===pick.value);if(!discard.disabled&&item&&canAct()&&confirm("Permanently discard one "+item.label+"? No Coin refund."))submit({action:"DiscardStock",args:[item.key,1]});};details.append(node("summary","","Manage unwanted stock"),pick,discard);root.append(details);}
}
