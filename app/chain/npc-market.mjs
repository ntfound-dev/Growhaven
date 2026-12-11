// Live NPC quota is shared by every item on each side of the market.
// Never infer remaining quota from the player's bag or the daily maximum.
export function parseNPCQuota(text) {
 const m=/^\("v1\|(\d+)\|(\d+)\|(\d+)" string\)$/.exec(String(text).trim());
 if(!m)throw Error("Invalid NPC quota");
 const [buy,sell,reset]=m.slice(1).map(Number);
 if(![buy,sell,reset].every(Number.isSafeInteger)||buy>12||sell>12||reset<=0||reset%86400!==0)throw Error("Invalid NPC quota");
 return {buy,sell,reset};
}
export function npcQuotaLeft(quota,buying,now=Math.floor(Date.now()/1000)){
 if(!quota||!Number.isSafeInteger(quota.reset)||now>=quota.reset)return null;
 const value=buying?quota.buy:quota.sell;
 return Number.isInteger(value)&&value>=0&&value<=12?value:null;
}
export function npcTradeMax({quota,buying,price,stock,coins,capacity,used,now}){
 const left=npcQuotaLeft(quota,buying,now);
 if(left===null||!Number.isSafeInteger(price)||price<=0)return 0;
 const available=buying?Math.min(Math.floor(coins/price),capacity-used):stock;
 return Number.isFinite(available)?Math.max(0,Math.min(left,Math.floor(available))):0;
}
export function npcQuotaError(quota,buying,quantity,now){
 const left=npcQuotaLeft(quota,buying,now);
 if(left===null)return "Daily shop limit unavailable or expired. Refresh the market.";
 if(left===0)return buying?"Daily purchase limit reached.":"Daily sale limit reached.";
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>left)return "Only "+left+" unit(s) remaining today.";
 return "";
}
