// Local practice economy only. Time is measured in active simulation seconds.
export const HONEY_CYCLE=75;
const clamp=x=>Math.max(0,Math.min(100,x));
export function createHiveState(slot,t=0){return {health:slot===5?52:92,nectar:slot%3===0?100:25+slot*10,hunger:slot===5?67:20+slot*6,thirst:20,syrup:0,sick:slot===5,recoverAt:0,smokedUntil:0,last:t};}
export function hiveStatus(h,t,hasWater=true){
 const dt=Math.max(0,t-h.last);h.last=Math.max(h.last,t);
 // Flowers provide baseline forage; syrup is a supplementary energy source.
 const fed=Math.min(dt,h.syrup/.6);h.syrup=clamp(h.syrup-fed*.6);
 h.hunger=clamp(h.hunger+(dt-fed)*.24-fed*.8);
 h.thirst=clamp(h.thirst+dt*(hasWater?-.65:.65));
 if(h.hunger>85||h.thirst>85)h.health=clamp(h.health-dt*.24);
 if(h.health<55)h.sick=true;
 if(h.recoverAt&&t>=h.recoverAt){h.recoverAt=0;h.sick=false;h.health=Math.max(65,h.health);}
 const stress=h.hunger>75||h.thirst>75;
 if(!h.sick&&!h.recoverAt)h.nectar=clamp(h.nectar+dt*100/HONEY_CYCLE*h.health/100*(stress?.35:1));
 return {health:Math.floor(h.health),nectar:Math.floor(h.nectar),hunger:Math.floor(h.hunger),thirst:Math.floor(h.thirst),syrup:Math.floor(h.syrup),sick:h.sick,recovering:!!h.recoverAt,ready:h.nectar>=100&&!h.sick&&!h.recoverAt,calm:t<h.smokedUntil};
}
export function hiveCare(h,action,t,hasWater=true){
 const s=hiveStatus(h,t,hasWater);
 if(action==="beeCare"){h.health=clamp(h.health+12);return true;}
 if(action==="beeFeed"){h.syrup=100;return true;}
 if(action==="beeTreat"){if(!s.sick||s.recovering)return false;h.recoverAt=t+12;return true;}
 if(action==="smokeHive"){h.smokedUntil=t+45;return true;}
 if(action==="honey"&&s.ready&&s.calm){h.nectar=0;return true;}return false;
}
export function createApiaryWater(t=0){return {level:65,last:t};}
export function updateApiaryWater(w,t){const dt=Math.max(0,t-w.last);w.last=Math.max(w.last,t);w.level=clamp(w.level-dt*.30);return w.level;}
export function refillApiaryWater(w,t){updateApiaryWater(w,t);w.level=100;return true;}
export function beeVisit(s,cycle,bee,waterLevel){
 if(s.sick||s.recovering)return "rest";
 if(waterLevel>0&&(s.thirst>45|| (cycle+bee)%4===0))return "water";
 if(s.syrup>0&&(s.hunger>35||(cycle+bee)%3===0))return "feed";
 return "flower";
}
