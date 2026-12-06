// Integer base units, exact approved quote, and live season policy. No exchange-rate guess.
const MONTH=30*86400,UNIT=1000000;
function value(raw,type="string"){
 const match=new RegExp('^\\(("([^"\\\\]*)"|([0-9]+)) '+type+'\\)$').exec(String(raw).trim());
 if(!match)throw Error("Invalid conversion read");
 return type==="string"?match[2]:match[3];
}
function numbers(parts){
 if(parts.some(x=>!/^\d+$/.test(x)||!Number.isSafeInteger(Number(x))))throw Error("Invalid conversion amount");
 return parts.map(Number);
}
export function conversionSeasonAt(launch,now){
 if(!Number.isSafeInteger(launch)||launch<=0)return 0;
 const season=Math.floor((now-launch)/MONTH);
 return season>=1&&season<=60?season:0;
}
export function parseConversionQuote(raw){
 const v=value(raw);if(v==="missing")return null;
 const p=v.split("|");if(p.length!==4||p[0]!=="v1"||!["true","false"].includes(p[3]))throw Error("Invalid conversion quote");
 const [coins,amount]=numbers(p.slice(1,3));
 if(coins<1000||coins>1000000||amount<UNIT||amount>10*UNIT||amount%UNIT!==0)throw Error("Invalid conversion quote amounts");
 return {coins,amount,settled:p[3]==="true"};
}
export function parseConversionSeason(raw){
 const p=value(raw).split("|");if(p.length!==6||p[0]!=="v1"||!["true","false"].includes(p[5]))throw Error("Invalid conversion season");
 const [budget,rate,assigned,paid]=numbers(p.slice(1,5));
 if(paid>assigned||assigned>budget||rate!==0&&(rate<1000||rate>100000))throw Error("Invalid conversion season amounts");
 return {budget,rate,assigned,paid,open:p[5]==="true"};
}
export function parseGrowInt(raw){return numbers([value(raw,"int64")])[0];}
export function conversionCommand(state,now=Math.floor(Date.now()/1000)){
 if(!state||state.season!==conversionSeasonAt(state.launch,now)||!state.season||!state.policy?.open||!state.policy.rate||!state.quote||state.quote.settled||!state.eligible)return null;
 const q=state.quote,p=state.policy;
 if(q.coins!==q.amount/UNIT*p.rate||q.amount>p.assigned-p.paid||q.amount>p.budget-p.paid||state.coins<q.coins)return null;
 return {action:"ConvertCoin",args:[state.season,q.coins,q.amount]};
}
export function formatGrow(amount){return (amount/UNIT).toLocaleString("en-US",{maximumFractionDigits:6});}
