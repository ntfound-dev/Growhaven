import {WORLD_V015_REALM} from "./onboarding-v015.mjs";
import {createRpc,WORLD_V013_REALM,validAddress} from "./gno-rpc.mjs";
import {parseApiary} from "../professions/rancher/live-ranch.mjs";
const specs=Object.freeze([
 {kind:"coopExpansion",label:"Chicken coop",species:"hen"},
 {kind:"barnExpansion",label:"Cattle barn",species:"cow"},
 {kind:"apiaryLand",label:"Apiary",species:"beeColony"}
]);
const capacities=[3,6,12,24],prices=[60,120,240];
const fail=()=>{throw Error("Invalid ranch estate state");};
function parts(raw){const m=/^\("([^"\\]*)" string\)$/.exec(String(raw).trim());if(!m)fail();const [version,...rows]=m[1].split("|");if(version!=="v1")fail();return rows;}
function integer(v,max=1000000000){if(!/^(0|[1-9]\d*)$/.test(v)||!Number.isSafeInteger(Number(v))||Number(v)>max)fail();return Number(v);}
export function parseRanchCapacity(raw){
 const rows=parts(raw);if(rows.length!==3)fail();
 return rows.map((row,i)=>{const [kind,t,u,c,...rest]=row.split(","),tier=integer(t,4),used=integer(u,24),capacity=integer(c,24);
  if(rest.length||kind!==specs[i].kind||tier<1||!([capacities[tier-1],capacities[tier-2]].includes(capacity))||used>capacity)fail();
  const reserved=capacity!==capacities[tier-1];
  return {...specs[i],tier,used,capacity,reserved,nextCapacity:tier<4?capacities[tier]:null,nextCost:tier<4?prices[tier-1]:null};
 });
}
export function parseRanchAssets(raw){
 const rows=parts(raw),seen=new Set();if(rows.length>72)fail();
 return rows.map(row=>{const [idRaw,kind,readyRaw,nonceRaw,priceRaw,deadlineRaw,...rest]=row.split(","),id=integer(idRaw),ready=integer(readyRaw,Number.MAX_SAFE_INTEGER),nonce=integer(nonceRaw),price=integer(priceRaw,100000),deadline=integer(deadlineRaw,Number.MAX_SAFE_INTEGER);
  if(rest.length||!id||seen.has(id)||!["hen","cow","beeColony"].includes(kind)||(price===0)!==(deadline===0)||price>0&&!nonce)fail();seen.add(id);return {id,kind,ready,price};
 });
}
export function unassignedColonies(assets,slots){
 const assigned=new Set(slots.filter(s=>s.colony).map(s=>s.colony));
 if([...assigned].some(id=>!assets.some(a=>a.kind==="beeColony"&&a.id===id)))fail();
 return assets.filter(a=>a.kind==="beeColony"&&!assigned.has(a.id)&&!a.price&&!a.ready);
}
export async function readRanchAssets(account,rpc=createRpc(),realm=WORLD_V013_REALM){
 if(!validAddress(account)||![WORLD_V013_REALM,WORLD_V015_REALM].includes(realm))fail();return parseRanchAssets(await rpc.queryRealm(realm,"AssetPortfolio",account));
}
export async function readRanchEstate(account,rpc=createRpc(),realm=WORLD_V013_REALM){
 if(!validAddress(account)||![WORLD_V013_REALM,WORLD_V015_REALM].includes(realm))fail();const [capacity,apiary,assets]=await Promise.all([
 rpc.queryRealm(realm,"RanchEstateCapacity",account).then(parseRanchCapacity),
 rpc.queryRealm(realm,"ApiaryState",account).then(parseApiary),
 readRanchAssets(account,rpc,realm)]);
 const colonies=assets.filter(a=>a.kind==="beeColony").length;
 if(capacity[0].used<assets.filter(a=>a.kind==="hen").length||capacity[1].used<assets.filter(a=>a.kind==="cow").length||capacity[2].used!==Math.max(apiary.slots.length,colonies))fail();
 return {capacity,hives:apiary.slots.length,colonies};
}
export function ranchEstateOffers(estate,coins){
 if(!estate||!Number.isSafeInteger(coins)||coins<0)return [];
 const [hen,cow,apiary]=estate.capacity;
 const offer=(label,cost,action,args,available)=>({label,cost,command:{action,args},enabled:available&&coins>=cost});
 return [
 offer("Rooster",12,"BuyBreedingMale",["hen"],hen.used<hen.capacity),
 offer("Bull",24,"BuyBreedingMale",["cow"],cow.used<cow.capacity),
 offer("Beehive",20,"BuyBeehive",[],estate.hives<apiary.capacity),
 offer("Bee colony",18,"BuyBeeColony",[],estate.colonies<apiary.capacity),
 ...estate.capacity.filter(c=>c.nextCapacity!==null).map(c=>offer(c.label+" · "+c.nextCapacity+" slots",c.nextCost,"BuyRanchExpansion",[c.kind],!c.reserved))
 ];
}
