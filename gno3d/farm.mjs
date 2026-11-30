import {FENCE_SLOTS,FIELD_SLOTS} from "./build.mjs";
export const GROW_MS=45000,FIELD_COST=60,MAX_FIELDS=FIELD_SLOTS.length;
export const fresh=()=>({coins:20,seeds:6,wheat:0,plots:Array.from({length:6},()=>null),fences:FENCE_SLOTS.map(()=>true)});
export function apply(state,action,index=-1,now=Date.now()){
 const s=structuredClone(state);
 if(action==="buy"){if(s.coins<4)throw Error("Not enough Coin");s.coins-=4;s.seeds++;return s;}
 if(action==="sell"){if(!s.wheat)throw Error("No wheat to sell");s.coins+=s.wheat*6;s.wheat=0;return s;}
 if(action==="expand"){if(s.plots.length>=MAX_FIELDS||index!==s.plots.length)throw Error("Field unavailable");if(s.coins<FIELD_COST)throw Error("Not enough Coin");s.coins-=FIELD_COST;s.plots.push(null);return s}
 if(action==="removeFence"||action==="restoreFence"){
  if(!Number.isInteger(index)||index<0||index>=FENCE_SLOTS.length)throw Error("Invalid fence");
  const next=action==="restoreFence";if(s.fences[index]===next)throw Error("Fence already "+(next?"built":"removed"));s.fences[index]=next;return s;
 }
 if(!Number.isInteger(index)||index<0||index>=s.plots.length)throw Error("Invalid plot");
 const p=s.plots[index];
 if(action==="plant"){if(p||s.seeds<1)throw Error("Planting unavailable");s.seeds--;s.plots[index]={planted:now,ready:now+GROW_MS,watered:false};}
 else if(action==="water"){if(!p||p.watered||now>=p.ready)throw Error("Watering unavailable");p.watered=true;p.ready=Math.max(now,p.ready-15000);}
 else if(action==="harvest"){if(!p||now<p.ready)throw Error("Crop is not ready");s.wheat+=2;s.plots[index]=null;}
 else throw Error("Unknown action");
 return s;
}
export function growth(p,now){if(!p)return 0;const planted=p.planted??(p.ready-GROW_MS+(p.watered?15000:0));return Math.max(.03,Math.min(1,(now-planted)/Math.max(1,p.ready-planted)))}
export function load(storage){try{
 const x=JSON.parse(storage.getItem("growhaven-3d-v1"));
 if(x&&["coins","seeds","wheat"].every(k=>Number.isSafeInteger(x[k])&&x[k]>=0)&&Array.isArray(x.plots)&&x.plots.length>=6&&x.plots.length<=MAX_FIELDS&&x.plots.every(p=>p===null||(Number.isFinite(p.ready)&&typeof p.watered==="boolean"))){
  x.plots=x.plots.map(p=>p?{...p,planted:Number.isFinite(p.planted)?p.planted:p.ready-GROW_MS+(p.watered?15000:0)}:null);
  if(!Array.isArray(x.fences)||x.fences.length!==FENCE_SLOTS.length||!x.fences.every(v=>typeof v==="boolean"))x.fences=FENCE_SLOTS.map(()=>true);
  return x;
 }
 }catch{}return fresh();
}
const durations={plant:1.65,water:1.8,harvest:1.8};
export function beginWork(state,action,index,now){if(!durations[action])throw Error("Invalid work");apply(state,action,index,now);return {action,index,elapsed:0,duration:durations[action]}}
export function advanceWork(state,work,dt,now){
 if(!work)return {state,work:null,done:false};
 const next={...work,elapsed:Math.min(work.duration,work.elapsed+Math.max(0,dt))};
 if(next.elapsed<next.duration)return {state,work:next,done:false};
 try{return {state:apply(state,work.action,work.index,now),work:null,done:true}}catch(e){return {state,work:null,done:true,error:e.message}}
}
