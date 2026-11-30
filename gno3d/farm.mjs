export const GROW_MS=45000;
export const fresh=()=>({coins:20,seeds:6,wheat:0,plots:Array.from({length:6},()=>null)});
export function apply(state,action,index=-1,now=Date.now()){
 const s=structuredClone(state);
 if(action==="buy"){if(s.coins<4)throw Error("Not enough Coin");s.coins-=4;s.seeds++;return s;}
 if(action==="sell"){if(!s.wheat)throw Error("No wheat to sell");s.coins+=s.wheat*6;s.wheat=0;return s;}
 if(!Number.isInteger(index)||index<0||index>=s.plots.length)throw Error("Invalid plot");
 const p=s.plots[index];
 if(action==="plant"){if(p||s.seeds<1)throw Error("Planting unavailable");s.seeds--;s.plots[index]={ready:now+GROW_MS,watered:false};}
 else if(action==="water"){if(!p||p.watered||now>=p.ready)throw Error("Watering unavailable");p.watered=true;p.ready=Math.max(now,p.ready-15000);}
 else if(action==="harvest"){if(!p||now<p.ready)throw Error("Crop is not ready");s.wheat+=2;s.plots[index]=null;}
 else throw Error("Unknown action");
 return s;
}
export function load(storage){try{const x=JSON.parse(storage.getItem("growhaven-3d-v1"));if(x&&["coins","seeds","wheat"].every(k=>Number.isSafeInteger(x[k])&&x[k]>=0)&&Array.isArray(x.plots)&&x.plots.length===6&&x.plots.every(p=>p===null||(Number.isFinite(p.ready)&&typeof p.watered==="boolean")))return x;}catch{}return fresh();}
