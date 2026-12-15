import {CROPS,plotCrop,emptyVegetables,normalizeVegetables,STORAGE_ITEMS,isSeed} from "../../../../app/professions/farmer/crops.mjs";
import {FENCE_SLOTS,FIELD_SLOTS} from "../../../../app/professions/farmer/build.mjs";
import {pastureDefaults,normalizeNature} from "../../../../app/world/nature.mjs";
import {waterAmount,fillWater} from "../../../../app/world/pond.mjs";
import {normalizeGear,freeCarry,produceCount} from "../../../../app/professions/farmer/gear.mjs";
import {normalizePoultry,normalizeMeal} from "../../../../app/professions/rancher/poultry.mjs";
export const GROW_MS=45000,FIELD_COST=60,MAX_FIELDS=FIELD_SLOTS.length;
export const fresh=()=>({coins:20,seeds:6,wheat:0,...emptyVegetables(),milk:0,eggs:0,water:0,poultry:normalizePoultry({}),meal:normalizeMeal({}),storage:{wheat:0,seeds:0,milk:0,eggs:0,...emptyVegetables()},basketEquipped:false,gear:normalizeGear({}),nature:pastureDefaults(),plots:Array.from({length:6},()=>null),fences:FENCE_SLOTS.map(()=>true)});
export function apply(state,action,index=-1,now=Date.now(),crop="wheat"){
 const s=structuredClone(state);
 if(action==="fillWater")return fillWater(s);
 if(action==="buy"){if(s.coins<4)throw Error("Not enough Coin");s.coins-=4;s.seeds++;return s;}
 if(action==="sell"){if(!s.wheat)throw Error("No wheat to sell");s.coins+=s.wheat*6;s.wheat=0;s.basketEquipped=produceCount(s)>0;return s;}
 if(action==="expand"){if(s.plots.length>=MAX_FIELDS||index!==s.plots.length)throw Error("Field unavailable");if(s.coins<FIELD_COST)throw Error("Not enough Coin");s.coins-=FIELD_COST;s.plots.push(null);return s}
 if(action==="removeFence"||action==="restoreFence"){
  if(!Number.isInteger(index)||index<0||index>=FENCE_SLOTS.length)throw Error("Invalid fence");
  const next=action==="restoreFence";if(s.fences[index]===next)throw Error("Fence already "+(next?"built":"removed"));s.fences[index]=next;return s;
 }
 if(!Number.isInteger(index)||index<0||index>=s.plots.length)throw Error("Invalid plot");
 const p=s.plots[index];
 if(action==="plant"){if(!Object.hasOwn(CROPS,crop))throw Error("Unknown crop");const c=CROPS[crop];if(p||!(s[c.seedKey]>0))throw Error("Planting unavailable");s[c.seedKey]--;s.plots[index]={planted:now,ready:now+c.growMs,watered:false,...(crop==="wheat"?{}:{crop})};}
 else if(action==="water"){if(!p||p.watered||now>=p.ready)throw Error("Watering unavailable");if(waterAmount(s)<1)throw Error("Refill your watering can at the pond");s.water=waterAmount(s)-1;p.watered=true;p.ready=Math.max(now,p.ready-15000);}
 else if(action==="harvest"){if(!p||now<p.ready)throw Error("Crop is not ready");const c=plotCrop(p);if(freeCarry(s)<c.yieldCount)throw Error("Basket full · store or sell produce");s[c.id]=(s[c.id]??0)+c.yieldCount;s.basketEquipped=true;s.plots[index]=null;}
 else throw Error("Unknown action");
 return s;
}
export function growth(p,now){if(!p)return 0;const planted=p.planted??(p.ready-plotCrop(p).growMs+(p.watered?15000:0));return Math.max(.03,Math.min(1,(now-planted)/Math.max(1,p.ready-planted)))}
export function load(storage){try{
 const x=JSON.parse(storage.getItem("growhaven-3d-v1"));
 if(x&&["coins","seeds","wheat"].every(k=>Number.isSafeInteger(x[k])&&x[k]>=0)&&Array.isArray(x.plots)&&x.plots.length>=6&&x.plots.length<=MAX_FIELDS&&x.plots.every(p=>p===null||(Number.isFinite(p.ready)&&typeof p.watered==="boolean"))){
  x.plots=x.plots.map(p=>p?{...p,planted:Number.isFinite(p.planted)?p.planted:p.ready-plotCrop(p).growMs+(p.watered?15000:0)}:null);
  if(!Array.isArray(x.fences)||x.fences.length!==FENCE_SLOTS.length||!x.fences.every(v=>typeof v==="boolean"))x.fences=FENCE_SLOTS.map(()=>true);
  if(!x.storage||!["wheat","seeds"].every(k=>Number.isSafeInteger(x.storage[k])&&x.storage[k]>=0))x.storage={wheat:0,seeds:0};
  x.milk=Number.isSafeInteger(x.milk)&&x.milk>=0?x.milk:0;
  x.storage.milk=Number.isSafeInteger(x.storage.milk)&&x.storage.milk>=0?x.storage.milk:0;
  x.eggs=Number.isSafeInteger(x.eggs)&&x.eggs>=0?x.eggs:0;
  x.storage.eggs=Number.isSafeInteger(x.storage.eggs)&&x.storage.eggs>=0?x.storage.eggs:0;
  normalizeVegetables(x);for(const p of x.plots)if(p&&p.crop&&!Object.hasOwn(CROPS,p.crop))delete p.crop;
  x.poultry=normalizePoultry(x);x.meal=normalizeMeal(x);
  x.basketEquipped=produceCount(x)>0||x.basketEquipped===true;
  x.gear=normalizeGear(x,true);x.nature=normalizeNature(x);x.water=waterAmount(x);
  return x;
 }
 }catch{}return fresh();
}
const durations={plant:1.65,water:1.8,harvest:1.8};
export function beginWork(state,action,index,now,crop="wheat"){if(!durations[action])throw Error("Invalid work");apply(state,action,index,now,crop);return {action,index,elapsed:0,duration:durations[action],...(action==="plant"&&crop!=="wheat"?{crop}:{})}}
export function advanceWork(state,work,dt,now){
 if(!work)return {state,work:null,done:false};
 const next={...work,elapsed:Math.min(work.duration,work.elapsed+Math.max(0,dt))};
 if(next.elapsed<next.duration)return {state,work:next,done:false};
 try{return {state:apply(state,work.action,work.index,now,work.crop??"wheat"),work:null,done:true}}catch(e){return {state,work:null,done:true,error:e.message}}
}

export function transfer(state,direction,item,amount){
 if(!STORAGE_ITEMS.includes(item)||!["store","take"].includes(direction)||!Number.isSafeInteger(amount)||amount<=0)throw Error("Invalid transfer");
 const s=structuredClone(state);s.storage??={wheat:0,seeds:0,milk:0};
 s.milk??=0;s.storage.milk??=0;s.eggs??=0;s.storage.eggs??=0;normalizeVegetables(s);
 const from=direction==="store"?s:s.storage,to=direction==="store"?s.storage:s;
 if(from[item]<amount)throw Error("Not enough items");
 if(direction==="take"&&!isSeed(item)&&amount>freeCarry(s))throw Error("Not enough basket space");
 if(!Number.isSafeInteger(to[item]+amount))throw Error("Storage limit exceeded");
 from[item]-=amount;to[item]+=amount;
 if(!isSeed(item))s.basketEquipped=produceCount(s)>0;
 return s;
}
export function withBasket(state,equip){
 if(typeof equip!=="boolean")throw Error("Invalid equipment");
 if(!equip&&produceCount(state)>0)throw Error("Store or sell carried produce before removing the basket");
 return {...state,basketEquipped:equip};
}
export function basketVisible(state,work){return !!(state.basketEquipped||produceCount(state)>0||work?.action==="harvest")}
