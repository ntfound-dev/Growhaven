import {isModernSceneRealm} from "../chain/scene-realm.mjs";
import {worldBag} from "../chain/world-farm.mjs";
import {marketArt} from "../market/market-art.mjs";
import {farmerToolArt} from "../professions/farmer/farmer-tool-art.mjs";
import {chefRecipes,craftsmanRecipes} from "../chain/production-v012-catalog.mjs";
import {v013ExtraDiscardKeys} from "../chain/inventory-v013.mjs";
const categories=[
 ["Seeds",["seed","cornSeed","vegetableSeed","tomatoSeed","cabbageSeed","carrotSeed","lettuceSeed","bellPepperSeed","pumpkinSeed"]],
 ["Harvest",["wheat","corn","vegetables","tomato","cabbage","carrot","lettuce","bellPepper","pumpkin"]],
 ["Animal produce",["eggs","milk"]],
 ["Prepared food",["breakfast","bread","soup"]],
 ["Supplies & materials",["fertilizer","wood","tool","parts","fence","furniture"]]
];
const label=k=>({seed:"Wheat seeds",tool:"Tools",fence:"Fences",bellPepper:"Bell pepper",bellPepperSeed:"Bell pepper seeds"})[k]??k.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,s=>s.toUpperCase()).replace(/ seed$/i," seeds");
const unique=keys=>[...new Set(keys)];
const ingredients=unique(Object.values(chefRecipes).flatMap(r=>Object.keys(r.inputs))).filter(k=>!Object.hasOwn(chefRecipes,k));
const outputs=Object.keys(chefRecipes);
const materials=unique(Object.values(craftsmanRecipes).flatMap(r=>Object.keys(r.inputs)));
const goods=Object.keys(craftsmanRecipes).filter(k=>!craftsmanRecipes[k].nft&&!materials.includes(k));
const extendedCategories=[["Seeds",["herbalSeed","coffeeSeed","grassSeed","flowerSeed","fiberSeed"]],["Harvest",["herbal","coffee","grass","flower","fiber","straw"]],["Animal produce",["honey","beeswax","henManure","cowManure"]],["Prepared food",outputs.filter(k=>!["breakfast","bread","soup"].includes(k))],["Supplies & materials",unique([...materials,...goods,"water","hay","poultryFeed","cattleFeed","sugarSyrup","animalMedicine","pesticide","cropMedicine"]).filter(k=>!categories.flatMap(([,keys])=>keys).includes(k)&&!["fiber","grass","flower","straw"].includes(k))]];
const roleCategories={Chef:[["Ingredients",ingredients],["Meals",outputs.filter(k=>chefRecipes[k].station!=="drink")],["Drinks",outputs.filter(k=>chefRecipes[k].station==="drink")]],Craftsman:[["Materials & components",materials],["Finished goods",goods]],Rancher:[["Feed & care",["corn","wheat","grass","flower","straw","hay","poultryFeed","cattleFeed","sugarSyrup","animalMedicine"]],["Animal produce",["eggs","milk","honey","beeswax","henManure","cowManure","fertilizer"]]]};
export function warehouseView(profile,role=null){
 const bag=worldBag(profile),b=profile?.business;
 if(!bag||!b||!Number.isSafeInteger(bag.capacity)||!Number.isSafeInteger(bag.used))return null;
 const v013=isModernSceneRealm(profile.realm),groupKeys=v013?categories.map(([name,keys])=>[name,unique([...keys,...(extendedCategories.find(g=>g[0]===name)?.[1]??[])])]):categories;
 const allGroups=groupKeys.map(([name,keys])=>({name,items:keys.filter(k=>Number.isSafeInteger(bag.items[k])&&bag.items[k]>0).map(k=>({key:k,label:label(k),count:bag.items[k]}))})).filter(g=>g.items.length);
 const available=Object.entries(bag.items).filter(([k,n])=>!["coins","locked"].includes(k)&&Number.isSafeInteger(n)&&n>0).reduce((n,[,v])=>n+v,0);
 const groups=roleCategories[role]?roleCategories[role].map(([name,keys])=>({name,items:keys.filter(k=>Number.isSafeInteger(bag.items[k])&&bag.items[k]>0).map(k=>({key:k,label:label(k),count:bag.items[k]}))})).filter(g=>g.items.length):allGroups;
 const warehouse=v013&&b.warehouse?.capacity===bag.capacity&&b.warehouse.available+b.warehouse.incoming+b.warehouse.escrow===bag.used?b.warehouse:null;
 return {used:bag.used,capacity:bag.capacity,free:Math.max(0,bag.capacity-bag.used),available:v013?warehouse?.available??null:available,reserved:v013?warehouse?warehouse.incoming+warehouse.escrow:null:Math.max(0,bag.used-available),coins:bag.items.coins,groups,cost:b.rules?.warehouseCost??null,max:b.rules?.maxWarehouse??null};
}
export function renderWarehouse(root,profile,{locked=false,canAct=()=>true,submit=()=>{},doc=root.ownerDocument,equipment=null,role=null,group=null,allowUpgrade=true}={}){
 const model=warehouseView(profile,role);root.replaceChildren();root.classList.add("warehouse-view");
 const node=(tag,cls,txt)=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;};
 if(!model){root.append(node("p","warehouse-empty","Warehouse stock unavailable. Refresh your farm to try again."));return;}
 const head=node("div","warehouse-summary"),caption=node("div","warehouse-caption");caption.append(node("span","","Storage capacity"),node("strong","",model.used+" / "+model.capacity));const meter=node("meter","warehouse-meter");meter.min=0;meter.max=model.capacity;meter.value=model.used;meter.setAttribute("aria-label","Warehouse capacity");head.append(caption,meter,node("small","",model.free+" slots free. "+model.coins+" Coin"));
 const metrics=node("div","warehouse-metrics");for(const [name,n] of [["Available",model.available],["Reserved",model.reserved]]){const cell=node("div");cell.append(node("small","",name),node("strong","",n===null?"—":String(n)));metrics.append(cell);}head.append(metrics,node("p","warehouse-shared","Items are ready to use from your shared bag."));root.append(head);
 if(isModernSceneRealm(profile.realm)&&profile.business?.extraStockComplete===false)root.append(node("p","warehouse-shared","Some stock could not be synced. Refresh to check the remaining items."));
 if(equipment){
  const section=node("section","warehouse-category"),grid=node("div","warehouse-nft-grid");
  section.append(node("h4","",(equipment.role??"Farmer")+" equipment · NFTs"),node("p","warehouse-shared",isModernSceneRealm(profile.realm)?"Equip tools to use their benefits. Unequip before listing or transferring.":equipment.onCarry?"Carry or store an owned tool. V0.1.2 applies tool benefits automatically, even when stored.":"Owned equipment is used automatically during eligible work."));
  if(equipment.tools===null)section.append(node("p","warehouse-empty","Equipment not yet available. Refresh your farm."));
  else if(!equipment.tools.length)section.append(node("p","warehouse-empty","No equipment NFTs owned."));
  for(const tool of equipment.tools??[]){
   const art=farmerToolArt(tool.kind)??marketArt("tool");
   const card=node("article","warehouse-nft-card"),img=node("img"),copy=node("div","warehouse-nft-copy");
   img.src=art;img.alt="";img.loading="lazy";
   copy.append(node("strong","",label(tool.kind)),node("small","","GH_TOOL #"+tool.id));
   const meter=node("meter");meter.min=0;meter.max=tool.max;meter.value=tool.uses;meter.setAttribute("aria-label","Remaining durability");
   copy.append(meter,node("small","",tool.uses+" / "+tool.max+" durability"+(tool.listed?" · Listed":"")));
   if(isModernSceneRealm(profile.realm)){const equip=node("button","warehouse-nft-carry",tool.equipped?"Unequip":"Equip");equip.type="button";equip.disabled=locked||!canAct()||typeof tool.equipped!=="boolean"||(!tool.equipped&&(tool.listed||tool.uses<=0));equip.setAttribute("aria-pressed",String(tool.equipped===true));equip.onclick=()=>{if(!equip.disabled&&canAct())submit({action:tool.equipped?"UnequipProfessionalTool":"EquipProfessionalTool",args:[tool.id]});};copy.append(equip);}
   if(equipment.onCarry){const carry=node("button","warehouse-nft-carry",equipment.carriedId===tool.id?"Store tool":"Carry tool");carry.type="button";carry.disabled=locked||!canAct()||(! (equipment.carriedId===tool.id)&&(tool.listed||tool.uses<=0));carry.setAttribute("aria-pressed",String(equipment.carriedId===tool.id));carry.onclick=()=>{if(!carry.disabled&&canAct())equipment.onCarry?.(tool.id);};copy.append(carry);}
   if(!tool.listed&&tool.uses<tool.max){const repair=node("button","warehouse-nft-carry","Repair · 1 Parts");repair.type="button";repair.disabled=locked||!canAct()||!(profile.business?.stock?.parts>0);repair.onclick=()=>{if(!repair.disabled&&canAct())submit({action:"RepairFarmTool",args:[tool.id]});};copy.append(repair);}
   card.append(img,copy);grid.append(card);
  }
  section.append(grid);root.append(section);
  if(!role)root.append(node("p","warehouse-shared","Seeds, crops and materials remain available in your Shared Bag."));
 }
 const groups=group?model.groups.filter(g=>g.name===group):model.groups;
 const list=groups.flatMap(g=>g.items),inspect=node("section","warehouse-inspect");inspect.hidden=true;let selected=null,qty=1;
 function selectItem(item){selected=item;qty=1;upgradeArea.hidden=true;for(const b of root.querySelectorAll("[data-stock-item]"))b.setAttribute("aria-pressed",String(b.dataset.stockItem===item.key));renderItem();inspect.scrollIntoView?.({block:"nearest",behavior:"auto"});}
 function renderItem(){inspect.replaceChildren();inspect.hidden=!selected;if(!selected)return;const h=node("div","warehouse-inspect-head"),img=node("img"),info=node("div"),close=node("button","warehouse-inspect-close","×");img.src=marketArt(selected.key);img.alt="";info.append(node("strong","",selected.label),node("small","",selected.count+" available in your bag"));close.type="button";close.setAttribute("aria-label","Close item details");close.onclick=()=>{selected=null;inspect.hidden=true;upgradeArea.hidden=!allowUpgrade;for(const b of root.querySelectorAll("[data-stock-item]"))b.setAttribute("aria-pressed","false");};h.append(img,info,close);inspect.append(h,node("p","warehouse-shared","Ready to use in farming, crafting, cooking or trading where applicable."));
 const details=node("details","warehouse-disposal");details.append(node("summary","","Discard stock (permanent)"));const controls=node("div","warehouse-quantity"),minus=node("button","","−"),value=node("output","",String(qty)),plus=node("button","","+"),max=node("button","","Max");for(const b of [minus,plus,max])b.type="button";minus.setAttribute("aria-label","Decrease discard quantity");plus.setAttribute("aria-label","Increase discard quantity");const discard=node("button","warehouse-discard","Discard "+qty);discard.type="button";function sync(){value.textContent=String(qty);minus.disabled=locked||qty<=1;plus.disabled=locked||qty>=Math.min(240,selected.count);max.disabled=locked||qty>=Math.min(240,selected.count);discard.disabled=locked;discard.textContent="Discard "+qty;}minus.onclick=()=>{qty=Math.max(1,qty-1);sync();};plus.onclick=()=>{qty=Math.min(240,selected.count,qty+1);sync();};max.onclick=()=>{qty=Math.min(240,selected.count);sync();};discard.onclick=()=>{if(!discard.disabled&&canAct()&&qty>=1&&qty<=Math.min(240,selected.count)&&confirm("Permanently discard "+qty+" × "+selected.label+"? No Coin refund."))submit({action:"DiscardStock",args:[selected.key,qty]});};controls.append(minus,value,plus,max);details.append(controls,discard);inspect.append(details);sync();}
 for(const g of equipment&&!role&&!isModernSceneRealm(profile.realm)?[]:groups){const section=node("section","warehouse-category"),grid=node("div","warehouse-stock-grid");section.append(node("h4","",g.name));for(const item of g.items){const tile=node("button","warehouse-item"),img=node("img"),copy=node("span","warehouse-item-copy");tile.type="button";tile.dataset.stockItem=item.key;tile.setAttribute("aria-pressed","false");tile.setAttribute("aria-label",item.label+", "+item.count+" available");img.src=marketArt(item.key);img.alt="";copy.append(node("span","",item.label));tile.append(img,copy,node("strong","",String(item.count)));tile.onclick=()=>selectItem(item);grid.append(tile);}section.append(grid);root.append(section);}
 if((!equipment||role||isModernSceneRealm(profile.realm))&&!list.length)root.append(node("p","warehouse-empty",role?"No relevant stock in your shared bag.":"Your warehouse is empty. Harvest or produce goods to fill it."));
 const upgrade=node("button","warehouse-upgrade",model.max!==null&&model.capacity>=model.max?"Maximum capacity":model.cost===null?"Upgrade unavailable":"Upgrade for "+model.cost+" Coin");upgrade.type="button";upgrade.disabled=locked||model.cost===null||model.max===null||model.capacity>=model.max||model.coins<model.cost;upgrade.onclick=()=>{if(!upgrade.disabled&&canAct())submit({action:"UpgradeWarehouse",args:[]});};const upgradeArea=node("div","warehouse-upgrade-area");upgradeArea.hidden=!allowUpgrade;upgradeArea.append(upgrade);if(model.cost!==null&&model.coins<model.cost&&model.capacity<model.max)upgradeArea.append(node("small","warehouse-upgrade-note","Need "+(model.cost-model.coins)+" more Coin to upgrade."));head.after(upgradeArea,inspect);
}
