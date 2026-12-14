import {marketArt} from "../../market/market-art.mjs";
// Presentation only. No projected inventory, new rewards or transaction rules.
export function careTone(key,value){
 const lowIsGood=key==="hunger"||key==="thirst";
 const good=lowIsGood?value<=35:value>=80,critical=lowIsGood?value>=75:value<40;
 return critical?"critical":good?"good":"warning";
}
export function productionTime(ready,now){
 if(!ready)return "Not in production";
 if(ready<=now)return "Ready to collect";
 const seconds=Math.ceil(ready-now),hours=Math.floor(seconds/3600),minutes=Math.floor(seconds/60)%60;
 return (hours?hours+":":"")+String(minutes).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
}
export function ranchCareMeters(parent,care,add){
 const list=add(parent,"dl","","ranch-care-stats");
 for(const [key,label] of [["health","Health"],["hunger","Hunger"],["thirst","Thirst"],["cleanliness","Cleanliness"]]){
  const value=care[key],row=add(list,"div","","ranch-care-stat"),tone=careTone(key,value);
  add(row,"dt",label);add(row,"dd",value+"/100");
  const meter=add(row,"meter","","ranch-need-meter");meter.min=0;meter.max=100;meter.value=value;meter.dataset.tone=tone;meter.setAttribute("aria-label",label);
 }
 if(care.sick)add(parent,"p","Needs treatment","ranch-care-warning");
}
export function ranchProductRow(parent,{item,label,ready=0,amount=null,available=false},now,add){
 const row=add(parent,"div","","ranch-product-row"),img=add(row,"img","","ranch-item-art");img.src=marketArt(item);img.alt="";
 const copy=add(row,"div","","ranch-product-copy");add(copy,"strong",label);
 const state=add(copy,"small",available?"Ready to collect":productionTime(ready,now));
 if(ready>now&&!available)state.dataset.ranchReady=String(ready);
 if(amount!==null)add(row,"strong",String(amount),"ranch-product-amount");
 return row;
}
export function refreshRanchTimers(root,now){
 for(const b of root.querySelectorAll("[data-ranch-unlock]")){const ready=Number(b.dataset.ranchUnlock);if(ready>0&&now>=ready){b.disabled=false;delete b.dataset.ranchUnlock;}}
 for(const e of root.querySelectorAll("[data-ranch-ready]")){
  const ready=Number(e.dataset.ranchReady);if(!Number.isSafeInteger(ready)||ready<=0)continue;
  const label=productionTime(ready,now);if(e.textContent!==label)e.textContent=label;
  if(ready<=now)delete e.dataset.ranchReady;
 }
}
